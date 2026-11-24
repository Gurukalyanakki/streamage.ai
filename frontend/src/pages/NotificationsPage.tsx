import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Layers,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { notificationApi } from '../services/notificationApi';
import { useToast } from '../components/ui/ToastContext';
import { NotificationItem } from '../types';
import { Button } from '../components/ui/Button';

export const NotificationsPage: React.FC = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const data = await notificationApi.getNotifications(unreadOnly, activeCategory);
      setNotifications(data || []);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [activeCategory, unreadOnly]);

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
      toast('All notifications marked as read', { type: 'success' });
    } catch (err) {
      toast('Failed to mark all as read', { type: 'error' });
    }
  };

  const handleMarkSingleRead = async (id: number, linkUrl?: string) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications(notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      if (linkUrl) {
        navigate(linkUrl);
      }
    } catch (err) {
      console.error("Failed to mark notification read:", err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const categories = [
    { key: 'ALL', label: 'All Alerts' },
    { key: 'TASK', label: 'Tasks' },
    { key: 'BLOCKER', label: 'Blockers' },
    { key: 'AI', label: 'AI Intelligence' },
    { key: 'SLA', label: 'SLA Breaches' },
  ];

  return (
    <div className="space-y-6 pb-16 text-left animate-fade-in">
      {/* Header */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="landing-status-capsule cursor-default">
            <Bell className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
              DISPATCH RADAR
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              {unreadCount > 0 ? `${unreadCount} Unread Alerts` : 'All Caught Up'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            Operational Notification Center
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl font-normal leading-relaxed">
            Real-time delivery events, automated SLA escalations, blocker signals, and AI action logs.
          </p>
        </div>

        <Button
          onClick={handleMarkAllRead}
          disabled={unreadCount === 0}
          variant="secondary"
          size="sm"
          icon={<CheckCheck className="w-4 h-4 text-emerald-400" />}
        >
          Mark All as Read
        </Button>
      </div>

      {/* Category Filter Pills & Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-3 text-xs">
        <div className="flex items-center gap-2 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={`px-4 py-1.5 rounded-full font-semibold transition-all shrink-0 cursor-pointer ${
                activeCategory === cat.key
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] border border-white/20'
                  : 'bg-white/[0.04] border border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-zinc-300 cursor-pointer text-xs font-mono">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="rounded border-white/20 text-purple-600 bg-[#121020] focus:ring-0 w-4 h-4"
          />
          <span>Unread Only</span>
        </label>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-8 text-center text-xs text-zinc-500 font-mono">Loading telemetry stream...</div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center saas-card text-zinc-400 text-xs">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-white">Zero Pending Notifications</h3>
            <p className="text-xs text-zinc-400 mt-1">All events in this operational scope are cleared.</p>
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => handleMarkSingleRead(item.id, item.link_url)}
              className={`p-4 sm:p-5 rounded-3xl saas-card flex items-start gap-4 transition-all cursor-pointer group ${
                !item.is_read ? 'border-purple-500/40 bg-[#1c1638]/50 shadow-[0_0_25px_rgba(168,85,247,0.15)]' : ''
              }`}
            >
              <div className="p-2.5 rounded-2xl bg-purple-950/50 text-purple-300 border border-purple-800/40 shadow-sm shrink-0 mt-0.5">
                {item.type === 'BLOCKER' ? (
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                ) : item.type === 'AI' ? (
                  <Sparkles className="w-4 h-4 text-purple-400" />
                ) : item.type === 'SLA' ? (
                  <Clock className="w-4 h-4 text-amber-400" />
                ) : (
                  <Layers className="w-4 h-4 text-indigo-400" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-white group-hover:text-purple-300 transition-colors truncate">
                    {item.title}
                  </h4>
                  <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                    {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{item.message}</p>
              </div>

              {!item.is_read && (
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0 mt-2 shadow-[0_0_10px_rgba(168,85,247,0.8)] animate-pulse" />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
