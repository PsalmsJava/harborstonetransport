import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { ANNOUNCEMENT_LEVELS } from '@harborstone/shared';
import { apiRequest, ApiError } from '../../lib/api';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { useToast } from '../../context/ToastContext';
import type { PublicAppSettings } from '../../types/domain';

export function AdminSettingsPage() {
  const { settings, reloadConfig } = usePublicConfig();
  const { pushToast } = useToast();
  const [form, setForm] = useState<PublicAppSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setForm(settings);
    }
  }, [settings]);

  if (!form) {
    return <div className="py-12 text-center text-sm text-slate-400">Loading settings...</div>;
  }

  const updateTier = (index: number, field: string, value: string) => {
    setForm((prev) => {
      if (!prev) return prev;
      const next = [...prev.serviceTiers];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, serviceTiers: next };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        json: form
      });
      await reloadConfig();
      const msg = 'Application branding, announcement banner, and service tiers updated live.';
      setFeedback(msg);
      pushToast({ tone: 'success', title: 'Application Settings Updated', description: msg });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">
          Dynamic Application Content & Brand CMS
        </h1>
        <p className="text-sm text-slate-400">
          Update HarborStone homepage messaging, operational alerts, contact channels, and service tiers across the entire platform.
        </p>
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

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        <section className="rounded-3xl border border-slate-800 bg-harbor-950 p-6 space-y-4">
          <h2 className="text-base font-extrabold text-white">Branding & Hero Messaging</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-300">Company Name</label>
              <input
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-300">Tagline</label>
              <input
                required
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-slate-300">Hero Headline</label>
              <input
                required
                value={form.heroHeadline}
                onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-slate-300">Hero Subheadline</label>
              <textarea
                rows={2}
                required
                value={form.heroSubheadline}
                onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-800 bg-harbor-950 p-6 space-y-4">
          <h2 className="text-base font-extrabold text-white">Live Announcement Banner</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex items-center gap-2 text-slate-200">
              <input
                type="checkbox"
                checked={form.announcementEnabled}
                onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
              />
              Show Banner Across Site
            </label>
            <div>
              <select
                value={form.announcementLevel}
                onChange={(e) =>
                  setForm({ ...form, announcementLevel: e.target.value as PublicAppSettings['announcementLevel'] })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              >
                {ANNOUNCEMENT_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <input
                value={form.announcementText}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                placeholder="Banner message..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-800 bg-harbor-950 p-6 space-y-4">
          <h2 className="text-base font-extrabold text-white">Dispatch Contact & Operations</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-300">Support Email</label>
              <input
                type="email"
                required
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-300">Support Phone</label>
              <input
                required
                value={form.supportPhone}
                onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-300">HQ Address</label>
              <input
                required
                value={form.hqAddress}
                onChange={(e) => setForm({ ...form, hqAddress: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-300">Dispatch Hours</label>
              <input
                required
                value={form.dispatchHours}
                onChange={(e) => setForm({ ...form, dispatchHours: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-800 bg-harbor-950 p-6 space-y-4">
          <h2 className="text-base font-extrabold text-white">Service Tiers</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {form.serviceTiers.map((tier, idx) => (
              <div key={tier.tier} className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="font-mono text-[10px] font-bold text-sky-400">{tier.tier}</div>
                <input
                  value={tier.title}
                  onChange={(e) => updateTier(idx, 'title', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 font-bold text-white"
                />
                <input
                  value={tier.subtitle}
                  onChange={(e) => updateTier(idx, 'subtitle', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-300"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={tier.transitWindow}
                    onChange={(e) => updateTier(idx, 'transitWindow', e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-300"
                  />
                  <input
                    value={tier.baseRateLabel}
                    onChange={(e) => updateTier(idx, 'baseRateLabel', e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sky-300"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-xs font-extrabold text-harbor-950 hover:bg-sky-400"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Publishing...' : 'Publish Application Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
