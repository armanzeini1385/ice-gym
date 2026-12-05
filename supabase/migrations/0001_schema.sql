-- KEIVAN FITNESS — core schema
-- PostgreSQL 15+ / Supabase. Run in the Supabase SQL editor or via `supabase db push`.

create extension if not exists "pgcrypto";
create extension if not exists "citext";

create type public.user_role as enum ('member', 'coach', 'admin', 'manager', 'nutritionist', 'receptionist');
create type public.user_status as enum ('active', 'inactive', 'suspended');
create type public.goal_type as enum ('fat_loss', 'muscle_gain', 'strength', 'endurance', 'general');
create type public.experience_level as enum ('beginner', 'intermediate', 'advanced');
create type public.activity_level as enum ('sedentary', 'light', 'moderate', 'high');
create type public.membership_status as enum ('active', 'expiring', 'expired', 'frozen');
create type public.plan_status as enum ('draft', 'pending_review', 'approved', 'active', 'archived');
create type public.session_status as enum ('active', 'completed', 'discarded');
create type public.notification_kind as enum ('workout', 'nutrition', 'class', 'membership', 'community', 'system', 'achievement', 'recovery');
create type public.payment_method as enum ('card', 'cash', 'online');
create type public.payment_status as enum ('paid', 'pending', 'refunded');
create type public.payment_type as enum ('membership', 'coach', 'shop', 'other');
create type public.expense_category as enum ('rent', 'salary', 'equipment', 'utilities', 'marketing', 'other');
create type public.post_status as enum ('published', 'flagged', 'removed');
create type public.challenge_metric as enum ('sessions', 'volume', 'streak', 'classes', 'steps');
create type public.class_intensity as enum ('low', 'medium', 'high');
create type public.booking_status as enum ('booked', 'waiting', 'cancelled', 'attended', 'no_show');
create type public.attendance_source as enum ('gate', 'manual');
create type public.ai_provider as enum ('local', 'n8n', 'openai');
create type public.workflow_status as enum ('success', 'error', 'running');
create type public.knowledge_category as enum ('exercise', 'nutrition', 'club', 'equipment', 'faq', 'training');
create type public.campaign_segment as enum ('inactive', 'expiring', 'declining');
create type public.feedback_kind as enum ('general', 'plan', 'nutrition', 'performance');

-- ---------------------------------------------------------------------------
-- Identity
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'member',
  status public.user_status not null default 'active',
  name_fa text not null check (char_length(trim(name_fa)) between 2 and 80),
  name_en text not null default '',
  email citext not null unique,
  phone text not null check (phone ~ '^[0-9+ -]{8,20}$'),
  color text not null default '#c6ff3e',
  coach_id uuid references public.profiles (id) on delete set null,
  employee_title_fa text,
  employee_title_en text,
  joined_at timestamptz not null default now(),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_status_idx on public.profiles (role, status) where deleted_at is null;
create index profiles_coach_idx on public.profiles (coach_id) where role = 'member';
create index profiles_email_idx on public.profiles (email);

create table public.athlete_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  age smallint not null check (age between 12 and 100),
  gender text not null check (gender in ('male', 'female')),
  height_cm numeric(5,1) not null check (height_cm between 100 and 250),
  weight_kg numeric(5,1) not null check (weight_kg between 30 and 300),
  target_weight_kg numeric(5,1) not null check (target_weight_kg between 30 and 300),
  goal public.goal_type not null default 'general',
  experience public.experience_level not null default 'beginner',
  training_days smallint not null default 3 check (training_days between 1 and 7),
  available_days smallint[] not null default '{0,2,4}',
  equipment text[] not null default '{}',
  limitations text[] not null default '{}',
  food_preferences text[] not null default '{}',
  allergies text[] not null default '{}',
  sleep_hours numeric(4,1) not null default 7 check (sleep_hours between 3 and 14),
  activity_level public.activity_level not null default 'light',
  notes_fa text,
  history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Membership & coaching
