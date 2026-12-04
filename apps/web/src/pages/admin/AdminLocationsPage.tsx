import { useCallback, useEffect, useState } from 'react';
import { MapPin, Plus, Trash2, X } from 'lucide-react';
import { HUB_TYPES } from '@harborstone/shared';
import { apiRequest, ApiError } from '../../lib/api';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { useToast } from '../../context/ToastContext';
import type { LocationHubDto } from '../../types/domain';

export function AdminLocationsPage() {
  const { reloadConfig } = usePublicConfig();
  const { pushToast } = useToast();
  const [locations, setLocations] = useState<LocationHubDto[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: 'HST-HUB-',
    name: '',
    hubType: 'GROUND_DEPOT',
    address: '',
    city: '',
    stateProvince: '',
    country: 'United States',
    latitude: '32.7765',
    longitude: '-79.9311',
    phone: '+1 (800) 555-0100',
    isActive: true
  });
  const [error, setError] = useState<string | null>(null);

  const loadLocations = useCallback(async () => {
    const res = await apiRequest<{ locations: LocationHubDto[] }>('/api/admin/locations');
    setLocations(res.locations);
  }, []);

  useEffect(() => {
    void loadLocations();
  }, [loadLocations]);

  const openCreate = () => {
    setEditingId(null);
    setError(null);
    setForm({
      code: 'HST-HUB-',
      name: '',
      hubType: 'GROUND_DEPOT',
      address: '',
      city: '',
      stateProvince: '',
      country: 'United States',
      latitude: '32.7765',
      longitude: '-79.9311',
      phone: '+1 (800) 555-0100',
      isActive: true
    });
    setShowModal(true);
  };

  const openEdit = (loc: LocationHubDto) => {
    setEditingId(loc.id);
    setError(null);
    setForm({
      code: loc.code,
      name: loc.name,
      hubType: loc.hubType,
      address: loc.address || '',
      city: loc.city,
      stateProvince: loc.stateProvince,
      country: loc.country,
      latitude: String(loc.latitude),
      longitude: String(loc.longitude),
      phone: loc.phone || '',
      isActive: loc.isActive ?? true
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude)
      };
      if (editingId) {
        await apiRequest(`/api/admin/locations/${editingId}`, {
          method: 'PATCH',
          json: payload
        });
      } else {
        await apiRequest('/api/admin/locations', {
          method: 'POST',
          json: payload
        });
      }
      setShowModal(false);
      pushToast({
        tone: 'success',
        title: editingId ? 'Hub Updated' : 'Hub Created',
        description: `${form.code} (${form.city}) saved to HarborStone Network.`
      });
      await loadLocations();
      await reloadConfig();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save hub');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/locations/${id}`, { method: 'DELETE' });
      pushToast({ tone: 'info', title: 'Hub Removed', description: 'Location removed from active directory.' });
      await loadLocations();
      await reloadConfig();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Unable to delete hub',
        description: err instanceof ApiError ? err.message : 'Delete failed.'
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">HarborStone Hubs & Locations</h1>
          <p className="text-sm text-slate-400">
            Manage dispatch terminals, customs gateways, and coordinate hubs used across package routes.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-extrabold text-harbor-950 hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" />
          Add HarborStone Hub
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {locations.map((loc) => (
          <div
            key={loc.id}
            className="rounded-3xl border border-slate-800 bg-harbor-950 p-5 shadow-lg"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-lg bg-sky-500/15 px-2.5 py-1 font-mono text-xs font-bold text-sky-300">
                {loc.code}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  loc.isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {loc.isActive ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>
            <h3 className="mt-3 text-base font-extrabold text-white">{loc.name}</h3>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-sky-400" />
              {loc.city}, {loc.stateProvince}, {loc.country}
            </div>
            <div className="mt-2 font-mono text-[11px] text-slate-500">
              {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
            </div>
            <div className="mt-4 flex gap-2 border-t border-slate-800 pt-3 text-xs">
              <button
                type="button"
                onClick={() => openEdit(loc)}
                className="flex-1 rounded-xl border border-slate-700 py-1.5 font-bold text-slate-200 hover:bg-slate-800"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(loc.id)}
                className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-rose-300 hover:bg-rose-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-harbor-950 p-6 text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h2 className="text-lg font-extrabold text-white">
                {editingId ? 'Edit HarborStone Hub' : 'Create HarborStone Hub'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {error && (
              <div className="mt-3 rounded-xl bg-rose-500/15 p-3 text-xs font-semibold text-rose-200">
                {error}
              </div>
            )}
            <form onSubmit={handleSave} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Hub Code (HST-*)</label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Hub Type</label>
                  <select
                    value={form.hubType}
                    onChange={(e) => setForm((p) => ({ ...p, hubType: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  >
                    {HUB_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold text-slate-300">Facility Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold text-slate-300">Street Address</label>
                  <input
                    required
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">City</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">State / Province</label>
                  <input
                    required
                    value={form.stateProvince}
                    onChange={(e) => setForm((p) => ({ ...p, stateProvince: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Country</label>
                  <input
                    required
                    value={form.country}
                    onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Dispatch Phone</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={form.latitude}
                    onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-300">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={form.longitude}
                    onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                Hub is active and visible on public network directory
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 px-5 py-2 font-extrabold text-harbor-950 hover:bg-sky-400"
                >
                  Save Hub
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
