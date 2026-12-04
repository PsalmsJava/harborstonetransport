import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  companyName: string | null;
  role: 'OWNER' | 'ADMIN';
  isActive: boolean;
  totpEnabled: boolean;
  createdAt: string;
  _count: { orders: number; packages: number };
}

interface AuditLogRow {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
  ipAddress: string;
  createdAt: string;
}

export function AdminUsersAuditPage({ refreshKey }: { refreshKey: number }) {
  const { user: currentUser } = useAuth();
  const { pushToast } = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [logQuery, setLogQuery] = useState('');

  const loadAll = useCallback(async () => {
    const params = new URLSearchParams();
    if (logQuery.trim()) params.set('q', logQuery.trim());
    const [uRes, lRes] = await Promise.all([
      apiRequest<{ users: AdminUserRow[] }>('/api/admin/users'),
      apiRequest<{ logs: AuditLogRow[] }>(`/api/admin/audit-logs?${params.toString()}`)
    ]);
    setUsers(uRes.users);
    setLogs(lRes.logs);
  }, [logQuery]);

  useEffect(() => {
    void loadAll();
  }, [loadAll, refreshKey]);

  const toggleActive = async (row: AdminUserRow) => {
    try {
      await apiRequest(`/api/admin/users/${row.id}`, {
        method: 'PATCH',
        json: { isActive: !row.isActive }
      });
      pushToast({
        tone: 'info',
        title: `Account ${row.isActive ? 'Suspended' : 'Activated'}`,
        description: `${row.email} status updated.`
      });
      await loadAll();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'User update failed',
        description: err instanceof ApiError ? err.message : 'Unable to update user.'
      });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Accounts & Security Audit Log</h1>
        <p className="text-sm text-slate-400">
          Manage Package Owner accounts and inspect every recorded authentication and dispatch event.
        </p>
      </div>

      {/* Users Table */}
      <section className="overflow-hidden rounded-3xl border border-slate-800 bg-harbor-950">
        <div className="border-b border-slate-800 px-6 py-4">
          <h2 className="text-base font-extrabold text-white">Registered Accounts ({users.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/60 text-slate-400">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Shipments</th>
                <th className="px-5 py-3">2FA</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-900/40">
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-white">{u.fullName}</div>
                    <div className="text-slate-400">{u.email}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                        u.role === 'ADMIN'
                          ? 'bg-sky-500/15 text-sky-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-300">
                    {u._count.packages} pkgs · {u._count.orders} orders
                  </td>
                  <td className="px-5 py-3.5">
                    {u.totpEnabled ? (
                      <span className="text-emerald-400 font-semibold">Enabled</span>
                    ) : (
                      <span className="text-slate-500">Off</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`font-semibold ${
                        u.isActive ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {u.id !== currentUser?.id && (
                      <button
                        type="button"
                        onClick={() => void toggleActive(u)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1 font-bold ${
                          u.isActive
                            ? 'border-rose-500/30 text-rose-300 hover:bg-rose-500/10'
                            : 'border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10'
                        }`}
                      >
                        {u.isActive ? (
                          <>
                            <UserX className="h-3.5 w-3.5" /> Suspend
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" /> Activate
                          </>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Immutable Audit Log */}
      <section className="rounded-3xl border border-slate-800 bg-harbor-950 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Immutable OWASP Security & Dispatch Audit Trail
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={logQuery}
              onChange={(e) => setLogQuery(e.target.value)}
              placeholder="Search actor, HST code, action..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-xs text-white"
            />
          </div>
        </div>

        <div className="space-y-2">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-sky-300">{log.action}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                    {log.resourceType}:{log.resourceId}
                  </span>
                </div>
                <p className="mt-1 text-slate-200">{log.summary}</p>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {log.actorEmail} ({log.actorRole}) · IP {log.ipAddress}
                </div>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
