import React from 'react';

export interface ProgressProps {
  value: number; // 0 to 100
  max?: number;
  variant?: 'linear' | 'radial';
  color?: 'blue' | 'emerald' | 'amber' | 'rose' | 'cyan';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  max = 100,
  variant = 'linear',
  color = 'blue',
  size = 'md',
  showLabel = false,
  className = '',
}) => {
  const percentage = Math.min(100, Math.max(0, Math.round((value / max) * 100)));

  const colorMap = {
    blue: 'bg-blue-500 shadow-blue-500/50',
    emerald: 'bg-emerald-500 shadow-emerald-500/50',
    amber: 'bg-amber-500 shadow-amber-500/50',
    rose: 'bg-rose-500 shadow-rose-500/50',
    cyan: 'bg-cyan-500 shadow-cyan-500/50',
  };

  const strokeMap = {
    blue: '#3b82f6',
    emerald: '#10b981',
    amber: '#f59e0b',
    rose: '#f43f5e',
    cyan: '#06b6d4',
  };

  const sizeHeightMap = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-4',
  };

  if (variant === 'radial') {
    const radialSize = size === 'sm' ? 36 : size === 'md' ? 52 : 72;
    const strokeWidth = size === 'sm' ? 3.5 : size === 'md' ? 4.5 : 6;
    const radius = (radialSize - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div className={`relative inline-flex items-center justify-center ${className}`}>
        <svg width={radialSize} height={radialSize} className="transform -rotate-90">
          <circle
            cx={radialSize / 2}
            cy={radialSize / 2}
            r={radius}
            stroke="#27272a"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={radialSize / 2}
            cy={radialSize / 2}
            r={radius}
            stroke={strokeMap[color]}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        {showLabel && (
          <span className="absolute font-mono font-bold text-xs text-white">
            {percentage}%
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`w-full space-y-1 ${className}`}>
      {showLabel && (
        <div className="flex items-center justify-between text-xs text-zinc-400 font-mono">
          <span>Progress</span>
          <span className="font-bold text-white">{percentage}%</span>
        </div>
      )}
      <div className={`w-full bg-zinc-900 rounded-full overflow-hidden border border-zinc-800/80 ${sizeHeightMap[size]}`}>
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${colorMap[color]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
