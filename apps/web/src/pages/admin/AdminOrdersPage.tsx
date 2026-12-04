import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Plus, Search, Truck, Upload, X, XCircle } from 'lucide-react';
import { SERVICE_TIER_LABELS, SERVICE_TIERS } from '@harborstone/shared';
import { apiRequest, ApiError, uploadDriverPhoto } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { BrandCodeChip } from '../../components/BrandCodeChip';
import { OrderStatusBadge } from '../../components/StatusBadge';
import type { LocationHubDto, ShipmentOrderDto } from '../../types/domain';

export function AdminOrdersPage({ refreshKey }: { refreshKey: number }) {
  const { pushToast } = useToast();
  const [orders, setOrders] = useState<ShipmentOrderDto[]>([]);
  const [hubs, setHubs] = useState<LocationHubDto[]>([]);
  const [statusFilter, setStatusFilter] = useState('PENDING_APPROVAL');
  const [query, setQuery] = useState('');

  const [approvingOrder, setApprovingOrder] = useState<ShipmentOrderDto | null>(null);
  const [rejectingOrder, setRejectingOrder] = useState<ShipmentOrderDto | null>(null);
  const [showDirectCreate, setShowDirectCreate] = useState(false);

  const [driverForm, setDriverForm] = useState({
    driverName: '',
    driverPhone: '',
    vehicleMakeModel: 'Mercedes-Benz Sprinter 2500',
    vehicleColor: 'Harbor Navy',
    licensePlate: '',
    driverPhotoUrl: '',
    pickupWindowStart: 'Today 13:00',
    pickupWindowEnd: 'Today 15:30',
    dispatchNotes: 'Driver verified and dispatched by HarborStone Control.',
    initialLocationId: '',
    initialLocationName: '',
    initialCity: '',
    initialCountry: 'United States',
    publicTrackingEnabled: true
  });

  const [directForm, setDirectForm] = useState({
    ownerEmail: '',
    packageTitle: '',
    category: 'Freight Parcel',
    weightKg: '15',
    dimensions: '50 x 40 x 35 cm',
    declaredValueUsd: '2000',
    serviceTier: 'HARBOR_EXPRESS',
    pickupAddress: '',
    pickupCity: 'Newark / New York',
    pickupContactName: '',
    pickupContactPhone: '',
    recipientName: '',
    recipientEmail: '',
    recipientPhone: '',
    deliveryAddress: '',
    deliveryCity: 'Savannah',
    preferredPickupDate: 'Immediate Dispatch',
    specialInstructions: '',
    publicTrackingRequested: true,
    driverName: '',
    driverPhone: '',
    vehicleMakeModel: 'Ford Transit Cargo',
    vehicleColor: 'White',
    licensePlate: '',
    driverPhotoUrl: '',
    pickupWindowStart: '09:00',
    pickupWindowEnd: '12:00',
    dispatchNotes: 'Direct dispatch manifest created by Admin.',
    initialLocationId: '',
    initialLocationName: 'Port Newark / NY Harbor Terminal',
    initialCity: 'Newark / New York',
    initialCountry: 'United States'
  });

  const [rejectReason, setRejectReason] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadOrders = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (query.trim()) params.set('q', query.trim());

    const [ordRes, hubRes] = await Promise.all([
      apiRequest<{ orders: ShipmentOrderDto[] }>(`/api/admin/orders?${params.toString()}`),
      apiRequest<{ locations: LocationHubDto[] }>('/api/admin/locations')
    ]);
    setOrders(ordRes.orders);
    setHubs(hubRes.locations);
  }, [statusFilter, query]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders, refreshKey]);

  const openApproveModal = (order: ShipmentOrderDto) => {
    setFeedback(null);
    setApprovingOrder(order);
    setDriverForm({
      driverName: '',
      driverPhone: '',
      vehicleMakeModel: 'Mercedes-Benz Sprinter Cargo',
      vehicleColor: 'Harbor Navy',
      licensePlate: '',
      driverPhotoUrl: '',
      pickupWindowStart: order.preferredPickupDate,
      pickupWindowEnd: 'Confirmed Window',
      dispatchNotes: 'Verify HST driver badge before package handoff.',
      initialLocationId: '',
      initialLocationName: `${order.pickupCity} Pickup Dispatch`,
      initialCity: order.pickupCity,
      initialCountry: 'United States',
      publicTrackingEnabled: order.publicTrackingRequested
    });
  };

  const handlePhotoUpload = async (
    file: File | undefined,
    target: 'approve' | 'direct'
  ) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const { photoUrl } = await uploadDriverPhoto(file);
      if (target === 'approve') {
        setDriverForm((p) => ({ ...p, driverPhotoUrl: photoUrl }));
      } else {
        setDirectForm((p) => ({ ...p, driverPhotoUrl: photoUrl }));
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Driver photo upload failed'
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const submitApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingOrder) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ pkg: { trackingCode: string }; driver: { driverCode: string } }>(
        `/api/admin/orders/${approvingOrder.id}/approve`,
        {
          method: 'POST',
          json: driverForm
        }
      );
      setApprovingOrder(null);
      const msg = `Issued Tracking ID ${res.pkg.trackingCode} and assigned Driver ${res.driver.driverCode}.`;
      setFeedback({ type: 'ok', text: `Approved! ${msg}` });
      pushToast({ tone: 'success', title: 'Order Approved & Driver Assigned', description: msg });
      await loadOrders();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Approval failed'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const submitReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingOrder) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/orders/${rejectingOrder.id}/reject`, {
        method: 'POST',
        json: { rejectionReason: rejectReason }
      });
      setRejectingOrder(null);
      setRejectReason('');
      setFeedback({ type: 'ok', text: 'Order declined with reason recorded in audit log.' });
      pushToast({ tone: 'warning', title: 'Order Declined', description: `${rejectingOrder.orderNumber} was rejected.` });
      await loadOrders();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to reject order'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const submitDirectCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ pkg: { trackingCode: string }; order: { orderNumber: string } }>(
        '/api/admin/packages',
        {
          method: 'POST',
          json: {
            ...directForm,
            weightKg: Number(directForm.weightKg),
            declaredValueUsd: Number(directForm.declaredValueUsd)
          }
        }
      );
      setShowDirectCreate(false);
      const msg = `Created direct shipment ${res.pkg.trackingCode} (Order ${res.order.orderNumber}).`;
      setFeedback({ type: 'ok', text: msg });
      pushToast({ tone: 'success', title: 'Direct Shipment Created', description: msg });
      await loadOrders();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to create shipment'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">
            Pickup Orders & Driver Approval Queue
          </h1>
          <p className="text-sm text-slate-400">
            Approve user-submitted orders, upload incoming Driver Details, and issue Tracking IDs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDirectCreate(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-extrabold text-harbor-950 hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" />
          Admin Create Shipment
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-harbor-950 p-4">
        <div className="flex flex-wrap gap-2">
          {['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'ALL'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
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
            placeholder="Search HST-ORD, owner, city..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-xs text-white focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {orders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
            No orders match this filter.
          </div>
        ) : (
          orders.map((ord) => (
            <div
              key={ord.id}
              className="rounded-3xl border border-slate-800 bg-harbor-950 p-6 shadow-lg"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <BrandCodeChip code={ord.orderNumber} dark />
                    <OrderStatusBadge status={ord.status} />
                    {ord.package && (
                      <BrandCodeChip code={ord.package.trackingCode} label="Tracking" dark />
                    )}
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold text-white">{ord.packageTitle}</h3>
                  <div className="mt-1 text-xs text-slate-400">
                    Owner: <strong className="text-slate-200">{ord.owner?.fullName}</strong> (
                    {ord.owner?.email}) · {ord.weightKg} kg · Declared $
                    {ord.declaredValueUsd.toLocaleString()}
                  </div>
                </div>

                {ord.status === 'PENDING_APPROVAL' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openApproveModal(ord)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-harbor-950 hover:bg-emerald-400"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve & Upload Driver
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectingOrder(ord);
                        setRejectReason('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                    >
                      <XCircle className="h-4 w-4" />
                      Decline
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-300 sm:grid-cols-3">
                <div>
                  <span className="block font-bold text-slate-400">Pickup Origin</span>
                  <div>{ord.pickupCity}</div>
                  <div className="text-slate-400">{ord.pickupAddress}</div>
                  <div className="text-slate-400">Window: {ord.preferredPickupDate}</div>
                </div>
                <div>
                  <span className="block font-bold text-slate-400">Destination</span>
                  <div>
                    {ord.recipientName} ({ord.deliveryCity})
                  </div>
                  <div className="text-slate-400">{ord.deliveryAddress}</div>
                </div>
                <div>
                  <span className="block font-bold text-slate-400">Recipient Public Tracking</span>
                  <div className={ord.publicTrackingRequested ? 'text-sky-300 font-semibold' : 'text-slate-400'}>
                    {ord.publicTrackingRequested
                      ? 'Requested Public Share ID'
                      : 'Private (Login Required)'}
                  </div>
                  {ord.specialInstructions && (
                    <div className="mt-1 text-amber-300">Note: {ord.specialInstructions}</div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Approve & Driver Assignment Modal */}
      {approvingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-700 bg-harbor-950 p-6 text-slate-100 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Approve Order & Assign Pickup Driver
                </div>
                <h2 className="mt-1 text-lg font-extrabold text-white">
                  {approvingOrder.orderNumber} — {approvingOrder.packageTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setApprovingOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitApproval} className="mt-5 space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Driver Full Name</label>
                  <input
                    required
                    value={driverForm.driverName}
                    onChange={(e) => setDriverForm((p) => ({ ...p, driverName: e.target.value }))}
                    placeholder="e.g. Devon Brooks"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Driver Phone</label>
                  <input
                    required
                    value={driverForm.driverPhone}
                    onChange={(e) => setDriverForm((p) => ({ ...p, driverPhone: e.target.value }))}
                    placeholder="+1 (912) 555-0199"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Vehicle Make & Model</label>
                  <input
                    required
                    value={driverForm.vehicleMakeModel}
                    onChange={(e) =>
                      setDriverForm((p) => ({ ...p, vehicleMakeModel: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-bold text-slate-300">Color</label>
                    <input
                      required
                      value={driverForm.vehicleColor}
                      onChange={(e) =>
                        setDriverForm((p) => ({ ...p, vehicleColor: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-300">License Plate</label>
                    <input
                      required
                      value={driverForm.licensePlate}
                      onChange={(e) =>
                        setDriverForm((p) => ({ ...p, licensePlate: e.target.value }))
                      }
                      placeholder="GA-HST-712"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 font-mono uppercase text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Pickup Window Start</label>
                  <input
                    required
                    value={driverForm.pickupWindowStart}
                    onChange={(e) =>
                      setDriverForm((p) => ({ ...p, pickupWindowStart: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Pickup Window End</label>
                  <input
                    required
                    value={driverForm.pickupWindowEnd}
                    onChange={(e) =>
                      setDriverForm((p) => ({ ...p, pickupWindowEnd: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  />
                </div>
              </div>

              {/* Driver Photo Upload */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-white">Upload Driver Photo (Optional)</div>
                    <div className="text-[11px] text-slate-400">
                      JPEG/PNG/WebP up to 2 MB · Verified via magic-byte inspection
                    </div>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 font-bold text-sky-300 hover:bg-sky-500/25">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingPhoto ? 'Uploading...' : 'Select Photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => void handlePhotoUpload(e.target.files?.[0], 'approve')}
                    />
                  </label>
                </div>
                {driverForm.driverPhotoUrl && (
                  <div className="mt-3 flex items-center gap-3">
                    <img
                      src={driverForm.driverPhotoUrl}
                      alt="Driver preview"
                      className="h-12 w-12 rounded-xl border border-slate-700 object-cover"
                    />
                    <span className="font-mono text-[11px] text-emerald-400">
                      Verified photo attached
                    </span>
                  </div>
                )}
              </div>

              {/* Initial Dispatch Hub */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-300">
                    Dispatch Origin Hub (Optional)
                  </label>
                  <select
                    value={driverForm.initialLocationId}
                    onChange={(e) => {
                      const hub = hubs.find((h) => h.id === e.target.value);
                      setDriverForm((p) => ({
                        ...p,
                        initialLocationId: e.target.value,
                        initialLocationName: hub ? hub.name : p.initialLocationName,
                        initialCity: hub ? hub.city : p.initialCity,
                        initialCountry: hub ? hub.country : p.initialCountry
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  >
                    <option value="">Custom Pickup Location</option>
                    {hubs.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.code} — {h.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Initial Location Name</label>
                  <input
                    required
                    value={driverForm.initialLocationName}
                    onChange={(e) =>
                      setDriverForm((p) => ({ ...p, initialLocationName: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold text-slate-300">Initial City</label>
                  <input
                    required
                    value={driverForm.initialCity}
                    onChange={(e) =>
                      setDriverForm((p) => ({ ...p, initialCity: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-300">Dispatch Instructions</label>
                <textarea
                  rows={2}
                  value={driverForm.dispatchNotes}
                  onChange={(e) =>
                    setDriverForm((p) => ({ ...p, dispatchNotes: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
              </div>

              <label className="flex items-center gap-2.5 text-slate-300">
                <input
                  type="checkbox"
                  checked={driverForm.publicTrackingEnabled}
                  onChange={(e) =>
                    setDriverForm((p) => ({ ...p, publicTrackingEnabled: e.target.checked }))
                  }
                />
                Enable Public Recipient Tracking ID (allows non-logged-in recipient lookup)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApprovingOrder(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 font-extrabold text-harbor-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  <Truck className="h-4 w-4" />
                  {submitting ? 'Approving...' : 'Confirm & Issue HST-TRK ID'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-harbor-950 p-6">
            <h2 className="text-lg font-extrabold text-white">
              Decline Order {rejectingOrder.orderNumber}
            </h2>
            <form onSubmit={submitReject} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-300">Reason for Rejection</label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Explain missing hazmat documentation, restricted zone, etc."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectingOrder(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-500"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Direct Create Package Modal */}
      {showDirectCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-700 bg-harbor-950 p-6 text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h2 className="text-lg font-extrabold text-white">
                Admin Direct Shipment & Driver Creation
              </h2>
              <button
                type="button"
                onClick={() => setShowDirectCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={submitDirectCreate} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Package Owner Email</label>
                  <input
                    type="email"
                    required
                    value={directForm.ownerEmail}
                    onChange={(e) => setDirectForm((p) => ({ ...p, ownerEmail: e.target.value }))}
                    placeholder="owner@company.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Package Title</label>
                  <input
                    required
                    value={directForm.packageTitle}
                    onChange={(e) => setDirectForm((p) => ({ ...p, packageTitle: e.target.value }))}
                    placeholder="Offshore Telemetry Crate"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Pickup City</label>
                  <input
                    required
                    value={directForm.pickupCity}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDirectForm((p) => ({
                        ...p,
                        pickupCity: val,
                        ...(!p.initialLocationId
                          ? {
                              initialCity: val,
                              initialLocationName: val ? `${val} Dispatch Terminal` : p.initialLocationName
                            }
                          : {})
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Service Tier</label>
                  <select
                    value={directForm.serviceTier}
                    onChange={(e) => setDirectForm((p) => ({ ...p, serviceTier: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  >
                    {SERVICE_TIERS.map((tier) => (
                      <option key={tier} value={tier}>
                        {SERVICE_TIER_LABELS[tier]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Weight (kg) & Value (USD)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      required
                      value={directForm.weightKg}
                      onChange={(e) => setDirectForm((p) => ({ ...p, weightKg: e.target.value }))}
                      placeholder="Weight kg"
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                    />
                    <input
                      type="number"
                      min="0"
                      required
                      value={directForm.declaredValueUsd}
                      onChange={(e) =>
                        setDirectForm((p) => ({ ...p, declaredValueUsd: e.target.value }))
                      }
                      placeholder="USD"
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Pickup Address</label>
                  <input
                    required
                    value={directForm.pickupAddress}
                    onChange={(e) => setDirectForm((p) => ({ ...p, pickupAddress: e.target.value }))}
                    placeholder="240 Harbor Berth Way"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Sender Contact Name</label>
                  <input
                    required
                    value={directForm.pickupContactName}
                    onChange={(e) =>
                      setDirectForm((p) => ({ ...p, pickupContactName: e.target.value }))
                    }
                    placeholder="Marcus Sterling"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Sender Phone</label>
                  <input
                    required
                    value={directForm.pickupContactPhone}
                    onChange={(e) =>
                      setDirectForm((p) => ({ ...p, pickupContactPhone: e.target.value }))
                    }
                    placeholder="+1 555-0144"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Recipient Name</label>
                  <input
                    required
                    value={directForm.recipientName}
                    onChange={(e) => setDirectForm((p) => ({ ...p, recipientName: e.target.value }))}
                    placeholder="Savannah Port Receiving"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Recipient Phone</label>
                  <input
                    required
                    value={directForm.recipientPhone}
                    onChange={(e) =>
                      setDirectForm((p) => ({ ...p, recipientPhone: e.target.value }))
                    }
                    placeholder="+1 912-555-0188"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Delivery City</label>
                  <input
                    required
                    value={directForm.deliveryCity}
                    onChange={(e) => setDirectForm((p) => ({ ...p, deliveryCity: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Delivery Address</label>
                  <input
                    required
                    value={directForm.deliveryAddress}
                    onChange={(e) =>
                      setDirectForm((p) => ({ ...p, deliveryAddress: e.target.value }))
                    }
                    placeholder="1180 Ocean Terminal Blvd"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Assigned Driver Name</label>
                  <input
                    required
                    value={directForm.driverName}
                    onChange={(e) => setDirectForm((p) => ({ ...p, driverName: e.target.value }))}
                    placeholder="Elena Cruz"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Driver Phone</label>
                  <input
                    required
                    value={directForm.driverPhone}
                    onChange={(e) => setDirectForm((p) => ({ ...p, driverPhone: e.target.value }))}
                    placeholder="+1 201-555-0155"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Vehicle Make/Model</label>
                  <input
                    required
                    value={directForm.vehicleMakeModel}
                    onChange={(e) =>
                      setDirectForm((p) => ({ ...p, vehicleMakeModel: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-bold text-slate-300">Vehicle Color</label>
                    <input
                      required
                      value={directForm.vehicleColor}
                      onChange={(e) =>
                        setDirectForm((p) => ({ ...p, vehicleColor: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-300">License Plate</label>
                    <input
                      required
                      value={directForm.licensePlate}
                      onChange={(e) => setDirectForm((p) => ({ ...p, licensePlate: e.target.value }))}
                      placeholder="NJ-HST-201"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono uppercase text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Dispatch Hub (Optional)</label>
                  <select
                    value={directForm.initialLocationId}
                    onChange={(e) => {
                      const hub = hubs.find((h) => h.id === e.target.value);
                      setDirectForm((p) => ({
                        ...p,
                        initialLocationId: e.target.value,
                        initialLocationName: hub ? hub.name : `${p.pickupCity || 'Local'} Dispatch`,
                        initialCity: hub ? hub.city : p.pickupCity,
                        initialCountry: hub ? hub.country : p.initialCountry
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  >
                    <option value="">Custom Origin</option>
                    {hubs.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.code} — {h.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Driver Photo (Optional)</label>
                  <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 font-bold text-sky-300 hover:bg-sky-500/20">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingPhoto ? 'Uploading...' : directForm.driverPhotoUrl ? 'Photo Attached ✓' : 'Upload Driver Photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => void handlePhotoUpload(e.target.files?.[0], 'direct')}
                    />
                  </label>
                </div>
              </div>

              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={directForm.publicTrackingRequested}
                  onChange={(e) =>
                    setDirectForm((p) => ({ ...p, publicTrackingRequested: e.target.checked }))
                  }
                />
                Allow Public Recipient Tracking ID without login
              </label>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowDirectCreate(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-500 px-5 py-2 font-extrabold text-harbor-950 hover:bg-sky-400"
                >
                  {submitting ? 'Creating...' : 'Create & Issue Tracking ID'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
