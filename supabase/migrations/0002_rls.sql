-- KEIVAN FITNESS — Row Level Security, grants and storage policies

-- ---------------------------------------------------------------------------
-- Role helpers (security definer avoids recursive RLS lookups on profiles)
-- ---------------------------------------------------------------------------

create or replace function public.current_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles
   where id = auth.uid() and deleted_at is null and status = 'active';
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_role() = 'admin', false);
$$;

create or replace function public.has_role(roles public.user_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_role() = any (roles), false);
$$;

create or replace function public.is_assigned_coach(member uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profiles p
     where p.id = member
       and p.coach_id = auth.uid()
       and p.deleted_at is null
       and exists (
         select 1 from public.profiles c
          where c.id = auth.uid() and c.role = 'coach' and c.status = 'active'
       )
  );
$$;

create or replace function public.can_view_member(member uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select member = auth.uid() or public.is_admin() or public.is_assigned_coach(member);
$$;

-- Members may edit their own profile but must never change their own role.
create or replace function public.guard_profile_self_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() = new.id and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'role changes require an administrator';
    end if;
    if new.coach_id is distinct from old.coach_id then
      raise exception 'coach assignment requires an administrator';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_self_update
  before update on public.profiles
  for each row execute function public.guard_profile_self_update();

-- Sign-up creates a member profile. Role is always forced to member; only an
-- administrator may elevate an account afterwards.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_fa text;
  display_en text;
  safe_phone text;
begin
  display_fa := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name_fa'), ''), 'عضو جدید');
  display_en := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name_en'), ''), 'New member');
  safe_phone := coalesce(new.raw_user_meta_data ->> 'phone', '');
  if safe_phone !~ '^[0-9+ -]{8,20}$' then
    safe_phone := '0000000000';
  end if;
  insert into public.profiles (id, role, name_fa, name_en, email, phone)
  values (
    new.id,
    'member',
    case when char_length(display_fa) >= 2 then left(display_fa, 80) else 'عضو جدید' end,
    case when char_length(display_en) >= 2 then left(display_en, 80) else 'New member' end,
    coalesce(new.email, concat('user+', new.id, '@keivan.invalid')),
    safe_phone
  )
  on conflict (id) do nothing;
  insert into public.notification_prefs (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'athlete_profiles', 'membership_plans', 'memberships', 'exercises',
    'workout_plans', 'workout_sessions', 'food_items', 'nutrition_plans', 'food_logs',
    'food_analyses', 'water_logs', 'body_measurements', 'progress_photos', 'recovery_logs',
    'posts', 'comments', 'challenges', 'achievements', 'user_achievements',
    'gym_classes', 'class_bookings', 'attendance', 'payments', 'expenses',
    'campaigns', 'notifications', 'notification_prefs', 'ai_agents', 'prompt_versions',
    'ai_usage_logs', 'ai_conversations', 'knowledge_docs', 'automation_logs',
    'idempotency_keys', 'equipment', 'coach_feedback', 'club_settings', 'audit_logs'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants (RLS still decides which rows)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;
grant select on public.club_settings, public.equipment, public.membership_plans,
  public.exercises, public.food_items, public.achievements, public.challenges
  to anon;
grant all on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Profiles & athlete data
-- ---------------------------------------------------------------------------

create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.is_admin()
    or public.is_assigned_coach(id)
    or public.has_role(array['receptionist', 'manager']::public.user_role[])
    or public.has_role(array['nutritionist']::public.user_role[])
  );

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy profiles_admin_all on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy athlete_profiles_select on public.athlete_profiles
  for select to authenticated
  using (
    public.can_view_member(user_id)
    or public.has_role(array['nutritionist']::public.user_role[])
  );

create policy athlete_profiles_self_write on public.athlete_profiles
  for insert to authenticated
  with check (user_id = auth.uid());

create policy athlete_profiles_self_update on public.athlete_profiles
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy athlete_profiles_coach_read on public.athlete_profiles
  for select to authenticated
  using (public.is_assigned_coach(user_id));

-- ---------------------------------------------------------------------------
-- Membership & training
-- ---------------------------------------------------------------------------

create policy membership_plans_read on public.membership_plans
  for select to anon, authenticated using (active);

create policy membership_plans_admin on public.membership_plans
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy memberships_select on public.memberships
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.is_assigned_coach(user_id));

