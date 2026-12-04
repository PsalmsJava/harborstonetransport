import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ClipboardCheck,
  Command,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  Package,
  Radio,
  Settings,
  ShieldAlert,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CommandPalette } from '../../components/CommandPalette';

export function AdminLayout({ liveConnected }: { liveConnected?: boolean }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navItems = [
    { label: 'Dispatch Overview', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Orders & Driver Approval', to: '/admin/orders', icon: ClipboardCheck },
    { label: 'Packages & Locations', to: '/admin/packages', icon: Package },
    { label: 'Hubs & Terminals', to: '/admin/locations', icon: MapPinned },
    { label: 'Policies Manager', to: '/admin/policies', icon: FileText },
    { label: 'App Settings (CMS)', to: '/admin/settings', icon: Settings },
    { label: 'Users & Audit Logs', to: '/admin/users', icon: ShieldAlert }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <CommandPalette role="ADMIN" open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 flex-col border-r border-slate-800/90 bg-harbor-950 transition-transform lg:static lg:flex lg:translate-x-0 ${
            mobileOpen ? 'flex translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 p-1.5 ring-1 ring-slate-700/70">
                <img
                  src="/images/harborstone-mark.png"
                  alt="HarborStone Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <div className="text-sm font-extrabold text-white">HarborStone Admin</div>
                <div className="text-[11px] font-medium text-sky-400">Dispatch Control Center</div>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-1.5 px-3 py-5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-sky-500/15 text-white'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="admin-nav-pill"
                          className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-sky-400"
                        />
                      )}
                      <Icon className={`h-4 w-4 ${isActive ? 'text-sky-400' : ''}`} />
                      {item.label}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="space-y-2.5 border-t border-slate-800 p-4">
            <Link
              to="/"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-sky-500/50 hover:text-white"
            >
              <Globe className="h-3.5 w-3.5 text-sky-400" />
              View Live Public Site
            </Link>
            <div className="rounded-xl bg-harbor-900/90 p-3">
              <div className="truncate text-xs font-bold text-white">{user?.fullName}</div>
              <div className="truncate text-[11px] text-slate-400">{user?.email}</div>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur-md sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-800 p-2 text-slate-300 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                HarborStone Transport · Dispatch Command
              </div>
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-slate-700 md:inline-flex"
              >
                <Command className="h-3 w-3 text-sky-400" />
                <span>Jump</span>
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
              </button>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                liveConnected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              <Radio className={`h-3 w-3 ${liveConnected ? 'animate-pulse text-emerald-400' : ''}`} />
              {liveConnected ? 'Admin Telemetry Connected' : 'Standby'}
            </span>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
