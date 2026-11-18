import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, Layers, ShieldCheck, Cpu } from 'lucide-react';
import { GlobalNavbar } from '../components/navigation/GlobalNavbar';
import { GlobalFooter } from '../components/navigation/GlobalFooter';

export const Product: React.FC = () => {
  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col justify-between font-sans selection:bg-purple-600 selection:text-white overflow-x-hidden relative z-10">
      {/* Universal Global Navbar */}
      <GlobalNavbar />

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto my-auto text-center space-y-10 relative z-10 pt-32 pb-20 px-6 sm:px-8">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-purple-950/40 border border-purple-500/30 text-xs font-mono text-purple-300">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span>Streamage Architecture & Technical Specification</span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white leading-tight">
          Enterprise execution{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-400 to-indigo-400">
            intelligence.
          </span>
        </h1>

        <p className="text-zinc-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          A unified orchestration layer combining real-time task management, predictive AI risk assessment, and continuous SOP optimization.
        </p>

        {/* 3 Architecture Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left pt-6">
          <div className="p-7 rounded-3xl saas-card space-y-4 hover:border-purple-500/40 transition-all">
            <div className="w-10 h-10 rounded-2xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-white">Predictive AI Engine</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Multi-factor SLA decay calculations, proactive bottleneck detection, and automatic unblock escalation matrices.
            </p>
          </div>

          <div className="p-7 rounded-3xl saas-card space-y-4 hover:border-purple-500/40 transition-all">
            <div className="w-10 h-10 rounded-2xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-white">Multi-Dimensional Boards</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Real-time synchronized Kanban, interactive Gantt timelines, and Master Task tables tied directly to backend pipelines.
            </p>
          </div>

          <div className="p-7 rounded-3xl saas-card space-y-4 hover:border-purple-500/40 transition-all">
            <div className="w-10 h-10 rounded-2xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <ShieldCheck className="w-5 h-5 text-purple-400" />
            </div>
            <h3 className="font-bold text-base text-white">Strict Role Governance</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Server-enforced RBAC distinguishing Admin / COE, Department Heads, and Team Members with verifiable audit trails.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-6 flex justify-center gap-4 flex-wrap">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-[0_0_25px_rgba(168,85,247,0.4)] transition-all hover:scale-[1.02]"
          >
            <span>Deploy Streamage</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/10 text-sm font-medium transition-all"
          >
            Return Home
          </Link>
        </div>
      </main>

      {/* Universal Global Footer */}
      <GlobalFooter />
    </div>
  );
};

export default Product;
