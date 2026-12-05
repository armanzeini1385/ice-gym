import type {
  AttendanceEvent,
  BlogPost,
  ClubSpace,
  Coupon,
  FoodOrder,
  GymLocation,
  MenuItem,
  PhotoBoothSession,
  Reservation,
  ServiceOffering,
  Specialist,
  ThemeSettings,
  WalletCredit,
  WalletTransaction
} from '@/types';
import { dayKey } from '@/lib/utils';

const at = (dayOffset: number, hour: number, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};
const onDay = (dayOffset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return dayKey(d);
};
const future = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

/* ------------------------------ Spaces ------------------------------ */

export const seedSpaces: ClubSpace[] = [
  {
    id: 'sp-gym-men',
    slug: 'men-gym',
    nameFa: 'سالن بدنسازی آقایان',
    nameEn: 'Men’s Strength Hall',
    category: 'gym_men',
    summaryFa: '۹۰۰ متر تجهیزات قدرتی، هوازی و وزنه آزاد با نورپردازی حرفه‌ای',
    summaryEn: '900 m² of strength, cardio and free-weight training with professional lighting',
    descriptionFa:
      'سالن اصلی آقایان با دستگاه‌های ایزوله و چندکاره، نیمکت‌های پرس، هالترهای المپیک، رک‌های اسکوات و ناحیه وزنه آزاد طراحی شده است. کف ضربه‌گیر، تهویه صنعتی و آینه‌های تمام‌قد امکان تمرین ایمن و کنترل فرم را فراهم می‌کند. مربیان بدنسازی در ساعات اوج حضور دارند و برنامه‌های شخصی‌سازی‌شده ارائه می‌دهند.',
    descriptionEn:
      'The main men’s hall includes selectorized machines, bench stations, Olympic bars, squat racks and a dedicated free-weight zone. Shock-absorbing flooring, industrial ventilation and full-length mirrors support safe, well-controlled training. Strength coaches are on the floor during peak hours.',
    images: [`${import.meta.env.BASE_URL}images/floor-wide.png`, `${import.meta.env.BASE_URL}images/machines-row.png`, `${import.meta.env.BASE_URL}images/hero-elliptical.png`],
    hoursFa: 'شنبه تا پنجشنبه ۶ صبح تا ۱۲ شب',
    hoursEn: 'Sat–Thu 6 AM – 12 AM',
    capacity: 45,
    amenitiesFa: ['وزنه آزاد', 'دستگاه‌های ایزوله', 'ناحیه هوازی', 'کمد و دوش', 'مربی حاضر در سالن'],
    amenitiesEn: ['Free weights', 'Selectorized machines', 'Cardio zone', 'Lockers & showers', 'Floor coach'],
    rulesFa: ['استفاده از حوله شخصی الزامی است.', 'بازگرداندن وزنه‌ها به رک الزامی است.', 'کفش ورزشی تمیز لازم است.'],
    rulesEn: ['A personal towel is required.', 'Re-rack all weights.', 'Clean training shoes are required.'],
    specialistId: 'spc-reza',
    basePrice: 180000,
    occupancy: 'high',
    accessFa: 'طبقه همکف، ضلع شمالی، کنار پذیرش اصلی',
    accessEn: 'Ground floor, north wing, beside the main reception',
    active: true,
    order: 1
  },
  {
    id: 'sp-gym-women',
    slug: 'women-gym',
    nameFa: 'سالن بدنسازی بانوان',
    nameEn: 'Women’s Strength Hall',
    category: 'gym_women',
    summaryFa: 'فضای اختصاصی بانوان با دستگاه‌های کامل و مربی خانم',
    summaryEn: 'Dedicated women’s floor with full equipment and female coaching',
    descriptionFa:
      'سالن بانوان با پوشش کامل حریم خصوصی، تجهیزات قدرتی و هوازی اختصاصی و تیم مربیان خانم اداره می‌شود. برنامه‌های چربی‌سوزی، عضله‌سازی و اصلاح فرم بر اساس ارزیابی اولیه ارائه می‌شود.',
    descriptionEn:
      'The women’s hall offers complete privacy, dedicated strength and cardio equipment and an all-female coaching team. Fat-loss, hypertrophy and posture programs start with an initial assessment.',
    images: [`${import.meta.env.BASE_URL}images/cardio-window.png`, `${import.meta.env.BASE_URL}images/functional-zone.png`],
    hoursFa: 'شنبه تا پنجشنبه ۷ صبح تا ۱۰ شب',
    hoursEn: 'Sat–Thu 7 AM – 10 PM',
    capacity: 30,
    amenitiesFa: ['حریم خصوصی کامل', 'مربی خانم', 'دستگاه‌های اختصاصی', 'رختکن مجزا'],
    amenitiesEn: ['Full privacy', 'Female coaches', 'Dedicated machines', 'Separate changing room'],
    rulesFa: ['رزرو برای ساعات اوج الزامی است.', 'ورود با کارت عضویت انجام می‌شود.'],
    rulesEn: ['Booking is required at peak hours.', 'Entry requires a membership card.'],
    specialistId: 'spc-negar',
    basePrice: 180000,
    occupancy: 'medium',
    accessFa: 'طبقه اول، راهروی شرقی',
    accessEn: 'First floor, east corridor',
    active: true,
    order: 2
  },
  {
    id: 'sp-functional',
    slug: 'functional',
    nameFa: 'سالن عملکردی',
    nameEn: 'Functional Training Zone',
    category: 'functional',
    summaryFa: 'کراس‌فیت، TRX، کتل‌بل و مسیرهای آمادگی جسمانی',
    summaryEn: 'CrossFit, TRX, kettlebells and athletic conditioning',
    descriptionFa:
      'ناحیه عملکردی با تشک‌های تخصصی، رک‌های کراس‌فیت، کتل‌بل، طناب، sled و فضای باز تمرینات انفجاری تجهیز شده است. جلسات کوچک با تمرکز بر قدرت کاربردی، تعادل و استقامت قلبی‌تنفسی برگزار می‌شود.',
    descriptionEn:
      'The functional zone is equipped with specialty flooring, CrossFit rigs, kettlebells, ropes, sleds and open space for explosive work. Small-group sessions focus on usable strength, balance and conditioning.',
    images: [`${import.meta.env.BASE_URL}images/functional-zone.png`, `${import.meta.env.BASE_URL}images/floor-wide.png`],
    hoursFa: 'شنبه تا پنجشنبه ۶ صبح تا ۱۱ شب',
    hoursEn: 'Sat–Thu 6 AM – 11 PM',
    capacity: 18,
    amenitiesFa: ['رک کراس‌فیت', 'کتل‌بل', 'TRX', 'sled', 'مربی تخصصی'],
    amenitiesEn: ['CrossFit rig', 'Kettlebells', 'TRX', 'Sled track', 'Specialist coach'],
    rulesFa: ['جلسات گروهی حداکثر ۸ نفر است.', 'تجهیزات پس از استفاده ضدعفونی می‌شوند.'],
    rulesEn: ['Group sessions are capped at 8.', 'Equipment is sanitized after use.'],
    specialistId: 'spc-reza',
    basePrice: 220000,
    occupancy: 'medium',
    accessFa: 'طبقه همکف، انتهای ضلع غربی',
    accessEn: 'Ground floor, west wing end',
    active: true,
    order: 3
  },
  {
    id: 'sp-pilates',
    slug: 'pilates-studio',
    nameFa: 'استودیو پیلاتس و یوگا',
    nameEn: 'Pilates & Yoga Studio',
    category: 'pilates',
    summaryFa: 'استودیوی آرام با ریفورمر، تشک و نور طبیعی',
    summaryEn: 'Calm studio with reformers, mats and natural light',
    descriptionFa:
      'استودیو پیلاتس و یوگا با کف چوبی، نور طبیعی و تهویه آرام برای جلسات کنترل حرکت، انعطاف و تنفس طراحی شده است. جلسات خصوصی و نیمه‌خصوصی با ریفورمر و برنامه اصلاح ناهنجاری‌های وضعیتی ارائه می‌شود.',
    descriptionEn:
      'The Pilates and yoga studio features a wooden floor, natural light and quiet ventilation for movement control, mobility and breathwork. Private and semi-private reformer sessions address postural patterns.',
    images: [`${import.meta.env.BASE_URL}images/spaces/pilates.png`],
    hoursFa: 'شنبه تا پنجشنبه ۸ صبح تا ۹ شب',
    hoursEn: 'Sat–Thu 8 AM – 9 PM',
    capacity: 12,
    amenitiesFa: ['ریفورمر', 'تشک یوگا', 'آینه دیواری', 'مربی پیلاتس'],
    amenitiesEn: ['Reformers', 'Yoga mats', 'Wall mirrors', 'Pilates instructor'],
    rulesFa: ['ورود با جوراب ضدلغزش.', 'تلفن همراه در حالت بی‌صدا.'],
    rulesEn: ['Grip socks required.', 'Phones on silent.'],
    specialistId: 'spc-negar',
    basePrice: 280000,
    occupancy: 'low',
    accessFa: 'طبقه اول، جنب سالن بانوان',
    accessEn: 'First floor, next to the women’s hall',
    active: true,
    order: 4
  },
  {
    id: 'sp-pool',
    slug: 'pool',
    nameFa: 'استخر مجموعه',
    nameEn: 'Swimming Pool',
    category: 'pool',
    summaryFa: 'استخر ۲۵ متری با ۶ خط شنا، سانس‌بندی و مربی شنا',
    summaryEn: '25 m pool with six lanes, timed sessions and swim coaching',
    descriptionFa:
      'استخر ۲۵ متری با شش خط شنا، سیستم تصفیه شنی و ازن، کنترل دما و سانس‌های عمومی و خصوصی. برنامه آب‌درمانی برای آسیب‌های زانو، کمر و شانه با تأیید پزشک ارائه می‌شود. دمای آب و کیفیت شیمیایی به‌صورت روزانه ثبت و به‌عنوان داده نمایشی در پنل نمایش داده می‌شود.',
    descriptionEn:
      'A 25 m pool with six lanes, sand and ozone filtration, temperature control and public or private sessions. Aquatic therapy for knee, back and shoulder issues is available with medical clearance. Water temperature and chemistry are logged daily and shown as demo data in the panel.',
    images: [`${import.meta.env.BASE_URL}images/spaces/pool.png`],
    hoursFa: 'شنبه تا پنجشنبه ۷ صبح تا ۱۰ شب — سانس بانوان سه‌شنبه و پنجشنبه',
    hoursEn: 'Sat–Thu 7 AM – 10 PM — women-only sessions Tue & Thu',
    capacity: 24,
    amenitiesFa: ['۶ خط شنا', 'مربی شنا', 'آب‌درمانی', 'رختکن و سشوار', 'کنترل دما'],
    amenitiesEn: ['Six lanes', 'Swim coach', 'Aqua therapy', 'Changing room & dryers', 'Temperature control'],
    rulesFa: ['دوش قبل از ورود الزامی است.', 'کلاه شنا اجباری است.', 'برای آب‌درمانی تأیید پزشک لازم است.'],
    rulesEn: ['Shower before entry.', 'Swim cap required.', 'Medical clearance needed for aqua therapy.'],
    specialistId: 'spc-navid',
    basePrice: 250000,
    occupancy: 'high',
    accessFa: 'زیرزمین، کنار سونا و بخار',
    accessEn: 'Basement level, beside sauna and steam',
    active: true,
    order: 5
  },
  {
    id: 'sp-snow',
    slug: 'snow-room',
    nameFa: 'اتاق برف',
    nameEn: 'Snow Room',
    category: 'snow',
    summaryFa: 'کرایوتراپی موضعی با بسته‌های ۱، ۳ و ۵ دقیقه',
    summaryEn: 'Localized cryotherapy with 1, 3 and 5 minute packages',
    descriptionFa:
      'اتاق برف با دمای کنترل‌شده برای کاهش التهاب، تسریع ریکاوری و بهبود گردش خون استفاده می‌شود. هر جلسه با پرسش‌نامه سلامت و چک‌لیست منع مصرف آغاز می‌شود و حضور متخصص الزامی است. مدت جلسه بر اساس تحمل فرد و توصیه متخصص انتخاب می‌شود.',
    descriptionEn:
      'The snow room uses controlled cold exposure to reduce inflammation, support recovery and stimulate circulation. Each visit begins with a health questionnaire and contraindication checklist, supervised by a specialist.',
    images: [`${import.meta.env.BASE_URL}images/spaces/snow.png`],
    hoursFa: 'شنبه تا پنجشنبه ۹ صبح تا ۱۰ شب',
    hoursEn: 'Sat–Thu 9 AM – 10 PM',
    capacity: 4,
    amenitiesFa: ['بسته ۱ دقیقه', 'بسته ۳ دقیقه', 'بسته ۵ دقیقه', 'متخصص ریکاوری', 'چک‌لیست سلامت'],
    amenitiesEn: ['1-minute pack', '3-minute pack', '5-minute pack', 'Recovery specialist', 'Health checklist'],
    rulesFa: ['افراد دارای فشار خون بالا یا بیماری قلبی بدون تأیید پزشک وارد نشوند.', 'لباس و جوراب مخصوص الزامی است.', 'بلافاصله پس از جلسه مایعات گرم مصرف شود.'],
    rulesEn: ['Hypertension or heart conditions require medical clearance.', 'Protective clothing and socks required.', 'Warm fluids after the session.'],
    specialistId: 'spc-sahand',
    basePrice: 180000,
    occupancy: 'low',
    accessFa: 'زیرزمین، جنب استخر',
    accessEn: 'Basement, beside the pool',
    active: true,
    order: 6
  },
  {
    id: 'sp-sauna',
    slug: 'sauna-steam',
    nameFa: 'سونا و بخار',
    nameEn: 'Sauna & Steam',
    category: 'sauna',
    summaryFa: 'سونا خشک و بخار با اتاق استراحت و آبسردکن',
    summaryEn: 'Dry sauna and steam with a relaxation room',
    descriptionFa:
      'بخش سونا شامل اتاق سونای خشک چوبی، اتاق بخار و فضای استراحت با دوش آب سرد است. استفاده پس از تمرین برای شل‌شدن عضلات و بهبود حس ریکاوری توصیه می‌شود. زمان‌بندی سانس‌ها با استخر هماهنگ است.',
    descriptionEn:
      'The sauna area includes a wooden dry sauna, a steam room, cold showers and a relaxation space. Post-workout use supports muscle relaxation and perceived recovery. Sessions are coordinated with the pool.',
    images: [`${import.meta.env.BASE_URL}images/spaces/sauna.png`, `${import.meta.env.BASE_URL}images/spaces/pool.png`],
    hoursFa: 'شنبه تا پنجشنبه ۸ صبح تا ۱۰ شب',
    hoursEn: 'Sat–Thu 8 AM – 10 PM',
    capacity: 16,
    amenitiesFa: ['سونای خشک', 'اتاق بخار', 'دوش آب سرد', 'اتاق استراحت'],
    amenitiesEn: ['Dry sauna', 'Steam room', 'Cold shower', 'Relaxation room'],
    rulesFa: ['حداکثر ۱۵ دقیقه در هر نوبت.', 'مصرف آب کافی الزامی است.'],
    rulesEn: ['Maximum 15 minutes per round.', 'Stay hydrated.'],
    basePrice: 120000,
    occupancy: 'medium',
    accessFa: 'زیرزمین، بخش اسپا',
    accessEn: 'Basement, spa zone',
    active: true,
    order: 7
  },
  {
    id: 'sp-massage',
    slug: 'massage',
    nameFa: 'ماساژ تخصصی',
    nameEn: 'Massage Therapy',
    category: 'massage',
    summaryFa: 'سوئدی، ورزشی، ریکاوری و سنگ داغ در اتاق‌های خصوصی',
    summaryEn: 'Swedish, sports, recovery and hot-stone in private rooms',
    descriptionFa:
      'اتاق‌های ماساژ خصوصی با تخت حرفه‌ای، نور کم و تهویه مستقل برای جلسات ۳۰، ۶۰ و ۹۰ دقیقه آماده‌اند. ماساژ ورزشی پیش از مسابقه، ماساژ ریکاوری پس از تمرین سنگین و ماساژ سوئدی برای کاهش تنش عمومی ارائه می‌شود. فرم سلامت پیش از جلسه تکمیل می‌شود.',
    descriptionEn:
      'Private massage rooms with professional tables, low light and independent ventilation host 30, 60 and 90 minute sessions. Sports, recovery, Swedish and hot-stone therapies are available. A health form is completed before each visit.',
    images: [`${import.meta.env.BASE_URL}images/spaces/massage.png`],
    hoursFa: 'شنبه تا پنجشنبه ۱۰ صبح تا ۱۰ شب',
    hoursEn: 'Sat–Thu 10 AM – 10 PM',
    capacity: 3,
    amenitiesFa: ['اتاق خصوصی', 'ماساژور متخصص', 'روغن گیاهی', 'فرم سلامت'],
    amenitiesEn: ['Private room', 'Certified therapist', 'Botanical oils', 'Health form'],
    rulesFa: ['لغو رزرو تا ۶ ساعت قبل بدون هزینه است.', 'در صورت تب یا بیماری، جلسه جابه‌جا می‌شود.'],
    rulesEn: ['Free cancellation up to 6 hours before.', 'Sessions are rescheduled during fever or illness.'],
    specialistId: 'spc-mahsa',
    basePrice: 350000,
    occupancy: 'medium',
    accessFa: 'طبقه اول، بخش اسپا',
    accessEn: 'First floor, spa wing',
    active: true,
    order: 8
  },
  {
    id: 'sp-salon',
    slug: 'salon',
    nameFa: 'آرایشگاه',
    nameEn: 'Grooming Salon',
    category: 'salon',
    summaryFa: 'کوتاهی، اصلاح، رنگ و مراقبت مو با نوبت‌دهی آنلاین',
    summaryEn: 'Haircut, beard, color and hair care with online booking',
    descriptionFa:
      'آرایشگاه مجموعه با صندلی‌های حرفه‌ای، آینه‌های نورپردازی‌شده و تیم آرایشگر متخصص خدمات کوتاهی، اصلاح، رنگ، شینیون و مراقبت مو ارائه می‌دهد. پیش‌پرداخت نمایشی برای رزروهای طولانی ثبت می‌شود و امکان تغییر نوبت تا ۱۲ ساعت قبل وجود دارد.',
    descriptionEn:
      'The club salon offers haircuts, beard grooming, color, styling and hair care with professional chairs and lighting. A demo deposit applies to long appointments, with changes allowed up to 12 hours before.',
    images: [`${import.meta.env.BASE_URL}images/spaces/salon.png`],
    hoursFa: 'شنبه تا پنجشنبه ۹ صبح تا ۹ شب',
    hoursEn: 'Sat–Thu 9 AM – 9 PM',
    capacity: 3,
    amenitiesFa: ['آرایشگر متخصص', 'رنگ و مش', 'اصلاح', 'محصولات مراقبتی'],
    amenitiesEn: ['Expert barbers', 'Color services', 'Beard grooming', 'Care products'],
    rulesFa: ['حضور ۵ دقیقه قبل از نوبت.', 'رزروهای بالای ۶۰ دقیقه پیش‌پرداخت دارند.'],
    rulesEn: ['Arrive five minutes early.', 'Appointments over 60 minutes require a deposit.'],
    specialistId: 'spc-omid',
    basePrice: 150000,
    occupancy: 'medium',
    accessFa: 'طبقه همکف، کنار کافه',
    accessEn: 'Ground floor, beside the cafe',
    active: true,
    order: 9
  },
  {
    id: 'sp-carwash',
    slug: 'carwash',
    nameFa: 'کارواش اختصاصی',
    nameEn: 'Members’ Car Wash',
    category: 'carwash',
    summaryFa: 'شست‌وشوی خودرو با تخفیف اعضا و پیگیری مرحله‌به‌مرحله',
    summaryEn: 'Member-priced car care with stage-by-stage tracking',
    descriptionFa:
      'کارواش مجموعه در پارکینگ اختصاصی با بسته‌های شست‌وشوی سریع، کامل و دیتیلینگ خدمات می‌دهد. وضعیت خودرو از پذیرش تا تحویل در پنل قابل پیگیری است و اعضای باشگاه از تخفیف ثابت بهره‌مند می‌شوند. زمان تحویل هنگام ثبت سفارش اعلام می‌شود.',
    descriptionEn:
      'The on-site car wash offers quick, full and detailing packages in the dedicated parking area. Members can track each stage from check-in to delivery with a fixed member discount.',
    images: [`${import.meta.env.BASE_URL}images/spaces/carwash.png`],
    hoursFa: 'شنبه تا پنجشنبه ۸ صبح تا ۸ شب',
    hoursEn: 'Sat–Thu 8 AM – 8 PM',
    capacity: 2,
    amenitiesFa: ['شست‌وشوی سریع', 'شست‌وشوی کامل', 'دیتیلینگ', 'پیگیری وضعیت', 'تخفیف اعضا'],
    amenitiesEn: ['Quick wash', 'Full wash', 'Detailing', 'Status tracking', 'Member discount'],
    rulesFa: ['اقلام شخصی از خودرو خارج شود.', 'زمان تحویل تقریبی است و با پیام اطلاع داده می‌شود.'],
    rulesEn: ['Remove personal items.', 'Delivery times are estimates confirmed by notification.'],
    basePrice: 250000,
    occupancy: 'low',
    accessFa: 'پارکینگ طبقه منفی یک',
    accessEn: 'Parking level B1',
    active: true,
    order: 10
  },
  {
    id: 'sp-recovery',
    slug: 'recovery',
    nameFa: 'فضای ریکاوری',
    nameEn: 'Recovery Lounge',
    category: 'recovery',
    summaryFa: 'غلتک، کشش هدایت‌شده و ارزیابی ریکاوری',
    summaryEn: 'Rollers, guided stretching and recovery assessment',
    descriptionFa:
      'فضای ریکاوری با غلتک فومی، تجهیزات کشش، توپ ماساژ و راهنمای حرکات بازیابی طراحی شده است. متخصص ریکاوری برنامه کوتاه کشش و تحرک را بر اساس جلسه تمرین و گزارش خواب ارائه می‌دهد. این فضا جایگزین درمان پزشکی نیست.',
    descriptionEn:
      'The recovery lounge includes foam rollers, stretching equipment, massage balls and guided recovery routines. A specialist recommends short mobility work based on training and sleep reports. This space does not replace medical treatment.',
    images: [`${import.meta.env.BASE_URL}images/hero-elliptical.png`, `${import.meta.env.BASE_URL}images/functional-zone.png`],
    hoursFa: 'شنبه تا پنجشنبه ۷ صبح تا ۱۰ شب',
    hoursEn: 'Sat–Thu 7 AM – 10 PM',
    capacity: 10,
    amenitiesFa: ['غلتک فومی', 'کشش هدایت‌شده', 'توپ ماساژ', 'ارزیابی ریکاوری'],
    amenitiesEn: ['Foam rollers', 'Guided stretching', 'Massage balls', 'Recovery assessment'],
    rulesFa: ['در درد حاد با پزشک تماس بگیرید.', 'تجهیزات پس از استفاده تمیز شوند.'],
    rulesEn: ['Consult a physician for acute pain.', 'Clean equipment after use.'],
    basePrice: 100000,
    occupancy: 'low',
    accessFa: 'طبقه اول، انتهای بخش اسپا',
    accessEn: 'First floor, spa wing end',
    active: true,
    order: 11
  },
  {
    id: 'sp-cafe',
    slug: 'cafe',
    nameFa: 'کافه و رستوران',
    nameEn: 'Cafe & Kitchen',
    category: 'cafe',
    summaryFa: 'منوی ورزشی با سفارش حضوری و بیرون‌بر هماهنگ با تمرین',
    summaryEn: 'Sports menu with dine-in and takeaway timed around workouts',
    descriptionFa:
      'کافه و آشپزخانه مجموعه منوی وعده‌های پیش از تمرین، حین تمرین و پس از تمرین با اطلاعات تغذیه‌ای ثبت‌شده ارائه می‌کند. سفارش‌ها به برنامه تمرینی کاربر متصل می‌شوند تا زمان تحویل با زمان آماده‌سازی آشپزخانه هماهنگ باشد. موجودی روزانه هر آیتم در پنل مشخص است.',
    descriptionEn:
      'The cafe and kitchen serve pre-, intra- and post-workout meals with recorded nutrition data. Orders connect to the member’s workout window so delivery timing matches kitchen preparation.',
    images: [`${import.meta.env.BASE_URL}images/spaces/cafe.png`],
    hoursFa: 'شنبه تا پنجشنبه ۷ صبح تا ۱۱ شب',
    hoursEn: 'Sat–Thu 7 AM – 11 PM',
    capacity: 30,
    amenitiesFa: ['منوی ورزشی', 'سفارش حضوری', 'بیرون‌بر', 'اطلاعات تغذیه‌ای', 'زمان‌بندی تحویل'],
    amenitiesEn: ['Sports menu', 'Dine-in', 'Takeaway', 'Nutrition data', 'Timed delivery'],
    rulesFa: ['سفارش‌های زمان‌دار تا ۱۵ دقیقه قبل قابل لغو هستند.', 'موجودی روزانه محدود است.'],
    rulesEn: ['Scheduled orders can be cancelled up to 15 minutes before.', 'Daily stock is limited.'],
    basePrice: 0,
    occupancy: 'high',
    accessFa: 'طبقه همکف، ورودی اصلی',
    accessEn: 'Ground floor, main entrance',
    active: true,
    order: 12
  }
];

