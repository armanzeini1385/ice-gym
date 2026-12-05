export type Role =
  | 'super_admin'
  | 'admin'
  | 'manager'
  | 'coach'
  | 'nutritionist'
  | 'receptionist'
  | 'chef'
  | 'specialist'
  | 'member';

export type SpaceCategory =
  | 'gym_men'
  | 'gym_women'
  | 'functional'
  | 'pilates'
  | 'pool'
  | 'snow'
  | 'sauna'
  | 'massage'
  | 'salon'
  | 'carwash'
  | 'recovery'
  | 'cafe';

export type ServiceCategory =
  | 'training'
  | 'pool'
  | 'snow'
  | 'massage'
  | 'salon'
  | 'carwash'
  | 'spa'
  | 'recovery'
  | 'food';

export type CouponScope = ServiceCategory | 'membership';

export interface ClubSpace {
  id: string;
  slug: string;
  nameFa: string;
  nameEn: string;
  category: SpaceCategory;
  summaryFa: string;
  summaryEn: string;
  descriptionFa: string;
  descriptionEn: string;
  images: string[];
  hoursFa: string;
  hoursEn: string;
  capacity: number;
  amenitiesFa: string[];
  amenitiesEn: string[];
  rulesFa: string[];
  rulesEn: string[];
  specialistId?: string;
  basePrice: number;
  occupancy: 'low' | 'medium' | 'high';
  accessFa: string;
  accessEn: string;
  active: boolean;
  order: number;
}

export interface Specialist {
  id: string;
  userId?: string;
  nameFa: string;
  nameEn: string;
  titleFa: string;
  titleEn: string;
  spaceIds: string[];
  specialtiesFa: string[];
  specialtiesEn: string[];
  rating: number;
  bioFa: string;
  bioEn: string;
}

export interface ServiceOffering {
  id: string;
  slug: string;
  nameFa: string;
  nameEn: string;
  spaceId: string;
  category: ServiceCategory;
  descriptionFa: string;
  descriptionEn: string;
  durations: number[];
  price: number;
  specialistIds: string[];
  capacity: number;
  slotMinutes: number;
  prepMinutes: number;
  active: boolean;
  requiresConsent?: boolean;
  contraindicationsFa?: string[];
  contraindicationsEn?: string[];
  meta?: { lanes?: number; waterTempC?: number; waterQuality?: string; packages?: string[] };
}

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'waitlisted';

export interface Reservation {
  id: string;
  code: string;
  userId: string;
  serviceId: string;
  spaceId: string;
  specialistId?: string;
  date: string;
  startTime: string;
  durationMin: number;
  status: ReservationStatus;
  stage?: string;
  note?: string;
  vehicleType?: string;
  consent?: boolean;
  price?: number;
  discountCode?: string;
  discountAmount?: number;
  total?: number;
  createdAt: string;
  updatedAt: string;
  history: { at: string; status: ReservationStatus; actorId: string; note?: string }[];
}

export type MenuCategory =
  | 'pre_workout'
  | 'intra_workout'
  | 'post_workout'
  | 'main'
  | 'diet'
  | 'protein'
  | 'snack'
  | 'drink'
  | 'supplement';

export interface MenuItem {
  id: string;
  nameFa: string;
  nameEn: string;
  descFa: string;
  descEn: string;
  price: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  servingFa: string;
  servingEn: string;
  prepMinutes: number;
  stockDaily: number;
  category: MenuCategory;
  tags: string[];
  image?: string;
  active: boolean;
}

export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'picked_up'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export type DeliveryTiming = 'start' | 'mid' | 'end' | 'after' | 'custom';

