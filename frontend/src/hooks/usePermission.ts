import { useAuth } from '../features/auth/AuthContext';
import { Permission, hasRolePermission, ROLE_PERMISSIONS } from '../features/auth/permissions';
import { UserRole } from '../types';

export const usePermission = () => {
  const { user } = useAuth();
  const role = user?.role;

  const hasPermission = (permission: Permission): boolean => {
    return hasRolePermission(role, permission);
  };

  const hasAnyPermission = (permissions: Permission[]): boolean => {
    return permissions.some((p) => hasRolePermission(role, p));
  };

  const hasAllPermissions = (permissions: Permission[]): boolean => {
    return permissions.every((p) => hasRolePermission(role, p));
  };

  const permissions = role ? Array.from(ROLE_PERMISSIONS[role] || []) : [];

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    permissions,
  };
};

export const useRole = () => {
  const { user } = useAuth();
  const role: UserRole | undefined = user?.role;

  return {
    role,
    isAdmin: role === 'Admin / COE',
    isDeptHead: role === 'Department Head',
    isTeamMember: role === 'Team Member',
    isViewer: role === 'Viewer / Leadership',
    isReadOnly: role === 'Viewer / Leadership',
  };
};

export const useCurrentEmployee = () => {
  const { user } = useAuth();

  return {
    employee: user,
    employeeId: user?.id,
    employeeCode: user?.employee_code,
    fullName: user?.full_name,
    email: user?.email,
    departmentId: user?.department_id,
    departmentName: user?.department?.name,
    role: user?.role,
    title: user?.title,
  };
};
