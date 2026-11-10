import React from 'react';
import { useAuth } from '../features/auth/AuthContext';
import { usePermission } from '../hooks/usePermission';
import { Permission } from '../features/auth/permissions';
import { UserRole } from '../types';

export interface ActionGuardProps {
  permission?: Permission;
  allowedRoles?: UserRole[];
  fallback?: React.ReactNode;
  disableOnly?: boolean;
  children: React.ReactNode;
}

export const ActionGuard: React.FC<ActionGuardProps> = ({
  permission,
  allowedRoles,
  fallback = null,
  disableOnly = false,
  children,
}) => {
  const { user } = useAuth();
  const { hasPermission } = usePermission();

  let isAuthorized = true;

  if (permission && !hasPermission(permission)) {
    isAuthorized = false;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    isAuthorized = false;
  }

  if (!isAuthorized) {
    if (disableOnly && React.isValidElement(children)) {
      return React.cloneElement(children as React.ReactElement<any>, {
        disabled: true,
        title: 'Action restricted by security policy',
        style: { opacity: 0.5, cursor: 'not-allowed', pointerEvents: 'none', ...((children.props as any).style || {}) },
      });
    }
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
