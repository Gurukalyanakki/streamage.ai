import React, { useState, useEffect, useMemo } from 'react';
import { userApi, authApi } from '../services/authApi';
import { User, Department } from '../types';
import { useAuth } from '../features/auth/AuthContext';
import { Drawer } from '../components/ui/Drawer';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/ToastContext';
import {
  Users,
  Search,
  Filter,
  Download,
  LayoutGrid,
  ListFilter,
  Mail,
  Shield,
  Building2,
  Clock,
  Briefcase,
  ChevronRight,
  ArrowRight,
  UserCheck,
  CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const EmployeeDirectory: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');

  // Selected Employee Profile Drawer
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [userData, deptData] = await Promise.all([
        userApi.getUsers(),
        authApi.getPublicDepartments()
      ]);
      setUsers(userData || []);
      setDepartments(deptData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRoleChange = async (targetUserId: number, newRole: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentUser?.role !== 'Admin / COE') {
      toast('Only Admin / COE can update authorization roles.', { type: 'error' });
      return;
    }
    try {
      await userApi.updateUserRole(targetUserId, newRole);
      toast(`Role elevated to ${newRole}`, { type: 'success' });
      loadData();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Failed to update role', { type: 'error' });
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (
        search &&
        !u.full_name.toLowerCase().includes(search.toLowerCase()) &&
        !u.email.toLowerCase().includes(search.toLowerCase()) &&
        !u.employee_code.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      if (deptFilter && u.department_id !== parseInt(deptFilter)) return false;
      if (roleFilter && u.role !== roleFilter) return false;
      return true;
    });
  }, [users, search, deptFilter, roleFilter]);

  const getRoleVariant = (role: string) => {
    switch (role) {
      case 'Admin / COE':
        return 'purple' as const;
      case 'Department Head':
        return 'cyan' as const;
      case 'Viewer / Leadership':
        return 'amber' as const;
      default:
        return 'blue' as const;
    }
  };

  // KPI Metrics
  const totalEmployees = users.length;
  const adminCount = users.filter((u) => u.role === 'Admin / COE' || u.role === 'Department Head').length;
  const activeCount = users.filter((u) => u.is_active).length;
  const totalDepartments = departments.length;

  const handleExportCSV = () => {
    const headers = ['Employee Code', 'Full Name', 'Email', 'Role', 'Department', 'Active'];
    const rows = filteredUsers.map((u) => [
      u.employee_code,
      `"${u.full_name.replace(/"/g, '""')}"`,
      u.email,
      u.role,
      `"${u.department?.name || 'Operations'}"`,
      u.is_active ? 'Yes' : 'No'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `streamage_team_roster_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast('Team Roster CSV Exported', { type: 'success' });
  };

  return (
    <div className="space-y-6 animate-fade-in text-left pb-16">
      {/* Header Glassmorphic Panel */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="space-y-2.5">
          <div className="landing-status-capsule cursor-default">
            <Users className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
              WORKFORCE ROSTER
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              {filteredUsers.length} Team Members
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Organization Team Directory
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl leading-relaxed font-normal">
            Workforce roster, cross-departmental capacity, and role-based access governance.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleExportCSV}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Export Roster
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => navigate('/app/workload')}
            icon={<Briefcase className="w-3.5 h-3.5" />}
          >
            Workload Balance
          </Button>
        </div>
      </div>

      {/* TEAM CAPACITY & ROLE KPI HUD */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Total Headcount</span>
          <div className="text-2xl font-bold font-mono text-white">{totalEmployees}</div>
          <span className="text-[11px] text-purple-300 font-mono">Registered Employees</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Active Status</span>
          <div className="text-2xl font-bold font-mono text-emerald-400">{activeCount}</div>
          <span className="text-[11px] text-emerald-300 font-mono">Available for Sprints</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Governance Leadership</span>
          <div className="text-2xl font-bold font-mono text-purple-200">{adminCount}</div>
          <span className="text-[11px] text-purple-400 font-mono">COE Admins & Dept Heads</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Operating Divisions</span>
          <div className="text-2xl font-bold font-mono text-cyan-300">{totalDepartments}</div>
          <span className="text-[11px] text-cyan-400 font-mono">Active Departments</span>
        </div>
      </div>

      {/* FILTERS & VIEW CONTROLS TOOLBAR */}
      <div className="p-3.5 rounded-2xl bg-[#0F0D1E]/70 border border-white/[0.1] backdrop-blur-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search */}
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, code..."
              className="w-full bg-[#141224] border border-white/14 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Department Filter */}
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="bg-[#141224] border border-white/14 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-[#141224] border border-white/14 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
          >
            <option value="">All Roles</option>
            <option value="Admin / COE">Admin / COE</option>
            <option value="Department Head">Department Head</option>
            <option value="Team Member">Team Member</option>
            <option value="Viewer / Leadership">Viewer / Leadership</option>
          </select>

          {(search || deptFilter || roleFilter) && (
            <button
              onClick={() => {
                setSearch('');
                setDeptFilter('');
                setRoleFilter('');
              }}
              className="text-[11px] font-mono text-purple-300 hover:text-white px-2 py-1 rounded bg-white/[0.05] cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* View Toggle */}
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
            title="Table View"
          >
            <ListFilter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* MAIN VIEW: TABLE OR GRID */}
      {filteredUsers.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[#121020]/40 border border-white/10 text-center space-y-3">
          <Users className="w-8 h-8 text-zinc-500 mx-auto" />
          <h3 className="text-sm font-bold text-white">No Team Members Found</h3>
          <p className="text-xs text-zinc-400">Try adjusting your search criteria or resetting filters.</p>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredUsers.map((u) => (
            <div
              key={u.id}
              onClick={() => setSelectedUser(u)}
              className="p-5 rounded-3xl saas-card border border-white/10 hover:border-purple-500/40 hover:shadow-[0_0_25px_rgba(168,85,247,0.2)] transition-all cursor-pointer space-y-4 group"
            >
              <div className="flex items-center justify-between">
                <Avatar name={u.full_name} size="md" status={u.is_active ? 'online' : 'offline'} />
                <Badge variant={getRoleVariant(u.role)} size="sm">
                  {u.role}
                </Badge>
              </div>

              <div>
                <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">
                  {u.full_name}
                </h3>
                <div className="text-xs text-zinc-400 font-mono mt-0.5">{u.email}</div>
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-zinc-400 font-mono">
                <span>{u.employee_code}</span>
                <span className="text-purple-300">{u.department?.name || 'Operations'}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="rounded-3xl saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0A0914] text-zinc-400 uppercase font-mono text-[10px] tracking-wider border-b border-white/[0.08]">
                <tr>
                  <th className="p-4">Employee</th>
                  <th className="p-4">ID</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Role</th>
                  <th className="p-4 text-right">Access Management</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-zinc-300">
                {filteredUsers.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => setSelectedUser(u)}
                    className="hover:bg-purple-950/20 transition-colors cursor-pointer group"
                  >
                    <td className="p-4 flex items-center gap-3">
                      <Avatar name={u.full_name} size="sm" status={u.is_active ? 'online' : 'offline'} />
                      <div>
                        <div className="font-semibold text-white group-hover:text-purple-300 transition-colors">
                          {u.full_name}
                        </div>
                        <div className="text-[11px] text-zinc-400 font-mono">{u.email}</div>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-zinc-400">{u.employee_code}</td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full bg-white/[0.04] text-zinc-300 font-mono text-[11px] border border-white/10 backdrop-blur-md">
                        {u.department?.name || 'Operations'}
                      </span>
                    </td>
                    <td className="p-4">
                      <Badge variant={getRoleVariant(u.role)} size="sm">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                      {currentUser?.role === 'Admin / COE' ? (
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value, e as any)}
                          className="bg-[#181828]/80 backdrop-blur-xl border border-white/10 hover:border-purple-500/40 rounded-xl px-2.5 py-1 text-xs text-white focus:outline-none focus:border-purple-500 transition-all shadow-sm cursor-pointer"
                        >
                          <option value="Team Member" className="bg-[#12121e]">Team Member</option>
                          <option value="Department Head" className="bg-[#12121e]">Department Head</option>
                          <option value="Admin / COE" className="bg-[#12121e]">Admin / COE</option>
                          <option value="Viewer / Leadership" className="bg-[#12121e]">Viewer / Leadership</option>
                        </select>
                      ) : (
                        <span className="text-zinc-500 text-[11px] font-mono">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EMPLOYEE DETAIL DRAWER */}
      <Drawer
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.full_name || 'Member Profile'}
        size="md"
      >
        {selectedUser && (
          <div className="space-y-6 text-left">
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.04] border border-white/10">
              <Avatar name={selectedUser.full_name} size="lg" status={selectedUser.is_active ? 'online' : 'offline'} />
              <div>
                <h3 className="text-base font-bold text-white">{selectedUser.full_name}</h3>
                <div className="text-xs text-zinc-400 font-mono">{selectedUser.email}</div>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant={getRoleVariant(selectedUser.role)} size="sm">
                    {selectedUser.role}
                  </Badge>
                  <span className="font-mono text-[11px] text-purple-300">
                    {selectedUser.employee_code}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#090812] border border-white/10 flex items-center justify-between">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-purple-400" /> Department
                </span>
                <span className="font-semibold text-white">
                  {selectedUser.department?.name || 'Operations'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#090812] border border-white/10 flex items-center justify-between">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-cyan-400" /> System Role
                </span>
                <span className="font-semibold text-white">{selectedUser.role}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#090812] border border-white/10 flex items-center justify-between">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-400" /> Weekly Capacity
                </span>
                <span className="font-semibold font-mono text-white">
                  {selectedUser.capacity_hours || 40} Hours / Week
                </span>
              </div>
            </div>

            <div className="pt-2">
              <Button
                variant="primary"
                className="w-full"
                onClick={() => {
                  navigate(`/app/tasks?assigneeId=${selectedUser.id}`);
                  setSelectedUser(null);
                }}
                icon={<ArrowRight className="w-4 h-4" />}
                iconPosition="right"
              >
                View Assigned Tasks
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default EmployeeDirectory;