/* --------------------------- Specialists ---------------------------- */

export const seedSpecialists: Specialist[] = [
  {
    id: 'spc-reza',
    userId: 'u-coach-1',
    nameFa: 'رضا مرادی',
    nameEn: 'Reza Moradi',
    titleFa: 'مربی بدنسازی و عملکردی',
    titleEn: 'Strength & conditioning coach',
    spaceIds: ['sp-gym-men', 'sp-functional'],
    specialtiesFa: ['قدرت', 'هایپرتروفی', 'کراس‌فیت'],
    specialtiesEn: ['Strength', 'Hypertrophy', 'CrossFit'],
    rating: 4.9,
    bioFa: 'بیش از ۱۲ سال سابقه مربیگری قدرت و آماده‌سازی ورزشکاران.',
    bioEn: 'Over 12 years coaching strength and athlete preparation.'
  },
  {
    id: 'spc-negar',
    userId: 'u-coach-2',
    nameFa: 'نگار کریمی',
    nameEn: 'Negar Karimi',
    titleFa: 'مربی پیلاتس و فیتنس بانوان',
    titleEn: 'Pilates & women’s fitness coach',
    spaceIds: ['sp-gym-women', 'sp-pilates'],
    specialtiesFa: ['پیلاتس', 'اصلاح فرم', 'تناسب اندام'],
    specialtiesEn: ['Pilates', 'Posture', 'Fitness'],
    rating: 4.8,
    bioFa: 'مربی رسمی پیلاتس با تمرکز بر اصلاح الگوهای حرکتی.',
    bioEn: 'Certified Pilates instructor focused on movement patterns.'
  },
  {
    id: 'spc-navid',
    userId: 'u-specialist-1',
    nameFa: 'نوید سلطانی',
    nameEn: 'Navid Soltani',
    titleFa: 'مربی شنا و آب‌درمانی',
    titleEn: 'Swim & aqua therapy coach',
    spaceIds: ['sp-pool'],
    specialtiesFa: ['آموزش شنا', 'آب‌درمانی', 'استقامت'],
    specialtiesEn: ['Swimming', 'Aqua therapy', 'Endurance'],
    rating: 4.9,
    bioFa: 'مربی بین‌المللی شنا و متخصص بازتوانی آبی.',
    bioEn: 'International swim coach and aquatic rehabilitation specialist.'
  },
  {
    id: 'spc-mahsa',
    userId: 'u-specialist-2',
    nameFa: 'مهسا ابراهیمی',
    nameEn: 'Mahsa Ebrahimi',
    titleFa: 'ماساژدرمانگر ورزشی',
    titleEn: 'Sports massage therapist',
    spaceIds: ['sp-massage', 'sp-recovery'],
    specialtiesFa: ['ماساژ ورزشی', 'ریکاوری', 'سنگ داغ'],
    specialtiesEn: ['Sports massage', 'Recovery', 'Hot stone'],
    rating: 4.9,
    bioFa: 'متخصص ماساژ ورزشی تیم‌های حرفه‌ای با رویکرد ریکاوری.',
    bioEn: 'Sports massage therapist for professional teams.'
  },
  {
    id: 'spc-omid',
    userId: 'u-specialist-3',
    nameFa: 'امید رادمنش',
    nameEn: 'Omid Radmanesh',
    titleFa: 'آرایشگر و متخصص مراقبت مو',
    titleEn: 'Barber & hair care specialist',
    spaceIds: ['sp-salon'],
    specialtiesFa: ['کوتاهی', 'اصلاح', 'رنگ'],
    specialtiesEn: ['Haircut', 'Beard', 'Color'],
    rating: 4.7,
    bioFa: 'آرایشگر با تمرکز بر استایل ورزشی و مراقبت مو.',
    bioEn: 'Barber focused on athletic styling and hair care.'
  },
  {
    id: 'spc-sahand',
    userId: 'u-specialist-4',
    nameFa: 'سهند نیک‌پور',
    nameEn: 'Sahand Nikpour',
    titleFa: 'متخصص کرایوتراپی',
    titleEn: 'Cryotherapy specialist',
    spaceIds: ['sp-snow', 'sp-sauna'],
    specialtiesFa: ['کرایوتراپی', 'ریکاوری', 'سلامت ایمنی'],
    specialtiesEn: ['Cryotherapy', 'Recovery', 'Safety screening'],
    rating: 4.8,
    bioFa: 'مسئول ایمنی اتاق برف و ارزیابی منع مصرف.',
    bioEn: 'Responsible for snow-room safety and contraindication screening.'
  }
];

