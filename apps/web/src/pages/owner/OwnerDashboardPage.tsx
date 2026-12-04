import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Globe,
  Lock,
  Package,
  PackageCheck,
  PackagePlus,
  Truck,
  XCircle
} from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { useToast } from '../../context/ToastContext';
import { BrandCodeChip } from '../../components/BrandCodeChip';
import { OrderStatusBadge, PackageStatusBadge } from '../../components/StatusBadge';
import { RouteCorridorMap } from '../../components/RouteCorridorMap';
import { DriverCard } from '../../components/DriverCard';
import { AnimatedCounter, SkeletonCard } from '../../components/MotionPrimitives';
import type { PackageDto, ShipmentOrderDto } from '../../types/domain';

export function OwnerDashboardPage({ refreshKey }: { refreshKey: number }) {
  const { hubs } = usePublicConfig();
  const { pushToast } = useToast();
  const [packages, setPackages] = useState<PackageDto[]>([]);
  const [orders, setOrders] = useState<ShipmentOrderDto[]>([]);
  const [selectedPkgId, setSelectedPkgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [pkgRes, ordRes] = await Promise.all([
        apiRequest<{ packages: PackageDto[] }>('/api/packages'),
        apiRequest<{ orders: ShipmentOrderDto[] }>('/api/orders')
      ]);
      setPackages(pkgRes.packages);
      setOrders(ordRes.orders);
      setSelectedPkgId((prev) => prev || pkgRes.packages[0]?.id || null);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Unable to load dashboard',
        description: err instanceof ApiError ? err.message : 'Please refresh or sign in again.'
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  const handleCancelOrder = async (order: ShipmentOrderDto) => {
    setCancellingId(order.id);
    try {
      await apiRequest(`/api/orders/${order.id}/cancel`, { method: 'POST' });
      pushToast({
        tone: 'info',
        title: `Order ${order.orderNumber} Cancelled`,
        description: 'The pending pickup request has been withdrawn from dispatch.'
      });
      await loadData();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Unable to cancel order',
        description: err instanceof ApiError ? err.message : 'Try again.'
      });
    } finally {
      setCancellingId(null);
    }
  };

  const activePackages = packages.filter((p) => p.status !== 'DELIVERED');
  const deliveredPackages = packages.filter((p) => p.status === 'DELIVERED');
  const pendingOrders = orders.filter((o) => o.status === 'PENDING_APPROVAL');
  const spotlight = packages.find((p) => p.id === selectedPkgId) || packages[0] || null;

  const kpis = [
    {
      label: 'Active Shipments',
      value: activePackages.length,
      icon: Truck,
      tone: 'text-sky-600 bg-sky-50'
    },
    {
      label: 'Awaiting Approval',
      value: pendingOrders.length,
      icon: Clock,
      tone: 'text-amber-600 bg-amber-50'
    },
    {
      label: 'Delivered Total',
      value: deliveredPackages.length,
      icon: PackageCheck,
      tone: 'text-emerald-600 bg-emerald-50'
    },
    {
      label: 'Total Orders',
      value: orders.length,
      icon: Package,
      tone: 'text-indigo-600 bg-indigo-50'
    }
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-harbor-950 sm:text-3xl">
            Package Owner Command Portal
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor live HarborStone dispatch checkpoints, verify incoming pickup drivers, and control public share links.
          </p>
        </div>
        <Link
          to="/dashboard/orders/new"
          className="inline-flex items-center gap-2 rounded-xl bg-harbor-950 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-harbor-800"
        >
          <PackagePlus className="h-4 w-4 text-sky-300" />
          Submit Pickup Order
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {kpi.label}
                </span>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 font-mono text-3xl font-extrabold text-harbor-950">
                {loading ? '—' : <AnimatedCounter value={kpi.value} />}
              </div>
            </motion.div>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <SkeletonCard className="h-80 xl:col-span-8" />
          <SkeletonCard className="h-80 xl:col-span-4" />
        </div>
      ) : (
        spotlight && (
          <div className="grid gap-6 xl:grid-cols-12">
            <div className="space-y-4 xl:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <BrandCodeChip code={spotlight.trackingCode} label="Tracking" />
                  <PackageStatusBadge status={spotlight.status} />
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      spotlight.publicTrackingEnabled
                        ? 'bg-sky-50 text-sky-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {spotlight.publicTrackingEnabled ? (
                      <>
                        <Globe className="h-3 w-3" /> Public Recipient Link Active
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" /> Private Login Only
                      </>
                    )}
                  </span>
                </div>
                <Link
                  to={`/dashboard/packages/${spotlight.trackingCode}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:underline"
                >
                  Full Manifest & Share Controls
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <RouteCorridorMap
                originCity={spotlight.originCity}
                originLat={spotlight.originLat}
                originLng={spotlight.originLng}
                currentLocationName={spotlight.currentLocationName}
                currentCity={spotlight.currentCity}
                currentCountry={spotlight.currentCountry}
                currentLat={spotlight.currentLat}
                currentLng={spotlight.currentLng}
                destinationCity={spotlight.destinationCity}
                destinationLat={spotlight.destinationLat}
                destinationLng={spotlight.destinationLng}
                status={spotlight.status}
                checkpoints={spotlight.checkpoints}
                hubs={hubs}
              />
            </div>

            <div className="space-y-4 xl:col-span-4">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Assigned Pickup / Courier Driver
              </h2>
              <DriverCard driver={spotlight.driverAssignment} />
            </div>
          </div>
        )
      )}

      {/* Packages Grid */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-harbor-950">Your Tracked Packages</h2>
          <Link to="/dashboard/history" className="text-xs font-bold text-sky-700 hover:underline">
            View Full History →
          </Link>
        </div>

        {packages.length === 0 && !loading ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            No active packages yet. Once HarborStone Admin approves your pickup order, your Tracking ID and Driver details will appear here.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {packages.map((pkg) => {
              const isSelected = spotlight?.id === pkg.id;
              return (
                <div
                  key={pkg.id}
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/30 ring-2 ring-sky-500/15'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <BrandCodeChip code={pkg.trackingCode} />
                    <PackageStatusBadge status={pkg.status} />
                  </div>
                  <h3 className="mt-3 font-bold text-harbor-950">{pkg.order.packageTitle}</h3>
                  <div className="mt-1 text-xs text-slate-600">
                    {pkg.originCity} → {pkg.destinationCity} · Currently in{' '}
                    <strong className="text-harbor-950">{pkg.currentCity}</strong>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                    <span className="text-slate-500">
                      Driver: {pkg.driverAssignment?.driverName || 'Assigned'}
                    </span>
                    <Link
                      to={`/dashboard/packages/${pkg.trackingCode}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-bold text-sky-700 hover:underline"
                    >
                      Inspect & Share →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pending / Recent Orders */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-extrabold text-harbor-950">Recent Pickup Orders</h2>
        <div className="space-y-3">
          {orders.slice(0, 6).map((ord) => (
            <div
              key={ord.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-stone-50/70 p-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <BrandCodeChip code={ord.orderNumber} />
                  <OrderStatusBadge status={ord.status} />
                </div>
                <div className="mt-2 text-sm font-bold text-harbor-950">{ord.packageTitle}</div>
                <div className="text-xs text-slate-600">
                  Pickup: {ord.pickupCity} · Preferred: {ord.preferredPickupDate} → To: {ord.deliveryCity}
                </div>
                {ord.rejectionReason && (
                  <div className="mt-1 text-xs font-semibold text-rose-700">
                    Dispatch Note: {ord.rejectionReason}
                  </div>
                )}
              </div>

              {ord.package ? (
                <Link
                  to={`/dashboard/packages/${ord.package.trackingCode}`}
                  className="rounded-xl bg-harbor-950 px-3.5 py-2 text-xs font-bold text-white hover:bg-harbor-800"
                >
                  Track {ord.package.trackingCode}
                </Link>
              ) : ord.status === 'PENDING_APPROVAL' ? (
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-amber-700">
                    Awaiting Driver Assignment
                  </span>
                  <button
                    type="button"
                    disabled={cancellingId === ord.id}
                    onClick={() => void handleCancelOrder(ord)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {cancellingId === ord.id ? 'Cancelling...' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <span className="text-xs font-semibold text-slate-500">{ord.status}</span>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
