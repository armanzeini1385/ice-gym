import type {
  AthleteProfile,
  Attendance,
  Achievement,
  AiUsageLog,
  AppNotification,
  AuditLog,
  BodyMeasurement,
  Challenge,
  CoachFeedback,
  Comment,
  Database,
  Expense,
  FoodLog,
  Campaign,
  LockerAssignment,
  LockerUnit,
  Membership,
  MembershipPlan,
  MembershipPurchase,
  MembershipTransaction,
  NotificationPrefs,
  PricingHistoryEntry,
  VipPackage,
  VipPurchase,
  Payment,
  PlanExercise,
  Post,
  RecoveryLog,
  SetEntry,
  User,
  UserAchievement,
  WalletCredit,
  WorkoutDay,
  WorkoutPlan,
  WorkoutSession
} from '@/types';
import { seedAgents } from '@/data/agents';
import { seedAchievements, seedEquipment, seedFoods, seedMembershipPlans } from '@/data/catalog';
import { seedExercises } from '@/data/exercises';
import { seedKnowledge } from '@/data/knowledge';
import {
  seedAttendanceEvents,
  seedBlogPosts,
  seedCoupons,
  seedFoodOrders,
  seedGymLocation,
  seedMenuItems,
  seedPhotoBooth,
  seedReservations,
  seedServices,
  seedSpaces,
  seedSpecialists,
  seedTheme,
  seedWalletCredits,
  seedWalletTransactions
} from '@/data/ecosystem';
import { dayKey, daysAgo, nowIso, weekIndex } from '@/lib/utils';

const iso = (d: Date, hour = 18, minute = 30) => {
  const copy = new Date(d);
  copy.setHours(hour, minute, 0, 0);
  return copy.toISOString();
};

const dateOnly = (d: Date, hour = 12) => iso(d, hour, 0);

const wi = weekIndex(new Date());

/* ----------------------------- Users ----------------------------- */

export const seedUsers: User[] = [
  { id: 'u-admin', nameFa: 'آرمان کیوان', nameEn: 'Arman Keivan', email: 'admin@keivan.fit', phone: '09173390032', role: 'admin', joinedAt: iso(daysAgo(720), 9), status: 'active', employeeTitleFa: 'مدیر مجموعه', employeeTitleEn: 'Club director' },
  { id: 'u-manager', nameFa: 'سارا احمدی', nameEn: 'Sara Ahmadi', email: 'manager@keivan.fit', phone: '09173390033', role: 'manager', joinedAt: iso(daysAgo(600), 9), status: 'active', employeeTitleFa: 'مدیر باشگاه', employeeTitleEn: 'Club manager' },
  { id: 'u-coach-1', nameFa: 'رضا مرادی', nameEn: 'Reza Moradi', email: 'reza@keivan.fit', phone: '09171234501', role: 'coach', joinedAt: iso(daysAgo(500), 9), status: 'active', employeeTitleFa: 'مربی بدنسازی', employeeTitleEn: 'Strength coach' },
  { id: 'u-coach-2', nameFa: 'نگار کریمی', nameEn: 'Negar Karimi', email: 'negar@keivan.fit', phone: '09171234502', role: 'coach', joinedAt: iso(daysAgo(420), 9), status: 'active', employeeTitleFa: 'مربی پیلاتس و فیتنس', employeeTitleEn: 'Pilates & fitness coach' },
  { id: 'u-nutrition', nameFa: 'مینا رستمی', nameEn: 'Mina Rostami', email: 'mina@keivan.fit', phone: '09171234503', role: 'nutritionist', joinedAt: iso(daysAgo(300), 9), status: 'active', employeeTitleFa: 'متخصص تغذیه', employeeTitleEn: 'Nutrition specialist' },
  { id: 'u-reception', nameFa: 'حسین نیکو', nameEn: 'Hossein Niko', email: 'reception@keivan.fit', phone: '09171234504', role: 'receptionist', joinedAt: iso(daysAgo(200), 9), status: 'active', employeeTitleFa: 'پذیرش', employeeTitleEn: 'Receptionist' },
  { id: 'u-super', nameFa: 'کیوان صدرا', nameEn: 'Keivan Sadra', email: 'super@keivan.fit', phone: '09173390032', role: 'super_admin', joinedAt: iso(daysAgo(900), 9), status: 'active', employeeTitleFa: 'مدیر ارشد', employeeTitleEn: 'Super admin' },
  { id: 'u-chef', nameFa: 'بابک آشوری', nameEn: 'Babak Ashouri', email: 'chef@keivan.fit', phone: '09171234505', role: 'chef', joinedAt: iso(daysAgo(150), 9), status: 'active', employeeTitleFa: 'سرآشپز', employeeTitleEn: 'Head chef' },
  { id: 'u-specialist-1', nameFa: 'نوید سلطانی', nameEn: 'Navid Soltani', email: 'navid@keivan.fit', phone: '09171234506', role: 'specialist', joinedAt: iso(daysAgo(400), 9), status: 'active', employeeTitleFa: 'مربی شنا', employeeTitleEn: 'Swim coach' },
  { id: 'u-specialist-2', nameFa: 'مهسا ابراهیمی', nameEn: 'Mahsa Ebrahimi', email: 'mahsa@keivan.fit', phone: '09171234507', role: 'specialist', joinedAt: iso(daysAgo(380), 9), status: 'active', employeeTitleFa: 'ماساژدرمانگر', employeeTitleEn: 'Massage therapist' },
  { id: 'u-specialist-3', nameFa: 'امید رادمنش', nameEn: 'Omid Radmanesh', email: 'omid@keivan.fit', phone: '09171234508', role: 'specialist', joinedAt: iso(daysAgo(350), 9), status: 'active', employeeTitleFa: 'آرایشگر', employeeTitleEn: 'Barber' },
  { id: 'u-specialist-4', nameFa: 'سهند نیک‌پور', nameEn: 'Sahand Nikpour', email: 'sahand@keivan.fit', phone: '09171234509', role: 'specialist', joinedAt: iso(daysAgo(320), 9), status: 'active', employeeTitleFa: 'متخصص کرایوتراپی', employeeTitleEn: 'Cryotherapy specialist' },
  { id: 'u-member-1', nameFa: 'آرش کیانی', nameEn: 'Arash Kiani', email: 'arash@keivan.fit', phone: '09170123456', role: 'member', joinedAt: iso(daysAgo(240), 10), status: 'active', coachId: 'u-coach-1' },
  { id: 'u-member-2', nameFa: 'سحر موسوی', nameEn: 'Sahar Mousavi', email: 'sahar@keivan.fit', phone: '09170234567', role: 'member', joinedAt: iso(daysAgo(180), 10), status: 'active', coachId: 'u-coach-2' },
  { id: 'u-member-3', nameFa: 'پویا صادقی', nameEn: 'Pouya Sadeghi', email: 'pouya@keivan.fit', phone: '09170345678', role: 'member', joinedAt: iso(daysAgo(150), 10), status: 'active', coachId: 'u-coach-1' },
  { id: 'u-member-4', nameFa: 'مریم رحیمی', nameEn: 'Maryam Rahimi', email: 'maryam@keivan.fit', phone: '09170456789', role: 'member', joinedAt: iso(daysAgo(320), 10), status: 'active', coachId: 'u-coach-2' },
  { id: 'u-member-5', nameFa: 'امیر توکلی', nameEn: 'Amir Tavakoli', email: 'amir@keivan.fit', phone: '09170567890', role: 'member', joinedAt: iso(daysAgo(95), 10), status: 'active', coachId: 'u-coach-1' },
  { id: 'u-member-6', nameFa: 'الهام شریفی', nameEn: 'Elham Sharifi', email: 'elham@keivan.fit', phone: '09170678901', role: 'member', joinedAt: iso(daysAgo(140), 10), status: 'active', coachId: 'u-coach-2' },
  { id: 'u-member-7', nameFa: 'بهنام قاسمی', nameEn: 'Behnam Ghasemi', email: 'behnam@keivan.fit', phone: '09170789012', role: 'member', joinedAt: iso(daysAgo(210), 10), status: 'active', coachId: 'u-coach-1' },
  { id: 'u-member-8', nameFa: 'نیلوفر امینی', nameEn: 'Niloofar Amini', email: 'niloofar@keivan.fit', phone: '09170890123', role: 'member', joinedAt: iso(daysAgo(60), 10), status: 'active', coachId: 'u-coach-2' },
  { id: 'u-member-9', nameFa: 'کیانوش رضایی', nameEn: 'Kianoush Rezaei', email: 'kianoush@keivan.fit', phone: '09170901234', role: 'member', joinedAt: iso(daysAgo(300), 10), status: 'inactive', coachId: 'u-coach-1' },
  { id: 'u-member-10', nameFa: 'پریسا نادری', nameEn: 'Parisa Naderi', email: 'parisa@keivan.fit', phone: '09171012345', role: 'member', joinedAt: iso(daysAgo(120), 10), status: 'active', coachId: 'u-coach-2' }
];

