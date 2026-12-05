export type WorkflowCategory =
  | 'member'
  | 'workout'
  | 'nutrition'
  | 'progress'
  | 'recovery'
  | 'gamification'
  | 'community'
  | 'booking'
  | 'coach'
  | 'admin'
  | 'finance'
  | 'crm'
  | 'analytics'
  | 'ai'
  | 'system';

export interface WorkflowMeta {
  id: string;
  slug: string;
  nameFa: string;
  nameEn: string;
  descFa: string;
  descEn: string;
  trigger: 'webhook' | 'schedule' | 'error' | 'manual';
  schedule?: string;
  category: WorkflowCategory;
  agentCode?: string;
}

export const workflowRegistry: WorkflowMeta[] = [
  {
    id: 'WF-001',
    slug: 'member-onboarding-welcome',
    nameFa: 'خوش‌آمد و راه‌اندازی عضو جدید',
    nameEn: 'New member onboarding & welcome',
    descFa: 'پس از ثبت‌نام، پیام خوش‌آمد، راهنمای شروع و یادآوری تکمیل پروفایل را ارسال می‌کند.',
    descEn: 'Sends welcome, getting-started guide and profile completion reminder after signup.',
    trigger: 'webhook',
    category: 'member',
    agentCode: 'support_assistant'
  },
  {
    id: 'WF-002',
    slug: 'membership-expired-followup',
    nameFa: 'پیگیری اشتراک منقضی‌شده',
    nameEn: 'Expired membership follow-up',
    descFa: 'اعضای منقضی‌شده را شناسایی و پیام تمدید با پیشنهاد پلن مناسب ارسال می‌کند.',
    descEn: 'Detects expired members and sends a renewal message with a suitable plan.',
    trigger: 'schedule',
    schedule: '0 10 * * *',
    category: 'member'
  },
  {
    id: 'WF-003',
    slug: 'membership-expiring-reminder',
    nameFa: 'یادآوری هفت روز مانده به پایان اشتراک',
    nameEn: 'Membership expiring in 7 days',
    descFa: 'هفت روز قبل از پایان اشتراک، یادآوری تمدید برای عضو و گزارش برای مدیر ارسال می‌کند.',
    descEn: 'Seven days before expiry, reminds the member and reports to the admin.',
    trigger: 'schedule',
    schedule: '0 9 * * *',
    category: 'member'
  },
  {
    id: 'WF-004',
    slug: 'profile-completion-nudge',
    nameFa: 'تکمیل پروفایل هوشمند',
    nameEn: 'Smart profile completion nudge',
    descFa: 'در صورت ناقص بودن پروفایل ورزشکار، فیلدهای ضروری را یادآوری می‌کند.',
    descEn: 'Reminds members about missing athlete profile fields required for personalization.',
    trigger: 'schedule',
    schedule: '30 8 * * 6',
    category: 'member'
  },
  {
    id: 'WF-005',
    slug: 'weekly-member-summary',
    nameFa: 'خلاصه هفتگی عضو',
    nameEn: 'Weekly member summary',
    descFa: 'جلسات، پایبندی، تغذیه و امتیاز هفته را جمع‌بندی و ارسال می‌کند.',
    descEn: 'Summarizes weekly sessions, adherence, nutrition and points.',
    trigger: 'schedule',
    schedule: '0 20 * * 5',
    category: 'member',
    agentCode: 'progress_analyzer'
  },
  {
    id: 'WF-006',
    slug: 'smart-plan-generation',
    nameFa: 'تولید برنامه تمرینی هوشمند',
    nameEn: 'Smart workout plan generation',
    descFa: 'بر اساس پروفایل، برنامه ساختاریافته می‌سازد و در وضعیت «در انتظار بررسی» ثبت می‌کند.',
    descEn: 'Builds a structured plan from the profile and saves it as pending review.',
    trigger: 'webhook',
    category: 'workout',
    agentCode: 'fitness_trainer'
  },
  {
    id: 'WF-007',
    slug: 'plan-review-notify-coach',
    nameFa: 'اطلاع مربی از برنامه در انتظار',
    nameEn: 'Notify coach of pending plan',
    descFa: 'برنامه جدید تولیدشده را برای مربی اختصاصی عضو ارسال می‌کند.',
    descEn: 'Sends the newly generated plan to the member’s assigned coach.',
    trigger: 'webhook',
    category: 'workout'
  },
  {
    id: 'WF-008',
    slug: 'plan-approved-activation',
    nameFa: 'فعال‌سازی برنامه تأییدشده',
    nameEn: 'Approved plan activation',
    descFa: 'پس از تأیید مربی، برنامه فعال و برنامه قبلی بایگانی می‌شود؛ عضو اطلاع می‌گیرد.',
    descEn: 'After coach approval, activates the plan, archives the previous one and notifies the member.',
    trigger: 'webhook',
    category: 'workout'
  },
  {
    id: 'WF-009',
    slug: 'session-completion-summary',
    nameFa: 'خلاصه پایان جلسه تمرین',
    nameEn: 'Workout session completion summary',
    descFa: 'حجم، رکوردها و نکته ریکاوری جلسه تمام‌شده را ثبت و ارسال می‌کند.',
    descEn: 'Logs and sends volume, PRs and a recovery note for a completed session.',
    trigger: 'webhook',
    category: 'workout',
    agentCode: 'recovery_assistant'
  },
  {
    id: 'WF-010',
    slug: 'adherence-risk-alert',
    nameFa: 'هشدار افت پایبندی تمرین',
    nameEn: 'Workout adherence risk alert',
    descFa: 'کاهش پایبندی را تشخیص داده و برای مربی و مدیر هشدار می‌فرستد.',
    descEn: 'Detects declining adherence and alerts the coach and admin.',
    trigger: 'schedule',
    schedule: '0 7 * * 0',
    category: 'workout'
  },
  {
    id: 'WF-011',
    slug: 'missed-session-followup',
    nameFa: 'پیگیری جلسه از دست‌رفته',
    nameEn: 'Missed session follow-up',
    descFa: 'جلسات هفته را با برنامه مقایسه و پیام تشویقی/یادآوری ارسال می‌کند.',
    descEn: 'Compares completed sessions with the plan and sends a nudge.',
    trigger: 'schedule',
    schedule: '0 19 * * 1',
    category: 'workout'
  },
  {
    id: 'WF-012',
    slug: 'exercise-substitution-suggest',
    nameFa: 'پیشنهاد حرکت جایگزین',
    nameEn: 'Exercise substitution suggestion',
    descFa: 'برای حرکت‌های دارای محدودیت حرکتی، جایگزین امن از کتابخانه پیشنهاد می‌دهد.',
    descEn: 'Suggests safe alternatives from the library for limited exercises.',
    trigger: 'webhook',
    category: 'workout',
    agentCode: 'exercise_assistant'
  },
  {
    id: 'WF-013',
    slug: 'nutrition-plan-generation',
    nameFa: 'تولید برنامه غذایی هوشمند',
    nameEn: 'Smart nutrition plan generation',
    descFa: 'با فرمول Mifflin-St Jeor و سلیقه غذایی، برنامه وعده ساختاریافته می‌سازد.',
    descEn: 'Builds structured meals using Mifflin-St Jeor targets and preferences.',
    trigger: 'webhook',
    category: 'nutrition',
    agentCode: 'nutrition_planner'
  },
  {
    id: 'WF-014',
    slug: 'nutrition-plan-review',
    nameFa: 'ارسال برنامه غذایی برای بررسی متخصص',
    nameEn: 'Send nutrition plan for review',
    descFa: 'برنامه غذایی تولیدشده را برای بررسی متخصص تغذیه ارسال می‌کند.',
    descEn: 'Routes the generated nutrition plan to the dietitian for review.',
    trigger: 'webhook',
    category: 'nutrition'
  },
  {
    id: 'WF-015',
    slug: 'daily-nutrition-summary',
    nameFa: 'خلاصه تغذیه روزانه',
    nameEn: 'Daily nutrition summary',
    descFa: 'کالری و درشت‌مغذی‌های روز را با هدف مقایسه و خلاصه می‌کند.',
    descEn: 'Compares daily calories and macros against targets.',
    trigger: 'schedule',
    schedule: '30 21 * * *',
    category: 'nutrition'
  },
  {
    id: 'WF-016',
    slug: 'hydration-reminder',
    nameFa: 'یادآوری آب و هیدراتاسیون',
    nameEn: 'Hydration reminder',
    descFa: 'در بازه تمرین، یادآوری مصرف آب بر اساس تعداد لیوان ثبت‌شده ارسال می‌کند.',
    descEn: 'Sends hydration reminders based on logged cups around training time.',
    trigger: 'schedule',
    schedule: '0 15 * * *',
    category: 'nutrition'
  },
  {
    id: 'WF-017',
    slug: 'food-scan-review',
    nameFa: 'بازبینی تخمین اسکن غذا',
    nameEn: 'Food scan estimate review',
    descFa: 'تخمین‌های کم‌اطمینان اسکن غذا را برای اصلاح به کاربر یادآوری می‌کند.',
    descEn: 'Flags low-confidence food scan estimates for user correction.',
    trigger: 'webhook',
    category: 'nutrition',
    agentCode: 'food_recognition'
  },
  {
    id: 'WF-018',
    slug: 'food-assistant-suggestion',
    nameFa: 'پیشنهاد غذا با مواد موجود',
    nameEn: 'Food assistant ingredient suggestions',
    descFa: 'از مواد موجود کاربر، دستور و ارزش غذایی پیشنهاد می‌دهد (داخلی و بدون سرویس بیرونی).',
    descEn: 'Suggests recipes and nutrition from available ingredients without external services.',
    trigger: 'webhook',
    category: 'nutrition',
    agentCode: 'food_assistant'
  },
  {
    id: 'WF-019',
    slug: 'video-to-workout',
    nameFa: 'تبدیل توضیح ویدیو به برنامه',
    nameEn: 'Video description to workout',
    descFa: 'لینک مجاز و توضیح کاربر را تحلیل و برنامه پیشنهادی می‌سازد؛ از دور زدن محدودیت پلتفرم پرهیز می‌کند.',
    descEn: 'Analyzes an allowed link and user description into a draft plan without bypassing platform limits.',
    trigger: 'webhook',
    category: 'workout',
    agentCode: 'video_analyzer'
  },
  {
    id: 'WF-020',
    slug: 'weekly-progress-report',
    nameFa: 'گزارش هفتگی پیشرفت بدنی',
    nameEn: 'Weekly body progress report',
    descFa: 'روند وزن، اندازه‌ها و پایبندی را تحلیل و خلاصه می‌کند.',
    descEn: 'Analyzes weight, measurements and adherence into a weekly summary.',
    trigger: 'schedule',
    schedule: '0 9 * * 6',
    category: 'progress',
    agentCode: 'progress_analyzer'
  },
  {
    id: 'WF-021',
    slug: 'measurement-reminder',
    nameFa: 'یادآوری ثبت اندازه‌ها',
    nameEn: 'Measurement logging reminder',
    descFa: 'در صورت نبود اندازه‌گیری در دو هفته اخیر، یادآوری می‌کند.',
    descEn: 'Reminds members who have not logged measurements in two weeks.',
    trigger: 'schedule',
    schedule: '0 18 * * 2',
    category: 'progress'
  },
  {
    id: 'WF-022',
    slug: 'personal-record-celebration',
    nameFa: 'جشن رکورد شخصی',
    nameEn: 'Personal record celebration',
    descFa: 'رکورد جدید را تشخیص و پیام تبریک و امتیاز ثبت می‌کند.',
    descEn: 'Detects a new PR and sends congratulations with points.',
    trigger: 'webhook',
    category: 'gamification'
  },
  {
    id: 'WF-023',
    slug: 'monthly-progress-review',
    nameFa: 'مرور ماهانه پیشرفت',
    nameEn: 'Monthly progress review',
    descFa: 'گزارش ماهانه شامل تغییر وزن، حجم تمرین و توصیه‌های اصلاحی تولید می‌کند.',
    descEn: 'Generates a monthly report with weight change, volume and recommendations.',
    trigger: 'schedule',
    schedule: '0 10 1 * *',
    category: 'progress',
    agentCode: 'progress_analyzer'
  },
  {
    id: 'WF-024',
    slug: 'recovery-checkin-reminder',
    nameFa: 'یادآوری چک‌این ریکاوری',
    nameEn: 'Recovery check-in reminder',
    descFa: 'ثبت خواب، انرژی و درد عضلانی را یادآوری می‌کند؛ هرگز تشخیص پزشکی نمی‌دهد.',
    descEn: 'Reminds sleep, energy and soreness logging; never diagnoses.',
    trigger: 'schedule',
    schedule: '0 8 * * *',
    category: 'recovery',
    agentCode: 'recovery_assistant'
  },
  {
    id: 'WF-025',
    slug: 'recovery-red-flag-escalation',
    nameFa: 'ارجاع علائم هشدار ریکاوری',
    nameEn: 'Recovery red-flag escalation',
    descFa: 'علائم هشدار را برای پیگیری انسانی و توصیه مراجعه به پزشک علامت‌گذاری می‌کند.',
    descEn: 'Flags red flags for human follow-up and medical referral advice.',
    trigger: 'webhook',
    category: 'recovery'
  },
  {
    id: 'WF-026',
    slug: 'gamification-badge-award',
    nameFa: 'اعطای نشان و سطح',
    nameEn: 'Badge and level award',
    descFa: 'رویدادهای واقعی را به نشان و سطح تبدیل و اعلان می‌فرستد.',
    descEn: 'Converts real events into badges and levels with notifications.',
    trigger: 'webhook',
    category: 'gamification'
  },
  {
    id: 'WF-027',
    slug: 'challenge-weekly-progress',
    nameFa: 'پیشرفت هفتگی چالش‌ها',
    nameEn: 'Weekly challenge progress',
    descFa: 'پیشرفت شرکت‌کنندگان چالش را محاسبه و به‌روزرسانی می‌کند.',
    descEn: 'Calculates and updates challenge participant progress.',
    trigger: 'schedule',
    schedule: '0 12 * * 4',
    category: 'gamification'
  },
  {
    id: 'WF-028',
    slug: 'leaderboard-weekly-publish',
    nameFa: 'انتشار هفتگی جدول امتیازات',
    nameEn: 'Weekly leaderboard publish',
    descFa: 'جدول امتیازات مبتنی بر فعالیت واقعی را منتشر می‌کند.',
    descEn: 'Publishes the leaderboard based on real activity.',
    trigger: 'schedule',
    schedule: '0 21 * * 5',
    category: 'gamification'
  },
  {
    id: 'WF-029',
    slug: 'community-post-moderation',
    nameFa: 'بازبینی خودکار پست جامعه',
    nameEn: 'Community post moderation',
    descFa: 'متن پست را برای محتوای نامناسب بررسی و برای بازبینی انسانی علامت می‌زند.',
    descEn: 'Checks post text for inappropriate content and flags for human review.',
    trigger: 'webhook',
    category: 'community'
  },
  {
    id: 'WF-030',
    slug: 'community-comment-notify',
    nameFa: 'اعلان دیدگاه و پاسخ',
    nameEn: 'Comment notification',
    descFa: 'به نویسنده پست درباره دیدگاه جدید اعلان می‌دهد.',
    descEn: 'Notifies the post author about a new comment.',
    trigger: 'webhook',
    category: 'community'
  },
  {
    id: 'WF-031',
    slug: 'community-report-admin',
    nameFa: 'ارجاع گزارش تخلف به مدیر',
    nameEn: 'Post report to admin',
    descFa: 'گزارش تخلف را با جزئیات برای مدیر ارسال می‌کند.',
    descEn: 'Sends report details to the admin for action.',
    trigger: 'webhook',
    category: 'community'
  },
  {
    id: 'WF-032',
    slug: 'service-booking-reminder',
    nameFa: 'یادآوری سرویس رزروشده',
    nameEn: 'Booked service reminder',
    descFa: '۲۴ ساعت قبل از رزرو سرویس، زمان، فضا و متخصص را یادآوری می‌کند.',
    descEn: 'Reminds time, space and specialist 24 hours before a service booking.',
    trigger: 'schedule',
    schedule: '0 10 * * *',
    category: 'booking'
  },
  {
    id: 'WF-033',
    slug: 'service-waitlist-promotion',
    nameFa: 'ارتقای لیست انتظار سرویس',
    nameEn: 'Service waitlist promotion',
    descFa: 'با آزاد شدن ظرفیت سرویس، اولین نفر لیست انتظار را مطلع می‌کند.',
    descEn: 'Notifies the first person on the waitlist when a service slot opens.',
    trigger: 'webhook',
    category: 'booking'
  },
  {
    id: 'WF-034',
    slug: 'space-capacity-digest',
    nameFa: 'خلاصه ظرفیت فضاها',
    nameEn: 'Space capacity digest',
    descFa: 'ظرفیت، رزرو و لیست انتظار فضاهای هفته را برای مدیر خلاصه می‌کند.',
    descEn: 'Summarizes capacity, bookings and waitlists for spaces during the week.',
    trigger: 'schedule',
    schedule: '0 8 * * 6',
    category: 'booking'
  },
  {
    id: 'WF-035',
    slug: 'service-no-show-followup',
    nameFa: 'پیگیری عدم حضور در سرویس',
    nameEn: 'Service no-show follow-up',
    descFa: 'عدم حضور را ثبت و پیام بازخورد برای عضو ارسال می‌کند.',
    descEn: 'Logs no-shows and sends a feedback message to the member.',
    trigger: 'schedule',
    schedule: '0 21 * * *',
    category: 'booking'
  },
  {
    id: 'WF-036',
    slug: 'coach-review-queue-digest',
    nameFa: 'خلاصه صف بررسی مربی',
    nameEn: 'Coach review queue digest',
    descFa: 'برنامه‌ها و گزارش‌های در انتظار بررسی مربی را روزانه جمع‌بندی می‌کند.',
    descEn: 'Daily digest of plans and reports awaiting coach review.',
    trigger: 'schedule',
    schedule: '0 8 * * *',
    category: 'coach',
    agentCode: 'coach_assistant'
  },
  {
    id: 'WF-037',
    slug: 'coach-client-inactivity-alert',
    nameFa: 'هشدار عدم فعالیت شاگرد',
    nameEn: 'Client inactivity alert',
    descFa: 'بیش از ده روز بی‌فعالیتی شاگرد را به مربی اطلاع می‌دهد.',
    descEn: 'Alerts the coach when a client is inactive for over ten days.',
    trigger: 'schedule',
    schedule: '0 9 * * 1',
    category: 'coach'
  },
  {
    id: 'WF-038',
    slug: 'coach-monthly-performance',
    nameFa: 'گزارش ماهانه عملکرد مربی',
    nameEn: 'Coach monthly performance',
    descFa: 'تعداد شاگرد، پایبندی و جلسات هر مربی را گزارش می‌کند.',
    descEn: 'Reports each coach’s clients, adherence and sessions.',
    trigger: 'schedule',
    schedule: '0 11 2 * *',
    category: 'coach'
  },
  {
    id: 'WF-039',
    slug: 'admin-daily-kpi',
    nameFa: 'شاخص‌های روزانه مدیر',
    nameEn: 'Admin daily KPI digest',
    descFa: 'مراجعه، درآمد، مصرف هوش مصنوعی و هشدارهای روز را جمع‌بندی می‌کند.',
    descEn: 'Digests visits, revenue, AI usage and daily alerts.',
    trigger: 'schedule',
    schedule: '0 23 * * *',
    category: 'admin',
    agentCode: 'club_management'
  },
  {
    id: 'WF-040',
    slug: 'finance-monthly-close',
    nameFa: 'بستن مالی ماه',
    nameEn: 'Monthly finance close',
    descFa: 'درآمد، هزینه و سود خالص ماه را محاسبه و گزارش می‌کند.',
    descEn: 'Calculates and reports monthly revenue, expenses and net profit.',
    trigger: 'schedule',
    schedule: '0 10 1 * *',
    category: 'finance'
  },
  {
    id: 'WF-041',
    slug: 'payment-receipt',
    nameFa: 'صدور رسید پرداخت',
    nameEn: 'Payment receipt',
    descFa: 'برای پرداخت موفق، رسید با شماره فاکتور ارسال می‌کند.',
    descEn: 'Sends a receipt with invoice number for successful payments.',
    trigger: 'webhook',
    category: 'finance'
  },
  {
    id: 'WF-042',
    slug: 'failed-payment-followup',
    nameFa: 'پیگیری پرداخت ناموفق',
    nameEn: 'Failed payment follow-up',
    descFa: 'پرداخت ناموفق یا در انتظار را پیگیری می‌کند (بدون تکرار خودکار کورکورانه).',
    descEn: 'Follows up pending or failed payments without blind automatic retries.',
    trigger: 'schedule',
    schedule: '0 12 * * *',
    category: 'finance'
  },
  {
    id: 'WF-043',
    slug: 'crm-inactive-winback',
    nameFa: 'کمپین بازگشت اعضای غیرفعال',
    nameEn: 'Inactive member win-back',
    descFa: 'بخش غیرفعال را هدف پیام بازگشت قرار می‌دهد و نرخ بازگشت را می‌سنجد.',
    descEn: 'Targets the inactive segment with win-back messaging and tracks return rate.',
    trigger: 'manual',
    category: 'crm'
  },
  {
    id: 'WF-044',
    slug: 'crm-expiring-campaign',
    nameFa: 'کمپین تمدید اعضای در آستانه انقضا',
    nameEn: 'Expiring segment renewal campaign',
    descFa: 'برای اعضای در آستانه انقضا پیام تمدید هدفمند ارسال می‌کند.',
    descEn: 'Sends targeted renewal messages to the expiring segment.',
    trigger: 'manual',
    category: 'crm'
  },
  {
    id: 'WF-045',
    slug: 'crm-campaign-dispatch',
    nameFa: 'ارسال کمپین و ثبت نتیجه',
    nameEn: 'Campaign dispatch and result logging',
    descFa: 'مخاطب کمپین را اعتبارسنجی، ارسال و نتیجه را ثبت می‌کند.',
    descEn: 'Validates the audience, dispatches the campaign and logs the result.',
    trigger: 'webhook',
    category: 'crm'
  },
  {
    id: 'WF-046',
    slug: 'ai-cost-guard',
    nameFa: 'محافظ سقف هزینه هوش مصنوعی',
    nameEn: 'AI cost limit guard',
    descFa: 'در نزدیک شدن به سقف ماهانه، ایجنت را محدود و به مدیر هشدار می‌دهد.',
    descEn: 'Limits agents nearing the monthly cap and alerts the admin.',
    trigger: 'schedule',
    schedule: '0 */6 * * *',
    category: 'ai'
  },
  {
    id: 'WF-047',
    slug: 'ai-usage-weekly-report',
    nameFa: 'گزارش هفتگی مصرف و کیفیت هوش مصنوعی',
    nameEn: 'Weekly AI usage and quality report',
    descFa: 'اجرا، خطا، تأخیر و هزینه هر ایجنت را گزارش می‌کند.',
    descEn: 'Reports runs, errors, latency and cost per agent.',
    trigger: 'schedule',
    schedule: '0 9 * * 5',
    category: 'ai'
  },
  {
    id: 'WF-048',
    slug: 'system-error-alert',
    nameFa: 'هشدار خطای سیستم و گردش‌کار',
    nameEn: 'System and workflow error alert',
    descFa: 'خطاهای گردش‌کار را با شناسه اجرا برای مدیر ثبت و ارسال می‌کند.',
    descEn: 'Logs and sends workflow errors with execution IDs to the admin.',
    trigger: 'error',
    category: 'system'
  }
];

export const workflowByCode = (code: string) =>
  workflowRegistry.find((workflow) => workflow.id === code);
