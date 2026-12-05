-- KEIVAN FITNESS — seed configuration and real content libraries
-- Generated from src/data seed by scripts/generate-seed.mjs. Safe to re-run.

-- Club identity
insert into public.club_settings (
  id, club_name_fa, club_name_en, slogan_fa, slogan_en, phone, instagram,
  address_fa, address_en, hours_fa, hours_en, map_url, ai_provider,
  n8n_configured, openai_configured, notification_email, notification_sms,
  maintenance_mode, data_retention_days
) values (
  true,
  'مجموعه ورزشی کیوان صدرا', 'Keivan Sadra Sports Complex',
  'بدن تو. هدف تو. مربی هوش مصنوعی تو.', 'Your Body. Your Goals. Your AI Coach.',
  '09173390032', 'k1.gym.sport',
  'شیراز، صدرا، گرین لند — مجموعه ورزشی کیوان',
  'Sadra, Green Land, Shiraz — Keivan Sports Complex',
  'شنبه تا چهارشنبه ۶ صبح تا ۱۲ شب • پنجشنبه ۶ صبح تا ۱۲ شب',
  'Sat–Wed 6 AM – 12 AM • Thu 6 AM – 12 AM',
  'https://www.google.com/maps/place/%D9%85%D8%AC%D9%85%D9%88%D8%B9%D9%87+%D9%88%D8%B1%D8%B2%D8%B4%DB%8C+%DA%A9%DB%8C%D9%88%D8%A7%D9%86/@29.7938922,52.4895909,17z',
  'local', false, false, false, false, false, 365
)
on conflict (id) do update set
  club_name_fa = excluded.club_name_fa,
  club_name_en = excluded.club_name_en,
  slogan_fa = excluded.slogan_fa,
  slogan_en = excluded.slogan_en,
  phone = excluded.phone,
  instagram = excluded.instagram,
  address_fa = excluded.address_fa,
  address_en = excluded.address_en,
  hours_fa = excluded.hours_fa,
  hours_en = excluded.hours_en,
  map_url = excluded.map_url,
  updated_at = now();

-- Membership plans
insert into public.membership_plans (name_fa, name_en, duration_days, price, features_fa, features_en, sort_order)
select 'اشتراک پایه', 'Basic', 30, 2500000,
  array['دسترسی کامل به سالن بدنسازی', 'برنامه تمرینی هوشمند', 'ثبت پیشرفت بدن', 'پشتیبانی اپلیکیشن']::text[], array['Full gym access', 'Smart workout plan', 'Body progress tracking', 'App support']::text[], 0
where not exists (select 1 from public.membership_plans where name_en = 'Basic');
insert into public.membership_plans (name_fa, name_en, duration_days, price, features_fa, features_en, sort_order)
select 'اشتراک حرفه‌ای', 'Pro', 90, 6900000,
  array['تمام امکانات پایه', 'برنامه غذایی هوشمند', 'اسکنر غذا', 'رزرو کلاس‌های گروهی', 'مربی صوتی پیشرفته']::text[], array['Everything in Basic', 'Smart nutrition plan', 'Food scanner', 'Group class booking', 'Advanced voice coach']::text[], 1
where not exists (select 1 from public.membership_plans where name_en = 'Pro');
insert into public.membership_plans (name_fa, name_en, duration_days, price, features_fa, features_en, sort_order)
select 'اشتراک ویژه', 'Elite', 180, 12500000,
  array['تمام امکانات حرفه‌ای', 'دو جلسه مربی خصوصی', 'تحلیل ترکیب بدن', 'دسترسی استخر و سونا', 'مشاوره تغذیه اختصاصی']::text[], array['Everything in Pro', '2 private coaching sessions', 'Body composition analysis', 'Pool & sauna access', 'Dedicated nutrition consult']::text[], 2
where not exists (select 1 from public.membership_plans where name_en = 'Elite');

