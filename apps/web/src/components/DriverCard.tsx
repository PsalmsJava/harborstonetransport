import { BadgeCheck, Phone, ShieldCheck, Truck } from 'lucide-react';
import { BrandCodeChip } from './BrandCodeChip';
import type { DriverAssignmentDto } from '../types/domain';

export function DriverCard({
  driver,
  compact = false
}: {
  driver: DriverAssignmentDto | null;
  compact?: boolean;
}) {
  if (!driver) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 text-sm text-slate-500">
        Driver verification badge will appear here once HarborStone Dispatch approves and assigns a courier.
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-harbor-card">
      <div className="absolute right-0 top-0 h-20 w-20 translate-x-6 -translate-y-6 rounded-full bg-sky-500/10" />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-harbor-700">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Verified HarborStone Courier
        </div>
        <BrandCodeChip code={driver.driverCode} />
      </div>

      <div className="flex items-start gap-4">
        {driver.photoUrl ? (
          <img
            src={driver.photoUrl}
            alt={driver.driverName}
            className="h-16 w-16 rounded-xl border border-slate-200 object-cover shadow-sm"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-harbor-900 to-harbor-700 text-lg font-bold text-white shadow-sm">
            {driver.driverName
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h4 className="truncate text-base font-bold text-harbor-900">{driver.driverName}</h4>
            <BadgeCheck className="h-4 w-4 shrink-0 text-sky-600" />
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
            <Truck className="h-3.5 w-3.5 text-slate-400" />
            <span>
              {driver.vehicleColor} {driver.vehicleMakeModel}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-harbor-900">
              Plate: {driver.licensePlate}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <Phone className="h-3 w-3 text-slate-400" />
              {driver.driverPhone}
            </span>
          </div>
        </div>
      </div>

      {!compact && (
        <div className="mt-4 grid gap-2 rounded-xl bg-stone-50 p-3 text-xs text-slate-600 sm:grid-cols-2">
          <div>
            <span className="block font-semibold text-slate-500">Pickup Window</span>
            <span className="font-semibold text-harbor-900">
              {driver.pickupWindowStart} – {driver.pickupWindowEnd}
            </span>
          </div>
          {driver.dispatchNotes && (
            <div>
              <span className="block font-semibold text-slate-500">Dispatch Verification Note</span>
              <span className="text-slate-700">{driver.dispatchNotes}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
