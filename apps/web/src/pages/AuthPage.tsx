import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, KeyRound, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requiresTotp, setRequiresTotp] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordChecks = [
    { label: '10+ characters', ok: password.length >= 10 },
    { label: 'Upper & lower case', ok: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: 'Number & symbol', ok: /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password) }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await login({
          email,
          password,
          totpCode: requiresTotp ? totpCode : undefined
        });
        if (res.requiresTotp) {
          setRequiresTotp(true);
          return;
        }
        if (res.user) {
          navigate(res.user.role === 'ADMIN' ? '/admin' : '/dashboard');
        }
      } else {
        const user = await register({
          fullName,
          email,
          phone,
          companyName,
          password
        });
        navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-stone-50 lg:grid-cols-12">
      {/* Left Brand Showcase Column */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-harbor-950 p-10 text-white lg:col-span-5 lg:flex">
        <div className="harbor-grid-bg absolute inset-0" />
        <div className="pointer-events-none absolute -right-20 top-24 h-72 w-72 rounded-full bg-sky-500/15 blur-[90px]" />

        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 p-1.5 ring-1 ring-slate-700/80">
              <img
                src="/images/harborstone-mark.png"
                alt="HarborStone Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="text-lg font-extrabold">HarborStone Transport</span>
          </Link>

          <h2 className="mt-10 text-3xl font-extrabold leading-tight">
            Protected Shipments. Verified Driver Handoffs.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Unified secure access for HarborStone clients and dispatch administrators. Sign in to manage pickup orders, track shipments, or update live route checkpoints.
          </p>

          <div className="relative mt-8 overflow-hidden rounded-3xl border border-slate-800 bg-harbor-900">
            <img
              src="/images/hero-multimodal.jpg"
              alt="HarborStone Air, Ocean and Ground Freight Network"
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        </div>

        <div className="relative mt-6 space-y-2 rounded-2xl border border-slate-800 bg-harbor-900/80 p-5 text-xs text-slate-300">
          <div className="flex items-center gap-2 font-bold text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            OWASP ASVS Hardened Authentication
          </div>
          <p>
            HttpOnly SameSite=Strict sessions, CSRF verification, scrypt KDF hashing, optional TOTP 2FA, and automatic role-based workspace routing.
          </p>
        </div>
      </div>

      {/* Right Unified Sign In / Registration Form */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-harbor-card sm:p-9"
        >
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-extrabold text-harbor-950">
                {mode === 'login' ? 'Sign In to HarborStone' : 'Create Client Account'}
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                {mode === 'login'
                  ? 'Enter your credentials to access your HarborStone workspace'
                  : 'Register to submit pickup orders and track private shipments'}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-harbor-950 text-sky-300">
              {mode === 'login' ? <KeyRound className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Full Name</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Phone</label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Company (Optional)
                    </label>
                    <input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Organization name"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Email Address</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Password</label>
              <input
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              {mode === 'register' && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {passwordChecks.map((c) => (
                    <span
                      key={c.label}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        c.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {c.ok ? '✓ ' : '· '}
                      {c.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {mode === 'login' && requiresTotp && (
              <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-harbor-900">
                  <Lock className="h-3.5 w-3.5 text-sky-600" />
                  6-Digit Authenticator Code (2FA)
                </label>
                <input
                  required
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="mt-1 w-full rounded-xl border border-sky-300 bg-white px-3.5 py-2.5 text-center font-mono text-lg tracking-widest focus:border-sky-500 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-harbor-950 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-harbor-800 disabled:opacity-60"
            >
              {submitting
                ? 'Authenticating...'
                : mode === 'login'
                  ? requiresTotp
                    ? 'Verify 2FA & Sign In'
                    : 'Sign In'
                  : 'Create HarborStone Account'}
              <ArrowRight className="h-4 w-4 text-sky-300" />
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
            <Link to="/" className="font-semibold hover:text-harbor-900">
              ← Back to Home
            </Link>
            {mode === 'login' ? (
              <Link to="/register" className="font-bold text-sky-700 hover:underline">
                Need an account? Register
              </Link>
            ) : (
              <Link to="/login" className="font-bold text-sky-700 hover:underline">
                Already registered? Sign In
              </Link>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
