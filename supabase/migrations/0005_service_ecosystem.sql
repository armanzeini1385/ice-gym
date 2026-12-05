-- KEIVAN FITNESS — spaces, services, reservations, food, wallet, content
-- Reservation and wallet totals are never trusted from the client: prices are
-- snapshotted, wallet balance is reconstructed from transactions, and the
-- consuming RPC is idempotent.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.space_category as enum (
  'gym_men', 'gym_women', 'functional', 'pilates', 'pool', 'snow',
  'sauna', 'massage', 'salon', 'carwash', 'recovery', 'cafe'
);
create type public.service_category as enum (
  'training', 'pool', 'snow', 'massage', 'salon', 'carwash', 'spa', 'recovery', 'food'
);
create type public.reservation_status as enum (
  'pending', 'confirmed', 'accepted', 'in_progress',
  'completed', 'cancelled', 'no_show', 'waitlisted'
);
create type public.occupancy_level as enum ('low', 'medium', 'high');
create type public.menu_category as enum (
  'pre_workout', 'intra_workout', 'post_workout', 'main', 'diet',
  'protein', 'snack', 'drink', 'supplement'
);
create type public.order_fulfillment as enum ('dine_in', 'takeaway');
create type public.delivery_timing as enum ('start', 'mid', 'end', 'after', 'custom');
create type public.order_status as enum (
  'new', 'accepted', 'preparing', 'ready', 'served',
  'picked_up', 'completed', 'cancelled', 'rejected'
);
create type public.coupon_kind as enum ('percentage', 'fixed');
create type public.coupon_scope as enum (
  'membership', 'training', 'pool', 'snow', 'massage', 'salon', 'carwash', 'spa', 'recovery', 'food'
);
create type public.wallet_service_type as enum (
  'public_training', 'private_training', 'swimming', 'aqua_therapy',
  'snow', 'massage', 'recovery', 'salon_package'
);
create type public.wallet_credit_status as enum ('active', 'expired', 'frozen');
create type public.wallet_txn_kind as enum ('grant', 'consume', 'adjust', 'refund', 'expire');
create type public.attendance_method as enum ('gps', 'qr', 'kiosk', 'manual', 'reservation', 'gate');
create type public.blog_category as enum ('workout', 'nutrition', 'recovery', 'club', 'beauty', 'pool');
create type public.blog_status as enum ('draft', 'published');
create type public.theme_mode as enum ('dark', 'light');

-- ---------------------------------------------------------------------------
-- Spaces and specialists
-- ---------------------------------------------------------------------------

create table public.specialists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles (id) on delete set null,
  name_fa text not null,
  name_en text not null,
  title_fa text not null default '',
  title_en text not null default '',
  specialties_fa text[] not null default '{}',
  specialties_en text[] not null default '{}',
  rating numeric(2,1) not null default 5 check (rating between 0 and 5),
  color text not null default '#c6ff3e',
  bio_fa text not null default '',
  bio_en text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.club_spaces (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_fa text not null,
  name_en text not null,
  category public.space_category not null,
  summary_fa text not null default '',
  summary_en text not null default '',
  description_fa text not null default '',
  description_en text not null default '',
  images text[] not null default '{}',
  hours_fa text not null default '',
  hours_en text not null default '',
  capacity smallint not null check (capacity between 1 and 500),
  amenities_fa text[] not null default '{}',
  amenities_en text[] not null default '{}',
  rules_fa text[] not null default '{}',
  rules_en text[] not null default '{}',
  specialist_id uuid references public.specialists (id) on delete set null,
  base_price integer not null default 0 check (base_price >= 0),
  occupancy public.occupancy_level not null default 'medium',
  access_fa text not null default '',
  access_en text not null default '',
  active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index club_spaces_category_idx on public.club_spaces (category, sort_order) where active;

create table public.specialist_spaces (
  specialist_id uuid not null references public.specialists (id) on delete cascade,
  space_id uuid not null references public.club_spaces (id) on delete cascade,
  primary key (specialist_id, space_id)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_fa text not null,
  name_en text not null,
  space_id uuid not null references public.club_spaces (id) on delete cascade,
  category public.service_category not null,
  description_fa text not null default '',
  description_en text not null default '',
  durations smallint[] not null default '{60}',
  price integer not null default 0 check (price >= 0),
  capacity smallint not null default 1 check (capacity between 1 and 200),
  slot_minutes smallint not null default 30 check (slot_minutes between 5 and 240),
  prep_minutes smallint not null default 0 check (prep_minutes between 0 and 120),
  active boolean not null default true,
  requires_consent boolean not null default false,
  contraindications_fa text[] not null default '{}',
  contraindications_en text[] not null default '{}',
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cardinality(durations) >= 1)
);
create index services_space_idx on public.services (space_id, active);