create policy memberships_admin on public.memberships
  for all to authenticated
  using (public.has_role(array['admin', 'receptionist']::public.user_role[]))
  with check (public.has_role(array['admin', 'receptionist']::public.user_role[]));

create policy exercises_read on public.exercises
  for select to anon, authenticated using (active);

create policy exercises_admin on public.exercises
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy plans_select on public.workout_plans
  for select to authenticated
  using (deleted_at is null and public.can_view_member(user_id));

create policy plans_member_insert on public.workout_plans
  for insert to authenticated
  with check (user_id = auth.uid() and status in ('draft', 'pending_review'));

create policy plans_member_update on public.workout_plans
  for update to authenticated
  using (user_id = auth.uid() and status in ('draft', 'pending_review'))
  with check (user_id = auth.uid() and status in ('draft', 'pending_review'));

create policy plans_coach_review on public.workout_plans
  for update to authenticated
  using (public.is_assigned_coach(user_id) or public.is_admin())
  with check (public.is_assigned_coach(user_id) or public.is_admin());

create policy sessions_select on public.workout_sessions
  for select to authenticated using (public.can_view_member(user_id));

create policy sessions_owner_write on public.workout_sessions
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Nutrition
-- ---------------------------------------------------------------------------

create policy food_items_read on public.food_items
  for select to anon, authenticated using (active);

create policy food_items_admin on public.food_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy nutrition_plans_select on public.nutrition_plans
  for select to authenticated
  using (
    deleted_at is null
    and (public.can_view_member(user_id) or public.has_role(array['nutritionist']::public.user_role[]))
  );

create policy nutrition_plans_member_insert on public.nutrition_plans
  for insert to authenticated
  with check (user_id = auth.uid() and status in ('draft', 'pending_review'));

create policy nutrition_plans_member_update on public.nutrition_plans
  for update to authenticated
  using (user_id = auth.uid() and status in ('draft', 'pending_review'))
  with check (user_id = auth.uid() and status in ('draft', 'pending_review'));

create policy nutrition_plans_reviewer_update on public.nutrition_plans
  for update to authenticated
  using (
    public.is_admin()
    or public.has_role(array['nutritionist']::public.user_role[])
    or (public.is_assigned_coach(user_id) and public.has_role(array['coach']::public.user_role[]))
  )
  with check (
    public.is_admin()
    or public.has_role(array['nutritionist']::public.user_role[])
    or (public.is_assigned_coach(user_id) and public.has_role(array['coach']::public.user_role[]))
  );

create policy food_logs_owner on public.food_logs
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy food_analyses_owner on public.food_analyses
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy water_logs_owner on public.water_logs
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Progress & recovery. Photos and recovery are member/admin only.
-- ---------------------------------------------------------------------------

create policy measurements_select on public.body_measurements
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.is_assigned_coach(user_id));

create policy measurements_owner_write on public.body_measurements
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy progress_photos_private on public.progress_photos
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy recovery_logs_private on public.recovery_logs
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Community & gamification
-- ---------------------------------------------------------------------------

create policy posts_read on public.posts
  for select to authenticated
  using (deleted_at is null and status = 'published');

create policy posts_insert on public.posts
  for insert to authenticated
  with check (user_id = auth.uid());

create policy posts_owner_update on public.posts
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy posts_owner_delete on public.posts
  for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy comments_read on public.comments
  for select to authenticated
  using (deleted_at is null and exists (
    select 1 from public.posts p
     where p.id = post_id and p.deleted_at is null and p.status = 'published'
  ));

