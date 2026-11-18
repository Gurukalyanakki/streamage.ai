import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, CheckCircle2, ArrowRight } from 'lucide-react';
import { GlobalNavbar } from '../components/navigation/GlobalNavbar';
import { GlobalFooter } from '../components/navigation/GlobalFooter';
import { Input } from '../components/ui/Input';

export const Contact: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col justify-between font-sans selection:bg-purple-600 selection:text-white overflow-x-hidden relative z-10">
      {/* Universal Global Navbar */}
      <GlobalNavbar />

      {/* Main Content */}
      <main className="max-w-xl w-full mx-auto my-auto text-center space-y-8 relative z-10 pt-32 pb-20 px-6 sm:px-8">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-purple-950/40 border border-purple-500/30 text-xs font-mono text-purple-300">
          <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
          <span>Center of Excellence Direct Communication</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
          Contact Streamage{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-400 to-indigo-400">
            COE.
          </span>
        </h1>

        <p className="text-zinc-400 text-sm max-w-md mx-auto leading-relaxed">
          Speak with our platform engineering leads about dedicated deployment, AI orchestration, and custom SLAs.
        </p>

        {submitted ? (
          <div className="p-8 rounded-3xl saas-card border-purple-500/30 text-zinc-300 space-y-4 shadow-2xl">
            <CheckCircle2 className="w-10 h-10 text-purple-400 mx-auto" />
            <h3 className="font-bold text-base text-white">Message Received</h3>
            <p className="text-xs text-zinc-400">Our engineering leadership will reach out within 24 hours.</p>
            <div className="pt-2">
              <Link
                to="/"
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/10 text-xs font-semibold transition-all"
              >
                Return Home
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
            className="p-8 rounded-3xl saas-card shadow-[0_24px_80px_rgba(0,0,0,0.7)] text-left space-y-4"
          >
            <div>
              <Input
                label="Work Email"
                required
                type="email"
                placeholder="name@company.com"
              />
            </div>
            <div>
              <Input
                label="Organization / Department"
                required
                type="text"
                placeholder="e.g. Engineering Operations"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-300">Message</label>
              <textarea
                required
                rows={3}
                placeholder="Describe your operational requirements..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs md:text-sm focus:border-purple-500/60 focus:outline-none resize-none transition-all placeholder:text-zinc-500 shadow-inner"
              />
            </div>
            <div className="pt-2">
              <button
                type="submit"
                className="w-full h-11 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(168,85,247,0.35)]"
              >
                <span>Send Inquiry</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </main>

      {/* Universal Global Footer */}
      <GlobalFooter />
    </div>
  );
};

export default Contact;