export interface FoodOrderItem {
  itemId: string;
  qty: number;
  nameFa: string;
  nameEn: string;
  unitPrice: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodOrder {
  id: string;
  code: string;
  userId: string;
  items: FoodOrderItem[];
  fulfillment: 'dine_in' | 'takeaway';
  timing: DeliveryTiming;
  scheduledAt: string;
  requestedTime?: string;
  status: OrderStatus;
  subtotal: number;
  discountCode?: string;
  discountAmount: number;
  total: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
  acceptedAt?: string;
  readyAt?: string;
}

export type WalletServiceType =
  | 'public_training'
  | 'private_training'
  | 'swimming'
  | 'aqua_therapy'
  | 'snow'
  | 'massage'
  | 'carwash'
  | 'recovery'
  | 'salon_package';

export interface WalletCredit {
  id: string;
  userId: string;
  serviceType: WalletServiceType;
  titleFa: string;
  titleEn: string;
  totalSessions: number;
  startAt: string;
  expiresAt: string;
  status: 'active' | 'expired' | 'frozen';
  source: string;
  rulesFa: string;
  rulesEn: string;
}

export interface WalletTransaction {
  id: string;
  creditId: string;
  userId: string;
  delta: number;
  kind: 'grant' | 'consume' | 'adjust' | 'refund' | 'expire';
  refId?: string;
  noteFa: string;
  noteEn: string;
  actorId: string;
  at: string;
}

export type AttendanceMethod = 'gps' | 'qr' | 'kiosk' | 'manual' | 'reservation' | 'gate';

export interface AttendanceEvent {
  id: string;
  userId: string;
  method: AttendanceMethod;
  at: string;
  verified: boolean;
  reservationId?: string;
  serviceId?: string;
  creditId?: string;
  distanceM?: number;
  noteFa?: string;
  noteEn?: string;
}

export interface SessionConsumption {
  id: string;
  userId: string;
  serviceId: string;
  reservationId?: string;
  creditId: string;
  transactionId: string;
  attendanceId: string;
  at: string;
  idempotencyKey: string;
}

export interface GymLocation {
  lat: number;
  lng: number;
  radiusM: number;
  minAccuracyM: number;
  validMinutes: number;
  cooldownMinutes: number;
}

export interface CouponUsage {
  userId: string;
  refId: string;
  amount: number;
  at: string;
}

export interface Coupon {
  id: string;
  code: string;
  kind: 'percentage' | 'fixed';
  value: number;
  minAmount: number;
  maxDiscount?: number;
  startsAt: string;
  endsAt: string;
  totalLimit?: number;
  perUserLimit: number;
  scopes: CouponScope[];
  active: boolean;
  descriptionFa: string;
  descriptionEn: string;
  usages: CouponUsage[];
}

export interface BlogPost {
  id: string;
  slug: string;
  titleFa: string;
  titleEn: string;
  excerptFa: string;
  excerptEn: string;
  contentFa: string[];
  contentEn: string[];
  category: 'workout' | 'nutrition' | 'recovery' | 'club' | 'beauty' | 'pool';
  tagsFa: string[];
  tagsEn: string[];
  cover: string;
  authorId: string;
  readingMin: number;
  status: 'draft' | 'published';
  publishedAt?: string;
  updatedAt: string;
  views: number;
}

export interface PhotoBoothSession {
  id: string;
  userId: string;
  at: string;
  filterId: string;
  filterExpiresAt: string;
  consent: boolean;
  dataUrl?: string;
  metrics: { volumeKg: number; sessions: number; streak: number; records: number };
}

export interface ThemeSettings {
  mode: 'dark' | 'light';
  updatedAt: string;
}

export type Locale = 'fa' | 'en';

export type MembershipStatus = 'active' | 'expiring' | 'expired' | 'frozen';

export interface User {
  id: string;
  nameFa: string;
  nameEn: string;
  email: string;
  phone: string;
  role: Role;
  joinedAt: string;
  status: 'active' | 'inactive' | 'suspended';
  coachId?: string;
  membershipId?: string;
  employeeTitleFa?: string;
  employeeTitleEn?: string;
}

export interface AthleteProfile {
  userId: string;
  age: number;
  gender: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  goal: 'fat_loss' | 'muscle_gain' | 'strength' | 'endurance' | 'general';
  experience: 'beginner' | 'intermediate' | 'advanced';
  trainingDays: number;
  availableDays: number[];
  equipment: string[];
  limitations: string[];
  foodPreferences: string[];
  allergies: string[];
  sleepHours: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'high';
  notesFa?: string;
  updatedAt: string;
  history: { at: string; weightKg: number; note: string }[];
}

export type MembershipPlanCategory = 'standard' | 'coach_nutrition';

export interface MembershipPlan {
  id: string;
  nameFa: string;
  nameEn: string;
  category: MembershipPlanCategory;
  sessions: number | null;
  price: number | null;
  durationDays: number;
  featuresFa: string[];
  featuresEn: string[];
  active: boolean;
  popular?: boolean;
  sortOrder: number;
}

export interface Membership {
  id: string;
  userId: string;
  planId: string;
  startAt: string;
  endAt: string;
  price: number;
  paid: boolean;
  status: MembershipStatus;
  sessionsTotal: number | null;
  purchaseId?: string;
}

export interface MembershipPurchase {
  id: string;
  userId: string;
  membershipId: string;
  planId: string;
  planNameFa: string;
  planNameEn: string;
  category: MembershipPlanCategory;
  sessions: number | null;
  listPrice: number;
  discount: number;
  paidAmount: number;
  couponCode?: string;
  purchaseKind: 'new' | 'renewal';
  purchasedAt: string;
  startAt: string;
  endAt: string;
  paymentId: string;
}

export interface MembershipTransaction {
  id: string;
  membershipId: string;
  userId: string;
  delta: number;
  kind: 'grant' | 'consume' | 'adjust' | 'expire' | 'refund';
  refId?: string;
  attendanceId?: string;
  idempotencyKey?: string;
  noteFa: string;
  noteEn: string;
  actorId: string;
  at: string;
}

export type VipCreditService = 'carwash' | 'swimming' | 'massage';

export interface VipPackageItem {
  serviceType: VipCreditService | 'towel';
  sessions: number;
}

export interface VipPackage {
  id: string;
  nameFa: string;
  nameEn: string;
  price: number;
  items: VipPackageItem[];
  active: boolean;
  updatedAt: string;
}

export interface VipPurchase {
  id: string;
  userId: string;
  packageId: string;
  pricePaid: number;
  purchasedAt: string;
  expiresAt: string | null;
  towelDelivered: boolean;
  creditIds: string[];
  paymentId: string;
}

export interface LockerUnit {
  id: string;
  number: string;
  status: 'available' | 'assigned' | 'maintenance';
  active: boolean;
}

export interface LockerAssignment {
  id: string;
  lockerId: string;
  userId: string;
  assignedAt: string;
  endedAt?: string;
  active: boolean;
  pricePaid: number;
  paymentId: string;
  endReasonFa?: string;
}

export interface PricingHistoryEntry {
  id: string;
  planId: string;
  oldPrice: number | null;
  newPrice: number | null;
  at: string;
  actorId: string;
}

export type ExerciseCategory =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'legs'
  | 'abs'
  | 'cardio'
  | 'full_body';

export interface Exercise {
  id: string;
  slug: string;
  nameFa: string;
  nameEn: string;
  category: ExerciseCategory;
  primaryMusclesFa: string[];
  primaryMusclesEn: string[];
  secondaryMusclesFa: string[];
  secondaryMusclesEn: string[];
  level: 'beginner' | 'intermediate' | 'advanced';
  equipment: string[];
  instructionsFa: string[];
  instructionsEn: string[];
  mistakesFa: string[];
  mistakesEn: string[];
  alternatives: string[];
  equipmentSlug?: string;
  image?: string;
}

export interface PlanExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  restSec: number;
  weightKg?: number;
  noteFa?: string;
}

