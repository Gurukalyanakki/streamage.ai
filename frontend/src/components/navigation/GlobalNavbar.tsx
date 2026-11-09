import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ChevronDown, Shield, Cpu, Layers, Sparkles, ArrowRight } from 'lucide-react';

export const GlobalNavbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [featuresDropdownOpen, setFeaturesDropdownOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [mobileMenuOpen]);

  const featureItems = [
    { title: 'Predictive Blocker Engine', desc: 'Forecast & unblock delivery bottlenecks before SLA breaches.', icon: Shield, href: '/#features' },
    { title: 'Workforce Capacity Planner', desc: 'Autonomous skill-based workload balancing & burnout protection.', icon: Layers, href: '/#features' },
    { title: 'Continuous SOP Optimization', desc: 'Self-improving operational playbooks based on execution telemetry.', icon: Cpu, href: '/#features' },
    { title: 'Executive Intelligence Radar', desc: 'Board-level operational posture, health scoring & risk briefings.', icon: Sparkles, href: '/#features' },
  ];

  const isActivePath = (path: string) => {
    if (path === '/') return location.pathname === '/' && !location.hash;
    if (path.startsWith('/#')) return location.pathname === '/' && location.hash === path.substring(1);
    return location.pathname === path;
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 h-16 flex items-center ${
          isScrolled
            ? 'bg-black/25 backdrop-blur-3xl border-b border-white/[0.12] shadow-[0_8px_30px_rgba(0,0,0,0.4)]'
            : 'bg-transparent'
        }`}
      >
        <div className="master-container flex items-center justify-between gap-4 w-full">
          {/* Brand Mark Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.2)] group-hover:scale-105 transition-transform overflow-hidden">
              <img src="/assets/logo.webp" alt="Streamage" className="w-[72%] h-[72%] object-contain" width="52" height="52" />
            </div>
            <div className="hidden sm:flex items-baseline gap-1">
              <span className="font-bold text-sm tracking-tight text-white group-hover:text-purple-300 transition-colors">
                Streamage
              </span>
              <span className="text-[10px] font-mono tracking-widest text-purple-400 font-bold uppercase">
                .ai
              </span>
            </div>
          </Link>

          {/* Central Nav Links Pill */}
          <nav className="hidden lg:flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.14] backdrop-blur-2xl text-xs font-medium text-zinc-200 shadow-[0_4px_25px_rgba(0,0,0,0.3)]">
            <Link
              to="/"
              className={`px-3 py-1 rounded-full transition-all ${
                isActivePath('/')
                  ? 'bg-purple-600/20 text-white font-semibold border border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.25)]'
                  : 'hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Home
            </Link>

            <a
              href="/#about"
              className={`px-3 py-1 rounded-full transition-all ${
                isActivePath('/#about')
                  ? 'bg-purple-600/20 text-white font-semibold border border-purple-500/30'
                  : 'hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              About
            </a>

            {/* Features Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setFeaturesDropdownOpen(true)}
              onMouseLeave={() => setFeaturesDropdownOpen(false)}
            >
              <a
                href="/#features"
                className={`px-3 py-1 rounded-full transition-all flex items-center gap-1 cursor-pointer ${
                  isActivePath('/#features')
                    ? 'bg-purple-600/20 text-white font-semibold border border-purple-500/30'
                    : 'hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span>Features</span>
                <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${featuresDropdownOpen ? 'rotate-180 text-purple-400' : 'text-zinc-500'}`} />
              </a>

              <AnimatePresence>
                {featuresDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-80 p-2 rounded-2xl bg-[#0e0e16]/95 backdrop-blur-2xl border border-purple-500/20 shadow-2xl z-50 space-y-1 text-left"
                  >
                    {featureItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <a
                          key={item.title}
                          href={item.href}
                          onClick={() => setFeaturesDropdownOpen(false)}
                          className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors group/item"
                        >
                          <div className="p-1.5 rounded-lg bg-purple-950/50 border border-purple-800/40 text-purple-400 group-hover/item:text-white transition-colors mt-0.5">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-medium text-white group-hover/item:text-purple-300">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-zinc-400 leading-tight mt-0.5">
                              {item.desc}
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <a
              href="/#how-it-works"
              className={`px-3 py-1 rounded-full transition-all ${
                isActivePath('/#how-it-works')
                  ? 'bg-purple-600/20 text-white font-semibold border border-purple-500/30'
                  : 'hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              How It Works
            </a>

            <a
              href="/#pricing"
              className={`px-3 py-1 rounded-full transition-all ${
                isActivePath('/#pricing')
                  ? 'bg-purple-600/20 text-white font-semibold border border-purple-500/30'
                  : 'hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Pricing
            </a>

            <Link
              to="/product"
              className={`px-3 py-1 rounded-full transition-all ${
                isActivePath('/product')
                  ? 'bg-purple-600/20 text-white font-semibold border border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.25)]'
                  : 'hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Product
            </Link>

            <Link
              to="/case-studies"
              className={`px-3 py-1 rounded-full transition-all ${
                isActivePath('/case-studies')
                  ? 'bg-purple-600/20 text-white font-semibold border border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.25)]'
                  : 'hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Case Studies
            </Link>

            <Link
              to="/contact"
              className={`px-3 py-1 rounded-full transition-all ${
                isActivePath('/contact')
                  ? 'bg-purple-600/20 text-white font-semibold border border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.25)]'
                  : 'hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Contact
            </Link>
          </nav>

          {/* Right Header Actions */}
          <div className="hidden sm:flex items-center gap-3">
            <Link
              to="/login"
              className="h-9 px-4 rounded-full bg-[#181824] hover:bg-[#202030] text-zinc-300 hover:text-white border border-white/[0.08] hover:border-purple-500/30 text-xs font-medium transition-all shadow-sm flex items-center justify-center"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="h-9 px-4 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold transition-all flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.35)] hover:scale-[1.02]"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-2.5">
            <Link to="/login" className="text-xs font-medium text-zinc-300 sm:hidden">
              Sign In
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-9 h-9 rounded-full bg-[#161622] border border-white/[0.08] text-white flex items-center justify-center shadow-md"
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#09090e]/98 backdrop-blur-2xl p-6 flex flex-col justify-between lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center overflow-hidden">
                  <img src="/assets/logo.webp" alt="Streamage" className="w-[72%] h-[72%] object-contain" />
                </div>
                <span className="font-semibold text-sm text-white">Streamage.ai</span>
              </Link>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 rounded-full bg-white/[0.08] text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex flex-col space-y-3 text-base font-medium text-zinc-300 my-auto">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-1.5 px-3 rounded-lg transition-colors ${isActivePath('/') ? 'text-purple-400 font-semibold bg-purple-950/30' : 'hover:text-white'}`}
              >
                Home
              </Link>
              <a
                href="/#about"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-1.5 px-3 rounded-lg transition-colors ${isActivePath('/#about') ? 'text-purple-400 font-semibold bg-purple-950/30' : 'hover:text-white'}`}
              >
                About
              </a>
              <a
                href="/#features"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-1.5 px-3 rounded-lg transition-colors ${isActivePath('/#features') ? 'text-purple-400 font-semibold bg-purple-950/30' : 'hover:text-white'}`}
              >
                Features
              </a>
              <a
                href="/#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-1.5 px-3 rounded-lg transition-colors ${isActivePath('/#how-it-works') ? 'text-purple-400 font-semibold bg-purple-950/30' : 'hover:text-white'}`}
              >
                How It Works
              </a>
              <a
                href="/#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-1.5 px-3 rounded-lg transition-colors ${isActivePath('/#pricing') ? 'text-purple-400 font-semibold bg-purple-950/30' : 'hover:text-white'}`}
              >
                Pricing
              </a>
              <Link
                to="/product"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-1.5 px-3 rounded-lg transition-colors ${isActivePath('/product') ? 'text-purple-400 font-semibold bg-purple-950/30' : 'hover:text-white'}`}
              >
                Product Architecture
              </Link>
              <Link
                to="/case-studies"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-1.5 px-3 rounded-lg transition-colors ${isActivePath('/case-studies') ? 'text-purple-400 font-semibold bg-purple-950/30' : 'hover:text-white'}`}
              >
                Case Studies
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-1.5 px-3 rounded-lg transition-colors ${isActivePath('/contact') ? 'text-purple-400 font-semibold bg-purple-950/30' : 'hover:text-white'}`}
              >
                Contact
              </Link>
            </nav>

            <div className="space-y-3 pt-6 border-t border-white/[0.08]">
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-center py-3 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-sm shadow-[0_0_20px_rgba(168,85,247,0.3)]"
              >
                Get Started Free
              </Link>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-center py-2.5 text-xs text-zinc-400 hover:text-white"
              >
                Already have an account? Sign In
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default GlobalNavbar;