-- ---------------------------------------------------------------------------

create table public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  name_fa text not null,
  name_en text not null,
  duration_days smallint not null check (duration_days > 0),
  price integer not null check (price >= 0),
  features_fa text[] not null default '{}',
  features_en text[] not null default '{}',
  sort_order smallint not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.membership_plans (id),
  start_at timestamptz not null,
  end_at timestamptz not null,
  price integer not null check (price >= 0),
  paid boolean not null default false,
  status public.membership_status not null default 'active',
  created_at timestamptz not null default now(),
  check (end_at > start_at)
);
create index memberships_user_idx on public.memberships (user_id, end_at desc);
create index memberships_end_idx on public.memberships (end_at) where status in ('active', 'expiring');

-- ---------------------------------------------------------------------------
-- Training
-- ---------------------------------------------------------------------------

create table public.exercises (
  id text primary key,
  slug text not null unique,
  name_fa text not null,
  name_en text not null,
  category_fa text not null,
  category_en text not null,
  level public.experience_level not null default 'beginner',
  equipment text[] not null default '{}',
  primary_muscles_fa text[] not null default '{}',
  primary_muscles_en text[] not null default '{}',
  secondary_muscles_fa text[] not null default '{}',
  secondary_muscles_en text[] not null default '{}',
  instructions_fa text[] not null default '{}',
  instructions_en text[] not null default '{}',
  mistakes_fa text[] not null default '{}',
  mistakes_en text[] not null default '{}',
  alternatives text[] not null default '{}',
  image text,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
create index exercises_category_idx on public.exercises (category_fa);

create table public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title_fa text not null,
  title_en text not null,
  goal public.goal_type not null,
  level public.experience_level not null,
  days jsonb not null check (jsonb_typeof(days) = 'array'),
  status public.plan_status not null default 'draft',
  created_by text not null check (created_by in ('ai', 'coach')),
  creator_id uuid references public.profiles (id) on delete set null,
  coach_note_fa text,
  history jsonb not null default '[]'::jsonb,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index workout_plans_user_status_idx on public.workout_plans (user_id, status) where deleted_at is null;
create unique index one_active_plan_per_user on public.workout_plans (user_id) where status = 'active' and deleted_at is null;

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid references public.workout_plans (id) on delete set null,
  day_id text,
  status public.session_status not null default 'active',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  entries jsonb not null default '[]'::jsonb,
  note_fa text,
  created_at timestamptz not null default now()
);
create index sessions_user_started_idx on public.workout_sessions (user_id, started_at desc);
create index sessions_status_idx on public.workout_sessions (status) where status = 'active';

-- ---------------------------------------------------------------------------
-- Nutrition
-- ---------------------------------------------------------------------------

create table public.food_items (
  id text primary key,
  name_fa text not null,
  name_en text not null,
  category_fa text not null,
  category_en text not null,
  kcal numeric(7,1) not null check (kcal >= 0),
  protein numeric(6,1) not null default 0,
  carbs numeric(6,1) not null default 0,
  fat numeric(6,1) not null default 0,
  fiber numeric(6,1),
  unit_fa text not null default '۱۰۰ گرم',
  unit_en text not null default '100 g',
  active boolean not null default true
);

create table public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title_fa text not null,
  title_en text not null,
  status public.plan_status not null default 'pending_review',
  kcal_target integer not null check (kcal_target > 0),
  protein_g integer not null,
  carbs_g integer not null,
  fat_g integer not null,
  meals jsonb not null default '[]'::jsonb,
  dietitian_note_fa text,
  created_by text not null default 'ai' check (created_by in ('ai', 'coach')),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index nutrition_plans_user_status_idx on public.nutrition_plans (user_id, status) where deleted_at is null;