export interface WorkoutDay {
  id: string;
  index: number;
  labelFa: string;
  labelEn: string;
  focusFa: string;
  focusEn: string;
  exercises: PlanExercise[];
}

export type PlanStatus = 'draft' | 'pending_review' | 'approved' | 'active' | 'archived';

export interface WorkoutPlan {
  id: string;
  userId: string;
  titleFa: string;
  titleEn: string;
  goal: AthleteProfile['goal'];
  level: AthleteProfile['experience'];
  days: WorkoutDay[];
  status: PlanStatus;
  createdBy: 'ai' | 'coach';
  creatorId?: string;
  coachNoteFa?: string;
  createdAt: string;
  history: { at: string; action: string; actorId: string }[];
}

export interface SetEntry {
  exerciseId: string;
  setIndex: number;
  weightKg: number;
  reps: number;
  doneAt: string;
}

export interface WorkoutSession {
  id: string;
  userId: string;
  planId: string;
  dayId: string;
  startedAt: string;
  finishedAt?: string;
  status: 'in_progress' | 'completed' | 'abandoned';
  entries: SetEntry[];
  durationSec?: number;
  note?: string;
}

export interface FoodItem {
  id: string;
  nameFa: string;
  nameEn: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  servingFa: string;
  servingEn: string;
  tags: string[];
}

export interface MealItem {
  foodId: string;
  grams: number;
}

export interface Meal {
  id: string;
  titleFa: string;
  titleEn: string;
  time: string;
  items: MealItem[];
}

