import React from 'react';
import { AlertOctagon, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'System Alert',
  message,
  onRetry,
  className = '',
}) => {
  return (
    <div
      className={`p-4 md:p-5 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-200 flex items-start gap-3.5 ${className}`}
    >
      <div className="p-2 rounded-lg bg-rose-900/60 text-rose-300 shrink-0 mt-0.5">
        <AlertOctagon className="w-5 h-5" />
      </div>
      <div className="flex-1">
        <h4 className="text-sm font-bold text-white tracking-tight">{title}</h4>
        <p className="text-xs text-rose-300 mt-1 leading-relaxed">{message}</p>
        {onRetry && (
          <div className="mt-3">
            <Button
              size="sm"
              variant="danger"
              onClick={onRetry}
              icon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Retry Connection
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
