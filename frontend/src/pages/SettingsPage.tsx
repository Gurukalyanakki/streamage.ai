import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../features/auth/AuthContext';
import { useToast } from '../components/ui/ToastContext';
import { Avatar } from '../components/ui/Avatar';
import {
  User,
  Bell,
  Shield,
  Building2,
  Lock,
  Key,
  CheckCircle2,
  Save,
  Sliders,
  Laptop
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'personal' | 'notifications' | 'security' | 'organization'>('personal');

  // Form states
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [themeMode, setThemeMode] = useState('dark');

  // Notification Preferences
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [inAppAlerts, setInAppAlerts] = useState(true);
  const [slaEscalations, setSlaEscalations] = useState(true);
  const [blockerUpdates, setBlockerUpdates] = useState(true);

  // Security Form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    toast('Profile preferences saved', { type: 'success' });
  };

  const handleSaveNotifications = (e: React.FormEvent) => {
    e.preventDefault();
    toast('Notification settings updated', { type: 'success' });
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast('Passwords do not match', { type: 'error' });
      return;
    }
    toast('Password updated successfully', { type: 'success' });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="space-y-6 pb-16 text-left animate-fade-in">
      {/* Header */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow">
        <div className="landing-status-capsule cursor-default mb-3">
          <Sliders className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
            SYSTEM PREFERENCES
          </span>
          <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
          <span className="text-xs font-mono font-semibold text-purple-200">
            Account & Security Controls
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">System & Account Settings</h1>
        <p className="text-xs sm:text-sm text-zinc-300 mt-1 max-w-2xl font-normal leading-relaxed">
          Manage personal identity, notification preferences, security protocols, and organization configurations.
        </p>
      </div>

      {/* Main Settings Container with Settings Sidebar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Settings Navigation Sidebar */}
        <div className="space-y-1.5">
          {[
            { key: 'personal', label: 'Personal Identity', icon: User },
            { key: 'notifications', label: 'Notifications', icon: Bell },
            { key: 'security', label: 'Security & Auth', icon: Shield },
            ...(user?.role === 'Admin / COE' ? [{ key: 'organization', label: 'Organization [Admin]', icon: Building2 }] : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`w-full p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2.5 transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] border border-white/20'
                    : 'bg-white/[0.04] border border-white/10 text-zinc-400 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Settings Form Content Area */}
        <div className="md:col-span-3">
          {/* TAB 1: Personal */}
          {activeTab === 'personal' && (
            <div className="p-6 rounded-3xl saas-card space-y-6">
              <div className="border-b border-white/[0.08] pb-3">
                <h3 className="text-sm font-semibold text-white">Personal Profile</h3>
                <p className="text-xs text-zinc-400">Update your identity and workspace display preferences.</p>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
                <Avatar name={user?.full_name || 'User'} size="lg" status="online" />
                <div>
                  <div className="text-sm font-bold text-white">{user?.full_name}</div>
                  <div className="text-xs font-mono text-zinc-400">
                    <span className="text-indigo-400">{user?.role}</span> &bull; {user?.employee_code}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSavePersonal} className="space-y-4 text-xs">
                <div>
                  <label className="block text-zinc-400 mb-1 font-mono uppercase text-[10px]">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-[#18181D] border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1 font-mono uppercase text-[10px]">Email Address</label>
                  <input
                    type="email"
                    disabled
                    value={email}
                    className="w-full bg-zinc-900 border border-white/5 rounded-xl p-2.5 text-zinc-500 cursor-not-allowed font-mono"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: Notifications */}
          {activeTab === 'notifications' && (
            <div className="p-6 rounded-3xl bg-[#0C0C0F] border border-white/[0.08] space-y-6 shadow-xl">
              <div className="border-b border-white/[0.08] pb-3">
                <h3 className="text-sm font-semibold text-white">Notification Preferences</h3>
                <p className="text-xs text-zinc-400">Configure alert routing and event delivery channels.</p>
              </div>

              <form onSubmit={handleSaveNotifications} className="space-y-3 text-xs">
                {[
                  { label: 'In-App Operational Alerts', desc: 'Receive real-time push alerts on task mutations & comments', val: inAppAlerts, set: setInAppAlerts },
                  { label: 'Email Summaries', desc: 'Receive daily SLA and delivery milestone digest via email', val: emailAlerts, set: setEmailAlerts },
                  { label: 'SLA Escalation Alerts', desc: 'Immediate notification when tasks approach expiration within 24h', val: slaEscalations, set: setSlaEscalations },
                  { label: 'Blocker Critical Reports', desc: 'Alerts when cross-department bottlenecks are reported in your queue', val: blockerUpdates, set: setBlockerUpdates },
                ].map((item) => (
                  <label key={item.label} className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between cursor-pointer hover:bg-white/[0.04] transition-colors">
                    <div>
                      <div className="font-semibold text-white">{item.label}</div>
                      <div className="text-[11px] text-zinc-400">{item.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={item.val}
                      onChange={(e) => item.set(e.target.checked)}
                      className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-0 w-4 h-4 cursor-pointer"
                    />
                  </label>
                ))}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Alert Settings</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: Security & Authentication */}
          {activeTab === 'security' && (
            <div className="p-6 rounded-3xl bg-[#0C0C0F] border border-white/[0.08] space-y-6 shadow-xl">
              <div className="border-b border-white/[0.08] pb-3">
                <h3 className="text-sm font-semibold text-white">Security & Access Management</h3>
                <p className="text-xs text-zinc-400">Manage credentials, password tokens, and active session devices.</p>
              </div>

              <form onSubmit={handleUpdatePassword} className="space-y-4 text-xs">
                <div>
                  <label className="block text-zinc-400 mb-1 font-mono uppercase text-[10px]">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-[#18181D] border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1 font-mono uppercase text-[10px]">New Password</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-[#18181D] border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1 font-mono uppercase text-[10px]">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-[#18181D] border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-colors flex items-center gap-1.5"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>Update Password</span>
                  </button>
                </div>
              </form>

              {/* Active Session Info */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <Laptop className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="font-semibold text-white">Current Active Session</div>
                    <div className="text-[11px] text-zinc-400">Windows Chrome &bull; Active Now</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-emerald-950/60 text-emerald-300 border border-emerald-800/40">
                  ONLINE
                </span>
              </div>
            </div>
          )}

          {/* TAB 4: Organization [Admin] */}
          {activeTab === 'organization' && user?.role === 'Admin / COE' && (
            <div className="p-6 rounded-3xl bg-[#0C0C0F] border border-white/[0.08] space-y-6 shadow-xl">
              <div className="border-b border-white/[0.08] pb-3">
                <h3 className="text-sm font-semibold text-white">Organization Governance (Admin)</h3>
                <p className="text-xs text-zinc-400">Manage COE policies, department units, and enterprise audit settings.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                  <span className="font-semibold text-white">Department Management</span>
                  <p className="text-[11px] text-zinc-400">Configure organizational departments, leaders, and headcounts.</p>
                  <a href="/app/departments" className="text-indigo-400 hover:text-indigo-300 font-medium inline-block pt-1">
                    Manage Departments &rarr;
                  </a>
                </div>

                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                  <span className="font-semibold text-white">Audit & Compliance</span>
                  <p className="text-[11px] text-zinc-400">Export immutable audit logs and security telemetry records.</p>
                  <a href="/app/audit" className="text-indigo-400 hover:text-indigo-300 font-medium inline-block pt-1">
                    Open Audit Center &rarr;
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