/* ----------------------------- Services ------------------------------ */

export const seedServices: ServiceOffering[] = [
  {
    id: 'sv-gym-session',
    slug: 'gym-session',
    nameFa: 'جلسه تمرین عمومی',
    nameEn: 'General Training Session',
    spaceId: 'sp-gym-men',
    category: 'training',
    descriptionFa: 'ورود به سالن بدنسازی آقایان با استفاده از جلسه کیف اعتبار.',
    descriptionEn: 'Access to the men’s strength hall using a session wallet credit.',
    durations: [60, 90],
    price: 180000,
    specialistIds: ['spc-reza'],
    capacity: 8,
    slotMinutes: 60,
    prepMinutes: 0,
    active: true
  },
  {
    id: 'sv-private-training',
    slug: 'private-training',
    nameFa: 'تمرین خصوصی با مربی',
    nameEn: 'Private Coaching',
    spaceId: 'sp-functional',
    category: 'training',
    descriptionFa: 'جلسه یک‌به‌یک با مربی، ارزیابی فرم و برنامه اختصاصی.',
    descriptionEn: 'One-to-one coaching with form assessment and a tailored program.',
    durations: [60],
    price: 450000,
    specialistIds: ['spc-reza', 'spc-negar'],
    capacity: 3,
    slotMinutes: 60,
    prepMinutes: 0,
    active: true
  },
  {
    id: 'sv-pool-public',
    slug: 'pool-public',
    nameFa: 'سانس شنا عمومی',
    nameEn: 'Public Swim Session',
    spaceId: 'sp-pool',
    category: 'pool',
    descriptionFa: 'سانس شنا در خطوط عمومی با کنترل ظرفیت و رختکن.',
    descriptionEn: 'Public lane swimming with capacity control and changing rooms.',
    durations: [45, 60],
    price: 250000,
    specialistIds: ['spc-navid'],
    capacity: 12,
    slotMinutes: 45,
    prepMinutes: 0,
    active: true,
    meta: { lanes: 6, waterTempC: 28.5, waterQuality: 'شاخص کلر ۰٫۸ ppm — داده نمایشی' }
  },
  {
    id: 'sv-pool-private',
    slug: 'pool-private',
    nameFa: 'سانس خصوصی استخر',
    nameEn: 'Private Pool Session',
    spaceId: 'sp-pool',
    category: 'pool',
    descriptionFa: 'یک خط اختصاصی با مربی شنا برای تمرین تکنیک.',
    descriptionEn: 'A dedicated lane with a swim coach for technique work.',
    durations: [45, 60],
    price: 480000,
    specialistIds: ['spc-navid'],
    capacity: 1,
    slotMinutes: 45,
    prepMinutes: 0,
    active: true,
    meta: { lanes: 1, waterTempC: 28.5, waterQuality: 'شاخص کلر ۰٫۸ ppm — داده نمایشی' }
  },
  {
    id: 'sv-aqua-therapy',
    slug: 'aqua-therapy',
    nameFa: 'جلسه آب‌درمانی',
    nameEn: 'Aqua Therapy',
    spaceId: 'sp-pool',
    category: 'pool',
    descriptionFa: 'تمرین ملایم در آب برای بازتوانی با تأیید پزشک.',
    descriptionEn: 'Gentle aquatic rehabilitation with medical clearance.',
    durations: [45],
    price: 320000,
    specialistIds: ['spc-navid'],
    capacity: 2,
    slotMinutes: 45,
    prepMinutes: 0,
    active: true,
    requiresConsent: true,
    contraindicationsFa: ['زخم باز', 'عفونت پوستی فعال', 'تب'],
    contraindicationsEn: ['Open wounds', 'Active skin infection', 'Fever']
  },
  {
    id: 'sv-snow-1',
    slug: 'snow-1',
    nameFa: 'اتاق برف — بسته ۱ دقیقه',
    nameEn: 'Snow Room — 1 Minute',
    spaceId: 'sp-snow',
    category: 'snow',
    descriptionFa: 'ریکاوری سریع سرمایی با پایش متخصص.',
    descriptionEn: 'Quick cold recovery under specialist supervision.',
    durations: [1],
    price: 120000,
    specialistIds: ['spc-sahand'],
    capacity: 2,
    slotMinutes: 15,
    prepMinutes: 0,
    active: true,
    requiresConsent: true,
    contraindicationsFa: ['فشار خون کنترل‌نشده', 'بیماری قلبی', 'بارداری', 'سندرم رینود'],
    contraindicationsEn: ['Uncontrolled hypertension', 'Heart disease', 'Pregnancy', 'Raynaud’s syndrome']
  },
  {
    id: 'sv-snow-3',
    slug: 'snow-3',
    nameFa: 'اتاق برف — بسته ۳ دقیقه',
    nameEn: 'Snow Room — 3 Minutes',
    spaceId: 'sp-snow',
    category: 'snow',
    descriptionFa: 'بسته استاندارد کرایوتراپی برای ریکاوری پس از تمرین.',
    descriptionEn: 'Standard cryotherapy package for post-training recovery.',
    durations: [3],
    price: 180000,
    specialistIds: ['spc-sahand'],
    capacity: 2,
    slotMinutes: 15,
    prepMinutes: 0,
    active: true,
    requiresConsent: true,
    contraindicationsFa: ['فشار خون کنترل‌نشده', 'بیماری قلبی', 'بارداری', 'سندرم رینود'],
    contraindicationsEn: ['Uncontrolled hypertension', 'Heart disease', 'Pregnancy', 'Raynaud’s syndrome']
  },
  {
    id: 'sv-snow-5',
    slug: 'snow-5',
    nameFa: 'اتاق برف — بسته ۵ دقیقه',
    nameEn: 'Snow Room — 5 Minutes',
    spaceId: 'sp-snow',
    category: 'snow',
    descriptionFa: 'بسته حرفه‌ای کرایوتراپی با ارزیابی تحمل و مراقبت بعد از جلسه.',
    descriptionEn: 'Advanced cryotherapy with tolerance assessment and aftercare.',
    durations: [5],
    price: 240000,
    specialistIds: ['spc-sahand'],
    capacity: 2,
    slotMinutes: 20,
    prepMinutes: 0,
    active: true,
    requiresConsent: true,
    contraindicationsFa: ['فشار خون کنترل‌نشده', 'بیماری قلبی', 'بارداری', 'سندرم رینود'],
    contraindicationsEn: ['Uncontrolled hypertension', 'Heart disease', 'Pregnancy', 'Raynaud’s syndrome']
  },
  {
    id: 'sv-massage-swedish',
    slug: 'massage-swedish',
    nameFa: 'ماساژ سوئدی',
    nameEn: 'Swedish Massage',
    spaceId: 'sp-massage',
    category: 'massage',
    descriptionFa: 'ماساژ آرام‌بخش برای کاهش تنش و بهبود گردش خون.',
    descriptionEn: 'Relaxing massage to reduce tension and improve circulation.',
    durations: [30, 60, 90],
    price: 350000,
    specialistIds: ['spc-mahsa'],
    capacity: 3,
    slotMinutes: 30,
    prepMinutes: 0,
    active: true
  },
  {
    id: 'sv-massage-sports',
    slug: 'massage-sports',
    nameFa: 'ماساژ ورزشی',
    nameEn: 'Sports Massage',
    spaceId: 'sp-massage',
    category: 'massage',
    descriptionFa: 'ماساژ عمیق عضلات پیش یا پس از تمرین سنگین.',
    descriptionEn: 'Deep tissue work before or after heavy training.',
    durations: [30, 60, 90],
    price: 420000,
    specialistIds: ['spc-mahsa'],
    capacity: 3,
    slotMinutes: 30,
    prepMinutes: 0,
    active: true
  },
  {
    id: 'sv-massage-recovery',
    slug: 'massage-recovery',
    nameFa: 'ماساژ ریکاوری',
    nameEn: 'Recovery Massage',
    spaceId: 'sp-massage',
    category: 'massage',
    descriptionFa: 'ترکیب کشش و ماساژ برای بازگشت سریع‌تر به تمرین.',
    descriptionEn: 'Stretch and massage blend for faster return to training.',
    durations: [60, 90],
    price: 480000,
    specialistIds: ['spc-mahsa'],
    capacity: 3,
    slotMinutes: 30,
    prepMinutes: 0,
    active: true
  },
  {
    id: 'sv-massage-hotstone',
    slug: 'massage-hot-stone',
    nameFa: 'ماساژ سنگ داغ',
    nameEn: 'Hot Stone Massage',
    spaceId: 'sp-massage',
    category: 'massage',
    descriptionFa: 'ماساژ با سنگ گرم برای شل‌شدن عمیق عضلات.',
    descriptionEn: 'Warm stone massage for deep muscle release.',
    durations: [60, 90],
    price: 520000,
    specialistIds: ['spc-mahsa'],
    capacity: 2,
    slotMinutes: 30,
    prepMinutes: 0,
    active: true
  },
  {
    id: 'sv-salon-haircut',
    slug: 'salon-haircut',
    nameFa: 'کوتاهی مو',
    nameEn: 'Haircut',
    spaceId: 'sp-salon',
    category: 'salon',
    descriptionFa: 'کوتاهی و استایل با مشاوره چهره.',
    descriptionEn: 'Cut and styling with face-shape consultation.',
    durations: [30, 45],
    price: 150000,
    specialistIds: ['spc-omid'],
    capacity: 3,
    slotMinutes: 30,
    prepMinutes: 0,
    active: true
  },
  {
    id: 'sv-salon-color',
    slug: 'salon-color',
    nameFa: 'رنگ مو',
    nameEn: 'Hair Color',
    spaceId: 'sp-salon',
    category: 'salon',
    descriptionFa: 'رنگ، مش و اصلاح رنگ با محصولات مراقبتی.',
    descriptionEn: 'Color, highlights and correction with care products.',
    durations: [90, 120],
    price: 600000,
    specialistIds: ['spc-omid'],
    capacity: 2,
    slotMinutes: 60,
    prepMinutes: 0,
    active: true
  },
  {
    id: 'sv-salon-beard',
    slug: 'salon-beard',
    nameFa: 'اصلاح و پیرایش',
    nameEn: 'Beard Grooming',
    spaceId: 'sp-salon',
    category: 'salon',
    descriptionFa: 'اصلاح، خط‌اندازی و مراقبت پوست پس از اصلاح.',
    descriptionEn: 'Beard trim, line-up and post-shave skin care.',
    durations: [20, 30],
    price: 100000,
    specialistIds: ['spc-omid'],
    capacity: 3,
    slotMinutes: 30,
    prepMinutes: 0,
    active: true
  },
  {
    id: 'sv-carwash-quick',
    slug: 'carwash-quick',
    nameFa: 'کارواش سریع',
    nameEn: 'Quick Wash',
    spaceId: 'sp-carwash',
    category: 'carwash',
    descriptionFa: 'شست‌وشوی بیرونی و خشک‌کردن در ۲۰ دقیقه.',
    descriptionEn: 'Exterior wash and dry in 20 minutes.',
    durations: [20],
    price: 250000,
    specialistIds: [],
    capacity: 2,
    slotMinutes: 30,
    prepMinutes: 20,
    active: true
  },
  {
    id: 'sv-carwash-full',
    slug: 'carwash-full',
    nameFa: 'کارواش کامل',
    nameEn: 'Full Wash',
    spaceId: 'sp-carwash',
    category: 'carwash',
    descriptionFa: 'شست‌وشوی داخل و بیرون، جرم‌گیری و براق‌کننده.',
    descriptionEn: 'Interior and exterior wash with tar removal and polish.',
    durations: [45],
    price: 450000,
    specialistIds: [],
    capacity: 2,
    slotMinutes: 30,
    prepMinutes: 45,
    active: true
  },
  {
    id: 'sv-carwash-detailing',
    slug: 'carwash-detailing',
    nameFa: 'دیتیلینگ',
    nameEn: 'Detailing',
    spaceId: 'sp-carwash',
    category: 'carwash',
    descriptionFa: 'پولیش، سرامیک و نظافت عمیق کابین.',
    descriptionEn: 'Polish, ceramic coat and deep cabin cleaning.',
    durations: [120],
    price: 1200000,
    specialistIds: [],
    capacity: 1,
    slotMinutes: 60,
    prepMinutes: 120,
    active: true
  },
  {
    id: 'sv-recovery',
    slug: 'recovery-session',
    nameFa: 'جلسه ریکاوری',
    nameEn: 'Recovery Session',
    spaceId: 'sp-recovery',
    category: 'recovery',
    descriptionFa: 'کشش هدایت‌شده و کار با غلتک زیر نظر متخصص.',
    descriptionEn: 'Guided stretching and roller work with a specialist.',
    durations: [30, 45],
    price: 120000,
    specialistIds: ['spc-mahsa'],
    capacity: 4,
    slotMinutes: 30,
    prepMinutes: 0,
    active: true
  }
];

