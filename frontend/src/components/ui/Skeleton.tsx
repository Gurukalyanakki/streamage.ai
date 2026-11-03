import React from 'react';

export interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'avatar' | 'card' | 'statCard' | 'tableRow';
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', variant = 'text' }) => {
  if (variant === 'avatar') {
    return <div className={`w-9 h-9 rounded-full bg-zinc-800 animate-pulse shrink-0 ${className}`} />;
  }

  if (variant === 'statCard') {
    return (
      <div className={`p-4 rounded-xl border border-zinc-800 bg-[#121215] space-y-3 ${className}`}>
        <div className="flex items-center justify-between">
          <div className="h-3 bg-zinc-800 rounded w-24 animate-pulse" />
          <div className="w-6 h-6 rounded-lg bg-zinc-800 animate-pulse" />
        </div>
        <div className="h-8 bg-zinc-800 rounded w-16 animate-pulse" />
        <div className="h-2.5 bg-zinc-800/60 rounded w-32 animate-pulse" />
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className={`p-4 rounded-xl border border-zinc-800 bg-[#121215] space-y-3 ${className}`}>
        <div className="flex items-center justify-between">
          <div className="h-4 bg-zinc-800 rounded w-28 animate-pulse" />
          <div className="h-4 bg-zinc-800 rounded w-12 animate-pulse" />
        </div>
        <div className="h-3 bg-zinc-800 rounded w-3/4 animate-pulse" />
        <div className="h-3 bg-zinc-800 rounded w-1/2 animate-pulse" />
        <div className="pt-3 border-t border-zinc-800/80 flex justify-between">
          <div className="h-4 bg-zinc-800 rounded w-16 animate-pulse" />
          <div className="h-4 bg-zinc-800 rounded w-20 animate-pulse" />
        </div>
      </div>
    );
  }

  if (variant === 'tableRow') {
    return (
      <div className={`p-3.5 flex items-center justify-between border-b border-zinc-800/60 ${className}`}>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-zinc-800 animate-pulse" />
          <div className="space-y-1">
            <div className="h-3.5 bg-zinc-800 rounded w-32 animate-pulse" />
            <div className="h-2.5 bg-zinc-800/60 rounded w-20 animate-pulse" />
          </div>
        </div>
        <div className="h-5 bg-zinc-800 rounded w-16 animate-pulse" />
        <div className="h-3.5 bg-zinc-800 rounded w-24 animate-pulse" />
      </div>
    );
  }

  return <div className={`h-4 bg-zinc-800 rounded animate-pulse ${className}`} />;
};