const memberIds = seedUsers.filter((u) => u.role === 'member').map((u) => u.id);

/* ------------------------- Membership plans ------------------------- */

export const seedPlans: MembershipPlan[] = seedMembershipPlans;

const membershipFor = (
  id: string,
  userId: string,
  planId: string,
  startOffset: number,
  endOffset: number
): Membership => {
  const plan = seedPlans.find((p) => p.id === planId)!;
  const endAt = daysAgo(endOffset);
  const endIso = iso(endAt, 23, 59);
  const status: Membership['status'] =
    endAt.getTime() < Date.now() ? 'expired' : endAt.getTime() - Date.now() < 7 * 86400000 ? 'expiring' : 'active';
  return {
    id,
    userId,
    planId,
    startAt: iso(daysAgo(startOffset), 10),
    endAt: endIso,
    price: plan.price ?? 0,
    paid: true,
    status,
    sessionsTotal: plan.sessions,
    purchaseId: `mpr-${id}`
  };
};

export const seedMemberships: Membership[] = [
  membershipFor('m-1', 'u-member-1', 'plan-std-20', 22, -8),
  membershipFor('m-2', 'u-member-2', 'plan-std-6', 12, -3),
  membershipFor('m-3', 'u-member-3', 'plan-std-16', 5, -25),
  membershipFor('m-4', 'u-member-4', 'plan-coach-16', 20, -10),
  membershipFor('m-5', 'u-member-5', 'plan-std-12', 28, -2),
  membershipFor('m-6', 'u-member-6', 'plan-std-20', 40, 10),
  membershipFor('m-7', 'u-member-7', 'plan-std-6', 27, -3),
  membershipFor('m-8', 'u-member-8', 'plan-std-16', 1, -29),
  membershipFor('m-9', 'u-member-9', 'plan-std-12', 45, 15),
  membershipFor('m-10', 'u-member-10', 'plan-coach-20', 3, -27)
];

const seededUsage: Record<string, number> = {
  'm-1': 8,
  'm-2': 2,
  'm-3': 14,
  'm-4': 5,
  'm-5': 11,
  'm-6': 3,
  'm-7': 6,
  'm-8': 0,
  'm-9': 12,
  'm-10': 6
};

export const seedMembershipPurchases: MembershipPurchase[] = seedMemberships.map((m, i) => {
  const plan = seedPlans.find((p) => p.id === m.planId)!;
  return {
    id: m.purchaseId ?? `mpr-${m.id}`,
    userId: m.userId,
    membershipId: m.id,
    planId: plan.id,
    planNameFa: plan.nameFa,
    planNameEn: plan.nameEn,
    category: plan.category,
    sessions: plan.sessions,
    listPrice: plan.price ?? 0,
    discount: 0,
    paidAmount: m.price,
    purchaseKind: 'new',
    purchasedAt: m.startAt,
    startAt: m.startAt,
    endAt: m.endAt,
    paymentId: `pay-mem-${i}`
  };
});

export const seedMembershipTransactions: MembershipTransaction[] = seedMemberships.flatMap((m) => {
  const total = m.sessionsTotal;
  if (total === null) return [];
  const used = Math.min(total, seededUsage[m.id] ?? 0);
  const rows: MembershipTransaction[] = [
    {
      id: `mtx-${m.id}-grant`,
      membershipId: m.id,
      userId: m.userId,
      delta: total,
      kind: 'grant',
      noteFa: `افزودن ${total} جلسه در زمان خرید`,
      noteEn: `${total} sessions granted at purchase`,
      actorId: m.userId,
      at: m.startAt
    }
  ];
  for (let i = 0; i < used; i += 1) {
    const at = new Date(new Date(m.startAt).getTime() + (i + 1) * 3 * 86400000);
    if (at.getTime() > Date.now()) break;
    rows.push({
      id: `mtx-${m.id}-use-${i}`,
      membershipId: m.id,
      userId: m.userId,
      delta: -1,
      kind: 'consume',
      idempotencyKey: `membership|${m.userId}|seed-${m.id}-${i}`,
      noteFa: 'کسر یک جلسه با حضور تأییدشده',
      noteEn: 'One session consumed after verified attendance',
      actorId: 'u-reception',
      at: at.toISOString()
    });
  }
  return rows;
});

/* --------------------------- VIP & lockers --------------------------- */

export const seedVipPackages: VipPackage[] = [
  {
    id: 'vip-keivan',
    nameFa: 'پکیج خدمات VIP کیوان',
    nameEn: 'Keivan VIP Services Package',
    price: 6500000,
    items: [
      { serviceType: 'carwash', sessions: 4 },
      { serviceType: 'swimming', sessions: 2 },
      { serviceType: 'massage', sessions: 1 },
      { serviceType: 'towel', sessions: 1 }
    ],
    active: true,
    updatedAt: iso(daysAgo(20), 10)
  }
];

export const seedVipPurchases: VipPurchase[] = [];

export const seedVipCredits: WalletCredit[] = [];

export const seedLockerUnits: LockerUnit[] = Array.from({ length: 24 }, (_, i) => {
  const number = `L-${String(i + 1).padStart(2, '0')}`;
  const assigned = i === 0 || i === 2;
  return {
    id: `locker-${i + 1}`,
    number,
    status: i === 5 ? 'maintenance' : assigned ? 'assigned' : 'available',
    active: true
  };
});

export const seedLockerAssignments: LockerAssignment[] = [
  {
    id: 'la-1',
    lockerId: 'locker-1',
    userId: 'u-member-1',
    assignedAt: iso(daysAgo(90), 11),
    active: true,
    pricePaid: 2000000,
    paymentId: 'pay-locker-1'
  },
  {
    id: 'la-2',
    lockerId: 'locker-3',
    userId: 'u-member-3',
    assignedAt: iso(daysAgo(45), 11),
    active: true,
    pricePaid: 2000000,
    paymentId: 'pay-locker-2'
  }
];

export const seedPricingHistory: PricingHistoryEntry[] = [];

seedUsers.forEach((u) => {
  const m = seedMemberships.find((x) => x.userId === u.id);
  if (m) u.membershipId = m.id;
});

/* --------------------------- Profiles --------------------------- */