/* --------------------------- Reservations --------------------------- */

export const seedReservations: Reservation[] = [
  {
    id: 'res-seed-1',
    code: 'KV-104201-52',
    userId: 'u-member-1',
    serviceId: 'sv-gym-session',
    spaceId: 'sp-gym-men',
    specialistId: 'spc-reza',
    date: onDay(-4),
    startTime: '18:00',
    durationMin: 90,
    status: 'completed',
    createdAt: at(-5, 12),
    updatedAt: at(-4, 19, 30),
    history: [
      { at: at(-5, 12), status: 'confirmed', actorId: 'u-member-1' },
      { at: at(-4, 19, 30), status: 'completed', actorId: 'u-reception' }
    ]
  },
  {
    id: 'res-seed-2',
    code: 'KV-104388-31',
    userId: 'u-member-1',
    serviceId: 'sv-massage-sports',
    spaceId: 'sp-massage',
    specialistId: 'spc-mahsa',
    date: onDay(-3),
    startTime: '19:00',
    durationMin: 60,
    status: 'completed',
    createdAt: at(-6, 10),
    updatedAt: at(-3, 20),
    history: [
      { at: at(-6, 10), status: 'confirmed', actorId: 'u-member-1' },
      { at: at(-3, 20), status: 'completed', actorId: 'u-reception' }
    ]
  },
  {
    id: 'res-seed-3',
    code: 'KV-105042-77',
    userId: 'u-member-1',
    serviceId: 'sv-snow-3',
    spaceId: 'sp-snow',
    specialistId: 'spc-sahand',
    date: onDay(2),
    startTime: '17:00',
    durationMin: 15,
    status: 'confirmed',
    consent: true,
    createdAt: at(-1, 9),
    updatedAt: at(-1, 9),
    history: [{ at: at(-1, 9), status: 'confirmed', actorId: 'u-member-1' }]
  },
  {
    id: 'res-seed-4',
    code: 'KV-105108-44',
    userId: 'u-member-1',
    serviceId: 'sv-pool-public',
    spaceId: 'sp-pool',
    specialistId: 'spc-navid',
    date: onDay(1),
    startTime: '19:00',
    durationMin: 60,
    status: 'confirmed',
    createdAt: at(0, 8),
    updatedAt: at(0, 8),
    history: [{ at: at(0, 8), status: 'confirmed', actorId: 'u-member-1' }]
  },
  {
    id: 'res-seed-5',
    code: 'KV-105201-90',
    userId: 'u-member-2',
    serviceId: 'sv-salon-haircut',
    spaceId: 'sp-salon',
    specialistId: 'spc-omid',
    date: onDay(0),
    startTime: '18:30',
    durationMin: 45,
    status: 'accepted',
    createdAt: at(-1, 16),
    updatedAt: at(0, 9),
    history: [
      { at: at(-1, 16), status: 'confirmed', actorId: 'u-member-2' },
      { at: at(0, 9), status: 'accepted', actorId: 'u-specialist-3' }
    ]
  },
  {
    id: 'res-seed-6',
    code: 'KV-105233-18',
    userId: 'u-member-3',
    serviceId: 'sv-carwash-full',
    spaceId: 'sp-carwash',
    date: onDay(0),
    startTime: '16:00',
    durationMin: 45,
    status: 'in_progress',
    vehicleType: 'SUV',
    createdAt: at(0, 10),
    updatedAt: at(0, 16, 10),
    history: [
      { at: at(0, 10), status: 'confirmed', actorId: 'u-member-3' },
      { at: at(0, 16, 10), status: 'in_progress', actorId: 'u-reception' }
    ]
  }
];

