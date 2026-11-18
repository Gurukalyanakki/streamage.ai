import React from 'react';
import { useEmployeeWorkload } from '../../hooks/useTasks';
import { Avatar } from '../../components/ui/Avatar';
import { UserWorkload } from '../../types';
import { UserCheck, Activity, CheckCircle2 } from 'lucide-react';

interface AllocationSelectorProps {
  departmentId?: number;
  selectedAssigneeId?: number | null;
  onSelectAssignee: (assigneeId: number | null) => void;
}

export const AllocationSelector: React.FC<AllocationSelectorProps> = ({
  departmentId,
  selectedAssigneeId,
  onSelectAssignee,
}) => {
  const { data: workloads = [], isLoading } = useEmployeeWorkload(departmentId);

  const getWorkloadStatusColor = (pct: number) => {
    if (pct >= 85) return 'text-rose-400 bg-rose-950/60 border-rose-800/60 bar-rose';
    if (pct >= 50) return 'text-amber-400 bg-amber-950/60 border-amber-800/60 bar-amber';
    return 'text-emerald-400 bg-emerald-950/60 border-emerald-800/60 bar-emerald';
  };

  if (isLoading) {
    return <div className="h-24 bg-zinc-900 rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
        <span className="font-semibold text-zinc-300 flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5 text-blue-400" /> Select Employee Allocation
        </span>
        <span className="text-[11px] text-zinc-500 font-mono">Workload Capacity Meter</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
        {/* Unassigned Option */}
        <div
          onClick={() => onSelectAssignee(null)}
          className={`p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-between ${
            selectedAssigneeId === null || selectedAssigneeId === undefined
              ? 'bg-blue-950/40 border-blue-500/80 shadow-lg shadow-blue-500/10'
              : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-400">
              ?
            </div>
            <div>
              <div className="text-xs font-bold text-zinc-200">Unassigned</div>
              <div className="text-[10px] text-zinc-500">Leave in team backlog</div>
            </div>
          </div>
          {selectedAssigneeId === null && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
        </div>

        {workloads.map((w: UserWorkload) => {
          const isSelected = selectedAssigneeId === w.user_id;
          return (
            <div
              key={w.user_id}
              onClick={() => onSelectAssignee(w.user_id)}
              className={`p-3 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2 ${
                isSelected
                  ? 'bg-blue-950/40 border-blue-500/80 shadow-lg shadow-blue-500/10'
                  : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 truncate">
                  <Avatar name={w.full_name} size="xs" />
                  <div className="truncate">
                    <div className="text-xs font-bold text-zinc-100 truncate">{w.full_name}</div>
                    <div className="text-[10px] text-zinc-400 font-mono truncate">{w.employee_code} • {w.role}</div>
                  </div>
                </div>
                {isSelected && <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />}
              </div>

              {/* Real Workload & Active Task Count Bar */}
              <div className="space-y-1 pt-1 border-t border-zinc-800/60">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-zinc-400 flex items-center gap-1">
                    <Activity className="w-2.5 h-2.5 text-zinc-500" />
                    {w.active_task_count} active tasks ({w.total_estimated_hours} hrs)
                  </span>
                  <span className={`font-mono font-bold ${w.workload_percentage >= 85 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {w.workload_percentage}%
                  </span>
                </div>
                <div className="w-full bg-zinc-950 h-1 rounded-full overflow-hidden border border-zinc-800/40">
                  <div
                    className={`h-full transition-all duration-300 ${
                      w.workload_percentage >= 85
                        ? 'bg-rose-500'
                        : w.workload_percentage >= 50
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, w.workload_percentage)}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