create table public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  food_id text references public.food_items (id) on delete set null,
  name_fa text not null,
  grams numeric(7,1) not null check (grams > 0),
  kcal numeric(7,1) not null check (kcal >= 0),
  protein numeric(6,1) not null default 0,
  carbs numeric(6,1) not null default 0,
  fat numeric(6,1) not null default 0,
  meal text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  logged_at timestamptz not null default now(),
  day date generated always as ((logged_at at time zone 'Asia/Tehran')::date) stored,
  deleted_at timestamptz
);
create index food_logs_user_day_idx on public.food_logs (user_id, day) where deleted_at is null;

create table public.food_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  image_path text,
  provider public.ai_provider not null default 'local',
  status text not null default 'logged',
  confidence numeric(4,2) not null default 0.5 check (confidence between 0 and 1),
  items jsonb not null default '[]'::jsonb,
  totals jsonb not null default '{}'::jsonb,
  disclaimer_fa text not null,
  created_at timestamptz not null default now()
);
create index food_analyses_user_idx on public.food_analyses (user_id, created_at desc);

create table public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  cups smallint not null default 1 check (cups between 1 and 30),
  day date not null default ((now() at time zone 'Asia/Tehran')::date),
  created_at timestamptz not null default now(),
  unique (user_id, day, id)
);
create index water_logs_user_day_idx on public.water_logs (user_id, day);

-- ---------------------------------------------------------------------------
-- Progress, recovery, privacy-sensitive data
-- ---------------------------------------------------------------------------

create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  measured_on date not null default ((now() at time zone 'Asia/Tehran')::date),
  weight_kg numeric(5,1) not null check (weight_kg between 30 and 300),
  body_fat numeric(4,1) check (body_fat between 2 and 70),
  waist numeric(5,1),
  chest numeric(5,1),
  arm numeric(5,1),
  thigh numeric(5,1),
  hip numeric(5,1),
  created_at timestamptz not null default now(),
  unique (user_id, measured_on)
);
create index measurements_user_date_idx on public.body_measurements (user_id, measured_on desc);

create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  storage_path text not null,
  taken_on date not null default ((now() at time zone 'Asia/Tehran')::date),
  note text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index progress_photos_user_idx on public.progress_photos (user_id, taken_on desc) where deleted_at is null;

create table public.recovery_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default ((now() at time zone 'Asia/Tehran')::date),
  sleep_hours numeric(4,1) not null check (sleep_hours between 0 and 16),
  sleep_quality smallint not null check (sleep_quality between 1 and 10),
  energy smallint not null check (energy between 1 and 10),
  soreness smallint not null check (soreness between 1 and 10),
  stress smallint not null check (stress between 1 and 10),
  score smallint not null check (score between 0 and 100),
  advice_fa text[] not null default '{}',
  red_flags text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, day)
);

-- ---------------------------------------------------------------------------
-- Community & gamification
-- ---------------------------------------------------------------------------

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'general' check (kind in ('general', 'progress', 'pr', 'question')),
  text text not null check (char_length(text) between 1 and 2000),
  status public.post_status not null default 'published',
  likes uuid[] not null default '{}',
  reported_by uuid[] not null default '{}',
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index posts_created_idx on public.posts (created_at desc) where deleted_at is null and status = 'published';

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 1000),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title_fa text not null,
  title_en text not null,
  description_fa text not null,
  description_en text not null,
  metric public.challenge_metric not null,
  target numeric(10,1) not null check (target > 0),
  unit_fa text not null,
  unit_en text not null,
  starts_on date not null,
  ends_on date not null,
  participants uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table public.achievements (
  id text primary key,
  key text not null unique,
  title_fa text not null,
  title_en text not null,
  description_fa text not null,
  description_en text not null,
  icon text not null,
  points integer not null default 0
);

create table public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

-- ---------------------------------------------------------------------------
-- Classes, attendance, finance
-- ---------------------------------------------------------------------------

