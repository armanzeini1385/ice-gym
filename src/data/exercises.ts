import type { Exercise } from '@/types';

const e = (
  id: string,
  slug: string,
  nameFa: string,
  nameEn: string,
  category: Exercise['category'],
  level: Exercise['level'],
  equipment: string[],
  primaryFa: string[],
  primaryEn: string[],
  secondaryFa: string[],
  secondaryEn: string[],
  instructionsFa: string[],
  instructionsEn: string[],
  mistakesFa: string[],
  mistakesEn: string[],
  alternatives: string[],
  equipmentSlug?: string
): Exercise => ({
  id,
  slug,
  nameFa,
  nameEn,
  category,
  level,
  equipment,
  primaryMusclesFa: primaryFa,
  primaryMusclesEn: primaryEn,
  secondaryMusclesFa: secondaryFa,
  secondaryMusclesEn: secondaryEn,
  instructionsFa,
  instructionsEn,
  mistakesFa,
  mistakesEn,
  alternatives,
  equipmentSlug
});

export const seedExercises: Exercise[] = [
  e(
    'ex-bench-press', 'barbell-bench-press', 'پرس سینه هالتر', 'Barbell Bench Press', 'chest',
    'intermediate', ['barbell', 'bench'],
    ['سینه بزرگ'], ['Pectoralis major'], ['سرشانه جلو', 'پشت بازو'], ['Front delts', 'Triceps'],
    [
      'روی نیمکت دراز بکشید، پاها را محکم روی زمین بگذارید و هالتر را کمی بازتر از عرض شانه بگیرید.',
      'هالتر را با کنترل تا روی سینه پایین بیاورید، سپس بدون قفل کردن آرنج به بالا فشار دهید.'
    ],
    [
      'Lie on the bench with feet planted and grip the bar slightly wider than shoulder width.',
      'Lower the bar under control to your chest, then press up without locking the elbows hard.'
    ],
    ['بالا بردن باسن از نیمکت', 'باز کردن آرنج بیش از ۹۰ درجه'],
    ['Lifting hips off the bench', 'Flaring elbows beyond 90 degrees'],
    ['ex-incline-dumbbell', 'ex-chest-press-machine', 'ex-push-up'],
    'bench-press'
  ),
  e(
    'ex-incline-dumbbell', 'incline-dumbbell-press', 'پرس بالاسینه دمبل', 'Incline Dumbbell Press',
    'chest', 'intermediate', ['dumbbell', 'bench'],
    ['سینه بالا'], ['Upper chest'], ['سرشانه جلو', 'پشت بازو'], ['Front delts', 'Triceps'],
    [
      'نیمکت را روی شیب ۳۰ درجه تنظیم کنید و دمبل‌ها را در سطح سینه نگه دارید.',
      'دمبل‌ها را به سمت بالا و کمی inward فشار دهید و در پایین کشش را حس کنید.'
    ],
    [
      'Set the bench to a 30-degree incline and hold dumbbells at chest level.',
      'Press up and slightly inward, feeling the stretch at the bottom.'
    ],
    ['شیب بیش از حد نیمکت', 'پایین آوردن دمبل تا درد شانه'],
    ['Bench incline too steep', 'Lowering too far and straining the shoulder'],
    ['ex-bench-press', 'ex-chest-press-machine'],
    'bench-press'
  ),
  e(
    'ex-cable-fly', 'cable-fly', 'کراس اور سیم‌کش', 'Cable Fly', 'chest', 'beginner',
    ['cable'],
    ['سینه داخلی'], ['Inner chest'], ['سرشانه جلو'], ['Front delts'],
    [
      'دسته‌های سیم‌کش را در ارتفاع سینه بگیرید و کمی به جلو قدم بردارید.',
      'با آرنج کمی خم، دست‌ها را در یک قوس به هم نزدیک کنید و با کنترل برگردید.'
    ],
    [
      'Hold handles at chest height and step slightly forward.',
      'With a soft elbow bend, bring the handles together in an arc and return with control.'
    ],
    ['استفاده از وزن زیاد و تاب دادن', 'قفل کردن کامل آرنج'],
    ['Using too much weight and swinging', 'Fully locking the elbows'],
    ['ex-chest-press-machine', 'ex-incline-dumbbell'],
    'cable'
  ),
  e(
    'ex-push-up', 'push-up', 'شنا سوئدی', 'Push-up', 'chest', 'beginner', ['bodyweight'],
    ['سینه'], ['Chest'], ['پشت بازو', 'مرکز بدن'], ['Triceps', 'Core'],
    [
      'دست‌ها را کمی بازتر از شانه روی زمین بگذارید و بدن را یک خط مستقیم نگه دارید.',
      'سینه را تا نزدیک زمین پایین بیاورید و به بالا فشار دهید.'
    ],
    [
      'Place hands slightly wider than shoulders and keep a straight body line.',
      'Lower your chest toward the floor and press back up.'
    ],
    ['افتادن کمر', 'جلو آمدن سر'],
    ['Sagging hips', 'Pushing the head forward'],
    ['ex-bench-press', 'ex-chest-press-machine']
  ),
  e(
    'ex-chest-press-machine', 'chest-press-machine', 'پرس سینه دستگاه', 'Chest Press Machine',
    'chest', 'beginner', ['machine'],
    ['سینه'], ['Chest'], ['پشت بازو'], ['Triceps'],
    [
      'ارتفاع صندلی را طوری تنظیم کنید که دسته‌ها هم‌سطح سینه باشند.',
      'دسته‌ها را به جلو فشار دهید و در بازگشت کشش سینه را حفظ کنید.'
    ],
    [
      'Set the seat so the handles align with your chest.',
      'Press the handles forward and keep chest tension on the return.'
    ],
    ['تنظیم نبودن صندلی', 'رها کردن سریع وزنه'],
    ['Wrong seat height', 'Letting the weight drop fast'],
    ['ex-bench-press', 'ex-push-up'],
    'chest-press-machine'
  ),
  e(
    'ex-lat-pulldown', 'lat-pulldown', 'لت پول‌داون', 'Lat Pulldown', 'back', 'beginner',
    ['machine'],
    ['پشتی بزرگ'], ['Latissimus dorsi'], ['بازو جلو', 'میانی پشت'], ['Biceps', 'Mid back'],
    [
      'زانوها را زیر پد قرار دهید و میله را کمی بازتر از شانه بگیرید.',
      'میله را تا بالای سینه پایین بکشید، آرنج‌ها را پایین بیاورید و با کنترل برگردید.'
    ],
    [
      'Secure knees under the pad and grip the bar slightly wider than shoulders.',
      'Pull the bar to your upper chest, drive elbows down, and return with control.'
    ],
    ['کشیدن میله پشت گردن', 'تاب دادن بدن برای وزنه بیشتر'],
    ['Pulling the bar behind the neck', 'Swinging the torso for momentum'],
    ['ex-pull-up', 'ex-seated-row'],
    'lat-pulldown'
  ),
  e(
    'ex-barbell-row', 'barbell-row', 'زیربغل هالتر خم', 'Barbell Row', 'back', 'intermediate',
    ['barbell'],
    ['پشتی بزرگ'], ['Lats'], ['ذوزنقه', 'میانی پشت', 'بازو جلو'], ['Traps', 'Mid back', 'Biceps'],
    [
      'هالتر را به عرض شانه بگیرید، لگن را عقب ببرید و ستون فقرات را صاف نگه دارید.',
      'میله را به سمت ناف بکشید و تیغه‌های شانه را به هم نزدیک کنید.'
    ],
    [
      'Grip the bar shoulder-width, hinge at the hips and keep a neutral spine.',
      'Pull the bar toward your navel and squeeze the shoulder blades.'
    ],
    ['گرد کردن کمر', 'استفاده از حرکت مومنتوم'],
    ['Rounding the lower back', 'Using momentum'],
    ['ex-seated-row', 'ex-dumbbell-row'],
    'barbell'
  ),
  e(
    'ex-seated-row', 'seated-cable-row', 'قایقی سیم‌کش', 'Seated Cable Row', 'back',
    'beginner', ['cable'],
    ['میانی پشت'], ['Mid back'], ['پشتی بزرگ', 'بازو جلو'], ['Lats', 'Biceps'],
    [
      'نشسته، کمر صاف و دسته را بگیرید؛ زانوها کمی خم باشند.',
      'دسته را به سمت شکم بکشید، آرنج‌ها نزدیک بدن و سپس با کنترل رها کنید.'
    ],
    [
      'Sit tall with a neutral spine and grab the handle, knees slightly bent.',
      'Pull the handle to your abdomen with elbows close, then release with control.'
    ],
    ['تاب دادن تنه', 'بالا کشیدن شانه‌ها'],
    ['Rocking the torso', 'Shrugging the shoulders'],
    ['ex-barbell-row', 'ex-lat-pulldown'],
    'cable'
  ),
  e(
    'ex-pull-up', 'pull-up', 'بارفیکس', 'Pull-up', 'back', 'advanced', ['bodyweight'],
    ['پشتی بزرگ'], ['Lats'], ['بازو جلو', 'مرکز بدن'], ['Biceps', 'Core'],
    [
      'میله را به عرض شانه بگیرید و از حالت آویزان شروع کنید.',
      'بدن را تا رسیدن چانه به میله بالا بکشید و آهسته پایین بیایید.'
    ],
    [
      'Hang from the bar with a shoulder-width grip.',
      'Pull until your chin clears the bar, then lower slowly.'
    ],
    ['تاب دادن بدن', 'نیمه‌کاره رها کردن'],
    ['Kipping excessively', 'Dropping down without control'],
    ['ex-lat-pulldown', 'ex-seated-row'],
    'pull-up-bar'
  ),
  e(
    'ex-dumbbell-row', 'one-arm-dumbbell-row', 'زیربغل دمبل تک‌دست', 'One-arm Dumbbell Row',
    'back', 'beginner', ['dumbbell', 'bench'],
    ['پشتی بزرگ'], ['Lats'], ['میانی پشت', 'بازو جلو'], ['Mid back', 'Biceps'],
    [
      'یک دست و زانو را روی نیمکت بگذارید و کمر را صاف نگه دارید.',
      'دمبل را به سمت لگن بکشید و در پایین کشش را کنترل کنید.'
    ],
    [
      'Support one hand and knee on the bench with a flat back.',
      'Row the dumbbell toward your hip and control the stretch at the bottom.'
    ],
    ['چرخش تنه', 'کشیدن به سمت شانه'],
    ['Rotating the torso', 'Row toward the shoulder'],
    ['ex-seated-row', 'ex-barbell-row'],
    'dumbbell'
  ),
  e(
    'ex-overhead-press', 'overhead-press', 'پرس سرشانه هالتر', 'Overhead Press', 'shoulders',
    'intermediate', ['barbell'],
    ['سرشانه'], ['Shoulders'], ['پشت بازو', 'مرکز بدن'], ['Triceps', 'Core'],
    [
      'هالتر را جلوی شانه‌ها بگیرید و شکم را سفت کنید.',
      'میله را بالای سر ببرید بدون قوس دادن کمر و با کنترل پایین بیاورید.'
    ],
    [
      'Hold the bar at shoulder level and brace your core.',
      'Press overhead without arching the lower back and lower with control.'
    ],
    ['قوس زیاد کمر', 'قفل کردن زانوها'],
    ['Overarching the back', 'Bouncing at the knees'],
    ['ex-lateral-raise', 'ex-shoulder-press-machine'],
    'barbell'
  ),
  e(
    'ex-lateral-raise', 'lateral-raise', 'نشر از جانب دمبل', 'Dumbbell Lateral Raise', 'shoulders',
    'beginner', ['dumbbell'],
    ['سرشانه میانی'], ['Lateral delts'], ['ذوزنقه'], ['Traps'],
    [
      'دمبل‌ها را کنار بدن بگیرید و آرنج را کمی خم کنید.',
      'دست‌ها را تا ارتفاع شانه بالا ببرید و آهسته پایین بیاورید.'
    ],
    [
      'Hold dumbbells at your sides with a slight elbow bend.',
      'Raise to shoulder height and lower slowly.'
    ],
    ['تاب دادن بدن', 'بالا بردن شانه‌ها'],
    ['Swinging the body', 'Shrugging the shoulders'],
    ['ex-face-pull', 'ex-rear-delt-fly'],
    'dumbbell'
  ),
  e(
    'ex-face-pull', 'face-pull', 'فیس پول', 'Face Pull', 'shoulders', 'beginner', ['cable'],
    ['سرشانه پشتی'], ['Rear delts'], ['ذوزنقه', 'میانی پشت'], ['Traps', 'Mid back'],
    [
      'طناب را در ارتفاع صورت بگیرید و کف دست‌ها رو به داخل باشد.',
      'طناب را به سمت پیشانی بکشید و در انتها تیغه‌های شانه را جمع کنید.'
    ],
    [
      'Set the rope at face height with palms facing in.',
      'Pull toward your forehead and squeeze the shoulder blades.'
    ],
    ['وزنه زیاد', 'کشیدن به سمت سینه'],
    ['Too much weight', 'Pulling toward the chest'],
    ['ex-lateral-raise', 'ex-seated-row'],
    'cable'
  ),
  e(
    'ex-rear-delt-fly', 'rear-delt-fly-machine', 'نشر خم دستگاه', 'Rear Delt Fly Machine',
    'shoulders', 'beginner', ['machine'],
    ['سرشانه پشتی'], ['Rear delts'], ['میانی پشت'], ['Mid back'],
    [
      'روی دستگاه بنشینید و دسته‌ها را با آرنج کمی خم بگیرید.',
      'دست‌ها را به عقب و بیرون باز کنید و با کنترل برگردید.'
    ],
    [
      'Sit on the machine and hold the handles with soft elbows.',
      'Open the arms back and outward, then return with control.'
    ],
    ['تاب دادن تنه', 'بالا بردن شانه‌ها'],
    ['Rocking the torso', 'Shrugging'],
    ['ex-face-pull', 'ex-lateral-raise'],
    'rear-delt-machine'
  ),
  e(
    'ex-barbell-curl', 'barbell-curl', 'جلو بازو هالتر', 'Barbell Curl', 'arms', 'beginner',
    ['barbell'],
    ['جلو بازو'], ['Biceps'], ['ساعد'], ['Forearms'],
    [
      'هالتر را به عرض شانه بگیرید و آرنج‌ها را نزدیک بدن ثابت نگه دارید.',
      'میله را تا بالا بیاورید و آهسته پایین ببرید.'
    ],
    [
      'Grip the bar shoulder-width and keep elbows pinned to your sides.',
      'Curl the bar up and lower it slowly.'
    ],
    ['تاب دادن بدن', 'جلو آوردن آرنج'],
    ['Swinging the torso', 'Letting elbows drift forward'],
    ['ex-hammer-curl', 'ex-cable-curl'],
    'barbell'
  ),
  e(
    'ex-hammer-curl', 'hammer-curl', 'جلو بازو چکشی', 'Hammer Curl', 'arms', 'beginner',
    ['dumbbell'],
    ['جلو بازو', 'ساعد'], ['Biceps', 'Brachialis'], ['ساعد'], ['Forearms'],
    [
      'دمبل‌ها را با کف دست رو به داخل بگیرید.',
      'دمبل‌ها را بالا بیاورید و آرنج را ثابت نگه دارید.'
    ],
    [
      'Hold dumbbells with palms facing each other.',
      'Curl up while keeping the elbows still.'
    ],
    ['تاب دادن بدن', 'رها کردن سریع'],
    ['Swinging', 'Fast lowering'],
    ['ex-barbell-curl', 'ex-cable-curl'],
    'dumbbell'
  ),
  e(
    'ex-triceps-pushdown', 'triceps-pushdown', 'پشت بازو سیم‌کش', 'Triceps Pushdown', 'arms',
    'beginner', ['cable'],
    ['پشت بازو'], ['Triceps'], ['ساعد'], ['Forearms'],
    [
      'دسته را در ارتفاع سینه بگیرید و آرنج‌ها را کنار بدن ثابت کنید.',
      'ساعد را تا صاف شدن کامل پایین فشار دهید و با کنترل برگردید.'
    ],
    [
      'Hold the handle at chest height with elbows at your sides.',
      'Press down until the arm is straight, then return with control.'
    ],
    ['جلو آوردن آرنج', 'تاب دادن بدن'],
    ['Elbows drifting forward', 'Leaning and swinging'],
    ['ex-overhead-extension', 'ex-dips'],
    'cable'
  ),
  e(
    'ex-overhead-extension', 'overhead-triceps-extension', 'پشت بازو بالای سر', 'Overhead Triceps Extension',
    'arms', 'intermediate', ['dumbbell'],
    ['پشت بازو'], ['Triceps'], ['ساعد'], ['Forearms'],
    [
      'یک دمبل را بالای سر با دو دست بگیرید و آرنج‌ها را نزدیک سر نگه دارید.',
      'دمبل را پشت سر پایین ببرید و سپس به بالا فشار دهید.'
    ],
    [
      'Hold a dumbbell overhead with both hands, elbows close to the head.',
      'Lower behind the head and press back up.'
    ],
    ['باز کردن آرنج‌ها', 'قوس دادن کمر'],
    ['Flaring elbows', 'Arching the back'],
    ['ex-triceps-pushdown', 'ex-dips'],
    'dumbbell'
  ),
  e(
    'ex-dips', 'parallel-bar-dips', 'پارالل', 'Parallel Bar Dips', 'arms', 'advanced',
    ['bodyweight'],
    ['پشت بازو', 'سینه پایین'], ['Triceps', 'Lower chest'], ['سرشانه جلو'], ['Front delts'],
    [
      'روی میله‌های موازی قرار بگیرید و بدن را کمی به جلو متمایل کنید.',
      'تا خم شدن حدود ۹۰ درجه آرنج پایین بروید و به بالا فشار دهید.'
    ],
    [
      'Support yourself on parallel bars with a slight forward lean.',
      'Lower until elbows reach about 90 degrees, then press up.'
    ],
    ['پایین رفتن بیش از حد', 'تاب دادن بدن'],
    ['Going too deep', 'Swinging the legs'],
    ['ex-triceps-pushdown', 'ex-push-up']
  ),
  e(
    'ex-back-squat', 'back-squat', 'اسکوات هالتر', 'Back Squat', 'legs', 'intermediate',
    ['barbell', 'squat-rack'],
    ['چهارسر ران', 'سرینی'], ['Quads', 'Glutes'], ['همسترینگ', 'مرکز بدن'], ['Hamstrings', 'Core'],
    [
      'هالتر را روی عضلات پشت شانه قرار دهید و پاها به عرض شانه باز باشند.',
      'لگن را عقب و پایین ببرید تا ران موازی زمین شود و سپس برخیزید.'
    ],
    [
      'Place the bar across the upper back with feet shoulder-width.',
      'Hinge hips back and down until thighs are parallel, then stand up.'
    ],
    ['افتادن زانو به داخل', 'گرد شدن کمر'],
    ['Knees caving in', 'Rounding the back'],
    ['ex-leg-press', 'ex-walking-lunge'],
    'squat-rack'
  ),
  e(
    'ex-leg-press', 'leg-press', 'پرس پا', 'Leg Press', 'legs', 'beginner', ['machine'],
    ['چهارسر ران', 'سرینی'], ['Quads', 'Glutes'], ['همسترینگ'], ['Hamstrings'],
    [
      'کمر و باسن را کامل به پشتی تکیه دهید و پاها را به عرض شانه بگذارید.',
      'سکو را با کنترل پایین بیاورید و بدون قفل کردن زانو فشار دهید.'
    ],
    [
      'Keep your back and hips fully against the pad, feet shoulder-width.',
      'Lower the platform with control and press without locking knees.'
    ],
    ['بالا آمدن باسن', 'قفل کردن کامل زانو'],
    ['Hips lifting', 'Locking the knees'],
    ['ex-back-squat', 'ex-leg-extension'],
    'leg-press'
  ),
  e(
    'ex-romanian-deadlift', 'romanian-deadlift', 'ددلیفت رومانیایی', 'Romanian Deadlift', 'legs',
    'intermediate', ['barbell'],
    ['همسترینگ', 'سرینی'], ['Hamstrings', 'Glutes'], ['کمر'], ['Erectors'],
    [
      'هالتر را جلوی ران بگیرید، زانو را کمی خم و کمر را صاف نگه دارید.',
      'لگن را عقب ببرید تا کشش همسترینگ حس شود و سپس برخیزید.'
    ],
    [
      'Hold the bar in front of your thighs with soft knees and a flat back.',
      'Hinge the hips back until you feel hamstring tension, then stand.'
    ],
    ['گرد کردن کمر', 'پایین رفتن بیش از حد'],
    ['Rounding the back', 'Going too low'],
    ['ex-leg-curl', 'ex-back-squat'],
    'barbell'
  ),
  e(
    'ex-leg-extension', 'leg-extension', 'جلو پا دستگاه', 'Leg Extension', 'legs', 'beginner',
    ['machine'],
    ['چهارسر ران'], ['Quads'], ['—'], ['—'],
    [
      'پشتی صندلی را طوری تنظیم کنید که زانو در محور دستگاه باشد.',
      'ساق را تا صاف شدن پا بالا ببرید و با کنترل پایین بیاورید.'
    ],
    [
      'Adjust the seat so your knee aligns with the machine pivot.',
      'Extend the lower leg until straight, then lower with control.'
    ],
    ['تاب دادن وزنه', 'بالا بردن باسن از صندلی'],
    ['Swinging the weight', 'Lifting hips off the seat'],
    ['ex-leg-press', 'ex-walking-lunge'],
    'leg-extension'
  ),
  e(
    'ex-leg-curl', 'leg-curl', 'پشت پا دستگاه', 'Leg Curl', 'legs', 'beginner', ['machine'],
    ['همسترینگ'], ['Hamstrings'], ['ساق'], ['Calves'],
    [
      'روی دستگاه دراز بکشید و پد را بالای پاشنه قرار دهید.',
      'ساق را به سمت باسن بکشید و آهسته رها کنید.'
    ],
    [
      'Lie on the machine with the pad just above your heels.',
      'Curl the lower leg toward your glutes and release slowly.'
    ],
    ['بالا آمدن لگن', 'رها کردن سریع'],
    ['Hips lifting', 'Snapping back'],
    ['ex-romanian-deadlift', 'ex-leg-press'],
    'leg-curl'
  ),
  e(
    'ex-walking-lunge', 'walking-lunge', 'لانج راه‌رفتن', 'Walking Lunge', 'legs', 'intermediate',
    ['dumbbell'],
    ['چهارسر ران', 'سرینی'], ['Quads', 'Glutes'], ['همسترینگ', 'تعادل'], ['Hamstrings', 'Balance'],
    [
      'دمبل‌ها را کنار بدن بگیرید و یک قدم بلند به جلو بردارید.',
      'زانوی عقب را تا نزدیک زمین پایین ببرید و با پای جلو برخیزید.'
    ],
    [
      'Hold dumbbells at your sides and step forward.',
      'Lower the rear knee toward the floor and drive up with the front leg.'
    ],
    ['کوتاه بودن قدم', 'افتادن زانو به داخل'],
    ['Short steps', 'Knee collapsing inward'],
    ['ex-leg-press', 'ex-back-squat'],
    'dumbbell'
  ),
  e(
    'ex-calf-raise', 'calf-raise', 'ساق پا ایستاده', 'Standing Calf Raise', 'legs', 'beginner',
    ['machine'],
    ['ساق'], ['Calves'], ['—'], ['—'],
    [
      'پنجه پا را روی سکو قرار دهید و پاشنه را پایین بیاورید.',
      'روی پنجه بلند شوید و در بالا یک لحظه توقف کنید.'
    ],
    [
      'Place the balls of your feet on the platform and drop your heels.',
      'Rise onto your toes and pause at the top.'
    ],
    ['تاب دادن سریع', 'دامنه حرکتی کم'],
    ['Bouncing', 'Short range of motion'],
    ['ex-leg-press'],
    'calf-raise'
  ),
  e(
    'ex-plank', 'plank', 'پلانک', 'Plank', 'abs', 'beginner', ['bodyweight'],
    ['مرکز بدن'], ['Core'], ['سرشانه', 'سرینی'], ['Shoulders', 'Glutes'],
    [
      'ساعدها را زیر شانه قرار دهید و بدن را یک خط مستقیم نگه دارید.',
      'شکم را سفت کنید و بدون افتادن کمر زمان را حفظ کنید.'
    ],
    [
      'Place forearms under shoulders and keep a straight body line.',
      'Brace your abs and hold without letting the hips sag.'
    ],
    ['افتادن کمر', 'حبس نفس'],
    ['Sagging hips', 'Holding your breath'],
    ['ex-cable-crunch', 'ex-hanging-leg-raise']
  ),
  e(
    'ex-hanging-leg-raise', 'hanging-leg-raise', 'کرانچ آویزان', 'Hanging Leg Raise', 'abs',
    'advanced', ['bodyweight'],
    ['شکم پایین'], ['Lower abs'], ['مرکز بدن', 'بازو'], ['Core', 'Grip'],
    [
      'از بارفیکس آویزان شوید و بدن را بدون تاب کنترل کنید.',
      'پاها را تا سطح لگن یا بالاتر بالا ببرید و آهسته پایین بیاورید.'
    ],
    [
      'Hang from the bar with control, avoiding swing.',
      'Raise legs to hip height or higher, then lower slowly.'
    ],
    ['تاب دادن بدن', 'استفاده از مومنتوم'],
    ['Swinging', 'Using momentum'],
    ['ex-cable-crunch', 'ex-plank'],
    'pull-up-bar'
  ),
  e(
    'ex-cable-crunch', 'cable-crunch', 'کرانچ سیم‌کش', 'Cable Crunch', 'abs', 'intermediate',
    ['cable'],
    ['شکم'], ['Abs'], ['مرکز بدن'], ['Core'],
    [
      'زانو زده، طناب را کنار سر بگیرید و لگن را ثابت نگه دارید.',
      'تنه را به سمت پایین جمع کنید و با کنترل برگردید.'
    ],
    [
      'Kneel and hold the rope beside your head with hips fixed.',
      'Crunch your torso down and return with control.'
    ],
    ['کشیدن با بازو', 'حرکت لگن'],
    ['Pulling with arms', 'Hinging at the hips'],
    ['ex-plank', 'ex-russian-twist'],
    'cable'
  ),
  e(
    'ex-russian-twist', 'russian-twist', 'چرخش روسی', 'Russian Twist', 'abs', 'beginner',
    ['medicine-ball'],
    ['شکم پهلو'], ['Obliques'], ['مرکز بدن'], ['Core'],
    [
      'بنشینید، زانوها خم و پاشنه‌ها کمی بالا باشد.',
      'توپ یا وزنه را از یک پهلو به پهلوی دیگر بچرخانید و مرکز بدن را ثابت نگه دارید.'
    ],
    [
      'Sit with knees bent and heels slightly raised.',
      'Rotate the ball from side to side while keeping the core stable.'
    ],
    ['گرد کردن کمر', 'حرکت سریع و بی‌کنترل'],
    ['Rounding the back', 'Fast uncontrolled rotation'],
    ['ex-cable-crunch', 'ex-plank'],
    'medicine-ball'
  ),
  e(
    'ex-treadmill-run', 'treadmill-run', 'دویدن روی تردمیل', 'Treadmill Run', 'cardio', 'beginner',
    ['cardio'],
    ['قلب و عروق'], ['Cardiovascular'], ['پا'], ['Legs'],
    [
      'با سرعت پایین شروع کنید و پس از ۳ دقیقه گرم شدن به سرعت هدف برسید.',
      'قدم‌ها را کوتاه و منظم نگه دارید و از چنگ زدن به دستگیره پرهیز کنید.'
    ],
    [
      'Start slow and reach target speed after a 3-minute warm-up.',
      'Keep steps short and consistent; avoid holding the rails.'
    ],
    ['شروع ناگهانی با سرعت بالا', 'تکیه دادن به دستگیره'],
    ['Starting at high speed', 'Leaning on the rails'],
    ['ex-elliptical', 'ex-rower'],
    'treadmill'
  ),
  e(
    'ex-elliptical', 'elliptical', 'الپتیکال', 'Elliptical Trainer', 'cardio', 'beginner',
    ['cardio'],
    ['قلب و عروق'], ['Cardiovascular'], ['پا', 'بازو'], ['Legs', 'Arms'],
    [
      'پاها را روی پدال قرار دهید و دسته‌های متحرک را بگیرید.',
      'حرکت را با ریتم ثابت ادامه دهید و مقاومت را تدریجی افزایش دهید.'
    ],
    [
      'Place feet on the pedals and grab the moving handles.',
      'Maintain a steady rhythm and increase resistance gradually.'
    ],
    ['قوس زیاد کمر', 'گام‌های خیلی بلند'],
    ['Excessive back arch', 'Overly long strides'],
    ['ex-treadmill-run', 'ex-stepper'],
    'elliptical'
  ),
  e(
    'ex-stepper', 'stair-stepper', 'پله‌رو', 'Stair Stepper', 'cardio', 'intermediate', ['cardio'],
    ['قلب و عروق', 'سرینی'], ['Cardiovascular', 'Glutes'], ['پا'], ['Legs'],
    [
      'با سرعت آهسته شروع کنید و قامت را صاف نگه دارید.',
      'قدم‌ها را کامل بردارید و از تکیه دادن به دستگیره پرهیز کنید.'
    ],
    [
      'Start slowly and keep your posture upright.',
      'Take full steps and avoid leaning on the handles.'
    ],
    ['تکیه دادن به دستگیره', 'قدم‌های ناقص'],
    ['Leaning on rails', 'Partial steps'],
    ['ex-elliptical', 'ex-treadmill-run'],
    'stepper'
  ),
  e(
    'ex-rower', 'rowing-machine', 'دستگاه قایقرانی', 'Rowing Machine', 'cardio', 'intermediate',
    ['cardio'],
    ['تمام بدن', 'قلب و عروق'], ['Full body', 'Cardiovascular'], ['پا', 'پشت'], ['Legs', 'Back'],
    [
      'با پاها شروع کنید، سپس تنه و در نهایت بازوها را بکشید.',
      'در بازگشت ترتیب معکوس را رعایت کنید و ریتم را ثابت نگه دارید.'
    ],
    [
      'Drive with the legs, then the torso, then pull with the arms.',
      'Reverse the order on the return and keep a steady rhythm.'
    ],
    ['شروع با بازو', 'گرد کردن کمر'],
    ['Pulling with arms first', 'Rounding the back'],
    ['ex-treadmill-run', 'ex-elliptical'],
    'rower'
  ),
  e(
    'ex-kettlebell-swing', 'kettlebell-swing', 'سوئینگ کتل‌بل', 'Kettlebell Swing', 'full_body',
    'intermediate', ['kettlebell'],
    ['سرینی', 'همسترینگ'], ['Glutes', 'Hamstrings'], ['مرکز بدن', 'پشت'], ['Core', 'Back'],
    [
      'کتل‌بل را با دو دست بگیرید و لگن را عقب ببرید.',
      'با انقباض سرینی کتل‌بل را تا ارتفاع سینه پرتاب کنید و اجازه دهید پایین بیاید.'
    ],
    [
      'Hold the kettlebell with both hands and hinge at the hips.',
      'Snap the hips to swing the bell to chest height and let it fall back.'
    ],
    ['استفاده از دست برای بالا بردن', 'گرد کردن کمر'],
    ['Lifting with the arms', 'Rounding the back'],
    ['ex-battle-rope', 'ex-farmers-carry'],
    'kettlebells'
  ),
  e(
    'ex-burpee', 'burpee', 'برپی', 'Burpee', 'full_body', 'intermediate', ['bodyweight'],
    ['تمام بدن'], ['Full body'], ['قلب و عروق'], ['Cardiovascular'],
    [
      'از حالت ایستاده به اسکوات بروید و دست‌ها را روی زمین بگذارید.',
      'پاها را به عقب ببرید، سپس به جلو بیاورید و با پرش برخیزید.'
    ],
    [
      'Drop from standing into a squat with hands on the floor.',
      'Kick the legs back, bring them forward and jump up.'
    ],
    ['افتادن کمر', 'فرود سخت'],
    ['Sagging hips', 'Hard landings'],
    ['ex-battle-rope', 'ex-treadmill-run']
  ),
  e(
    'ex-battle-rope', 'battle-rope', 'طناب نبرد', 'Battle Ropes', 'full_body', 'intermediate',
    ['functional'],
    ['تمام بدن', 'سرشانه'], ['Full body', 'Shoulders'], ['مرکز بدن'], ['Core'],
    [
      'در حالت نیمه‌اسکوات طناب‌ها را بگیرید و شکم را سفت کنید.',
      'موج‌های متناوب و سریع ایجاد کنید و ریتم را حفظ کنید.'
    ],
    [
      'Hold the ropes in a half-squat with a braced core.',
      'Create fast alternating waves and maintain rhythm.'
    ],
    ['قفل کردن زانو', 'استفاده فقط از بازو'],
    ['Locking the knees', 'Using only the arms'],
    ['ex-kettlebell-swing', 'ex-medicine-ball-slam'],
    'functional-rig'
  ),
  e(
    'ex-medicine-ball-slam', 'medicine-ball-slam', 'اسلم توپ طبی', 'Medicine Ball Slam', 'full_body',
    'beginner', ['medicine-ball'],
    ['تمام بدن'], ['Full body'], ['شکم', 'سرشانه'], ['Abs', 'Shoulders'],
    [
      'توپ را بالای سر ببرید و بدن را کشیده نگه دارید.',
      'توپ را با قدرت به زمین بکوبید و سپس برای تکرار بعدی بردارید.'
    ],
    [
      'Raise the ball overhead and keep the body tall.',
      'Slam the ball into the floor, then pick it up for the next rep.'
    ],
    ['گرد کردن کمر', 'بلند نکردن توپ از کمر'],
    ['Rounding the back', 'Lifting with the back'],
    ['ex-battle-rope', 'ex-kettlebell-swing'],
    'medicine-ball'
  ),
  e(
    'ex-farmers-carry', 'farmers-carry', 'راه‌رفتن کشاورز', "Farmer's Carry", 'full_body',
    'beginner', ['dumbbell'],
    ['ساعد', 'مرکز بدن'], ['Grip', 'Core'], ['پا', 'سرشانه'], ['Legs', 'Shoulders'],
    [
      'دمبل‌های سنگین را کنار بدن بگیرید و شانه‌ها را عقب نگه دارید.',
      'با قدم‌های کوتاه و قامت صاف مسیر مشخصی را طی کنید.'
    ],
    [
      'Hold heavy dumbbells at your sides with shoulders back.',
      'Walk a set distance with short steps and an upright posture.'
    ],
    ['خم شدن به یک طرف', 'بالا انداختن شانه'],
    ['Leaning to one side', 'Shrugging'],
    ['ex-kettlebell-swing', 'ex-walking-lunge'],
    'dumbbell'
  )
];

export const exerciseById = (id: string) => seedExercises.find((x) => x.id === id);
export const exerciseBySlug = (slug: string) => seedExercises.find((x) => x.slug === slug);