const profile = (
  userId: string,
  data: Partial<AthleteProfile> & Pick<AthleteProfile, 'age' | 'heightCm' | 'weightKg' | 'goal' | 'experience'>
): AthleteProfile => {
  const weight = data.weightKg;
  return {
    userId,
    gender: data.gender ?? 'male',
    age: data.age,
    heightCm: data.heightCm,
    weightKg: weight,
    targetWeightKg: data.targetWeightKg ?? weight,
    goal: data.goal,
    experience: data.experience,
    trainingDays: data.trainingDays ?? 4,
    availableDays: data.availableDays ?? [0, 2, 4, 5],
    equipment: data.equipment ?? ['barbell', 'dumbbell', 'machine', 'cable', 'cardio', 'bodyweight'],
    limitations: data.limitations ?? [],
    foodPreferences: data.foodPreferences ?? ['high_protein'],
    allergies: data.allergies ?? [],
    sleepHours: data.sleepHours ?? 7,
    activityLevel: data.activityLevel ?? 'moderate',
    notesFa: data.notesFa,
    updatedAt: daysAgo(3).toISOString(),
    history: [
      { at: iso(daysAgo(90), 10), weightKg: weight - 1.5, note: 'ثبت اولیه' },
      { at: iso(daysAgo(30), 10), weightKg: weight - 0.4, note: 'به‌روزرسانی ماهانه' },
      { at: iso(daysAgo(3), 10), weightKg: weight, note: 'ثبت فعلی' }
    ]
  };
};

export const seedProfiles: AthleteProfile[] = [
  profile('u-member-1', { age: 29, heightCm: 180, weightKg: 82, targetWeightKg: 86, goal: 'muscle_gain', experience: 'intermediate', trainingDays: 4, limitations: [], sleepHours: 7.5, notesFa: 'تمرکز روی حجم سینه و پشت؛ شانه چپ حساس است.' }),
  profile('u-member-2', { age: 32, heightCm: 165, weightKg: 71, targetWeightKg: 63, goal: 'fat_loss', experience: 'beginner', trainingDays: 3, gender: 'female', limitations: ['knee'], allergies: ['lactose'], foodPreferences: ['dairy_free'], sleepHours: 6.5 }),
  profile('u-member-3', { age: 26, heightCm: 183, weightKg: 88, targetWeightKg: 90, goal: 'strength', experience: 'advanced', trainingDays: 5, sleepHours: 8 }),
  profile('u-member-4', { age: 35, heightCm: 168, weightKg: 62, targetWeightKg: 60, goal: 'general', experience: 'intermediate', trainingDays: 3, gender: 'female', foodPreferences: ['vegetarian'], sleepHours: 7 }),
  profile('u-member-5', { age: 41, heightCm: 175, weightKg: 84, targetWeightKg: 76, goal: 'endurance', experience: 'beginner', trainingDays: 3, limitations: ['back'], sleepHours: 6 }),
  profile('u-member-6', { age: 28, heightCm: 170, weightKg: 75, targetWeightKg: 66, goal: 'fat_loss', experience: 'beginner', trainingDays: 4, gender: 'female', sleepHours: 7 }),
  profile('u-member-7', { age: 38, heightCm: 178, weightKg: 91, targetWeightKg: 88, goal: 'muscle_gain', experience: 'intermediate', trainingDays: 4, sleepHours: 7 }),
  profile('u-member-8', { age: 24, heightCm: 162, weightKg: 56, targetWeightKg: 58, goal: 'general', experience: 'beginner', trainingDays: 3, gender: 'female', sleepHours: 8 }),
  profile('u-member-9', { age: 46, heightCm: 174, weightKg: 86, targetWeightKg: 78, goal: 'fat_loss', experience: 'beginner', trainingDays: 2, limitations: ['knee', 'back'], sleepHours: 5.5 }),
  profile('u-member-10', { age: 30, heightCm: 167, weightKg: 64, targetWeightKg: 62, goal: 'strength', experience: 'advanced', trainingDays: 5, gender: 'female', sleepHours: 7.5 })
];

/* --------------------------- Workout plans --------------------------- */

const planEx = (exerciseId: string, sets: number, reps: string, restSec: number, weightKg?: number): PlanExercise => ({
  exerciseId,
  sets,
  reps,
  restSec,
  weightKg
});

export const arashPlanDays: WorkoutDay[] = [
  {
    id: 'pd-push',
    index: wi,
    labelFa: 'سینه و سرشانه',
    labelEn: 'Chest & Shoulders',
    focusFa: 'قدرت بالاتنه',
    focusEn: 'Upper body strength',
    exercises: [
      planEx('ex-bench-press', 4, '8', 120, 60),
      planEx('ex-incline-dumbbell', 3, '10', 90, 22),
      planEx('ex-lateral-raise', 3, '15', 60, 10),
      planEx('ex-triceps-pushdown', 3, '12', 60, 25),
      planEx('ex-plank', 3, '45s', 45)
    ]
  },
  {
    id: 'pd-pull',
    index: (wi + 2) % 7,
    labelFa: 'پشت و بازو',
    labelEn: 'Back & Arms',
    focusFa: 'کشش و پشتی',
    focusEn: 'Pulling strength',
    exercises: [
      planEx('ex-lat-pulldown', 4, '10', 90, 55),
      planEx('ex-barbell-row', 4, '8', 120, 55),
      planEx('ex-seated-row', 3, '12', 75, 50),
      planEx('ex-face-pull', 3, '15', 60, 20),
      planEx('ex-hanging-leg-raise', 3, '10', 60)
    ]
  },
  {
    id: 'pd-legs',
    index: (wi + 4) % 7,
    labelFa: 'پا',
    labelEn: 'Legs',
    focusFa: 'قدرت پایین‌تنه',
    focusEn: 'Lower body strength',
    exercises: [
      planEx('ex-back-squat', 4, '8', 150, 80),
      planEx('ex-romanian-deadlift', 3, '10', 120, 70),
      planEx('ex-leg-press', 3, '12', 90, 140),
      planEx('ex-leg-curl', 3, '12', 60, 40),
      planEx('ex-calf-raise', 4, '15', 45, 60)
    ]
  },
  {
    id: 'pd-full',
    index: (wi + 5) % 7,
    labelFa: 'تمام بدن',
    labelEn: 'Full Body',
    focusFa: 'تعادل و آمادگی',
    focusEn: 'Conditioning',
    exercises: [
      planEx('ex-overhead-press', 4, '8', 120, 40),
      planEx('ex-pull-up', 3, '8', 90),
      planEx('ex-cable-fly', 3, '12', 60, 20),
      planEx('ex-walking-lunge', 3, '10', 75, 16),
      planEx('ex-russian-twist', 3, '20', 45, 8)
    ]
  }
];

const basePlan: WorkoutPlan = {
  id: 'wp-arash-1',
  userId: 'u-member-1',
  titleFa: 'برنامه ۴ روزه حجم و قدرت',
  titleEn: '4-Day Hypertrophy & Strength',
  goal: 'muscle_gain',
  level: 'intermediate',
  days: arashPlanDays,
  status: 'active',
  createdBy: 'ai',
  creatorId: 'agent-fitness',
  coachNoteFa: 'شدت را در هفته اول محافظت کن و روی فرم تمرکز داشته باش. پیشرفت وزنه ۲.۵ کیلو در هفته.',
  createdAt: iso(daysAgo(35), 9),
  history: [
    { at: iso(daysAgo(35), 9), action: 'created_by_ai', actorId: 'agent-fitness' },
    { at: iso(daysAgo(34), 18), action: 'approved_by_coach', actorId: 'u-coach-1' },
    { at: iso(daysAgo(34), 18), action: 'activated', actorId: 'u-coach-1' }
  ]
};

