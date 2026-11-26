import React, { useEffect, useState } from 'react';
import { Shield, Plus, Clock, CheckCircle2, AlertTriangle, RefreshCw, ArrowRight } from 'lucide-react';
import { coeApi } from '../../services/coeApi';
import { SLAPolicy } from '../../types';

export const SLACenter: React.FC = () => {
  const [policies, setPolicies] = useState<SLAPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState('');
  const [priority, setPriority] = useState('High');
  const [targetHours, setTargetHours] = useState(24);
  const [threshold, setThreshold] = useState(80);

  const loadPolicies = async () => {
    try {
      setLoading(true);
      const res = await coeApi.getSLAPolicies();
      setPolicies(res);
    } catch (err) {
      console.error("Failed to load SLA policies:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await coeApi.createSLAPolicy({
        name,
        priority,
        target_hours: targetHours,
        warning_threshold_pct: threshold,
        escalation_path: ["Team Member", "Department Head", "COE", "Executive"]
      });
      setShowCreateModal(false);
      setName('');
      loadPolicies();
    } catch (err) {
      console.error("Failed to create policy:", err);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-zinc-900/60 to-zinc-900/60 border border-emerald-500/20 shadow-2xl backdrop-blur-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-100">SLA Control Center</h1>
              <p className="text-xs text-zinc-400 font-mono">Enterprise Service Level Agreements & Escalation Matrices</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadPolicies}
            className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
            title="Refresh Policies"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>New SLA Policy</span>
          </button>
        </div>
      </div>

      {/* Policy Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {policies.map((p) => (
          <div
            key={p.id}
            className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 transition-all space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-sm text-zinc-100">{p.name}</h3>
                <p className="text-xs text-zinc-400 font-mono">
                  {p.department?.name || "Global Enterprise Policy"}
                </p>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                p.is_active ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-zinc-800 text-zinc-400'
              }`}>
                {p.is_active ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-1">
                <span className="text-zinc-500">Target Resolution</span>
                <div className="font-bold text-zinc-200">{p.target_hours} Hours</div>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-1">
                <span className="text-zinc-500">Warning Threshold</span>
                <div className="font-bold text-amber-400">{p.warning_threshold_pct}% Elapsed</div>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-zinc-800/60 text-xs">
              <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Escalation Sequence</span>
              <div className="flex flex-wrap items-center gap-1.5 text-zinc-300 font-mono text-[11px]">
                {p.escalation_path?.map((step, idx) => (
                  <React.Fragment key={idx}>
                    <span className="bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700/50">{step}</span>
                    {idx < p.escalation_path.length - 1 && <ArrowRight className="w-3 h-3 text-zinc-500" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4 text-zinc-100 shadow-2xl">
            <h3 className="text-base font-semibold">Create Enterprise SLA Policy</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-zinc-400">Policy Name</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm mt-1 outline-none"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Critical Bug Resolution SLA"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-400">Priority</label>
                  <select
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm mt-1 outline-none"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400">Target (Hours)</label>
                  <input
                    type="number"
                    min={1}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm mt-1 outline-none"
                    value={targetHours}
                    onChange={(e) => setTargetHours(Number(e.target.value))}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl"
                >
                  Save Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
