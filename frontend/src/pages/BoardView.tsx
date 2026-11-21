import React, { useState } from 'react';
import { useTasks } from '../hooks/useTasks';
import { KanbanBoard } from '../features/tasks/KanbanBoard';
import { TaskDetailDrawer } from '../features/tasks/TaskDetailDrawer';
import { TaskCreateModal } from '../features/tasks/TaskCreateModal';

export const BoardView: React.FC = () => {
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<string>('NOT_STARTED');

  const { data: tasks = [], isLoading } = useTasks();

  const handleOpenCreateWithStatus = (statusKey: string) => {
    setCreateDefaultStatus(statusKey);
    setIsCreateOpen(true);
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="border-b border-zinc-800/80 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Kanban Operational Execution Board
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Taskade-inspired status drag-and-drop, real-time PostgreSQL synchronization, and workload indicators
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 bg-zinc-900/50 border border-zinc-800 rounded-2xl animate-pulse flex items-center justify-center text-xs text-zinc-500">
          Syncing Kanban Board from PostgreSQL...
        </div>
      ) : (
        <KanbanBoard
          tasks={tasks}
          onTaskClick={(t) => setSelectedTaskId(t.id)}
          onOpenCreateTask={handleOpenCreateWithStatus}
        />
      )}

      {/* Task Creation Modal */}
      <TaskCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        defaultStatus={createDefaultStatus}
      />

      {/* Task Detail Drawer */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        isOpen={!!selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
      />
    </div>
  );
};