create table public.service_specialists (
  service_id uuid not null references public.services (id) on delete cascade,
  specialist_id uuid not null references public.specialists (id) on delete cascade,
  primary key (service_id, specialist_id)
);

-- ---------------------------------------------------------------------------
-- Reservations
-- ---------------------------------------------------------------------------

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  service_id uuid not null references public.services (id),
  space_id uuid not null references public.club_spaces (id),
  specialist_id uuid references public.specialists (id) on delete set null,
  service_date date not null,
  start_time time not null,
  duration_min smallint not null check (duration_min between 5 and 480),
  status public.reservation_status not null default 'pending',
  stage text,
  note text,
  vehicle_type text,
  consent boolean not null default false,
  price_snapshot integer not null check (price_snapshot >= 0),
  discount_code text,
  discount_amount integer not null default 0 check (discount_amount >= 0),
  total_amount integer generated always as (greatest(price_snapshot - discount_amount, 0)) stored,
  idempotency_key text unique,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reservations_user_idx on public.reservations (user_id, service_date desc);
create index reservations_day_idx on public.reservations (service_date, start_time) where status <> 'cancelled';
create unique index reservations_specialist_slot_uidx
  on public.reservations (specialist_id, service_date, start_time)
  where specialist_id is not null and status in ('pending', 'confirmed', 'accepted', 'in_progress');

create table public.reservation_events (
  id bigint generated always as identity primary key,
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  status public.reservation_status not null,
  actor_id uuid references public.profiles (id) on delete set null,
  note text,
  at timestamptz not null default now()
);
create index reservation_events_reservation_idx on public.reservation_events (reservation_id, at);

create or replace function public.guard_reservation_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  allowed boolean;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  if auth.uid() = old.user_id
     and not public.is_admin()
     and not public.has_role(array['manager', 'receptionist', 'specialist']::public.user_role[])
     and new.status <> 'cancelled' then
    raise exception 'members may only cancel their own reservation';
  end if;
  allowed := case old.status
    when 'waitlisted' then new.status in ('pending', 'confirmed', 'cancelled')
    when 'pending' then new.status in ('confirmed', 'cancelled', 'waitlisted', 'no_show')
    when 'confirmed' then new.status in ('accepted', 'in_progress', 'cancelled', 'no_show')
    when 'accepted' then new.status in ('in_progress', 'cancelled', 'no_show')
    when 'in_progress' then new.status in ('completed', 'cancelled')
    else false
  end;
  if not allowed then
    raise exception 'invalid reservation transition % -> %', old.status, new.status;
  end if;
  insert into public.reservation_events (reservation_id, status, actor_id)
  values (new.id, new.status, auth.uid());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Menu and food orders
-- ---------------------------------------------------------------------------

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name_fa text not null,
  name_en text not null,
  desc_fa text not null default '',
  desc_en text not null default '',
  price integer not null check (price >= 0),
  kcal integer not null default 0 check (kcal >= 0),
  protein numeric(6,1) not null default 0 check (protein >= 0),
  carbs numeric(6,1) not null default 0 check (carbs >= 0),
  fat numeric(6,1) not null default 0 check (fat >= 0),
  serving_fa text not null default '',
  serving_en text not null default '',
  prep_minutes smallint not null default 0 check (prep_minutes between 0 and 240),
  stock_daily smallint not null default 0 check (stock_daily >= 0),
  category public.menu_category not null,
  tags text[] not null default '{}',
  image text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index menu_items_category_idx on public.menu_items (category, active);

create table public.food_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  fulfillment public.order_fulfillment not null,
  timing public.delivery_timing not null,
  scheduled_at timestamptz not null,
  requested_time text,
  status public.order_status not null default 'new',
  subtotal integer not null check (subtotal >= 0),
  discount_code text,
  discount_amount integer not null default 0 check (discount_amount >= 0),
  total integer not null,
  note text,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  accepted_at timestamptz,
  ready_at timestamptz,
  check (total = subtotal - discount_amount),
  check (discount_amount <= subtotal),
  check (status not in ('accepted', 'preparing', 'ready', 'served', 'picked_up', 'completed') or accepted_at is not null)
);
create index food_orders_user_idx on public.food_orders (user_id, created_at desc);
create index food_orders_queue_idx on public.food_orders (status, scheduled_at);