const pendingPlan: WorkoutPlan = {
  id: 'wp-sahar-pending',
  userId: 'u-member-2',
  titleFa: 'برنامه ۳ روزه چربی‌سوزی',
  titleEn: '3-Day Fat Loss Plan',
  goal: 'fat_loss',
  level: 'beginner',
  days: [
    {
      id: 'pd-s-1',
      index: 1,
      labelFa: 'بالاتنه + هوازی',
      labelEn: 'Upper + Cardio',
      focusFa: 'متابولیسم',
      focusEn: 'Metabolic',
      exercises: [
        planEx('ex-chest-press-machine', 3, '12', 60, 25),
        planEx('ex-lat-pulldown', 3, '12', 60, 30),
        planEx('ex-lateral-raise', 2, '15', 45, 5),
        planEx('ex-treadmill-run', 1, '15m', 0)
      ]
    },
    {
      id: 'pd-s-2',
      index: 3,
      labelFa: 'پایین‌تنه',
      labelEn: 'Lower body',
      focusFa: 'پا و سرینی',
      focusEn: 'Legs & glutes',
      exercises: [
        planEx('ex-leg-press', 3, '12', 75, 60),
        planEx('ex-leg-curl', 3, '12', 60, 20),
        planEx('ex-walking-lunge', 2, '10', 60, 8),
        planEx('ex-plank', 3, '30s', 45)
      ]
    },
    {
      id: 'pd-s-3',
      index: 5,
      labelFa: 'تمام بدن + هوازی',
      labelEn: 'Full body + Cardio',
      focusFa: 'استقامت',
      focusEn: 'Endurance',
      exercises: [
        planEx('ex-kettlebell-swing', 3, '15', 60, 8),
        planEx('ex-seated-row', 3, '12', 60, 25),
        planEx('ex-elliptical', 1, '20m', 0)
      ]
    }
  ],
  status: 'pending_review',
  createdBy: 'ai',
  creatorId: 'agent-fitness',
  createdAt: iso(daysAgo(1), 20),
  history: [{ at: iso(daysAgo(1), 20), action: 'created_by_ai', actorId: 'agent-fitness' }]
};

const pouyaPending: WorkoutPlan = {
  id: 'wp-pouya-pending',
  userId: 'u-member-3',
  titleFa: 'برنامه ۵ روزه قدرت',
  titleEn: '5-Day Strength Block',
  goal: 'strength',
  level: 'advanced',
  days: [
    {
      id: 'pd-p-1',
      index: 0,
      labelFa: 'پرس سنگین',
      labelEn: 'Heavy Press',
      focusFa: 'قدرت سینه',
      focusEn: 'Chest strength',
      exercises: [planEx('ex-bench-press', 5, '5', 180, 95), planEx('ex-overhead-press', 4, '5', 150, 55), planEx('ex-triceps-pushdown', 3, '10', 60, 35)]
    },
    {
      id: 'pd-p-2',
      index: 1,
      labelFa: 'اسکوات',
      labelEn: 'Squat Day',
      focusFa: 'قدرت پا',
      focusEn: 'Leg strength',
      exercises: [planEx('ex-back-squat', 5, '5', 180, 120), planEx('ex-romanian-deadlift', 4, '8', 120, 90), planEx('ex-calf-raise', 4, '12', 60, 80)]
    },
    {
      id: 'pd-p-3',
      index: 3,
      labelFa: 'کشش سنگین',
      labelEn: 'Heavy Pull',
      focusFa: 'قدرت پشت',
      focusEn: 'Back strength',
      exercises: [planEx('ex-barbell-row', 5, '5', 180, 85), planEx('ex-pull-up', 4, '8', 120), planEx('ex-face-pull', 3, '15', 60, 25)]
    }
  ],
  status: 'pending_review',
  createdBy: 'ai',
  creatorId: 'agent-fitness',
  createdAt: iso(daysAgo(2), 9),
  history: [{ at: iso(daysAgo(2), 9), action: 'created_by_ai', actorId: 'agent-fitness' }]
};

export const seedPlansData: WorkoutPlan[] = [basePlan, pendingPlan, pouyaPending];

/* --------------------------- Sessions --------------------------- */

const dayById = (id: string) => arashPlanDays.find((d) => d.id === id)!;

const mkEntries = (dayId: string, sessionIdx: number, date: Date): SetEntry[] => {
  const day = dayById(dayId);
  const entries: SetEntry[] = [];
  day.exercises.forEach((ex, exIdx) => {
    const repsNum = parseInt(ex.reps, 10) || 10;
    const base = ex.weightKg ?? 10;
    for (let s = 0; s < ex.sets; s++) {
      entries.push({
        exerciseId: ex.exerciseId,
        setIndex: s,
        weightKg: ex.weightKg ? Math.round((base + sessionIdx * 1.25 + exIdx * 0.5) / 2.5) * 2.5 : 0,
        reps: Math.max(repsNum - (s === ex.sets - 1 ? 1 : 0), 4),
        doneAt: iso(date, 18 + Math.floor((exIdx * ex.sets + s) / 12), (exIdx * 5 + s * 2) % 60)
      });
    }
  });
  return entries;
};

const mkSession = (
  id: string,
  userId: string,
  planId: string,
  dayId: string,
  daysBack: number,
  sessionIdx: number,
  entries: SetEntry[]
): WorkoutSession => {
  const start = iso(daysAgo(daysBack), 18, 10);
  const durationSec = 3200 + (sessionIdx % 4) * 420;
  return {
    id,
    userId,
    planId,
    dayId,
    startedAt: start,
    finishedAt: new Date(new Date(start).getTime() + durationSec * 1000).toISOString(),
    status: 'completed',
    entries,
    durationSec
  };
};

const arashSessions: WorkoutSession[] = [];
const dayCycle = ['pd-push', 'pd-pull', 'pd-legs', 'pd-full'];
for (let i = 0; i < 18; i++) {
  const dayId = dayCycle[i % 4];
  const back = i * 3 + 1;
  arashSessions.push(
    mkSession(`ws-arash-${i}`, 'u-member-1', 'wp-arash-1', dayId, back, 17 - i, mkEntries(dayId, 17 - i, daysAgo(back)))
  );
}

const otherSessions: WorkoutSession[] = [];
const otherData: { uid: string; count: number; gap: number; weight: number; exId: string; day: string }[] = [
  { uid: 'u-member-2', count: 9, gap: 4, weight: 45, exId: 'ex-leg-press', day: 'd1' },
  { uid: 'u-member-3', count: 14, gap: 3, weight: 95, exId: 'ex-bench-press', day: 'd1' },
  { uid: 'u-member-4', count: 6, gap: 6, weight: 30, exId: 'ex-lat-pulldown', day: 'd1' },
  { uid: 'u-member-5', count: 4, gap: 8, weight: 50, exId: 'ex-chest-press-machine', day: 'd1' },
  { uid: 'u-member-6', count: 11, gap: 4, weight: 55, exId: 'ex-leg-press', day: 'd1' },
  { uid: 'u-member-7', count: 8, gap: 5, weight: 65, exId: 'ex-barbell-row', day: 'd1' },
  { uid: 'u-member-8', count: 5, gap: 6, weight: 25, exId: 'ex-lateral-raise', day: 'd1' },
  { uid: 'u-member-9', count: 3, gap: 9, weight: 40, exId: 'ex-leg-press', day: 'd1' },
  { uid: 'u-member-10', count: 12, gap: 3, weight: 70, exId: 'ex-back-squat', day: 'd1' }
];
otherData.forEach((row) => {
  for (let i = 0; i < row.count; i++) {
    const back = i * row.gap + 1 + (row.uid === 'u-member-9' ? 18 : 0);
    const entries: SetEntry[] = [0, 1, 2].flatMap((ex) =>
      [0, 1, 2].map((s) => ({
        exerciseId: ex === 0 ? row.exId : ex === 1 ? 'ex-plank' : 'ex-treadmill-run',
        setIndex: s,
        weightKg: ex === 0 ? row.weight + i * 1.5 : 0,
        reps: ex === 2 ? 0 : 10 + s,
        doneAt: iso(daysAgo(back), 18, 15 + s)
      }))
    );
    otherSessions.push(
      mkSession(`ws-${row.uid}-${i}`, row.uid, 'wp-demo', row.day, back, i, entries)
    );
  }
});

