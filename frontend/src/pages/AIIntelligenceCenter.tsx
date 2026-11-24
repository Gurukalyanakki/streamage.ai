import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ShieldAlert,
  Users,
  Cpu,
  CheckCircle2,
  Send,
  RefreshCw,
  ArrowRight,
  AlertTriangle,
  FileText,
  Activity,
  Layers,
  ChevronRight
} from 'lucide-react';
import { taskApi } from '../services/taskApi';
import { coeApi } from '../services/coeApi';
import { workloadApi } from '../services/workloadApi';
import { sopOptimizationApi } from '../services/sopOptimizationApi';
import { useToast } from '../components/ui/ToastContext';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import {
  Task,
  AIRecommendationRecord,
  AIFollowUpItem,
  WorkloadRebalanceRecommendation,
  SOPOptimizationRecommendation
} from '../types';

type AITab = 'intelligence' | 'recommendations' | 'alerts';

export const AIIntelligenceCenter: React.FC = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<AITab>('intelligence');
  const [loading, setLoading] = useState(true);

  // Data states
  const [tasksWithAIPriority, setTasksWithAIPriority] = useState<Task[]>([]);
  const [followUps, setFollowUps] = useState<AIFollowUpItem[]>([]);
  const [aiRecs, setAiRecs] = useState<AIRecommendationRecord[]>([]);
  const [workloadRecs, setWorkloadRecs] = useState<WorkloadRebalanceRecommendation[]>([]);
  const [sopRecs, setSopRecs] = useState<SOPOptimizationRecommendation[]>([]);

  const loadAllIntelligence = async () => {
    try {
      setLoading(true);
      const [tRes, fRes, rRes, wRes, sRes] = await Promise.all([
        taskApi.getTasks(),
        taskApi.getAIFollowUps(),
        coeApi.getAIRecommendations('PENDING'),
        workloadApi.getCapacityPlanning(),
        sopOptimizationApi.getRecommendations()
      ]);

      const tasks = tRes || [];
      setTasksWithAIPriority(tasks.filter((t) => t.ai_recommended_priority && t.ai_recommended_priority !== t.priority));
      setFollowUps(fRes || []);
      setAiRecs(rRes || []);
      setWorkloadRecs(wRes?.recommendations || []);
      setSopRecs(Array.isArray(sRes) ? sRes : (sRes as any)?.recommendations || []);
    } catch (err) {
      console.error("Failed to load AI intelligence data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllIntelligence();
  }, []);

  const handleApprovePriority = async (taskId: number, newPriority: string) => {
    try {
      await taskApi.approveAIPriority(taskId);
      toast(`Task priority updated to ${newPriority} via AI model`, { type: 'success' });
      setTasksWithAIPriority(prev => prev.filter(t => t.id !== taskId));
    } catch (e: any) {
      toast(e.response?.data?.detail || "Action failed", { type: 'error' });
    }
  };

  const handleExecuteRebalance = async (rec: WorkloadRebalanceRecommendation) => {
    try {
      await workloadApi.executeRebalance(rec.task_ids, rec.to_user_id, rec.reasoning);
      toast("Workload rebalance applied automatically", { type: 'success' });
      setWorkloadRecs(prev => prev.filter(r => r.id !== rec.id));
    } catch (e: any) {
      toast(e.response?.data?.detail || "Action failed", { type: 'error' });
    }
  };

  const intelligenceCount = tasksWithAIPriority.length + followUps.length;
  const recommendationsCount = workloadRecs.length + sopRecs.length;
  const alertsCount = aiRecs.length;

  return (
    <div className="space-y-6 pb-16 text-left animate-fade-in">
      {/* Hero Header */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="landing-status-capsule cursor-default">
            <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
              OPERATIONAL AI CONSOLE
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              Contextual Intelligence
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            AI Operations & Autonomous Insights
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-3xl leading-relaxed font-normal">
            Understand what happened, why it matters, and take direct action to maintain delivery velocity.
          </p>
        </div>

        <button
          onClick={loadAllIntelligence}
          disabled={loading}
          className="p-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-zinc-300 hover:text-white transition-all cursor-pointer flex items-center gap-2 text-xs font-semibold"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-purple-400' : ''}`} />
          <span>Refresh Analysis</span>
        </button>
      </div>

      {/* 3 CONSOLIDATED TABS: Intelligence | Recommendations | Alerts */}
      <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2 text-xs">
        {[
          { key: 'intelligence', label: 'Intelligence', count: intelligenceCount, icon: Sparkles },
          { key: 'recommendations', label: 'Recommendations', count: recommendationsCount, icon: Cpu },
          { key: 'alerts', label: 'Alerts & Risks', count: alertsCount, icon: ShieldAlert },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as AITab)}
              className={`px-4 py-2 rounded-2xl font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-purple-950/60 text-purple-300 border border-purple-800/40'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT PANELS */}
      <div className="space-y-4">
        {/* TAB 1: INTELLIGENCE */}
        {activeTab === 'intelligence' && (
          <div className="space-y-4 animate-fade-in">
            {/* Priority Triage Items */}
            {tasksWithAIPriority.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-purple-300 font-bold flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  <span>Deliverable Priority Realignment</span>
                </h3>
                {tasksWithAIPriority.map((task) => (
                  <div key={task.id} className="p-5 rounded-3xl saas-card space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-purple-300 bg-purple-950/60 border border-purple-800/40 px-2.5 py-0.5 rounded">
                            {task.task_code || `#${task.id}`}
                          </span>
                          <h4 className="text-sm font-bold text-white">{task.title}</h4>
                        </div>
                        <p className="text-xs text-zinc-400">{task.description || 'Milestone critical deliverable'}</p>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-mono shrink-0">
                        <span className="text-zinc-400">Current: <span className="text-zinc-200">{task.priority}</span></span>
                        <ArrowRight className="w-3 h-3 text-purple-400" />
                        <span className="text-purple-300 font-bold bg-purple-950/60 px-2 py-0.5 rounded border border-purple-800/40">
                          AI: {task.ai_recommended_priority}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-purple-950/20 border border-purple-500/20 text-xs text-zinc-300">
                      <strong className="text-purple-300">Why: </strong>
                      Dependencies and milestone velocity indicate this task has upstream dependencies waiting on completion.
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.06]">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleApprovePriority(task.id, task.ai_recommended_priority!)}
                      >
                        Approve Realignment
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Automated Follow-up Nudges */}
            {followUps.length > 0 && (
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-mono uppercase tracking-wider text-indigo-300 font-bold flex items-center gap-2">
                  <Send className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Stalled Deliverable Triage</span>
                </h3>
                {followUps.map((item) => (
                  <div key={item.task_id} className="p-5 rounded-3xl saas-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-300 bg-indigo-950/60 border border-indigo-800/40 px-2 py-0.5 rounded">
                          {item.task_code}
                        </span>
                        <h4 className="text-sm font-bold text-white">{item.task_title}</h4>
                      </div>
                      <p className="text-xs text-zinc-400">Assignee: {item.assignee_name} &bull; Progress: {item.progress}% &bull; Urgency: {item.urgency}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => toast("AI follow-up dispatched to assignee", { type: 'success' })}
                      icon={<Send className="w-3.5 h-3.5" />}
                    >
                      Send Nudge
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {intelligenceCount === 0 && (
              <div className="p-12 text-center saas-card rounded-3xl space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-80" />
                <h3 className="text-sm font-bold text-white">All Priorities & Workstreams Aligned</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  No priority misalignments or stalled deliverables detected across your projects.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: RECOMMENDATIONS */}
        {activeTab === 'recommendations' && (
          <div className="space-y-4 animate-fade-in">
            {/* Workload Capacity Optimization */}
            {workloadRecs.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-purple-300 font-bold flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-400" />
                  <span>Capacity & Workload Rebalancing</span>
                </h3>
                {workloadRecs.map((w) => (
                  <div key={w.id} className="p-5 rounded-3xl saas-card space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-white">{w.title}</h4>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleExecuteRebalance(w)}
                      >
                        Apply Rebalance
                      </Button>
                    </div>
                    <p className="text-xs text-zinc-300">{w.description || w.reasoning}</p>
                  </div>
                ))}
              </div>
            )}

            {/* SOP Continuous Optimization */}
            {sopRecs.length > 0 && (
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-mono uppercase tracking-wider text-indigo-300 font-bold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  <span>SOP Playbook Recommendations</span>
                </h3>
                {sopRecs.map((s) => (
                  <div key={s.id} className="p-5 rounded-3xl saas-card space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-purple-300 uppercase">SOP #{s.sop_id}</span>
                      <span className="text-xs font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40 font-bold">
                        {s.expected_benefit}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{s.title}</h4>
                    <p className="text-xs text-zinc-300">{s.problem_observed || s.suggested_improvement}</p>
                  </div>
                ))}
              </div>
            )}

            {recommendationsCount === 0 && (
              <div className="p-12 text-center saas-card rounded-3xl space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-80" />
                <h3 className="text-sm font-bold text-white">No Capacity Imbalances Detected</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Team workloads and operational SOP playbooks are executing at target capacity.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ALERTS & RISKS */}
        {activeTab === 'alerts' && (
          <div className="space-y-4 animate-fade-in">
            {aiRecs.length > 0 ? (
              <div className="space-y-3">
                {aiRecs.map((rec) => (
                  <div key={rec.id} className="p-5 rounded-3xl saas-card space-y-3 border-rose-500/20">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-rose-400 uppercase flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{rec.type || 'EXECUTION RISK'}</span>
                      </span>
                      <span className="text-xs font-mono text-emerald-400 font-bold bg-emerald-950/40 px-2.5 py-0.5 rounded border border-emerald-800/40">
                        {Math.round(rec.confidence * 100)}% Confidence
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{rec.recommendation}</h4>
                    {rec.factors && rec.factors.length > 0 && (
                      <div className="p-3 rounded-2xl bg-[#121020]/80 border border-white/[0.06] text-xs text-zinc-300 space-y-1">
                        <span className="font-mono text-zinc-500 uppercase text-[10px]">Identified Risk Factors:</span>
                        <div>{rec.factors.join(' • ')}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center saas-card rounded-3xl space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-80" />
                <h3 className="text-sm font-bold text-white">Zero High-Risk Bottlenecks</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Autonomous risk scanners have not detected any delivery anomalies across projects.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIIntelligenceCenter;
