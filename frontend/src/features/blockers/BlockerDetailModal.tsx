import React, { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Blocker, BlockerStatus } from '../../types';
import { useResolveBlocker, useUpdateBlocker } from '../../hooks/useBlockers';
import { useToast } from '../../components/ui/ToastContext';
import { AIBlockerPredictionWidget } from './AIBlockerPredictionWidget';
import {
  AlertTriangle, CheckCircle2, Clock, Building2, User as UserIcon,
  Sparkles, ShieldAlert, FileText, Calendar, Check, ArrowRight, Activity
} from 'lucide-react';

interface BlockerDetailModalProps {
  blocker: Blocker | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectTask?: (taskId: number) => void;
}

export const BlockerDetailModal: React.FC<BlockerDetailModalProps> = ({
  blocker,
  isOpen,
  onClose,
  onSelectTask,
}) => {
  const { toast } = useToast();
  const resolveMutation = useResolveBlocker();
  const updateMutation = useUpdateBlocker();

  const [isResolving, setIsResolving] = useState(false);
  const [resolutionText, setResolutionText] = useState('');
  const [showAIPrediction, setShowAIPrediction] = useState(false);

  if (!blocker) return null;

  // Calculate age string from created_at
  const getAgeString = (dateStr: string) => {
    try {
      const created = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - created.getTime();
      const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffHrs / 24);

      if (diffDays > 0) {
        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago (${diffHrs} hrs)`;
      }
      if (diffHrs > 0) {
        return `${diffHrs} hour${diffHrs > 1 ? 's' : ''} ago`;
      }
      const diffMins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
      return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    } catch {
      return 'Recently logged';
    }
  };

  const getSeverityBadge = (severity: string) => {
    const s = severity.toUpperCase();
    switch (s) {
      case 'CRITICAL':
        return <Badge variant="rose" size="md">CRITICAL SEVERITY</Badge>;
      case 'HIGH':
        return <Badge variant="rose" size="md">HIGH SEVERITY</Badge>;
      case 'MEDIUM':
        return <Badge variant="amber" size="md">MEDIUM SEVERITY</Badge>;
      case 'LOW':
        return <Badge variant="blue" size="md">LOW SEVERITY</Badge>;
      default:
        return <Badge variant="zinc" size="md">{severity}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    const s = status.toUpperCase();
    if (s === 'RESOLVED') {
      return <Badge variant="emerald" size="md">RESOLVED</Badge>;
    }
    if (s === 'IN_PROGRESS' || s === 'INVESTIGATING' || s === 'MITIGATED') {
      return <Badge variant="amber" size="md">IN PROGRESS</Badge>;
    }
    return <Badge variant="rose" size="md">OPEN</Badge>;
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionText.trim()) {
      toast('Please enter resolution notes explaining how this blocker was mitigated', { type: 'error' });
      return;
    }

    try {
      await resolveMutation.mutateAsync({
        id: blocker.id,
        resolution: resolutionText.trim(),
      });
      toast('Blocker marked as Resolved', {
        type: 'success',
        description: 'Resolution saved in PostgreSQL. Task status updated.',
      });
      setIsResolving(false);
      setResolutionText('');
      onClose();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Failed to resolve blocker', { type: 'error' });
    }
  };

  const handleStatusTransition = async (newStatus: BlockerStatus) => {
    try {
      await updateMutation.mutateAsync({
        id: blocker.id,
        data: { status: newStatus },
      });
      toast(`Blocker status changed to ${newStatus}`, { type: 'success' });
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Status transition failed', { type: 'error' });
    }
  };

  const isResolved = blocker.status?.toUpperCase() === 'RESOLVED';
  const age = getAgeString(blocker.created_at);
  const task = blocker.task;
  const owner = blocker.owner || task?.assignee;
  const departmentName = task?.department?.name || 'COE Operations';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Blocker Detail & Operational Triage" maxWidth="xl">
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="p-4 rounded-2xl bg-[#121215] border border-zinc-800/90 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-zinc-400 bg-zinc-900 border border-zinc-700/80 px-2.5 py-1 rounded-md">
                BLK-{blocker.id}
              </span>
              {getSeverityBadge(blocker.severity)}
              {getStatusBadge(blocker.status)}
            </div>

            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Clock className="w-3.5 h-3.5 text-zinc-500" />
              <span>Age: <strong className="text-zinc-200">{age}</strong></span>
            </div>
          </div>

          <h3 className="text-lg font-bold text-white tracking-tight leading-snug">
            {blocker.title}
          </h3>

          {blocker.created_by && (
            <div className="text-xs text-zinc-400">
              Logged by <strong className="text-zinc-300">{blocker.created_by}</strong> on{' '}
              {new Date(blocker.created_at).toLocaleString()}
            </div>
          )}
        </div>

        {/* 4-Cell Metadata Summary Grid: Task, Owner, Department, Impact */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Associated Task */}
          <div className="p-3.5 rounded-xl bg-[#141418] border border-zinc-800/80 space-y-1">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
              <FileText className="w-3 h-3 text-blue-400" /> Associated Task
            </span>
            {task ? (
              <div>
                <div className="font-mono text-xs font-bold text-blue-400">{task.task_code}</div>
                <div className="text-xs text-zinc-200 font-medium line-clamp-1 mt-0.5">{task.title}</div>
                {onSelectTask && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectTask(task.id);
                    }}
                    className="text-[11px] text-blue-400 hover:text-blue-300 underline font-semibold mt-1 inline-flex items-center gap-1"
                  >
                    Open Task <ArrowRight className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            ) : (
              <div className="text-xs text-zinc-400 font-mono">Task ID: #{blocker.task_id}</div>
            )}
          </div>

          {/* Owner / Assignee */}
          <div className="p-3.5 rounded-xl bg-[#141418] border border-zinc-800/80 space-y-1">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
              <UserIcon className="w-3 h-3 text-purple-400" /> Task Owner
            </span>
            {owner ? (
              <div className="flex items-center gap-2 mt-1">
                <Avatar name={owner.full_name} size="sm" />
                <div>
                  <div className="text-xs font-bold text-zinc-100">{owner.full_name}</div>
                  <div className="text-[10px] text-zinc-400 font-mono">{owner.role}</div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-zinc-500 italic mt-1">Unassigned</div>
            )}
          </div>

          {/* Department */}
          <div className="p-3.5 rounded-xl bg-[#141418] border border-zinc-800/80 space-y-1">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
              <Building2 className="w-3 h-3 text-amber-400" /> Department
            </span>
            <div className="text-xs font-bold text-zinc-200 mt-1">{departmentName}</div>
            <div className="text-[10px] text-zinc-400 font-mono">SLA SLA-OPT</div>
          </div>

          {/* Delay Impact */}
          <div className="p-3.5 rounded-xl bg-[#141418] border border-zinc-800/80 space-y-1">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-rose-400" /> Delay Impact
            </span>
            <div className="text-sm font-extrabold text-rose-300 mt-1">
              +{blocker.delay_impact_days || 1} Day(s)
            </div>
            <div className="text-[10px] text-zinc-400 font-medium">Estimated Schedule Shift</div>
          </div>
        </div>

        {/* Description Section */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-zinc-400" /> Blocker Description & Context
          </label>
          <div className="p-4 rounded-2xl bg-[#121215] border border-zinc-800/80 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
            {blocker.description || 'No additional narrative specified.'}
          </div>
        </div>

        {/* Root Cause & Resolution Plan (if logged) */}
        {(blocker.root_cause || blocker.resolution_plan) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {blocker.root_cause && (
              <div className="p-3.5 rounded-xl bg-[#121215] border border-zinc-800/80 space-y-1">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Identified Root Cause</span>
                <p className="text-xs text-zinc-300">{blocker.root_cause}</p>
              </div>
            )}
            {blocker.resolution_plan && (
              <div className="p-3.5 rounded-xl bg-[#121215] border border-zinc-800/80 space-y-1">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Resolution Plan</span>
                <p className="text-xs text-blue-300">{blocker.resolution_plan}</p>
              </div>
            )}
          </div>
        )}

        {/* RESOLUTION AUDIT SECTION */}
        {isResolved ? (
          <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-800/50 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Blocker Resolved
            </div>
            <div className="text-xs text-emerald-200 leading-relaxed font-medium">
              <strong>Resolution: </strong>
              {blocker.resolution || blocker.resolution_notes || 'Resolved and cleared.'}
            </div>
            <div className="text-[11px] text-emerald-400/80 pt-1 border-t border-emerald-900/50 flex flex-wrap items-center justify-between gap-2">
              <span>Resolved by: <strong className="text-emerald-200">{blocker.resolved_by || 'Authorized Manager'}</strong></span>
              {blocker.resolved_at && <span>At: {new Date(blocker.resolved_at).toLocaleString()}</span>}
            </div>
          </div>
        ) : (
          /* Manager Review & Resolution Action Box */
          <div className="p-4 rounded-2xl bg-[#121215] border border-zinc-800/90 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-blue-400" /> Manager Triage & Resolution Actions
              </span>
              <div className="flex items-center gap-2">
                {blocker.status !== 'IN_PROGRESS' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusTransition('IN_PROGRESS')}
                    isLoading={updateMutation.isPending}
                  >
                    Mark In Progress
                  </Button>
                )}
                {!isResolving && (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setIsResolving(true)}
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    Resolve Blocker
                  </Button>
                )}
              </div>
            </div>

            {isResolving && (
              <form onSubmit={handleResolve} className="space-y-3 pt-3 border-t border-zinc-800">
                <label className="block text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                  Resolution Notes & Audit Description <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={3}
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  placeholder="Detail how this bottleneck was unblocked, changes made, and corrective actions implemented..."
                  className="w-full bg-[#18181c] border border-zinc-700 rounded-xl p-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500 resize-none"
                  required
                />
                <div className="flex items-center justify-end gap-2">
                  <Button type="button" size="sm" variant="ghost" onClick={() => setIsResolving(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    variant="primary"
                    isLoading={resolveMutation.isPending}
                    icon={<Check className="w-3.5 h-3.5" />}
                  >
                    Confirm Resolution
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* PREEMPTIVE AI PREDICTION ACCORDION */}
        <div className="space-y-3 pt-2 border-t border-zinc-800/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-400" /> AI Blocker Risk Assessment
            </span>
            <Button
              size="sm"
              variant="glass"
              onClick={() => setShowAIPrediction(!showAIPrediction)}
              icon={<Sparkles className="w-3.5 h-3.5 text-purple-400" />}
            >
              {showAIPrediction ? 'Hide AI Prediction' : 'Inspect AI Risk Prediction'}
            </Button>
          </div>

          {showAIPrediction && task && (
            <div className="mt-2">
              <AIBlockerPredictionWidget initialTaskId={task.id} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-2 border-t border-zinc-800/80">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
