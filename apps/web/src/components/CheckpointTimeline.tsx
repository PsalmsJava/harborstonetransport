import { motion } from 'framer-motion';
import { Clock, MapPin } from 'lucide-react';
import { PackageStatusBadge } from './StatusBadge';
import type { CheckpointDto } from '../types/domain';

export function CheckpointTimeline({ checkpoints }: { checkpoints: CheckpointDto[] }) {
  if (checkpoints.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
        No checkpoint scans recorded yet.
      </div>
    );
  }

  return (
    <div className="relative space-y-4 pl-6 before:absolute before:bottom-3 before:left-2.5 before:top-3 before:w-0.5 before:bg-slate-200">
      {checkpoints.map((cp, index) => (
        <motion.div
          key={cp.id}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, delay: Math.min(index * 0.05, 0.35) }}
          className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <span
            className={`absolute -left-[22px] top-5 h-3.5 w-3.5 rounded-full border-2 border-white shadow ${
              index === 0 ? 'bg-sky-500 ring-4 ring-sky-500/20' : 'bg-slate-400'
            }`}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <PackageStatusBadge status={cp.status} />
            <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              {new Date(cp.recordedAt).toLocaleString()}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-sm font-bold text-harbor-900">
            <MapPin className="h-4 w-4 text-sky-600" />
            <span>
              {cp.locationName} — {cp.city}, {cp.country}
            </span>
          </div>

          <p className="mt-1 text-sm leading-relaxed text-slate-600">{cp.remarks}</p>
        </motion.div>
      ))}
    </div>
  );
}
