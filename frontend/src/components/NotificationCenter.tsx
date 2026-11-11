import React, { useState, useEffect } from 'react';
import { userApi } from '../services/authApi';
import { NotificationItem } from '../types';
import { Bell, Check, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export const NotificationCenter: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    try {
      const data = await userApi.getNotifications();
      setNotifications(data);
      setUnreadCount(data.filter((n: NotificationItem) => !n.is_read).length);
    } catch (err) {
      console.error("Failed to load notifications", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await userApi.markNotificationsRead();
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'blocker': return <AlertTriangle className="w-4 h-4 text-rose-400" />;
      case 'task': return <CheckCircle2 className="w-4 h-4 text-[#00AEEF]" />;
      default: return <Info className="w-4 h-4 text-[#247BFF]" />;
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#00AEEF] text-black font-bold text-[10px] flex items-center justify-center animate-pulse shadow-md shadow-[#00AEEF]/50">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#0E0F12]/95 border border-white/[0.12] rounded-2xl shadow-[0_20px_50px_-10px_rgba(0,0,0,0.9),0_0_20px_rgba(0,174,239,0.1)] z-50 overflow-hidden backdrop-blur-2xl">
            <div className="p-4 border-b border-white/[0.08] bg-white/[0.02] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Notifications</h4>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] bg-[#00AEEF]/20 text-[#38BDF8] border border-[#00AEEF]/40 rounded-full font-bold">
                    {unreadCount} unread
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-xs text-[#00AEEF] hover:underline flex items-center gap-1 transition-colors font-medium"
                >
                  <Check className="w-3.5 h-3.5" /> Mark read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500">
                  No notifications recorded.
                </div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3.5 flex items-start gap-3 transition-colors ${item.is_read ? 'bg-transparent' : 'bg-[#00AEEF]/[0.05]'
                      }`}
                  >
                    <div className="mt-0.5 p-1.5 rounded-xl bg-white/[0.04] border border-white/10">
                      {getTypeIcon(item.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-white">{item.title}</div>
                      <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{item.message}</p>
                      <div className="text-[10px] text-zinc-500 mt-1">
                        {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