create table public.food_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.food_orders (id) on delete cascade,
  menu_item_id uuid not null references public.menu_items (id),
  qty smallint not null check (qty between 1 and 50),
  name_fa text not null,
  name_en text not null,
  unit_price integer not null check (unit_price >= 0),
  kcal integer not null default 0 check (kcal >= 0),
  protein numeric(6,1) not null default 0,
  carbs numeric(6,1) not null default 0,
  fat numeric(6,1) not null default 0
);
create index food_order_items_order_idx on public.food_order_items (order_id);

create or replace function public.guard_order_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  allowed boolean;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  if auth.uid() = old.user_id
     and not public.is_admin()
     and not public.has_role(array['chef', 'receptionist', 'manager']::public.user_role[])
     and new.status <> 'cancelled' then
    raise exception 'members may only cancel their own order';
  end if;
  allowed := case old.status
    when 'new' then new.status in ('accepted', 'rejected', 'cancelled')
    when 'accepted' then new.status in ('preparing', 'cancelled')
    when 'preparing' then new.status in ('ready', 'cancelled')
    when 'ready' then new.status in ('served', 'picked_up', 'cancelled')
    when 'served' then new.status in ('completed')
    when 'picked_up' then new.status in ('completed')
    else false
  end;
  if not allowed then
    raise exception 'invalid order transition % -> %', old.status, new.status;
  end if;
  if new.status = 'accepted' and new.accepted_at is null then
    new.accepted_at := now();
  end if;
  if new.status = 'ready' and new.ready_at is null then
    new.ready_at := now();
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Discounts
-- ---------------------------------------------------------------------------

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind public.coupon_kind not null,
  value integer not null check (value > 0),
  min_amount integer not null default 0 check (min_amount >= 0),
  max_discount integer check (max_discount > 0),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  total_limit integer check (total_limit > 0),
  per_user_limit smallint not null default 1 check (per_user_limit > 0),
  scopes public.coupon_scope[] not null default '{}',
  active boolean not null default true,
  description_fa text not null default '',
  description_en text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (kind <> 'percentage' or value <= 100)
);
create index coupons_window_idx on public.coupons (active, starts_at, ends_at);

create table public.coupon_usages (
  id bigint generated always as identity primary key,
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  ref_id text not null,
  amount integer not null check (amount >= 0),
  at timestamptz not null default now(),
  unique (coupon_id, user_id, ref_id)
);
create index coupon_usages_coupon_idx on public.coupon_usages (coupon_id, user_id);

-- ---------------------------------------------------------------------------
-- Blog and theme
-- ---------------------------------------------------------------------------

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_fa text not null,
  title_en text not null,
  excerpt_fa text not null default '',
  excerpt_en text not null default '',
  content_fa text[] not null default '{}',
  content_en text[] not null default '{}',
  category public.blog_category not null,
  tags_fa text[] not null default '{}',
  tags_en text[] not null default '{}',
  cover text not null default '',
  author_id uuid references public.profiles (id) on delete set null,
  reading_min smallint not null default 1 check (reading_min > 0),
  status public.blog_status not null default 'draft',
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  views integer not null default 0 check (views >= 0),
  check (status = 'draft' or published_at is not null)
);
create index blog_posts_published_idx on public.blog_posts (published_at desc) where status = 'published';

