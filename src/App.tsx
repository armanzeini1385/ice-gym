import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { DashboardLayout, PublicLayout, RequireAuth } from '@/components/layout';
import { ThemeProvider } from '@/components/theme-provider';
import { PageTransition } from '@/components/page-transition';
import { Toasts } from '@/components/ui';
import { BrandSplash } from '@/components/brand';

const Landing = lazy(() => import('@/pages/public/Landing'));
const Login = lazy(() => import('@/pages/public/Login'));
const PublicEquipment = lazy(() => import('@/pages/public/PublicEquipment'));
const Spaces = lazy(() => import('@/pages/public/Spaces'));
const SpaceDetail = lazy(() => import('@/pages/public/SpaceDetail'));
const Blog = lazy(() => import('@/pages/public/Blog'));
const BlogPost = lazy(() => import('@/pages/public/BlogPost'));
const NotFound = lazy(() => import('@/pages/public/NotFound'));

const MemberDashboard = lazy(() => import('@/pages/member/Dashboard'));
const ProfilePage = lazy(() => import('@/pages/member/Profile'));
const PlanPage = lazy(() => import('@/pages/member/Plan'));
const PlayerPage = lazy(() => import('@/pages/member/Player'));
const ExercisesPage = lazy(() => import('@/pages/member/Exercises'));
const NutritionPage = lazy(() => import('@/pages/member/Nutrition'));
const ScannerPage = lazy(() => import('@/pages/member/Scanner'));
const FoodAssistantPage = lazy(() => import('@/pages/member/FoodAssistant'));
const VideoPage = lazy(() => import('@/pages/member/Video'));
const ProgressPage = lazy(() => import('@/pages/member/Progress'));
const RecoveryPage = lazy(() => import('@/pages/member/Recovery'));
const CommunityPage = lazy(() => import('@/pages/member/Community'));
const RewardsPage = lazy(() => import('@/pages/member/Rewards'));
const BookingPage = lazy(() => import('@/pages/member/Booking'));
const ServicesPage = lazy(() => import('@/pages/member/Services'));
const ServiceDetailPage = lazy(() => import('@/pages/member/ServiceDetail'));
const FoodPage = lazy(() => import('@/pages/member/Food'));
const WalletPage = lazy(() => import('@/pages/member/Wallet'));
const PhotoBoothPage = lazy(() => import('@/pages/member/PhotoBooth'));
const EquipmentPage = lazy(() => import('@/pages/member/Equipment'));
const NotificationsPage = lazy(() => import('@/pages/member/Notifications'));
const MembershipPage = lazy(() => import('@/pages/member/Membership'));
const AiChatPage = lazy(() => import('@/pages/shared/AiChat'));
const SettingsPage = lazy(() => import('@/pages/shared/Settings'));

const CoachDashboard = lazy(() => import('@/pages/coach/Dashboard'));
const CoachClients = lazy(() => import('@/pages/coach/Clients'));
const CoachClientDetail = lazy(() => import('@/pages/coach/ClientDetail'));
const CoachPlans = lazy(() => import('@/pages/coach/Plans'));

const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard'));
const AdminMembers = lazy(() => import('@/pages/admin/Members'));
const AdminMemberships = lazy(() => import('@/pages/admin/Memberships'));
const AdminCoaches = lazy(() => import('@/pages/admin/Coaches'));
const AdminFinance = lazy(() => import('@/pages/admin/Finance'));
const AdminCrm = lazy(() => import('@/pages/admin/Crm'));
const AdminAnalytics = lazy(() => import('@/pages/admin/Analytics'));
const AdminEquipment = lazy(() => import('@/pages/admin/Equipment'));
const AiControl = lazy(() => import('@/pages/admin/AiControl'));
const Workflows = lazy(() => import('@/pages/admin/Workflows'));
const AuditPage = lazy(() => import('@/pages/admin/Audit'));
const ClubSettings = lazy(() => import('@/pages/admin/ClubSettings'));
const AdminReservations = lazy(() => import('@/pages/admin/Reservations'));
const AdminSpaces = lazy(() => import('@/pages/admin/Spaces'));
const AdminOrders = lazy(() => import('@/pages/admin/Orders'));
const AdminCoupons = lazy(() => import('@/pages/admin/Coupons'));
const AdminWallet = lazy(() => import('@/pages/admin/Wallet'));
const AdminBlog = lazy(() => import('@/pages/admin/Blog'));
const AdminTheme = lazy(() => import('@/pages/admin/ThemeStudio'));
const KitchenDashboard = lazy(() => import('@/pages/kitchen/Dashboard'));
const KitchenMenu = lazy(() => import('@/pages/kitchen/Menu'));
const ReceptionDashboard = lazy(() => import('@/pages/reception/Dashboard'));
const SpecialistDashboard = lazy(() => import('@/pages/specialist/Dashboard'));