export const seedSessions: WorkoutSession[] = [...arashSessions, ...otherSessions];

/* --------------------------- Food logs --------------------------- */

const mkLog = (
  id: string,
  userId: string,
  back: number,
  mealType: FoodLog['mealType'],
  foodId: string,
  grams: number
): FoodLog => {
  const food = seedFoods.find((f) => f.id === foodId)!;
  const factor = grams / 100;
  return {
    id,
    userId,
    date: dayKey(daysAgo(back)),
    mealType,
    nameFa: food.nameFa,
    nameEn: food.nameEn,
    grams,
    kcal: Math.round(food.kcal * factor),
    protein: Math.round(food.protein * factor * 10) / 10,
    carbs: Math.round(food.carbs * factor * 10) / 10,
    fat: Math.round(food.fat * factor * 10) / 10,
    source: 'plan',
    createdAt: dateOnly(daysAgo(back), 13)
  };
};

const foodPlanTemplate: { meal: FoodLog['mealType']; items: [string, number][] }[] = [
  { meal: 'breakfast', items: [['food-oats', 80], ['food-milk', 250], ['food-banana', 120], ['food-honey', 20]] },
  { meal: 'lunch', items: [['food-rice', 300], ['food-chicken', 200], ['food-yogurt', 150], ['food-cucumber', 100], ['food-olive-oil', 5]] },
  { meal: 'snack', items: [['food-whey', 30], ['food-dates', 40], ['food-walnut', 20]] },
  { meal: 'dinner', items: [['food-koobideh', 150], ['food-sangak', 80], ['food-lettuce', 100], ['food-tomato', 100], ['food-yogurt', 100]] }
];

const mealLogs: FoodLog[] = [];
for (let back = 1; back <= 6; back++) {
  foodPlanTemplate.forEach((tpl, mIdx) => {
    tpl.items.forEach(([foodId, grams], iIdx) => {
      mealLogs.push(mkLog(`fl-arash-${back}-${mIdx}-${iIdx}`, 'u-member-1', back, tpl.meal, foodId, grams));
    });
  });
}
mealLogs.push(mkLog('fl-arash-today-b', 'u-member-1', 0, 'breakfast', 'food-oats', 80));
mealLogs.push(mkLog('fl-arash-today-b2', 'u-member-1', 0, 'breakfast', 'food-egg', 100));

export const seedFoodLogs: FoodLog[] = mealLogs;

/* --------------------------- Measurements --------------------------- */

const weights = [78.0, 78.4, 78.9, 79.3, 79.8, 80.2, 80.7, 81.1, 81.6, 82.0];
export const seedMeasurements: BodyMeasurement[] = weights.map((w, i) => ({
  id: `bm-${i}`,
  userId: 'u-member-1',
  date: dayKey(daysAgo((9 - i) * 7 + 1)),
  weightKg: w,
  bodyFat: Math.round((18.4 - i * 0.18) * 10) / 10,
  waist: 88 - i * 0.3,
  chest: 103 + i * 0.25,
  arm: 36 + i * 0.15,
  thigh: 58 + i * 0.12
}));

seedMeasurements.push(
  { id: 'bm-s2-1', userId: 'u-member-2', date: dayKey(daysAgo(60)), weightKg: 73.5, bodyFat: 31 },
  { id: 'bm-s2-2', userId: 'u-member-2', date: dayKey(daysAgo(30)), weightKg: 72.2, bodyFat: 30.1 },
  { id: 'bm-s2-3', userId: 'u-member-2', date: dayKey(daysAgo(2)), weightKg: 71, bodyFat: 29.4 },
  { id: 'bm-p3-1', userId: 'u-member-3', date: dayKey(daysAgo(28)), weightKg: 87, bodyFat: 15 },
  { id: 'bm-p3-2', userId: 'u-member-3', date: dayKey(daysAgo(1)), weightKg: 88, bodyFat: 14.6 }
);

/* --------------------------- Recovery --------------------------- */

export const seedRecovery: RecoveryLog[] = Array.from({ length: 10 }, (_, i) => {
  const back = 10 - i;
  return {
    id: `rl-${i}`,
    userId: 'u-member-1',
    date: dayKey(daysAgo(back)),
    sleepHours: [6.5, 7, 7.5, 8, 6, 7, 7.5, 8, 7, 6.5][i],
    sleepQuality: [3, 3, 4, 5, 2, 3, 4, 5, 4, 3][i],
    energy: [3, 4, 4, 5, 2, 3, 4, 4, 3, 3][i],
    soreness: [3, 2, 2, 1, 4, 3, 2, 1, 2, 3][i],
    stress: [2, 2, 1, 1, 4, 3, 2, 1, 2, 3][i],
    note: i === 4 ? 'خواب کم و خستگی زیاد' : undefined
  };
});

/* --------------------------- Community --------------------------- */

const comment = (id: string, userId: string, text: string, back: number): Comment => ({
  id,
  userId,
  text,
  createdAt: iso(daysAgo(back), 20)
});

export const seedPosts: Post[] = [
  {
    id: 'post-1',
    userId: 'u-member-1',
    textFa: 'امروز رکورد پرس سینه را با ۷۵ کیلو شکستم! 💪 از برنامه هوشمند و تیپ‌های مربی صوتی خیلی کمک گرفتم.',
    textEn: 'Broke my bench press record at 75 kg today! The smart plan and voice coach tips really helped.',
    kind: 'achievement',
    likes: ['u-member-2', 'u-member-3', 'u-member-6', 'u-coach-1', 'u-member-8'],
    comments: [comment('c-1', 'u-coach-1', 'آفرین آرش! فرم عالی بود، هفته بعد ۸۰ را امتحان می‌کنیم.', 2), comment('c-2', 'u-member-3', 'عدد خیلی خوبیه، تبریک!', 1)],
    createdAt: iso(daysAgo(2), 21)
  },
  {
    id: 'post-2',
    userId: 'u-member-2',
    textFa: 'هفته اول برنامه چربی‌سوزی تمام شد. ۱.۵ کیلو کم کردم و انرژی‌ام خیلی بهتر شده.',
    textEn: 'First week of my fat-loss plan done. Down 1.5 kg and feeling much more energetic.',
    kind: 'progress',
    likes: ['u-member-1', 'u-member-6', 'u-coach-2'],
    comments: [],
    createdAt: iso(daysAgo(3), 19)
  },
  {
    id: 'post-3',
    userId: 'u-member-4',
    textFa: 'جلسه پیلاتس اختصاصی امروز فوق‌العاده بود. کمرم بعد از مدت‌ها سبک شده.',
    textEn: 'My private Pilates session was amazing today. My back feels lighter than it has in months.',
    kind: 'general',
    likes: ['u-member-8', 'u-coach-2'],
    comments: [comment('c-3', 'u-coach-2', 'خوشحالم که تأثیر داشته، حرکات کششی را در خانه هم ادامه بده.', 1)],
    createdAt: iso(daysAgo(4), 12)
  },
  {
    id: 'post-4',
    userId: 'u-coach-1',
    textFa: 'چالش هفتگی «۵ جلسه تمرین» شروع شد. هر کسی کاملش کند نشان ویژه می‌گیرد. موفق باشید!',
    textEn: 'The “5 workouts” weekly challenge is live. Complete it for a special badge. Good luck!',
    kind: 'general',
    likes: ['u-member-1', 'u-member-2', 'u-member-3', 'u-member-5'],
    comments: [],
    createdAt: iso(daysAgo(5), 9)
  },
  {
    id: 'post-5',
    userId: 'u-member-6',
    textFa: 'برای اولین بار ۲۰ دقیقه پیوسته روی الپتیکال زدم. قدم کوچک ولی برای من بزرگ بود.',
    textEn: 'First time doing 20 straight minutes on the elliptical. A small step that felt big for me.',
    kind: 'progress',
    likes: ['u-member-1', 'u-member-2', 'u-coach-2'],
    comments: [comment('c-4', 'u-member-1', 'عالیه! ادامه بده.', 1)],
    createdAt: iso(daysAgo(6), 20)
  },
  {
    id: 'post-6',
    userId: 'u-member-3',
    textFa: 'برنامه ۵ روزه قدرت آماده است، منتظر تأیید مربی هستم. اسکوات ۳ روز قبل ۱۲۵ کیلو رفت!',
    textEn: 'My 5-day strength block is ready for coach review. Hit a 125 kg squat three days ago!',
    kind: 'achievement',
    likes: ['u-member-1', 'u-coach-1'],
    comments: [],
    createdAt: iso(daysAgo(1), 22)
  }
];

