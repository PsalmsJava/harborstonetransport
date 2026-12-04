import { useCallback, useEffect, useState } from 'react';
import { Copy, KeyRound, Laptop, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface SessionInfo {
  id: string;
  ipAddress: string;
  userAgent: string;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export function SecuritySettingsPage() {
  const { user, refreshMe } = useAuth();
  const { pushToast } = useToast();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [totpMsg, setTotpMsg] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    const res = await apiRequest<{ sessions: SessionInfo[] }>('/api/auth/sessions');
    setSessions(res.sessions);
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErr(null);
    setPwMsg(null);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        json: { currentPassword, newPassword }
      });
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Password updated. All other active sessions have been revoked.');
      void loadSessions();
    } catch (err) {
      setPwErr(err instanceof ApiError ? err.message : 'Unable to update password');
    }
  };

  const startTotpSetup = async () => {
    setTotpMsg(null);
    const res = await apiRequest<{ secret: string; otpauthUri: string }>('/api/auth/2fa/setup', {
      method: 'POST'
    });
    setTotpSecret(res.secret);
    setTotpUri(res.otpauthUri);
  };

  const enableTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setTotpMsg(null);
    try {
      await apiRequest('/api/auth/2fa/enable', {
        method: 'POST',
        json: { code: totpCode }
      });
      setTotpSecret(null);
      setTotpUri(null);
      setTotpCode('');
      setTotpMsg('Two-factor authentication is now active on your account.');
      await refreshMe();
    } catch (err) {
      setTotpMsg(err instanceof ApiError ? err.message : 'Invalid verification code');
    }
  };

  const disableTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/auth/2fa/disable', {
        method: 'POST',
        json: { code: totpCode }
      });
      setTotpCode('');
      setTotpMsg('Two-factor authentication disabled.');
      await refreshMe();
    } catch (err) {
      setTotpMsg(err instanceof ApiError ? err.message : 'Invalid code');
    }
  };

  const revokeSession = async (id: string) => {
    try {
      await apiRequest(`/api/auth/sessions/${id}`, { method: 'DELETE' });
      pushToast({ tone: 'info', title: 'Session Revoked', description: 'Remote session signed out.' });
      void loadSessions();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Unable to revoke session',
        description: err instanceof ApiError ? err.message : 'Please try again.'
      });
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-harbor-900">Account & OWASP Security</h1>
        <p className="text-sm text-slate-600">
          Manage your password, Authenticator 2FA, and active server-side sessions.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Password Rotation */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-harbor-900">
            <KeyRound className="h-4 w-4 text-sky-600" />
            Rotate Password
          </h2>
          {pwMsg && (
            <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
              {pwMsg}
            </div>
          )}
          {pwErr && (
            <div className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {pwErr}
            </div>
          )}
          <form onSubmit={handlePasswordChange} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">New Strong Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-harbor-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-harbor-800"
            >
              Update Password & Revoke Others
            </button>
          </form>
        </section>

        {/* TOTP 2FA */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-harbor-900">
            <Smartphone className="h-4 w-4 text-sky-600" />
            Two-Factor Authentication (TOTP)
          </h2>
          <p className="mt-2 text-xs text-slate-600">
            Status:{' '}
            <strong className={user?.totpEnabled ? 'text-emerald-700' : 'text-amber-700'}>
              {user?.totpEnabled ? 'Protected with Authenticator 2FA' : 'Not Enrolled'}
            </strong>
          </p>

          {totpMsg && (
            <div className="mt-3 rounded-xl bg-sky-50 p-3 text-xs font-semibold text-sky-800">
              {totpMsg}
            </div>
          )}

          {!user?.totpEnabled && !totpSecret && (
            <button
              type="button"
              onClick={() => void startTotpSetup()}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700"
            >
              <ShieldCheck className="h-4 w-4" />
              Set Up Authenticator 2FA
            </button>
          )}

          {totpSecret && (
            <form onSubmit={enableTotp} className="mt-4 space-y-3">
              <div className="rounded-xl bg-stone-50 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-700">Manual Secret Key:</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(totpSecret);
                      pushToast({ tone: 'info', title: '2FA Secret Copied' });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-sky-700 shadow-sm hover:bg-sky-50"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                </div>
                <div className="mt-1 select-all break-all font-mono font-bold text-harbor-900">
                  {totpSecret}
                </div>
                {totpUri && (
                  <div className="mt-2 break-all font-mono text-[10px] text-slate-500">
                    {totpUri}
                  </div>
                )}
              </div>
              <input
                required
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Verify & Enable 2FA
              </button>
            </form>
          )}

          {user?.totpEnabled && (
            <form onSubmit={disableTotp} className="mt-4 space-y-3">
              <input
                required
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter current 6-digit code to disable"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
              />
              <button
                type="submit"
                className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                Disable 2FA
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Active Sessions */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-harbor-900">
          <Laptop className="h-4 w-4 text-sky-600" />
          Active Authenticated Sessions
        </h2>
        <div className="space-y-2.5">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-stone-50/70 p-4 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-bold text-harbor-900">
                  <span>IP: {s.ipAddress}</span>
                  {s.isCurrent && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      Current Session
                    </span>
                  )}
                </div>
                <div className="mt-1 truncate text-slate-500">{s.userAgent}</div>
                <div className="mt-0.5 text-slate-400">
                  Last active: {new Date(s.lastActiveAt).toLocaleString()}
                </div>
              </div>
              {!s.isCurrent && (
                <button
                  type="button"
                  onClick={() => void revokeSession(s.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
