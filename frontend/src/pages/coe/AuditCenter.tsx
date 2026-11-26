import React, { useEffect, useState } from 'react';
import { FileText, Shield, User, Clock, RefreshCw, Search } from 'lucide-react';
import { coeApi } from '../../services/coeApi';
import { AuditLog } from '../../types';

export const AuditCenter: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      const res = await coeApi.getAuditLogs(150);
      setLogs(res);
    } catch (err) {
      console.error("Failed to load audit logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const filteredLogs = logs.filter((l) =>
    l.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.details?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.user?.full_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-950 border border-zinc-800 shadow-2xl backdrop-blur-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-zinc-800 text-zinc-300 border border-zinc-700/50">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-100">Immutable Audit Center</h1>
              <p className="text-xs text-zinc-400 font-mono">Comprehensive enterprise event trail & compliance logging</p>
            </div>
          </div>
        </div>

        <button
          onClick={loadAuditLogs}
          className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Refresh Logs"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex items-center px-4 py-3 rounded-2xl bg-zinc-900/60 border border-zinc-800 gap-3">
        <Search className="w-4 h-4 text-zinc-500 shrink-0" />
        <input
          type="text"
          className="w-full bg-transparent border-none outline-none text-zinc-100 placeholder-zinc-500 text-sm"
          placeholder="Filter audit events by user, action type or detail keyword..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Logs Table */}
      <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-4 shadow-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400 font-mono uppercase tracking-wider">
              <th className="pb-3 font-semibold">Timestamp</th>
              <th className="pb-3 font-semibold">Actor</th>
              <th className="pb-3 font-semibold">Action</th>
              <th className="pb-3 font-semibold">Entity</th>
              <th className="pb-3 font-semibold">Severity</th>
              <th className="pb-3 font-semibold">Event Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-zinc-800/30 transition-colors text-zinc-300">
                <td className="py-3 font-mono text-zinc-500 whitespace-nowrap">
                  {new Date(log.created_at).toLocaleString()}
                </td>
                <td className="py-3 font-medium text-zinc-200 whitespace-nowrap">
                  {log.user ? log.user.full_name : "System Worker"}
                </td>
                <td className="py-3 font-mono font-semibold text-indigo-400">
                  {log.action}
                </td>
                <td className="py-3 font-mono text-zinc-400">
                  {log.entity_type} {log.entity_id && `#${log.entity_id}`}
                </td>
                <td className="py-3">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    log.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400' : log.severity === 'WARNING' ? 'bg-amber-500/20 text-amber-400' : 'bg-zinc-800 text-zinc-400'
                  }`}>
                    {log.severity}
                  </span>
                </td>
                <td className="py-3 text-zinc-400 max-w-md truncate">
                  {log.details || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