-- Exercise library
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-bench-press', 'barbell-bench-press', 'پرس سینه هالتر', 'Barbell Bench Press', 'سینه', 'Chest',
  'intermediate', array['barbell', 'bench']::text[],
  array['سینه بزرگ']::text[], array['Pectoralis major']::text[],
  array['سرشانه جلو', 'پشت بازو']::text[], array['Front delts', 'Triceps']::text[],
  array['روی نیمکت دراز بکشید، پاها را محکم روی زمین بگذارید و هالتر را کمی بازتر از عرض شانه بگیرید.', 'هالتر را با کنترل تا روی سینه پایین بیاورید، سپس بدون قفل کردن آرنج به بالا فشار دهید.']::text[], array['Lie on the bench with feet planted and grip the bar slightly wider than shoulder width.', 'Lower the bar under control to your chest, then press up without locking the elbows hard.']::text[],
  array['بالا بردن باسن از نیمکت', 'باز کردن آرنج بیش از ۹۰ درجه']::text[], array['Lifting hips off the bench', 'Flaring elbows beyond 90 degrees']::text[], array['ex-incline-dumbbell', 'ex-chest-press-machine', 'ex-push-up']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-incline-dumbbell', 'incline-dumbbell-press', 'پرس بالاسینه دمبل', 'Incline Dumbbell Press', 'سینه', 'Chest',
  'intermediate', array['dumbbell', 'bench']::text[],
  array['سینه بالا']::text[], array['Upper chest']::text[],
  array['سرشانه جلو', 'پشت بازو']::text[], array['Front delts', 'Triceps']::text[],
  array['نیمکت را روی شیب ۳۰ درجه تنظیم کنید و دمبل‌ها را در سطح سینه نگه دارید.', 'دمبل‌ها را به سمت بالا و کمی inward فشار دهید و در پایین کشش را حس کنید.']::text[], array['Set the bench to a 30-degree incline and hold dumbbells at chest level.', 'Press up and slightly inward, feeling the stretch at the bottom.']::text[],
  array['شیب بیش از حد نیمکت', 'پایین آوردن دمبل تا درد شانه']::text[], array['Bench incline too steep', 'Lowering too far and straining the shoulder']::text[], array['ex-bench-press', 'ex-chest-press-machine']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-cable-fly', 'cable-fly', 'کراس اور سیم‌کش', 'Cable Fly', 'سینه', 'Chest',
  'beginner', array['cable']::text[],
  array['سینه داخلی']::text[], array['Inner chest']::text[],
  array['سرشانه جلو']::text[], array['Front delts']::text[],
  array['دسته‌های سیم‌کش را در ارتفاع سینه بگیرید و کمی به جلو قدم بردارید.', 'با آرنج کمی خم، دست‌ها را در یک قوس به هم نزدیک کنید و با کنترل برگردید.']::text[], array['Hold handles at chest height and step slightly forward.', 'With a soft elbow bend, bring the handles together in an arc and return with control.']::text[],
  array['استفاده از وزن زیاد و تاب دادن', 'قفل کردن کامل آرنج']::text[], array['Using too much weight and swinging', 'Fully locking the elbows']::text[], array['ex-chest-press-machine', 'ex-incline-dumbbell']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-push-up', 'push-up', 'شنا سوئدی', 'Push-up', 'سینه', 'Chest',
  'beginner', array['bodyweight']::text[],
  array['سینه']::text[], array['Chest']::text[],
  array['پشت بازو', 'مرکز بدن']::text[], array['Triceps', 'Core']::text[],
  array['دست‌ها را کمی بازتر از شانه روی زمین بگذارید و بدن را یک خط مستقیم نگه دارید.', 'سینه را تا نزدیک زمین پایین بیاورید و به بالا فشار دهید.']::text[], array['Place hands slightly wider than shoulders and keep a straight body line.', 'Lower your chest toward the floor and press back up.']::text[],
  array['افتادن کمر', 'جلو آمدن سر']::text[], array['Sagging hips', 'Pushing the head forward']::text[], array['ex-bench-press', 'ex-chest-press-machine']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-chest-press-machine', 'chest-press-machine', 'پرس سینه دستگاه', 'Chest Press Machine', 'سینه', 'Chest',
  'beginner', array['machine']::text[],
  array['سینه']::text[], array['Chest']::text[],
  array['پشت بازو']::text[], array['Triceps']::text[],
  array['ارتفاع صندلی را طوری تنظیم کنید که دسته‌ها هم‌سطح سینه باشند.', 'دسته‌ها را به جلو فشار دهید و در بازگشت کشش سینه را حفظ کنید.']::text[], array['Set the seat so the handles align with your chest.', 'Press the handles forward and keep chest tension on the return.']::text[],
  array['تنظیم نبودن صندلی', 'رها کردن سریع وزنه']::text[], array['Wrong seat height', 'Letting the weight drop fast']::text[], array['ex-bench-press', 'ex-push-up']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-lat-pulldown', 'lat-pulldown', 'لت پول‌داون', 'Lat Pulldown', 'پشت', 'Back',
  'beginner', array['machine']::text[],
  array['پشتی بزرگ']::text[], array['Latissimus dorsi']::text[],
  array['بازو جلو', 'میانی پشت']::text[], array['Biceps', 'Mid back']::text[],
  array['زانوها را زیر پد قرار دهید و میله را کمی بازتر از شانه بگیرید.', 'میله را تا بالای سینه پایین بکشید، آرنج‌ها را پایین بیاورید و با کنترل برگردید.']::text[], array['Secure knees under the pad and grip the bar slightly wider than shoulders.', 'Pull the bar to your upper chest, drive elbows down, and return with control.']::text[],
  array['کشیدن میله پشت گردن', 'تاب دادن بدن برای وزنه بیشتر']::text[], array['Pulling the bar behind the neck', 'Swinging the torso for momentum']::text[], array['ex-pull-up', 'ex-seated-row']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-barbell-row', 'barbell-row', 'زیربغل هالتر خم', 'Barbell Row', 'پشت', 'Back',
  'intermediate', array['barbell']::text[],
  array['پشتی بزرگ']::text[], array['Lats']::text[],
  array['ذوزنقه', 'میانی پشت', 'بازو جلو']::text[], array['Traps', 'Mid back', 'Biceps']::text[],
  array['هالتر را به عرض شانه بگیرید، لگن را عقب ببرید و ستون فقرات را صاف نگه دارید.', 'میله را به سمت ناف بکشید و تیغه‌های شانه را به هم نزدیک کنید.']::text[], array['Grip the bar shoulder-width, hinge at the hips and keep a neutral spine.', 'Pull the bar toward your navel and squeeze the shoulder blades.']::text[],
  array['گرد کردن کمر', 'استفاده از حرکت مومنتوم']::text[], array['Rounding the lower back', 'Using momentum']::text[], array['ex-seated-row', 'ex-dumbbell-row']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-seated-row', 'seated-cable-row', 'قایقی سیم‌کش', 'Seated Cable Row', 'پشت', 'Back',
  'beginner', array['cable']::text[],
  array['میانی پشت']::text[], array['Mid back']::text[],
  array['پشتی بزرگ', 'بازو جلو']::text[], array['Lats', 'Biceps']::text[],
  array['نشسته، کمر صاف و دسته را بگیرید؛ زانوها کمی خم باشند.', 'دسته را به سمت شکم بکشید، آرنج‌ها نزدیک بدن و سپس با کنترل رها کنید.']::text[], array['Sit tall with a neutral spine and grab the handle, knees slightly bent.', 'Pull the handle to your abdomen with elbows close, then release with control.']::text[],
  array['تاب دادن تنه', 'بالا کشیدن شانه‌ها']::text[], array['Rocking the torso', 'Shrugging the shoulders']::text[], array['ex-barbell-row', 'ex-lat-pulldown']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-pull-up', 'pull-up', 'بارفیکس', 'Pull-up', 'پشت', 'Back',
  'advanced', array['bodyweight']::text[],
  array['پشتی بزرگ']::text[], array['Lats']::text[],
  array['بازو جلو', 'مرکز بدن']::text[], array['Biceps', 'Core']::text[],
  array['میله را به عرض شانه بگیرید و از حالت آویزان شروع کنید.', 'بدن را تا رسیدن چانه به میله بالا بکشید و آهسته پایین بیایید.']::text[], array['Hang from the bar with a shoulder-width grip.', 'Pull until your chin clears the bar, then lower slowly.']::text[],
  array['تاب دادن بدن', 'نیمه‌کاره رها کردن']::text[], array['Kipping excessively', 'Dropping down without control']::text[], array['ex-lat-pulldown', 'ex-seated-row']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-dumbbell-row', 'one-arm-dumbbell-row', 'زیربغل دمبل تک‌دست', 'One-arm Dumbbell Row', 'پشت', 'Back',
  'beginner', array['dumbbell', 'bench']::text[],
  array['پشتی بزرگ']::text[], array['Lats']::text[],
  array['میانی پشت', 'بازو جلو']::text[], array['Mid back', 'Biceps']::text[],
  array['یک دست و زانو را روی نیمکت بگذارید و کمر را صاف نگه دارید.', 'دمبل را به سمت لگن بکشید و در پایین کشش را کنترل کنید.']::text[], array['Support one hand and knee on the bench with a flat back.', 'Row the dumbbell toward your hip and control the stretch at the bottom.']::text[],
  array['چرخش تنه', 'کشیدن به سمت شانه']::text[], array['Rotating the torso', 'Row toward the shoulder']::text[], array['ex-seated-row', 'ex-barbell-row']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-overhead-press', 'overhead-press', 'پرس سرشانه هالتر', 'Overhead Press', 'سرشانه', 'Shoulders',
  'intermediate', array['barbell']::text[],
  array['سرشانه']::text[], array['Shoulders']::text[],
  array['پشت بازو', 'مرکز بدن']::text[], array['Triceps', 'Core']::text[],
  array['هالتر را جلوی شانه‌ها بگیرید و شکم را سفت کنید.', 'میله را بالای سر ببرید بدون قوس دادن کمر و با کنترل پایین بیاورید.']::text[], array['Hold the bar at shoulder level and brace your core.', 'Press overhead without arching the lower back and lower with control.']::text[],
  array['قوس زیاد کمر', 'قفل کردن زانوها']::text[], array['Overarching the back', 'Bouncing at the knees']::text[], array['ex-lateral-raise', 'ex-shoulder-press-machine']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-lateral-raise', 'lateral-raise', 'نشر از جانب دمبل', 'Dumbbell Lateral Raise', 'سرشانه', 'Shoulders',
  'beginner', array['dumbbell']::text[],
  array['سرشانه میانی']::text[], array['Lateral delts']::text[],
  array['ذوزنقه']::text[], array['Traps']::text[],
  array['دمبل‌ها را کنار بدن بگیرید و آرنج را کمی خم کنید.', 'دست‌ها را تا ارتفاع شانه بالا ببرید و آهسته پایین بیاورید.']::text[], array['Hold dumbbells at your sides with a slight elbow bend.', 'Raise to shoulder height and lower slowly.']::text[],
  array['تاب دادن بدن', 'بالا بردن شانه‌ها']::text[], array['Swinging the body', 'Shrugging the shoulders']::text[], array['ex-face-pull', 'ex-rear-delt-fly']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-face-pull', 'face-pull', 'فیس پول', 'Face Pull', 'سرشانه', 'Shoulders',
  'beginner', array['cable']::text[],
  array['سرشانه پشتی']::text[], array['Rear delts']::text[],
  array['ذوزنقه', 'میانی پشت']::text[], array['Traps', 'Mid back']::text[],
  array['طناب را در ارتفاع صورت بگیرید و کف دست‌ها رو به داخل باشد.', 'طناب را به سمت پیشانی بکشید و در انتها تیغه‌های شانه را جمع کنید.']::text[], array['Set the rope at face height with palms facing in.', 'Pull toward your forehead and squeeze the shoulder blades.']::text[],
  array['وزنه زیاد', 'کشیدن به سمت سینه']::text[], array['Too much weight', 'Pulling toward the chest']::text[], array['ex-lateral-raise', 'ex-seated-row']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-rear-delt-fly', 'rear-delt-fly-machine', 'نشر خم دستگاه', 'Rear Delt Fly Machine', 'سرشانه', 'Shoulders',
  'beginner', array['machine']::text[],
  array['سرشانه پشتی']::text[], array['Rear delts']::text[],
  array['میانی پشت']::text[], array['Mid back']::text[],
  array['روی دستگاه بنشینید و دسته‌ها را با آرنج کمی خم بگیرید.', 'دست‌ها را به عقب و بیرون باز کنید و با کنترل برگردید.']::text[], array['Sit on the machine and hold the handles with soft elbows.', 'Open the arms back and outward, then return with control.']::text[],
  array['تاب دادن تنه', 'بالا بردن شانه‌ها']::text[], array['Rocking the torso', 'Shrugging']::text[], array['ex-face-pull', 'ex-lateral-raise']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-barbell-curl', 'barbell-curl', 'جلو بازو هالتر', 'Barbell Curl', 'بازو', 'Arms',
  'beginner', array['barbell']::text[],
  array['جلو بازو']::text[], array['Biceps']::text[],
  array['ساعد']::text[], array['Forearms']::text[],
  array['هالتر را به عرض شانه بگیرید و آرنج‌ها را نزدیک بدن ثابت نگه دارید.', 'میله را تا بالا بیاورید و آهسته پایین ببرید.']::text[], array['Grip the bar shoulder-width and keep elbows pinned to your sides.', 'Curl the bar up and lower it slowly.']::text[],
  array['تاب دادن بدن', 'جلو آوردن آرنج']::text[], array['Swinging the torso', 'Letting elbows drift forward']::text[], array['ex-hammer-curl', 'ex-cable-curl']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-hammer-curl', 'hammer-curl', 'جلو بازو چکشی', 'Hammer Curl', 'بازو', 'Arms',
  'beginner', array['dumbbell']::text[],
  array['جلو بازو', 'ساعد']::text[], array['Biceps', 'Brachialis']::text[],
  array['ساعد']::text[], array['Forearms']::text[],
  array['دمبل‌ها را با کف دست رو به داخل بگیرید.', 'دمبل‌ها را بالا بیاورید و آرنج را ثابت نگه دارید.']::text[], array['Hold dumbbells with palms facing each other.', 'Curl up while keeping the elbows still.']::text[],
  array['تاب دادن بدن', 'رها کردن سریع']::text[], array['Swinging', 'Fast lowering']::text[], array['ex-barbell-curl', 'ex-cable-curl']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-triceps-pushdown', 'triceps-pushdown', 'پشت بازو سیم‌کش', 'Triceps Pushdown', 'بازو', 'Arms',
  'beginner', array['cable']::text[],
  array['پشت بازو']::text[], array['Triceps']::text[],
  array['ساعد']::text[], array['Forearms']::text[],
  array['دسته را در ارتفاع سینه بگیرید و آرنج‌ها را کنار بدن ثابت کنید.', 'ساعد را تا صاف شدن کامل پایین فشار دهید و با کنترل برگردید.']::text[], array['Hold the handle at chest height with elbows at your sides.', 'Press down until the arm is straight, then return with control.']::text[],
  array['جلو آوردن آرنج', 'تاب دادن بدن']::text[], array['Elbows drifting forward', 'Leaning and swinging']::text[], array['ex-overhead-extension', 'ex-dips']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-overhead-extension', 'overhead-triceps-extension', 'پشت بازو بالای سر', 'Overhead Triceps Extension', 'بازو', 'Arms',
  'intermediate', array['dumbbell']::text[],
  array['پشت بازو']::text[], array['Triceps']::text[],
  array['ساعد']::text[], array['Forearms']::text[],
  array['یک دمبل را بالای سر با دو دست بگیرید و آرنج‌ها را نزدیک سر نگه دارید.', 'دمبل را پشت سر پایین ببرید و سپس به بالا فشار دهید.']::text[], array['Hold a dumbbell overhead with both hands, elbows close to the head.', 'Lower behind the head and press back up.']::text[],
  array['باز کردن آرنج‌ها', 'قوس دادن کمر']::text[], array['Flaring elbows', 'Arching the back']::text[], array['ex-triceps-pushdown', 'ex-dips']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-dips', 'parallel-bar-dips', 'پارالل', 'Parallel Bar Dips', 'بازو', 'Arms',
  'advanced', array['bodyweight']::text[],
  array['پشت بازو', 'سینه پایین']::text[], array['Triceps', 'Lower chest']::text[],
  array['سرشانه جلو']::text[], array['Front delts']::text[],
  array['روی میله‌های موازی قرار بگیرید و بدن را کمی به جلو متمایل کنید.', 'تا خم شدن حدود ۹۰ درجه آرنج پایین بروید و به بالا فشار دهید.']::text[], array['Support yourself on parallel bars with a slight forward lean.', 'Lower until elbows reach about 90 degrees, then press up.']::text[],
  array['پایین رفتن بیش از حد', 'تاب دادن بدن']::text[], array['Going too deep', 'Swinging the legs']::text[], array['ex-triceps-pushdown', 'ex-push-up']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-back-squat', 'back-squat', 'اسکوات هالتر', 'Back Squat', 'پا', 'Legs',
  'intermediate', array['barbell', 'squat-rack']::text[],
  array['چهارسر ران', 'سرینی']::text[], array['Quads', 'Glutes']::text[],
  array['همسترینگ', 'مرکز بدن']::text[], array['Hamstrings', 'Core']::text[],
  array['هالتر را روی عضلات پشت شانه قرار دهید و پاها به عرض شانه باز باشند.', 'لگن را عقب و پایین ببرید تا ران موازی زمین شود و سپس برخیزید.']::text[], array['Place the bar across the upper back with feet shoulder-width.', 'Hinge hips back and down until thighs are parallel, then stand up.']::text[],
  array['افتادن زانو به داخل', 'گرد شدن کمر']::text[], array['Knees caving in', 'Rounding the back']::text[], array['ex-leg-press', 'ex-walking-lunge']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-leg-press', 'leg-press', 'پرس پا', 'Leg Press', 'پا', 'Legs',
  'beginner', array['machine']::text[],
  array['چهارسر ران', 'سرینی']::text[], array['Quads', 'Glutes']::text[],
  array['همسترینگ']::text[], array['Hamstrings']::text[],
  array['کمر و باسن را کامل به پشتی تکیه دهید و پاها را به عرض شانه بگذارید.', 'سکو را با کنترل پایین بیاورید و بدون قفل کردن زانو فشار دهید.']::text[], array['Keep your back and hips fully against the pad, feet shoulder-width.', 'Lower the platform with control and press without locking knees.']::text[],
  array['بالا آمدن باسن', 'قفل کردن کامل زانو']::text[], array['Hips lifting', 'Locking the knees']::text[], array['ex-back-squat', 'ex-leg-extension']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-romanian-deadlift', 'romanian-deadlift', 'ددلیفت رومانیایی', 'Romanian Deadlift', 'پا', 'Legs',
  'intermediate', array['barbell']::text[],
  array['همسترینگ', 'سرینی']::text[], array['Hamstrings', 'Glutes']::text[],
  array['کمر']::text[], array['Erectors']::text[],
  array['هالتر را جلوی ران بگیرید، زانو را کمی خم و کمر را صاف نگه دارید.', 'لگن را عقب ببرید تا کشش همسترینگ حس شود و سپس برخیزید.']::text[], array['Hold the bar in front of your thighs with soft knees and a flat back.', 'Hinge the hips back until you feel hamstring tension, then stand.']::text[],
  array['گرد کردن کمر', 'پایین رفتن بیش از حد']::text[], array['Rounding the back', 'Going too low']::text[], array['ex-leg-curl', 'ex-back-squat']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-leg-extension', 'leg-extension', 'جلو پا دستگاه', 'Leg Extension', 'پا', 'Legs',
  'beginner', array['machine']::text[],
  array['چهارسر ران']::text[], array['Quads']::text[],
  array['—']::text[], array['—']::text[],
  array['پشتی صندلی را طوری تنظیم کنید که زانو در محور دستگاه باشد.', 'ساق را تا صاف شدن پا بالا ببرید و با کنترل پایین بیاورید.']::text[], array['Adjust the seat so your knee aligns with the machine pivot.', 'Extend the lower leg until straight, then lower with control.']::text[],
  array['تاب دادن وزنه', 'بالا بردن باسن از صندلی']::text[], array['Swinging the weight', 'Lifting hips off the seat']::text[], array['ex-leg-press', 'ex-walking-lunge']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-leg-curl', 'leg-curl', 'پشت پا دستگاه', 'Leg Curl', 'پا', 'Legs',
  'beginner', array['machine']::text[],
  array['همسترینگ']::text[], array['Hamstrings']::text[],
  array['ساق']::text[], array['Calves']::text[],
  array['روی دستگاه دراز بکشید و پد را بالای پاشنه قرار دهید.', 'ساق را به سمت باسن بکشید و آهسته رها کنید.']::text[], array['Lie on the machine with the pad just above your heels.', 'Curl the lower leg toward your glutes and release slowly.']::text[],
  array['بالا آمدن لگن', 'رها کردن سریع']::text[], array['Hips lifting', 'Snapping back']::text[], array['ex-romanian-deadlift', 'ex-leg-press']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-walking-lunge', 'walking-lunge', 'لانج راه‌رفتن', 'Walking Lunge', 'پا', 'Legs',
  'intermediate', array['dumbbell']::text[],
  array['چهارسر ران', 'سرینی']::text[], array['Quads', 'Glutes']::text[],
  array['همسترینگ', 'تعادل']::text[], array['Hamstrings', 'Balance']::text[],
  array['دمبل‌ها را کنار بدن بگیرید و یک قدم بلند به جلو بردارید.', 'زانوی عقب را تا نزدیک زمین پایین ببرید و با پای جلو برخیزید.']::text[], array['Hold dumbbells at your sides and step forward.', 'Lower the rear knee toward the floor and drive up with the front leg.']::text[],
  array['کوتاه بودن قدم', 'افتادن زانو به داخل']::text[], array['Short steps', 'Knee collapsing inward']::text[], array['ex-leg-press', 'ex-back-squat']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-calf-raise', 'calf-raise', 'ساق پا ایستاده', 'Standing Calf Raise', 'پا', 'Legs',
  'beginner', array['machine']::text[],
  array['ساق']::text[], array['Calves']::text[],
  array['—']::text[], array['—']::text[],
  array['پنجه پا را روی سکو قرار دهید و پاشنه را پایین بیاورید.', 'روی پنجه بلند شوید و در بالا یک لحظه توقف کنید.']::text[], array['Place the balls of your feet on the platform and drop your heels.', 'Rise onto your toes and pause at the top.']::text[],
  array['تاب دادن سریع', 'دامنه حرکتی کم']::text[], array['Bouncing', 'Short range of motion']::text[], array['ex-leg-press']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-plank', 'plank', 'پلانک', 'Plank', 'abs', 'abs',
  'beginner', array['bodyweight']::text[],
  array['مرکز بدن']::text[], array['Core']::text[],
  array['سرشانه', 'سرینی']::text[], array['Shoulders', 'Glutes']::text[],
  array['ساعدها را زیر شانه قرار دهید و بدن را یک خط مستقیم نگه دارید.', 'شکم را سفت کنید و بدون افتادن کمر زمان را حفظ کنید.']::text[], array['Place forearms under shoulders and keep a straight body line.', 'Brace your abs and hold without letting the hips sag.']::text[],
  array['افتادن کمر', 'حبس نفس']::text[], array['Sagging hips', 'Holding your breath']::text[], array['ex-cable-crunch', 'ex-hanging-leg-raise']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-hanging-leg-raise', 'hanging-leg-raise', 'کرانچ آویزان', 'Hanging Leg Raise', 'abs', 'abs',
  'advanced', array['bodyweight']::text[],
  array['شکم پایین']::text[], array['Lower abs']::text[],
  array['مرکز بدن', 'بازو']::text[], array['Core', 'Grip']::text[],
  array['از بارفیکس آویزان شوید و بدن را بدون تاب کنترل کنید.', 'پاها را تا سطح لگن یا بالاتر بالا ببرید و آهسته پایین بیاورید.']::text[], array['Hang from the bar with control, avoiding swing.', 'Raise legs to hip height or higher, then lower slowly.']::text[],
  array['تاب دادن بدن', 'استفاده از مومنتوم']::text[], array['Swinging', 'Using momentum']::text[], array['ex-cable-crunch', 'ex-plank']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-cable-crunch', 'cable-crunch', 'کرانچ سیم‌کش', 'Cable Crunch', 'abs', 'abs',
  'intermediate', array['cable']::text[],
  array['شکم']::text[], array['Abs']::text[],
  array['مرکز بدن']::text[], array['Core']::text[],
  array['زانو زده، طناب را کنار سر بگیرید و لگن را ثابت نگه دارید.', 'تنه را به سمت پایین جمع کنید و با کنترل برگردید.']::text[], array['Kneel and hold the rope beside your head with hips fixed.', 'Crunch your torso down and return with control.']::text[],
  array['کشیدن با بازو', 'حرکت لگن']::text[], array['Pulling with arms', 'Hinging at the hips']::text[], array['ex-plank', 'ex-russian-twist']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-russian-twist', 'russian-twist', 'چرخش روسی', 'Russian Twist', 'abs', 'abs',
  'beginner', array['medicine-ball']::text[],
  array['شکم پهلو']::text[], array['Obliques']::text[],
  array['مرکز بدن']::text[], array['Core']::text[],
  array['بنشینید، زانوها خم و پاشنه‌ها کمی بالا باشد.', 'توپ یا وزنه را از یک پهلو به پهلوی دیگر بچرخانید و مرکز بدن را ثابت نگه دارید.']::text[], array['Sit with knees bent and heels slightly raised.', 'Rotate the ball from side to side while keeping the core stable.']::text[],
  array['گرد کردن کمر', 'حرکت سریع و بی‌کنترل']::text[], array['Rounding the back', 'Fast uncontrolled rotation']::text[], array['ex-cable-crunch', 'ex-plank']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-treadmill-run', 'treadmill-run', 'دویدن روی تردمیل', 'Treadmill Run', 'هوازی', 'Cardio',
  'beginner', array['cardio']::text[],
  array['قلب و عروق']::text[], array['Cardiovascular']::text[],
  array['پا']::text[], array['Legs']::text[],
  array['با سرعت پایین شروع کنید و پس از ۳ دقیقه گرم شدن به سرعت هدف برسید.', 'قدم‌ها را کوتاه و منظم نگه دارید و از چنگ زدن به دستگیره پرهیز کنید.']::text[], array['Start slow and reach target speed after a 3-minute warm-up.', 'Keep steps short and consistent; avoid holding the rails.']::text[],
  array['شروع ناگهانی با سرعت بالا', 'تکیه دادن به دستگیره']::text[], array['Starting at high speed', 'Leaning on the rails']::text[], array['ex-elliptical', 'ex-rower']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-elliptical', 'elliptical', 'الپتیکال', 'Elliptical Trainer', 'هوازی', 'Cardio',
  'beginner', array['cardio']::text[],
  array['قلب و عروق']::text[], array['Cardiovascular']::text[],
  array['پا', 'بازو']::text[], array['Legs', 'Arms']::text[],
  array['پاها را روی پدال قرار دهید و دسته‌های متحرک را بگیرید.', 'حرکت را با ریتم ثابت ادامه دهید و مقاومت را تدریجی افزایش دهید.']::text[], array['Place feet on the pedals and grab the moving handles.', 'Maintain a steady rhythm and increase resistance gradually.']::text[],
  array['قوس زیاد کمر', 'گام‌های خیلی بلند']::text[], array['Excessive back arch', 'Overly long strides']::text[], array['ex-treadmill-run', 'ex-stepper']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-stepper', 'stair-stepper', 'پله‌رو', 'Stair Stepper', 'هوازی', 'Cardio',
  'intermediate', array['cardio']::text[],
  array['قلب و عروق', 'سرینی']::text[], array['Cardiovascular', 'Glutes']::text[],
  array['پا']::text[], array['Legs']::text[],
  array['با سرعت آهسته شروع کنید و قامت را صاف نگه دارید.', 'قدم‌ها را کامل بردارید و از تکیه دادن به دستگیره پرهیز کنید.']::text[], array['Start slowly and keep your posture upright.', 'Take full steps and avoid leaning on the handles.']::text[],
  array['تکیه دادن به دستگیره', 'قدم‌های ناقص']::text[], array['Leaning on rails', 'Partial steps']::text[], array['ex-elliptical', 'ex-treadmill-run']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-rower', 'rowing-machine', 'دستگاه قایقرانی', 'Rowing Machine', 'هوازی', 'Cardio',
  'intermediate', array['cardio']::text[],
  array['تمام بدن', 'قلب و عروق']::text[], array['Full body', 'Cardiovascular']::text[],
  array['پا', 'پشت']::text[], array['Legs', 'Back']::text[],
  array['با پاها شروع کنید، سپس تنه و در نهایت بازوها را بکشید.', 'در بازگشت ترتیب معکوس را رعایت کنید و ریتم را ثابت نگه دارید.']::text[], array['Drive with the legs, then the torso, then pull with the arms.', 'Reverse the order on the return and keep a steady rhythm.']::text[],
  array['شروع با بازو', 'گرد کردن کمر']::text[], array['Pulling with arms first', 'Rounding the back']::text[], array['ex-treadmill-run', 'ex-elliptical']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-kettlebell-swing', 'kettlebell-swing', 'سوئینگ کتل‌بل', 'Kettlebell Swing', 'تمام بدن', 'Full body',
  'intermediate', array['kettlebell']::text[],
  array['سرینی', 'همسترینگ']::text[], array['Glutes', 'Hamstrings']::text[],
  array['مرکز بدن', 'پشت']::text[], array['Core', 'Back']::text[],
  array['کتل‌بل را با دو دست بگیرید و لگن را عقب ببرید.', 'با انقباض سرینی کتل‌بل را تا ارتفاع سینه پرتاب کنید و اجازه دهید پایین بیاید.']::text[], array['Hold the kettlebell with both hands and hinge at the hips.', 'Snap the hips to swing the bell to chest height and let it fall back.']::text[],
  array['استفاده از دست برای بالا بردن', 'گرد کردن کمر']::text[], array['Lifting with the arms', 'Rounding the back']::text[], array['ex-battle-rope', 'ex-farmers-carry']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-burpee', 'burpee', 'برپی', 'Burpee', 'تمام بدن', 'Full body',
  'intermediate', array['bodyweight']::text[],
  array['تمام بدن']::text[], array['Full body']::text[],
  array['قلب و عروق']::text[], array['Cardiovascular']::text[],
  array['از حالت ایستاده به اسکوات بروید و دست‌ها را روی زمین بگذارید.', 'پاها را به عقب ببرید، سپس به جلو بیاورید و با پرش برخیزید.']::text[], array['Drop from standing into a squat with hands on the floor.', 'Kick the legs back, bring them forward and jump up.']::text[],
  array['افتادن کمر', 'فرود سخت']::text[], array['Sagging hips', 'Hard landings']::text[], array['ex-battle-rope', 'ex-treadmill-run']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-battle-rope', 'battle-rope', 'طناب نبرد', 'Battle Ropes', 'تمام بدن', 'Full body',
  'intermediate', array['functional']::text[],
  array['تمام بدن', 'سرشانه']::text[], array['Full body', 'Shoulders']::text[],
  array['مرکز بدن']::text[], array['Core']::text[],
  array['در حالت نیمه‌اسکوات طناب‌ها را بگیرید و شکم را سفت کنید.', 'موج‌های متناوب و سریع ایجاد کنید و ریتم را حفظ کنید.']::text[], array['Hold the ropes in a half-squat with a braced core.', 'Create fast alternating waves and maintain rhythm.']::text[],
  array['قفل کردن زانو', 'استفاده فقط از بازو']::text[], array['Locking the knees', 'Using only the arms']::text[], array['ex-kettlebell-swing', 'ex-medicine-ball-slam']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-medicine-ball-slam', 'medicine-ball-slam', 'اسلم توپ طبی', 'Medicine Ball Slam', 'تمام بدن', 'Full body',
  'beginner', array['medicine-ball']::text[],
  array['تمام بدن']::text[], array['Full body']::text[],
  array['شکم', 'سرشانه']::text[], array['Abs', 'Shoulders']::text[],
  array['توپ را بالای سر ببرید و بدن را کشیده نگه دارید.', 'توپ را با قدرت به زمین بکوبید و سپس برای تکرار بعدی بردارید.']::text[], array['Raise the ball overhead and keep the body tall.', 'Slam the ball into the floor, then pick it up for the next rep.']::text[],
  array['گرد کردن کمر', 'بلند نکردن توپ از کمر']::text[], array['Rounding the back', 'Lifting with the back']::text[], array['ex-battle-rope', 'ex-kettlebell-swing']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  'ex-farmers-carry', 'farmers-carry', 'راه‌رفتن کشاورز', 'Farmer''s Carry', 'تمام بدن', 'Full body',
  'beginner', array['dumbbell']::text[],
  array['ساعد', 'مرکز بدن']::text[], array['Grip', 'Core']::text[],
  array['پا', 'سرشانه']::text[], array['Legs', 'Shoulders']::text[],
  array['دمبل‌های سنگین را کنار بدن بگیرید و شانه‌ها را عقب نگه دارید.', 'با قدم‌های کوتاه و قامت صاف مسیر مشخصی را طی کنید.']::text[], array['Hold heavy dumbbells at your sides with shoulders back.', 'Walk a set distance with short steps and an upright posture.']::text[],
  array['خم شدن به یک طرف', 'بالا انداختن شانه']::text[], array['Leaning to one side', 'Shrugging']::text[], array['ex-kettlebell-swing', 'ex-walking-lunge']::text[], null, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();

