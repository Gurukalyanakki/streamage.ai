import React, { useState, useEffect } from 'react';
import { apiClient } from '../services/apiClient';
import { userApi, projectApi } from '../services/authApi';
import { Department, Project } from '../types';
import { Card, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Eye,
  Calendar,
  Building2,
  FolderKanban,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';

export const Reports: React.FC = () => {
  const [reportType, setReportType] = useState<string>('Daily');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedDeptId, setSelectedDeptId] = useState<number | undefined>();
  const [selectedProjId, setSelectedProjId] = useState<number | undefined>();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [previewData, setPreviewData] = useState<any | null>(null);

  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    userApi.getDepartments().then(setDepartments).catch(console.error);
    projectApi.getProjects().then(setProjects).catch(console.error);
  }, []);

  const handlePreviewReport = async () => {
    setIsPreviewLoading(true);
    setError(null);
    try {
      const res = await apiClient.post('/reports/preview', {
        report_type: reportType,
        start_date: startDate ? new Date(startDate).toISOString() : null,
        end_date: endDate ? new Date(endDate).toISOString() : null,
        department_id: selectedDeptId,
        project_id: selectedProjId,
      });
      setPreviewData(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to generate report preview');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  useEffect(() => {
    handlePreviewReport();
  }, [reportType, selectedDeptId, selectedProjId]);

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    setError(null);
    try {
      const res = await apiClient.post(
        '/reports/generate/pdf',
        {
          report_type: reportType,
          start_date: startDate ? new Date(startDate).toISOString() : null,
          end_date: endDate ? new Date(endDate).toISOString() : null,
          department_id: selectedDeptId,
          project_id: selectedProjId,
        },
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `streamage_${reportType.toLowerCase()}_report.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setSuccess('PDF Executive Report generated and downloaded successfully.');
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to download PDF report');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadExcel = async () => {
    setIsDownloadingExcel(true);
    setError(null);
    try {
      const res = await apiClient.post(
        '/reports/generate/excel',
        {
          report_type: reportType,
          start_date: startDate ? new Date(startDate).toISOString() : null,
          end_date: endDate ? new Date(endDate).toISOString() : null,
          department_id: selectedDeptId,
          project_id: selectedProjId,
        },
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(
        new Blob([res.data], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        })
      );
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `streamage_${reportType.toLowerCase()}_report.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setSuccess('Excel Spreadsheet (.xlsx) generated and downloaded successfully.');
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to export Excel report');
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 text-left animate-fade-in">
      {/* Header */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="landing-status-capsule cursor-default">
            <Download className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
              OPERATIONAL GOVERNANCE
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              PDF & Excel Generator
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Download className="w-7 h-7 text-purple-400" />
            Operational Telemetry Reports
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl font-normal leading-relaxed">
            Generate and export confidential executive summaries and granular operational spreadsheets from live PostgreSQL data.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            onClick={handleDownloadPdf}
            isLoading={isDownloadingPdf}
            icon={<FileText className="w-4 h-4" />}
            variant="primary"
            size="sm"
          >
            Download PDF
          </Button>
          <Button
            onClick={handleDownloadExcel}
            isLoading={isDownloadingExcel}
            variant="secondary"
            size="sm"
            icon={<FileSpreadsheet className="w-4 h-4 text-emerald-400" />}
          >
            Export Excel
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          {error}
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {success}
        </div>
      )}

      {/* Filter & Configuration Card */}
      <Card className="p-5 bg-[#121215] border-zinc-800/80 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <span className="font-bold text-sm text-zinc-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-purple-400" />
            Report Parameters & Filter Scope
          </span>
          <span className="text-xs text-zinc-500 font-mono">
            {previewData?.scope_label || 'Organization-Wide Telemetry'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          {/* Report Type */}
          <div>
            <label className="block text-zinc-400 font-semibold mb-1">Report Cadence</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181c] border border-zinc-800 text-zinc-200 focus:outline-none focus:border-blue-500"
            >
              <option value="Daily">Daily Operational Report</option>
              <option value="Weekly">Weekly Executive Digest</option>
              <option value="Monthly">Monthly Comprehensive Audit</option>
            </select>
          </div>

          {/* Department */}
          <div>
            <label className="block text-zinc-400 font-semibold mb-1">Department</label>
            <select
              value={selectedDeptId || ''}
              onChange={(e) => setSelectedDeptId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181c] border border-zinc-800 text-zinc-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          {/* Project */}
          <div>
            <label className="block text-zinc-400 font-semibold mb-1">Project</label>
            <select
              value={selectedProjId || ''}
              onChange={(e) => setSelectedProjId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181c] border border-zinc-800 text-zinc-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} [{p.key}]
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-zinc-400 font-semibold mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181c] border border-zinc-800 text-zinc-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-zinc-400 font-semibold mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181c] border border-zinc-800 text-zinc-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button
            size="sm"
            variant="glass"
            onClick={handlePreviewReport}
            isLoading={isPreviewLoading}
            icon={<Eye className="w-3.5 h-3.5" />}
          >
            Update Live Preview
          </Button>
        </div>
      </Card>

      {/* LIVE REPORT PREVIEW */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Eye className="w-5 h-5 text-blue-400" />
            Live Report Preview ({reportType} Cadence)
          </h2>
          <span className="text-xs text-zinc-400 font-mono">
            {previewData?.total_tasks ?? 0} Tasks Tracked in Scope
          </span>
        </div>

        {/* Metric Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="p-4 bg-[#141418] border-zinc-800/80">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase">Total Tasks</span>
            <div className="text-2xl font-bold text-white mt-1">{previewData?.total_tasks ?? 0}</div>
          </Card>
          <Card className="p-4 bg-[#141418] border-emerald-950/40">
            <span className="text-[11px] font-semibold text-emerald-400 uppercase">Completed</span>
            <div className="text-2xl font-bold text-emerald-300 mt-1">{previewData?.completed_tasks ?? 0}</div>
          </Card>
          <Card className="p-4 bg-[#141418] border-amber-950/40">
            <span className="text-[11px] font-semibold text-amber-400 uppercase">Overdue Tasks</span>
            <div className="text-2xl font-bold text-amber-300 mt-1">{previewData?.overdue_tasks_count ?? 0}</div>
          </Card>
          <Card className="p-4 bg-[#141418] border-rose-950/40">
            <span className="text-[11px] font-semibold text-rose-400 uppercase">Blocked Tasks</span>
            <div className="text-2xl font-bold text-rose-300 mt-1">{previewData?.blocked_tasks_count ?? 0}</div>
          </Card>
          <Card className="p-4 bg-[#141418] border-purple-950/40">
            <span className="text-[11px] font-semibold text-purple-400 uppercase">Completion Rate</span>
            <div className="text-2xl font-bold text-purple-300 mt-1">{previewData?.completion_percentage ?? 0}%</div>
          </Card>
        </div>

        {/* Tasks Table Preview */}
        <Card className="overflow-hidden border-zinc-800/80">
          <CardHeader>
            <CardTitle className="text-sm">Task Inventory Snapshot (Top 10)</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-zinc-900/60 border-b border-zinc-800 text-zinc-400 uppercase font-semibold text-[10px]">
                  <th className="p-3">Task Code</th>
                  <th className="p-3">Title</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Assignee</th>
                  <th className="p-3">Priority</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">SLA Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 font-medium">
                {!previewData?.tasks || previewData.tasks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-zinc-500 italic">
                      No tasks found in selected report scope.
                    </td>
                  </tr>
                ) : (
                  previewData.tasks.slice(0, 10).map((t: any) => (
                    <tr key={t.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="p-3 font-mono font-bold text-blue-400">{t.task_code}</td>
                      <td className="p-3 font-semibold text-zinc-200 max-w-xs truncate">{t.title}</td>
                      <td className="p-3 text-zinc-400">{t.department_name}</td>
                      <td className="p-3 text-zinc-300">{t.assignee_name}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-800 text-zinc-300">
                          {t.priority}
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            t.status === 'Completed'
                              ? 'bg-emerald-950 text-emerald-300'
                              : t.status === 'Blocked'
                              ? 'bg-rose-950 text-rose-300'
                              : 'bg-blue-950 text-blue-300'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-zinc-400">{t.sla_due_date}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
export default Reports;
