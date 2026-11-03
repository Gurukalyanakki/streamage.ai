import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const routeNameMap: Record<string, string> = {
  tasks: 'Master Tasks',
  projects: 'Projects',
  departments: 'Departments',
  employees: 'Team Directory',
  blockers: 'Blockers & Delay Risk',
  sops: 'SOP Repository',
  analytics: 'Analytics & KPIs',
  reports: 'Executive Reports',
  settings: 'System Settings',
  notifications: 'Notification Center',
  board: 'Kanban Board',
  gantt: 'Gantt Timeline',
  'design-system': 'Design System Showcase',
};

export const Breadcrumb: React.FC = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  return (
    <nav className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium">
      <Link to="/" className="flex items-center gap-1 text-zinc-400 hover:text-white transition-colors">
        <Home className="w-3.5 h-3.5" />
        <span>Streamage</span>
      </Link>

      {pathnames.map((value, index) => {
        const to = `/${pathnames.slice(0, index + 1).join('/')}`;
        const isLast = index === pathnames.length - 1;
        const displayName = routeNameMap[value] || value.charAt(0).toUpperCase() + value.slice(1);

        return (
          <React.Fragment key={to}>
            <ChevronRight className="w-3 h-3 text-zinc-600 shrink-0" />
            {isLast ? (
              <span className="font-semibold text-white truncate max-w-[150px] md:max-w-xs">{displayName}</span>
            ) : (
              <Link to={to} className="text-zinc-400 hover:text-white transition-colors">
                {displayName}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
