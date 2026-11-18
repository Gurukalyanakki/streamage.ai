import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Drawer } from '../../components/ui/Drawer';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { AllocationSelector } from './AllocationSelector';
import { ActionGuard } from '../../components/ActionGuard';
import {
  useTaskDetail, useUpdateTaskStatus, useAssignTask, useUpdateTaskPriority,
  useRecommendAIPriority, useApproveAIPriority, useRejectAIPriority
} from '../../hooks/useTasks';
import { useAuth } from '../auth/AuthContext';
import { usePermission } from '../../hooks/usePermission';
import { PERMISSIONS } from '../auth/permissions';
import { useToast } from '../../components/ui/ToastContext';
import { taskApi } from '../../services/taskApi';
import { teamMemberApi } from '../../services/teamMemberApi';
import { TaskComment } from '../../types';
import {
  Sparkles, Clock, AlertTriangle, Building2, FolderKanban,
  CheckCircle2, UserCheck, Calendar, FileText, Send, History,
  RefreshCw, Check, ShieldCheck, MessageSquare, Trash2, Layers,
  Activity, ExternalLink, HelpCircle
} from 'lucide-react';

import { MarkBlockedModal } from '../blockers/MarkBlockedModal';
import { AIExplainabilityModal } from '../../components/AIExplainabilityModal';
import { SOPAssistantModal } from '../../components/SOPAssistantModal';

interface TaskDetailDrawerProps {
  taskId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({ taskId, isOpen, onClose }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasPermission } = usePermission();

  const { data: task, isLoading, refetch } = useTaskDetail(taskId || undefined);
  const updateStatusMutation = useUpdateTaskStatus();
  const assignTaskMutation = useAssignTask();
  const updatePriorityMutation = useUpdateTaskPriority();

  // AI Mutations
  const recommendAIMutation = useRecommendAIPriority();
  const approveAIMutation = useApproveAIPriority();
  const rejectAIMutation = useRejectAIPriority();

