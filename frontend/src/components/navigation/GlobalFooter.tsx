import React from 'react';
import { Link } from 'react-router-dom';

export const GlobalFooter: React.FC = () => {
  return (
    <footer className="py-16 border-t border-white/[0.10] text-xs text-zinc-400 bg-black/25 backdrop-blur-2xl">
      <div className="master-container grid grid-cols-2 sm:grid-cols-5 gap-8">
        <div className="col-span-2 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center overflow-hidden">
              <img src="/assets/logo.webp" alt="Streamage" className="w-[72%] h-[72%] object-contain" />
            </div>
            <span className="font-semibold text-sm text-white">Streamage.ai</span>
          </div>
          <p className="text-zinc-500 max-w-xs leading-relaxed">
            The autonomous Center of Excellence operations and execution platform.
          </p>
        </div>

        <div className="space-y-2">
          <div className="font-semibold text-white uppercase text-[10px] tracking-wider font-mono">Product</div>
          <ul className="space-y-1.5">
            <li><a href="/#features" className="hover:text-purple-300 transition-colors">Blocker Engine</a></li>
            <li><a href="/#features" className="hover:text-purple-300 transition-colors">Capacity Planner</a></li>
            <li><a href="/#features" className="hover:text-purple-300 transition-colors">SOP Optimization</a></li>
            <li><a href="/#pricing" className="hover:text-purple-300 transition-colors">Pricing</a></li>
          </ul>
        </div>

        <div className="space-y-2">
          <div className="font-semibold text-white uppercase text-[10px] tracking-wider font-mono">Resources</div>
          <ul className="space-y-1.5">
            <li><Link to="/case-studies" className="hover:text-purple-300 transition-colors">Case Studies</Link></li>
            <li><a href="/#faq" className="hover:text-purple-300 transition-colors">Documentation</a></li>
            <li><Link to="/contact" className="hover:text-purple-300 transition-colors">Security & Compliance</Link></li>
          </ul>
        </div>

        <div className="space-y-2">
          <div className="font-semibold text-white uppercase text-[10px] tracking-wider font-mono">Company</div>
          <ul className="space-y-1.5">
            <li><a href="/#about" className="hover:text-purple-300 transition-colors">About</a></li>
            <li><Link to="/contact" className="hover:text-purple-300 transition-colors">Contact</Link></li>
            <li><Link to="/login" className="hover:text-purple-300 transition-colors">Sign In</Link></li>
          </ul>
        </div>
      </div>

      <div className="master-container pt-12 mt-12 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-zinc-500">
        <div>&copy; {new Date().getFullYear()} Streamage.ai Inc. All rights reserved.</div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> SOC2 Type II Certified</span>
          <span>&bull;</span>
          <span>Enterprise SLA 99.9%</span>
        </div>
      </div>
    </footer>
  );
};

export default GlobalFooter;