function RouteLoading() {
  return <BrandSplash />;
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ThemeProvider>
        <PageTransition>
          <Suspense fallback={<RouteLoading />}>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/spaces" element={<Spaces />} />
                <Route path="/spaces/:slug" element={<SpaceDetail />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/q/:slug" element={<PublicEquipment />} />
              </Route>

              <Route element={<RequireAuth roles={['member']} />}>
                <Route path="/app" element={<DashboardLayout />}>
                  <Route index element={<MemberDashboard />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="plan" element={<PlanPage />} />
                  <Route path="player" element={<PlayerPage />} />
                  <Route path="player/:sessionId" element={<PlayerPage />} />
                  <Route path="exercises" element={<ExercisesPage />} />
                  <Route path="nutrition" element={<NutritionPage />} />
                  <Route path="scanner" element={<ScannerPage />} />
                  <Route path="food-assistant" element={<FoodAssistantPage />} />
                  <Route path="video" element={<VideoPage />} />
                  <Route path="progress" element={<ProgressPage />} />
                  <Route path="recovery" element={<RecoveryPage />} />
                  <Route path="community" element={<CommunityPage />} />
                  <Route path="rewards" element={<RewardsPage />} />
                  <Route path="booking" element={<BookingPage />} />
                  <Route path="services" element={<ServicesPage />} />
                  <Route path="services/:slug" element={<ServiceDetailPage />} />
                  <Route path="food" element={<FoodPage />} />
                  <Route path="wallet" element={<WalletPage />} />
                  <Route path="photo" element={<PhotoBoothPage />} />
                  <Route path="equipment" element={<EquipmentPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="ai" element={<AiChatPage />} />
                  <Route path="membership" element={<MembershipPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route element={<RequireAuth roles={['coach']} />}>
                <Route path="/coach" element={<DashboardLayout />}>
                  <Route index element={<CoachDashboard />} />
                  <Route path="clients" element={<CoachClients />} />
                  <Route path="clients/:id" element={<CoachClientDetail />} />
                  <Route path="plans" element={<CoachPlans />} />
                  <Route path="ai" element={<AiChatPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route element={<RequireAuth roles={['admin', 'super_admin', 'manager', 'nutritionist', 'receptionist']} />}>
                <Route path="/admin" element={<DashboardLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="members" element={<AdminMembers />} />
                  <Route path="memberships" element={<AdminMemberships />} />
                  <Route path="coaches" element={<AdminCoaches />} />
                  <Route path="reservations" element={<AdminReservations />} />
                  <Route path="spaces" element={<AdminSpaces />} />
                  <Route path="menu" element={<KitchenMenu />} />
                  <Route path="orders" element={<AdminOrders />} />
                  <Route path="coupons" element={<AdminCoupons />} />
                  <Route path="wallet" element={<AdminWallet />} />
                  <Route path="blog" element={<AdminBlog />} />
                  <Route path="theme" element={<AdminTheme />} />
                  <Route path="finance" element={<AdminFinance />} />
                  <Route path="crm" element={<AdminCrm />} />
                  <Route path="analytics" element={<AdminAnalytics />} />
                  <Route path="equipment" element={<AdminEquipment />} />
                  <Route path="ai" element={<AiControl />} />
                  <Route path="workflows" element={<Workflows />} />
                  <Route path="audit" element={<AuditPage />} />
                  <Route path="settings" element={<ClubSettings />} />
                </Route>
              </Route>

              <Route element={<RequireAuth roles={['chef']} />}>
                <Route path="/kitchen" element={<DashboardLayout />}>
                  <Route index element={<KitchenDashboard />} />
                  <Route path="menu" element={<KitchenMenu />} />
                </Route>
              </Route>

              <Route element={<RequireAuth roles={['receptionist']} />}>
                <Route path="/reception" element={<DashboardLayout />}>
                  <Route index element={<ReceptionDashboard />} />
                </Route>
              </Route>

              <Route element={<RequireAuth roles={['specialist']} />}>
                <Route path="/specialist" element={<DashboardLayout />}>
                  <Route index element={<SpecialistDashboard />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </PageTransition>
        <Toasts />
      </ThemeProvider>
    </BrowserRouter>
  );
}
