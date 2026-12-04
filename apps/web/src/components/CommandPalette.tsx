import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Command, Package, Search, Shield, X } from 'lucide-react';

interface QuickEntry {
  label: string;
  hint: string;
  to: string;
}

export function CommandPalette({
  role,
  open,
  onClose
}: {
  role: 'OWNER' | 'ADMIN';
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const entries: QuickEntry[] =
    role === 'ADMIN'
      ? [
          { label: 'Dispatch Overview', hint: 'KPIs & live audit stream', to: '/admin' },
          { label: 'Approve Orders & Assign Drivers', hint: 'Pending pickup queue', to: '/admin/orders' },
          { label: 'Update Package Locations', hint: 'Rapid dispatch console', to: '/admin/packages' },
          { label: 'Manage Hubs & Terminals', hint: 'HST-HUB-* coordinates', to: '/admin/locations' },
          { label: 'Policies CMS', hint: 'Edit & publish Markdown policies', to: '/admin/policies' },
          { label: 'Application Branding & CMS', hint: 'Hero, alerts & service tiers', to: '/admin/settings' },
          { label: 'Users & Security Audit Log', hint: 'Accounts & OWASP trail', to: '/admin/users' }
        ]
      : [
          { label: 'Owner Dashboard', hint: 'Active shipments & driver cards', to: '/dashboard' },
          { label: 'Track a Package', hint: 'Inspect HST-TRK-* telemetry', to: '/dashboard/track' },
          { label: 'Schedule New Pickup Order', hint: 'Submit order to dispatch', to: '/dashboard/orders/new' },
          { label: 'Shipment & Order History', hint: 'Exportable CSV & logs', to: '/dashboard/history' },
          { label: 'Account Security & 2FA', hint: 'TOTP, sessions & password', to: '/dashboard/security' }
        ];

  const trimmed = query.trim().toUpperCase();
  const isTrackingQuery = trimmed.startsWith('HST-TRK-');

  const filtered = entries.filter(
    (e) =>
      e.label.toLowerCase().includes(query.toLowerCase()) ||
      e.hint.toLowerCase().includes(query.toLowerCase())
  );

  const go = (to: string) => {
    onClose();
    setQuery('');
    navigate(to);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] flex items-start justify-center bg-harbor-950/75 p-4 pt-20 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-700 bg-harbor-950 text-slate-100 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3.5">
              <Search className="h-4 w-4 text-sky-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to page or paste HST-TRK-... code"
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {isTrackingQuery && (
                <button
                  type="button"
                  onClick={() =>
                    go(
                      role === 'ADMIN'
                        ? '/admin/packages'
                        : `/dashboard/packages/${encodeURIComponent(trimmed)}`
                    )
                  }
                  className="mb-1 flex w-full items-center justify-between rounded-2xl bg-sky-500/15 px-3.5 py-3 text-left text-xs font-bold text-sky-200 hover:bg-sky-500/25"
                >
                  <span className="flex items-center gap-2 font-mono">
                    <Package className="h-4 w-4 text-sky-400" />
                    Inspect {trimmed}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              {filtered.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => go(item.to)}
                  className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left transition hover:bg-slate-900"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{item.label}</div>
                    <div className="text-xs text-slate-400">{item.hint}</div>
                  </div>
                  {role === 'ADMIN' ? (
                    <Shield className="h-3.5 w-3.5 text-slate-500" />
                  ) : (
                    <Command className="h-3.5 w-3.5 text-slate-500" />
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