create table public.gym_classes (
  id uuid primary key default gen_random_uuid(),
  title_fa text not null,
  title_en text not null,
  coach_id uuid not null references public.profiles (id),
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  duration_min smallint not null check (duration_min between 15 and 240),
  capacity smallint not null check (capacity between 1 and 200),
  room_fa text not null,
  room_en text not null,
  intensity public.class_intensity not null default 'medium',
  description_fa text not null default '',
  description_en text not null default '',
  active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index classes_day_idx on public.gym_classes (day_of_week, start_time) where deleted_at is null;

create table public.class_bookings (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.gym_classes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.booking_status not null default 'booked',
  booked_at timestamptz not null default now(),
  unique (class_id, user_id)
);
create index bookings_user_idx on public.class_bookings (user_id, status);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  at timestamptz not null default now(),
  source public.attendance_source not null default 'manual',
  actor_id uuid references public.profiles (id) on delete set null
);
create index attendance_user_at_idx on public.attendance (user_id, at desc);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  type public.payment_type not null,
  title_fa text not null,
  amount integer not null check (amount >= 0),
  paid_at timestamptz not null default now(),
  method public.payment_method not null,
  status public.payment_status not null default 'paid',
  invoice_no text not null unique,
  created_at timestamptz not null default now()
);
create index payments_paid_at_idx on public.payments (paid_at desc);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  title_fa text not null,
  category public.expense_category not null,
  amount integer not null check (amount >= 0),
  spent_on date not null default ((now() at time zone 'Asia/Tehran')::date),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- CRM, notifications
-- ---------------------------------------------------------------------------

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name_fa text not null,
  segment public.campaign_segment not null,
  message_fa text not null,
  audience uuid[] not null default '{}',
  returned_user_ids uuid[] not null default '{}',
  sent_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  title_fa text not null,
  title_en text not null,
  body_fa text not null,
  body_en text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read = false;

create table public.notification_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  workout boolean not null default true,
  nutrition boolean not null default true,
  classes boolean not null default true,
  expiry boolean not null default true,
  community boolean not null default true,
  email boolean not null default false,
  sms boolean not null default false,
  push boolean not null default true
);

-- ---------------------------------------------------------------------------
-- AI control plane
-- ---------------------------------------------------------------------------

create table public.ai_agents (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  workflow_id text not null,
  name_fa text not null,
  name_en text not null,
  desc_fa text not null,
  desc_en text not null,
  model text not null default 'local-deterministic',
  enabled boolean not null default false,
  system_prompt text not null,
  prompt_version integer not null default 1 check (prompt_version > 0),
  tools text[] not null default '{}',
  timeout_sec smallint not null default 30 check (timeout_sec between 5 and 300),
  monthly_limit_usd numeric(8,2) not null default 5 check (monthly_limit_usd >= 0),
  access_role public.user_role[] not null default '{member}',
  last_run_at timestamptz,
  stats jsonb not null default '{"runs":0,"errors":0,"avgMs":0}'::jsonb,
  icon text not null default 'bot',
  updated_at timestamptz not null default now()
);

create table public.prompt_versions (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.ai_agents (id) on delete cascade,
  version integer not null,
  prompt text not null,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (agent_id, version)
);

create table public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid references public.ai_agents (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  at timestamptz not null default now(),
  tokens_in integer not null default 0,
  tokens_out integer not null default 0,
  cost_usd numeric(8,5) not null default 0,
  ms integer not null default 0,
  ok boolean not null default true,
  provider public.ai_provider not null default 'local',
  error text
);
create index ai_usage_at_idx on public.ai_usage_logs (at desc);
create index ai_usage_agent_month_idx on public.ai_usage_logs (agent_id, at desc);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  agent_code text not null,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, agent_code)
);

create table public.knowledge_docs (
  id uuid primary key default gen_random_uuid(),
  title_fa text not null,
  title_en text not null,
  category public.knowledge_category not null,
  content_fa text not null,
  content_en text not null,
  search tsvector generated always as (to_tsvector('simple', title_fa || ' ' || title_en || ' ' || content_fa || ' ' || content_en)) stored,
  updated_at timestamptz not null default now()
);
create index knowledge_search_idx on public.knowledge_docs using gin (search);

