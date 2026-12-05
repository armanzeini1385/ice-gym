-- KEIVAN FITNESS — retire the group-class system, widen staff roles
-- The club now sells bookable services per space; class tables and enum
-- values are removed instead of being left as dead schema.

-- ---------------------------------------------------------------------------
-- Role values used by the service ecosystem
-- ---------------------------------------------------------------------------

alter type public.user_role add value if not exists 'super_admin';
alter type public.user_role add value if not exists 'chef';
alter type public.user_role add value if not exists 'specialist';

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.current_role() in ('admin', 'super_admin'),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- Drop class tables (policies and indexes go with them)
-- ---------------------------------------------------------------------------

drop policy if exists classes_read on public.gym_classes;
drop policy if exists classes_admin on public.gym_classes;
drop policy if exists bookings_select on public.class_bookings;
drop policy if exists bookings_owner on public.class_bookings;

drop table if exists public.class_bookings;
drop table if exists public.gym_classes;

drop type if exists public.class_intensity;
drop type if exists public.booking_status;

-- ---------------------------------------------------------------------------
-- Rebuild enums without class values
-- ---------------------------------------------------------------------------

alter type public.notification_kind rename to notification_kind_legacy;
create type public.notification_kind as enum (
  'workout', 'nutrition', 'service', 'membership',
  'community', 'system', 'achievement', 'recovery'
);
alter table public.notifications
  alter column kind type public.notification_kind
  using (case when kind::text = 'class' then 'service' else kind::text end)::public.notification_kind;
drop type public.notification_kind_legacy;

alter type public.challenge_metric rename to challenge_metric_legacy;
create type public.challenge_metric as enum ('sessions', 'volume', 'streak', 'steps');
alter table public.challenges
  alter column metric type public.challenge_metric
  using (case when metric::text = 'classes' then 'sessions' else metric::text end)::public.challenge_metric;
drop type public.challenge_metric_legacy;

alter table public.notification_prefs drop column if exists classes;

-- ---------------------------------------------------------------------------
-- Clean class wording out of seeded content
-- ---------------------------------------------------------------------------

update public.membership_plans
   set features_fa = array_replace(features_fa, 'رزرو کلاس‌های گروهی', 'رزرو خدمات باشگاه'),
       features_en = array_replace(features_en, 'Group class booking', 'Club service booking');

update public.knowledge_docs
   set content_fa = replace(content_fa, 'رزرو کلاس تا ۳ ساعت قبل قابل لغو است و در صورت لغو، نفر اول لیست انتظار جایگزین می‌شود.', 'رزرو سرویس تا ۳ ساعت قبل قابل لغو است و در صورت لغو، نفر اول لیست انتظار جایگزین می‌شود.'),
       content_en = replace(content_en, 'Class cancellation is allowed up to 3 hours before; the first person on the waiting list is promoted.', 'Service cancellation is allowed up to 3 hours before; the first person on the waiting list is promoted.')
 where category = 'club';