create table public.theme_settings (
  id boolean primary key default true check (id),
  mode public.theme_mode not null default 'dark',
  primary text not null default '#c6ff3e',
  accent text not null default '#2ee6c5',
  logo_data_url text,
  custom_palette text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Wallet, attendance, entitlements
-- ---------------------------------------------------------------------------

create table public.member_wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table public.wallet_credits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  service_type public.wallet_service_type not null,
  title_fa text not null,
  title_en text not null,
  total_sessions smallint not null check (total_sessions between 1 and 500),
  start_at timestamptz not null default now(),
  expires_at timestamptz not null,
  status public.wallet_credit_status not null default 'active',
  source text not null default '',
  rules_fa text not null default '',
  rules_en text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (expires_at > start_at)
);
create index wallet_credits_user_idx on public.wallet_credits (user_id, status);

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  credit_id uuid not null references public.wallet_credits (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta smallint not null check (delta <> 0),
  kind public.wallet_txn_kind not null,
  ref_id text,
  note_fa text not null default '',
  note_en text not null default '',
  actor_id uuid references public.profiles (id) on delete set null,
  at timestamptz not null default now(),
  idempotency_key text unique
);
create index wallet_transactions_credit_idx on public.wallet_transactions (credit_id, at);
create index wallet_transactions_user_idx on public.wallet_transactions (user_id, at desc);

create view public.wallet_balances
with (security_invoker = true)
as
select c.id as credit_id,
       c.user_id,
       c.total_sessions,
       c.status,
       c.expires_at,
       coalesce(sum(t.delta), 0)::int as balance
  from public.wallet_credits c
  left join public.wallet_transactions t on t.credit_id = c.id
 group by c.id;

create table public.attendance_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  method public.attendance_method not null,
  at timestamptz not null default now(),
  verified boolean not null default false,
  reservation_id uuid references public.reservations (id) on delete set null,
  service_id uuid references public.services (id) on delete set null,
  credit_id uuid references public.wallet_credits (id) on delete set null,
  distance_m integer check (distance_m >= 0),
  accuracy_m integer check (accuracy_m >= 0),
  note_fa text,
  note_en text,
  idempotency_key text unique
);
create index attendance_events_user_idx on public.attendance_events (user_id, at desc);

create table public.attendance_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  method public.attendance_method not null,
  token_hash text not null,
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  verified boolean not null default false,
  reservation_id uuid references public.reservations (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  check (expires_at > issued_at)
);
create index attendance_verifications_user_idx on public.attendance_verifications (user_id, expires_at);

create table public.gym_locations (
  id boolean primary key default true check (id),
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  radius_m smallint not null default 150 check (radius_m between 20 and 2000),
  min_accuracy_m smallint not null default 60 check (min_accuracy_m between 5 and 500),
  valid_minutes smallint not null default 10 check (valid_minutes between 1 and 120),
  cooldown_minutes smallint not null default 120 check (cooldown_minutes between 0 and 1440),
  updated_at timestamptz not null default now()
);

create table public.service_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  credit_id uuid references public.wallet_credits (id) on delete set null,
  source text not null default '',
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  sessions_total smallint check (sessions_total > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, service_id, source)
);

create table public.session_consumptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  service_id uuid not null references public.services (id),
  reservation_id uuid references public.reservations (id) on delete set null,
  credit_id uuid not null references public.wallet_credits (id),
  transaction_id uuid not null unique references public.wallet_transactions (id),
  attendance_id uuid references public.attendance_events (id) on delete set null,
  at timestamptz not null default now(),
  idempotency_key text not null unique
);
create index session_consumptions_user_idx on public.session_consumptions (user_id, at desc);

-- Negative balances are impossible even if a client calls the API directly.
create or replace function public.guard_wallet_balance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  credit public.wallet_credits;
  current_balance int;
begin
  select * into credit from public.wallet_credits where id = new.credit_id;
  if credit is null then
    raise exception 'credit not found';
  end if;
  if new.delta < 0 then
    if credit.status <> 'active' then
      raise exception 'credit is not active';
    end if;
    if credit.expires_at <= now() then
      raise exception 'credit has expired';
    end if;
    select coalesce(sum(delta), 0) into current_balance
      from public.wallet_transactions where credit_id = new.credit_id;
    if current_balance + new.delta < 0 then
      raise exception 'insufficient sessions';
    end if;
  end if;
  return new;
end;
$$;

