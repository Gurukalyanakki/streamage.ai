import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Sparkles,
  BookOpen,
  AlertOctagon,
  Clock,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  RefreshCw,
  Zap,
  List,
  Grid,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { teamMemberApi } from '../../services/teamMemberApi';
import { apiClient } from '../../services/apiClient';
import { TeamMemberTodayFocus, Task, TaskChecklistItem } from '../../types';
import { TaskDetailDrawer } from '../../features/tasks/TaskDetailDrawer';
import { AIExplainabilityModal } from '../../components/AIExplainabilityModal';
import { SOPAssistantModal } from '../../components/SOPAssistantModal';
import { ReportBlockerModal } from '../../components/ReportBlockerModal';

export const TeamMemberDashboard: React.FC = () => {
  const { user } = useAuth();
  const [focusData, setFocusData] = useState<TeamMemberTodayFocus | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<'TODAY' | 'OVERDUE' | 'UPCOMING' | 'BLOCKED' | 'COMPLETED'>('TODAY');

  // Modals & Drawer
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [explainTaskId, setExplainTaskId] = useState<number | null>(null);
  const [sopTaskId, setSopTaskId] = useState<number | null>(null);
  const [blockerTask, setBlockerTask] = useState<Task | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await teamMemberApi.getTodayFocus();
      setFocusData(res);
    } catch (err) {
      console.error("Failed to load today's focus:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleChecklist = async (task: Task, chkId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedChecklist = (task.checklist || []).map((c) =>
      c.id === chkId ? { ...c, completed: !c.completed } : c
    );
    try {
      await teamMemberApi.updateChecklist(task.id, updatedChecklist);
      loadData();
    } catch (err) {
      console.error("Failed to update checklist:", err);
    }
  };

  const handleStatusChange = async (taskId: number, newStatus: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await apiClient.patch(`/tasks/${taskId}/status`, { status: newStatus });
      loadData();
    } catch (err) {
      console.error("Failed to update task status:", err);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">Synthesizing personal execution focus...</p>
      </div>
    );
  }

  const topTask = focusData?.top_task;
  const activeTasks = focusData?.active_tasks || [];

  const now = new Date();
  const filteredTasks = activeTasks.filter((t) => {
    if (filterTab === 'TODAY') return t.status !== 'Completed' && t.status !== 'Blocked';
    if (filterTab === 'OVERDUE') {
      return t.status !== 'Completed' && t.sla_due_date && new Date(t.sla_due_date) < now;
    }
    if (filterTab === 'BLOCKED') return t.status === 'Blocked';
    if (filterTab === 'COMPLETED') return t.status === 'Completed';
    return true; // UPCOMING
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-8 animate-fade-in text-left">
      {/* Personalized Greeting Header (Rule 30 & 91) */}
      <div className="p-6 rounded-3xl bg-zinc-900/40 border border-white/[0.08] shadow-2xl backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-800/40">
              MY WORKSPACE
            </span>
            <span className="text-xs text-zinc-500 font-mono">Focus Execution OS</span>
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            {getGreeting()}, {user?.full_name?.split(' ')[0] || 'Team Member'}.
          </h1>
          <p className="text-xs text-zinc-400">
            Here are your priority work items, checklist milestones, and AI recommendations for today.
          </p>
        </div>

        <button
          onClick={loadData}
          className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Top Focus Hero Card */}
      {topTask ? (
        <div className="p-6 md:p-7 rounded-3xl bg-gradient-to-br from-indigo-950/40 via-[#0C0C0F] to-[#0C0C0F] border border-indigo-500/30 shadow-2xl space-y-5 relative overflow-hidden backdrop-blur-md">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="font-mono font-bold text-[11px] px-2.5 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                #1 DAILY PRIORITY
              </span>
              <span className="text-xs font-mono text-zinc-400 bg-white/[0.04] px-2 py-0.5 rounded border border-white/10">
                {topTask.task_code}
              </span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                topTask.priority === 'Critical' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
              }`}>
                {topTask.priority}
              </span>
            </div>

            {topTask.sla_due_date && (
              <div className="flex items-center gap-1.5 text-xs font-mono text-indigo-300 bg-indigo-950/60 px-3 py-1 rounded-xl border border-indigo-800/40">
                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                <span>SLA Due: {new Date(topTask.sla_due_date).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white tracking-tight">{topTask.title}</h2>
            <p className="text-xs text-zinc-300 leading-relaxed max-w-3xl">{topTask.description}</p>
          </div>

          {/* AI Focus Recommendation */}
          <div className="p-3.5 rounded-2xl bg-black/40 border border-indigo-500/20 text-xs text-zinc-300 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
            <div>
              <span className="font-semibold text-indigo-300">AI Next Action: </span>
              <span>{focusData?.focus_recommendation}</span>
            </div>
          </div>

          {/* Checklist in Top Task */}
          {topTask.checklist && topTask.checklist.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.08] space-y-2 text-xs">
              <div className="text-[10px] font-mono uppercase text-zinc-500 font-bold">Execution Checklist</div>
              <div className="space-y-1.5">
                {topTask.checklist.map((item) => (
                  <div
                    key={item.id}
                    onClick={(e) => handleToggleChecklist(topTask, item.id, e)}
                    className="flex items-center gap-2 cursor-pointer text-zinc-300 hover:text-white"
                  >
                    <input
                      type="checkbox"
                      checked={item.completed}
                      readOnly
                      className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-0 cursor-pointer w-3.5 h-3.5"
                    />
                    <span className={item.completed ? 'line-through text-zinc-500' : ''}>{item.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons Toolbar */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <button
              onClick={() => setExplainTaskId(topTask.id)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Why this matters (AI)</span>
            </button>

            <button
              onClick={() => setSopTaskId(topTask.id)}
              className="px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 font-semibold flex items-center gap-1.5 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>How should I do this? (SOP)</span>
            </button>

            <button
              onClick={() => setBlockerTask(topTask)}
              className="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 font-semibold flex items-center gap-1.5 transition-colors"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>Report Blocker</span>
            </button>

            <div className="ml-auto">
              <button
                onClick={(e) => handleStatusChange(topTask.id, 'Completed', e)}
                className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-colors flex items-center gap-1.5 shadow-lg shadow-indigo-600/30"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Completed</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-3xl bg-[#0C0C0F] border border-white/[0.08] text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
          <h3 className="text-sm font-semibold text-white">All clear! No pending priority tasks for today.</h3>
          <p className="text-xs text-zinc-500">You are ahead of your SLA milestone targets.</p>
        </div>
      )}

      {/* Task Queue Workspace */}
      <div className="p-6 rounded-3xl bg-[#0C0C0F] border border-white/[0.08] space-y-4 shadow-xl">
        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-white/[0.08] pb-3 text-xs">
          {(['TODAY', 'OVERDUE', 'UPCOMING', 'BLOCKED', 'COMPLETED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterTab(tab)}
              className={`px-3.5 py-1.5 rounded-xl font-medium transition-all ${
                filterTab === tab
                  ? 'bg-indigo-600 text-white font-semibold shadow-md shadow-indigo-600/30'
                  : 'bg-white/[0.02] text-zinc-400 hover:text-white border border-white/[0.06]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tasks List */}
        <div className="space-y-2.5">
          {filteredTasks.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">No tasks in this category.</div>
          ) : (
            filteredTasks.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedTaskId(t.id)}
                className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] hover:border-white/20 transition-all cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-indigo-400 bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-800/40">
                      {t.task_code}
                    </span>
                    <span className="text-xs font-semibold text-white">{t.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                      t.priority === 'Critical' || t.priority === 'L1' ? 'bg-rose-500/20 text-rose-300' : 'bg-white/[0.05] text-zinc-400'
                    }`}>
                      {t.priority}
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                      t.status === 'Blocked' ? 'bg-rose-950 text-rose-400 font-bold border border-rose-800/40' : 'bg-white/[0.05] text-zinc-400'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                </div>

                {/* Inline Checklist */}
                {t.checklist && t.checklist.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1 text-xs">
                    {t.checklist.map((item) => (
                      <div
                        key={item.id}
                        onClick={(e) => handleToggleChecklist(t, item.id, e)}
                        className="flex items-center gap-1.5 text-zinc-300 hover:text-white"
                      >
                        <input
                          type="checkbox"
                          checked={item.completed}
                          readOnly
                          className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-0 cursor-pointer w-3.5 h-3.5"
                        />
                        <span className={item.completed ? 'line-through text-zinc-500' : ''}>{item.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Task Detail Drawer */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        isOpen={!!selectedTaskId}
        onClose={() => {
          setSelectedTaskId(null);
          loadData();
        }}
      />

      {/* Interactive Modals */}
      <AIExplainabilityModal
        taskId={explainTaskId}
        isOpen={explainTaskId !== null}
        onClose={() => setExplainTaskId(null)}
      />

      <SOPAssistantModal
        taskId={sopTaskId}
        isOpen={sopTaskId !== null}
        onClose={() => setSopTaskId(null)}
      />

      <ReportBlockerModal
        taskId={blockerTask?.id || null}
        taskCode={blockerTask?.task_code}
        taskTitle={blockerTask?.title}
        isOpen={blockerTask !== null}
        onClose={() => setBlockerTask(null)}
        onSuccess={loadData}
      />
    </div>
  );
};

export default TeamMemberDashboard;
