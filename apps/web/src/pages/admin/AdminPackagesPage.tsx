import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Globe, Lock, MapPin, Navigation, Search, Truck, X } from 'lucide-react';
import { PACKAGE_STATUSES } from '@harborstone/shared';
import { apiRequest, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { BrandCodeChip } from '../../components/BrandCodeChip';
import { PackageStatusBadge } from '../../components/StatusBadge';
import type { LocationHubDto, PackageDto } from '../../types/domain';

export function AdminPackagesPage({ refreshKey }: { refreshKey: number }) {
  const { pushToast } = useToast();
  const [packages, setPackages] = useState<PackageDto[]>([]);
  const [hubs, setHubs] = useState<LocationHubDto[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const [selectedPkg, setSelectedPkg] = useState<PackageDto | null>(null);
  const [checkpointForm, setCheckpointForm] = useState({
    status: 'IN_TRANSIT',
    locationId: '',
    locationName: '',
    city: '',
    country: 'United States',
    remarks: '',
    reassignDriverEnabled: false,
    driverName: '',
    driverPhone: '',
    vehicleMakeModel: '',
    vehicleColor: 'Harbor Navy',
    licensePlate: '',
    dispatchNotes: ''
  });

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (query.trim()) params.set('q', query.trim());

    const [pkgRes, hubRes] = await Promise.all([
      apiRequest<{ packages: PackageDto[] }>(`/api/admin/packages?${params.toString()}`),
      apiRequest<{ locations: LocationHubDto[] }>('/api/admin/locations')
    ]);
    setPackages(pkgRes.packages);
    setHubs(hubRes.locations);
  }, [statusFilter, query]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  const openUpdater = (pkg: PackageDto) => {
    setSelectedPkg(pkg);
    setError(null);
    setCheckpointForm({
      status: pkg.status === 'PICKUP_ASSIGNED' ? 'PICKED_UP' : pkg.status,
      locationId: '',
      locationName: pkg.currentLocationName,
      city: pkg.currentCity,
      country: pkg.currentCountry,
      remarks: '',
      reassignDriverEnabled: false,
      driverName: pkg.driverAssignment?.driverName || '',
      driverPhone: pkg.driverAssignment?.driverPhone || '',
      vehicleMakeModel: pkg.driverAssignment?.vehicleMakeModel || '',
      vehicleColor: pkg.driverAssignment?.vehicleColor || 'Harbor Navy',
      licensePlate: pkg.driverAssignment?.licensePlate || '',
      dispatchNotes: ''
    });
  };

  const handleSubmitCheckpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/admin/packages/${selectedPkg.trackingCode}/checkpoints`, {
        method: 'POST',
        json: {
          status: checkpointForm.status,
          locationId: checkpointForm.locationId || undefined,
          locationName: checkpointForm.locationName,
          city: checkpointForm.city,
          country: checkpointForm.country,
          remarks: checkpointForm.remarks,
          ...(checkpointForm.reassignDriverEnabled
            ? {
                reassignDriver: {
                  driverName: checkpointForm.driverName,
                  driverPhone: checkpointForm.driverPhone,
                  vehicleMakeModel: checkpointForm.vehicleMakeModel,
                  vehicleColor: checkpointForm.vehicleColor,
                  licensePlate: checkpointForm.licensePlate,
                  dispatchNotes: checkpointForm.dispatchNotes
                }
              }
            : {})
        }
      });

      const msg = `Updated ${selectedPkg.trackingCode} → ${checkpointForm.status} at ${checkpointForm.city}.`;
      setFeedback(`${msg} Live SSE pushed to Owner.`);
      pushToast({ tone: 'success', title: 'Checkpoint Logged', description: msg });
      setSelectedPkg(null);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update package checkpoint');
    } finally {
      setSaving(false);
    }
  };

  const togglePublic = async (pkg: PackageDto) => {
    try {
      await apiRequest(`/api/packages/${pkg.trackingCode}/public-tracking`, {
        method: 'PATCH',
        json: { publicTrackingEnabled: !pkg.publicTrackingEnabled }
      });
      pushToast({
        tone: 'info',
        title: `${pkg.trackingCode} Visibility Updated`,
        description: !pkg.publicTrackingEnabled
          ? 'Public recipient tracking enabled.'
          : 'Reverted to private login-only tracking.'
      });
      await loadData();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Visibility update failed',
        description: err instanceof ApiError ? err.message : 'Unable to toggle visibility'
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">
          Rapid Dispatch — Package Locations & Statuses
        </h1>
        <p className="text-sm text-slate-400">
          Log driver-reported locations and checkpoint updates in real time. Owners see every update immediately.
        </p>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-harbor-950 p-4">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', ...PACKAGE_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                statusFilter === st
                  ? 'bg-sky-500 text-harbor-950'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search HST-TRK, city, owner..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-xs text-white"
          />
        </div>
      </div>

      {/* Packages Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="rounded-3xl border border-slate-800 bg-harbor-950 p-5 shadow-lg"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <BrandCodeChip code={pkg.trackingCode} dark />
              <PackageStatusBadge status={pkg.status} dark />
            </div>

            <h3 className="mt-3 text-base font-extrabold text-white">{pkg.order.packageTitle}</h3>
            <div className="mt-1 text-xs text-slate-400">
              Owner: {pkg.owner?.fullName} ({pkg.owner?.email})
            </div>

            <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-sky-300">
                <MapPin className="h-3.5 w-3.5" />
                {pkg.currentLocationName} ({pkg.currentCity})
              </div>
              <div className="mt-1 text-slate-400">
                Route: {pkg.originCity} → {pkg.destinationCity}
              </div>
              {pkg.driverAssignment && (
                <div className="mt-1.5 flex items-center gap-1.5 text-slate-300">
                  <Truck className="h-3.5 w-3.5 text-slate-400" />
                  {pkg.driverAssignment.driverName} ({pkg.driverAssignment.driverCode}) ·{' '}
                  {pkg.driverAssignment.licensePlate}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void togglePublic(pkg)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold ${
                  pkg.publicTrackingEnabled
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {pkg.publicTrackingEnabled ? (
                  <>
                    <Globe className="h-3.5 w-3.5" /> Public Track ON
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" /> Private Only
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => openUpdater(pkg)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-extrabold text-harbor-950 hover:bg-sky-400"
              >
                <Navigation className="h-3.5 w-3.5" />
                Update Location / Status
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Rapid Dispatch Checkpoint Modal */}
      {selectedPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-700 bg-harbor-950 p-6 text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Driver Call-In · Log Checkpoint Update
                </div>
                <h2 className="mt-1 font-mono text-base font-extrabold text-white">
                  {selectedPkg.trackingCode}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs font-semibold text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmitCheckpoint} className="mt-4 space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-300">New Shipment Status</label>
                  <select
                    value={checkpointForm.status}
                    onChange={(e) =>
                      setCheckpointForm((p) => ({ ...p, status: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  >
                    {PACKAGE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">
                    Select Saved HarborStone Hub
                  </label>
                  <select
                    value={checkpointForm.locationId}
                    onChange={(e) => {
                      const hub = hubs.find((h) => h.id === e.target.value);
                      setCheckpointForm((p) => ({
                        ...p,
                        locationId: e.target.value,
                        locationName: hub ? hub.name : p.locationName,
                        city: hub ? hub.city : p.city,
                        country: hub ? hub.country : p.country
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  >
                    <option value="">Custom City / Checkpoint</option>
                    {hubs.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.code} — {h.city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold text-slate-300">Location / Facility Name</label>
                  <input
                    required
                    value={checkpointForm.locationName}
                    onChange={(e) =>
                      setCheckpointForm((p) => ({ ...p, locationName: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">City</label>
                  <input
                    required
                    value={checkpointForm.city}
                    onChange={(e) => setCheckpointForm((p) => ({ ...p, city: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-300">
                  Driver Communication / Checkpoint Remarks
                </label>
                <textarea
                  required
                  rows={3}
                  value={checkpointForm.remarks}
                  onChange={(e) => setCheckpointForm((p) => ({ ...p, remarks: e.target.value }))}
                  placeholder="e.g. Driver Caleb confirmed arrival at Savannah Terminal Gate 4; cleared customs inspection."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={checkpointForm.reassignDriverEnabled}
                  onChange={(e) =>
                    setCheckpointForm((p) => ({
                      ...p,
                      reassignDriverEnabled: e.target.checked
                    }))
                  }
                />
                Transfer custody to a new linehaul / final-mile driver
              </label>

              {checkpointForm.reassignDriverEnabled && (
                <div className="grid gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 sm:grid-cols-2">
                  <input
                    required
                    placeholder="New Driver Name"
                    value={checkpointForm.driverName}
                    onChange={(e) =>
                      setCheckpointForm((p) => ({ ...p, driverName: e.target.value }))
                    }
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                  <input
                    required
                    placeholder="Driver Phone"
                    value={checkpointForm.driverPhone}
                    onChange={(e) =>
                      setCheckpointForm((p) => ({ ...p, driverPhone: e.target.value }))
                    }
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                  <input
                    required
                    placeholder="Vehicle Make/Model"
                    value={checkpointForm.vehicleMakeModel}
                    onChange={(e) =>
                      setCheckpointForm((p) => ({ ...p, vehicleMakeModel: e.target.value }))
                    }
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                  <input
                    required
                    placeholder="Vehicle Color"
                    value={checkpointForm.vehicleColor}
                    onChange={(e) =>
                      setCheckpointForm((p) => ({ ...p, vehicleColor: e.target.value }))
                    }
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                  <input
                    required
                    placeholder="License Plate"
                    value={checkpointForm.licensePlate}
                    onChange={(e) =>
                      setCheckpointForm((p) => ({ ...p, licensePlate: e.target.value }))
                    }
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono uppercase text-white"
                  />
                  <input
                    placeholder="Handoff Dispatch Notes (Optional)"
                    value={checkpointForm.dispatchNotes}
                    onChange={(e) =>
                      setCheckpointForm((p) => ({ ...p, dispatchNotes: e.target.value }))
                    }
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              )}

              {selectedPkg.checkpoints.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-3">
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Recent Checkpoints ({selectedPkg.checkpoints.length})
                  </div>
                  <div className="max-h-28 space-y-1.5 overflow-y-auto text-[11px] text-slate-300">
                    {selectedPkg.checkpoints.map((cp) => (
                      <div key={cp.id} className="flex justify-between gap-2 border-b border-slate-800/60 pb-1">
                        <span>
                          <strong className="text-sky-300">{cp.status}</strong> · {cp.city} — {cp.remarks}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-slate-500">
                          {new Date(cp.recordedAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPkg(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-sky-500 px-5 py-2.5 font-extrabold text-harbor-950 hover:bg-sky-400"
                >
                  {saving ? 'Logging Checkpoint...' : 'Publish Live Location Update'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