/* --------------------------- Challenges --------------------------- */

export const seedChallenges: Challenge[] = [
  {
    id: 'ch-weekly',
    titleFa: 'چالش ۵ جلسه در هفته',
    titleEn: '5 Workouts This Week',
    descFa: 'این هفته پنج جلسه تمرین کامل ثبت کنید و نشان استمرار بگیرید.',
    descEn: 'Log five completed workouts this week and earn the consistency badge.',
    metric: 'sessions',
    target: 5,
    unitFa: 'جلسه',
    unitEn: 'sessions',
    startAt: iso(daysAgo(3), 0),
    endAt: iso(daysAgo(-4), 23),
    participants: ['u-member-1', 'u-member-2', 'u-member-3', 'u-member-4', 'u-member-5', 'u-member-6']
  },
  {
    id: 'ch-monthly',
    titleFa: 'چالش ۵۰ تن حجم',
    titleEn: '50-Ton Volume Challenge',
    descFa: 'در یک ماه ۵۰٬۰۰۰ کیلوگرم حجم تمرین ثبت کنید.',
    descEn: 'Log 50,000 kg of total training volume in one month.',
    metric: 'volume',
    target: 50000,
    unitFa: 'کیلوگرم',
    unitEn: 'kg',
    startAt: iso(daysAgo(20), 0),
    endAt: iso(daysAgo(-10), 23),
    participants: ['u-member-1', 'u-member-3', 'u-member-7', 'u-member-10']
  }
];

export const seedUserAchievements: UserAchievement[] = [
  { userId: 'u-member-1', achievementId: 'ach-first-workout', earnedAt: iso(daysAgo(230), 19) },
  { userId: 'u-member-1', achievementId: 'ach-streak-7', earnedAt: iso(daysAgo(120), 20) },
  { userId: 'u-member-1', achievementId: 'ach-volume-10', earnedAt: iso(daysAgo(45), 21) },
  { userId: 'u-member-1', achievementId: 'ach-nutrition-week', earnedAt: iso(daysAgo(20), 21) },
  { userId: 'u-member-2', achievementId: 'ach-first-workout', earnedAt: iso(daysAgo(170), 19) },
  { userId: 'u-member-2', achievementId: 'ach-streak-7', earnedAt: iso(daysAgo(40), 19) },
  { userId: 'u-member-3', achievementId: 'ach-first-workout', earnedAt: iso(daysAgo(140), 19) },
  { userId: 'u-member-3', achievementId: 'ach-volume-10', earnedAt: iso(daysAgo(30), 19) },
  { userId: 'u-member-3', achievementId: 'ach-pr-hunter', earnedAt: iso(daysAgo(8), 19) },
  { userId: 'u-member-6', achievementId: 'ach-first-workout', earnedAt: iso(daysAgo(100), 19) },
  { userId: 'u-member-10', achievementId: 'ach-pr-hunter', earnedAt: iso(daysAgo(15), 19) }
];

/* --------------------------- Attendance --------------------------- */

export const seedAttendance: Attendance[] = [];
memberIds.forEach((uid, mi) => {
  const total = uid === 'u-member-9' ? 4 : 12 + (mi % 6);
  for (let i = 0; i < total; i++) {
    const back = uid === 'u-member-9' ? 20 + i * 4 : i * 2 + (mi % 3);
    if (back > 30) continue;
    seedAttendance.push({
      id: `att-${uid}-${i}`,
      userId: uid,
      at: iso(daysAgo(back), 17, 25),
      source: i % 5 === 0 ? 'gate' : 'manual'
    });
  }
});
seedAttendance.push({ id: 'att-today', userId: 'u-member-1', at: iso(daysAgo(0), 8, 40), source: 'gate' });

/* --------------------------- Payments & expenses --------------------------- */

const methodCycle: Payment['method'][] = ['card', 'online', 'cash'];
export const seedPayments: Payment[] = [];
seedMemberships.forEach((m, i) => {
  const plan = seedPlans.find((p) => p.id === m.planId)!;
  seedPayments.push({
    id: `pay-mem-${i}`,
    userId: m.userId,
    type: 'membership',
    titleFa: `اشتراک ${plan.nameFa}`,
    amount: m.price,
    paidAt: m.startAt,
    method: methodCycle[i % 3],
    status: 'paid',
    invoiceNo: `KV-${1400 + i}`
  });
});

let payCounter = 100;
seedPayments.push(
  {
    id: 'pay-locker-1',
    userId: 'u-member-1',
    type: 'other',
    titleFa: 'کمد خصوصی دائمی L-01',
    amount: 2000000,
    paidAt: iso(daysAgo(90), 11),
    method: 'card',
    status: 'paid',
    invoiceNo: 'KV-LK-1'
  },
  {
    id: 'pay-locker-2',
    userId: 'u-member-3',
    type: 'other',
    titleFa: 'کمد خصوصی دائمی L-03',
    amount: 2000000,
    paidAt: iso(daysAgo(45), 11),
    method: 'online',
    status: 'paid',
    invoiceNo: 'KV-LK-2'
  }
);
for (let month = 0; month < 6; month++) {
  memberIds.forEach((uid, mi) => {
    if ((mi + month) % 3 === 0 && month > 0) {
      seedPayments.push({
        id: `pay-x-${month}-${mi}`,
        userId: uid,
        type: mi % 4 === 0 ? 'coach' : 'shop',
        titleFa: mi % 4 === 0 ? 'جلسه مربی خصوصی' : 'مکمل و پوشاک',
        amount: mi % 4 === 0 ? 1200000 : 850000 + mi * 50000,
        paidAt: iso(daysAgo(month * 30 + mi + 1), 16),
        method: methodCycle[(mi + month) % 3],
        status: 'paid',
        invoiceNo: `KV-${payCounter++}`
      });
    }
  });
}

const monthlyExpense = (
  titleFa: string,
  category: Expense['category'],
  amount: number,
  back: number
): Expense => ({ id: `exp-${category}-${back}`, titleFa, category, amount, date: iso(daysAgo(back), 12) });

export const seedExpenses: Expense[] = [];
for (let month = 0; month < 6; month++) {
  const back = month * 30 + 5;
  seedExpenses.push(monthlyExpense('اجاره سالن', 'rent', 120000000, back));
  seedExpenses.push(monthlyExpense('حقوق کارکنان', 'salary', 185000000, back));
  seedExpenses.push(monthlyExpense('قبوض و انرژی', 'utilities', 24000000 + month * 1500000, back));
  seedExpenses.push(monthlyExpense('تبلیغات و بازاریابی', 'marketing', 18000000, back));
  if (month % 2 === 0) seedExpenses.push(monthlyExpense('تعمیر و نگهداری تجهیزات', 'equipment', 35000000, back));
}

