import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, LogOut, Menu, Shield, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePublicConfig } from '../context/PublicConfigContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const { settings } = usePublicConfig();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const announcementTone =
    settings?.announcementLevel === 'URGENT'
      ? 'bg-rose-600 text-white'
      : settings?.announcementLevel === 'ADVISORY'
        ? 'bg-amber-400 text-harbor-950'
        : 'bg-harbor-950 text-sky-200 border-b border-slate-800/80';

  const navItems = [
    { label: 'Overview', to: '/' },
    { label: 'Track Shipment', to: '/track' },
    { label: 'Policies', to: '/policies' }
  ];

  return (
    <header className="sticky top-0 z-40 no-print">
      {settings?.announcementEnabled && settings.announcementText && (
        <div className={`px-4 py-2 text-center text-xs font-semibold ${announcementTone}`}>
          <span className="mx-auto flex max-w-7xl items-center justify-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            {settings.announcementText}
          </span>
        </div>
      )}

      <div className="border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="group flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-harbor-950 p-1.5 shadow-md transition group-hover:scale-105">
              <img
                src="/images/harborstone-mark.png"
                alt="HarborStone Transport Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-harbor-950">
                {settings?.companyName || 'HarborStone Transport'}
              </div>
              <div className="hidden text-[11px] font-medium text-slate-500 sm:block">
                {settings?.tagline || 'Precision Maritime & Overland Freight Dispatch'}
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 rounded-2xl border border-slate-200/80 bg-stone-50/80 p-1 md:flex">
            {navItems.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative rounded-xl px-4 py-1.5 text-sm font-semibold transition ${
                    active ? 'text-white' : 'text-slate-600 hover:text-harbor-950'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="public-nav-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-harbor-950 shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                  className="inline-flex items-center gap-2 rounded-xl bg-harbor-950 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-harbor-800 sm:text-sm"
                >
                  {user.role === 'ADMIN' ? (
                    <>
                      <Shield className="h-4 w-4 text-sky-400" />
                      Admin Console
                    </>
                  ) : (
                    <>
                      <User className="h-4 w-4 text-sky-400" />
                      Client Portal
                    </>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out"
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-harbor-950 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-harbor-800"
                >
                  Create Account
                  <ArrowRight className="h-4 w-4 text-sky-400" />
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 md:hidden"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-slate-200 bg-white px-4 pb-4 pt-2 md:hidden"
            >
              <div className="space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-100"
                  >
                    {item.label}
                  </Link>
                ))}
                {!user ? (
                  <div className="flex gap-2 pt-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 rounded-xl border border-slate-200 py-2 text-center text-xs font-bold text-harbor-900"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 rounded-xl bg-harbor-950 py-2 text-center text-xs font-bold text-white"
                    >
                      Register
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void logout();
                    }}
                    className="mt-2 w-full rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700"
                  >
                    Sign Out
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
