import React, { useState } from 'react';
import { Task } from '../../types';
import { TaskCard } from './TaskCard';
import { useUpdateTaskStatus } from '../../hooks/useTasks';
import { useToast } from '../../components/ui/ToastContext';
import { Plus, CheckSquare, Layers, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface KanbanBoardProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onOpenCreateTask?: (statusKey: string) => void;
}

export interface BoardColumnConfig {
  id: string;
  title: string;
  badgeColor: string;
  borderStyle: string;
  icon: React.ReactNode;
  matchStatuses: string[];
}

const BOARD_COLUMNS: BoardColumnConfig[] = [
  {
    id: 'BACKLOG',
    title: 'BACKLOG',
    badgeColor: 'text-zinc-300 bg-white/[0.08] border-white/12',
    borderStyle: 'border-white/12 bg-[#121020]/45',
    icon: <Layers className="w-3.5 h-3.5 text-zinc-400" />,
    matchStatuses: ['BACKLOG', 'Backlog'],
  },
  {
    id: 'NOT_STARTED',
    title: 'NOT STARTED',
    badgeColor: 'text-indigo-300 bg-indigo-950/60 border-indigo-800/40',
    borderStyle: 'border-white/12 bg-[#121020]/45',
    icon: <Clock className="w-3.5 h-3.5 text-indigo-400" />,
    matchStatuses: ['NOT_STARTED', 'To Do', 'Not Started'],
  },
  {
    id: 'IN_PROGRESS',
    title: 'IN PROGRESS',
    badgeColor: 'text-purple-300 bg-purple-950/60 border-purple-800/40',
    borderStyle: 'border-white/12 bg-[#121020]/45',
    icon: <CheckSquare className="w-3.5 h-3.5 text-purple-400" />,
    matchStatuses: ['IN_PROGRESS', 'In Progress', 'In Review'],
  },
  {
    id: 'BLOCKED',
    title: 'BLOCKED',
    badgeColor: 'text-rose-300 bg-rose-950/50 border-rose-800/40',
    borderStyle: 'border-rose-500/30 bg-[#1a0e1a]/55',
    icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-400 animate-pulse" />,
    matchStatuses: ['BLOCKED', 'Blocked'],
  },
  {
    id: 'DONE',
    title: 'DONE',
    badgeColor: 'text-emerald-400 bg-emerald-950/50 border-emerald-800/40',
    borderStyle: 'border-white/12 bg-[#121020]/45',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
    matchStatuses: ['DONE', 'Completed', 'Done'],
  },
];

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ tasks, onTaskClick, onOpenCreateTask }) => {
  const { toast } = useToast();
  const updateStatusMutation = useUpdateTaskStatus();

  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [activeOverCol, setActiveOverCol] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, task: Task) => {
    setDraggedTask(task);
    e.dataTransfer.setData('text/plain', String(task.id));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (activeOverCol !== colId) {
      setActiveOverCol(colId);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: string) => {
    e.preventDefault();
    setActiveOverCol(null);

    const taskIdStr = e.dataTransfer.getData('text/plain');
    const taskId = taskIdStr ? parseInt(taskIdStr) : draggedTask?.id;

    if (!taskId) return;

    try {
      await updateStatusMutation.mutateAsync({ id: taskId, status: targetStatus });
      toast('Task status updated', {
        type: 'success',
        description: `Task status updated to "${targetStatus}".`,
      });
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Failed to update status', { type: 'error' });
    } finally {
      setDraggedTask(null);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 overflow-x-auto pb-4 select-none min-h-[650px]">
      {BOARD_COLUMNS.map((column) => {
        const colTasks = tasks.filter((t) => column.matchStatuses.includes(t.status));
        const isOver = activeOverCol === column.id;

        return (
          <div
            key={column.id}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, column.id)}
            className={`flex flex-col rounded-3xl border p-4 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-all duration-200 ${
              column.borderStyle
            } ${
              isOver
                ? 'ring-2 ring-purple-500 border-purple-500 bg-purple-950/30 shadow-[0_0_35px_rgba(168,85,247,0.4)]'
                : ''
            }`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                {column.icon}
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">{column.title}</h3>
                <span className={`px-2.5 py-0.5 text-[10px] font-mono font-bold rounded-full border ${column.badgeColor}`}>
                  {colTasks.length}
                </span>
              </div>

              {onOpenCreateTask && (
                <button
                  type="button"
                  onClick={() => onOpenCreateTask(column.id)}
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
                  title={`Add Task to ${column.title}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Task Cards Column Stack */}
            <div className="flex-1 space-y-3 overflow-y-auto max-h-[750px] pr-1">
              {colTasks.length === 0 ? (
                <div
                  className={`h-28 border border-dashed rounded-2xl flex flex-col items-center justify-center gap-1 text-xs transition-colors backdrop-blur-md ${
                    isOver
                      ? 'border-purple-500 text-purple-300 bg-purple-950/30'
                      : 'border-white/12 text-zinc-500 bg-white/[0.02]'
                  }`}
                >
                  <span className="text-[11px] font-mono">Drop work item here</span>
                </div>
              ) : (
                colTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onClick={onTaskClick}
                    onDragStart={handleDragStart}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default KanbanBoard;
