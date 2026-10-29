import { useState, useEffect, useRef } from 'react';
import { realtimeClient, RealtimeEvent, RealtimeStatus } from '../services/realtimeClient';

export interface PresenceUser {
  user_id: number;
  name: string;
  role: string;
  department_id?: number;
  status: 'online' | 'offline';
}

export interface UseRealtimeProjectOptions {
  projectId: number | string | undefined;
  onEvent?: (event: RealtimeEvent) => void;
  onTaskCreated?: (task: any, actor: any) => void;
  onTaskUpdated?: (taskId: number, changes: Record<string, any>, fullTask?: any, actor?: any) => void;
  onTaskDeleted?: (taskId: number, actor?: any) => void;
  onBlockerCreated?: (blocker: any, taskId: number, actor?: any) => void;
  onBlockerResolved?: (blockerId: number, taskId: number, resolution?: string, actor?: any) => void;
  onCommentAdded?: (comment: any, taskId: number, actor?: any) => void;
  onProjectUpdated?: (project: any, changes: Record<string, any>, actor?: any) => void;
}

export function useRealtimeProject(options: UseRealtimeProjectOptions) {
  const { projectId } = options;
  const [status, setStatus] = useState<RealtimeStatus>('disconnected');
  const [presenceUsers, setPresenceUsers] = useState<PresenceUser[]>([]);

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    if (!projectId) return;

    const channel = realtimeClient.getProjectChannel(projectId);
    channel.connect();

    const unsubStatus = channel.onStatusChange((s) => {
      setStatus(s);
    });

    // Connection handshake / presence init
    const unsubConnect = channel.subscribe('CONNECTION_ESTABLISHED', (e) => {
      if (e.presence && Array.isArray(e.presence)) {
        setPresenceUsers(e.presence);
      }
    });

    // Presence updates
    const unsubOnline = channel.subscribe('USER_ONLINE', (e) => {
      if (e.active_viewers && Array.isArray(e.active_viewers)) {
        setPresenceUsers(e.active_viewers);
      } else if (e.user) {
        setPresenceUsers((prev) => {
          const filtered = prev.filter((u) => u.user_id !== e.user.id);
          return [...filtered, { ...e.user, user_id: e.user.id, status: 'online' }];
        });
      }
    });

    const unsubOffline = channel.subscribe('USER_OFFLINE', (e) => {
      if (e.active_viewers && Array.isArray(e.active_viewers)) {
        setPresenceUsers(e.active_viewers);
      } else if (e.user) {
        setPresenceUsers((prev) => prev.filter((u) => u.user_id !== e.user.id));
      }
    });

    // Lifecycle events
    const unsubWildcard = channel.subscribe('*', (event) => {
      optionsRef.current.onEvent?.(event);

      switch (event.type) {
        case 'TASK_CREATED':
          if (event.task) optionsRef.current.onTaskCreated?.(event.task, event.actor);
          break;

        case 'TASK_UPDATED':
        case 'TASK_STATUS_CHANGED':
        case 'TASK_PRIORITY_CHANGED':
        case 'TASK_ASSIGNED':
          if (event.task_id) {
            optionsRef.current.onTaskUpdated?.(event.task_id, event.changes || {}, event.task, event.actor);
          }
          break;

        case 'TASK_DELETED':
          if (event.task_id) optionsRef.current.onTaskDeleted?.(event.task_id, event.actor);
          break;

        case 'BLOCKER_CREATED':
          if (event.blocker) optionsRef.current.onBlockerCreated?.(event.blocker, event.task_id, event.actor);
          break;

        case 'BLOCKER_RESOLVED':
          if (event.blocker_id) {
            optionsRef.current.onBlockerResolved?.(event.blocker_id, event.task_id, event.changes?.resolution, event.actor);
          }
          break;

        case 'COMMENT_ADDED':
          if (event.comment) optionsRef.current.onCommentAdded?.(event.comment, event.task_id, event.actor);
          break;

        case 'PROJECT_UPDATED':
        case 'MILESTONE_UPDATED':
          if (event.project) optionsRef.current.onProjectUpdated?.(event.project, event.changes || {}, event.actor);
          break;

        default:
          break;
      }
    });

    return () => {
      unsubStatus();
      unsubConnect();
      unsubOnline();
      unsubOffline();
      unsubWildcard();
      channel.disconnect();
    };
  }, [projectId]);

  return {
    isLive: status === 'connected',
    isReconnecting: status === 'reconnecting',
    isConnecting: status === 'connecting',
    isOffline: status === 'disconnected',
    status,
    presenceUsers,
    activeViewerCount: Math.max(presenceUsers.length, status === 'connected' ? 1 : 0)
  };
}