export interface NutritionPlan {
  id: string;
  userId: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  meals: Meal[];
  status: 'pending_review' | 'approved' | 'active';
  createdBy: 'ai' | 'nutritionist';
  createdAt: string;
  dietitianNoteFa?: string;
}

export interface FoodLog {
  id: string;
  userId: string;
  date: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  nameFa: string;
  nameEn: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  source: 'manual' | 'scanner' | 'plan';
  createdAt: string;
}

export interface FoodAnalysisItem {
  nameFa: string;
  nameEn: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: number;
  matchedFoodId?: string;
}

export interface FoodAnalysis {
  id: string;
  userId: string;
  imageName?: string;
  items: FoodAnalysisItem[];
  status: 'draft' | 'logged';
  createdAt: string;
  provider: 'local' | 'openai' | 'n8n';
  note?: string;
}

export interface BodyMeasurement {
  id: string;
  userId: string;
  date: string;
  weightKg: number;
  bodyFat?: number;
  waist?: number;
  chest?: number;
  arm?: number;
  thigh?: number;
  hip?: number;
}

export interface ProgressPhoto {
  id: string;
  userId: string;
  date: string;
  dataUrl: string;
  note?: string;
}

export interface RecoveryLog {
  id: string;
  userId: string;
  date: string;
  sleepHours: number;
  sleepQuality: number;
  energy: number;
  soreness: number;
  stress: number;
  note?: string;
}

export interface WaterLog {
  id: string;
  userId: string;
  date: string;
  cups: number;
}

export interface Comment {
  id: string;
  userId: string;
  text: string;
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  textFa: string;
  textEn: string;
  kind: 'achievement' | 'progress' | 'general';
  likes: string[];
  comments: Comment[];
  createdAt: string;
  reported?: boolean;
}

export interface Challenge {
  id: string;
  titleFa: string;
  titleEn: string;
  descFa: string;
  descEn: string;
  metric: 'sessions' | 'volume' | 'steps' | 'water';
  target: number;
  unitFa: string;
  unitEn: string;
  startAt: string;
  endAt: string;
  participants: string[];
}

export interface Achievement {
  id: string;
  key: string;
  titleFa: string;
  titleEn: string;
  descFa: string;
  descEn: string;
  icon: string;
}

export interface UserAchievement {
  userId: string;
  achievementId: string;
  earnedAt: string;
}

export interface Attendance {
  id: string;
  userId: string;
  at: string;
  source: 'gate' | 'manual';
}

export interface Payment {
  id: string;
  userId?: string;
  type: 'membership' | 'coach' | 'shop' | 'other';
  titleFa: string;
  amount: number;
  paidAt: string;
  method: 'card' | 'cash' | 'online';
  status: 'paid' | 'pending' | 'refunded';
  invoiceNo: string;
}

export interface Expense {
  id: string;
  titleFa: string;
  category: 'rent' | 'salary' | 'equipment' | 'utilities' | 'marketing' | 'other';
  amount: number;
  date: string;
}

export interface Campaign {
  id: string;
  nameFa: string;
  segment: 'inactive' | 'expiring' | 'declining';
  audience: string[];
  createdAt: string;
  returnedUserIds: string[];
  messageFa: string;
}

export interface NotificationPrefs {
  workout: boolean;
  nutrition: boolean;
  services: boolean;
  expiry: boolean;
  community: boolean;
  email: boolean;
  sms: boolean;
  push: boolean;
}

export interface AppNotification {
  id: string;
  userId: string | 'all';
  titleFa: string;
  titleEn: string;
  bodyFa: string;
  bodyEn: string;
  kind: 'workout' | 'nutrition' | 'service' | 'membership' | 'community' | 'achievement' | 'system';
  read: boolean;
  createdAt: string;
  channel: 'in_app' | 'email' | 'sms' | 'push';
}

export interface AiAgent {
  id: string;
  code: string;
  workflowId: string;
  nameFa: string;
  nameEn: string;
  descFa: string;
  descEn: string;
  model: string;
  enabled: boolean;
  systemPrompt: string;
  promptVersion: number;
  tools: string[];
  timeoutSec: number;
  monthlyLimitUsd: number;
  accessRole: Role[];
  lastRunAt?: string;
  stats: { runs: number; errors: number; avgMs: number };
  icon: string;
}

