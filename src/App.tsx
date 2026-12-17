import { lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import SidebarLayout from './shared/components/SidebarLayout';
import {
  AnalyticsSkeleton,
  BranchesSkeleton,
  ConfigurationSkeleton,
  InventorySkeleton,
  ProductsSkeleton,
  TransactionsSkeleton,
} from './shared/components/Skeletons';
import { RoleProvider } from './shared/hooks/useRole';
import { AuthProvider } from './features/auth/hooks/useAuth';
import { useAuth } from './features/auth/hooks/useAuth';
import SessionExpiredModal from './features/auth/components/SessionExpiredModal';
import SessionGate from './features/auth/components/SessionGate';
import type { Role } from './shared/models/userTypes';
import { roleHome } from './shared/utils/roleHome';
import { pageLoaders } from './shared/models/prefetch';

const Login = lazy(() => import('./features/auth/views/Login'));
const Register = lazy(() => import('./features/auth/views/Register'));
const PendingApprovals = lazy(pageLoaders['/super-admin/pending']);
const AnalyticsSync = lazy(pageLoaders['/super-admin/analytics-sync']);
const Branches = lazy(pageLoaders['/branches']);
const Products = lazy(pageLoaders['/products']);
const GlobalInventory = lazy(pageLoaders['/inventory']);
const Transactions = lazy(pageLoaders['/transactions']);
const Analytics = lazy(pageLoaders['/analytics']);
const Terminals = lazy(pageLoaders['/terminals']);
const Configuration = lazy(pageLoaders['/configuration']);
import NotFound from './shared/components/NotFound';

// Public website: its own chunk (landing feature), never downloaded by the admin, and the admin's
// page code is never downloaded by website visitors.
const landing = () => import('./features/landing');
const SiteLayout = lazy(() => landing().then((m) => ({ default: m.SiteLayout })));
const HomePage = lazy(() => landing().then((m) => ({ default: m.HomePage })));
const AboutPage = lazy(() => landing().then((m) => ({ default: m.AboutPage })));
const ServicesPage = lazy(() => landing().then((m) => ({ default: m.ServicesPage })));
const ContactPage = lazy(() => landing().then((m) => ({ default: m.ContactPage })));

const ALL_ROLES: Role[] = ['owner', 'area_manager', 'branch_manager'];

const HomeRedirect: React.FC = () => {
  const { session, isLoading } = useAuth();
  if (isLoading) return null;
  return <Navigate to={session ? roleHome(session.role) : '/login'} replace />;
};

const WithSkeleton: React.FC<{ fallback: ReactNode; children: ReactNode }> = ({ fallback, children }) => (
  <Suspense fallback={fallback}>{children}</Suspense>
);

const ProtectedLayout: React.FC<{ roles: Role[]; children: React.ReactNode }> = ({ roles, children }) => {
  const { session, isLoading } = useAuth();
  if (isLoading) return null;
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (!roles.includes(session.role)) {
    return (
      <SidebarLayout>
        <NotFound />
      </SidebarLayout>
    );
  }
  return <SidebarLayout>{children}</SidebarLayout>;
};

/** Admin app: waits for the session check, then routes by role. */
const AdminApp: React.FC = () => {
  return (
      <SessionGate>
      <RoleProvider>
        <Toaster
          position="top-right"
          closeButton
          toastOptions={{
            style: { background: '#1F2B44', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)' },
          }}
        />
        <SessionExpiredModal />
        <Routes>
          <Route
            path="/login"
            element={
              <Suspense fallback={null}>
                <Login />
              </Suspense>
            }
          />
          <Route
            path="/register"
            element={
              <Suspense fallback={null}>
                <Register />
              </Suspense>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedLayout roles={ALL_ROLES}>
                <WithSkeleton fallback={<AnalyticsSkeleton title="Analytics" owner />}>
                  <Analytics />
                </WithSkeleton>
              </ProtectedLayout>
            }
          />
          <Route
            path="/branches"
            element={
              <ProtectedLayout roles={ALL_ROLES}>
                <WithSkeleton fallback={<BranchesSkeleton />}>
                  <Branches />
                </WithSkeleton>
              </ProtectedLayout>
            }
          />
          <Route
            path="/products"
            element={
              <ProtectedLayout roles={ALL_ROLES}>
                <WithSkeleton fallback={<ProductsSkeleton />}>
                  <Products />
                </WithSkeleton>
              </ProtectedLayout>
            }
          />
          <Route
            path="/inventory"
            element={
              <ProtectedLayout roles={ALL_ROLES}>
                <WithSkeleton fallback={<InventorySkeleton title="Global Inventory" />}>
                  <GlobalInventory />
                </WithSkeleton>
              </ProtectedLayout>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedLayout roles={ALL_ROLES}>
                <WithSkeleton fallback={<TransactionsSkeleton />}>
                  <Transactions />
                </WithSkeleton>
              </ProtectedLayout>
            }
          />
          <Route
            path="/terminals"
            element={
              <ProtectedLayout roles={ALL_ROLES}>
                <WithSkeleton fallback={<BranchesSkeleton />}>
                  <Terminals />
                </WithSkeleton>
              </ProtectedLayout>
            }
          />
          <Route
            path="/configuration"
            element={
              <ProtectedLayout roles={ALL_ROLES}>
                <WithSkeleton fallback={<ConfigurationSkeleton />}>
                  <Configuration />
                </WithSkeleton>
              </ProtectedLayout>
            }
          />
          <Route
            path="/super-admin/pending"
            element={
              <ProtectedLayout roles={['superadmin']}>
                <Suspense fallback={null}>
                  <PendingApprovals />
                </Suspense>
              </ProtectedLayout>
            }
          />
          <Route
            path="/super-admin/analytics-sync"
            element={
              <ProtectedLayout roles={['superadmin']}>
                <Suspense fallback={null}>
                  <AnalyticsSync />
                </Suspense>
              </ProtectedLayout>
            }
          />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </RoleProvider>
      </SessionGate>
  );
};

const SiteFallback: React.FC = () => <div className="min-h-screen bg-parchment" />;

const App: React.FC = () => (
  <AuthProvider>
    <Routes>
      <Route
        element={
          <Suspense fallback={<SiteFallback />}>
            <SiteLayout />
          </Suspense>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="contact" element={<ContactPage />} />
      </Route>
      <Route path="*" element={<AdminApp />} />
    </Routes>
  </AuthProvider>
);

export default App;
