import React, { useState, useEffect } from 'react';
import { sopOptimizationApi } from '../services/sopOptimizationApi';
import { userApi } from '../services/authApi';
import {
  SOPOptimizationAnalysisResult,
  SOPOptimizationRecommendation,
  Department,
} from '../types';
import { Card, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  FileCheck2,
  TrendingUp,
  Building2,
  Layers,
  ArrowRight,
  ShieldCheck,
  Zap,
  Check,
  AlertOctagon,
} from 'lucide-react';

export const SOPOptimization: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<number | undefined>();
  const [analysisData, setAnalysisData] = useState<SOPOptimizationAnalysisResult | null>(null);
  const [recommendations, setRecommendations] = useState<SOPOptimizationRecommendation[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [reviewingRec, setReviewingRec] = useState<SOPOptimizationRecommendation | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | 'implement'>('approve');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadData = async (deptId?: number) => {
    try {
      const [depts, recs] = await Promise.all([
        userApi.getDepartments(),
        sopOptimizationApi.getRecommendations(deptId),
      ]);
      setDepartments(depts);
      setRecommendations(recs);
    } catch (err) {
      console.error('Failed to load SOP data', err);
    }
  };

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    setSuccessMessage(null);
    try {
      const result = await sopOptimizationApi.analyze(selectedDeptId);
      setAnalysisData(result);
      setRecommendations(result.recommendations || []);
      setSuccessMessage('Continuous SOP Optimization analysis completed successfully.');
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      console.error('Analysis failed', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    loadData(selectedDeptId);
    handleRunAnalysis();
  }, [selectedDeptId]);

  const handleOpenReview = (rec: SOPOptimizationRecommendation, action: 'approve' | 'reject' | 'implement') => {
    setReviewingRec(rec);
    setReviewAction(action);
    setReviewNotes('');
  };

  const handleSubmitReview = async () => {
    if (!reviewingRec) return;
    setIsSubmittingReview(true);
    try {
      const updated = await sopOptimizationApi.reviewRecommendation(
        reviewingRec.id,
        reviewAction,
        reviewNotes
      );
      setRecommendations((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      setReviewingRec(null);
      setSuccessMessage(`Recommendation marked as ${updated.status}.`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      console.error('Failed to submit review', err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const filteredRecommendations = recommendations.filter((r) => {
    if (statusFilter === 'ALL') return true;
    return r.status === statusFilter;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <Badge variant="emerald" size="sm">APPROVED</Badge>;
      case 'REJECTED':
        return <Badge variant="rose" size="sm">REJECTED</Badge>;
      case 'IMPLEMENTED':
        return <Badge variant="purple" size="sm">IMPLEMENTED</Badge>;
      default:
        return <Badge variant="amber" size="sm">PENDING REVIEW</Badge>;
    }
  };

  const getConfidenceBadge = (confidence: string) => {
    switch (confidence.toUpperCase()) {
      case 'HIGH':
        return <Badge variant="emerald" size="sm">High Confidence (94%)</Badge>;
      case 'MEDIUM':
        return <Badge variant="blue" size="sm">Medium Confidence (78%)</Badge>;
      default:
        return <Badge variant="zinc" size="sm">Low / Baseline</Badge>;
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Badge variant="purple" size="md">COE Machine Learning Intelligence</Badge>
            <span className="text-xs text-zinc-500 font-mono">Continuous SOP Optimization</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Sparkles className="w-7 h-7 text-purple-400" />
            Continuous SOP Optimization
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Analyze historical task execution, recurring blockers, and department throughput to suggest high-impact operational improvements.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedDeptId || ''}
            onChange={(e) => setSelectedDeptId(e.target.value ? Number(e.target.value) : undefined)}
            className="px-3 py-2 rounded-xl bg-[#141418] border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-purple-500"
          >
            <option value="">All Departments (Organization-Wide)</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>

          <Button
            onClick={handleRunAnalysis}
            isLoading={isAnalyzing}
            icon={<RefreshCw className="w-4 h-4" />}
          >
            Run Continuous AI Analysis
          </Button>
        </div>
      </div>

      {/* Human-in-the-loop Governance Callout */}
      <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-800/40 flex items-start gap-3 text-xs text-blue-200">
        <ShieldCheck className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-blue-300">Human Governance Required:</span> AI continuously analyzes historical patterns and generates optimization recommendations. Organizational SOP documents are <strong>never automatically modified</strong> without explicit human review and approval by an authorized Admin or COE Lead.
        </div>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {successMessage}
        </div>
      )}

      {/* Insufficient data notification if applicable */}
      {analysisData?.data_status === 'INSUFFICIENT_DATA' && (
        <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-800/40 text-xs text-amber-200 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
          <div>
            <span className="font-bold">Insufficient Historical Data:</span> Historical dataset is currently below the statistical regression threshold (N &lt; 3 tasks). Baseline operational telemetry is active; recommendations will scale automatically as historical execution volume increases.
          </div>
        </div>
      )}

      {/* SECTION 1: EXECUTION PATTERNS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-400" />
            1. Historical Execution Patterns
          </h2>
          <span className="text-xs text-zinc-400 font-mono">
            {analysisData?.data_period || 'Past 30 Days'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {!analysisData?.patterns || analysisData.patterns.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500 italic col-span-2 border border-zinc-800 rounded-2xl bg-[#121215]">
              No recurring execution patterns identified for selected scope.
            </div>
          ) : (
            analysisData.patterns.map((p) => (
              <Card key={p.id} className="p-5 border-zinc-800/80 bg-[#121215] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-zinc-100">{p.name}</span>
                  <Badge variant={p.impact_level === 'HIGH' ? 'rose' : 'amber'} size="sm">
                    {p.impact_level} IMPACT
                  </Badge>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{p.description}</p>
                <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-2 border-t border-zinc-800">
                  <span>Category: {p.category}</span>
                  <span className="font-mono">Observed Frequency: {p.frequency}x</span>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* SECTION 2: RECURRING ISSUES */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
            2. Recurring Operational Issues & Delays
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {!analysisData?.recurring_issues || analysisData.recurring_issues.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500 italic col-span-2 border border-zinc-800 rounded-2xl bg-[#121215]">
              No recurring bottleneck clusters detected.
            </div>
          ) : (
            analysisData.recurring_issues.map((issue) => (
              <Card key={issue.id} className="p-5 border-rose-950/40 bg-gradient-to-br from-rose-950/10 via-[#121215] to-[#121215] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-rose-200">{issue.category}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800 font-mono">
                    {issue.frequency} Incidents
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{issue.description}</p>
                <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-2 border-t border-zinc-800/80">
                  <span>Affected: {issue.affected_department || 'COE Operations'}</span>
                  <span className="font-semibold text-rose-400">+{issue.average_delay_days}d avg delay</span>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* SECTION 3: AI RECOMMENDATIONS & HUMAN APPROVAL WORKFLOW */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              3. AI Optimization Recommendations & Triage
            </h2>
            <p className="text-xs text-zinc-400">
              Review, approve, or reject operational adjustments generated from historical patterns.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[#141418] border border-zinc-800 p-1 rounded-xl text-xs">
            {['ALL', 'PENDING', 'APPROVED', 'IMPLEMENTED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  statusFilter === st
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredRecommendations.length === 0 ? (
            <div className="p-12 text-center text-xs text-zinc-500 italic border border-zinc-800 rounded-2xl bg-[#121215]">
              No recommendations match status filter '{statusFilter}'.
            </div>
          ) : (
            filteredRecommendations.map((rec) => (
              <Card key={rec.id} className="p-6 border-zinc-800/80 bg-[#121215] space-y-4">
                {/* Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      {getStatusBadge(rec.status)}
                      {getConfidenceBadge(rec.confidence)}
                      <span className="text-[11px] text-zinc-500 font-mono">Period: {rec.source_period}</span>
                    </div>
                    <h3 className="text-base font-bold text-white">{rec.title}</h3>
                  </div>

                  {/* Action Buttons for Admin Review */}
                  <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                    {rec.status === 'PENDING' && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleOpenReview(rec, 'approve')}
                          icon={<Check className="w-3.5 h-3.5 text-emerald-400" />}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleOpenReview(rec, 'reject')}
                          icon={<XCircle className="w-3.5 h-3.5" />}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {rec.status === 'APPROVED' && (
                      <Button
                        size="sm"
                        onClick={() => handleOpenReview(rec, 'implement')}
                        icon={<Zap className="w-3.5 h-3.5" />}
                      >
                        Mark Implemented
                      </Button>
                    )}
                  </div>
                </div>

                {/* Recommendation 4-Quadrant Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
                    <span className="font-bold text-rose-300 uppercase tracking-wider text-[10px]">Problem Observed</span>
                    <p className="text-zinc-300 leading-relaxed">{rec.problem_observed}</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
                    <span className="font-bold text-amber-300 uppercase tracking-wider text-[10px]">Quantitative Evidence</span>
                    <p className="text-zinc-300 leading-relaxed">{rec.evidence}</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
                    <span className="font-bold text-blue-300 uppercase tracking-wider text-[10px]">Suggested Improvement</span>
                    <p className="text-zinc-300 leading-relaxed">{rec.suggested_improvement}</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
                    <span className="font-bold text-emerald-300 uppercase tracking-wider text-[10px]">Expected Operational Benefit</span>
                    <p className="text-zinc-300 leading-relaxed">{rec.expected_benefit}</p>
                  </div>
                </div>

                {/* Audit Attribution */}
                {rec.reviewed_by && (
                  <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/60 text-[11px] text-zinc-400 flex items-center justify-between">
                    <span>Reviewed by: <strong className="text-zinc-200">{rec.reviewed_by}</strong> on {rec.reviewed_at ? new Date(rec.reviewed_at).toLocaleDateString() : 'N/A'}</span>
                    {rec.review_notes && <span className="italic text-zinc-500">"{rec.review_notes}"</span>}
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      </div>

      {/* SECTION 4: SUGGESTED SOP CHANGES */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-emerald-400" />
              4. Suggested SOP Document Amendments
            </h2>
            <p className="text-xs text-zinc-400">
              Draft procedural modifications for standard operating procedures.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {!analysisData?.suggested_sop_changes || analysisData.suggested_sop_changes.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500 italic border border-zinc-800 rounded-2xl bg-[#121215]">
              No SOP document amendments drafted.
            </div>
          ) : (
            analysisData.suggested_sop_changes.map((chg) => (
              <Card key={chg.id} className="p-6 border-zinc-800/80 bg-[#121215] space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div>
                    <h4 className="font-bold text-sm text-white">{chg.sop_title}</h4>
                    <span className="text-xs text-purple-400 font-mono">{chg.section}</span>
                  </div>
                  <Badge variant="blue" size="sm">Proposed Revision</Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-900/30 space-y-2">
                    <span className="font-bold text-rose-400 uppercase tracking-wider text-[10px]">Current Text</span>
                    <p className="text-zinc-300 font-mono text-[11px] leading-relaxed bg-zinc-950/60 p-2.5 rounded-lg border border-zinc-800">
                      {chg.current_text}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/30 space-y-2">
                    <span className="font-bold text-emerald-400 uppercase tracking-wider text-[10px]">Proposed Amendment</span>
                    <p className="text-emerald-200 font-mono text-[11px] leading-relaxed bg-zinc-950/60 p-2.5 rounded-lg border border-emerald-900/40">
                      {chg.proposed_text}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80 text-xs text-zinc-400">
                  <strong className="text-zinc-200">Operational Rationale:</strong> {chg.rationale}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Review Modal */}
      {reviewingRec && (
        <Modal
          isOpen={!!reviewingRec}
          onClose={() => setReviewingRec(null)}
          title={`Review Recommendation: ${reviewAction.toUpperCase()}`}
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#141418] border border-zinc-800 space-y-1 text-xs">
              <span className="font-bold text-white">{reviewingRec.title}</span>
              <p className="text-zinc-400">{reviewingRec.suggested_improvement}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Review Notes / Implementation Audit Log (Optional)
              </label>
              <textarea
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Enter review commentary or tracking reference..."
                className="w-full h-24 px-3 py-2 rounded-xl bg-[#141418] border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-purple-500 placeholder-zinc-600"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-zinc-800">
              <Button variant="ghost" onClick={() => setReviewingRec(null)}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmitReview}
                isLoading={isSubmittingReview}
                variant={reviewAction === 'reject' ? 'danger' : 'primary'}
              >
                Confirm {reviewAction.toUpperCase()}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
export default SOPOptimization;