create table public.automation_logs (
  id uuid primary key default gen_random_uuid(),
  workflow_id text not null,
  name text not null,
  at timestamptz not null default now(),
  status public.workflow_status not null,
  ms integer not null default 0,
  note text
);
create index automation_logs_at_idx on public.automation_logs (at desc);
create index automation_logs_workflow_idx on public.automation_logs (workflow_id, at desc);

create table public.idempotency_keys (
  key text primary key,
  workflow_id text not null,
  response jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);
create index idempotency_expiry_idx on public.idempotency_keys (expires_at);

-- ---------------------------------------------------------------------------
-- Club content, feedback, audit
-- ---------------------------------------------------------------------------

create table public.equipment (
  id text primary key,
  slug text not null unique,
  name_fa text not null,
  name_en text not null,
  category_fa text not null,
  category_en text not null,
  muscles_fa text[] not null default '{}',
  muscles_en text[] not null default '{}',
  how_fa text[] not null default '{}',
  how_en text[] not null default '{}',
  mistakes_fa text[] not null default '{}',
  mistakes_en text[] not null default '{}',
  alternatives text[] not null default '{}',
  image text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.coach_feedback (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  text_fa text not null check (char_length(text_fa) between 1 and 2000),
  kind public.feedback_kind not null default 'general',
  at timestamptz not null default now()
);
create index coach_feedback_member_idx on public.coach_feedback (member_id, at desc);

create table public.club_settings (
  id boolean primary key default true check (id),
  club_name_fa text not null,
  club_name_en text not null,
  slogan_fa text not null,
  slogan_en text not null,
  phone text not null,
  instagram text not null,
  address_fa text not null,
  address_en text not null,
  hours_fa text not null,
  hours_en text not null,
  map_url text not null,
  ai_provider public.ai_provider not null default 'local',
  n8n_configured boolean not null default false,
  openai_configured boolean not null default false,
  notification_email boolean not null default false,
  notification_sms boolean not null default false,
  maintenance_mode boolean not null default false,
  data_retention_days integer not null default 365 check (data_retention_days >= 30),
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb not null default '{}'::jsonb
);
create index audit_logs_at_idx on public.audit_logs (at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, at desc);

-- ---------------------------------------------------------------------------
-- Shared triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'athlete_profiles', 'exercises', 'workout_plans', 'nutrition_plans',
    'ai_agents', 'ai_conversations', 'knowledge_docs', 'equipment', 'club_settings'
  ]
  loop
    execute format(
      'create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name, table_name
    );
  end loop;
end;
$$;

create or replace function public.audit_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  entity_id text;
begin
  entity_id := coalesce((to_jsonb(new) ->> 'id'), (to_jsonb(old) ->> 'id'));
  insert into public.audit_logs (actor_id, action, entity, entity_id, detail)
  values (
    actor,
    lower(tg_op),
    tg_table_name,
    entity_id,
    jsonb_build_object('schema', tg_table_schema, 'table', tg_table_name)
  );
  return coalesce(new, old);
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'workout_plans', 'memberships', 'payments', 'expenses', 'ai_agents',
    'club_settings', 'campaigns', 'class_bookings'
  ]
  loop
    execute format(
      'create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_row()',
      table_name, table_name
    );
  end loop;
end;
$$;

-- Soft-delete helpers keep financial history while removing personal data.
create or replace function public.soft_delete_profile(target uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() <> target and not public.is_admin() then
    raise exception 'not authorized';
  end if;
  update public.profiles
     set status = 'inactive',
         deleted_at = now(),
         name_fa = 'کاربر حذف‌شده',
         name_en = 'Deleted member',
         email = concat('deleted+', target, '@keivan.invalid'),
         phone = '0000000000'
   where id = target;
  delete from public.athlete_profiles where user_id = target;
  delete from public.progress_photos where user_id = target;
  delete from public.recovery_logs where user_id = target;
  delete from public.ai_conversations where user_id = target;
end;
$$;
