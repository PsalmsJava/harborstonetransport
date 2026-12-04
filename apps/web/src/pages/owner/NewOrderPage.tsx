import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Globe, Lock, PackagePlus, Truck } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { BrandCodeChip } from '../../components/BrandCodeChip';
import type { ShipmentOrderDto } from '../../types/domain';

export function NewOrderPage() {
  const { user } = useAuth();
  const { settings } = usePublicConfig();

  const [form, setForm] = useState({
    packageTitle: '',
    category: 'Commercial Equipment',
    weightKg: '12.5',
    dimensions: '45 x 35 x 30 cm',
    declaredValueUsd: '1500',
    serviceTier: 'HARBOR_EXPRESS',
    pickupAddress: '',
    pickupCity: 'Savannah',
    pickupContactName: user?.fullName || '',
    pickupContactPhone: user?.phone || '',
    recipientName: '',
    recipientEmail: '',
    recipientPhone: '',
    deliveryAddress: '',
    deliveryCity: 'Miami',
    preferredPickupDate: 'Tomorrow 09:00 - 12:00',
    specialInstructions: '',
    publicTrackingRequested: true
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<ShipmentOrderDto | null>(null);

  const updateField = (key: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: ShipmentOrderDto }>('/api/orders', {
        method: 'POST',
        json: {
          ...form,
          weightKg: Number(form.weightKg),
          declaredValueUsd: Number(form.declaredValueUsd)
        }
      });
      setCreatedOrder(res.order);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit pickup order');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-white p-8 shadow-harbor-card"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-harbor-900">
          Pickup Order Submitted to HarborStone Dispatch
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Your order is now in the Admin Dispatch review queue. Once approved, HarborStone will assign your verified pickup driver (vehicle, plate & badge) and issue your <code className="font-mono font-bold">HST-TRK-...</code> Tracking ID.
        </p>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-stone-50 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-slate-500">Order Reference</span>
            <BrandCodeChip code={createdOrder.orderNumber} />
          </div>
          <div className="text-sm font-bold text-harbor-900">{createdOrder.packageTitle}</div>
          <div className="text-xs text-slate-600">
            Route: {createdOrder.pickupCity} → {createdOrder.deliveryCity} · Window:{' '}
            {createdOrder.preferredPickupDate}
          </div>
          <div className="text-xs font-semibold text-sky-700">
            {createdOrder.publicTrackingRequested
              ? 'Public Recipient Tracking requested: you will be able to share your Tracking ID with the recipient without requiring them to sign in.'
              : 'Private Tracking mode: login will be required to track this package.'}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/dashboard"
            className="rounded-xl bg-harbor-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-harbor-800"
          >
            Return to Dashboard
          </Link>
          <button
            type="button"
            onClick={() => setCreatedOrder(null)}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Submit Another Order
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-harbor-900 sm:text-3xl">
          Schedule Shipment Pickup Order
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Submit pickup details to HarborStone Dispatch. Upon Admin approval, you will receive verified incoming Driver Details and an <span className="font-mono font-semibold">HST-TRK</span> Tracking ID.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Cargo Specifications */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-harbor-900">
            <PackagePlus className="h-4 w-4 text-sky-600" />
            1. Package & Service Tier
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">Package Title</label>
              <input
                required
                value={form.packageTitle}
                onChange={(e) => updateField('packageTitle', e.target.value)}
                placeholder="e.g. Precision Marine Sonar Unit"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Category</label>
              <input
                required
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Service Tier</label>
              <select
                value={form.serviceTier}
                onChange={(e) => updateField('serviceTier', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
              >
                {(settings?.serviceTiers || [
                  { tier: 'HARBOR_EXPRESS', title: 'Harbor Express' },
                  { tier: 'PRIORITY_GROUND', title: 'Priority Ground' },
                  { tier: 'MARITIME_FREIGHT', title: 'Maritime Freight' },
                  { tier: 'SECURE_COURIER', title: 'Armored Chain-of-Custody' }
                ]).map((t) => (
                  <option key={t.tier} value={t.tier}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={form.weightKg}
                onChange={(e) => updateField('weightKg', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Dimensions</label>
              <input
                required
                value={form.dimensions}
                onChange={(e) => updateField('dimensions', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Declared Value (USD)
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.declaredValueUsd}
                onChange={(e) => updateField('declaredValueUsd', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Preferred Pickup Date & Window
              </label>
              <input
                required
                value={form.preferredPickupDate}
                onChange={(e) => updateField('preferredPickupDate', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Pickup & Recipient */}
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3.5">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-harbor-900">
              <Truck className="h-4 w-4 text-sky-600" />
              2. Pickup Location
            </h2>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Pickup City</label>
              <input
                required
                value={form.pickupCity}
                onChange={(e) => updateField('pickupCity', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Pickup Street Address</label>
              <input
                required
                value={form.pickupAddress}
                onChange={(e) => updateField('pickupAddress', e.target.value)}
                placeholder="1180 Ocean Terminal Blvd"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Sender Contact Name</label>
              <input
                required
                value={form.pickupContactName}
                onChange={(e) => updateField('pickupContactName', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Sender Phone</label>
              <input
                required
                value={form.pickupContactPhone}
                onChange={(e) => updateField('pickupContactPhone', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3.5">
            <h2 className="text-base font-extrabold text-harbor-900">3. Recipient & Destination</h2>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Destination City</label>
              <input
                required
                value={form.deliveryCity}
                onChange={(e) => updateField('deliveryCity', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Delivery Address</label>
              <input
                required
                value={form.deliveryAddress}
                onChange={(e) => updateField('deliveryAddress', e.target.value)}
                placeholder="1015 Port Blvd, Miami, FL"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Recipient Name</label>
              <input
                required
                value={form.recipientName}
                onChange={(e) => updateField('recipientName', e.target.value)}
                placeholder="Miami Yacht Refit Yard"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Recipient Phone</label>
                <input
                  required
                  value={form.recipientPhone}
                  onChange={(e) => updateField('recipientPhone', e.target.value)}
                  placeholder="+1 (305) 555-0190"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Recipient Email (Optional)
                </label>
                <input
                  type="email"
                  value={form.recipientEmail}
                  onChange={(e) => updateField('recipientEmail', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Special Instructions & Public Tracking Option */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Special Handling / Gate Instructions (Optional)
            </label>
            <textarea
              rows={2}
              value={form.specialInstructions}
              onChange={(e) => updateField('specialInstructions', e.target.value)}
              placeholder="Loading dock access code, fragile seals, gate guard notes..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3.5 rounded-2xl border border-slate-200 bg-stone-50 p-4 transition hover:border-sky-300">
            <input
              type="checkbox"
              checked={form.publicTrackingRequested}
              onChange={(e) => updateField('publicTrackingRequested', e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-harbor-900">
                {form.publicTrackingRequested ? (
                  <Globe className="h-4 w-4 text-sky-600" />
                ) : (
                  <Lock className="h-4 w-4 text-slate-500" />
                )}
                Allow Recipient to Track with Tracking ID Without Logging In
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                When enabled, anyone you share the <span className="font-mono">HST-TRK-...</span> ID with can track transit checkpoints on the public tracking page (sensitive email, phone & street details remain hidden). When unchecked, login is strictly required. You can toggle this anytime after dispatch.
              </p>
            </div>
          </label>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-harbor-900 px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-harbor-800 disabled:opacity-60"
          >
            {submitting ? 'Submitting Pickup Order...' : 'Submit Pickup Order to Dispatch'}
          </button>
        </div>
      </form>
    </div>
  );
}
