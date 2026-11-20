import React, { useState, useEffect, useMemo } from 'react';
import { projectApi, userApi } from '../services/authApi';
import { Project, Department, User } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/ToastContext';
import {
  Plus,
  FolderKanban,
  Search,
  Filter,
  SlidersHorizontal,
  LayoutGrid,
  ListFilter,
  Download,
  Calendar,
  Users,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const Projects: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'progress' | 'name' | 'recent'>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Form State
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [ownerId, setOwnerId] = useState<number | undefined>();
  const [isLoading, setIsLoading] = useState(false);

  const loadProjects = async () => {
    try {
      const data = await projectApi.getProjects();
      setProjects(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadProjects();
    userApi.getDepartments().then((depts) => {
      setDepartments(depts);
      if (depts.length > 0) setDepartmentId(depts[0].id);
    }).catch(console.error);
    userApi.getUsers().then(setUsers).catch(console.error);
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!departmentId) return;
    setIsLoading(true);
    try {
      await projectApi.createProject({
        name,
        key: key.toUpperCase(),
        description,
        department_id: departmentId,
        owner_id: ownerId
      });
      toast('Project Created Successfully', { type: 'success' });
      setIsModalOpen(false);
      setName('');
      setKey('');
      setDescription('');
      loadProjects();
    } catch (err: any) {
      toast('Project creation failed', {
        type: 'error',
        description: err.response?.data?.detail || 'Error creating project'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Filtered & Sorted Projects
  const filteredProjects = useMemo(() => {
    return projects
      .filter((p) => {
        const matchesSearch =
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.key.toLowerCase().includes(search.toLowerCase()) ||
          (p.description && p.description.toLowerCase().includes(search.toLowerCase()));

        const matchesDept =
          selectedDept === 'ALL' ||
          String(p.department_id) === selectedDept ||
          p.department?.name === selectedDept;

        const matchesStatus =
          selectedStatus === 'ALL' || p.status.toLowerCase() === selectedStatus.toLowerCase();

        return matchesSearch && matchesDept && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'progress') return (b.progress || 0) - (a.progress || 0);
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return (b.id || 0) - (a.id || 0);
      });
  }, [projects, search, selectedDept, selectedStatus, sortBy]);

  // Aggregate KPI metrics
  const totalProjects = projects.length;
  const avgProgress = totalProjects > 0
    ? Math.round(projects.reduce((acc, p) => acc + (p.progress || 0), 0) / totalProjects)
    : 0;
  const atRiskCount = projects.filter((p) => p.status === 'At Risk' || (p.health_score && p.health_score < 60)).length;
  const activeCount = projects.filter((p) => p.status === 'Active').length;

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['ID', 'Key', 'Name', 'Status', 'Progress (%)', 'Department', 'Owner'];
    const rows = filteredProjects.map((p) => [
      p.id,
      p.key,
      `"${p.name.replace(/"/g, '""')}"`,
      p.status,
      p.progress || 0,
      `"${p.department?.name || 'N/A'}"`,
      `"${p.owner?.full_name || 'Unassigned'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `streamage_portfolio_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast('Portfolio CSV Exported', { type: 'success' });
  };

  return (
    <div className="space-y-6 pb-12 text-left animate-fade-in">
      {/* Hero Header */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="landing-status-capsule cursor-default">
            <FolderKanban className="w-4 h-4 text-purple-400" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
              PORTFOLIO REGISTRY
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              {projects.length} Active Initiatives
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Project Portfolio</h1>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-2xl font-normal">
            Strategic portfolio initiatives, milestone tracking, and cross-departmental delivery.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleExportCSV}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Export CSV
          </Button>
          <Button
            onClick={() => setIsModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            variant="primary"
            size="sm"
          >
            New Project
          </Button>
        </div>
      </div>

      {/* PORTFOLIO KPI HUD METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Total Initiatives</span>
          <div className="text-2xl font-bold font-mono text-white">{totalProjects}</div>
          <span className="text-[11px] text-purple-300 font-mono">Portfolio Registered</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Active Execution</span>
          <div className="text-2xl font-bold font-mono text-emerald-400">{activeCount}</div>
          <span className="text-[11px] text-emerald-300 font-mono">In Sprints</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Average Delivery</span>
          <div className="text-2xl font-bold font-mono text-purple-200">{avgProgress}%</div>
          <span className="text-[11px] text-purple-400 font-mono">Milestone Rate</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">At Risk / Stalled</span>
          <div className="text-2xl font-bold font-mono text-rose-400">{atRiskCount}</div>
          <span className="text-[11px] text-rose-300 font-mono">Requires Attention</span>
        </div>
      </div>

      {/* CONTROLS & FILTER TOOLBAR */}
      <div className="p-3.5 rounded-2xl bg-[#0F0D1E]/70 border border-white/[0.1] backdrop-blur-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
        {/* Left: Search & Filter Selectors */}
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search */}
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search by key, title, description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#141224] border border-white/14 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Department Filter */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="bg-[#141224] border border-white/14 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>{d.name}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-[#141224] border border-white/14 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Planning">Planning</option>
            <option value="At Risk">At Risk</option>
            <option value="Completed">Completed</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-[#141224] border border-white/14 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
          >
            <option value="recent">Sort: Most Recent</option>
            <option value="progress">Sort: Highest Progress</option>
            <option value="name">Sort: Project Name</option>
          </select>
        </div>

        {/* Right: View Mode Toggle */}
        <div className="flex items-center gap-1 bg-[#090812] p-1 rounded-xl border border-white/10 shrink-0 self-end md:self-auto">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              viewMode === 'grid' ? 'bg-purple-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
            title="Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              viewMode === 'table' ? 'bg-purple-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
            title="Matrix Table View"
          >
            <ListFilter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* PROJECTS DISPLAY (GRID OR TABLE) */}
      {filteredProjects.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[#121020]/40 border border-white/10 text-center space-y-3">
          <FolderKanban className="w-8 h-8 text-zinc-500 mx-auto" />
          <h3 className="text-sm font-bold text-white">No Projects Match Your Filter</h3>
          <p className="text-xs text-zinc-400">Try adjusting your keyword query or resetting filters.</p>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((p) => {
            const isAtRisk = p.status === 'At Risk' || (p.health_score && p.health_score < 60);

            return (
              <Card
                key={p.id}
                onClick={() => navigate(`/app/projects/${p.id}`)}
                className="cursor-pointer flex flex-col justify-between hover:border-purple-500/40 hover:shadow-[0_0_30px_rgba(168,85,247,0.2)] transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-purple-300 bg-purple-950/60 border border-purple-800/40 px-2.5 py-0.5 rounded shadow-sm">
                      {p.key}
                    </span>
                    <Badge variant={isAtRisk ? 'rose' : p.status === 'Active' ? 'emerald' : 'zinc'} size="sm">
                      {p.status}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">
                    {p.name}
                  </h3>
                  {p.description && (
                    <p className="text-xs text-zinc-400 mt-1.5 line-clamp-2 leading-relaxed">
                      {p.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between text-xs text-zinc-300">
                    <span>Milestone Progress</span>
                    <span className="font-bold text-white font-mono">{p.progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-white/[0.08] rounded-full overflow-hidden border border-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isAtRisk
                          ? 'bg-rose-500'
                          : p.progress > 80
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          : 'bg-gradient-to-r from-purple-600 to-indigo-600'
                      }`}
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-400 pt-1 font-mono">
                    <span>Dept: {p.department?.name || 'Operations'}</span>
                    <span>Owner: {p.owner?.full_name || 'Unassigned'}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        /* TABLE / MATRIX VIEW */
        <div className="rounded-3xl bg-[#121020]/70 border border-white/10 backdrop-blur-xl overflow-hidden shadow-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A0914] border-b border-white/10 text-zinc-400 font-mono uppercase text-[11px]">
              <tr>
                <th className="p-4">Key</th>
                <th className="p-4">Project Title</th>
                <th className="p-4">Department</th>
                <th className="p-4">Status</th>
                <th className="p-4">Progress</th>
                <th className="p-4">Owner</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredProjects.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => navigate(`/app/projects/${p.id}`)}
                  className="hover:bg-white/[0.04] transition-colors cursor-pointer text-zinc-300"
                >
                  <td className="p-4 font-mono font-bold text-purple-300">{p.key}</td>
                  <td className="p-4 font-semibold text-white">{p.name}</td>
                  <td className="p-4">{p.department?.name || 'General'}</td>
                  <td className="p-4">
                    <Badge variant={p.status === 'Active' ? 'emerald' : p.status === 'At Risk' ? 'rose' : 'zinc'} size="sm">
                      {p.status}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-500 rounded-full"
                          style={{ width: `${p.progress}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] font-bold text-white">{p.progress}%</span>
                    </div>
                  </td>
                  <td className="p-4">{p.owner?.full_name || 'Unassigned'}</td>
                  <td className="p-4 text-right">
                    <span className="text-purple-400 hover:text-purple-300 font-semibold inline-flex items-center gap-1">
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE PROJECT MODAL */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Strategic Initiative" maxWidth="md">
        <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
          <Input
            label="Project Name *"
            required
            placeholder="e.g. Q3 AI Automation Rollout"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Project Keycode *"
            required
            placeholder="e.g. AI-AUTO"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Description</label>
            <textarea
              rows={3}
              placeholder="Strategic objectives & deliverables..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#121020]/60 backdrop-blur-xl border border-white/14 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-purple-500 resize-none shadow-inner"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Department *</label>
              <select
                value={departmentId || ''}
                onChange={(e) => setDepartmentId(parseInt(e.target.value))}
                className="w-full bg-[#121020]/60 backdrop-blur-xl border border-white/14 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id} className="bg-[#121020]">
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Project Lead</label>
              <select
                value={ownerId || ''}
                onChange={(e) => setOwnerId(parseInt(e.target.value))}
                className="w-full bg-[#121020]/60 backdrop-blur-xl border border-white/14 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              >
                <option value="" className="bg-[#121020]">Select Owner...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id} className="bg-[#121020]">
                    {u.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-2.5 border-t border-white/[0.08]">
            <Button type="button" variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isLoading}>
              Create Project
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Projects;
