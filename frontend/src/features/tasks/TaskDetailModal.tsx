import React, { useState, useEffect } from 'react';
import { taskApi, blockerApi, userApi } from '../../services/authApi';
import { Task, User, TaskStatus, TaskPriority, BlockerSeverity } from '../../types';
import { useAuth } from '../auth/AuthContext';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Sparkles, AlertTriangle, Clock, CheckCircle2, Trash2, UserPlus, ShieldAlert, FileText } from 'lucide-react';

interface TaskDetailModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ task, isOpen, onClose, onRefresh }) => {
  const { user } = useAuth();
  const [currentTask, setCurrentTask] = useState<Task | null>(task);
  const [users, setUsers] = useState<User[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Blocker Logging Form State
  const [showBlockerForm, setShowBlockerForm] = useState(false);
  const [blockerTitle, setBlockerTitle] = useState('');
  const [blockerSeverity, setBlockerSeverity] = useState<BlockerSeverity>('High');
  const [blockerRootCause, setBlockerRootCause] = useState('');
  const [isBlockerSubmitting, setIsBlockerSubmitting] = useState(false);

  useEffect(() => {
    setCurrentTask(task);
    if (isOpen && task) {
      userApi.getUsers().then(setUsers).catch(console.error);
    }
  }, [task, isOpen]);

  if (!currentTask) return null;

  const handleStatusChange = async (newStatus: TaskStatus) => {
    try {
      const updated = await taskApi.updateTask(currentTask.id, { status: newStatus });
      setCurrentTask(updated);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssigneeChange = async (newAssigneeId: number) => {
    try {
      const updated = await taskApi.updateTask(currentTask.id, { assignee_id: newAssigneeId });
      setCurrentTask(updated);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleTriggerAI = async () => {
    setIsAiLoading(true);
    try {
      const updated = await taskApi.aiPrioritizeTask(currentTask.id);
      setCurrentTask(updated);
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleCreateBlocker = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBlockerSubmitting(true);
    try {
      await blockerApi.createBlocker({
        task_id: currentTask.id,
        title: blockerTitle,
        severity: blockerSeverity,
        root_cause: blockerRootCause
      });
      setShowBlockerForm(false);
      setBlockerTitle('');
      setBlockerRootCause('');
      // Reload task details
      const fresh = await taskApi.getTaskById(currentTask.id);
      setCurrentTask(fresh);
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setIsBlockerSubmitting(false);
    }
  };

  const handleResolveBlocker = async (blockerId: number) => {
    try {
      await blockerApi.resolveBlocker(blockerId, 'Resolved from task modal');
      const fresh = await taskApi.getTaskById(currentTask.id);
      setCurrentTask(fresh);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async () => {
    if (confirm(`Delete master task ${currentTask.task_code}?`)) {
      try {
        await taskApi.deleteTask(currentTask.id);
        onClose();
        onRefresh();
      } catch (err: any) {
        alert(err.response?.data?.detail || "Delete failed");
      }
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="2xl">
      <div className="space-y-6 text-xs">
        {/* Header Bar */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
                {currentTask.task_code}
              </span>
              <Badge variant="purple" size="sm">
                {currentTask.department?.name || 'Operations'}
              </Badge>
              {currentTask.project && (
                <span className="text-[11px] text-blue-400 font-medium">
                  Project: {currentTask.project.name}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">{currentTask.title}</h2>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="glass"
              isLoading={isAiLoading}
              onClick={handleTriggerAI}
              icon={<Sparkles className="w-3.5 h-3.5 text-blue-400" />}
            >
              Recalculate AI Score
            </Button>
            {user && ['Admin / COE', 'Department Head'].includes(user.role) && (
              <button
                onClick={handleDeleteTask}
                className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* AI Priority & Risk Panel */}
        <div className="p-4 bg-gradient-to-r from-blue-950/30 via-purple-950/20 to-zinc-900 border border-blue-800/40 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-blue-300">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>AI Execution Intelligence</span>
            </div>
            <div className="text-sm font-bold text-blue-400 bg-blue-950 border border-blue-800/60 px-2.5 py-0.5 rounded-md">
              Score: {currentTask.ai_priority_score} / 100
            </div>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed font-sans">
            {currentTask.ai_risk_assessment || "Task monitored by COE intelligence matrix."}
          </p>
        </div>

        {/* Task Control Settings Grid */}
        <div className="grid grid-cols-3 gap-4 p-4 bg-zinc-950 border border-zinc-800 rounded-xl">
          <div>
            <label className="block font-semibold text-zinc-400 mb-1">Status</label>
            <select
              value={currentTask.status}
              onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-2.5 py-1.5 text-xs text-zinc-100"
            >
              <option value="Backlog">Backlog</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="In Review">In Review</option>
              <option value="Completed">Completed</option>
              <option value="Blocked">Blocked</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-zinc-400 mb-1">Priority</label>
            <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded bg-zinc-900 border border-zinc-700 text-zinc-200">
              {currentTask.priority}
            </span>
          </div>

          <div>
            <label className="block font-semibold text-zinc-400 mb-1">Assignee</label>
            <select
              value={currentTask.assignee_id || ''}
              onChange={(e) => handleAssigneeChange(parseInt(e.target.value))}
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-2.5 py-1.5 text-xs text-zinc-100"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.full_name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Task Description */}
        <div>
          <h4 className="font-semibold text-zinc-300 mb-1.5">Description & Execution Context</h4>
          <div className="p-3 bg-zinc-900/80 border border-zinc-800 rounded-lg text-zinc-300 leading-relaxed min-h-[60px]">
            {currentTask.description || "No execution details provided."}
          </div>
        </div>

        {/* Operational Blockers Management */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-zinc-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-400" /> Operational Blockers ({currentTask.blockers?.length || 0})
            </h4>
            <Button size="sm" variant="danger" onClick={() => setShowBlockerForm(!showBlockerForm)}>
              Log Blocker
            </Button>
          </div>

          {/* New Blocker Form */}
          {showBlockerForm && (
            <form onSubmit={handleCreateBlocker} className="p-4 bg-rose-950/20 border border-rose-800/40 rounded-xl space-y-3">
              <Input
                label="Blocker Summary *"
                required
                placeholder="e.g. SMTP server rate-limiting notification emails"
                value={blockerTitle}
                onChange={(e) => setBlockerTitle(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-zinc-300 mb-1">Severity</label>
                  <select
                    value={blockerSeverity}
                    onChange={(e) => setBlockerSeverity(e.target.value as BlockerSeverity)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-zinc-300 mb-1">Root Cause</label>
                  <input
                    placeholder="e.g. Missing connection pool"
                    value={blockerRootCause}
                    onChange={(e) => setBlockerRootCause(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button size="sm" variant="ghost" type="button" onClick={() => setShowBlockerForm(false)}>
                  Cancel
                </Button>
                <Button size="sm" variant="danger" type="submit" isLoading={isBlockerSubmitting}>
                  Submit Blocker Alert
                </Button>
              </div>
            </form>
          )}

          {/* Existing Blockers List */}
          <div className="space-y-2">
            {currentTask.blockers && currentTask.blockers.length > 0 ? (
              currentTask.blockers.map((b) => {
                const isResolved = String(b.status).toUpperCase() === 'RESOLVED';
                return (
                  <div
                    key={b.id}
                    className={`p-3 rounded-lg border flex items-center justify-between ${
                      isResolved
                        ? 'bg-zinc-950 border-zinc-800 opacity-60'
                        : 'bg-rose-950/30 border-rose-800/40'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-zinc-200 flex items-center gap-2">
                        <span>{b.title}</span>
                        <Badge variant={isResolved ? 'emerald' : 'rose'} size="sm">
                          {b.severity} • {b.status}
                        </Badge>
                      </div>
                      {b.root_cause && <p className="text-[11px] text-zinc-400 mt-0.5">Root cause: {b.root_cause}</p>}
                      {isResolved && (b.resolution || b.resolution_notes) && (
                        <p className="text-[11px] text-emerald-400 mt-0.5">Resolution: {b.resolution || b.resolution_notes}</p>
                      )}
                    </div>
                    {!isResolved && (
                      <Button size="sm" variant="outline" onClick={() => handleResolveBlocker(b.id)}>
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-zinc-500 italic">No operational blockers logged for this task.</p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
