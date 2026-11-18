import React from 'react';
import { Task } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Clock, AlertTriangle, Sparkles, FolderKanban, Building2 } from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar';

interface TaskCardProps {
  task: Task;
  onClick: (task: Task) => void;
  onDragStart?: (e: React.DragEvent, task: Task) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onClick, onDragStart }) => {
  const getPriorityInfo = (priority: string) => {
    switch (priority) {
      case 'L1':
      case 'Critical':
        return { label: 'L1 Critical', variant: 'rose' as const };
      case 'L2':
      case 'High':
        return { label: 'L2 High', variant: 'amber' as const };
      case 'L3':
      case 'Medium':
        return { label: 'L3 Medium', variant: 'purple' as const };
      default:
        return { label: priority, variant: 'zinc' as const };
    }
  };

  const getAIScoreColor = (score: number) => {
    if (score >= 80) return 'text-rose-400 bg-rose-950/50 border-rose-800/40';
    if (score >= 60) return 'text-amber-400 bg-amber-950/50 border-amber-800/40';
    return 'text-emerald-400 bg-emerald-950/40 border-emerald-800/40';
  };

  const activeBlockers = task.blockers?.filter((b) => String(b.status).toUpperCase() !== 'RESOLVED') || [];
  const isBlocked = String(task.status).toUpperCase().includes('BLOCKED');
  const priorityInfo = getPriorityInfo(task.priority);

  // Compute progress
  const getProgress = (status: string) => {
    const s = status.toUpperCase();
    if (s.includes('DONE') || s.includes('COMPLETED')) return 100;
    if (s.includes('PROGRESS')) return 60;
    if (s.includes('BLOCKED')) return 25;
    return 10;
  };

  const progress = getProgress(task.status);

  return (
    <div
      draggable={!!onDragStart}
      onDragStart={(e) => onDragStart && onDragStart(e, task)}
      onClick={() => onClick(task)}
      className="group saas-card p-4 sm:p-5 cursor-pointer flex flex-col justify-between gap-3.5 text-left relative overflow-hidden active:scale-[0.98]"
    >
      {/* Top Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-mono text-xs font-bold text-purple-300 bg-purple-950/60 px-2.5 py-0.5 rounded border border-purple-800/40 shadow-sm">
            {task.task_code}
          </span>
          <Badge variant={priorityInfo.variant} size="sm">
            {priorityInfo.label}
          </Badge>
          {task.project?.key && (
            <span className="text-[10px] font-mono font-semibold text-zinc-300 bg-white/[0.06] border border-white/10 px-2 py-0.5 rounded flex items-center gap-1">
              <FolderKanban className="w-2.5 h-2.5 text-purple-400" />
              {task.project.key}
            </span>
          )}
        </div>

        {/* AI Recommendation Indicator */}
        {task.ai_recommended_priority ? (
          <div
            className={`flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-mono font-bold rounded border ${
              task.ai_approval_status === 'APPROVED'
                ? 'bg-emerald-950/50 border-emerald-800/40 text-emerald-400'
                : 'bg-purple-950/60 border-purple-800/40 text-purple-300'
            }`}
          >
            <Sparkles className="w-3 h-3 text-purple-400" />
            <span>AI: {task.ai_recommended_priority}</span>
          </div>
        ) : task.ai_priority_score !== undefined ? (
          <div
            className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold rounded border ${getAIScoreColor(
              task.ai_priority_score
            )}`}
          >
            <Sparkles className="w-3 h-3 text-purple-300" />
            <span>{Math.round(task.ai_priority_score)} Score</span>
          </div>
        ) : null}
      </div>

      {/* Task Title & Description */}
      <div>
        <h4 className="text-sm font-semibold text-white group-hover:text-purple-300 transition-colors line-clamp-2 leading-snug">
          {task.title}
        </h4>
        {task.description && (
          <p className="text-xs text-zinc-400 mt-1 line-clamp-1 leading-relaxed">
            {task.description}
          </p>
        )}
      </div>

      {/* Blocker Alert Banner */}
      {(isBlocked || activeBlockers.length > 0) && (
        <div className="p-2 rounded-xl bg-rose-950/50 border border-rose-800/40 text-rose-300 flex items-center gap-2 text-xs font-semibold shadow-[0_0_15px_rgba(244,63,94,0.15)]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
          <span className="truncate">
            {activeBlockers[0]?.title || 'Task is currently blocked'}
          </span>
        </div>
      )}

      {/* Progress Mini Bar */}
      <div className="space-y-1">
        <div className="w-full h-1.5 bg-white/[0.08] rounded-full overflow-hidden border border-white/10">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              progress === 100
                ? 'bg-emerald-400'
                : isBlocked
                ? 'bg-rose-500'
                : 'bg-gradient-to-r from-purple-600 to-indigo-600'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Bottom Meta Row: Assignee, Department, Due Date */}
      <div className="flex items-center justify-between pt-2 border-t border-white/[0.08] text-xs text-zinc-400">
        <div className="flex items-center gap-2 min-w-0">
          {task.assignee ? (
            <div className="flex items-center gap-1.5 truncate">
              <Avatar name={task.assignee.full_name} size="xs" />
              <span className="truncate font-medium text-zinc-300">{task.assignee.full_name}</span>
            </div>
          ) : (
            <span className="text-zinc-500 italic">Unassigned</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {task.department?.name && (
            <span className="hidden sm:flex items-center gap-1 text-[11px] text-zinc-400">
              <Building2 className="w-3 h-3 text-zinc-500" />
              <span className="truncate max-w-[80px]">{task.department.name}</span>
            </span>
          )}
          {task.sla_due_date && (
            <span className="flex items-center gap-1 text-[11px] font-mono text-purple-300 bg-purple-950/40 px-2 py-0.5 rounded border border-purple-800/30">
              <Clock className="w-3 h-3 text-purple-400" />
              <span>{new Date(task.sla_due_date).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskCard;
