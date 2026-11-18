import React from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, ArrowRight } from 'lucide-react';
import { GlobalNavbar } from '../components/navigation/GlobalNavbar';
import { GlobalFooter } from '../components/navigation/GlobalFooter';

export const CaseStudies: React.FC = () => {
  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col justify-between font-sans selection:bg-purple-600 selection:text-white overflow-x-hidden relative z-10">
      {/* Universal Global Navbar */}
      <GlobalNavbar />

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto my-auto text-center space-y-10 relative z-10 pt-32 pb-20 px-6 sm:px-8">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-purple-950/40 border border-purple-500/30 text-xs font-mono text-purple-300">
          <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
          <span>Operational Benchmark & Telemetry Metrics</span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white leading-tight">
          Proven operational{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-400 to-indigo-400">
            results.
          </span>
        </h1>

        <p className="text-zinc-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          How modern enterprise execution teams eliminate SLA breaches and resolve cross-department blockers before delays occur.
        </p>

        {/* 3 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left pt-6">
          <div className="p-7 rounded-3xl saas-card space-y-3 hover:border-purple-500/40 transition-all">
            <div className="text-4xl font-bold text-white font-mono">99.9%</div>
            <h3 className="font-bold text-sm text-purple-300">SLA Compliance Rate</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Early warning risk prediction prevents critical deadline failures before they compound.
            </p>
          </div>

          <div className="p-7 rounded-3xl saas-card space-y-3 hover:border-purple-500/40 transition-all">
            <div className="text-4xl font-bold text-white font-mono">-45%</div>
            <h3 className="font-bold text-sm text-purple-300">Blocker Turnaround Time</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Automated blocker triage routes impediments immediately to responsible department owners.
            </p>
          </div>

          <div className="p-7 rounded-3xl saas-card space-y-3 hover:border-purple-500/40 transition-all">
            <div className="text-4xl font-bold text-white font-mono">3.8x</div>
            <h3 className="font-bold text-sm text-purple-300">Throughput Velocity</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Continuous SOP optimization streamlines recurring departmental handoffs and reviews.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-6 flex justify-center gap-4 flex-wrap">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-[0_0_25px_rgba(168,85,247,0.4)] transition-all hover:scale-[1.02]"
          >
            <span>Get Started</span>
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

export default CaseStudies;
