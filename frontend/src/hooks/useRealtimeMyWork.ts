import { useState, useEffect, useRef } from 'react';
import { realtimeClient, RealtimeEvent, RealtimeStatus } from '../services/realtimeClient';

export interface UseRealtimeMyWorkOptions {
  onTaskChange?: (event: RealtimeEvent) => void;
  onBlockerChange?: (event: RealtimeEvent) => void;
}

export function useRealtimeMyWork(options?: UseRealtimeMyWorkOptions) {
  const [status, setStatus] = useState<RealtimeStatus>('disconnected');
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    const channel = realtimeClient.getMyWorkChannel();
    channel.connect();

    const unsubStatus = channel.onStatusChange((s) => {
      setStatus(s);
    });

    const unsubWildcard = channel.subscribe('*', (event) => {
      if (event.type.startsWith('TASK_')) {
        optionsRef.current?.onTaskChange?.(event);
      } else if (event.type.startsWith('BLOCKER_')) {
        optionsRef.current?.onBlockerChange?.(event);
      }
    });

    return () => {
      unsubStatus();
      unsubWildcard();
      channel.disconnect();
    };
  }, []);

  return {
    isLive: status === 'connected',
    isReconnecting: status === 'reconnecting',
    status
  };
}
