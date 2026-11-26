import React, { useEffect, useState } from 'react';
import { Building2, Save, Clock, Shield, Bell, CheckCircle2 } from 'lucide-react';
import { coeApi } from '../../services/coeApi';
import { Organization } from '../../types';

export const OrganizationSettings: React.FC = () => {
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    coeApi.getOrganization()
      .then((res) => setOrg(res))
      .catch((err) => console.error("Failed to load organization:", err))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    try {
      setSaving(true);
      await coeApi.updateOrganization(org);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error("Failed to update organization:", err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-zinc-400 font-mono">Loading Organization Governance Settings...</p>
      </div>
    );
  }

  if (!org) return null;

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between p-6 rounded-3xl bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-950 border border-zinc-800 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-zinc-100">Organization & Governance</h1>
            <p className="text-xs text-zinc-400 font-mono">Tenant business hours, working calendar & security policies</p>
          </div>
        </div>

        {saved && (
          <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-800/40">
            <CheckCircle2 className="w-4 h-4" />
            <span>Saved successfully</span>
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Basic Info */}
        <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-4 shadow-xl">
          <h3 className="font-semibold text-sm text-zinc-100 uppercase tracking-wider">Enterprise Identity</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-400">Organization Name</label>
              <input
                type="text"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm mt-1 outline-none text-zinc-200"
                value={org.name}
                onChange={(e) => setOrg({ ...org, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-400">Global Timezone</label>
              <input
                type="text"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm mt-1 outline-none text-zinc-200 font-mono"
                value={org.timezone}
                onChange={(e) => setOrg({ ...org, timezone: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Working Hours & Calendar */}
        <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-4 shadow-xl">
          <h3 className="font-semibold text-sm text-zinc-100 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-400" />
            <span>Business Hours & Working Days</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-zinc-400">Shift Window</label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="text"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-mono text-zinc-200"
                  value={org.working_hours?.start || "09:00"}
                  onChange={(e) => setOrg({ ...org, working_hours: { ...org.working_hours, start: e.target.value } })}
                />
                <span className="text-zinc-500">to</span>
                <input
                  type="text"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-mono text-zinc-200"
                  value={org.working_hours?.end || "18:00"}
                  onChange={(e) => setOrg({ ...org, working_hours: { ...org.working_hours, end: e.target.value } })}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400">Working Days</label>
              <input
                type="text"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm mt-1 outline-none text-zinc-200 font-mono"
                value={(org.working_hours?.days || ["Mon", "Tue", "Wed", "Thu", "Fri"]).join(', ')}
                onChange={(e) => setOrg({ ...org, working_hours: { ...org.working_hours, days: e.target.value.split(',').map((s) => s.trim()) } })}
              />
            </div>
          </div>
        </div>

        {/* Security & Audit Policies */}
        <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-4 shadow-xl">
          <h3 className="font-semibold text-sm text-zinc-100 uppercase tracking-wider flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>Security & Compliance Parameters</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-400">Session Inactivity Timeout (Minutes)</label>
              <input
                type="number"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm mt-1 outline-none text-zinc-200 font-mono"
                value={org.security_policies?.session_timeout_minutes || 120}
                onChange={(e) => setOrg({ ...org, security_policies: { ...org.security_policies, session_timeout_minutes: Number(e.target.value) } })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-400">Password Expiry (Days)</label>
              <input
                type="number"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm mt-1 outline-none text-zinc-200 font-mono"
                value={org.security_policies?.password_expiry_days || 90}
                onChange={(e) => setOrg({ ...org, security_policies: { ...org.security_policies, password_expiry_days: Number(e.target.value) } })}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/20 transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