/* ------------------------------ Menu -------------------------------- */

export const seedMenuItems: MenuItem[] = [
  {
    id: 'menu-chicken-rice',
    nameFa: 'بشقاب مرغ و برنج',
    nameEn: 'Chicken & Rice Plate',
    descFa: 'سینه مرغ گریل، برنج باسماتی، سالاد و ماست',
    descEn: 'Grilled chicken breast, basmati rice, salad and yogurt',
    price: 320000,
    kcal: 620,
    protein: 48,
    carbs: 72,
    fat: 14,
    servingFa: '۴۵۰ گرم',
    servingEn: '450 g',
    prepMinutes: 20,
    stockDaily: 18,
    category: 'main',
    tags: ['high-protein', 'post-workout'],
    image: `${import.meta.env.BASE_URL}images/spaces/cafe.png`,
    active: true
  },
  {
    id: 'menu-koobideh',
    nameFa: 'چلو کباب کوبیده',
    nameEn: 'Koobideh Kebab with Rice',
    descFa: 'دو سیخ کوبیده، برنج ایرانی و گوجه کبابی',
    descEn: 'Two koobideh skewers, Persian rice and grilled tomato',
    price: 380000,
    kcal: 780,
    protein: 44,
    carbs: 86,
    fat: 28,
    servingFa: '۵۲۰ گرم',
    servingEn: '520 g',
    prepMinutes: 25,
    stockDaily: 14,
    category: 'main',
    tags: ['traditional'],
    image: `${import.meta.env.BASE_URL}images/spaces/cafe.png`,
    active: true
  },
  {
    id: 'menu-salmon',
    nameFa: 'سالمون گریل با کینوا',
    nameEn: 'Grilled Salmon & Quinoa',
    descFa: 'فیله سالمون، کینوا، بروکلی و سس لیمو',
    descEn: 'Salmon fillet, quinoa, broccoli and lemon dressing',
    price: 480000,
    kcal: 540,
    protein: 42,
    carbs: 36,
    fat: 24,
    servingFa: '۳۸۰ گرم',
    servingEn: '380 g',
    prepMinutes: 25,
    stockDaily: 10,
    category: 'protein',
    tags: ['omega-3', 'post-workout'],
    image: `${import.meta.env.BASE_URL}images/spaces/cafe.png`,
    active: true
  },
  {
    id: 'menu-salad-protein',
    nameFa: 'سالاد پروتئینی',
    nameEn: 'Protein Salad',
    descFa: 'کاهو، نخود، تخم‌مرغ آب‌پز، مرغ و سس ماست',
    descEn: 'Lettuce, chickpeas, boiled egg, chicken and yogurt dressing',
    price: 240000,
    kcal: 380,
    protein: 32,
    carbs: 24,
    fat: 16,
    servingFa: '۳۳۰ گرم',
    servingEn: '330 g',
    prepMinutes: 12,
    stockDaily: 20,
    category: 'diet',
    tags: ['low-calorie', 'high-protein'],
    image: `${import.meta.env.BASE_URL}images/spaces/cafe.png`,
    active: true
  },
  {
    id: 'menu-oats',
    nameFa: 'فرنی جو دوسر و موز',
    nameEn: 'Oat & Banana Bowl',
    descFa: 'جو دوسر، شیر، موز، دارچین و کره بادام‌زمینی',
    descEn: 'Oats, milk, banana, cinnamon and peanut butter',
    price: 180000,
    kcal: 420,
    protein: 16,
    carbs: 58,
    fat: 12,
    servingFa: '۳۰۰ گرم',
    servingEn: '300 g',
    prepMinutes: 10,
    stockDaily: 16,
    category: 'pre_workout',
    tags: ['energy', 'fiber'],
    image: `${import.meta.env.BASE_URL}images/spaces/cafe.png`,
    active: true
  },
  {
    id: 'menu-toast-egg',
    nameFa: 'نان تست و تخم‌مرغ',
    nameEn: 'Egg Toast',
    descFa: 'نان سبوس‌دار، دو تخم‌مرغ، گوجه و فلفل',
    descEn: 'Whole-grain toast, two eggs, tomato and pepper',
    price: 160000,
    kcal: 340,
    protein: 20,
    carbs: 28,
    fat: 16,
    servingFa: '۲۵۰ گرم',
    servingEn: '250 g',
    prepMinutes: 10,
    stockDaily: 14,
    category: 'pre_workout',
    tags: ['breakfast'],
    image: `${import.meta.env.BASE_URL}images/spaces/cafe.png`,
    active: true
  },
  {
    id: 'menu-whey',
    nameFa: 'شیک پروتئین وی',
    nameEn: 'Whey Protein Shake',
    descFa: 'وی پروتئین، شیر کم‌چرب و موز',
    descEn: 'Whey isolate, low-fat milk and banana',
    price: 150000,
    kcal: 290,
    protein: 32,
    carbs: 22,
    fat: 8,
    servingFa: '۴۰۰ میلی‌لیتر',
    servingEn: '400 ml',
    prepMinutes: 5,
    stockDaily: 30,
    category: 'post_workout',
    tags: ['fast', 'high-protein'],
    image: `${import.meta.env.BASE_URL}images/spaces/cafe.png`,
    active: true
  },
  {
    id: 'menu-banana-date',
    nameFa: 'موز و خرما',
    nameEn: 'Banana & Dates',
    descFa: 'میان‌وعده سریع انرژی برای حین تمرین',
    descEn: 'Quick energy snack for intra-workout fuel',
    price: 70000,
    kcal: 210,
    protein: 3,
    carbs: 48,
    fat: 1,
    servingFa: '۲ عدد',
    servingEn: '2 pieces',
    prepMinutes: 2,
    stockDaily: 40,
    category: 'intra_workout',
    tags: ['quick-energy'],
    active: true
  },
  {
    id: 'menu-isotonic',
    nameFa: 'نوشیدنی ایزوتونیک',
    nameEn: 'Isotonic Drink',
    descFa: 'تعادل الکترولیت برای تمرین‌های طولانی',
    descEn: 'Electrolyte balance for longer sessions',
    price: 80000,
    kcal: 90,
    protein: 0,
    carbs: 22,
    fat: 0,
    servingFa: '۵۰۰ میلی‌لیتر',
    servingEn: '500 ml',
    prepMinutes: 2,
    stockDaily: 36,
    category: 'drink',
    tags: ['hydration'],
    active: true
  },
  {
    id: 'menu-green-juice',
    nameFa: 'آب سبز',
    nameEn: 'Green Juice',
    descFa: 'کرفس، سیب سبز، خیار و لیمو',
    descEn: 'Celery, green apple, cucumber and lemon',
    price: 120000,
    kcal: 120,
    protein: 3,
    carbs: 26,
    fat: 1,
    servingFa: '۴۰۰ میلی‌لیتر',
    servingEn: '400 ml',
    prepMinutes: 6,
    stockDaily: 18,
    category: 'drink',
    tags: ['detox'],
    active: true
  },
  {
    id: 'menu-coffee',
    nameFa: 'قهوه',
    nameEn: 'Coffee',
    descFa: 'اسپرسو یا قهوه ترک',
    descEn: 'Espresso or Turkish coffee',
    price: 80000,
    kcal: 10,
    protein: 1,
    carbs: 2,
    fat: 0,
    servingFa: '۱ فنجان',
    servingEn: '1 cup',
    prepMinutes: 5,
    stockDaily: 50,
    category: 'drink',
    tags: ['pre-workout'],
    active: true
  },
  {
    id: 'menu-yogurt',
    nameFa: 'ماست و میوه',
    nameEn: 'Yogurt & Fruit',
    descFa: 'ماست یونانی، توت‌فرنگی و جو دوسر',
    descEn: 'Greek yogurt, strawberries and oats',
    price: 140000,
    kcal: 260,
    protein: 18,
    carbs: 26,
    fat: 8,
    servingFa: '۲۵۰ گرم',
    servingEn: '250 g',
    prepMinutes: 6,
    stockDaily: 15,
    category: 'snack',
    tags: ['light'],
    active: true
  },
  {
    id: 'menu-omelet',
    nameFa: 'املت اسپانیایی',
    nameEn: 'Spanish Omelet',
    descFa: 'تخم‌مرغ، سیب‌زمینی، پیاز و سبزیجات',
    descEn: 'Eggs, potato, onion and vegetables',
    price: 190000,
    kcal: 390,
    protein: 22,
    carbs: 26,
    fat: 22,
    servingFa: '۳۰۰ گرم',
    servingEn: '300 g',
    prepMinutes: 15,
    stockDaily: 12,
    category: 'main',
    tags: ['breakfast'],
    active: true
  },
  {
    id: 'menu-protein-brownie',
    nameFa: 'براونی پروتئینی',
    nameEn: 'Protein Brownie',
    descFa: 'براونی کم‌شکر با پروتئین وی',
    descEn: 'Low-sugar brownie with whey protein',
    price: 110000,
    kcal: 190,
    protein: 14,
    carbs: 18,
    fat: 7,
    servingFa: '۱ برش',
    servingEn: '1 slice',
    prepMinutes: 3,
    stockDaily: 24,
    category: 'snack',
    tags: ['dessert', 'high-protein'],
    active: true
  },
  {
    id: 'menu-supplement-vitd',
    nameFa: 'مکمل ویتامین D',
    nameEn: 'Vitamin D Supplement',
    descFa: 'مکمل مجاز با تأیید کارشناس تغذیه',
    descEn: 'Permitted supplement with dietitian approval',
    price: 160000,
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    servingFa: '۳۰ عدد',
    servingEn: '30 capsules',
    prepMinutes: 1,
    stockDaily: 10,
    category: 'supplement',
    tags: ['supplement'],
    active: true
  }
];

/* ----------------------------- Orders ------------------------------- */

