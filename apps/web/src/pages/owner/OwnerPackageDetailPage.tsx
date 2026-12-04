import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Globe, Lock, Printer, Search, Share2 } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { useToast } from '../../context/ToastContext';
import { BrandCodeChip } from '../../components/BrandCodeChip';
import { PackageStatusBadge } from '../../components/StatusBadge';
import { RouteCorridorMap } from '../../components/RouteCorridorMap';
import { DriverCard } from '../../components/DriverCard';
import { CheckpointTimeline } from '../../components/CheckpointTimeline';
import type { PackageDto } from '../../types/domain';

export function OwnerPackageDetailPage({ refreshKey }: { refreshKey: number }) {
  const { trackingCode } = useParams();
  const navigate = useNavigate();
  const { hubs } = usePublicConfig();
  const { pushToast } = useToast();

  const [lookup, setLookup] = useState(trackingCode || '');
  const [pkg, setPkg] = useState<PackageDto | null>(null);
  const [packagesList, setPackagesList] = useState<PackageDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchPackage = useCallback(async (code: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ package: PackageDto }>(
        `/api/packages/${encodeURIComponent(code)}`
      );
      setPkg(res.package);
    } catch (err) {
      setPkg(null);
      setError(err instanceof ApiError ? err.message : 'Unable to load shipment');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    apiRequest<{ packages: PackageDto[] }>('/api/packages')
      .then((res) => setPackagesList(res.packages))
      .catch(() => undefined);
  }, [refreshKey]);

  useEffect(() => {
    if (trackingCode) {
      setLookup(trackingCode);
      void fetchPackage(trackingCode);
    } else {
      setPkg(null);
    }
  }, [trackingCode, fetchPackage, refreshKey]);

  const handleTogglePublic = async () => {
    if (!pkg) return;
    setToggling(true);
    try {
      const res = await apiRequest<{ package: PackageDto }>(
        `/api/packages/${encodeURIComponent(pkg.trackingCode)}/public-tracking`,
        {
          method: 'PATCH',
          json: { publicTrackingEnabled: !pkg.publicTrackingEnabled }
        }
      );
      setPkg((prev) =>
        prev ? { ...prev, publicTrackingEnabled: res.package.publicTrackingEnabled } : prev
      );
      pushToast({
        tone: 'success',
        title: res.package.publicTrackingEnabled
          ? 'Public Recipient Tracking Enabled'
          : 'Private Tracking Enforced',
        description: res.package.publicTrackingEnabled
          ? `Recipients can now track ${pkg.trackingCode} without signing in.`
          : `${pkg.trackingCode} now requires owner sign-in.`
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Unable to update tracking privacy',
        description: err instanceof ApiError ? err.message : 'Please try again.'
      });
    } finally {
      setToggling(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!pkg) return;
    const shareUrl = `${window.location.origin}/track/${pkg.trackingCode}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      pushToast({ tone: 'info', title: 'Recipient Tracking Link Copied', description: shareUrl });
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      pushToast({ tone: 'warning', title: 'Copy unavailable', description: shareUrl });
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Bar for Authenticated Owner Tracking */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-harbor-900">Track Your Shipments</h1>
            <p className="text-xs text-slate-500">
              Authenticated owner tracking includes private shipments, driver identity details, and public link toggles.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (lookup.trim()) {
                navigate(`/dashboard/packages/${encodeURIComponent(lookup.trim().toUpperCase())}`);
              }
            }}
            className="flex w-full gap-2 sm:w-auto"
          >
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={lookup}
                onChange={(e) => setLookup(e.target.value)}
                placeholder="HST-TRK-XXXX-XXXX-XX"
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 font-mono text-xs uppercase"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-harbor-900 px-4 py-2 text-xs font-bold text-white hover:bg-harbor-800"
            >
              Inspect
            </button>
          </form>
        </div>

        {!trackingCode && packagesList.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {packagesList.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate(`/dashboard/packages/${p.trackingCode}`)}
                className="rounded-xl border border-slate-200 bg-stone-50 px-3 py-1.5 font-mono text-xs font-semibold text-harbor-900 hover:border-sky-400"
              >
                {p.trackingCode} · {p.order.packageTitle}
              </button>
            ))}
          </div>
        )}

        {!trackingCode && packagesList.length === 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-stone-50 p-4 text-xs text-slate-600">
            <span>You have no active dispatched packages yet.</span>
            <Link
              to="/dashboard/orders/new"
              className="rounded-xl bg-harbor-950 px-3.5 py-2 font-bold text-white hover:bg-harbor-800"
            >
              Submit Pickup Order
            </Link>
          </div>
        )}
      </div>

      {loading && <div className="py-12 text-center text-sm text-slate-500">Loading telemetry...</div>}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      {pkg && (
        <div className="space-y-6">
          {/* Print-only Official HarborStone Waybill Header */}
          <div className="hidden items-center justify-between border-b-2 border-slate-900 pb-4 print:flex">
            <div className="flex items-center gap-3">
              <img src="/images/harborstone-mark.png" alt="HarborStone" className="h-12 w-12" />
              <div>
                <div className="text-lg font-extrabold text-slate-900">HARBORSTONE TRANSPORT</div>
                <div className="text-xs text-slate-600">
                  harborstonetransport.com · support@harborstonetransport.com
                </div>
              </div>
            </div>
            <div className="text-right font-mono text-xs">
              <div className="font-bold">OFFICIAL DISPATCH WAYBILL</div>
              <div>{pkg.trackingCode}</div>
            </div>
          </div>

          {/* Header & Public Sharing Switch */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-harbor-card">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <BrandCodeChip code={pkg.trackingCode} label="Tracking" />
                  <BrandCodeChip code={pkg.order.orderNumber} label="Order" />
                  <PackageStatusBadge status={pkg.status} />
                </div>
                <h2 className="mt-3 text-2xl font-extrabold text-harbor-900">
                  {pkg.order.packageTitle}
                </h2>
                <div className="mt-1 text-xs text-slate-500">
                  {pkg.order.category} · {pkg.order.weightKg} kg · {pkg.order.dimensions} · Declared $
                  {pkg.order.declaredValueUsd.toLocaleString()}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Waybill
                </button>
              </div>
            </div>

            {/* Public Tracking Toggle Box */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-stone-50 p-4 no-print">
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    pkg.publicTrackingEnabled
                      ? 'bg-sky-500/15 text-sky-700'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {pkg.publicTrackingEnabled ? (
                    <Globe className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-bold text-harbor-900">
                    {pkg.publicTrackingEnabled
                      ? 'Public Recipient Tracking is Enabled'
                      : 'Private Tracking Only (Login Required)'}
                  </div>
                  <p className="text-xs text-slate-600">
                    {pkg.publicTrackingEnabled
                      ? 'Anyone with this Tracking ID can monitor route progress without logging in.'
                      : 'Turn this ON if you want to send the Tracking ID to a recipient who does not have an account.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {pkg.publicTrackingEnabled && (
                  <button
                    type="button"
                    onClick={() => void handleCopyShareUrl()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-white px-3.5 py-2 text-xs font-bold text-sky-800 hover:bg-sky-50"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        Copy Recipient Link
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  disabled={toggling}
                  onClick={() => void handleTogglePublic()}
                  className={`rounded-xl px-4 py-2 text-xs font-bold text-white transition ${
                    pkg.publicTrackingEnabled
                      ? 'bg-slate-700 hover:bg-slate-800'
                      : 'bg-sky-600 hover:bg-sky-700'
                  }`}
                >
                  {toggling
                    ? 'Updating...'
                    : pkg.publicTrackingEnabled
                      ? 'Disable Public Tracking'
                      : 'Enable Public Tracking ID'}
                </button>
              </div>
            </div>

            {/* Manifest Grid */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-stone-50/70 p-4 text-xs">
                <div className="font-bold uppercase tracking-wider text-slate-500">Pickup Origin</div>
                <div className="mt-1.5 text-sm font-bold text-harbor-900">{pkg.originCity}</div>
                <div className="mt-0.5 text-slate-600">{pkg.order.pickupAddress}</div>
                <div className="mt-1 text-slate-500">
                  Contact: {pkg.order.pickupContactName} ({pkg.order.pickupContactPhone})
                </div>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-stone-50/70 p-4 text-xs">
                <div className="font-bold uppercase tracking-wider text-slate-500">
                  Recipient Destination
                </div>
                <div className="mt-1.5 text-sm font-bold text-harbor-900">
                  {pkg.order.recipientName} — {pkg.destinationCity}
                </div>
                <div className="mt-0.5 text-slate-600">{pkg.order.deliveryAddress}</div>
                <div className="mt-1 text-slate-500">Phone: {pkg.order.recipientPhone}</div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <RouteCorridorMap
                originCity={pkg.originCity}
                originLat={pkg.originLat}
                originLng={pkg.originLng}
                currentLocationName={pkg.currentLocationName}
                currentCity={pkg.currentCity}
                currentCountry={pkg.currentCountry}
                currentLat={pkg.currentLat}
                currentLng={pkg.currentLng}
                destinationCity={pkg.destinationCity}
                destinationLat={pkg.destinationLat}
                destinationLng={pkg.destinationLng}
                status={pkg.status}
                checkpoints={pkg.checkpoints}
                hubs={hubs}
              />
            </div>
            <div className="xl:col-span-4">
              <DriverCard driver={pkg.driverAssignment} />
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-extrabold text-harbor-900">
              Full Chain-of-Custody Checkpoint History
            </h3>
            <CheckpointTimeline checkpoints={pkg.checkpoints} />
          </div>
        </div>
      )}
    </div>
  );
}
