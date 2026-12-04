import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { BrandCodeChip } from '../../components/BrandCodeChip';
import { OrderStatusBadge, PackageStatusBadge } from '../../components/StatusBadge';
import type { PackageDto, ShipmentOrderDto } from '../../types/domain';

export function OwnerHistoryPage({ refreshKey }: { refreshKey: number }) {
  const [packages, setPackages] = useState<PackageDto[]>([]);
  const [orders, setOrders] = useState<ShipmentOrderDto[]>([]);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'packages' | 'orders'>('packages');

  useEffect(() => {
    apiRequest<{ packages: PackageDto[]; orders: ShipmentOrderDto[] }>(
      '/api/packages/history/summary'
    )
      .then((res) => {
        setPackages(res.packages);
        setOrders(res.orders);
      })
      .catch(() => undefined);
  }, [refreshKey]);

  const filteredPackages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return packages;
    return packages.filter(
      (p) =>
        p.trackingCode.toLowerCase().includes(q) ||
        p.order.orderNumber.toLowerCase().includes(q) ||
        p.order.packageTitle.toLowerCase().includes(q) ||
        p.currentCity.toLowerCase().includes(q) ||
        p.destinationCity.toLowerCase().includes(q)
    );
  }, [packages, query]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.packageTitle.toLowerCase().includes(q) ||
        o.pickupCity.toLowerCase().includes(q) ||
        o.deliveryCity.toLowerCase().includes(q)
    );
  }, [orders, query]);

  const exportCsv = () => {
    const rows = [
      ['Tracking ID', 'Order Number', 'Title', 'Status', 'Current City', 'Destination', 'Updated'],
      ...filteredPackages.map((p) => [
        p.trackingCode,
        p.order.orderNumber,
        p.order.packageTitle,
        p.status,
        p.currentCity,
        p.destinationCity,
        new Date(p.updatedAt).toISOString()
      ])
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'harborstone-shipment-history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-harbor-900">Shipment & Order History</h1>
          <p className="text-sm text-slate-600">
            Complete auditable history of your HarborStone packages, checkpoints, and pickup requests.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-harbor-900 shadow-sm hover:bg-slate-50"
        >
          <Download className="h-4 w-4 text-sky-600" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('packages')}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === 'packages' ? 'bg-harbor-900 text-white' : 'bg-stone-50 text-slate-600'
            }`}
          >
            Packages ({filteredPackages.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === 'orders' ? 'bg-harbor-900 text-white' : 'bg-stone-50 text-slate-600'
            }`}
          >
            Pickup Orders ({filteredOrders.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by HST ID, title, city..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>

      {tab === 'packages' ? (
        <div className="space-y-3">
          {filteredPackages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No matching packages found in your shipment history.
            </div>
          ) : (
            filteredPackages.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <BrandCodeChip code={p.trackingCode} />
                  <BrandCodeChip code={p.order.orderNumber} />
                  <PackageStatusBadge status={p.status} />
                </div>
                <div className="mt-2.5 text-base font-bold text-harbor-900">
                  {p.order.packageTitle}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {p.originCity} → {p.destinationCity} · Latest location: <strong>{p.currentCity}</strong> ·{' '}
                  {p.checkpoints.length} checkpoints logged
                </div>
              </div>
              <Link
                to={`/dashboard/packages/${p.trackingCode}`}
                className="rounded-xl bg-harbor-900 px-4 py-2 text-xs font-bold text-white hover:bg-harbor-800"
              >
                Open Timeline
              </Link>
            </div>
          )))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No matching pickup orders found.
            </div>
          ) : (
            filteredOrders.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <BrandCodeChip code={o.orderNumber} />
                  <OrderStatusBadge status={o.status} />
                </div>
                <div className="mt-2 text-base font-bold text-harbor-900">{o.packageTitle}</div>
                <div className="mt-1 text-xs text-slate-600">
                  {o.pickupCity} → {o.deliveryCity} · Submitted {new Date(o.createdAt).toLocaleString()}
                </div>
              </div>
              <span className="font-mono text-xs text-slate-500">
                ${o.declaredValueUsd.toLocaleString()} · {o.weightKg} kg
              </span>
            </div>
          )))}
        </div>
      )}
    </div>
  );
}
