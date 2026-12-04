import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PublicConfigProvider, usePublicConfig } from './context/PublicConfigContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { HomePage } from './pages/HomePage';
import { PublicTrackPage } from './pages/PublicTrackPage';
import { PoliciesPage } from './pages/PoliciesPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardLayout } from './pages/owner/DashboardLayout';
import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage';
import { NewOrderPage } from './pages/owner/NewOrderPage';
import { OwnerPackageDetailPage } from './pages/owner/OwnerPackageDetailPage';
import { OwnerHistoryPage } from './pages/owner/OwnerHistoryPage';
import { SecuritySettingsPage } from './pages/owner/SecuritySettingsPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminPackagesPage } from './pages/admin/AdminPackagesPage';
import { AdminLocationsPage } from './pages/admin/AdminLocationsPage';
import { AdminPoliciesPage } from './pages/admin/AdminPoliciesPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminUsersAuditPage } from './pages/admin/AdminUsersAuditPage';

function RequireAuthRoute({
  children,
  adminOnly = false
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-harbor-950 text-sm font-semibold text-sky-300">
        Verifying HarborStone session...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user } = useAuth();
  const { reloadConfig } = usePublicConfig();
  const { pushToast } = useToast();

  const [ownerRefreshKey, setOwnerRefreshKey] = useState(0);
  const [adminRefreshKey, setAdminRefreshKey] = useState(0);
  const [liveConnected, setLiveConnected] = useState(false);

  useEffect(() => {
    if (!user) {
      setLiveConnected(false);
      return;
    }

    const endpoint = user.role === 'ADMIN' ? '/api/stream/admin' : '/api/stream/owner';
    const es = new EventSource(endpoint);
    const bump = () => {
      if (user.role === 'ADMIN') setAdminRefreshKey((n) => n + 1);
      setOwnerRefreshKey((n) => n + 1);
    };

    const parsePayload = (evt: MessageEvent) => {
      try {
        return JSON.parse(evt.data) as {
          trackingCode?: string;
          orderNumber?: string;
          status?: string;
          city?: string;
        };
      } catch {
        return {};
      }
    };

    es.addEventListener('connected', () => setLiveConnected(true));
    es.addEventListener('ORDER_CREATED', (evt) => {
      const p = parsePayload(evt);
      bump();
      if (user.role === 'ADMIN') {
        pushToast({
          tone: 'info',
          title: 'New Pickup Order Submitted',
          description: `${p.orderNumber || 'Order'} awaiting dispatch review in ${p.city || 'hub'}.`
        });
      }
    });
    es.addEventListener('ORDER_APPROVED', (evt) => {
      const p = parsePayload(evt);
      bump();
      pushToast({
        tone: 'success',
        title: 'Pickup Approved & Driver Assigned',
        description: `${p.trackingCode || 'Tracking ID'} issued for ${p.orderNumber || 'order'}.`
      });
    });
    es.addEventListener('ORDER_REJECTED', (evt) => {
      const p = parsePayload(evt);
      bump();
      pushToast({
        tone: 'warning',
        title: 'Pickup Order Declined',
        description: `${p.orderNumber || 'Order'} was declined by dispatch.`
      });
    });
    es.addEventListener('PACKAGE_UPDATED', (evt) => {
      const p = parsePayload(evt);
      bump();
      pushToast({
        tone: 'info',
        title: 'Live Dispatch Location Update',
        description: `${p.trackingCode || 'Package'} → ${p.status || 'UPDATED'} (${p.city || 'Checkpoint'})`
      });
    });
    es.addEventListener('PUBLIC_VISIBILITY_CHANGED', bump);
    es.addEventListener('SETTINGS_UPDATED', () => {
      void reloadConfig();
    });
    es.onerror = () => setLiveConnected(false);

    return () => {
      es.close();
      setLiveConnected(false);
    };
  }, [user, reloadConfig, pushToast]);

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/track" element={<PublicTrackPage />} />
      <Route path="/track/:trackingCode" element={<PublicTrackPage />} />
      <Route path="/policies" element={<PoliciesPage />} />
      <Route path="/policies/:slug" element={<PoliciesPage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />

      {/* Package Owner Portal */}
      <Route
        path="/dashboard"
        element={
          <RequireAuthRoute>
            <DashboardLayout liveConnected={liveConnected} />
          </RequireAuthRoute>
        }
      >
        <Route index element={<OwnerDashboardPage refreshKey={ownerRefreshKey} />} />
        <Route path="track" element={<OwnerPackageDetailPage refreshKey={ownerRefreshKey} />} />
        <Route
          path="packages/:trackingCode"
          element={<OwnerPackageDetailPage refreshKey={ownerRefreshKey} />}
        />
        <Route path="orders/new" element={<NewOrderPage />} />
        <Route path="history" element={<OwnerHistoryPage refreshKey={ownerRefreshKey} />} />
        <Route path="security" element={<SecuritySettingsPage />} />
      </Route>

      {/* Admin Command Center */}
      <Route
        path="/admin"
        element={
          <RequireAuthRoute adminOnly>
            <AdminLayout liveConnected={liveConnected} />
          </RequireAuthRoute>
        }
      >
        <Route index element={<AdminOverviewPage refreshKey={adminRefreshKey} />} />
        <Route path="orders" element={<AdminOrdersPage refreshKey={adminRefreshKey} />} />
        <Route path="packages" element={<AdminPackagesPage refreshKey={adminRefreshKey} />} />
        <Route path="locations" element={<AdminLocationsPage />} />
        <Route path="policies" element={<AdminPoliciesPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="users" element={<AdminUsersAuditPage refreshKey={adminRefreshKey} />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <PublicConfigProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </PublicConfigProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
export default App;
