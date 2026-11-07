import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-transparent text-zinc-100 flex flex-col justify-between relative overflow-hidden select-none font-sans z-10">

      {/* Header */}
      <header className="p-6 md:p-8 flex items-center justify-between relative z-10 max-w-7xl w-full mx-auto">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.2)] group-hover:scale-105 transition-transform overflow-hidden">
            <img src="/assets/logo.webp" alt="Streamage" className="w-[72%] h-[72%] object-contain" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-bold text-lg tracking-tight text-white group-hover:text-purple-300 transition-colors">
              Streamage
            </span>
            <span className="text-[10px] font-mono tracking-widest text-purple-400 font-bold uppercase">
              COE.AI
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 text-xs text-purple-300 bg-purple-950/40 border border-purple-500/30 px-3.5 py-1.5 rounded-full backdrop-blur-xl">
          <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
          <span>Enterprise RBAC Enforced</span>
        </div>
      </header>

      {/* Auth Main Panel */}
      <main className="flex-1 flex items-center justify-center p-4 relative z-10">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="p-6 text-center text-xs text-zinc-600 relative z-10 border-t border-white/[0.04]">
        &copy; {new Date().getFullYear()} Streamage Inc. All rights reserved.
      </footer>
    </div>
  );
};

export default AuthLayout;