export const seedFoodOrders: FoodOrder[] = [
  {
    id: 'ord-1',
    code: 'FD-81204-33',
    userId: 'u-member-2',
    items: [
      { itemId: 'menu-chicken-rice', qty: 1, nameFa: 'بشقاب مرغ و برنج', nameEn: 'Chicken & Rice Plate', unitPrice: 320000, kcal: 620, protein: 48, carbs: 72, fat: 14 },
      { itemId: 'menu-green-juice', qty: 1, nameFa: 'آب سبز', nameEn: 'Green Juice', unitPrice: 120000, kcal: 120, protein: 3, carbs: 26, fat: 1 }
    ],
    fulfillment: 'dine_in',
    timing: 'end',
    scheduledAt: at(0, 19, 30),
    status: 'new',
    subtotal: 440000,
    discountAmount: 0,
    total: 440000,
    note: 'بدون سس اضافه',
    createdAt: at(0, 17, 5),
    updatedAt: at(0, 17, 5)
  },
  {
    id: 'ord-2',
    code: 'FD-81188-17',
    userId: 'u-member-3',
    items: [
      { itemId: 'menu-salmon', qty: 1, nameFa: 'سالمون گریل با کینوا', nameEn: 'Grilled Salmon & Quinoa', unitPrice: 480000, kcal: 540, protein: 42, carbs: 36, fat: 24 },
      { itemId: 'menu-whey', qty: 1, nameFa: 'شیک پروتئین وی', nameEn: 'Whey Protein Shake', unitPrice: 150000, kcal: 290, protein: 32, carbs: 22, fat: 8 }
    ],
    fulfillment: 'takeaway',
    timing: 'after',
    scheduledAt: at(0, 18, 40),
    status: 'preparing',
    subtotal: 630000,
    discountCode: 'KEIVAN10',
    discountAmount: 63000,
    total: 567000,
    createdAt: at(0, 15, 20),
    updatedAt: at(0, 16, 40),
    acceptedAt: at(0, 15, 28)
  },
  {
    id: 'ord-3',
    code: 'FD-80976-58',
    userId: 'u-member-1',
    items: [
      { itemId: 'menu-koobideh', qty: 1, nameFa: 'چلو کباب کوبیده', nameEn: 'Koobideh Kebab with Rice', unitPrice: 380000, kcal: 780, protein: 44, carbs: 86, fat: 28 }
    ],
    fulfillment: 'dine_in',
    timing: 'after',
    scheduledAt: at(-1, 21),
    status: 'completed',
    subtotal: 380000,
    discountAmount: 0,
    total: 380000,
    createdAt: at(-1, 19, 30),
    updatedAt: at(-1, 21, 10),
    acceptedAt: at(-1, 19, 33),
    readyAt: at(-1, 20, 50)
  },
  {
    id: 'ord-4',
    code: 'FD-81212-71',
    userId: 'u-member-4',
    items: [
      { itemId: 'menu-salad-protein', qty: 2, nameFa: 'سالاد پروتئینی', nameEn: 'Protein Salad', unitPrice: 240000, kcal: 380, protein: 32, carbs: 24, fat: 16 }
    ],
    fulfillment: 'takeaway',
    timing: 'custom',
    requestedTime: '18:15',
    scheduledAt: at(0, 18, 15),
    status: 'ready',
    subtotal: 480000,
    discountAmount: 0,
    total: 480000,
    createdAt: at(0, 16, 10),
    updatedAt: at(0, 17, 50),
    acceptedAt: at(0, 16, 12),
    readyAt: at(0, 17, 50)
  }
];

/* ----------------------------- Wallet ------------------------------- */

const creditDefs: {
  id: string;
  userId: string;
  serviceType: WalletCredit['serviceType'];
  titleFa: string;
  titleEn: string;
  total: number;
  used: number;
  daysAgo: number;
  expiresDays: number;
  source: string;
}[] = [
  { id: 'wc-public-arash', userId: 'u-member-1', serviceType: 'public_training', titleFa: 'جلسات تمرین عمومی', titleEn: 'Public training sessions', total: 20, used: 6, daysAgo: 40, expiresDays: 120, source: 'خرید پکیج ۲۰ جلسه‌ای' },
  { id: 'wc-private-arash', userId: 'u-member-1', serviceType: 'private_training', titleFa: 'جلسات مربی خصوصی', titleEn: 'Private coaching sessions', total: 12, used: 4, daysAgo: 32, expiresDays: 90, source: 'پکیج مربی خصوصی' },
  { id: 'wc-swim-arash', userId: 'u-member-1', serviceType: 'swimming', titleFa: 'جلسات شنا', titleEn: 'Swimming sessions', total: 10, used: 4, daysAgo: 25, expiresDays: 100, source: 'پکیج شنا' },
  { id: 'wc-snow-arash', userId: 'u-member-1', serviceType: 'snow', titleFa: 'جلسات اتاق برف', titleEn: 'Snow room sessions', total: 5, used: 2, daysAgo: 20, expiresDays: 80, source: 'پکیج کرایوتراپی' },
  { id: 'wc-massage-arash', userId: 'u-member-1', serviceType: 'massage', titleFa: 'جلسات ماساژ', titleEn: 'Massage sessions', total: 4, used: 2, daysAgo: 18, expiresDays: 75, source: 'پکیج ماساژ ورزشی' },
  { id: 'wc-public-sahar', userId: 'u-member-2', serviceType: 'public_training', titleFa: 'جلسات تمرین عمومی', titleEn: 'Public training sessions', total: 8, used: 0, daysAgo: 5, expiresDays: 10, source: 'پکیج آزمایشی' },
  { id: 'wc-massage-sahar', userId: 'u-member-2', serviceType: 'massage', titleFa: 'جلسات ماساژ', titleEn: 'Massage sessions', total: 4, used: 1, daysAgo: 10, expiresDays: 120, source: 'هدیه افتتاحیه' }
];

export const seedWalletCredits: WalletCredit[] = creditDefs.map((def) => {
  const start = new Date();
  start.setDate(start.getDate() - def.daysAgo);
  const expires = new Date();
  expires.setDate(expires.getDate() + def.expiresDays);
  return {
    id: def.id,
    userId: def.userId,
    serviceType: def.serviceType,
    titleFa: def.titleFa,
    titleEn: def.titleEn,
    totalSessions: def.total,
    startAt: start.toISOString(),
    expiresAt: expires.toISOString(),
    status: 'active',
    source: def.source,
    rulesFa: 'هر حضور تأییدشده یک جلسه مصرف می‌کند. جلسه مصرف‌نشده تا تاریخ انقضا معتبر است.',
    rulesEn: 'Each verified visit consumes one session. Unused sessions remain valid until expiry.'
  };
});

export const seedWalletTransactions: WalletTransaction[] = creditDefs.flatMap((def) => {
  const grantAt = new Date();
  grantAt.setDate(grantAt.getDate() - def.daysAgo);
  const rows: WalletTransaction[] = [
    {
      id: `wtx-${def.id}-grant`,
      creditId: def.id,
      userId: def.userId,
      delta: def.total,
      kind: 'grant',
      noteFa: `افزایش ${def.total} جلسه`,
      noteEn: `${def.total} sessions granted`,
      actorId: 'u-reception',
      at: grantAt.toISOString()
    }
  ];
  for (let i = 0; i < def.used; i += 1) {
    const consumedAt = new Date(grantAt);
    consumedAt.setDate(grantAt.getDate() + (i + 1) * 3);
    rows.push({
      id: `wtx-${def.id}-use-${i}`,
      creditId: def.id,
      userId: def.userId,
      delta: -1,
      kind: 'consume',
      noteFa: 'کسر جلسه با حضور تأییدشده',
      noteEn: 'Session consumed after verified attendance',
      actorId: 'u-reception',
      at: consumedAt.toISOString()
    });
  }
  return rows;
});

/* --------------------------- Attendance ----------------------------- */

export const seedAttendanceEvents: AttendanceEvent[] = [
  {
    id: 'ae-1',
    userId: 'u-member-1',
    method: 'qr',
    at: at(-4, 18, 2),
    verified: true,
    reservationId: 'res-seed-1',
    serviceId: 'sv-gym-session',
    creditId: 'wc-public-arash',
    noteFa: 'ورود با QR پذیرش',
    noteEn: 'Entry via reception QR'
  },
  {
    id: 'ae-2',
    userId: 'u-member-1',
    method: 'gps',
    at: at(-3, 18, 40),
    verified: false,
    distanceM: 42,
    noteFa: 'سیگنال موقعیت، بدون تأیید',
    noteEn: 'Location signal without verification'
  },
  {
    id: 'ae-3',
    userId: 'u-member-1',
    method: 'manual',
    at: at(-3, 19, 0),
    verified: true,
    reservationId: 'res-seed-2',
    serviceId: 'sv-massage-sports',
    creditId: 'wc-massage-arash',
    noteFa: 'تأیید پذیرش',
    noteEn: 'Reception confirmation'
  }
];

export const seedGymLocation: GymLocation = {
  lat: 29.7938922,
  lng: 52.4895909,
  radiusM: 250,
  minAccuracyM: 80,
  validMinutes: 10,
  cooldownMinutes: 30
};

/* ---------------------------- Coupons ------------------------------- */

export const seedCoupons: Coupon[] = [
  {
    id: 'cp-welcome',
    code: 'WELCOME20',
    kind: 'percentage',
    value: 20,
    minAmount: 300000,
    maxDiscount: 150000,
    startsAt: at(-30, 0),
    endsAt: future(120),
    totalLimit: 500,
    perUserLimit: 2,
    scopes: ['pool', 'snow', 'massage', 'salon', 'carwash', 'recovery', 'food'],
    active: true,
    descriptionFa: '۲۰٪ تخفیف خوش‌آمدگویی برای خدمات باشگاه',
    descriptionEn: '20% welcome discount on club services',
    usages: []
  },
  {
    id: 'cp-keivan10',
    code: 'KEIVAN10',
    kind: 'percentage',
    value: 10,
    minAmount: 200000,
    maxDiscount: 100000,
    startsAt: at(-60, 0),
    endsAt: future(180),
    totalLimit: 1000,
    perUserLimit: 5,
    scopes: ['pool', 'snow', 'massage', 'salon', 'carwash', 'recovery', 'food'],
    active: true,
    descriptionFa: 'تخفیف دائمی اعضای کیوان',
    descriptionEn: 'Permanent K1 GYM SPORT member discount',
    usages: [{ userId: 'u-member-3', refId: 'ord-2', amount: 63000, at: at(0, 15, 20) }]
  },
  {
    id: 'cp-member15',
    code: 'MEMBER15',
    kind: 'percentage',
    value: 15,
    minAmount: 1000000,
    maxDiscount: 300000,
    startsAt: at(-20, 0),
    endsAt: future(90),
    totalLimit: 300,
    perUserLimit: 1,
    scopes: ['membership'],
    active: true,
    descriptionFa: '۱۵٪ تخفیف تمدید اشتراک سه‌ماهه و بالاتر',
    descriptionEn: '15% off quarterly membership renewal and above',
    usages: []
  },
  {
    id: 'cp-noruz',
    code: 'NORUZ1405',
    kind: 'fixed',
    value: 100000,
    minAmount: 450000,
    startsAt: at(-10, 0),
    endsAt: future(45),
    totalLimit: 200,
    perUserLimit: 1,
    scopes: ['massage', 'salon', 'carwash'],
    active: true,
    descriptionFa: 'تخفیف نوروزی ۱۰۰ هزار تومانی',
    descriptionEn: 'Nowruz 100,000 Toman discount',
    usages: []
  },
  {
    id: 'cp-snow15',
    code: 'SNOW15',
    kind: 'percentage',
    value: 15,
    minAmount: 150000,
    maxDiscount: 80000,
    startsAt: at(-5, 0),
    endsAt: future(60),
    perUserLimit: 3,
    scopes: ['snow'],
    active: true,
    descriptionFa: '۱۵٪ تخفیف ریکاوری سرمایی',
    descriptionEn: '15% off cold recovery',
    usages: []
  },
  {
    id: 'cp-expired',
    code: 'OLDCODE',
    kind: 'fixed',
    value: 50000,
    minAmount: 0,
    startsAt: at(-200, 0),
    endsAt: at(-10, 0),
    perUserLimit: 1,
    scopes: ['food'],
    active: true,
    descriptionFa: 'کد منقضی‌شده برای آزمون',
    descriptionEn: 'Expired test code',
    usages: []
  }
];

