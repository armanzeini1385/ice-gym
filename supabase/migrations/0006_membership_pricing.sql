-- KEIVAN FITNESS — membership tariffs, VIP services, lockers
-- Balances are reconstructed from ledgers; every purchase keeps an immutable
-- price/spec snapshot. Session consumption is idempotent and advisory-locked.

-- ---------------------------------------------------------------------------
-- Enums and extensions to existing tables
-- ---------------------------------------------------------------------------

alter type public.wallet_service_type add value if not exists 'carwash';

create type public.membership_plan_category as enum ('standard', 'coach_nutrition');
create type public.membership_purchase_kind as enum ('new', 'renewal');
create type public.membership_txn_kind as enum ('grant', 'consume', 'adjust', 'expire', 'refund');
create type public.vip_credit_service as enum ('carwash', 'swimming', 'massage', 'towel');
create type public.locker_status as enum ('available', 'assigned', 'maintenance');

alter table public.membership_plans
  add column if not exists category public.membership_plan_category not null default 'standard',
  add column if not exists sessions smallint check (sessions is null or sessions > 0),
  add column if not exists updated_at timestamptz not null default now();
alter table public.membership_plans alter column price drop not null;
-- price = null means the tariff is not confirmed yet and the plan cannot be sold.

alter table public.memberships
  add column if not exists sessions_total smallint check (sessions_total is null or sessions_total > 0),
  add column if not exists purchase_id uuid;

alter table public.club_settings
  add column if not exists vip_validity_days smallint check (vip_validity_days is null or vip_validity_days > 0),
  add column if not exists locker_price integer not null default 2000000 check (locker_price >= 0),
  add column if not exists locker_refund_allowed boolean not null default false,
  add column if not exists locker_transfer_allowed boolean not null default true,
  add column if not exists locker_cancellation_note_fa text not null
    default 'اجاره کمد دائمی است و مبلغ آن قابل بازگشت نیست؛ انتقال کمد با تأیید مدیریت امکان‌پذیر است.';

-- ---------------------------------------------------------------------------
-- Purchases, ledger and history
-- ---------------------------------------------------------------------------

create table public.membership_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  membership_id uuid not null references public.memberships (id) on delete cascade,
  plan_id uuid not null references public.membership_plans (id),
  plan_name_fa text not null,
  plan_name_en text not null,
  category public.membership_plan_category not null,
  sessions smallint check (sessions is null or sessions > 0),
  list_price integer not null check (list_price >= 0),
  discount integer not null default 0 check (discount >= 0 and discount <= list_price),
  paid_amount integer not null check (paid_amount >= 0),
  coupon_code text,
  purchase_kind public.membership_purchase_kind not null,
  purchased_at timestamptz not null default now(),
  start_at timestamptz not null,
  end_at timestamptz not null,
  payment_id uuid references public.payments (id) on delete set null,
  created_at timestamptz not null default now(),
  check (end_at > start_at)
);
create index membership_purchases_user_idx on public.membership_purchases (user_id, purchased_at desc);
create index membership_purchases_plan_idx on public.membership_purchases (plan_id, purchased_at desc);

create table public.membership_transactions (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta smallint not null check (delta <> 0),
  kind public.membership_txn_kind not null,
  ref_id text,
  attendance_id uuid references public.attendance_events (id) on delete set null,
  idempotency_key text unique,
  note_fa text not null default '',
  note_en text not null default '',
  actor_id uuid references public.profiles (id) on delete set null,
  at timestamptz not null default now()
);
create index membership_transactions_membership_idx on public.membership_transactions (membership_id, at);
create index membership_transactions_user_idx on public.membership_transactions (user_id, at desc);

create view public.membership_wallets
with (security_invoker = true)
as
select m.id as membership_id,
       m.user_id,
       m.plan_id,
       m.status,
       m.start_at,
       m.end_at,
       m.sessions_total,
       coalesce(sum(t.delta), 0)::int as balance,
       coalesce(sum(case when t.delta < 0 then abs(t.delta) else 0 end), 0)::int as used
  from public.memberships m
  left join public.membership_transactions t on t.membership_id = m.id
 group by m.id;

create table public.pricing_history (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.membership_plans (id) on delete cascade,
  old_price integer,
  new_price integer,
  at timestamptz not null default now(),
  actor_id uuid references public.profiles (id) on delete set null
);
create index pricing_history_plan_idx on public.pricing_history (plan_id, at desc);

-- ---------------------------------------------------------------------------
-- VIP packages
-- ---------------------------------------------------------------------------

create table public.vip_packages (
  id uuid primary key default gen_random_uuid(),
  name_fa text not null,
  name_en text not null,
  price integer not null check (price > 0),
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.vip_package_items (
  package_id uuid not null references public.vip_packages (id) on delete cascade,
  service_type public.vip_credit_service not null,
  sessions smallint not null check (sessions > 0),
  primary key (package_id, service_type)
);

create table public.vip_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  package_id uuid not null references public.vip_packages (id),
  price_paid integer not null check (price_paid >= 0),
  purchased_at timestamptz not null default now(),
  expires_at timestamptz,
  towel_delivered boolean not null default false,
  payment_id uuid references public.payments (id) on delete set null,
  created_at timestamptz not null default now(),
  check (expires_at is null or expires_at > purchased_at)
);
create index vip_purchases_user_idx on public.vip_purchases (user_id, purchased_at desc);

