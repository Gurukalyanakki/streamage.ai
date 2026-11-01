import React from 'react';

export interface StatusDotProps {
  status?: 'operational' | 'degraded' | 'offline' | 'pending';
  size?: 'sm' | 'md' | 'lg';
  pulse?: boolean;
  label?: string;
  className?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({
  status = 'operational',
  size = 'md',
  pulse = true,
  label,
  className = '',
}) => {
  const colorMap = {
    operational: 'bg-emerald-500',
    degraded: 'bg-amber-500',
    offline: 'bg-rose-500',
    pending: 'bg-blue-500',
  };

  const sizeMap = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2 h-2',
    lg: 'w-2.5 h-2.5',
  };

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="relative flex items-center justify-center">
        {pulse && (
          <span
            className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${colorMap[status]}`}
          />
        )}
        <span className={`relative inline-flex rounded-full ${sizeMap[size]} ${colorMap[status]}`} />
      </span>
      {label && <span className="text-xs text-zinc-300 font-medium">{label}</span>}
    </div>
  );
};
