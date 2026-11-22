import React, { useState, useEffect } from 'react';
import { analyticsApi } from '../services/authApi';
import { KPIMetrics } from '../types';
import { Card, CardHeader, CardTitle } from '../components/ui/Card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart3, Activity } from 'lucide-react';

export const Analytics: React.FC = () => {
  const [kpis, setKpis] = useState<KPIMetrics | null>(null);

  useEffect(() => {
    analyticsApi.getKPIs().then(setKpis).catch(console.error);
  }, []);

  return (
    <div className="space-y-6 pb-16 text-left animate-fade-in">
      {/* Hero Header */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow">
        <div className="landing-status-capsule cursor-default mb-3">
          <Activity className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
            TELEMETRY INTELLIGENCE
          </span>
          <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
          <span className="text-xs font-mono font-semibold text-purple-200">
            Real-Time KPI Benchmarking
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-purple-400" /> Operational KPI Analytics
        </h1>
        <p className="text-xs sm:text-sm text-zinc-300 mt-1 max-w-2xl font-normal leading-relaxed">
          Deep operational metrics, workload capacity indicators, and SLA turnaround benchmarks across all teams.
        </p>
      </div>

      {kpis && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-emerald-500/30">
              <span className="text-xs font-mono font-semibold text-zinc-300 uppercase">SLA Compliance Rate</span>
              <div className="text-3xl sm:text-4xl font-bold font-mono text-emerald-300 mt-2">{kpis.sla_compliance_rate}%</div>
            </Card>
            <Card className="border-purple-500/30">
              <span className="text-xs font-mono font-semibold text-zinc-300 uppercase">Avg Resolution Velocity</span>
              <div className="text-3xl sm:text-4xl font-bold font-mono text-purple-200 mt-2">{kpis.avg_resolution_hours} hrs</div>
            </Card>
            <Card className="border-rose-500/35">
              <span className="text-xs font-mono font-semibold text-zinc-300 uppercase">Blocker Turnaround</span>
              <div className="text-3xl sm:text-4xl font-bold font-mono text-rose-300 mt-2">{kpis.blocker_turnaround_days} days</div>
            </Card>
            <Card className="border-amber-500/30">
              <span className="text-xs font-mono font-semibold text-zinc-300 uppercase">High Risk AI Tasks</span>
              <div className="text-3xl sm:text-4xl font-bold font-mono text-amber-300 mt-2">{kpis.high_risk_tasks_count}</div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Departmental Task Throughput</CardTitle>
              </CardHeader>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={kpis.departmental_throughput}>
                    <XAxis dataKey="code" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#121020', borderColor: 'rgba(168,85,247,0.3)', borderRadius: '16px' }} />
                    <Bar dataKey="completed" fill="#a855f7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Workforce Capacity Utilization</CardTitle>
              </CardHeader>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={kpis.workload_distribution}>
                    <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#121020', borderColor: 'rgba(168,85,247,0.3)', borderRadius: '16px' }} />
                    <Bar dataKey="task_count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default Analytics;
