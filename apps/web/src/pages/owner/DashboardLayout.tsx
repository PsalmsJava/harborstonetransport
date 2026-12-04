import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Command,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  Radio,
  Search,
  ShieldCheck,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CommandPalette } from '../../components/CommandPalette';

export function DashboardLayout({ liveConnected }: { liveConnected?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [quickCode, setQuickCode] = useState('');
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
    { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
    { label: 'Track Package', to: '/dashboard/track', icon: Search },
    { label: 'New Pickup Order', to: '/dashboard/orders/new', icon: PackagePlus },
    { label: 'Shipment History', to: '/dashboard/history', icon: History },
    { label: 'Account Security', to: '/dashboard/security', icon: ShieldCheck }
  ];

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/dashboard/packages/${encodeURIComponent(cleaned)}`);
    setQuickCode('');
  };

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900">
      <CommandPalette role="OWNER" open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 flex-col border-r border-slate-800 bg-harbor-950 text-slate-200 transition-transform lg:static lg:flex lg:translate-x-0 ${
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
                <div className="text-sm font-extrabold text-white">HarborStone</div>
                <div className="text-[11px] font-medium text-sky-400">Client Portal</div>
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

          <div className="flex-1 space-y-1.5 px-3 py-5">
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
                          layoutId="owner-nav-pill"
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
          </div>

          <div className="space-y-2.5 border-t border-slate-800 p-4">
            <Link
              to="/"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-sky-500/50 hover:text-white"
            >
              <Globe className="h-3.5 w-3.5 text-sky-400" />
              Public Website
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

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6 no-print">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <form onSubmit={handleQuickSearch} className="relative hidden sm:block">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    value={quickCode}
                    onChange={(e) => setQuickCode(e.target.value)}
                    placeholder="Quick jump: HST-TRK-..."
                    className="w-60 rounded-xl border border-slate-200 bg-stone-50 py-1.5 pl-8 pr-3 font-mono text-xs uppercase text-harbor-900 focus:border-sky-500 focus:bg-white focus:outline-none"
                  />
                </form>
                <button
                  type="button"
                  onClick={() => setCmdOpen(true)}
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-stone-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-stone-100 md:inline-flex"
                >
                  <Command className="h-3 w-3" />
                  <span>Quick Nav</span>
                  <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] shadow-sm">⌘K</kbd>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                    liveConnected
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Radio className={`h-3 w-3 ${liveConnected ? 'animate-pulse text-emerald-500' : ''}`} />
                  {liveConnected ? 'Live Dispatch Feed' : 'Dispatch Ready'}
                </span>
                <Link
                  to="/dashboard/orders/new"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-harbor-950 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-harbor-800"
                >
                  <PackagePlus className="h-3.5 w-3.5 text-sky-300" />
                  New Pickup
                </Link>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