/* ------------------------------ Blog -------------------------------- */

export const seedBlogPosts: BlogPost[] = [
  {
    id: 'post-1',
    slug: 'recovery-after-heavy-leg-day',
    titleFa: 'چگونه بعد از روز سنگین پا سریع‌تر ریکاوری کنیم؟',
    titleEn: 'How to recover faster after a heavy leg day',
    excerptFa: 'سه روز اول پس از تمرین سنگین پا، مهم‌ترین پنجره ریکاوری است. این راهنما بدون توصیه دارویی، برنامه عملی خواب، تغذیه و حرکت سبک ارائه می‌دهد.',
    excerptEn: 'The first three days after a heavy leg session are the key recovery window. A practical plan for sleep, nutrition and light movement.',
    contentFa: [
      'درد عضلانی تأخیری یا DOMS معمولاً ۲۴ تا ۷۲ ساعت پس از تمرین سنگین به اوج می‌رسد. این حالت طبیعی است و به معنی آسیب دائمی نیست، اما شدت آن با خواب کافی، دریافت پروتئین و حرکت سبک کاهش می‌یابد.',
      'در ۴۸ ساعت اول، تمرین شدید روی همان عضلات را تکرار نکنید. پیاده‌روی ۱۵ تا ۲۰ دقیقه‌ای، دوچرخه ثابت با مقاومت کم یا شنا آرام جریان خون را افزایش می‌دهد و حس گرفتگی را کم می‌کند. کشش شدید و ماساژ عمیق در روز اول توصیه نمی‌شود.',
      'هر وعده اصلی را با ۲۵ تا ۴۰ گرم پروتئین کامل همراه کنید و کربوهیدرات را حذف نکنید؛ گلیکوژن عضله باید بازسازی شود. آب و الکترولیت را جدی بگیرید، به‌ویژه اگر تعریق زیاد داشته‌اید.',
      'خواب ۷ تا ۹ ساعت، بهترین مکمل ریکاوری است. اگر درد با تورم، قرمزی، تب یا ناتوانی در تحمل وزن همراه شد، این حالت دیگر DOMS ساده نیست و باید توسط پزشک بررسی شود. مربی می‌تواند شدت جلسه بعد را بر اساس گزارش ریکاوری شما تنظیم کند.'
    ],
    contentEn: [
      'Delayed onset muscle soreness (DOMS) peaks 24 to 72 hours after a heavy session. It is normal and not permanent damage, but sleep, protein intake and light movement reduce its severity.',
      'Avoid repeating intense work on the same muscles for the first 48 hours. A 15–20 minute walk, easy cycling or gentle swimming increases blood flow and reduces stiffness. Aggressive stretching and deep massage are not recommended on day one.',
      'Include 25–40 g of complete protein in each main meal and keep carbohydrates in the plan so muscle glycogen can recover. Pay attention to fluids and electrolytes, especially after heavy sweating.',
      'Seven to nine hours of sleep is the best recovery supplement. If soreness comes with swelling, redness, fever or inability to bear weight, it is no longer simple DOMS and needs medical review. Your coach can adjust the next session using your recovery report.'
    ],
    category: 'recovery',
    tagsFa: ['ریکاوری', 'پا', 'خواب'],
    tagsEn: ['Recovery', 'Legs', 'Sleep'],
    cover: `${import.meta.env.BASE_URL}images/hero-elliptical.png`,
    authorId: 'u-coach-1',
    readingMin: 4,
    status: 'published',
    publishedAt: at(-6, 9),
    updatedAt: at(-6, 9),
    views: 248
  },
  {
    id: 'post-2',
    slug: 'protein-without-supplements',
    titleFa: 'پروتئین کافی بدون مکمل: راهنمای وعده‌های ایرانی',
    titleEn: 'Enough protein without supplements: an Iranian meal guide',
    excerptFa: 'نیازی نیست همه پروتئین روزانه از پودر باشد. با ترکیب لبنیات، حبوبات، تخم‌مرغ و گوشت می‌توان هدف روزانه را کامل کرد.',
    excerptEn: 'You do not need powder for every gram. Dairy, legumes, eggs and meat can cover your daily target.',
    contentFa: [
      'برای بیشتر ورزشکاران تمرینی، دریافت ۱٫۶ تا ۲ گرم پروتئین به ازای هر کیلوگرم وزن بدن کافی است. این عدد باید در چهار وعده توزیع شود تا هر وعده بین ۲۵ تا ۴۰ گرم پروتئین داشته باشد.',
      'صبحانه ایرانی می‌تواند پروتئین بالایی داشته باشد: دو تخم‌مرغ، پنیر کم‌نمک، ماست و نان سبوس‌دار. ناهار با مرغ، ماهی یا گوشت کم‌چرب و شام با عدسی، لوبیا یا ماست یونانی هدف را تکمیل می‌کند.',
      'منابع گیاهی را ترکیب کنید. عدس با برنج، نخود با نان و کنجد یا لوبیا با ذرت پروفایل آمینواسیدی بهتری می‌سازند. مکمل وی تنها برای زمانی است که دسترسی به غذا محدود است یا هدف پروتئین با غذا سخت تأمین می‌شود.',
      'اطلاعات تغذیه‌ای منوی کافه باشگاه بر اساس دستور پخت ثبت شده است. اگر بیماری کلیوی، کبدی یا محدودیت پزشکی دارید، هدف پروتئین را با پزشک یا کارشناس تغذیه تنظیم کنید.'
    ],
    contentEn: [
      'Most recreational athletes do well with 1.6–2 g of protein per kilogram of body weight, spread across four meals of 25–40 g each.',
      'A Persian breakfast can be protein-rich: two eggs, low-salt cheese, yogurt and whole-grain bread. Lunch with chicken, fish or lean meat and dinner with lentils, beans or Greek yogurt completes the target.',
      'Combine plant sources. Lentils with rice, chickpeas with bread and sesame, or beans with corn create better amino acid profiles. Whey is for situations where food access is limited or the target is hard to reach.',
      'The cafe menu nutrition data is based on recorded recipes. If you have kidney or liver disease, or any medical restriction, set your protein target with a physician or dietitian.'
    ],
    category: 'nutrition',
    tagsFa: ['پروتئین', 'تغذیه', 'مکمل'],
    tagsEn: ['Protein', 'Nutrition', 'Supplements'],
    cover: `${import.meta.env.BASE_URL}images/spaces/cafe.png`,
    authorId: 'u-nutrition',
    readingMin: 5,
    status: 'published',
    publishedAt: at(-12, 11),
    updatedAt: at(-12, 11),
    views: 412
  },
  {
    id: 'post-3',
    slug: 'first-pool-session',
    titleFa: 'اولین سانس استخر: چه چیزی همراه ببریم؟',
    titleEn: 'Your first pool session: what to bring',
    excerptFa: 'کلاه شنا، دمپایی، حوله و کارت عضویت؛ فهرست کامل و قوانین بهداشتی استخر کیوان.',
    excerptEn: 'Swim cap, slippers, towel and membership card: the complete checklist and hygiene rules.',
    contentFa: [
      'برای ورود به استخر، کلاه شنا اجباری است و دوش گرفتن قبل از ورود الزامی است. حوله، دمپایی ضدلغزش، مایو و کیف خشک برای وسایل خیس همراه داشته باشید.',
      'سانس‌های عمومی ظرفیت محدود دارند و رزرو از پنل انجام می‌شود. اگر سانس تکمیل باشد، می‌توانید وارد لیست انتظار شوید و در صورت آزاد شدن ظرفیت، پیام دریافت کنید.',
      'دمای آب و شاخص‌های کیفی روزانه ثبت می‌شوند. در پنل این اعداد با برچسب داده نمایشی نمایش داده می‌شوند و جایگزین گزارش رسمی آزمایشگاه نیستند.',
      'اگر بیماری پوستی فعال، زخم باز یا تب دارید، ورود به استخر مجاز نیست. برای آب‌درمانی، تأیید پزشک و هماهنگی با مربی شنا لازم است.'
    ],
    contentEn: [
      'A swim cap is mandatory and showering before entry is required. Bring a towel, non-slip slippers, swimwear and a dry bag for wet items.',
      'Public sessions have limited capacity and are booked from the panel. If a session is full, join the waiting list and receive a message when a place opens.',
      'Water temperature and chemistry indicators are logged daily and shown as demo data, not as an official laboratory report.',
      'Entry is not allowed with active skin disease, open wounds or fever. Aqua therapy requires medical clearance and coordination with the swim coach.'
    ],
    category: 'pool',
    tagsFa: ['استخر', 'شنا', 'سلامت'],
    tagsEn: ['Pool', 'Swimming', 'Health'],
    cover: `${import.meta.env.BASE_URL}images/spaces/pool.png`,
    authorId: 'u-specialist-1',
    readingMin: 3,
    status: 'published',
    publishedAt: at(-9, 10),
    updatedAt: at(-9, 10),
    views: 187
  },
  {
    id: 'post-4',
    slug: 'progressive-overload-basics',
    titleFa: 'اضافه بار تدریجی بدون آسیب: چهار قانون ساده',
    titleEn: 'Progressive overload without injury: four simple rules',
    excerptFa: 'هر هفته وزن را زیاد نکنید. اضافه بار می‌تواند تکرار، ست، کیفیت حرکت یا زمان تحت تنش باشد.',
    excerptEn: 'Do not add weight every week. Overload can be reps, sets, movement quality or time under tension.',
    contentFa: [
      'اضافه بار تدریجی یعنی افزایش محرک تمرین در طول زمان، نه افزایش بی‌قاعده وزنه. اگر فرم حرکت تغییر می‌کند، اضافه کردن وزنه اشتباه است.',
      'قانون اول: ابتدا تکرار را در محدوده هدف کامل کنید. قانون دوم: یک متغیر را در هر هفته تغییر دهید. قانون سوم: هر ۴ تا ۶ هفته یک هفته سبک‌تر برنامه‌ریزی کنید. قانون چهارم: خواب و تغذیه را بخشی از برنامه بدانید.',
      'برای حرکات پایه مثل اسکوات و پرس، افزایش ۲٫۵ تا ۵ درصدی وزن در هفته کافی است. برای حرکات کمکی، افزایش تکرار یا کاهش استراحت گزینه امن‌تری است.',
      'اگر درد مفصل بیشتر از ۴۸ ساعت باقی ماند یا با بی‌حسی و تیرکشیدن همراه بود، تمرین را متوقف کنید و با مربی یا پزشک مشورت کنید. برنامه هوشمند باشگاه بر اساس جلسات ثبت‌شده شما پیشنهاد بعدی را تنظیم می‌کند.'
    ],
    contentEn: [
      'Progressive overload means increasing the training stimulus over time, not adding weight randomly. If technique changes, adding load is the wrong move.',
      'Rule one: complete reps within the target range. Rule two: change one variable per week. Rule three: plan a lighter week every 4–6 weeks. Rule four: treat sleep and nutrition as part of the program.',
      'For lifts such as squats and presses, a 2.5–5% weekly increase is enough. For assistance work, adding reps or reducing rest is safer.',
      'If joint pain lasts more than 48 hours or comes with numbness or radiating pain, stop and consult a coach or physician. The club’s smart program adjusts the next step from your logged sessions.'
    ],
    category: 'workout',
    tagsFa: ['تمرین', 'قدرت', 'برنامه'],
    tagsEn: ['Training', 'Strength', 'Program'],
    cover: `${import.meta.env.BASE_URL}images/floor-wide.png`,
    authorId: 'u-coach-1',
    readingMin: 4,
    status: 'published',
    publishedAt: at(-15, 8),
    updatedAt: at(-15, 8),
    views: 356
  },
  {
    id: 'post-5',
    slug: 'sleep-and-performance',
    titleFa: 'خواب، بهترین مکمل تمرین',
    titleEn: 'Sleep, the best training supplement',
    excerptFa: 'کم‌خوابی توان تمرین را کاهش می‌دهد و ریکاوری را کند می‌کند. سه تغییر کوچک، تفاوت بزرگی می‌سازد.',
    excerptEn: 'Short sleep reduces training capacity and slows recovery. Three small changes make a large difference.',
    contentFa: [
      'کمتر از ۶ ساعت خواب در شب‌های متوالی با کاهش قدرت، افزایش درک فشار و افت کیفیت تمرین همراه است. هدف اولیه ۷ تا ۹ ساعت است.',
      'یک ساعت قبل از خواب نور صفحه را کم کنید، کافئین را بعد از ساعت ۴ بعدازظهر مصرف نکنید و دمای اتاق را خنک نگه دارید. این سه تغییر از هر مکمل خواب ارزان‌تر و امن‌تر هستند.',
      'اگر شیفت کاری شبانه دارید، خواب دو مرحله‌ای و نور کنترل‌شده می‌تواند کیفیت را بهتر کند. گزارش ریکاوری باشگاه بر اساس خواب، انرژی و کوفتگی، شدت جلسه بعد را تنظیم می‌کند.',
      'خروپف شدید، بیداری مکرر یا خواب‌آلودگی روزانه پایدار نیاز به ارزیابی پزشکی دارد. هوش مصنوعی باشگاه تشخیص خواب نمی‌دهد و فقط الگوها را برای گفتگو با مربی نشان می‌دهد.'
    ],
    contentEn: [
      'Repeated nights under six hours are linked to lower strength, higher perceived effort and worse training quality. Aim for seven to nine hours.',
      'Dim screens an hour before bed, avoid caffeine after 4 PM and keep the room cool. These three changes are cheaper and safer than most sleep supplements.',
      'For night shifts, split sleep and controlled light can improve quality. The club’s recovery report uses sleep, energy and soreness to adjust the next session.',
      'Loud snoring, frequent waking or persistent daytime sleepiness needs medical assessment. The club AI does not diagnose sleep disorders; it shows patterns to discuss with your coach.'
    ],
    category: 'recovery',
    tagsFa: ['خواب', 'ریکاوری', 'عملکرد'],
    tagsEn: ['Sleep', 'Recovery', 'Performance'],
    cover: `${import.meta.env.BASE_URL}images/cardio-window.png`,
    authorId: 'u-coach-2',
    readingMin: 3,
    status: 'published',
    publishedAt: at(-18, 9),
    updatedAt: at(-18, 9),
    views: 298
  },
  {
    id: 'post-6',
    slug: 'cold-recovery-safety',
    titleFa: 'اتاق برف: چه کسانی نباید وارد شوند؟',
    titleEn: 'Snow room: who should not enter?',
    excerptFa: 'کرایوتراپی برای همه مناسب نیست. چک‌لیست منع مصرف و مراقبت بعد از جلسه را بشناسید.',
    excerptEn: 'Cryotherapy is not for everyone. Learn the contraindication checklist and aftercare.',
    contentFa: [
      'اتاق برف با دمای کنترل‌شده برای کاهش التهاب و حس ریکاوری استفاده می‌شود، اما جایگزین درمان نیست. هر جلسه با فرم سلامت و چک‌لیست منع مصرف آغاز می‌شود.',
      'افراد با فشار خون کنترل‌نشده، بیماری قلبی، بارداری، سندرم رینود یا حساسیت شدید به سرما نباید بدون تأیید پزشک وارد شوند. در صورت تب یا عفونت فعال، جلسه لغو می‌شود.',
      'بسته‌های ۱، ۳ و ۵ دقیقه‌ای بر اساس تحمل و نظر متخصص انتخاب می‌شوند. لباس و جوراب مخصوص الزامی است و متخصص در تمام جلسه حضور دارد.',
      'پس از جلسه، بدن را به‌تدریج گرم کنید و مایعات گرم بنوشید. بی‌حسی پایدار، تغییر رنگ پوست یا سرگیجه را فوراً به متخصص اطلاع دهید.'
    ],
    contentEn: [
      'The snow room uses controlled cold to reduce inflammation and support perceived recovery, but it is not a treatment. Every visit starts with a health form and contraindication checklist.',
      'People with uncontrolled hypertension, heart disease, pregnancy, Raynaud’s syndrome or severe cold sensitivity should not enter without medical clearance. Sessions are cancelled during fever or active infection.',
      'The 1, 3 and 5 minute packages are chosen based on tolerance and specialist advice. Protective clothing and socks are required, and the specialist stays throughout.',
      'Warm up gradually and drink warm fluids afterwards. Report persistent numbness, skin color changes or dizziness immediately.'
    ],
    category: 'recovery',
    tagsFa: ['اتاق برف', 'ایمنی', 'کرایوتراپی'],
    tagsEn: ['Snow room', 'Safety', 'Cryotherapy'],
    cover: `${import.meta.env.BASE_URL}images/spaces/snow.png`,
    authorId: 'u-specialist-4',
    readingMin: 3,
    status: 'published',
    publishedAt: at(-4, 14),
    updatedAt: at(-4, 14),
    views: 164
  },
  {
    id: 'post-7',
    slug: 'pre-workout-meal-timing',
    titleFa: 'چه زمانی قبل از تمرین غذا بخوریم؟',
    titleEn: 'When should you eat before training?',
    excerptFa: 'وعده سنگین دو ساعت قبل، میان‌وعده سبک ۳۰ تا ۶۰ دقیقه قبل. تفاوت را در انرژی تمرین حس می‌کنید.',
    excerptEn: 'A full meal two hours before, a light snack 30–60 minutes before. You will feel the difference.',
    contentFa: [
      'هدف وعده پیش از تمرین، تأمین انرژی پایدار و جلوگیری از ناراحتی گوارشی است. وعده اصلی را ۲ تا ۳ ساعت قبل و میان‌وعده سبک را ۳۰ تا ۶۰ دقیقه قبل مصرف کنید.',
      'کربوهیدرات آسان‌هضم مثل برنج، نان، موز یا خرما در اولویت است. پروتئین متوسط و چربی کم انتخاب کنید تا هضم کند نشود.',
      'اگر صبح زود تمرین می‌کنید، یک میان‌وعده کوچک مثل موز و ماست کافی است. تمرین ناشتا برای جلسات سنگین توصیه نمی‌شود، مگر با برنامه مربی.',
      'منوی کافه باشگاه وعده‌های پیش از تمرین را با اطلاعات کالری و درشت‌مغذی نشان می‌دهد. سفارش زمان‌دار را می‌توانید به شروع تمرین متصل کنید تا غذا در زمان درست آماده شود.'
    ],
    contentEn: [
      'The pre-workout meal should provide steady energy without digestive discomfort. Eat a main meal 2–3 hours before and a light snack 30–60 minutes before.',
      'Prioritize easily digested carbohydrates such as rice, bread, banana or dates, with moderate protein and low fat.',
      'For early morning sessions, a small snack such as banana and yogurt is enough. Fasted training is not recommended for heavy sessions unless planned with your coach.',
      'The cafe menu shows pre-workout meals with calories and macros. Scheduled orders can connect to your workout start so food is ready at the right time.'
    ],
    category: 'nutrition',
    tagsFa: ['تغذیه', 'قبل از تمرین', 'انرژی'],
    tagsEn: ['Nutrition', 'Pre-workout', 'Energy'],
    cover: `${import.meta.env.BASE_URL}images/spaces/cafe.png`,
    authorId: 'u-nutrition',
    readingMin: 3,
    status: 'published',
    publishedAt: at(-2, 12),
    updatedAt: at(-2, 12),
    views: 221
  },
  {
    id: 'post-8',
    slug: 'club-etiquette',
    titleFa: 'آداب باشگاه: پنج قانون برای تجربه بهتر همه',
    titleEn: 'Club etiquette: five rules for a better experience',
    excerptFa: 'بازگرداندن وزنه، پاک‌کردن دستگاه و رزرو به‌موقع، فضای باشگاه را برای همه بهتر می‌کند.',
    excerptEn: 'Re-racking weights, wiping machines and booking on time improve the club for everyone.',
    contentFa: [
      'حوله شخصی و کفش تمیز همراه داشته باشید. لباس و وسایل را در رختکن بگذارید و از اشغال فضاهای تمرینی با کیف خودداری کنید.',
      'پس از استفاده از دستگاه، وزنه‌ها را بازگردانید و سطح را با دستمال ضدعفونی کنید. تجهیزات قابل جابه‌جایی را بعد از تمرین به جای خود برگردانید.',
      'در ساعات اوج، رزرو جلسه و حضور به‌موقع اهمیت دارد. اگر نمی‌توانید بیایید، رزرو را لغو کنید تا ظرفیت به نفر بعدی برسد.',
      'عکس و ویدیو از دیگران بدون اجازه بگیرید نه. در فضای استخر و ریکاوری، قوانین حریم خصوصی و بهداشتی را رعایت کنید. گزارش تخلف از پنل باشگاه ثبت می‌شود.'
    ],
    contentEn: [
      'Bring a personal towel and clean shoes. Store belongings in the locker room and keep bags out of training areas.',
      'Re-rack weights and wipe equipment after use. Return movable equipment to its place.',
      'At peak hours, booking and punctuality matter. If you cannot attend, cancel so the spot reaches the next member.',
      'Do not photograph others without consent. Follow privacy and hygiene rules in the pool and recovery areas. Violations can be reported from the club panel.'
    ],
    category: 'club',
    tagsFa: ['باشگاه', 'ادب', 'فضا'],
    tagsEn: ['Club', 'Etiquette', 'Spaces'],
    cover: `${import.meta.env.BASE_URL}images/functional-zone.png`,
    authorId: 'u-manager',
    readingMin: 2,
    status: 'published',
    publishedAt: at(-1, 10),
    updatedAt: at(-1, 10),
    views: 133
  }
];

export const seedPhotoBooth: PhotoBoothSession[] = [
  {
    id: 'pb-1',
    userId: 'u-member-1',
    at: at(0, 10),
    filterId: 'vitality',
    filterExpiresAt: future(2),
    consent: true,
    metrics: { volumeKg: 8420, sessions: 46, streak: 3, records: 5 }
  },
  {
    id: 'pb-2',
    userId: 'u-member-1',
    at: at(-2, 21),
    filterId: 'gold',
    filterExpiresAt: at(1, 21),
    consent: true,
    metrics: { volumeKg: 7900, sessions: 45, streak: 2, records: 5 }
  }
];

export const seedTheme: ThemeSettings = {
  mode: 'dark',
  updatedAt: at(-10, 9)
};
