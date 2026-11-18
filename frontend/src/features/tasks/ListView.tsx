import React from 'react';
import { Task } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { FolderKanban, Clock, AlertTriangle, ChevronRight } from 'lucide-react';

interface ListViewProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

export const ListView: React.FC<ListViewProps> = ({ tasks, onTaskClick }) => {
  // Group tasks by project
  const projectGroups = React.useMemo(() => {
    const groups: { [key: string]: { name: string; key: string; tasks: Task[] } } = {};

    tasks.forEach((t) => {
      const groupKey = t.project ? `proj-${t.project.id}` : 'standalone';
      const groupName = t.project ? t.project.name : 'Standalone & Unassigned Tasks';
      const projectKey = t.project ? t.project.key : 'GENERAL';

      if (!groups[groupKey]) {
        groups[groupKey] = { name: groupName, key: projectKey, tasks: [] };
      }
      groups[groupKey].tasks.push(t);
    });

    return Object.values(groups);
  }, [tasks]);

  const getPriorityVariant = (priority: string) => {
    switch (priority) {
      case 'L1':
      case 'Critical': return 'rose' as const;
      case 'L2':
      case 'High': return 'amber' as const;
      case 'L3':
      case 'Medium': return 'purple' as const;
      default: return 'zinc' as const;
    }
  };

  if (tasks.length === 0) {
    return (
      <div className="p-12 text-center saas-card">
        <FolderKanban className="w-8 h-8 text-zinc-500 mx-auto mb-2" />
        <h3 className="text-sm font-bold text-white">No tasks match your query</h3>
        <p className="text-xs text-zinc-400 mt-1">Adjust your search or filter parameters to display tasks.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-left">
      {projectGroups.map((group) => (
        <div
          key={group.key}
          className="saas-card p-5 sm:p-6 space-y-3"
        >
          {/* Group Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <FolderKanban className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-white tracking-tight">{group.name}</h3>
              <span className="text-[10px] font-mono font-bold text-purple-300 bg-purple-950/60 border border-purple-800/40 px-2.5 py-0.5 rounded shadow-sm">
                [{group.key}]
              </span>
            </div>
            <span className="text-xs font-mono font-semibold text-zinc-300 bg-white/[0.06] px-3 py-1 rounded-full border border-white/10">
              {group.tasks.length} {group.tasks.length === 1 ? 'task' : 'tasks'}
            </span>
          </div>

          {/* Task List Hierarchy Stack */}
          <div className="divide-y divide-white/[0.06]">
            {group.tasks.map((task) => {
              const activeBlocker = task.blockers?.find((b) => b.status !== 'Resolved');
              return (
                <div
                  key={task.id}
                  onClick={() => onTaskClick(task)}
                  className="py-3 px-3 hover:bg-white/[0.06] hover:border-purple-500/30 rounded-2xl transition-all duration-150 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  {/* Left: Code, Priority, Title */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="font-mono text-[11px] font-bold text-purple-300 bg-purple-950/60 border border-purple-800/40 px-2 py-0.5 rounded shrink-0">
                      {task.task_code}
                    </span>
                    <Badge variant={getPriorityVariant(task.priority)} size="sm">
                      {task.priority}
                    </Badge>
                    <div className="truncate">
                      <span className="text-xs font-semibold text-zinc-200 group-hover:text-purple-300 transition-colors truncate">
                        {task.title}
                      </span>
                    </div>
                  </div>

                  {/* Right: Blocker Alert, Assignee, Status, Due Date */}
                  <div className="flex items-center gap-4 shrink-0 text-xs text-zinc-400 flex-wrap sm:flex-nowrap">
                    {activeBlocker && (
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-950/50 border border-rose-800/40 text-rose-300 text-[10px] font-mono font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-rose-400" /> Blocker
                      </span>
                    )}

                    {/* Owner / Assignee */}
                    <div className="flex items-center gap-1.5 w-32 truncate">
                      {task.assignee ? (
                        <Avatar name={task.assignee.full_name} size="xs" />
                      ) : (
                        <div className="w-4 h-4 rounded-full bg-white/[0.1] text-zinc-400 flex items-center justify-center text-[9px]">
                          ?
                        </div>
                      )}
                      <span className="text-zinc-300 truncate">{task.assignee?.full_name || 'Unassigned'}</span>
                    </div>

                    {/* Status */}
                    <span className="w-24 text-center font-mono font-medium text-[11px] text-zinc-300 bg-white/[0.06] border border-white/10 px-2.5 py-0.5 rounded-full">
                      {task.status}
                    </span>

                    {/* SLA Due Date */}
                    {task.sla_due_date && (
                      <span className="flex items-center gap-1 text-[11px] font-mono text-purple-300 w-24">
                        <Clock className="w-3 h-3 text-purple-400" />
                        {new Date(task.sla_due_date).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    )}

                    <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-purple-400 transition-colors" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ListView;
