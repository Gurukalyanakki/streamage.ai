import React, { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle } from '../../components/ui/Card';
import { usePredictBlockers } from '../../hooks/useBlockers';
import { useTasks } from '../../hooks/useTasks';
import { AIBlockerPredictionResult, Task } from '../../types';
import {
  Sparkles, AlertTriangle, ShieldCheck, RefreshCw, CheckCircle2,
  Info, ArrowRight, HelpCircle, Flame, Layers
} from 'lucide-react';

interface AIBlockerPredictionWidgetProps {
  initialTaskId?: number;
  onPredictionLoaded?: (result: AIBlockerPredictionResult) => void;
}

export const AIBlockerPredictionWidget: React.FC<AIBlockerPredictionWidgetProps> = ({
  initialTaskId,
  onPredictionLoaded,
}) => {
  const { data: tasks = [] } = useTasks();
  const predictMutation = usePredictBlockers();

  const [selectedTaskId, setSelectedTaskId] = useState<number | undefined>(initialTaskId || (tasks.length > 0 ? tasks[0].id : undefined));
  const [prediction, setPrediction] = useState<AIBlockerPredictionResult | null>(null);

  // Sync if initialTaskId changes or tasks load
  React.useEffect(() => {
    if (initialTaskId) {
      setSelectedTaskId(initialTaskId);
    } else if (tasks.length > 0 && !selectedTaskId) {
      setSelectedTaskId(tasks[0].id);
    }
  }, [initialTaskId, tasks]);

  const handleRunPredict = async () => {
    if (!selectedTaskId) return;
    try {
      const result = await predictMutation.mutateAsync(selectedTaskId);
      setPrediction(result);
      if (onPredictionLoaded) {
        onPredictionLoaded(result);
      }
    } catch (err) {
      console.error('AI Blocker Prediction failed:', err);
    }
  };

  const getRiskLevelBadge = (level: string) => {
    const l = level.toUpperCase();
    if (l === 'CRITICAL' || l === 'HIGH') {
      return <Badge variant="rose" size="md">{l} RISK</Badge>;
    }
    if (l === 'MEDIUM') {
      return <Badge variant="amber" size="md">MEDIUM RISK</Badge>;
    }
    return <Badge variant="cyan" size="md">LOW RISK</Badge>;
  };

  const getRiskScoreColor = (score: number) => {
    const percent = Math.round(score <= 1 ? score * 100 : score);
    if (percent >= 75) return 'text-rose-400';
    if (percent >= 50) return 'text-amber-400';
    if (percent >= 25) return 'text-[#00AEEF]';
    return 'text-emerald-400';
  };

  const getProgressBarColor = (score: number) => {
    const percent = Math.round(score <= 1 ? score * 100 : score);
    if (percent >= 75) return 'bg-gradient-to-r from-amber-500 to-rose-500';
    if (percent >= 50) return 'bg-gradient-to-r from-[#00AEEF] to-amber-500';
    return 'bg-gradient-to-r from-emerald-500 to-[#00AEEF]';
  };

  const isInsufficientData =
    prediction?.data_status === 'INSUFFICIENT_DATA' ||
    prediction?.recommendation === 'Insufficient data for reliable prediction.';

  const displayScore = prediction
    ? Math.round(prediction.risk_score <= 1 ? prediction.risk_score * 100 : prediction.risk_score)
    : 0;

  return (
    <Card className="border-[#00AEEF]/30 bg-gradient-to-br from-[#00AEEF]/[0.08] via-white/[0.03] to-[#8B5CF6]/[0.08] shadow-[0_0_30px_rgba(0,174,239,0.12)] overflow-hidden relative">
      <div className="absolute top-0 right-0 w-64 h-64 bg-[#00AEEF]/10 rounded-full blur-3xl pointer-events-none" />

      <CardHeader>
        <CardTitle className="flex items-center justify-between flex-wrap gap-2">
          <span className="flex items-center gap-2 text-white font-bold">
            <Sparkles className="w-4 h-4 text-[#00AEEF] animate-pulse" />
            AI Blocker Risk & Bottleneck Prediction Engine
          </span>
          <span className="text-[10px] text-[#38BDF8] font-mono bg-[#00AEEF]/15 border border-[#00AEEF]/30 px-2.5 py-0.5 rounded-full">
            Model: streamage-predictive-v1
          </span>
        </CardTitle>
      </CardHeader>

      <div className="space-y-4">
        {/* Task Selection Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <select
            value={selectedTaskId || ''}
            onChange={(e) => setSelectedTaskId(parseInt(e.target.value))}
            className="flex-1 w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#00AEEF] focus:ring-2 focus:ring-[#00AEEF]/20"
          >
            <option value="" disabled className="bg-[#0B0B0D] text-zinc-400">Select task to analyze risk...</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#0B0B0D] text-white">
                [{t.task_code}] {t.title} ({t.status}) - {t.department?.name || 'COE'}
              </option>
            ))}
          </select>

          <Button
            onClick={handleRunPredict}
            isLoading={predictMutation.isPending}
            variant="ai"
            icon={<Sparkles className="w-3.5 h-3.5" />}
            className="w-full sm:w-auto"
          >
            Request AI Prediction
          </Button>
        </div>

        {/* Prediction Results Display */}
        {prediction && (
          <div className="space-y-4 pt-2 border-t border-white/[0.08]">
            {isInsufficientData ? (
              /* Insufficient Data Banner */
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-amber-500/30 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                  <Info className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Insufficient data for reliable prediction.</span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Streamage COE AI strictly requires historical execution data to compute statistical probability. Predictions are never invented or falsified.
                </p>
                <div className="text-[11px] text-zinc-400 pt-1">
                  <strong>Status:</strong> Dataset volume below training threshold. Continue logging task execution to activate predictive intelligence.
                </div>
              </div>
            ) : (
              /* Reliable AI Prediction Card */
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.12] space-y-4 shadow-xl">
                {/* Score & Risk Level Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                  <div>
                    <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                      Blocker Delay Probability
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className={`text-2xl font-extrabold font-mono ${getRiskScoreColor(prediction.risk_score)}`}>
                        Blocker Risk: {displayScore}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-400">Risk Level:</span>
                    {getRiskLevelBadge(prediction.risk_level)}
                  </div>
                </div>

                {/* Risk Gauge Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono text-zinc-400">
                    <span>Probability Gauge</span>
                    <span className="font-bold text-[#38BDF8]">{displayScore}% Risk</span>
                  </div>
                  <div className="w-full bg-white/[0.06] h-2.5 rounded-full overflow-hidden border border-white/10">
                    <div
                      className={`h-full transition-all duration-500 ${getProgressBarColor(prediction.risk_score)}`}
                      style={{ width: `${Math.min(100, Math.max(5, displayScore))}%` }}
                    />
                  </div>
                </div>

                {/* Contributing Factors */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#00AEEF]" /> Contributing Factors:
                  </div>
                  <ul className="space-y-1.5 pl-2">
                    {prediction.contributing_factors && prediction.contributing_factors.length > 0 ? (
                      prediction.contributing_factors.map((factor, idx) => (
                        <li key={idx} className="text-xs text-zinc-200 flex items-start gap-2">
                          <span className="text-[#00AEEF] font-bold text-sm leading-none">•</span>
                          <span>{factor}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-xs text-zinc-400">Baseline operational parameters evaluated.</li>
                    )}
                  </ul>
                </div>

                {/* Recommended Action Callout */}
                <div className="p-4 rounded-2xl bg-[#00AEEF]/10 border border-[#00AEEF]/30 space-y-1 shadow-md">
                  <div className="text-[11px] font-bold text-[#38BDF8] uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00AEEF]" /> Recommended Action:
                  </div>
                  <p className="text-xs text-white font-medium leading-relaxed">
                    {prediction.recommendation}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};
export default AIBlockerPredictionWidget;
