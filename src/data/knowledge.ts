import type { KnowledgeDoc } from '@/types';

const now = new Date().toISOString();

export const seedKnowledge: KnowledgeDoc[] = [
  {
    id: 'kb-club-rules',
    titleFa: 'قوانین مجموعه ورزشی کیوان',
    titleEn: 'Keivan Complex Rules',
    category: 'club',
    contentFa:
      'مجموعه ورزشی کیوان صدرا در شیراز، صدرا، گرین لند واقع شده است. ساعت کاری: شنبه تا چهارشنبه ۶ صبح تا ۱۲ شب و پنجشنبه ۶ صبح تا ۱۲ شب. تلفن: ۰۹۱۷۳۳۹۰۰۳۲. اینستاگرام: k1.gym.sport. دو سالن مجزا برای آقایان و بانوان، استخر، اتاق برف، سونا، ماساژ، سالن زیبایی، کارواش و کافه فعال است. استفاده از دمپایی مناسب، حوله شخصی و لباس ورزشی الزامی است. تجهیزات را پس از استفاده در جای خود قرار دهید. رزرو سرویس تا ۳ ساعت قبل قابل لغو است و در صورت لغو، نفر اول لیست انتظار جایگزین می‌شود.',
    contentEn:
      'Keivan Sadra complex is located in Sadra, Green Land, Shiraz. Hours: Saturday to Wednesday 6 AM to 12 AM, Thursday 6 AM to 12 AM. Phone 09173390032, Instagram k1.gym.sport. Separate men’s and women’s halls, pool, sauna, pilates and aerobics. Proper shoes, personal towel and sportswear are required. Return equipment after use. Class cancellation is allowed up to 3 hours before; the first person on the waiting list is promoted.',
    updatedAt: now
  },
  {
    id: 'kb-training-basics',
    titleFa: 'اصول پایه برنامه‌نویسی تمرین',
    titleEn: 'Training Programming Basics',
    category: 'training',
    contentFa:
      'برای هایپرتروفی، حجم هفتگی هر گروه عضلانی بین ۱۰ تا ۲۰ ست مؤثر توصیه می‌شود. برای قدرت، تکرارهای ۳ تا ۶ با شدت ۸۰ تا ۹۰ درصد یک تکرار بیشینه. برای کاهش چربی، حفظ تمرین قدرتی همراه با کسری کالری ملایم و فعالیت هوازی منظم مؤثرتر از حذف کامل کربوهیدرات است. بین جلسات تمرین یک گروه عضلانی حداقل ۴۸ ساعت استراحت لازم است. گرم‌کردن ۵ تا ۱۰ دقیقه‌ای و سردکردن سبک بخشی از هر جلسه است.',
    contentEn:
      'For hypertrophy, 10–20 effective weekly sets per muscle group is recommended. For strength, 3–6 reps at 80–90% 1RM. For fat loss, keep strength training with a mild calorie deficit and regular cardio rather than eliminating carbs. Allow at least 48 hours between sessions for the same muscle group. A 5–10 minute warm-up and light cool-down belong in every session.',
    updatedAt: now
  },
  {
    id: 'kb-nutrition-basics',
    titleFa: 'اصول تغذیه ورزشی',
    titleEn: 'Sports Nutrition Basics',
    category: 'nutrition',
    contentFa:
      'پروتئین برای ورزشکاران قدرتی ۱.۶ تا ۲.۲ گرم به ازای هر کیلوگرم وزن بدن توصیه می‌شود. چربی نباید کمتر از ۲۰ درصد کالری روزانه باشد. کربوهیدرات منبع اصلی انرژی تمرین است و برای تمرین‌های شدید ۴ تا ۷ گرم به ازای هر کیلوگرم وزن بدن متغیر است. آب‌رسانی: حدود ۳۰ تا ۳۵ میلی‌لیتر به ازای هر کیلوگرم وزن بدن در روز. وعده حاوی پروتئین در فاصله ۱ تا ۳ ساعت پس از تمرین به بازیابی کمک می‌کند. مکمل‌ها جایگزین غذای کامل نیستند.',
    contentEn:
      'Strength athletes need 1.6–2.2 g protein per kg body weight. Fat should not fall below 20% of daily calories. Carbohydrates are the main training fuel, varying 4–7 g/kg for intense training. Hydration: about 30–35 ml per kg body weight daily. A protein-containing meal within 1–3 hours post-workout supports recovery. Supplements never replace whole foods.',
    updatedAt: now
  },
  {
    id: 'kb-equipment',
    titleFa: 'ایمنی تجهیزات باشگاه',
    titleEn: 'Gym Equipment Safety',
    category: 'equipment',
    contentFa:
      'پیش از هر دستگاه، تنظیمات صندلی و وزن را بررسی کنید. در حرکات هالتر سنگین از همراه (Spotter) یا میله‌های ایمنی استفاده کنید. وزنه‌ها را پس از استفاده به رک برگردانید. در صورت درد تیز یا سرگیجه فوراً تمرین را متوقف کنید. هر دستگاه QR اختصاصی دارد که با اسکن آن آموزش، عضلات هدف، اشتباهات رایج و حرکات جایگزین نمایش داده می‌شود.',
    contentEn:
      'Check seat settings and weight before every machine. Use a spotter or safety pins for heavy barbell work. Return weights to the rack. Stop immediately if you feel sharp pain or dizziness. Every machine has a QR code linking to instructions, target muscles, common mistakes and alternatives.',
    updatedAt: now
  },
  {
    id: 'kb-membership',
    titleFa: 'اشتراک و پرداخت',
    titleEn: 'Membership & Payments',
    category: 'faq',
    contentFa:
      'پلن پایه ۳۰ روزه، پلن حرفه‌ای ۹۰ روزه و پلن ویژه ۱۸۰ روزه است. تمدید از طریق پنل کاربری یا پذیرش باشگاه انجام می‌شود. اشتراک در آستانه انقضا ۷ روز قبل در پنل نمایش داده می‌شود. در صورت فریز، روزهای باقی‌مانده محفوظ می‌ماند. فاکتور هر پرداخت در بخش اشتراک قابل دانلود است. برای مشکل پرداخت با شماره ۰۹۱۷۳۳۹۰۰۳۲ تماس بگیرید.',
    contentEn:
      'Basic is 30 days, Pro 90 days and Elite 180 days. Renew from the member panel or reception. Expiring memberships are shown 7 days in advance. Frozen memberships keep remaining days. Every payment invoice is downloadable in the membership page. For payment issues call 09173390032.',
    updatedAt: now
  },
  {
    id: 'kb-app-guide',
    titleFa: 'راهنمای استفاده از پلتفرم',
    titleEn: 'Platform Usage Guide',
    category: 'faq',
    contentFa:
      'برای ساخت برنامه تمرینی به بخش برنامه تمرینی بروید و دکمه تولید با هوش مصنوعی را بزنید. برنامه پس از تولید قابل ویرایش است و می‌توانید آن را برای تأیید مربی ارسال کنید. برای اجرای تمرین، روز موردنظر را انتخاب و دکمه شروع را بزنید؛ ست‌ها، وزنه و تکرار واقعی ذخیره می‌شوند و در صورت خروج، تمرین نیمه‌تمام بازیابی می‌شود. مربی صوتی با فرمان‌های فارسی و انگلیسی کار می‌کند. در بخش تغذیه می‌توانید وعده‌ها را ثبت کنید یا تصویر غذا را اسکن کنید. در حالت نمایشی، تمام داده‌ها روی همین مرورگر ذخیره می‌شوند.',
    contentEn:
      'To build a plan, open Workout Plan and press Generate with AI. The plan is editable and can be sent to a coach for approval. To train, pick a day and press Start; actual sets, weight and reps are saved and an unfinished session can be resumed. The voice coach understands Persian and English commands. In Nutrition you can log meals or scan a food photo. In demo mode all data stays in this browser.',
    updatedAt: now
  }
];
