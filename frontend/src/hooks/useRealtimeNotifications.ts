import { useState, useEffect, useRef } from 'react';
import { realtimeClient, RealtimeEvent, RealtimeStatus } from '../services/realtimeClient';

export interface UseRealtimeNotificationsOptions {
  onNotification?: (notification: any) => void;
}

export function useRealtimeNotifications(options?: UseRealtimeNotificationsOptions) {
  const [status, setStatus] = useState<RealtimeStatus>('disconnected');
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    const channel = realtimeClient.getNotificationsChannel();
    channel.connect();

    const unsubStatus = channel.onStatusChange((s) => {
      setStatus(s);
    });

    const unsubNotif = channel.subscribe('NOTIFICATION_CREATED', (event) => {
      if (event.notification) {
        optionsRef.current?.onNotification?.(event.notification);
      }
    });

    return () => {
      unsubStatus();
      unsubNotif();
      channel.disconnect();
    };
  }, []);

  return {
    isLive: status === 'connected',
    isReconnecting: status === 'reconnecting',
    status
  };
}