create policy comments_insert on public.comments
  for insert to authenticated
  with check (user_id = auth.uid());

create policy comments_owner on public.comments
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy comments_delete on public.comments
  for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy challenges_read on public.challenges
  for select to anon, authenticated using (true);

create policy challenges_admin on public.challenges
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy achievements_read on public.achievements
  for select to anon, authenticated using (true);

create policy achievements_admin on public.achievements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy user_achievements_read on public.user_achievements
  for select to authenticated
  using (user_id = auth.uid() or public.can_view_member(user_id));

-- ---------------------------------------------------------------------------
-- Classes, attendance, finance
-- ---------------------------------------------------------------------------

create policy classes_read on public.gym_classes
  for select to authenticated using (deleted_at is null and active);

create policy classes_admin on public.gym_classes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy bookings_select on public.class_bookings
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.is_assigned_coach(user_id));

create policy bookings_owner on public.class_bookings
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy attendance_select on public.attendance
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.is_assigned_coach(user_id)
    or public.has_role(array['receptionist']::public.user_role[])
  );

create policy attendance_staff_insert on public.attendance
  for insert to authenticated
  with check (public.has_role(array['receptionist', 'admin']::public.user_role[]) or user_id = auth.uid());

create policy payments_select on public.payments
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.has_role(array['manager']::public.user_role[])
  );

create policy payments_admin on public.payments
  for all to authenticated
  using (public.has_role(array['admin', 'manager']::public.user_role[]))
  with check (public.has_role(array['admin', 'manager']::public.user_role[]));

create policy expenses_admin on public.expenses
  for all to authenticated
  using (public.has_role(array['admin', 'manager']::public.user_role[]))
  with check (public.has_role(array['admin', 'manager']::public.user_role[]));

-- ---------------------------------------------------------------------------
-- CRM, notifications
-- ---------------------------------------------------------------------------

create policy campaigns_admin on public.campaigns
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy notifications_owner on public.notifications
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy notification_prefs_owner on public.notification_prefs
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- AI control plane. Only the server may execute agents or write usage.
-- ---------------------------------------------------------------------------

create policy ai_agents_read on public.ai_agents
  for select to authenticated using (enabled or public.is_admin());

create policy ai_agents_admin on public.ai_agents
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy prompt_versions_admin on public.prompt_versions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy ai_usage_select on public.ai_usage_logs
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy ai_conversations_owner on public.ai_conversations
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy knowledge_read on public.knowledge_docs
  for select to authenticated using (true);

create policy knowledge_admin on public.knowledge_docs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy automation_admin on public.automation_logs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- idempotency_keys intentionally has no policies: service role only.

-- ---------------------------------------------------------------------------
-- Public content, coach feedback, settings, audit
-- ---------------------------------------------------------------------------

create policy equipment_read on public.equipment
  for select to anon, authenticated using (deleted_at is null);

create policy equipment_admin on public.equipment
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy feedback_read on public.coach_feedback
  for select to authenticated
  using (member_id = auth.uid() or coach_id = auth.uid() or public.is_admin());

create policy feedback_coach_insert on public.coach_feedback
  for insert to authenticated
  with check (
    public.is_admin()
    or (
      coach_id = auth.uid()
      and public.is_assigned_coach(member_id)
      and public.has_role(array['coach']::public.user_role[])
    )
  );

create policy settings_read on public.club_settings
  for select to anon, authenticated using (true);

create policy settings_admin on public.club_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy audit_admin_read on public.audit_logs
  for select to authenticated using (public.is_admin());

-- Audit rows are written only by triggers (security definer); no insert policy.

-- ---------------------------------------------------------------------------
-- Storage: private progress photos, owner-only path prefix
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('progress-photos', 'progress-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy progress_photos_upload on storage.objects
  for insert to authenticated
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy progress_photos_read on storage.objects
  for select to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy progress_photos_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);