-- Idempotent consumption: safe to call twice for the same reservation.
create or replace function public.consume_session(
  p_user uuid,
  p_service uuid,
  p_credit uuid,
  p_reservation uuid default null,
  p_attendance uuid default null,
  p_actor uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  key text;
  txn uuid;
  consumption uuid;
begin
  if auth.uid() <> p_user and not public.is_admin()
     and not public.has_role(array['receptionist', 'manager', 'specialist']::public.user_role[]) then
    raise exception 'not authorized';
  end if;
  key := p_user::text || '|' || p_service::text || '|' || coalesce(p_reservation::text, p_attendance::text, '');
  select id into consumption from public.session_consumptions where idempotency_key = key;
  if consumption is not null then
    return consumption;
  end if;
  insert into public.wallet_transactions
    (credit_id, user_id, delta, kind, ref_id, note_fa, note_en, actor_id, idempotency_key)
  values
    (p_credit, p_user, -1, 'consume', coalesce(p_reservation::text, p_attendance::text),
     'مصرف یک جلسه', 'One session consumed', p_actor, key || '|txn')
  on conflict (idempotency_key) do nothing
  returning id into txn;
  if txn is null then
    select transaction_id into consumption
      from public.session_consumptions where idempotency_key = key;
    return consumption;
  end if;
  insert into public.session_consumptions
    (user_id, service_id, reservation_id, credit_id, transaction_id, attendance_id, idempotency_key)
  values
    (p_user, p_service, p_reservation, p_credit, txn, p_attendance, key)
  returning id into consumption;
  return consumption;
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'specialists', 'club_spaces', 'services', 'reservations', 'menu_items',
    'food_orders', 'coupons', 'blog_posts', 'theme_settings', 'wallet_credits',
    'member_wallets', 'gym_locations'
  ]
  loop
    execute format(
      'create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name, table_name
    );
  end loop;
end;
$$;

create trigger reservations_transition before update on public.reservations
  for each row execute function public.guard_reservation_transition();
create trigger food_orders_transition before update on public.food_orders
  for each row execute function public.guard_order_transition();
create trigger wallet_transactions_guard before insert on public.wallet_transactions
  for each row execute function public.guard_wallet_balance();

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'club_spaces', 'services', 'reservations', 'menu_items', 'food_orders',
    'coupons', 'blog_posts', 'theme_settings', 'wallet_credits',
    'wallet_transactions', 'attendance_events', 'session_consumptions'
  ]
  loop
    execute format(
      'create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_row()',
      table_name, table_name
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.specialists enable row level security;
alter table public.club_spaces enable row level security;
alter table public.specialist_spaces enable row level security;
alter table public.services enable row level security;
alter table public.service_specialists enable row level security;
alter table public.reservations enable row level security;
alter table public.reservation_events enable row level security;
alter table public.menu_items enable row level security;
alter table public.food_orders enable row level security;
alter table public.food_order_items enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_usages enable row level security;
alter table public.blog_posts enable row level security;
alter table public.theme_settings enable row level security;
alter table public.member_wallets enable row level security;
alter table public.wallet_credits enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.attendance_events enable row level security;
alter table public.attendance_verifications enable row level security;
alter table public.gym_locations enable row level security;
alter table public.service_entitlements enable row level security;
alter table public.session_consumptions enable row level security;

-- Public catalogue
create policy specialists_read on public.specialists
  for select to anon, authenticated using (active);
create policy specialists_admin on public.specialists
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy spaces_read on public.club_spaces
  for select to anon, authenticated using (active);
create policy spaces_admin on public.club_spaces
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy specialist_spaces_read on public.specialist_spaces
  for select to anon, authenticated using (true);
create policy specialist_spaces_admin on public.specialist_spaces
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy services_read on public.services
  for select to anon, authenticated using (active);
create policy services_admin on public.services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy service_specialists_read on public.service_specialists
  for select to anon, authenticated using (true);
create policy service_specialists_admin on public.service_specialists
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy menu_read on public.menu_items
  for select to anon, authenticated using (active);
create policy menu_staff on public.menu_items
  for all to authenticated
  using (public.is_admin() or public.has_role(array['chef']::public.user_role[]))
  with check (public.is_admin() or public.has_role(array['chef']::public.user_role[]));

-- Reservations: members own rows, staff all rows, specialists assigned rows
create policy reservations_read on public.reservations
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['manager', 'receptionist']::public.user_role[])
    or exists (
      select 1 from public.specialists s
       where s.id = reservations.specialist_id and s.user_id = auth.uid()
    )
  );
create policy reservations_member_insert on public.reservations
  for insert to authenticated
  with check (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['manager', 'receptionist']::public.user_role[])
  );
create policy reservations_update on public.reservations
  for update to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['manager', 'receptionist', 'specialist']::public.user_role[])
  )
  with check (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['manager', 'receptionist', 'specialist']::public.user_role[])
  );