/* --------------------------- CRM --------------------------- */

export const seedCampaigns: Campaign[] = [
  {
    id: 'camp-1',
    nameFa: 'کمپین بازگشت اعضای غیرفعال',
    segment: 'inactive',
    audience: ['u-member-9', 'u-member-7'],
    createdAt: iso(daysAgo(12), 11),
    returnedUserIds: ['u-member-7'],
    messageFa: 'دلمان برایت تنگ شده! یک جلسه تمرین با مربی هدیه بگیر و دوباره شروع کن.'
  }
];

/* --------------------------- Coach feedback --------------------------- */

export const seedFeedback: CoachFeedback[] = [
  { id: 'cf-1', coachId: 'u-coach-1', memberId: 'u-member-1', textFa: 'پیشرفت پرس سینه عالی است. روی کنترل فاز منفی تمرکز کن.', at: iso(daysAgo(5), 20), kind: 'performance' },
  { id: 'cf-2', coachId: 'u-coach-1', memberId: 'u-member-1', textFa: 'خواب این هفته کمتر بود؛ شدت پا را کمی مدیریت کن.', at: iso(daysAgo(2), 9), kind: 'general' },
  { id: 'cf-3', coachId: 'u-coach-2', memberId: 'u-member-2', textFa: 'پایبندی تغذیه‌ات خوب است. کربوهیدرات روز تمرین را کمی بیشتر کن.', at: iso(daysAgo(4), 18), kind: 'nutrition' }
];

/* --------------------------- Notifications --------------------------- */

export const seedNotifications: AppNotification[] = [
  { id: 'ntf-1', userId: 'u-member-1', titleFa: 'تمرین امروز آماده است', titleEn: "Today's workout is ready", bodyFa: 'برنامه سینه و سرشانه منتظر شماست.', bodyEn: 'Your chest and shoulders session is waiting.', kind: 'workout', read: false, createdAt: iso(daysAgo(0), 7, 30), channel: 'in_app' },
  { id: 'ntf-2', userId: 'u-member-1', titleFa: 'یادآوری تغذیه', titleEn: 'Nutrition reminder', bodyFa: 'میان‌وعده امروز را ثبت کنید.', bodyEn: 'Log your afternoon snack.', kind: 'nutrition', read: false, createdAt: iso(daysAgo(0), 12), channel: 'in_app' },
  { id: 'ntf-3', userId: 'u-member-1', titleFa: 'رزرو خدمات', titleEn: 'Service booking', bodyFa: 'رزرو ماساژ ورزشی شما تأیید شد.', bodyEn: 'Your sports massage booking is confirmed.', kind: 'service', read: true, createdAt: iso(daysAgo(1), 18), channel: 'in_app' },
  { id: 'ntf-4', userId: 'u-member-1', titleFa: 'دستاورد جدید', titleEn: 'New achievement', bodyFa: 'نشان «تغذیه منظم» را کسب کردید.', bodyEn: 'You earned the “Nutrition Pro” badge.', kind: 'achievement', read: true, createdAt: iso(daysAgo(20), 21), channel: 'in_app' },
  { id: 'ntf-5', userId: 'u-member-1', titleFa: 'پیام مربی', titleEn: 'Coach message', bodyFa: 'رضا مرادی برای شما بازخورد جدید ثبت کرد.', bodyEn: 'Reza Moradi left you new feedback.', kind: 'community', read: false, createdAt: iso(daysAgo(2), 9), channel: 'in_app' },
  { id: 'ntf-6', userId: 'all', titleFa: 'به K1 GYM SPORT خوش آمدید', titleEn: 'Welcome to K1 GYM SPORT', bodyFa: 'پلتفرم هوشمند باشگاه کیوان صدرا فعال شد.', bodyEn: 'The smart platform of Keivan Sadra is live.', kind: 'system', read: false, createdAt: iso(daysAgo(10), 9), channel: 'in_app' },
  { id: 'ntf-7', userId: 'u-admin', titleFa: 'اشتراک در آستانه انقضا', titleEn: 'Membership expiring', bodyFa: 'امیر توکلی و پریسا نادری در آستانه تمدید هستند.', bodyEn: 'Amir Tavakoli and Parisa Naderi are nearing renewal.', kind: 'membership', read: false, createdAt: iso(daysAgo(0), 8), channel: 'in_app' },
  { id: 'ntf-8', userId: 'u-admin', titleFa: 'گزارش مالی ماهانه آماده است', titleEn: 'Monthly financial report ready', bodyFa: 'گزارش درآمد و هزینه ماه گذشته آماده دانلود است.', bodyEn: 'Last month’s revenue and expense report is ready.', kind: 'system', read: true, createdAt: iso(daysAgo(3), 10), channel: 'in_app' }
];

export const seedNotificationPrefs: Record<string, NotificationPrefs> = {};
seedUsers.forEach((u) => {
  seedNotificationPrefs[u.id] = {
    workout: true,
    nutrition: true,
    services: true,
    expiry: true,
    community: u.role === 'member',
    email: u.role !== 'member',
    sms: false,
    push: true
  };
});

/* --------------------------- AI usage --------------------------- */

export const seedAiUsage: AiUsageLog[] = Array.from({ length: 36 }, (_, i) => {
  const agent = seedAgents[i % (seedAgents.length - 1)];
  const ok = i !== 9 && i !== 23;
  return {
    id: `usage-${i}`,
    agentId: agent.id,
    userId: i % 3 === 0 ? 'u-member-1' : i % 3 === 1 ? 'u-member-2' : 'u-member-3',
    at: iso(daysAgo(Math.floor(i / 4)), 10 + (i % 9), (i * 7) % 60),
    tokensIn: 0,
    tokensOut: 0,
    costUsd: 0,
    ms: 320 + ((i * 137) % 950),
    ok,
    provider: 'local',
    error: ok ? undefined : 'Schema validation failed (demo)'
  };
});

seedAgents.forEach((a) => {
  const logs = seedAiUsage.filter((l) => l.agentId === a.id);
  a.stats = {
    runs: logs.length,
    errors: logs.filter((l) => !l.ok).length,
    avgMs: logs.length ? Math.round(logs.reduce((s, l) => s + l.ms, 0) / logs.length) : 0
  };
  a.lastRunAt = logs[0]?.at;
});

/* --------------------------- Conversations --------------------------- */

export const seedConversations: Database['conversations'] = [
  {
    id: 'conv-1',
    userId: 'u-member-1',
    agentCode: 'fitness_trainer',
    titleFa: 'برنامه این هفته',
    updatedAt: iso(daysAgo(1), 21),
    messages: [
      { role: 'assistant', content: 'سلام آرش! برنامه فعال تو ۴ روزه است و این هفته روی سینه و پشت تمرکز داریم. برای شدت یا جایگزینی حرکات سؤالی داری؟', at: iso(daysAgo(1), 21), agentCode: 'fitness_trainer' },
      { role: 'user', content: 'برای پرس سینه امروز چه وزنه‌ای پیشنهاد می‌کنی؟', at: iso(daysAgo(1), 21), agentCode: 'fitness_trainer' },
      { role: 'assistant', content: 'بر اساس آخرین جلسه (۶۰ کیلو × ۸) و روند صعودی تو، امروز ۶۲.۵ کیلو برای ست اول پیشنهاد می‌شود. اگر فرم پایدار بود، ست آخر را ۶۵ برو و تکرار را به ۶ تا ۸ کنترل کن.', at: iso(daysAgo(1), 21), agentCode: 'fitness_trainer' }
    ]
  }
];