-- ---------------------------------------------------------------------------
-- Private lockers
-- ---------------------------------------------------------------------------

create table public.locker_units (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  status public.locker_status not null default 'available',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.locker_assignments (
  id uuid primary key default gen_random_uuid(),
  locker_id uuid not null references public.locker_units (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  ended_at timestamptz,
  active boolean not null default true,
  price_paid integer not null check (price_paid >= 0),
  payment_id uuid references public.payments (id) on delete set null,
  end_reason_fa text,
  created_at timestamptz not null default now()
);
create unique index locker_assignments_active_unit on public.locker_assignments (locker_id) where active;
create unique index locker_assignments_active_user on public.locker_assignments (user_id) where active;

-- ---------------------------------------------------------------------------
-- Idempotent, race-safe session consumption
-- ---------------------------------------------------------------------------

create or replace function public.consume_membership_session(
  p_user uuid,
  p_attendance uuid,
  p_reservation uuid default null
)
returns table (code text, remaining integer, membership_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_membership public.memberships;
  v_key text := 'membership|' || p_user || '|' || coalesce(p_reservation::text, p_attendance::text);
  v_balance integer;
  v_verified boolean;
begin
  if auth.uid() is not null
     and auth.uid() <> p_user
     and not public.is_admin()
     and not public.has_role(array['receptionist', 'manager']::public.user_role[]) then
    raise exception 'not allowed to consume another member session';
  end if;

  -- GPS-only attendance is stored but never authorizes a deduction.
  select exists (
    select 1 from public.attendance_events a
     where a.id = p_attendance and a.method in ('qr', 'kiosk', 'manual', 'reservation', 'gate')
  ) into v_verified;
  if not v_verified then
    return query select 'unverified'::text, null::integer, null::uuid;
    return;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_key, 0));

  select * into v_membership
    from public.memberships m
   where m.user_id = p_user
     and m.status <> 'frozen'
     and m.end_at >= now()
   order by m.end_at desc
   limit 1;
  if v_membership.id is null then
    return query select 'no_membership'::text, null::integer, null::uuid;
    return;
  end if;

  if exists (select 1 from public.membership_transactions t where t.idempotency_key = v_key) then
    return query select 'duplicate'::text, null::integer, v_membership.id;
    return;
  end if;

  if v_membership.sessions_total is null then
    return query select 'unlimited'::text, null::integer, v_membership.id;
    return;
  end if;

  select coalesce(sum(t.delta), 0) into v_balance
    from public.membership_transactions t
   where t.membership_id = v_membership.id;
  if v_balance <= 0 then
    return query select 'no_sessions'::text, 0, v_membership.id;
    return;
  end if;

  insert into public.membership_transactions
    (membership_id, user_id, delta, kind, ref_id, attendance_id, idempotency_key, note_fa, note_en, actor_id)
  values
    (v_membership.id, p_user, -1, 'consume', p_reservation::text, p_attendance, v_key,
     'کسر یک جلسه با حضور تأییدشده', 'One session consumed after verified attendance', auth.uid());

  return query select 'ok'::text, v_balance - 1, v_membership.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.membership_purchases enable row level security;
alter table public.membership_transactions enable row level security;
alter table public.pricing_history enable row level security;
alter table public.vip_packages enable row level security;
alter table public.vip_package_items enable row level security;
alter table public.vip_purchases enable row level security;
alter table public.locker_units enable row level security;
alter table public.locker_assignments enable row level security;

create policy membership_purchases_read on public.membership_purchases
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy membership_purchases_admin_write on public.membership_purchases
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy membership_tx_read on public.membership_transactions
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
-- Rows are written only by consume_membership_session() or the service role.

create policy pricing_history_read on public.pricing_history
  for select to authenticated using (public.is_admin());
create policy pricing_history_admin_write on public.pricing_history
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy vip_packages_read on public.vip_packages
  for select to authenticated using (active or public.is_admin());
create policy vip_packages_admin_write on public.vip_packages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy vip_items_read on public.vip_package_items
  for select to authenticated using (true);
create policy vip_items_admin_write on public.vip_package_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy vip_purchases_read on public.vip_purchases
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy vip_purchases_admin_write on public.vip_purchases
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy locker_units_read on public.locker_units
  for select to authenticated using (true);
create policy locker_units_admin_write on public.locker_units
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy locker_assignments_read on public.locker_assignments
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy locker_assignments_admin_write on public.locker_assignments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.membership_wallets to authenticated;
grant execute on function public.consume_membership_session(uuid, uuid, uuid) to authenticated;
