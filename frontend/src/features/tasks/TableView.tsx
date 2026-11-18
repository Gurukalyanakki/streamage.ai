import React, { useState, useMemo } from 'react';
import { Task } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Clock, AlertTriangle, ArrowUpDown } from 'lucide-react';

interface TableViewProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

type SortField = 'task_code' | 'title' | 'department' | 'project' | 'assignee' | 'priority' | 'status' | 'due' | 'progress';

export const TableView: React.FC<TableViewProps> = ({ tasks, onTaskClick }) => {
  const [sortField, setSortField] = useState<SortField>('task_code');
  const [sortAsc, setSortAsc] = useState(true);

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

  const getProgressPct = (status: string) => {
    const s = status.toUpperCase();
    if (s.includes('DONE') || s.includes('COMPLETED')) return 100;
    if (s.includes('PROGRESS')) return 60;
    if (s.includes('BLOCKED')) return 25;
    return 10;
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

      switch (sortField) {
        case 'task_code': valA = a.task_code; valB = b.task_code; break;
        case 'title': valA = a.title.toLowerCase(); valB = b.title.toLowerCase(); break;
        case 'department': valA = a.department?.name || ''; valB = b.department?.name || ''; break;
        case 'project': valA = a.project?.name || ''; valB = b.project?.name || ''; break;
        case 'assignee': valA = a.assignee?.full_name || ''; valB = b.assignee?.full_name || ''; break;
        case 'priority': valA = a.priority; valB = b.priority; break;
        case 'status': valA = a.status; valB = b.status; break;
        case 'due': valA = a.sla_due_date || ''; valB = b.sla_due_date || ''; break;
        case 'progress': valA = getProgressPct(a.status); valB = getProgressPct(b.status); break;
        default: valA = a.id; valB = b.id;
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [tasks, sortField, sortAsc]);

  return (
    <div className="saas-card overflow-hidden text-left">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-white/[0.04] border-b border-white/[0.08] text-zinc-300 font-semibold uppercase tracking-wider select-none font-mono">
            <tr>
              <th onClick={() => handleSort('task_code')} className="px-4 py-3.5 cursor-pointer hover:text-white">
                <div className="flex items-center gap-1">Task ID <ArrowUpDown className="w-3 h-3 text-purple-400" /></div>
              </th>
              <th onClick={() => handleSort('title')} className="px-4 py-3.5 cursor-pointer hover:text-white">
                <div className="flex items-center gap-1">Task Title <ArrowUpDown className="w-3 h-3 text-purple-400" /></div>
              </th>
              <th onClick={() => handleSort('department')} className="px-4 py-3.5 cursor-pointer hover:text-white">
                <div className="flex items-center gap-1">Department <ArrowUpDown className="w-3 h-3 text-purple-400" /></div>
              </th>
              <th onClick={() => handleSort('project')} className="px-4 py-3.5 cursor-pointer hover:text-white">
                <div className="flex items-center gap-1">Project <ArrowUpDown className="w-3 h-3 text-purple-400" /></div>
              </th>
              <th onClick={() => handleSort('assignee')} className="px-4 py-3.5 cursor-pointer hover:text-white">
                <div className="flex items-center gap-1">Owner <ArrowUpDown className="w-3 h-3 text-purple-400" /></div>
              </th>
              <th onClick={() => handleSort('priority')} className="px-4 py-3.5 cursor-pointer hover:text-white">
                <div className="flex items-center gap-1">Priority <ArrowUpDown className="w-3 h-3 text-purple-400" /></div>
              </th>
              <th onClick={() => handleSort('status')} className="px-4 py-3.5 cursor-pointer hover:text-white">
                <div className="flex items-center gap-1">Status <ArrowUpDown className="w-3 h-3 text-purple-400" /></div>
              </th>
              <th className="px-4 py-3.5">Start Date</th>
              <th onClick={() => handleSort('due')} className="px-4 py-3.5 cursor-pointer hover:text-white">
                <div className="flex items-center gap-1">Due Date <ArrowUpDown className="w-3 h-3 text-purple-400" /></div>
              </th>
              <th onClick={() => handleSort('progress')} className="px-4 py-3.5 cursor-pointer hover:text-white">
                <div className="flex items-center gap-1">Progress <ArrowUpDown className="w-3 h-3 text-purple-400" /></div>
              </th>
              <th className="px-4 py-3.5">Blocker Alert</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-white/[0.06] text-zinc-200">
            {sortedTasks.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-8 text-center text-zinc-500 italic">
                  No tasks match current operational query filters.
                </td>
              </tr>
            ) : (
              sortedTasks.map((t) => {
                const activeBlockers = t.blockers?.filter((b) => String(b.status).toUpperCase() !== 'RESOLVED') || [];
                const progress = getProgressPct(t.status);

                return (
                  <tr
                    key={t.id}
                    onClick={() => onTaskClick(t)}
                    className="hover:bg-white/[0.06] transition-colors cursor-pointer group"
                  >
                    <td className="px-4 py-3 font-mono font-bold text-purple-300">
                      {t.task_code}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="font-semibold text-white group-hover:text-purple-300 transition-colors truncate">
                        {t.title}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] text-zinc-300 font-medium bg-white/[0.06] border border-white/10 px-2.5 py-0.5 rounded truncate max-w-[110px]">
                        {t.department?.name || 'COE Operations'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {t.project ? (
                        <span className="text-[11px] font-mono font-semibold text-purple-300 bg-purple-950/60 border border-purple-800/40 px-2.5 py-0.5 rounded">
                          {t.project.key}
                        </span>
                      ) : (
                        <span className="text-zinc-500 italic">General</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {t.assignee ? (
                        <div className="flex items-center gap-1.5 truncate">
                          <Avatar name={t.assignee.full_name} size="xs" />
                          <span className="truncate max-w-[110px] font-medium text-zinc-200">{t.assignee.full_name}</span>
                        </div>
                      ) : (
                        <span className="text-zinc-500 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={getPriorityVariant(t.priority)} size="sm">
                        {t.priority}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      <span className="px-2.5 py-0.5 text-[11px] font-mono font-semibold rounded bg-white/[0.06] border border-white/10 text-zinc-300">
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-zinc-400">
                      {t.created_at ? new Date(t.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '-'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-purple-300">
                      {t.sla_due_date ? new Date(t.sla_due_date).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '-'}
                    </td>
                    <td className="px-4 py-3 w-28">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-white/[0.08] h-2 rounded-full overflow-hidden border border-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              progress === 100 ? 'bg-emerald-400' : 'bg-gradient-to-r from-purple-600 to-indigo-600'
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-zinc-300 font-bold">{progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {activeBlockers.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-rose-300 bg-rose-950/50 border border-rose-800/40 px-2.5 py-0.5 rounded">
                          <AlertTriangle className="w-3 h-3 text-rose-400" /> Blocker
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-emerald-400 font-semibold">Clear</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TableView;
