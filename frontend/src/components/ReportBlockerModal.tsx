import React, { useState } from 'react';
import { AlertOctagon, X, ShieldAlert, Sparkles, Send } from 'lucide-react';
import { apiClient } from '../services/apiClient';

interface ReportBlockerModalProps {
  taskId: number | null;
  taskCode?: string;
  taskTitle?: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReportBlockerModal: React.FC<ReportBlockerModalProps> = ({
  taskId,
  taskCode,
  taskTitle,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Technical');
  const [severity, setSeverity] = useState('HIGH');
  const [rootCause, setRootCause] = useState('');
  const [resolutionPlan, setResolutionPlan] = useState('');
  const [delayDays, setDelayDays] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !taskId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a blocker title/summary.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await apiClient.post('/blockers', {
        task_id: taskId,
        title: title.trim(),
        description: description.trim(),
        category,
        severity,
        root_cause: rootCause.trim() || undefined,
        resolution_plan: resolutionPlan.trim() || undefined,
        delay_impact_days: delayDays
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Failed to report blocker:', err);
      setError(err?.response?.data?.detail || 'Failed to report blocker. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div
        className="w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-gradient-to-r from-rose-950/40 via-zinc-900 to-zinc-900">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-zinc-100">Report Operational Blocker</h3>
              <p className="text-xs text-zinc-400 font-mono">
                {taskCode ? `${taskCode} — ${taskTitle?.slice(0, 35)}...` : 'Escalate blocking impediment'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
              {error}
            </div>
          )}

          <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800 text-xs text-zinc-400 space-y-1">
            <span className="font-semibold text-zinc-300">Automated SLA Impact: </span>
            Submitting this report will automatically set the task status to <span className="font-mono text-rose-400 font-bold">BLOCKED</span> and alert your Department Head and COE.
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Blocker Title / Summary *
            </label>
            <input
              type="text"
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-rose-500 text-zinc-100 text-sm outline-none transition-colors"
              placeholder="e.g., Missing Redis API connection credentials"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Category
              </label>
              <select
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 text-sm outline-none focus:border-rose-500"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Technical">Technical</option>
                <option value="Dependency">Inter-Team Dependency</option>
                <option value="Access / Permissions">Access / Permissions</option>
                <option value="Resource">Resource Constrained</option>
                <option value="Scope Change">Scope Change</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Severity
              </label>
              <select
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 text-sm outline-none focus:border-rose-500"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
              >
                <option value="CRITICAL">Critical (Immediate Breaches)</option>
                <option value="HIGH">High (Significant Delay)</option>
                <option value="MEDIUM">Medium (Moderate Delay)</option>
                <option value="LOW">Low (Minor Delay)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Detailed Symptoms & Description
            </label>
            <textarea
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-rose-500 text-zinc-100 text-sm outline-none transition-colors"
              placeholder="What specifically is halting execution?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Root Cause (if known)
            </label>
            <input
              type="text"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-rose-500 text-zinc-100 text-sm outline-none transition-colors"
              placeholder="e.g. Gateway rate limiter throttled upstream connection"
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Proposed Mitigation / Resolution Plan
            </label>
            <input
              type="text"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-rose-500 text-zinc-100 text-sm outline-none transition-colors"
              placeholder="e.g. Provision token bucket rate-limiter in background worker"
              value={resolutionPlan}
              onChange={(e) => setResolutionPlan(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 rounded-xl transition-colors shadow-lg shadow-rose-600/20 flex items-center gap-2"
            >
              {loading ? (
                <span>Reporting...</span>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Report & Block Task</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