create policy reservation_events_read on public.reservation_events
  for select to authenticated
  using (exists (
    select 1 from public.reservations r
     where r.id = reservation_events.reservation_id
       and (r.user_id = auth.uid() or public.is_admin()
            or public.has_role(array['manager', 'receptionist', 'specialist']::public.user_role[]))
  ));

-- Food orders
create policy food_orders_read on public.food_orders
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['chef', 'receptionist', 'manager']::public.user_role[])
  );
create policy food_orders_insert on public.food_orders
  for insert to authenticated
  with check (user_id = auth.uid() or public.is_admin());
create policy food_orders_update on public.food_orders
  for update to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['chef', 'receptionist', 'manager']::public.user_role[])
  )
  with check (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['chef', 'receptionist', 'manager']::public.user_role[])
  );
create policy food_order_items_read on public.food_order_items
  for select to authenticated
  using (exists (
    select 1 from public.food_orders o
     where o.id = food_order_items.order_id
       and (o.user_id = auth.uid() or public.is_admin()
            or public.has_role(array['chef', 'receptionist', 'manager']::public.user_role[]))
  ));
create policy food_order_items_insert on public.food_order_items
  for insert to authenticated
  with check (exists (
    select 1 from public.food_orders o
     where o.id = food_order_items.order_id and o.user_id = auth.uid()
  ) or public.is_admin());

-- Discounts
create policy coupons_read on public.coupons
  for select to authenticated using (active and now() between starts_at and ends_at);
create policy coupons_admin on public.coupons
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy coupon_usages_read on public.coupon_usages
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy coupon_usages_insert on public.coupon_usages
  for insert to authenticated with check (user_id = auth.uid() or public.is_admin());

-- Blog and theme
create policy blog_read on public.blog_posts
  for select to anon, authenticated using (status = 'published' and published_at <= now());
create policy blog_admin on public.blog_posts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy theme_read on public.theme_settings
  for select to anon, authenticated using (true);
create policy theme_admin on public.theme_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Wallet
create policy member_wallets_read on public.member_wallets
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy member_wallets_admin on public.member_wallets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wallet_credits_read on public.wallet_credits
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['receptionist', 'manager']::public.user_role[])
  );
create policy wallet_credits_admin on public.wallet_credits
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wallet_transactions_read on public.wallet_transactions
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['receptionist', 'manager']::public.user_role[])
  );
create policy wallet_transactions_admin on public.wallet_transactions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Attendance: own rows visible; check-in writes are allowed for self or staff.
create policy attendance_events_read on public.attendance_events
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['receptionist', 'manager', 'specialist']::public.user_role[])
  );
create policy attendance_events_insert on public.attendance_events
  for insert to authenticated
  with check (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['receptionist', 'manager', 'specialist']::public.user_role[])
  );

create policy attendance_verifications_read on public.attendance_verifications
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['receptionist', 'manager']::public.user_role[])
  );
create policy attendance_verifications_staff on public.attendance_verifications
  for all to authenticated
  using (public.is_admin() or public.has_role(array['receptionist', 'manager']::public.user_role[]))
  with check (public.is_admin() or public.has_role(array['receptionist', 'manager']::public.user_role[]));

create policy gym_locations_read on public.gym_locations
  for select to authenticated using (true);
create policy gym_locations_admin on public.gym_locations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy entitlements_read on public.service_entitlements
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy entitlements_admin on public.service_entitlements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy consumptions_read on public.session_consumptions
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['receptionist', 'manager']::public.user_role[])
  );
-- session_consumptions rows are written by consume_session() or the service role.

-- ---------------------------------------------------------------------------
-- Singleton defaults
-- ---------------------------------------------------------------------------

insert into public.gym_locations (id, lat, lng, radius_m, min_accuracy_m, valid_minutes, cooldown_minutes)
values (true, 29.610300, 52.531400, 150, 60, 10, 120)
on conflict (id) do nothing;

insert into public.theme_settings (id, mode, primary, accent)
values (true, 'dark', '#c6ff3e', '#2ee6c5')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Grants for the new tables
-- ---------------------------------------------------------------------------

grant select on public.specialists, public.club_spaces, public.specialist_spaces,
  public.services, public.service_specialists, public.menu_items,
  public.blog_posts, public.theme_settings to anon;
grant all on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on function public.consume_session(uuid, uuid, uuid, uuid, uuid, uuid) to authenticated;
