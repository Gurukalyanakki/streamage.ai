import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthContext';
import { ToastProvider } from './components/ui/ToastContext';
import { AppLayout } from './layouts/AppLayout';
import { AuthLayout } from './layouts/AuthLayout';

import { Landing } from './pages/Landing';
import { Product } from './pages/Product';
import { CaseStudies } from './pages/CaseStudies';
import { Contact } from './pages/Contact';

import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { MyWork } from './pages/MyWork';
import { MasterTasks } from './pages/MasterTasks';
import { Projects } from './pages/Projects';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { BoardView } from './pages/BoardView';
import { GanttView } from './pages/GanttView';
import { Blockers } from './pages/Blockers';
import { SOPs } from './pages/SOPs';
import { SOPOptimization } from './pages/SOPOptimization';
import { Analytics } from './pages/Analytics';
import { Reports } from './pages/Reports';
import { NotificationsPage } from './pages/NotificationsPage';
import { AIIntelligenceCenter } from './pages/AIIntelligenceCenter';
import { DepartmentManagement } from './pages/DepartmentManagement';
import { EmployeeDirectory } from './pages/EmployeeDirectory';
import { SettingsPage } from './pages/SettingsPage';
import { DesignSystemShowcase } from './pages/DesignSystemShowcase';

// Role-Specific Pages
import { AdminDashboard } from './pages/coe/AdminDashboard';
import { WorkloadManagement } from './pages/coe/WorkloadManagement';
import { SLACenter } from './pages/coe/SLACenter';
import { DependenciesPage } from './pages/coe/DependenciesPage';
import { AIControlCenter } from './pages/coe/AIControlCenter';
import { OrganizationSettings } from './pages/coe/OrganizationSettings';
import { AuditCenter } from './pages/coe/AuditCenter';
import { DepartmentHeadDashboard } from './pages/dept/DepartmentHeadDashboard';
import { TeamMemberDashboard } from './pages/member/TeamMemberDashboard';
import { LeadershipDashboard } from './pages/leadership/LeadershipDashboard';

import { RoleGuard } from './components/RoleGuard';
import { GlobalBackgroundVideo } from './components/GlobalBackgroundVideo';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          {/* Global Background Video Across All Routes */}
          <GlobalBackgroundVideo />

          <Routes>
            {/* 1. Public Entry & Marketing Pages */}
            <Route path="/" element={<Landing />} />
            <Route path="/landing" element={<Landing />} />
            <Route path="/product" element={<Product />} />
            <Route path="/case-studies" element={<CaseStudies />} />
            <Route path="/contact" element={<Contact />} />

            {/* 2. Authentication Pages */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            {/* 3. Authenticated Enterprise Workspaces */}
            <Route element={<AppLayout />}>
              {/* Primary Workspace Navigation */}
              <Route path="/app" element={<Dashboard />} />
              <Route path="/app/dashboard" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />

              <Route path="/app/my-work" element={<MyWork />} />
              <Route path="/app/my-workspace" element={<MyWork />} />
              <Route path="/my-work" element={<MyWork />} />
              <Route path="/app/checklist" element={<Navigate to="/app/my-work?view=checklist" replace />} />
              <Route path="/checklist" element={<Navigate to="/app/my-work?view=checklist" replace />} />

              <Route path="/app/tasks" element={<MasterTasks />} />
              <Route path="/tasks" element={<MasterTasks />} />
              <Route path="/app/board" element={<BoardView />} />
              <Route path="/board" element={<BoardView />} />
              <Route path="/app/gantt" element={<GanttView />} />
              <Route path="/gantt" element={<GanttView />} />

              <Route path="/app/projects" element={<Projects />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/app/projects/:id" element={<ProjectDetailPage />} />

              <Route path="/app/blockers" element={<Blockers />} />
              <Route path="/blockers" element={<Blockers />} />

              <Route path="/app/ai" element={<AIIntelligenceCenter />} />
              <Route path="/app/analytics" element={<Analytics />} />
              <Route path="/analytics" element={<Analytics />} />

              <Route path="/app/reports" element={<Reports />} />
              <Route path="/reports" element={<Reports />} />

              <Route path="/app/notifications" element={<NotificationsPage />} />

              <Route path="/app/sops" element={<SOPs />} />
              <Route path="/sops" element={<SOPs />} />
              <Route path="/app/sop-optimization" element={<SOPOptimization />} />

              <Route
                path="/app/departments"
                element={
                  <RoleGuard allowedRoles={['Admin / COE', 'Department Head']}>
                    <DepartmentManagement />
                  </RoleGuard>
                }
              />
              <Route
                path="/departments"
                element={
                  <RoleGuard allowedRoles={['Admin / COE', 'Department Head']}>
                    <DepartmentManagement />
                  </RoleGuard>
                }
              />

              <Route
                path="/app/team"
                element={
                  <RoleGuard allowedRoles={['Admin / COE', 'Department Head', 'Viewer / Leadership']}>
                    <EmployeeDirectory />
                  </RoleGuard>
                }
              />
              <Route
                path="/employees"
                element={
                  <RoleGuard allowedRoles={['Admin / COE', 'Department Head', 'Viewer / Leadership']}>
                    <EmployeeDirectory />
                  </RoleGuard>
                }
              />

              <Route path="/app/settings" element={<SettingsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/app/design-system" element={<DesignSystemShowcase />} />

              {/* Dedicated COE & Role Command Routes */}
              <Route
                path="/app/coe"
                element={
                  <RoleGuard allowedRoles={['Admin / COE']}>
                    <AdminDashboard />
                  </RoleGuard>
                }
              />
              <Route
                path="/app/workload"
                element={
                  <RoleGuard allowedRoles={['Admin / COE', 'Department Head']}>
                    <WorkloadManagement />
                  </RoleGuard>
                }
              />
              <Route
                path="/app/sla"
                element={
                  <RoleGuard allowedRoles={['Admin / COE']}>
                    <SLACenter />
                  </RoleGuard>
                }
              />
              <Route
                path="/app/dependencies"
                element={
                  <RoleGuard allowedRoles={['Admin / COE', 'Department Head']}>
                    <DependenciesPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/app/ai-control"
                element={
                  <RoleGuard allowedRoles={['Admin / COE']}>
                    <AIControlCenter />
                  </RoleGuard>
                }
              />
              <Route
                path="/app/organization"
                element={
                  <RoleGuard allowedRoles={['Admin / COE']}>
                    <OrganizationSettings />
                  </RoleGuard>
                }
              />
              <Route
                path="/app/audit"
                element={
                  <RoleGuard allowedRoles={['Admin / COE']}>
                    <AuditCenter />
                  </RoleGuard>
                }
              />
              <Route
                path="/app/dept-dashboard"
                element={
                  <RoleGuard allowedRoles={['Department Head', 'Admin / COE']}>
                    <DepartmentHeadDashboard />
                  </RoleGuard>
                }
              />
              <Route
                path="/app/executive"
                element={
                  <RoleGuard allowedRoles={['Viewer / Leadership', 'Admin / COE']}>
                    <LeadershipDashboard />
                  </RoleGuard>
                }
              />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
};

export default App;