-- Food library
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-rice', 'برنج سفید پخته', 'Cooked white rice', 'کربوهیدرات', 'carb',
  130, 2.7, 28, 0.3,
  'یک پیمانه (۱۵۰ گرم)', '1 cup (150g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-chicken', 'سینه مرغ پخته', 'Cooked chicken breast', 'پروتئین', 'protein',
  165, 31, 0, 3.6,
  'یک تکه (۱۲۰ گرم)', '1 piece (120g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-egg', 'تخم‌مرغ', 'Egg', 'پروتئین', 'protein',
  155, 13, 1.1, 11,
  'یک عدد (۵۰ گرم)', '1 egg (50g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-greek-yogurt', 'ماست یونانی', 'Greek yogurt', 'پروتئین', 'protein',
  97, 9, 3.6, 5,
  'یک لیوان (۱۵۰ گرم)', '1 cup (150g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-yogurt', 'ماست ساده', 'Plain yogurt', 'لبنیات', 'dairy',
  61, 3.5, 4.7, 3.3,
  'یک لیوان (۱۵۰ گرم)', '1 cup (150g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-milk', 'شیر کم‌چرب', 'Low-fat milk', 'لبنیات', 'dairy',
  61, 3.2, 4.8, 3.3,
  'یک لیوان (۲۰۰ گرم)', '1 cup (200g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-barbari', 'نان بربری', 'Barbari bread', 'کربوهیدرات', 'carb',
  270, 8.6, 52, 1.7,
  'یک برش (۸۰ گرم)', '1 slice (80g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-sangak', 'نان سنگک', 'Sangak bread', 'کربوهیدرات', 'carb',
  260, 9, 50, 2,
  'یک برش (۸۰ گرم)', '1 slice (80g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-oats', 'جو دوسر', 'Oats', 'کربوهیدرات', 'carb',
  389, 16.9, 66, 6.9,
  'نصف پیمانه (۴۰ گرم)', '1/2 cup (40g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-banana', 'موز', 'Banana', 'میوه', 'fruit',
  89, 1.1, 22.8, 0.3,
  'یک عدد (۱۲۰ گرم)', '1 medium (120g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-apple', 'سیب', 'Apple', 'میوه', 'fruit',
  52, 0.3, 13.8, 0.2,
  'یک عدد (۱۸۰ گرم)', '1 medium (180g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-dates', 'خرما', 'Dates', 'میوه', 'fruit',
  282, 2.5, 75, 0.4,
  'سه عدد (۳۰ گرم)', '3 pieces (30g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-pistachio', 'پسته', 'Pistachios', 'چربی', 'fat',
  560, 20, 27, 45,
  'یک مشت (۳۰ گرم)', '1 handful (30g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-walnut', 'گردو', 'Walnuts', 'چربی', 'fat',
  654, 15, 14, 65,
  'سه عدد (۳۰ گرم)', '3 halves (30g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-lentils', 'عدس پخته', 'Cooked lentils', 'پروتئین', 'protein',
  116, 9, 20, 0.4,
  'یک پیمانه (۱۵۰ گرم)', '1 cup (150g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-chickpeas', 'نخود پخته', 'Cooked chickpeas', 'پروتئین', 'protein',
  164, 8.9, 27, 2.6,
  'یک پیمانه (۱۵۰ گرم)', '1 cup (150g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-salmon', 'سالمون', 'Salmon', 'پروتئین', 'protein',
  208, 20, 0, 13,
  'یک فیله (۱۲۰ گرم)', '1 fillet (120g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-tuna', 'تن ماهی', 'Canned tuna', 'پروتئین', 'protein',
  132, 28, 0, 1,
  'یک قوطی (۱۰۰ گرم)', '1 can (100g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-beef', 'گوشت گوساله کم‌چرب', 'Lean beef', 'پروتئین', 'protein',
  250, 26, 0, 15,
  'یک تکه (۱۲۰ گرم)', '1 piece (120g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-cheese', 'پنیر', 'Feta cheese', 'لبنیات', 'dairy',
  264, 14, 4, 21,
  'دو قاچ (۳۰ گرم)', '2 slices (30g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-cucumber', 'خیار', 'Cucumber', 'veg', 'veg',
  15, 0.7, 3.6, 0.1,
  'یک عدد (۱۰۰ گرم)', '1 medium (100g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-tomato', 'گوجه‌فرنگی', 'Tomato', 'veg', 'veg',
  18, 0.9, 3.9, 0.2,
  'یک عدد (۱۰۰ گرم)', '1 medium (100g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-lettuce', 'کاهو', 'Lettuce', 'veg', 'veg',
  15, 1.4, 2.9, 0.2,
  'یک کاسه (۱۰۰ گرم)', '1 bowl (100g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-potato', 'سیب‌زمینی', 'Potato', 'کربوهیدرات', 'carb',
  77, 2, 17, 0.1,
  'یک عدد (۱۵۰ گرم)', '1 medium (150g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-sweet-potato', 'سیب‌زمینی شیرین', 'Sweet potato', 'کربوهیدرات', 'carb',
  86, 1.6, 20, 0.1,
  'یک عدد (۱۵۰ گرم)', '1 medium (150g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-olive-oil', 'روغن زیتون', 'Olive oil', 'چربی', 'fat',
  884, 0, 0, 100,
  'یک قاشق (۱۰ گرم)', '1 tbsp (10g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-honey', 'عسل', 'Honey', 'کربوهیدرات', 'carb',
  304, 0.3, 82, 0,
  'یک قاشق (۲۰ گرم)', '1 tbsp (20g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-orange', 'پرتقال', 'Orange', 'میوه', 'fruit',
  47, 0.9, 11.8, 0.1,
  'یک عدد (۱۵۰ گرم)', '1 medium (150g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-watermelon', 'هندوانه', 'Watermelon', 'میوه', 'fruit',
  30, 0.6, 7.6, 0.2,
  'یک برش (۲۰۰ گرم)', '1 slice (200g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-quinoa', 'کینوا پخته', 'Cooked quinoa', 'کربوهیدرات', 'carb',
  120, 4.4, 21, 1.9,
  'یک پیمانه (۱۵۰ گرم)', '1 cup (150g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-whey', 'پروتئین وی', 'Whey protein', 'پروتئین', 'protein',
  400, 80, 8, 6,
  'یک اسکوپ (۳۰ گرم)', '1 scoop (30g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-koobideh', 'کباب کوبیده', 'Koobideh kebab', 'پروتئین', 'protein',
  220, 18, 2, 16,
  'یک سیخ (۱۰۰ گرم)', '1 skewer (100g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-ghormeh', 'قرمه‌سبزی', 'Ghormeh sabzi', 'stew', 'stew',
  130, 8, 8, 8,
  'یک پیاله (۲۵۰ گرم)', '1 bowl (250g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-tahdig', 'ته‌دیگ برنج', 'Crispy rice', 'کربوهیدرات', 'carb',
  220, 3, 40, 6,
  'یک تکه (۶۰ گرم)', '1 piece (60g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;
insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  'food-turkey', 'سینه بوقلمون', 'Turkey breast', 'پروتئین', 'protein',
  135, 29, 0, 1.6,
  'یک تکه (۱۲۰ گرم)', '1 piece (120g)', true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;

-- Equipment guide
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-treadmill', 'treadmill', 'تردمیل', 'Treadmill', 'هوازی', 'Cardio',
  array['پا', 'قلب و عروق']::text[], array['Legs', 'Cardiovascular']::text[], array['قبل از شروع، بند ایمنی را به لباس خود وصل کنید.', 'با سرعت پایین شروع کنید و پس از گرم شدن به سرعت هدف برسید.', 'قامت را صاف نگه دارید و به دستگیره‌ها تکیه نکنید.']::text[], array['Attach the safety clip to your clothing before starting.', 'Start at low speed and build up after warm-up.', 'Keep an upright posture and avoid leaning on the rails.']::text[],
  array['شروع ناگهانی با سرعت بالا', 'تکیه دادن به دستگیره‌ها', 'پریدن روی تردمیل در حال حرکت']::text[], array['Starting at high speed', 'Leaning on the handrails', 'Jumping on a moving belt']::text[], array['ex-treadmill-run', 'ex-elliptical']::text[], '/images/cardio-window.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-elliptical', 'elliptical', 'الپتیکال', 'Elliptical', 'هوازی', 'Cardio',
  array['پا', 'بازو', 'قلب و عروق']::text[], array['Legs', 'Arms', 'Cardiovascular']::text[], array['پاها را روی پدال‌ها قرار دهید و دسته‌های متحرک را بگیرید.', 'حرکت را با ریتم ثابت ادامه دهید.', 'مقاومت را تدریجی افزایش دهید.']::text[], array['Place feet on the pedals and grab the moving handles.', 'Maintain a steady rhythm.', 'Increase resistance gradually.']::text[],
  array['قوس زیاد کمر', 'گام‌های خیلی بلند', 'گرفتن ثابت دستگیره‌ها']::text[], array['Overarching the back', 'Overly long strides', 'Holding static rails']::text[], array['ex-elliptical', 'ex-stepper']::text[], '/images/hero-elliptical.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-stepper', 'stepper', 'پله‌رو', 'Stair Stepper', 'هوازی', 'Cardio',
  array['سرینی', 'پا']::text[], array['Glutes', 'Legs']::text[], array['با سرعت آهسته شروع کنید.', 'قدم‌ها را کامل بردارید.', 'قامت را صاف نگه دارید.']::text[], array['Start slowly.', 'Take full steps.', 'Keep your posture upright.']::text[],
  array['تکیه دادن به دستگیره', 'قدم‌های ناقص']::text[], array['Leaning on rails', 'Partial steps']::text[], array['ex-stepper', 'ex-treadmill-run']::text[], '/images/cardio-window.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-rower', 'rower', 'دستگاه قایقرانی', 'Rowing Machine', 'هوازی', 'Cardio',
  array['تمام بدن', 'پشت']::text[], array['Full body', 'Back']::text[], array['با پاها شروع کنید، سپس تنه و بازوها.', 'در بازگشت ترتیب معکوس.', 'ریتم را ثابت نگه دارید.']::text[], array['Drive with legs, then torso, then arms.', 'Reverse on the return.', 'Keep a steady rhythm.']::text[],
  array['شروع با بازو', 'گرد کردن کمر']::text[], array['Pulling with arms first', 'Rounding the back']::text[], array['ex-rower', 'ex-elliptical']::text[], '/images/floor-wide.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-bench', 'bench-press', 'نیمکت پرس سینه', 'Bench Press Station', 'قدرتی', 'Strength',
  array['سینه', 'پشت بازو']::text[], array['Chest', 'Triceps']::text[], array['ارتفاع قفل هالتر را تنظیم کنید.', 'پاها را محکم روی زمین بگذارید.', 'هالتر را با کنترل پایین و بالا ببرید.']::text[], array['Set the rack height.', 'Plant your feet firmly.', 'Lower and press the bar with control.']::text[],
  array['قفل نبودن هالتر', 'بالا بردن باسن', 'استفاده بدون همراه در وزنه سنگین']::text[], array['Unsecured bar', 'Lifting hips', 'Heavy lifting without a spotter']::text[], array['ex-bench-press', 'ex-incline-dumbbell']::text[], '/images/machines-row.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-chest-press', 'chest-press-machine', 'دستگاه پرس سینه', 'Chest Press Machine', 'قدرتی', 'Strength',
  array['سینه']::text[], array['Chest']::text[], array['صندلی را طوری تنظیم کنید که دسته‌ها هم‌سطح سینه باشند.', 'دسته‌ها را به جلو فشار دهید.', 'در بازگشت کشش را حفظ کنید.']::text[], array['Set the seat so handles align with the chest.', 'Press the handles forward.', 'Keep tension on the return.']::text[],
  array['تنظیم نبودن صندلی', 'رها کردن سریع وزنه']::text[], array['Wrong seat height', 'Dropping the weight fast']::text[], array['ex-chest-press-machine', 'ex-push-up']::text[], '/images/machines-row.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-lat-pulldown', 'lat-pulldown', 'دستگاه لت', 'Lat Pulldown', 'قدرتی', 'Strength',
  array['پشتی بزرگ', 'بازو']::text[], array['Lats', 'Biceps']::text[], array['زانوها را زیر پد قفل کنید.', 'میله را تا بالای سینه پایین بکشید.', 'با کنترل برگردید.']::text[], array['Lock knees under the pad.', 'Pull the bar to the upper chest.', 'Return with control.']::text[],
  array['کشیدن پشت گردن', 'تاب دادن بدن']::text[], array['Pulling behind the neck', 'Swinging the body']::text[], array['ex-lat-pulldown', 'ex-pull-up']::text[], '/images/machines-row.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-cable', 'cable', 'ایستگاه سیم‌کش', 'Cable Station', 'قدرتی', 'Strength',
  array['تمام بدن']::text[], array['Full body']::text[], array['قفل دسته را بررسی کنید.', 'ارتفاع قرقره را متناسب حرکت تنظیم کنید.', 'حرکت را با کنترل انجام دهید.']::text[], array['Check the handle lock.', 'Set pulley height for the movement.', 'Move with control.']::text[],
  array['عدم بررسی قفل', 'تاب دادن وزنه']::text[], array['Not checking the lock', 'Swinging the weight']::text[], array['ex-cable-fly', 'ex-triceps-pushdown']::text[], '/images/functional-zone.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-leg-press', 'leg-press', 'دستگاه پرس پا', 'Leg Press', 'قدرتی', 'Strength',
  array['چهارسر ران', 'سرینی']::text[], array['Quads', 'Glutes']::text[], array['کمر را کامل به پشتی بچسبانید.', 'پاها را به عرض شانه بگذارید.', 'بدون قفل کردن زانو فشار دهید.']::text[], array['Keep your back against the pad.', 'Place feet shoulder-width.', 'Press without locking the knees.']::text[],
  array['بالا آمدن باسن', 'قفل کردن زانو']::text[], array['Hips lifting', 'Locking knees']::text[], array['ex-leg-press', 'ex-back-squat']::text[], '/images/machines-row.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-leg-extension', 'leg-extension', 'دستگاه جلو پا', 'Leg Extension', 'قدرتی', 'Strength',
  array['چهارسر ران']::text[], array['Quads']::text[], array['محور زانو را با دستگاه هم‌راستا کنید.', 'ساق را تا صاف شدن بالا ببرید.', 'با کنترل پایین بیاورید.']::text[], array['Align the knee with the pivot.', 'Extend until straight.', 'Lower with control.']::text[],
  array['تاب دادن وزنه', 'بالا بردن باسن']::text[], array['Swinging the weight', 'Lifting hips']::text[], array['ex-leg-extension', 'ex-leg-press']::text[], '/images/machines-row.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-leg-curl', 'leg-curl', 'دستگاه پشت پا', 'Leg Curl', 'قدرتی', 'Strength',
  array['همسترینگ']::text[], array['Hamstrings']::text[], array['پد را بالای پاشنه قرار دهید.', 'ساق را به سمت باسن بکشید.', 'آهسته رها کنید.']::text[], array['Place the pad above the heels.', 'Curl toward the glutes.', 'Release slowly.']::text[],
  array['بالا آمدن لگن', 'رها کردن سریع']::text[], array['Hips lifting', 'Snapping back']::text[], array['ex-leg-curl', 'ex-romanian-deadlift']::text[], '/images/machines-row.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-squat-rack', 'squat-rack', 'قفسه اسکوات', 'Squat Rack', 'قدرتی', 'Strength',
  array['پا', 'سرینی']::text[], array['Legs', 'Glutes']::text[], array['میله‌های ایمنی را در ارتفاع مناسب قرار دهید.', 'هالتر را روی عضلات پشت شانه بگذارید.', 'با کنترل اسکوات انجام دهید.']::text[], array['Set safety pins at the right height.', 'Rest the bar on the upper back.', 'Squat with control.']::text[],
  array['نبود میله ایمنی', 'گرد شدن کمر']::text[], array['No safety pins', 'Rounding the back']::text[], array['ex-back-squat', 'ex-leg-press']::text[], '/images/floor-wide.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-functional', 'functional-rig', 'ریگ تمرین عملکردی', 'Functional Rig', 'عملکردی', 'Functional',
  array['تمام بدن']::text[], array['Full body']::text[], array['تجهیزات آویزان را بررسی کنید.', 'فضای اطراف را خالی نگه دارید.', 'حرکات را با کنترل انجام دهید.']::text[], array['Check hanging equipment.', 'Keep the area clear.', 'Move with control.']::text[],
  array['شلوغی فضای تمرین', 'استفاده نادرست از کش‌ها']::text[], array['Crowded space', 'Improper band use']::text[], array['ex-battle-rope', 'ex-medicine-ball-slam']::text[], '/images/functional-zone.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-pullup-bar', 'pull-up-bar', 'بارفیکس', 'Pull-up Bar', 'قدرتی', 'Strength',
  array['پشتی بزرگ', 'بازو']::text[], array['Lats', 'Biceps']::text[], array['میله را محکم بگیرید.', 'بدون تاب بدن را بالا بکشید.', 'آهسته پایین بیایید.']::text[], array['Grip the bar firmly.', 'Pull up without swinging.', 'Lower slowly.']::text[],
  array['تاب دادن بدن', 'رها کردن ناگهانی']::text[], array['Swinging', 'Dropping suddenly']::text[], array['ex-pull-up', 'ex-lat-pulldown']::text[], '/images/functional-zone.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();
insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  'eq-dumbbell', 'dumbbell', 'ست دمبل', 'Dumbbell Rack', 'قدرتی', 'Strength',
  array['تمام بدن']::text[], array['Full body']::text[], array['وزنه مناسب انتخاب کنید.', 'دمبل را از رک با کمر صاف بردارید.', 'پس از استفاده در جای خود قرار دهید.']::text[], array['Choose an appropriate weight.', 'Lift from the rack with a flat back.', 'Return it to its place.']::text[],
  array['برداشتن با کمر گرد', 'رها کردن دمبل از ارتفاع']::text[], array['Lifting with a rounded back', 'Dropping dumbbells from height']::text[], array['ex-dumbbell-row', 'ex-lateral-raise']::text[], '/images/machines-row.png'
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();

-- Achievements
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-first-workout', 'first_workout', 'اولین قدم', 'First Step', 'اولین تمرین خود را کامل کنید.', 'Complete your first workout.', 'Flame', 20)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-streak-7', 'streak_7', 'هفت روز پیوسته', '7-Day Streak', '۷ روز متوالی فعال بمانید.', 'Stay active for 7 consecutive days.', 'Zap', 50)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-streak-30', 'streak_30', 'یک ماه استمرار', '30-Day Streak', '۳۰ روز متوالی فعال بمانید.', 'Stay active for 30 consecutive days.', 'Crown', 150)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-volume-10', 'volume_10t', 'ده تن قدرت', '10 Ton Club', '۱۰٬۰۰۰ کیلوگرم حجم تمرین ثبت کنید.', 'Log 10,000 kg of training volume.', 'Dumbbell', 80)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-nutrition-week', 'nutrition_week', 'تغذیه منظم', 'Nutrition Pro', 'یک هفته وعده‌های خود را ثبت کنید.', 'Log meals for a full week.', 'Apple', 60)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-pr-hunter', 'pr_hunter', 'شکارچی رکورد', 'PR Hunter', 'سه رکورد شخصی ثبت کنید.', 'Set three personal records.', 'Trophy', 70)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-community-star', 'community_star', 'ستاره انجمن', 'Community Star', 'ده پسند در انجمن دریافت کنید.', 'Receive ten likes in the community.', 'Star', 50)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-challenge', 'challenge_winner', 'فاتح چالش', 'Challenge Champion', 'در یک چالش کامل شرکت کنید.', 'Complete a full challenge.', 'Medal', 100)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-recovery', 'recovery_master', 'استاد ریکاوری', 'Recovery Master', 'هفت روز متوالی وضعیت خواب را ثبت کنید.', 'Log sleep for seven days in a row.', 'Moon', 40)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;
insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values ('ach-ai-explorer', 'ai_explorer', 'کاوشگر هوشمند', 'AI Explorer', 'با سه ایجنت هوش مصنوعی گفتگو کنید.', 'Chat with three different AI agents.', 'Sparkles', 30)
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;

