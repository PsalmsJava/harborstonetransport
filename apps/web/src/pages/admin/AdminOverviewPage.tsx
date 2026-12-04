import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ClipboardList,
  FileCheck2,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
  Users
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { BrandCodeChip } from '../../components/BrandCodeChip';
import { OrderStatusBadge } from '../../components/StatusBadge';

interface OverviewResponse {
  metrics: {
    pendingOrdersCount: number;
    activePackagesCount: number;
    deliveredPackagesCount: number;
    totalOwnersCount: number;
    activeHubsCount: number;
    publishedPoliciesCount: number;
  };
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    packageTitle: string;
    status: string;
    pickupCity: string;
    deliveryCity: string;
    createdAt: string;
    owner: { fullName: string; email: string; companyName: string | null };
    package: { trackingCode: string; status: string } | null;
  }>;
  recentAuditLogs: Array<{
    id: string;
    actorEmail: string;
    action: string;
    resourceId: string;
    summary: string;
    createdAt: string;
  }>;
}

export function AdminOverviewPage({ refreshKey }: { refreshKey: number }) {
  const [data, setData] = useState<OverviewResponse | null>(null);

  useEffect(() => {
    apiRequest<OverviewResponse>('/api/admin/overview')
      .then(setData)
      .catch(() => undefined);
  }, [refreshKey]);

  const cards = [
    {
      label: 'Pending Order Approvals',
      value: data?.metrics.pendingOrdersCount ?? 0,
      icon: ClipboardList,
      accent: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
      to: '/admin/orders'
    },
    {
      label: 'Active Packages in Transit',
      value: data?.metrics.activePackagesCount ?? 0,
      icon: Truck,
      accent: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
      to: '/admin/packages'
    },
    {
      label: 'Delivered Total',
      value: data?.metrics.deliveredPackagesCount ?? 0,
      icon: Package,
      accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
      to: '/admin/packages'
    },
    {
      label: 'Package Owners',
      value: data?.metrics.totalOwnersCount ?? 0,
      icon: Users,
      accent: 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30',
      to: '/admin/users'
    },
    {
      label: 'Active Hubs',
      value: data?.metrics.activeHubsCount ?? 0,
      icon: MapPin,
      accent: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30',
      to: '/admin/locations'
    },
    {
      label: 'Published Policies',
      value: data?.metrics.publishedPoliciesCount ?? 0,
      icon: FileCheck2,
      accent: 'text-violet-300 bg-violet-500/15 border-violet-500/30',
      to: '/admin/policies'
    }
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            HarborStone Dispatch Command Overview
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Approve user pickup orders, upload driver details, log live checkpoints, and govern application policies.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-harbor-950 hover:bg-amber-300"
          >
            Review Pending Orders ({data?.metrics.pendingOrdersCount ?? 0})
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/admin/packages"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-extrabold text-harbor-950 hover:bg-sky-400"
          >
            Update Package Location
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <Link
                to={card.to}
                className="block rounded-2xl border border-slate-800 bg-harbor-950 p-5 transition hover:border-sky-500/40"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {card.label}
                  </span>
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border ${card.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-3 font-mono text-3xl font-extrabold text-white">
                  {data ? card.value : '—'}
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Recent Orders */}
        <section className="rounded-3xl border border-slate-800 bg-harbor-950 p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-white">Latest Pickup Orders</h2>
            <Link to="/admin/orders" className="text-xs font-bold text-sky-400 hover:underline">
              Manage Queue →
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.recentOrders || []).map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <BrandCodeChip code={o.orderNumber} dark />
                    <OrderStatusBadge status={o.status} />
                  </div>
                  <div className="mt-2 text-sm font-bold text-white">{o.packageTitle}</div>
                  <div className="text-xs text-slate-400">
                    {o.owner.fullName} ({o.owner.email}) · {o.pickupCity} → {o.deliveryCity}
                  </div>
                </div>
                {o.package && <BrandCodeChip code={o.package.trackingCode} dark />}
              </div>
            ))}
          </div>
        </section>

        {/* Live Audit Stream */}
        <section className="rounded-3xl border border-slate-800 bg-harbor-950 p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Immutable Security Audit Log
            </h2>
            <Link to="/admin/users" className="text-xs font-bold text-sky-400 hover:underline">
              Full Log →
            </Link>
          </div>
          <div className="space-y-2.5">
            {(data?.recentAuditLogs || []).slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-sky-300">{log.action}</span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <p className="mt-1 text-slate-300">{log.summary}</p>
                <div className="mt-1 text-[10px] text-slate-500">Actor: {log.actorEmail}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