  const [activeTab, setActiveTab] = useState<'overview' | 'comments' | 'activity' | 'ai'>('overview');
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isEditingAssignee, setIsEditingAssignee] = useState(false);
  const [isMarkBlockedOpen, setIsMarkBlockedOpen] = useState(false);

  // Modals
  const [isExplainModalOpen, setIsExplainModalOpen] = useState(false);
  const [isSOPModalOpen, setIsSOPModalOpen] = useState(false);

  // Fetch persistent comments
  useEffect(() => {
    if (taskId && isOpen) {
      taskApi.getComments(taskId)
        .then((res) => setComments(res))
        .catch((err) => console.error("Failed to load comments:", err));
    }
  }, [taskId, isOpen]);

  if (!taskId) return null;

  const handleStatusChange = async (newStatus: string) => {
    try {
      await updateStatusMutation.mutateAsync({ id: taskId, status: newStatus });
      toast('Task status updated', { type: 'success', description: `Saved as "${newStatus}".` });
      refetch();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Status update failed', { type: 'error' });
    }
  };

  const handleAssigneeChange = async (newAssigneeId: number | null) => {
    try {
      await assignTaskMutation.mutateAsync({ id: taskId, assigneeId: newAssigneeId });
      setIsEditingAssignee(false);
      toast('Task re-assigned', { type: 'success', description: 'Assignee workload updated.' });
      refetch();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Reallocation failed', { type: 'error' });
    }
  };

  const handlePriorityChange = async (newPriority: string) => {
    try {
      await updatePriorityMutation.mutateAsync({ id: taskId, priority: newPriority });
      toast('Task priority updated', { type: 'success', description: `Priority set to ${newPriority}.` });
      refetch();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Priority update failed', { type: 'error' });
    }
  };

  const handleToggleChecklist = async (itemId: string) => {
    if (!task) return;
    const updated = (task.checklist || []).map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    try {
      await teamMemberApi.updateChecklist(taskId, updated);
      refetch();
      toast('Checklist updated', { type: 'success' });
    } catch (err) {
      toast('Failed to update checklist', { type: 'error' });
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      setIsSubmittingComment(true);
      const newC = await taskApi.addComment(taskId, commentText.trim());
      setComments([newC, ...comments]);
      setCommentText('');
      toast('Comment posted', { type: 'success' });
      refetch();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Failed to post comment', { type: 'error' });
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    try {
      await taskApi.deleteComment(taskId, commentId);
      setComments(comments.filter((c) => c.id !== commentId));
      toast('Comment deleted', { type: 'info' });
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Failed to delete comment', { type: 'error' });
    }
  };

  const handleRequestAIPrioritization = async () => {
    try {
      await recommendAIMutation.mutateAsync(taskId);
      toast('AI Prioritization generated', {
        type: 'success',
        description: 'Structured recommendation generated. Awaiting Admin/COE approval.',
      });
      refetch();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'AI Prioritization failed', { type: 'error' });
    }
  };

  const handleApproveAIPriority = async () => {
    try {
      await approveAIMutation.mutateAsync(taskId);
      toast('AI Priority Approved!', {
        type: 'success',
        description: `Task priority updated to ${task?.ai_recommended_priority}. Approval logged.`,
      });
      refetch();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Approval failed', { type: 'error' });
    }
  };

  const activeBlockers = task?.blockers?.filter((b) => b.status !== 'RESOLVED' && b.status !== 'Resolved') || [];

  return (
    <>
      <Drawer isOpen={isOpen} onClose={onClose} title={task ? `${task.task_code}` : 'Task Details'} size="lg">
        {isLoading || !task ? (
          <div className="space-y-4 p-4 animate-pulse">
            <div className="h-8 bg-zinc-900 rounded-xl w-3/4" />
            <div className="h-20 bg-zinc-900 rounded-xl" />
            <div className="h-32 bg-zinc-900 rounded-xl" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header: Title & Badges */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-950/50 border border-indigo-800/40 px-2.5 py-1 rounded-md">
                  {task.task_code}
                </span>
                <Badge variant={task.status === 'Completed' || task.status === 'DONE' ? 'emerald' : task.status === 'Blocked' || task.status === 'BLOCKED' ? 'rose' : 'blue'} size="sm">
                  {task.status}
                </Badge>
                <Badge variant={task.priority === 'Critical' || task.priority === 'L1' ? 'rose' : task.priority === 'High' || task.priority === 'L2' ? 'amber' : 'zinc'} size="sm">
                  {task.priority}
                </Badge>
                {task.project && (
                  <span className="text-xs font-semibold text-zinc-300 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <FolderKanban className="w-3 h-3 text-indigo-400" /> {task.project.name}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-white tracking-tight">{task.title}</h3>
            </div>

            {/* Quick Action Control Strip: Status & Priority SLA */}
            <div className="p-3.5 rounded-2xl bg-[#0F0F12] border border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">Lifecycle Status</label>
                <select
                  value={task.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="w-full bg-[#18181D] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Backlog">BACKLOG</option>
                  <option value="To Do">NOT STARTED (TO DO)</option>
                  <option value="In Progress">IN PROGRESS</option>
                  <option value="In Review">IN REVIEW</option>
                  <option value="Blocked">BLOCKED</option>
                  <option value="Completed">DONE (COMPLETED)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">Priority SLA</label>
                <select
                  value={task.priority}
                  onChange={(e) => handlePriorityChange(e.target.value)}
                  className="w-full bg-[#18181D] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="L1">L1 — Critical Attention</option>
                  <option value="L2">L2 — High Priority</option>
                  <option value="L3">L3 — Standard Normal</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            {/* AI Explainers & SOP Action Shortcuts */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsExplainModalOpen(true)}
                className="flex-1 py-2 px-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-xs font-semibold text-indigo-300 hover:bg-indigo-900/50 flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>Why this matters (AI)</span>
              </button>
              <button
                onClick={() => setIsSOPModalOpen(true)}
                className="flex-1 py-2 px-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-xs font-semibold text-cyan-300 hover:bg-cyan-900/50 flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <FileText className="w-3.5 h-3.5 text-cyan-400" />
                <span>How to execute (SOP)</span>
              </button>
            </div>

            {/* Active Blocker Alert Banner */}
            {activeBlockers.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs space-y-1.5">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>Active Blocker Impeding Task</span>
                </div>
                {activeBlockers.map((b) => (
                  <p key={b.id} className="text-zinc-300 pl-6">
                    &bull; {b.title} <span className="text-[10px] font-mono text-rose-400">({b.severity})</span>
                  </p>
                ))}
              </div>
            )}

            {/* Tab Navigation */}
            <div className="flex items-center gap-1 border-b border-white/[0.08] pb-1 text-xs">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                  activeTab === 'overview' ? 'bg-white/10 text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Overview & Details
              </button>
              <button
                onClick={() => setActiveTab('comments')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 ${
                  activeTab === 'comments' ? 'bg-white/10 text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Comments ({comments.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('activity')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 ${
                  activeTab === 'activity' ? 'bg-white/10 text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Activity History</span>
              </button>
              <button
                onClick={() => setActiveTab('ai')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 ${
                  activeTab === 'ai' ? 'bg-indigo-950/60 text-indigo-300 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>AI Governance</span>
              </button>
            </div>

            {/* TAB CONTENT: Overview */}
            {activeTab === 'overview' && (
              <div className="space-y-5 text-xs text-zinc-300">
                {/* Description */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">Description</div>
                  <p className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.08] text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {task.description || 'No description provided for this work item.'}
                  </p>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.08]">
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500">Department</span>
                    <div className="font-semibold text-white mt-0.5">{task.department?.name || 'General Operations'}</div>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500">Assignee</span>
                    <div className="font-semibold text-white mt-0.5 flex items-center gap-1.5">
                      <Avatar name={task.assignee?.full_name || 'Unassigned'} size="xs" />
                      <span>{task.assignee?.full_name || 'Unassigned'}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500">SLA Target Date</span>
                    <div className="font-semibold text-indigo-300 mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-indigo-400" />
                      <span>{task.sla_due_date ? new Date(task.sla_due_date).toLocaleDateString() : 'None'}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500">Estimated Effort</span>
                    <div className="font-semibold text-white mt-0.5">{task.estimated_hours}h estimated</div>
                  </div>
                </div>

                {/* Execution Checklist */}
                {task.checklist && task.checklist.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">Execution Checklist</div>
                    <div className="space-y-1.5">
                      {task.checklist.map((item) => (
                        <label
                          key={item.id}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] transition-colors cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={item.completed}
                            onChange={() => handleToggleChecklist(item.id)}
                            className="rounded border-zinc-700 text-indigo-600 focus:ring-0 bg-zinc-900 w-4 h-4 cursor-pointer"
                          />
                          <span className={`text-xs ${item.completed ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                            {item.title}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: Persistent Comments */}
            {activeTab === 'comments' && (
              <div className="space-y-4">
                {/* Add Comment Form */}
                <form onSubmit={handleAddComment} className="space-y-2">
                  <textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add operational notes or status comment..."
                    rows={3}
                    className="w-full bg-[#141418] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 resize-none"
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      isLoading={isSubmittingComment}
                      disabled={!commentText.trim()}
                      icon={<Send className="w-3 h-3" />}
                    >
                      Post Comment
                    </Button>
                  </div>
                </form>

                {/* Comment List */}
                <div className="space-y-3 pt-2">
                  {comments.length === 0 ? (
                    <div className="text-center py-6 text-xs text-zinc-500">
                      No comments logged yet. Start the conversation.
                    </div>
                  ) : (
                    comments.map((c) => (
                      <div key={c.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <Avatar name={c.user?.full_name || 'User'} size="xs" />
                            <span className="font-semibold text-white">{c.user?.full_name || 'Team Member'}</span>
                            <span className="text-[10px] font-mono text-zinc-500">
                              {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          {(user?.id === c.user_id || user?.role === 'Admin / COE') && (
                            <button
                              onClick={() => handleDeleteComment(c.id)}
                              className="text-zinc-500 hover:text-rose-400 transition-colors p-1"
                              title="Delete comment"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap pl-6">
                          {c.content}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: Activity History */}
            {activeTab === 'activity' && (
              <div className="space-y-3">
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">Activity Audit Timeline</div>
                {(!task.activity_log || task.activity_log.length === 0) ? (
                  <div className="text-center py-6 text-xs text-zinc-500">
                    No activity recorded yet.
                  </div>
                ) : (
                  <div className="space-y-2 border-l border-white/10 pl-3 ml-2">
                    {task.activity_log.map((act, idx) => (
                      <div key={idx} className="relative space-y-0.5 text-xs">
                        <div className="absolute -left-[19px] top-1 w-2 h-2 rounded-full bg-indigo-500" />
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-200">{act.actor}</span>
                          <span className="text-zinc-400">{act.action}</span>
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500">
                          {new Date(act.timestamp).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: AI Governance */}
            {activeTab === 'ai' && (
              <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-800/40 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
                    <h4 className="text-sm font-bold text-white">AI Prioritization & Risk Assessment</h4>
                  </div>
                  <Button
                    size="sm"
                    variant="glass"
                    isLoading={recommendAIMutation.isPending}
                    onClick={handleRequestAIPrioritization}
                    icon={<RefreshCw className="w-3 h-3" />}
                  >
                    Re-Score
                  </Button>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-400">Recommended Priority:</span>
                    <Badge variant="purple" size="sm">
                      {task.ai_recommended_priority || 'L2 (Recommended)'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-400">Confidence Score:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {task.ai_confidence ? `${Math.round(task.ai_confidence * 100)}%` : '88% (Reliable)'}
                    </span>
                  </div>
                  <p className="text-zinc-300 text-xs pt-1 border-t border-white/10">
                    {task.ai_reasoning || 'Task is critical on milestone critical path. Near-term SLA deadline approaching.'}
                  </p>
                </div>

                {task.ai_recommended_priority && task.ai_recommended_priority !== task.priority && (
                  <ActionGuard permission={PERMISSIONS.TASK_APPROVE_AI_PRIORITY}>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        className="flex-1"
                        isLoading={approveAIMutation.isPending}
                        onClick={handleApproveAIPriority}
                        icon={<Check className="w-3.5 h-3.5" />}
                      >
                        Approve Priority Recommendation
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        isLoading={rejectAIMutation.isPending}
                        onClick={() => rejectAIMutation.mutate(task.id)}
                      >
                        Reject
                      </Button>
                    </div>
                  </ActionGuard>
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Explainability Modal */}
      {isExplainModalOpen && (
        <AIExplainabilityModal taskId={taskId} isOpen={isExplainModalOpen} onClose={() => setIsExplainModalOpen(false)} />
      )}

      {/* SOP Guidance Modal */}
      {isSOPModalOpen && (
        <SOPAssistantModal taskId={taskId} isOpen={isSOPModalOpen} onClose={() => setIsSOPModalOpen(false)} />
      )}
    </>
  );
};

export default TaskDetailDrawer;