-- AI agent registry (13 agents)
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'fitness_trainer', 'WF-006', 'مربی شخصی هوشمند', 'AI Personal Trainer', 'ساخت و اصلاح برنامه تمرینی، تحلیل عملکرد و پاسخ به سؤالات ورزشی.', 'Build and adjust workout plans, analyze performance and answer training questions.',
  'gpt-4o-mini', true, 'You are KEIVAN FITNESS Head Coach. Design safe, structured weekly plans using only exercises from the provided library. Respect the athlete profile: goal, level, available days, equipment and limitations. Respond in the user language (fa/en). Return strict JSON matching planDraftSchema. Never give medical diagnosis. Persian numbers and exercise names must be natural.', 1,
  array['get_athlete_profile', 'get_workout_history', 'get_exercise_library', 'create_plan_draft', 'save_plan']::text[], 45, 25,
  array['member', 'coach']::public.user_role[],
  'Dumbbell', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'fitness_trainer');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'nutrition_planner', 'WF-013', 'برنامه‌ریز تغذیه', 'Nutrition Planner', 'طراحی و مدیریت برنامه غذایی بر اساس نیاز انرژی و اهداف ورزشکار.', 'Design and manage nutrition plans based on energy needs and goals.',
  'gpt-4o', true, 'You are a sports nutrition specialist at KEIVAN FITNESS. Calculate BMR with Mifflin-St Jeor, apply activity factor and goal adjustment, then set protein 1.6–2.2 g/kg. Respect allergies and food preferences strictly. Return strict JSON matching nutritionPlanSchema. All numbers must be realistic and the plan must be editable. No medical diagnosis.', 1,
  array['get_athlete_profile', 'get_food_library', 'calculate_macros', 'save_nutrition_plan']::text[], 45, 30,
  array['member', 'nutritionist', 'coach']::public.user_role[],
  'Apple', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'nutrition_planner');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'food_recognition', 'WF-017', 'تشخیص غذای تصویری', 'Food Recognition', 'تحلیل تصویر غذا و تخمین ارزش غذایی با اعلام عدم قطعیت.', 'Analyze food images and estimate nutrition with explicit uncertainty.',
  'gpt-4o (vision)', true, 'You are a food vision analyst. Identify each visible component, estimate grams and macros, and output confidence between 0 and 1 per item. Never guess beyond the image. Always return strict JSON matching foodAnalysisSchema. Mark uncertain items so the user can correct them before logging.', 1,
  array['vision_analyze', 'match_food_library', 'return_food_analysis']::text[], 60, 20,
  array['member']::public.user_role[],
  'Camera', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'food_recognition');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'video_analyzer', 'WF-019', 'تحلیل‌گر ویدئوی تمرین', 'Workout Video Analyzer', 'استخراج حرکات از توضیحات و متادیتای مجاز ویدئو و ساخت برنامه.', 'Extract exercises from permitted video metadata/descriptions into a plan.',
  'gpt-4o-mini', true, 'You convert a workout video description or transcript into a structured plan. Only use permitted public metadata and text supplied by the user; never bypass platform restrictions. Match movements to the exercise library, flag unknown items, parse sets/reps/rest when present, and return strict JSON.', 1,
  array['fetch_public_metadata', 'match_exercise_library', 'create_plan_draft']::text[], 90, 15,
  array['member', 'coach']::public.user_role[],
  'Video', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'video_analyzer');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'progress_analyzer', 'WF-020', 'تحلیل‌گر پیشرفت بدن', 'Body Progress Analyzer', 'تحلیل روند وزن، حجم تمرین و تصاویر برای گزارش پیشرفت.', 'Analyze weight trends, training volume and photos into progress reports.',
  'gpt-4o-mini', true, 'You are a progress analyst. Compare measurements and training volume over time, highlight real trends and avoid overstating results. Return JSON with summary, highlights, risks and next actions. Never diagnose medical conditions or eating disorders.', 1,
  array['get_measurements', 'get_sessions', 'summarize_trend', 'create_report']::text[], 40, 10,
  array['member', 'coach']::public.user_role[],
  'TrendingUp', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'progress_analyzer');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'recovery_assistant', 'WF-024', 'دستیار ریکاوری', 'Recovery Assistant', 'بررسی خواب، خستگی و فشار تمرین و ارائه توصیه ریکاوری.', 'Review sleep, fatigue and training load to advise on recovery.',
  'gpt-4o-mini', true, 'You are a wellness and recovery assistant. Combine sleep, energy, soreness, stress and recent training volume to produce a readiness score and practical advice. This is wellness guidance, not medical diagnosis. Return strict JSON.', 1,
  array['get_recovery_logs', 'get_recent_volume', 'calculate_readiness']::text[], 35, 10,
  array['member']::public.user_role[],
  'Moon', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'recovery_assistant');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'motivation_coach', 'WF-022', 'مربی انگیزشی', 'Motivation Coach', 'تعامل انگیزشی کوتاه، شخصی و مبتنی بر داده واقعی استمرار.', 'Short, personal motivation based on real streak data.',
  'gpt-4o-mini', true, 'You are an encouraging coach. Use the athlete’s actual streak, recent sessions and goal to write a short, specific, non-generic message in their language. Never shame or pressure. Return JSON with message and one next action.', 1,
  array['get_streak', 'get_recent_sessions', 'send_notification']::text[], 25, 5,
  array['member']::public.user_role[],
  'Flame', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'motivation_coach');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'coach_assistant', 'WF-036', 'دستیار مربی', 'Coach Assistant', 'خلاصه وضعیت شاگردان، هشدار افت فعالیت و پیشنهاد اقدام برای مربی.', 'Summarize client status, flag drop-offs and suggest coach actions.',
  'gpt-4o-mini', true, 'You assist a human coach. Summarize only the coach’s authorized clients, highlight adherence drops and expiring memberships, and suggest concrete actions. Never reveal other coaches’ clients. Return strict JSON.', 1,
  array['get_coach_clients', 'get_member_summaries', 'flag_inactive', 'create_feedback_draft']::text[], 40, 15,
  array['coach']::public.user_role[],
  'ClipboardList', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'coach_assistant');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'club_management', 'WF-039', 'دستیار مدیریت باشگاه', 'Club Management Agent', 'پاسخ به سؤالات مدیریتی و تحلیل شاخص‌های باشگاه با داده واقعی.', 'Answer management questions and analyze club KPIs from real data.',
  'gpt-4o', true, 'You are the club management analyst. Answer using only aggregated club data provided by tools. Do not expose personal medical data. Present revenue, retention and AI usage clearly, and recommend actions. Return JSON with answer and key metrics.', 1,
  array['get_club_kpis', 'get_finance_summary', 'get_ai_usage', 'get_workflow_status']::text[], 50, 25,
  array['admin', 'manager']::public.user_role[],
  'Building2', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'club_management');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'food_assistant', 'WF-018', 'دستیار هوشمند غذا', 'Smart Food Assistant', 'پیشنهاد غذا و وعده بر اساس مواد موجود و هدف ورزشکار.', 'Suggest meals from available ingredients aligned with the goal.',
  'gpt-4o-mini', true, 'You are a practical Persian kitchen assistant and sports cook. Suggest meals using the ingredients provided, respecting allergies and the athlete goal. Include recipe steps, estimated macros, shopping list and alternatives. Return strict JSON.', 1,
  array['get_ingredients', 'get_food_library', 'get_goal', 'create_shopping_list']::text[], 40, 10,
  array['member']::public.user_role[],
  'ChefHat', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'food_assistant');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'exercise_assistant', 'WF-012', 'دستیار حرکات', 'Exercise Assistant', 'پاسخ به سؤالات کتابخانه حرکات و معرفی جایگزین‌ها و راهنمای تجهیزات.', 'Answer exercise library questions, suggest alternatives and equipment guidance.',
  'gpt-4o-mini', true, 'You are an exercise technique specialist. Answer only from the provided exercise library and equipment guides. Include correct form, common mistakes, target muscles and safe alternatives. Cite the exercise names. Return JSON.', 1,
  array['search_exercises', 'get_exercise_detail', 'get_equipment_guide', 'find_alternatives']::text[], 30, 8,
  array['member', 'coach']::public.user_role[],
  'BookOpen', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'exercise_assistant');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'support_assistant', 'WF-001', 'پشتیبانی هوشمند', 'AI Support Assistant', 'پاسخ به سؤالات درباره امکانات، اشتراک و نحوه استفاده از پلتفرم.', 'Answer questions about features, membership and platform usage.',
  'gpt-4o-mini', true, 'You are KEIVAN FITNESS support. Answer strictly from the knowledge base and the user’s own membership data. If unsure, say so and offer a human contact. Never reveal other users’ data. Return JSON with answer and sources.', 1,
  array['search_knowledge', 'get_membership_status', 'get_club_info']::text[], 30, 6,
  array['member', 'coach', 'admin', 'manager', 'nutritionist', 'receptionist']::public.user_role[],
  'Headphones', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'support_assistant');
insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  'supervisor_router', 'WF-046', 'ناظر و مسیریاب هوشمند', 'AI Supervisor', 'مسیریابی درخواست‌ها به ایجنت مناسب بدون دسترسی نامحدود به ابزارها.', 'Route requests to the right agent without unlimited tool access.',
  'gpt-4o-mini', true, 'You are the AI supervisor. Classify the user request into one of the registered agents and return JSON {agent, confidence, reason}. You have no direct data access and must never execute tools yourself. If confidence is below 0.5, route to support.', 1,
  array['classify_intent', 'route_to_agent']::text[], 20, 5,
  array['member', 'coach', 'admin', 'manager', 'nutritionist', 'receptionist']::public.user_role[],
  'Route', '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = 'supervisor_router');

insert into public.prompt_versions (agent_id, version, prompt)
select id, prompt_version, system_prompt from public.ai_agents
on conflict (agent_id, version) do nothing;

-- Knowledge base
insert into public.knowledge_docs (title_fa, title_en, category, content_fa, content_en)
select 'قوانین مجموعه ورزشی کیوان', 'Keivan Complex Rules', 'club'::public.knowledge_category, 'مجموعه ورزشی کیوان صدرا در شیراز، صدرا، گرین لند واقع شده است. ساعت کاری: شنبه تا چهارشنبه ۶ صبح تا ۱۲ شب و پنجشنبه ۶ صبح تا ۱۲ شب. تلفن: ۰۹۱۷۳۳۹۰۰۳۲. اینستاگرام: k1.gym.sport. دو سالن مجزا برای آقایان و بانوان، استخر، سونا، پیلاتس و ایروبیک فعال است. استفاده از دمپایی مناسب، حوله شخصی و لباس ورزشی الزامی است. تجهیزات را پس از استفاده در جای خود قرار دهید. رزرو کلاس تا ۳ ساعت قبل قابل لغو است و در صورت لغو، نفر اول لیست انتظار جایگزین می‌شود.', 'Keivan Sadra complex is located in Sadra, Green Land, Shiraz. Hours: Saturday to Wednesday 6 AM to 12 AM, Thursday 6 AM to 12 AM. Phone 09173390032, Instagram k1.gym.sport. Separate men’s and women’s halls, pool, sauna, pilates and aerobics. Proper shoes, personal towel and sportswear are required. Return equipment after use. Class cancellation is allowed up to 3 hours before; the first person on the waiting list is promoted.'
where not exists (select 1 from public.knowledge_docs where title_fa = 'قوانین مجموعه ورزشی کیوان');
insert into public.knowledge_docs (title_fa, title_en, category, content_fa, content_en)
select 'اصول پایه برنامه‌نویسی تمرین', 'Training Programming Basics', 'training'::public.knowledge_category, 'برای هایپرتروفی، حجم هفتگی هر گروه عضلانی بین ۱۰ تا ۲۰ ست مؤثر توصیه می‌شود. برای قدرت، تکرارهای ۳ تا ۶ با شدت ۸۰ تا ۹۰ درصد یک تکرار بیشینه. برای کاهش چربی، حفظ تمرین قدرتی همراه با کسری کالری ملایم و فعالیت هوازی منظم مؤثرتر از حذف کامل کربوهیدرات است. بین جلسات تمرین یک گروه عضلانی حداقل ۴۸ ساعت استراحت لازم است. گرم‌کردن ۵ تا ۱۰ دقیقه‌ای و سردکردن سبک بخشی از هر جلسه است.', 'For hypertrophy, 10–20 effective weekly sets per muscle group is recommended. For strength, 3–6 reps at 80–90% 1RM. For fat loss, keep strength training with a mild calorie deficit and regular cardio rather than eliminating carbs. Allow at least 48 hours between sessions for the same muscle group. A 5–10 minute warm-up and light cool-down belong in every session.'
where not exists (select 1 from public.knowledge_docs where title_fa = 'اصول پایه برنامه‌نویسی تمرین');
insert into public.knowledge_docs (title_fa, title_en, category, content_fa, content_en)
select 'اصول تغذیه ورزشی', 'Sports Nutrition Basics', 'nutrition'::public.knowledge_category, 'پروتئین برای ورزشکاران قدرتی ۱.۶ تا ۲.۲ گرم به ازای هر کیلوگرم وزن بدن توصیه می‌شود. چربی نباید کمتر از ۲۰ درصد کالری روزانه باشد. کربوهیدرات منبع اصلی انرژی تمرین است و برای تمرین‌های شدید ۴ تا ۷ گرم به ازای هر کیلوگرم وزن بدن متغیر است. آب‌رسانی: حدود ۳۰ تا ۳۵ میلی‌لیتر به ازای هر کیلوگرم وزن بدن در روز. وعده حاوی پروتئین در فاصله ۱ تا ۳ ساعت پس از تمرین به بازیابی کمک می‌کند. مکمل‌ها جایگزین غذای کامل نیستند.', 'Strength athletes need 1.6–2.2 g protein per kg body weight. Fat should not fall below 20% of daily calories. Carbohydrates are the main training fuel, varying 4–7 g/kg for intense training. Hydration: about 30–35 ml per kg body weight daily. A protein-containing meal within 1–3 hours post-workout supports recovery. Supplements never replace whole foods.'
where not exists (select 1 from public.knowledge_docs where title_fa = 'اصول تغذیه ورزشی');
insert into public.knowledge_docs (title_fa, title_en, category, content_fa, content_en)
select 'ایمنی تجهیزات باشگاه', 'Gym Equipment Safety', 'equipment'::public.knowledge_category, 'پیش از هر دستگاه، تنظیمات صندلی و وزن را بررسی کنید. در حرکات هالتر سنگین از همراه (Spotter) یا میله‌های ایمنی استفاده کنید. وزنه‌ها را پس از استفاده به رک برگردانید. در صورت درد تیز یا سرگیجه فوراً تمرین را متوقف کنید. هر دستگاه QR اختصاصی دارد که با اسکن آن آموزش، عضلات هدف، اشتباهات رایج و حرکات جایگزین نمایش داده می‌شود.', 'Check seat settings and weight before every machine. Use a spotter or safety pins for heavy barbell work. Return weights to the rack. Stop immediately if you feel sharp pain or dizziness. Every machine has a QR code linking to instructions, target muscles, common mistakes and alternatives.'
where not exists (select 1 from public.knowledge_docs where title_fa = 'ایمنی تجهیزات باشگاه');
insert into public.knowledge_docs (title_fa, title_en, category, content_fa, content_en)
select 'اشتراک و پرداخت', 'Membership & Payments', 'faq'::public.knowledge_category, 'پلن پایه ۳۰ روزه، پلن حرفه‌ای ۹۰ روزه و پلن ویژه ۱۸۰ روزه است. تمدید از طریق پنل کاربری یا پذیرش باشگاه انجام می‌شود. اشتراک در آستانه انقضا ۷ روز قبل در پنل نمایش داده می‌شود. در صورت فریز، روزهای باقی‌مانده محفوظ می‌ماند. فاکتور هر پرداخت در بخش اشتراک قابل دانلود است. برای مشکل پرداخت با شماره ۰۹۱۷۳۳۹۰۰۳۲ تماس بگیرید.', 'Basic is 30 days, Pro 90 days and Elite 180 days. Renew from the member panel or reception. Expiring memberships are shown 7 days in advance. Frozen memberships keep remaining days. Every payment invoice is downloadable in the membership page. For payment issues call 09173390032.'
where not exists (select 1 from public.knowledge_docs where title_fa = 'اشتراک و پرداخت');
insert into public.knowledge_docs (title_fa, title_en, category, content_fa, content_en)
select 'راهنمای استفاده از پلتفرم', 'Platform Usage Guide', 'faq'::public.knowledge_category, 'برای ساخت برنامه تمرینی به بخش برنامه تمرینی بروید و دکمه تولید با هوش مصنوعی را بزنید. برنامه پس از تولید قابل ویرایش است و می‌توانید آن را برای تأیید مربی ارسال کنید. برای اجرای تمرین، روز موردنظر را انتخاب و دکمه شروع را بزنید؛ ست‌ها، وزنه و تکرار واقعی ذخیره می‌شوند و در صورت خروج، تمرین نیمه‌تمام بازیابی می‌شود. مربی صوتی با فرمان‌های فارسی و انگلیسی کار می‌کند. در بخش تغذیه می‌توانید وعده‌ها را ثبت کنید یا تصویر غذا را اسکن کنید. در حالت نمایشی، تمام داده‌ها روی همین مرورگر ذخیره می‌شوند.', 'To build a plan, open Workout Plan and press Generate with AI. The plan is editable and can be sent to a coach for approval. To train, pick a day and press Start; actual sets, weight and reps are saved and an unfinished session can be resumed. The voice coach understands Persian and English commands. In Nutrition you can log meals or scan a food photo. In demo mode all data stays in this browser.'
where not exists (select 1 from public.knowledge_docs where title_fa = 'راهنمای استفاده از پلتفرم');
