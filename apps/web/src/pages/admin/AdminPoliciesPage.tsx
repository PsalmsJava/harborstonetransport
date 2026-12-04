import { useCallback, useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { FileText, Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { useToast } from '../../context/ToastContext';
import type { PolicySummaryDto } from '../../types/domain';

export function AdminPoliciesPage() {
  const { reloadConfig } = usePublicConfig();
  const { pushToast } = useToast();
  const [policies, setPolicies] = useState<PolicySummaryDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    slug: '',
    title: '',
    category: 'Operations',
    summary: '',
    contentMarkdown: '## Section 1\nWrite policy terms here.',
    version: '1.0',
    effectiveDate: '2026-11-30',
    isPublished: true
  });
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPolicies = useCallback(async () => {
    const res = await apiRequest<{ policies: PolicySummaryDto[] }>('/api/admin/policies');
    setPolicies(res.policies);
    if (!selectedId && res.policies[0]) {
      const first = res.policies[0];
      setSelectedId(first.id);
      setForm({
        slug: first.slug,
        title: first.title,
        category: first.category,
        summary: first.summary,
        contentMarkdown: first.contentMarkdown || '',
        version: first.version,
        effectiveDate: first.effectiveDate,
        isPublished: first.isPublished ?? true
      });
    }
  }, [selectedId]);

  useEffect(() => {
    void loadPolicies();
  }, [loadPolicies]);

  const selectPolicy = (p: PolicySummaryDto) => {
    setSelectedId(p.id);
    setFeedback(null);
    setError(null);
    setForm({
      slug: p.slug,
      title: p.title,
      category: p.category,
      summary: p.summary,
      contentMarkdown: p.contentMarkdown || '',
      version: p.version,
      effectiveDate: p.effectiveDate,
      isPublished: p.isPublished ?? true
    });
  };

  const startNew = () => {
    setSelectedId('NEW');
    setFeedback(null);
    setError(null);
    setForm({
      slug: 'new-policy-slug',
      title: 'New HarborStone Policy',
      category: 'Operations',
      summary: 'Short policy summary shown on the HarborStone compliance directory.',
      contentMarkdown: '## 1. Policy Scope\nSpecify HarborStone operational requirements here.',
      version: '1.0',
      effectiveDate: '2026-12-01',
      isPublished: true
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      if (selectedId && selectedId !== 'NEW') {
        await apiRequest(`/api/admin/policies/${selectedId}`, {
          method: 'PATCH',
          json: form
        });
      } else {
        const res = await apiRequest<{ policy: PolicySummaryDto }>('/api/admin/policies', {
          method: 'POST',
          json: form
        });
        setSelectedId(res.policy.id);
      }
      setFeedback('Policy saved safely and published live.');
      pushToast({ tone: 'success', title: 'Policy Published', description: `${form.title} (v${form.version}) saved.` });
      await loadPolicies();
      await reloadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save policy');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/policies/${id}`, { method: 'DELETE' });
      setSelectedId(null);
      pushToast({ tone: 'info', title: 'Policy Deleted', description: 'Policy document removed.' });
      await loadPolicies();
      await reloadConfig();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Unable to delete policy',
        description: err instanceof ApiError ? err.message : 'Delete failed.'
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Policies & Governance CMS</h1>
          <p className="text-sm text-slate-400">
            Author and version public HarborStone policies with sanitized Markdown rendering.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-extrabold text-harbor-950 hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" />
          New Policy Document
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-200">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-2.5 xl:col-span-4">
          {policies.map((p) => (
            <div
              key={p.id}
              onClick={() => selectPolicy(p)}
              className={`cursor-pointer rounded-2xl border p-4 transition ${
                selectedId === p.id
                  ? 'border-sky-500 bg-sky-500/10'
                  : 'border-slate-800 bg-harbor-950 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sky-300">{p.category}</span>
                <span className="font-mono text-slate-400">v{p.version}</span>
              </div>
              <div className="mt-1 font-bold text-white">{p.title}</div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>/{p.slug}</span>
                <span>{p.isPublished ? 'Published' : 'Draft'}</span>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-slate-800 bg-harbor-950 p-6 xl:col-span-8"
        >
          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-300">Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-300">URL Slug</label>
              <input
                required
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value.toLowerCase() }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-300">Category</label>
              <input
                required
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-bold text-slate-300">Version</label>
                <input
                  required
                  value={form.version}
                  onChange={(e) => setForm((p) => ({ ...p, version: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-300">Effective Date</label>
                <input
                  required
                  value={form.effectiveDate}
                  onChange={(e) => setForm((p) => ({ ...p, effectiveDate: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-slate-300">Summary</label>
              <input
                required
                value={form.summary}
                onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Markdown Body (XSS-Safe)
              </label>
              <textarea
                required
                rows={11}
                value={form.contentMarkdown}
                onChange={(e) => setForm((p) => ({ ...p, contentMarkdown: e.target.value }))}
                className="w-full rounded-2xl border border-slate-700 bg-slate-900 p-3 font-mono text-xs text-slate-100"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-300">
                <FileText className="h-3.5 w-3.5 text-sky-400" />
                Live Sanitized Preview
              </div>
              <div className="prose prose-invert prose-sm h-[252px] max-w-none overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <ReactMarkdown>{form.contentMarkdown}</ReactMarkdown>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
              />
              Published on public website
            </label>

            <div className="flex gap-2">
              {selectedId && selectedId !== 'NEW' && (
                <button
                  type="button"
                  onClick={() => void handleDelete(selectedId)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-xs font-extrabold text-harbor-950 hover:bg-sky-400"
              >
                <Save className="h-3.5 w-3.5" />
                Save Policy
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
