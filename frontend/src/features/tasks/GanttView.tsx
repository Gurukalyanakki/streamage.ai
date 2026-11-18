import React, { useMemo } from 'react';
import { Task } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Clock, AlertTriangle, Link2, Sparkles, FolderKanban } from 'lucide-react';
import { format, addDays, differenceInDays, startOfDay } from 'date-fns';

interface GanttViewProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

export const GanttView: React.FC<GanttViewProps> = ({ tasks, onTaskClick }) => {
  // Timeline scale setup (30-day window starting today - 3 days)
  const startDate = useMemo(() => startOfDay(addDays(new Date(), -3)), []);
  const TOTAL_DAYS = 30;

  const dayHeaders = useMemo(() => {
    const days: Date[] = [];
    for (let i = 0; i < TOTAL_DAYS; i++) {
      days.push(addDays(startDate, i));
    }
    return days;
  }, [startDate]);

  const getPriorityVariant = (priority: string) => {
    switch (priority) {
      case 'L1':
      case 'Critical': return 'rose' as const;
      case 'L2':
      case 'High': return 'amber' as const;
      case 'L3':
      case 'Medium': return 'blue' as const;
      default: return 'zinc' as const;
    }
  };

  const getTaskDurationOffset = (task: Task) => {
    const taskStart = task.created_at ? startOfDay(new Date(task.created_at)) : startDate;
    const taskEnd = task.sla_due_date ? startOfDay(new Date(task.sla_due_date)) : addDays(taskStart, 5);

    const startOffset = Math.max(0, differenceInDays(taskStart, startDate));
    const duration = Math.max(1, differenceInDays(taskEnd, taskStart) + 1);

    const leftPct = (startOffset / TOTAL_DAYS) * 100;
    const widthPct = Math.min(100 - leftPct, (duration / TOTAL_DAYS) * 100);

    return { left: `${leftPct}%`, width: `${Math.max(5, widthPct)}%` };
  };

  const getProgressPct = (status: string) => {
    const s = status.toUpperCase();
    if (s.includes('DONE') || s.includes('COMPLETED')) return 100;
    if (s.includes('PROGRESS')) return 60;
    if (s.includes('BLOCKED')) return 25;
    return 10;
  };

  if (tasks.length === 0) {
    return (
      <div className="p-12 text-center bg-[#121215] border border-zinc-800/80 rounded-2xl">
        <Clock className="w-8 h-8 text-zinc-500 mx-auto mb-2" />
        <h3 className="text-sm font-semibold text-zinc-200">No active tasks in timeline</h3>
        <p className="text-xs text-zinc-500 mt-1">Adjust filters to display operational timeline bars.</p>
      </div>
    );
  }

  return (
    <div className="bg-[#121215] border border-zinc-800/90 rounded-2xl p-4 shadow-xl space-y-4 overflow-x-auto min-w-[950px]">
      {/* Gantt Header Timeline Controls */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-purple-400" />
          <h2 className="text-sm font-bold text-white tracking-tight">Timeline & Execution Gantt</h2>
          <span className="text-[10px] font-semibold text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-md">
            30-Day Window
          </span>
        </div>
      </div>

      {/* Gantt Table Structure */}
      <div className="divide-y divide-zinc-800/60">
        {/* Day Header Bar */}
        <div className="flex items-center py-2 text-[10px] font-bold text-zinc-400">
          <div className="w-80 shrink-0 px-2 font-mono uppercase tracking-wider">Operational Task</div>
          <div className="flex-1 flex justify-between border-l border-zinc-800/80 pl-2">
            {dayHeaders.map((d, idx) => (
              <div
                key={idx}
                className={`flex-1 text-center font-mono ${
                  format(d, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd') ? 'text-blue-400 font-bold' : 'text-zinc-500'
                }`}
              >
                {format(d, 'd')}
              </div>
            ))}
          </div>
        </div>

        {/* Task Gantt Rows */}
        {tasks.map((task) => {
          const barStyle = getTaskDurationOffset(task);
          const progress = getProgressPct(task.status);
          const activeBlocker = task.blockers?.find((b) => b.status !== 'Resolved');

          return (
            <div
              key={task.id}
              onClick={() => onTaskClick(task)}
              className="flex items-center py-3 hover:bg-[#16161c] rounded-xl transition-all duration-150 cursor-pointer group"
            >
              {/* Left Column Meta */}
              <div className="w-80 shrink-0 px-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 truncate">
                  <span className="font-mono text-[10px] font-bold text-zinc-400 bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded shrink-0">
                    {task.task_code}
                  </span>
                  <div className="truncate">
                    <div className="text-xs font-semibold text-zinc-200 group-hover:text-blue-400 transition-colors truncate">
                      {task.title}
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate flex items-center gap-1.5 mt-0.5">
                      {task.assignee ? (
                        <span>{task.assignee.full_name}</span>
                      ) : (
                        <span className="italic text-zinc-500">Unassigned</span>
                      )}
                      {task.project?.key && <span>• [{task.project.key}]</span>}
                    </div>
                  </div>
                </div>
                <Badge variant={getPriorityVariant(task.priority)} size="sm">
                  {task.priority}
                </Badge>
              </div>

              {/* Right Gantt Bar Grid Track */}
              <div className="flex-1 relative h-8 border-l border-zinc-800/80 px-2 flex items-center">
                {/* Background Grid Lines */}
                <div className="absolute inset-0 flex justify-between pointer-events-none opacity-20">
                  {dayHeaders.map((_, idx) => (
                    <div key={idx} className="flex-1 border-r border-zinc-700" />
                  ))}
                </div>

                {/* Timeline Duration Bar */}
                <div
                  className="absolute h-6 rounded-lg bg-zinc-900 border border-zinc-700 overflow-hidden shadow-lg transition-all duration-300 group-hover:border-blue-500/80"
                  style={barStyle}
                >
                  {/* Progress Fill */}
                  <div
                    className={`h-full transition-all duration-300 ${
                      activeBlocker
                        ? 'bg-rose-950/80 border-r border-rose-700'
                        : progress === 100
                        ? 'bg-emerald-600/80'
                        : 'bg-blue-600/80'
                    }`}
                    style={{ width: `${progress}%` }}
                  />

                  {/* Inner Bar Label */}
                  <div className="absolute inset-0 px-2 flex items-center justify-between text-[10px] font-bold text-white truncate pointer-events-none">
                    <span className="truncate flex items-center gap-1">
                      {activeBlocker && <AlertTriangle className="w-3 h-3 text-rose-400 animate-pulse shrink-0" />}
                      {task.task_code}
                    </span>
                    <span className="font-mono text-[9px] text-zinc-300">{progress}%</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