export interface AiUsageLog {
  id: string;
  agentId: string;
  userId: string;
  at: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  ms: number;
  ok: boolean;
  provider: 'local' | 'n8n' | 'openai';
  error?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  at: string;
  agentCode?: string;
  structured?: unknown;
}

export interface AiConversation {
  id: string;
  userId: string;
  agentCode: string;
  titleFa: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface KnowledgeDoc {
  id: string;
  titleFa: string;
  titleEn: string;
  category: 'exercise' | 'nutrition' | 'club' | 'equipment' | 'faq' | 'training';
  contentFa: string;
  contentEn: string;
  updatedAt: string;
}

export interface AutomationLog {
  id: string;
  workflowId: string;
  name: string;
  at: string;
  status: 'success' | 'error' | 'running';
  ms: number;
  note?: string;
}

export interface Equipment {
  id: string;
  slug: string;
  nameFa: string;
  nameEn: string;
  categoryFa: string;
  categoryEn: string;
  musclesFa: string[];
  musclesEn: string[];
  howFa: string[];
  howEn: string[];
  mistakesFa: string[];
  mistakesEn: string[];
  alternatives: string[];
  image?: string;
}

export interface CoachFeedback {
  id: string;
  coachId: string;
  memberId: string;
  textFa: string;
  at: string;
  kind: 'general' | 'plan' | 'nutrition' | 'performance';
}

export interface AuditLog {
  id: string;
  at: string;
  actorId: string;
  action: string;
  entity: string;
  detail: string;
}

export interface ClubSettings {
  clubNameFa: string;
  clubNameEn: string;
  sloganFa: string;
  sloganEn: string;
  phone: string;
  instagram: string;
  addressFa: string;
  addressEn: string;
  hoursFa: string;
  hoursEn: string;
  mapUrl: string;
  aiProvider: 'local' | 'n8n' | 'openai';
  n8nConfigured: boolean;
  openaiConfigured: boolean;
  notificationEmail: boolean;
  notificationSms: boolean;
  maintenanceMode: boolean;
  dataRetentionDays: number;
  vipValidityDays: number | null;
  lockerPrice: number;
  lockerRefundAllowed: boolean;
  lockerTransferAllowed: boolean;
  lockerCancellationNoteFa: string;
}

export interface Database {
  users: User[];
  athleteProfiles: AthleteProfile[];
  membershipPlans: MembershipPlan[];
  memberships: Membership[];
  membershipPurchases: MembershipPurchase[];
  membershipTransactions: MembershipTransaction[];
  vipPackages: VipPackage[];
  vipPurchases: VipPurchase[];
  lockerUnits: LockerUnit[];
  lockerAssignments: LockerAssignment[];
  pricingHistory: PricingHistoryEntry[];
  exercises: Exercise[];
  plans: WorkoutPlan[];
  sessions: WorkoutSession[];
  foods: FoodItem[];
  nutritionPlans: NutritionPlan[];
  foodLogs: FoodLog[];
  foodAnalyses: FoodAnalysis[];
  measurements: BodyMeasurement[];
  progressPhotos: ProgressPhoto[];
  recoveryLogs: RecoveryLog[];
  waterLogs: WaterLog[];
  posts: Post[];
  challenges: Challenge[];
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  spaces: ClubSpace[];
  specialists: Specialist[];
  services: ServiceOffering[];
  reservations: Reservation[];
  menuItems: MenuItem[];
  foodOrders: FoodOrder[];
  walletCredits: WalletCredit[];
  walletTransactions: WalletTransaction[];
  attendanceEvents: AttendanceEvent[];
  sessionConsumptions: SessionConsumption[];
  gymLocation: GymLocation;
  coupons: Coupon[];
  blogPosts: BlogPost[];
  photoBooth: PhotoBoothSession[];
  theme: ThemeSettings;
  attendance: Attendance[];
  payments: Payment[];
  expenses: Expense[];
  campaigns: Campaign[];
  notifications: AppNotification[];
  notificationPrefs: Record<string, NotificationPrefs>;
  agents: AiAgent[];
  aiUsage: AiUsageLog[];
  conversations: AiConversation[];
  knowledge: KnowledgeDoc[];
  automationLogs: AutomationLog[];
  equipment: Equipment[];
  coachFeedback: CoachFeedback[];
  auditLogs: AuditLog[];
  promptVersions: Record<string, { version: number; prompt: string; at: string }[]>;
  settings: ClubSettings;
  currentUserId: string | null;
}
