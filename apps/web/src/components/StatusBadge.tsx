import { PACKAGE_STATUS_META, type PackageStatus } from '@harborstone/shared';

const TONE_CLASSES: Record<string, string> = {
  sky: 'bg-sky-500/10 text-sky-700 border-sky-500/30',
  indigo: 'bg-indigo-500/10 text-indigo-700 border-indigo-500/30',
  amber: 'bg-amber-500/15 text-amber-800 border-amber-500/35',
  emerald: 'bg-emerald-500/12 text-emerald-700 border-emerald-500/30',
  rose: 'bg-rose-500/12 text-rose-700 border-rose-500/30'
};

const TONE_DOTS: Record<string, string> = {
  sky: 'bg-sky-500',
  indigo: 'bg-indigo-500',
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500'
};

const DARK_TONE_CLASSES: Record<string, string> = {
  sky: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  indigo: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-400/30'
};

export function PackageStatusBadge({
  status,
  dark = false
}: {
  status: string;
  dark?: boolean;
}) {
  const meta = PACKAGE_STATUS_META[status as PackageStatus] ?? {
    label: status,
    tone: 'sky'
  };
  const cls = dark ? DARK_TONE_CLASSES[meta.tone] : TONE_CLASSES[meta.tone];
  const dot = TONE_DOTS[meta.tone];
  const isPulsing =
    status === 'IN_TRANSIT' ||
    status === 'OUT_FOR_DELIVERY' ||
    status === 'PICKUP_ASSIGNED';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cls}`}
    >
      <span className="relative flex h-2 w-2">
        {isPulsing && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${dot}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dot}`} />
      </span>
      {meta.label}
    </span>
  );
}

const ORDER_TONES: Record<string, { label: string; cls: string }> = {
  PENDING_APPROVAL: {
    label: 'Awaiting Dispatch Review',
    cls: 'border-amber-500/35 bg-amber-500/15 text-amber-800'
  },
  APPROVED: {
    label: 'Approved & Dispatched',
    cls: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700'
  },
  REJECTED: {
    label: 'Declined by Dispatch',
    cls: 'border-rose-500/30 bg-rose-500/12 text-rose-700'
  },
  CANCELLED: {
    label: 'Cancelled',
    cls: 'border-slate-300 bg-slate-100 text-slate-600'
  }
};

export function OrderStatusBadge({ status }: { status: string }) {
  const item = ORDER_TONES[status] ?? {
    label: status,
    cls: 'border-slate-300 bg-slate-100 text-slate-700'
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${item.cls}`}>
      {item.label}
    </span>
  );
}
