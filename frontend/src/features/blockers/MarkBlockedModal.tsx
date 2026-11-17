import React, { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useCreateBlocker } from '../../hooks/useBlockers';
import { useTasks } from '../../hooks/useTasks';
import { useToast } from '../../components/ui/ToastContext';
import { Task, BlockerSeverity } from '../../types';
import { AlertTriangle, ShieldAlert, Clock, CheckCircle2 } from 'lucide-react';

interface MarkBlockedModalProps {
  isOpen: boolean;
  onClose: () => void;
  task?: Task | null;
  onSuccess?: () => void;
}

export const MarkBlockedModal: React.FC<MarkBlockedModalProps> = ({
  isOpen,
  onClose,
  task,
  onSuccess,
}) => {
  const { toast } = useToast();
  const { data: allTasks = [] } = useTasks();
  const createBlockerMutation = useCreateBlocker();

  const [selectedTaskId, setSelectedTaskId] = useState<number | undefined>(task?.id);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<BlockerSeverity>('HIGH');
  const [delayImpactDays, setDelayImpactDays] = useState<number>(1);
  const [rootCause, setRootCause] = useState('');
  const [resolutionPlan, setResolutionPlan] = useState('');

  // Sync if task prop changes
  React.useEffect(() => {
    if (task?.id) {
      setSelectedTaskId(task.id);
    } else if (allTasks.length > 0 && !selectedTaskId) {
      setSelectedTaskId(allTasks[0].id);
    }
  }, [task, allTasks]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveTaskId = task?.id || selectedTaskId;
    if (!effectiveTaskId) {
      toast('Please select a task to block', { type: 'error' });
      return;
    }
    if (!title.trim()) {
      toast('Please enter a blocker title', { type: 'error' });
      return;
    }

    try {
      await createBlockerMutation.mutateAsync({
        task_id: effectiveTaskId,
        title: title.trim(),
        description: description.trim(),
        severity: severity.toUpperCase() as BlockerSeverity,
        delay_impact_days: delayImpactDays,
        root_cause: rootCause.trim() || undefined,
        resolution_plan: resolutionPlan.trim() || undefined,
      });

      toast('Task marked as Blocked', {
        type: 'success',
        description: `Blocker "${title}" logged with ${severity} severity. Task status transitioned to BLOCKED.`,
      });

      setTitle('');
      setDescription('');
      setRootCause('');
      setResolutionPlan('');
      setSeverity('HIGH');
      setDelayImpactDays(1);
      onClose();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Failed to log blocker', { type: 'error' });
    }
  };

  const SEVERITIES: { label: string; value: BlockerSeverity; variant: 'rose' | 'amber' | 'blue' | 'zinc'; description: string }[] = [
    { label: 'CRITICAL', value: 'CRITICAL', variant: 'rose', description: 'Immediate operational stall; SLA breach imminent' },
    { label: 'HIGH', value: 'HIGH', variant: 'rose', description: 'Major dependency block or critical resource bottleneck' },
    { label: 'MEDIUM', value: 'MEDIUM', variant: 'amber', description: 'Partial execution obstruction with mitigation workaround' },
    { label: 'LOW', value: 'LOW', variant: 'blue', description: 'Minor non-blocking friction item' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Mark Task as Blocked" maxWidth="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Task Selection */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
            Associated Task <span className="text-rose-400">*</span>
          </label>
          {task ? (
            <div className="p-3 bg-[#121215] border border-zinc-800 rounded-xl flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-zinc-300 bg-zinc-900 border border-zinc-700/80 px-2 py-0.5 rounded">
                    {task.task_code}
                  </span>
                  <span className="text-sm font-semibold text-white">{task.title}</span>
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  Dept: {task.department?.name || 'COE'} • Priority: {task.priority}
                </div>
              </div>
              <Badge variant="rose" size="sm">Transition to BLOCKED</Badge>
            </div>
          ) : (
            <select
              value={selectedTaskId || ''}
              onChange={(e) => setSelectedTaskId(parseInt(e.target.value))}
              className="w-full bg-[#16161a] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-rose-500"
              required
            >
              <option value="" disabled>Select task to mark blocked...</option>
              {allTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.task_code}] {t.title} ({t.status})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Blocker Title */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
            Blocker Title <span className="text-rose-400">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Missing Third-Party API Credentials, Database Deadlock, Cloud Permission Denial"
            className="w-full bg-[#16161a] border border-zinc-700/80 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500"
            required
          />
        </div>

        {/* Severity Selector */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
            Severity Level <span className="text-rose-400">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SEVERITIES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setSeverity(s.value)}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  severity === s.value
                    ? 'bg-rose-950/40 border-rose-600 text-white shadow-lg shadow-rose-950/50 ring-1 ring-rose-500'
                    : 'bg-[#121215] border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs">{s.label}</span>
                  {severity === s.value && <CheckCircle2 className="w-3.5 h-3.5 text-rose-400" />}
                </div>
                <span className="text-[10px] text-zinc-500 line-clamp-2 leading-tight">{s.description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Detailed Description */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
            Blocker Context & Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Provide concise operational context on what is obstructing task execution, error messages, or affected deliverables..."
            className="w-full bg-[#16161a] border border-zinc-700/80 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500 resize-none"
          />
        </div>

        {/* Root Cause & Resolution Plan Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
              Identified Root Cause (Optional)
            </label>
            <input
              type="text"
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
              placeholder="e.g., Upstream vendor rate-limit breach"
              className="w-full bg-[#16161a] border border-zinc-700/80 rounded-xl px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
              Estimated Delay Impact (Days)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={30}
                value={delayImpactDays}
                onChange={(e) => setDelayImpactDays(parseInt(e.target.value) || 1)}
                className="w-full bg-[#16161a] border border-zinc-700/80 rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-rose-500"
              />
              <span className="text-xs text-zinc-400 whitespace-nowrap">Day(s)</span>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
            Preliminary Resolution Plan (Optional)
          </label>
          <input
            type="text"
            value={resolutionPlan}
            onChange={(e) => setResolutionPlan(e.target.value)}
            placeholder="e.g., Request API token elevation from Security COE"
            className="w-full bg-[#16161a] border border-zinc-700/80 rounded-xl px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800/80">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="danger"
            isLoading={createBlockerMutation.isPending}
            icon={<AlertTriangle className="w-4 h-4" />}
          >
            Mark Task Blocked
          </Button>
        </div>
      </form>
    </Modal>
  );
};