/* --------------------------- Audit --------------------------- */

export const seedAudit: AuditLog[] = [
  { id: 'audit-1', at: iso(daysAgo(35), 9), actorId: 'agent-fitness', action: 'create', entity: 'workout_plan', detail: 'برنامه ۴ روزه حجم و قدرت ایجاد شد' },
  { id: 'audit-2', at: iso(daysAgo(34), 18), actorId: 'u-coach-1', action: 'approve', entity: 'workout_plan', detail: 'برنامه آرش کیانی تأیید و فعال شد' },
  { id: 'audit-3', at: iso(daysAgo(12), 11), actorId: 'u-admin', action: 'send', entity: 'campaign', detail: 'کمپین بازگشت برای ۲ عضو ارسال شد' },
  { id: 'audit-4', at: iso(daysAgo(5), 12), actorId: 'u-reception', action: 'checkin', entity: 'attendance', detail: 'حضور آرش کیانی ثبت شد' },
  { id: 'audit-5', at: iso(daysAgo(1), 20), actorId: 'u-admin', action: 'update', entity: 'system_settings', detail: 'تنظیمات اعلان‌ها بررسی شد' }
];

/* --------------------------- Database --------------------------- */

const promptVersions: Record<string, { version: number; prompt: string; at: string }[]> = {};
seedAgents.forEach((a) => {
  promptVersions[a.id] = [{ version: a.promptVersion, prompt: a.systemPrompt, at: iso(daysAgo(30), 9) }];
});

export function buildSeedDatabase(): Database {
  return {
    users: seedUsers,
    athleteProfiles: seedProfiles,
    membershipPlans: seedPlans,
    memberships: seedMemberships,
    membershipPurchases: seedMembershipPurchases,
    membershipTransactions: seedMembershipTransactions,
    vipPackages: seedVipPackages,
    vipPurchases: seedVipPurchases,
    lockerUnits: seedLockerUnits,
    lockerAssignments: seedLockerAssignments,
    pricingHistory: seedPricingHistory,
    exercises: seedExercises,
    plans: seedPlansData,
    sessions: seedSessions,
    foods: seedFoods,
    nutritionPlans: [
      {
        id: 'np-arash-1',
        userId: 'u-member-1',
        kcal: 2850,
        protein: 180,
        carbs: 330,
        fat: 80,
        status: 'active',
        createdBy: 'ai',
        createdAt: iso(daysAgo(20), 10),
        dietitianNoteFa: 'پروتئین را در چهار وعده تقسیم کن. قبل از تمرین کربوهیدرات کافی داشته باش.',
        meals: [
          { id: 'meal-b', titleFa: 'صبحانه', titleEn: 'Breakfast', time: '07:30', items: [{ foodId: 'food-oats', grams: 80 }, { foodId: 'food-milk', grams: 250 }, { foodId: 'food-banana', grams: 120 }, { foodId: 'food-honey', grams: 20 }] },
          { id: 'meal-l', titleFa: 'ناهار', titleEn: 'Lunch', time: '13:30', items: [{ foodId: 'food-rice', grams: 300 }, { foodId: 'food-chicken', grams: 200 }, { foodId: 'food-yogurt', grams: 150 }, { foodId: 'food-cucumber', grams: 100 }, { foodId: 'food-olive-oil', grams: 5 }] },
          { id: 'meal-s', titleFa: 'میان‌وعده', titleEn: 'Snack', time: '17:00', items: [{ foodId: 'food-whey', grams: 30 }, { foodId: 'food-dates', grams: 40 }, { foodId: 'food-walnut', grams: 20 }] },
          { id: 'meal-d', titleFa: 'شام', titleEn: 'Dinner', time: '20:30', items: [{ foodId: 'food-koobideh', grams: 150 }, { foodId: 'food-sangak', grams: 80 }, { foodId: 'food-lettuce', grams: 100 }, { foodId: 'food-tomato', grams: 100 }, { foodId: 'food-yogurt', grams: 100 }] }
        ]
      }
    ],
    foodLogs: seedFoodLogs,
    foodAnalyses: [],
    measurements: seedMeasurements,
    progressPhotos: [],
    recoveryLogs: seedRecovery,
    waterLogs: [
      { id: 'wl-1', userId: 'u-member-1', date: dayKey(daysAgo(2)), cups: 6 },
      { id: 'wl-2', userId: 'u-member-1', date: dayKey(daysAgo(1)), cups: 5 },
      { id: 'wl-3', userId: 'u-member-1', date: dayKey(daysAgo(0)), cups: 2 }
    ],
    posts: seedPosts,
    challenges: seedChallenges,
    achievements: seedAchievements,
    userAchievements: seedUserAchievements,
    spaces: seedSpaces,
    specialists: seedSpecialists,
    services: seedServices,
    reservations: seedReservations,
    menuItems: seedMenuItems,
    foodOrders: seedFoodOrders,
    walletCredits: [...seedWalletCredits, ...seedVipCredits],
    walletTransactions: seedWalletTransactions,
    attendanceEvents: seedAttendanceEvents,
    sessionConsumptions: [],
    gymLocation: seedGymLocation,
    coupons: seedCoupons,
    blogPosts: seedBlogPosts,
    photoBooth: seedPhotoBooth,
    theme: seedTheme,
    attendance: seedAttendance,
    payments: seedPayments,
    expenses: seedExpenses,
    campaigns: seedCampaigns,
    notifications: seedNotifications,
    notificationPrefs: seedNotificationPrefs,
    agents: seedAgents,
    aiUsage: seedAiUsage,
    conversations: seedConversations,
    knowledge: seedKnowledge,
    automationLogs: [],
    equipment: seedEquipment,
    coachFeedback: seedFeedback,
    auditLogs: seedAudit,
    promptVersions,
    settings: {
      clubNameFa: 'مجموعه ورزشی کیوان صدرا',
      clubNameEn: 'Keivan Sadra Sports Complex',
      sloganFa: 'بدن تو. هدف تو. مربی هوش مصنوعی تو.',
      sloganEn: 'Your Body. Your Goals. Your AI Coach.',
      phone: '09173390032',
      instagram: 'k1.gym.sport',
      addressFa: 'شیراز، صدرا، گرین لند — مجموعه ورزشی کیوان',
      addressEn: 'Sadra, Green Land, Shiraz — Keivan Sports Complex',
      hoursFa: 'شنبه تا چهارشنبه ۶ صبح تا ۱۲ شب • پنجشنبه ۶ صبح تا ۱۲ شب',
      hoursEn: 'Sat–Wed 6 AM – 12 AM • Thu 6 AM – 12 AM',
      mapUrl:
        'https://www.google.com/maps/place/%D9%85%D8%AC%D9%85%D9%88%D8%B9%D9%87+%D9%88%D8%B1%D8%B2%D8%B4%DB%8C+%DA%A9%DB%8C%D9%88%D8%A7%D9%86/@29.7938922,52.4895909,17z',
      aiProvider: 'local',
      n8nConfigured: Boolean(import.meta.env.VITE_N8N_BASE_URL),
      openaiConfigured: Boolean(import.meta.env.VITE_OPENAI_CONFIGURED),
      notificationEmail: false,
      notificationSms: false,
      maintenanceMode: false,
      dataRetentionDays: 365,
      vipValidityDays: null,
      lockerPrice: 2000000,
      lockerRefundAllowed: false,
      lockerTransferAllowed: true,
      lockerCancellationNoteFa:
        'اجاره کمد دائمی است و مبلغ آن قابل بازگشت نیست؛ انتقال کمد با تأیید مدیریت امکان‌پذیر است.'
    },
    currentUserId: null
  };
}

export { seedAchievements };
