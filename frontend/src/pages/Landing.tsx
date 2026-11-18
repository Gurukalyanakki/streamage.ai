import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ArrowRight,
  Sparkles,
  Shield,
  Activity,
  Layers,
  Cpu,
  X,
  Maximize2
} from 'lucide-react';
import { GlobalNavbar } from '../components/navigation/GlobalNavbar';
import { GlobalFooter } from '../components/navigation/GlobalFooter';

export const Landing: React.FC = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [isAnnual, setIsAnnual] = useState(true);

  // Overlay state management
  const [selectedFeature, setSelectedFeature] = useState<{ title: string; category: string; description: string; details: string; imageMockup: string } | null>(null);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);
  const [isProductZoomOpen, setIsProductZoomOpen] = useState(false);
  const [selectedUseCase, setSelectedUseCase] = useState<number>(0);

  // Streamage AI Animated Stat Counters
  const [stats, setStats] = useState([
    { glyph: '<', value: 0, target: 15, suffix: 's', decimals: 0, label: 'Blocker Triage Latency' },
    { glyph: '%', value: 0, target: 99.99, suffix: '%', decimals: 2, label: 'SLA Compliance Rate' },
    { glyph: '*', value: 0, target: 3.8, suffix: 'x', decimals: 1, label: 'Throughput Velocity' },
    { glyph: '#', value: 0, target: 2000, suffix: '+', decimals: 0, label: 'Workflows Orchestrated' }
  ]);

  useEffect(() => {
    document.title = 'Streamage.ai — The Autonomous Execution Engine for High-Velocity Teams';

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const startTimers: NodeJS.Timeout[] = [];

    stats.forEach((stat, index) => {
      const duration = 1500 + index * 80;
      const startDelay = 480 + index * 90;

      const timer = setTimeout(() => {
        let startTime: number | null = null;

        const step = (currentTime: number) => {
          if (!startTime) startTime = currentTime;
          const elapsed = currentTime - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const easedProgress = easeOutCubic(progress);
          const currentVal = stat.target * easedProgress;

          setStats(prev => {
            const next = [...prev];
            next[index] = { ...next[index], value: currentVal };
            return next;
          });

          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            setStats(prev => {
              const next = [...prev];
              next[index] = { ...next[index], value: stat.target };
              return next;
            });
          }
        };

        requestAnimationFrame(step);
      }, startDelay);

      startTimers.push(timer);
    });

    return () => {
      startTimers.forEach(clearTimeout);
    };
  }, []);

  // Lock scroll when modal is open
  useEffect(() => {
    if (selectedFeature || isPricingModalOpen || isProductZoomOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [selectedFeature, isPricingModalOpen, isProductZoomOpen]);

  // ESC key closes overlays
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedFeature(null);
        setIsPricingModalOpen(false);
        setIsProductZoomOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const features = [
    {
      step: '01',
      title: 'Automate complex task triage & SLA tracking',
      category: 'SLA GOVERNANCE',
      description: 'Dynamic operational health scoring and real-time SLA deadline monitoring keep distributed engineering and product squads focused on what moves the business forward.',
      details: 'Streamage.ai calculates dynamic composite health scores across teams, prioritizing deliverables by revenue impact, dependency depth, and deadline proximity with zero manual status meetings.',
      visual: (
        <div className="p-6 rounded-2xl saas-card border-purple-500/20 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-purple-300 bg-purple-950/60 px-2.5 py-1 rounded border border-purple-800/40">
              TSK-1001
            </span>
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
              94.8 Operational Score
            </span>
          </div>
          <div className="text-sm font-semibold text-white">Deploy Neural Blocker Prediction Pipeline</div>
          <div className="flex justify-between text-xs text-zinc-400 pt-2 border-t border-white/[0.08]">
            <span>Software Engineering</span>
            <span className="text-purple-400 font-mono">18h SLA Remaining</span>
          </div>
        </div>
      )
    },
    {
      step: '02',
      title: 'Predictive blocker detection & instant unblocking',
      category: 'BLOCKER TRIAGE',
      description: 'Stop waiting for next-day standups. When a blocker is detected or forecasted, Streamage.ai automatically shifts execution states and alerts decision-makers in 15 seconds.',
      details: 'Machine learning pattern detectors identify recurring infrastructure, permission, and vendor dependencies, routing mitigation playbooks directly to responsible department leads.',
      visual: (
        <div className="p-6 rounded-2xl saas-card border-fuchsia-500/20 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-fuchsia-400 bg-fuchsia-950/50 px-2.5 py-1 rounded border border-fuchsia-800/40">
              CRITICAL BLOCKER
            </span>
            <span className="text-[11px] font-mono text-zinc-400">Triage in &lt;15s</span>
          </div>
          <div className="text-sm font-semibold text-white">Upstream API Gateway Rate-Limit Exceeded</div>
          <p className="text-xs text-zinc-400">Automated failover rule triggered: client-side cache fallback active.</p>
        </div>
      )
    },
    {
      step: '03',
      title: 'Scale continuous SOP optimization across teams',
      category: 'SELF-IMPROVING SOPS',
      description: 'Standard Operating Procedures that evolve automatically based on real delivery telemetry, turning team execution into a predictable, scalable science.',
      details: 'Analyze thousands of completed operational cycles to identify friction points and generate structured, peer-reviewable SOP revisions for department heads.',
      visual: (
        <div className="p-6 rounded-2xl saas-card border-purple-500/20 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-emerald-400 bg-emerald-950/50 px-2.5 py-1 rounded border border-emerald-800/40">
              SOP v2.4 APPROVED
            </span>
            <span className="text-[11px] font-mono text-zinc-400">+34% Efficiency</span>
          </div>
          <div className="text-sm font-semibold text-white">Cross-Department Incident Escalation Playbook</div>
          <p className="text-xs text-zinc-400">4-step verified workflow with automated escalation triggers.</p>
        </div>
      )
    }
  ];

  const useCases = [
    { title: 'STARTUPS & SCALE-UPS', subtitle: 'Ship at maximum velocity without losing alignment', desc: 'Maintain single-focus execution priorities across lean product and engineering squads with zero project management overhead.' },
    { title: 'PRODUCT & ENGINEERING', subtitle: 'Eliminate blocker drag and cross-functional bottlenecks', desc: 'Map inter-team task dependencies, automate pre-flight checks, and keep sprints strictly aligned with releases.' },
    { title: 'COE & OPERATIONS', subtitle: 'High-altitude governance, capacity planning & audit trails', desc: 'Centralize enterprise SLA policies, balance employee workload utilization, and maintain immutable compliance logging.' },
    { title: 'ENTERPRISE LEADERSHIP', subtitle: 'Executive risk radar and board-level operational posture', desc: 'Synthesized AI operational briefings, cross-department comparisons, and real-time composite health indices.' }
  ];

  const faqs = [
    {
      q: 'What makes Streamage.ai different from traditional project management tools?',
      a: 'Traditional tools are static task databases that require constant manual updates. Streamage.ai is an autonomous execution engine featuring real-time operational health scoring, AI blocker forecasting, capacity rebalancing, and continuous SOP optimization.'
    },
    {
      q: 'What role personas does Streamage.ai support?',
      a: 'Streamage.ai provides tailored workspaces for Admin / COE Command Center, Department Heads ("Run My Department"), Team Members ("Today\'s Focus"), and Viewer / Leadership ("Executive Intelligence Center").'
    },
    {
      q: 'How does the predictive blocker detection work?',
      a: 'Our AI engine continuously analyzes task dependency DAGs, SLA expiration proximity, and historical execution telemetry to forecast impediments before they halt critical release paths.'
    },
    {
      q: 'Can we configure custom enterprise SLA policies and escalation paths?',
      a: 'Yes. The SLA Control Center allows administrators to define custom resolution windows, warning thresholds, and automated multi-tier escalation sequences.'
    },
    {
      q: 'Is Streamage.ai ready for enterprise production and self-hosted environments?',
      a: 'Yes. Streamage.ai supports secure SQLite and PostgreSQL database backends, JWT session management, RBAC enforcement, SOC2 compliance standards, and immutable audit logging.'
    }
  ];

  return (
    <div className="min-h-screen bg-transparent text-[#FFFFFF] font-sans selection:bg-purple-600 selection:text-white overflow-x-hidden relative z-10">
      {/* 1. UNIVERSAL GLOBAL NAVBAR */}
      <GlobalNavbar />

      {/* 2. FULL-BLEED VIDEO HERO VIEWPORT (Single-Viewport Experience) */}
      <section className="relative w-full h-[100vh] h-[100dvh] flex flex-col justify-between items-center overflow-hidden pt-20 pb-8 px-4 sm:px-8">
        {/* Hero Content Center */}
        <div className="relative z-10 my-auto max-w-[900px] w-full text-center flex flex-col items-center">
          {/* Streamage.ai Autonomous Engine Live Status Capsule */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-[#12121c]/80 border border-purple-500/30 backdrop-blur-2xl shadow-[0_4px_20px_rgba(0,0,0,0.5),0_0_15px_rgba(168,85,247,0.15)] mb-5 sm:mb-6 cursor-default group"
          >
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
                COE ENGINE v2.4
              </span>
            </div>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs sm:text-[13px] font-medium text-zinc-300 flex items-center gap-1.5">
              <span>Autonomous Execution</span>
            </span>
          </motion.div>

          {/* Dot-Matrix Headline Focused on Streamage.ai */}
          <h1 className="font-display font-normal text-white uppercase tracking-[-0.04em] leading-[1.08] mb-3 sm:mb-4 overflow-hidden whitespace-nowrap text-3xl sm:text-5xl md:text-7xl lg:text-[76px]">
            <motion.span
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="block"
            >
              STREAMAGE.AI
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="block"
            >
              BUILT FOR EXECUTION
            </motion.span>
          </h1>

          {/* Subhead Context for Streamage.ai */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 0.85, y: 0 }}
            transition={{ duration: 0.65, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="text-sm sm:text-base md:text-[17px] text-[#d0d0d0] max-w-[580px] leading-relaxed mb-6 sm:mb-7 font-normal"
          >
            Eliminate blocker drag, automate task SLA governance, and scale continuous SOP optimization across your enterprise.
          </motion.p>

          {/* Action Button Row */}
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3.5"
          >
            <Link
              to="/register"
              className="inline-flex items-center justify-center px-7 sm:px-8 py-3 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs sm:text-sm shadow-[0_0_25px_rgba(168,85,247,0.4)] hover:scale-[1.02] hover:-translate-y-0.5 transition-all"
            >
              Start Free Execution
            </Link>
            <a
              href="#about"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white border border-white/[0.12] text-xs sm:text-sm font-medium transition-all backdrop-blur-md"
            >
              Explore COE Console
            </a>
          </motion.div>
        </div>

        {/* 4-Metric Animated Stats Footer Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-[920px] grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 pt-4 border-t border-white/10"
        >
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center text-center">
              <span className="font-display text-purple-300 text-xl sm:text-2xl mb-0.5">{stat.glyph}</span>
              <div className="font-sans font-semibold text-white text-base sm:text-xl tracking-tight tabular-nums">
                {stat.value.toFixed(stat.decimals)}
                {stat.suffix}
              </div>
              <span className="font-sans text-xs text-[#8e8e8e] mt-0.5">{stat.label}</span>
            </div>
          ))}
        </motion.div>
      </section>

      {/* 3. PRODUCT SHOWCASE VISUAL PREVIEW */}
      <section className="py-24 md:py-32 border-t border-white/[0.08] relative overflow-hidden">
        {/* Soft Violet Radial Ambient Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[750px] h-[500px] bg-purple-600/10 rounded-full blur-[140px] pointer-events-none z-0" />

        <div className="master-container text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-950/40 border border-purple-500/30 text-[11px] font-mono uppercase tracking-widest text-purple-300">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Autonomous COE Execution Console</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-medium tracking-tight text-white max-w-3xl mx-auto">
            High-altitude operational control for leaders and distributed squads.
          </h2>

          <p className="text-zinc-400 text-sm sm:text-base max-w-xl mx-auto">
            Real-time telemetry, automated risk assessment, and predictive blocker routing designed for mission-critical velocity.
          </p>

          <div className="w-full pt-8">
            <div className="relative rounded-[24px] p-2 bg-gradient-to-b from-purple-500/20 via-white/[0.04] to-transparent border border-purple-500/30 shadow-[0_20px_60px_rgba(0,0,0,0.6)] group">
              <div className="rounded-[18px] bg-[#0c0c18]/70 backdrop-blur-2xl overflow-hidden border border-white/[0.08] relative shadow-2xl">
                {/* Visual Header Mockup */}
                <div className="h-10 px-4 bg-[#10101f]/75 backdrop-blur-2xl border-b border-white/[0.08] flex items-center justify-between text-xs text-zinc-400 font-mono">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-purple-500/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-purple-500/40" />
                    <div className="w-2.5 h-2.5 rounded-full bg-purple-500/20" />
                    <span className="ml-2 text-zinc-300">Streamage.ai — Operational Intelligence Console</span>
                  </div>
                  <button
                    onClick={() => setIsProductZoomOpen(true)}
                    className="p-1 text-zinc-400 hover:text-white transition-colors"
                    title="Zoom Interface"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Dashboard Snapshot Grid */}
                <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                  <div className="p-5 rounded-2xl bg-white/[0.02] border border-purple-500/20 space-y-1.5 shadow-sm">
                    <span className="text-[11px] font-mono text-purple-400">OPERATIONAL HEALTH</span>
                    <div className="text-3xl font-bold font-mono text-white">94.8 <span className="text-xs text-zinc-500 font-normal">/ 100</span></div>
                    <span className="text-xs text-emerald-400 flex items-center gap-1 font-mono">Optimal Delivery Cadence</span>
                  </div>
                  <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.08] space-y-1.5 shadow-sm">
                    <span className="text-[11px] font-mono text-zinc-400">WORKFORCE CAPACITY</span>
                    <div className="text-3xl font-bold font-mono text-white">82% <span className="text-xs text-zinc-500 font-normal">avg load</span></div>
                    <span className="text-xs text-zinc-400 font-mono">0 Overloaded Engineers</span>
                  </div>
                  <div className="p-5 rounded-2xl bg-white/[0.02] border border-purple-500/20 space-y-1.5 shadow-sm">
                    <span className="text-[11px] font-mono text-purple-400">SLA COMPLIANCE</span>
                    <div className="text-3xl font-bold font-mono text-purple-300">98.2% <span className="text-xs text-zinc-500 font-normal">on target</span></div>
                    <span className="text-xs text-zinc-400 font-mono">Sub-12h Triage Response</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. ABOUT SECTION — ASYMMETRIC 12-COLUMN EDITORIAL */}
      <section id="about" className="py-24 md:py-32 border-t border-white/[0.08]">
        <div className="master-container grid-12">
          <div className="md:col-span-5 space-y-4">
            <span className="text-[11px] font-mono uppercase tracking-widest text-purple-400">About Streamage.ai</span>
            <h2 className="text-2xl sm:text-3xl font-medium tracking-tight text-white leading-snug">
              Most enterprise operations are slowed down by invisible blocker drag and fragmented hand-offs.
            </h2>
          </div>

          <div className="md:col-span-7 space-y-8 md:pl-6">
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              We built Streamage.ai to turn operational execution into an automated, predictable science. By monitoring dependency graphs, predicting delivery bottlenecks, and continuously refining standard operating procedures, Streamage gives engineering and operations leaders complete high-altitude control.
            </p>

            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/[0.08]">
              <div>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-white">99.9%</div>
                <div className="text-xs text-zinc-400 mt-1">SLA Compliance</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-white">3.8x</div>
                <div className="text-xs text-zinc-400 mt-1">Faster Unblocking</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-white">40+ hrs</div>
                <div className="text-xs text-zinc-400 mt-1">Saved per Lead / Mo</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FEATURE SECTION — RHYTHMIC ALTERNATING LAYOUT */}
      <section id="features" className="py-24 md:py-32 border-t border-white/[0.08]">
        <div className="master-container space-y-20">
          <div className="max-w-xl space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-purple-400">Core Capabilities</span>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-white">
              Engineered for operational excellence.
            </h2>
          </div>

          <div className="space-y-20">
            {features.map((feat, idx) => {
              const isEven = idx % 2 === 1;
              return (
                <div key={feat.step} className="grid-12 items-center">
                  <div className={`space-y-4 ${isEven ? 'md:col-span-5 md:order-2 md:pl-6' : 'md:col-span-5 md:order-1'}`}>
                    <span className="text-xs font-mono font-bold text-purple-400">{feat.step} ── {feat.category}</span>
                    <h3 className="text-xl sm:text-2xl font-medium text-white tracking-tight">{feat.title}</h3>
                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{feat.description}</p>
                    <button
                      onClick={() => setSelectedFeature({
                        title: feat.title,
                        category: feat.category,
                        description: feat.description,
                        details: feat.details,
                        imageMockup: feat.step
                      })}
                      className="text-xs text-purple-400 hover:text-purple-300 font-medium flex items-center gap-1.5 pt-2 transition-colors cursor-pointer"
                    >
                      <span>Explore details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className={`${isEven ? 'md:col-span-7 md:order-1' : 'md:col-span-7 md:order-2'}`}>
                    {feat.visual}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. HOW IT WORKS — HORIZONTAL TIMELINE */}
      <section id="how-it-works" className="py-24 md:py-32 border-t border-white/[0.08]">
        <div className="master-container space-y-16">
          <div className="max-w-xl space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-purple-400">Execution Process</span>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-white">
              How Streamage.ai transforms workflow.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'Connect & Ingest', desc: 'Plug into your existing repositories, incident trackers, and employee capacity logs.' },
              { step: '02', title: 'Synthesize & Triage', desc: 'AI models evaluate priority scores, map dependency DAGs, and flag SLA risks.' },
              { step: '03', title: 'Execute & Unblock', desc: 'Team members work in single-focus view while automated blockers alert leads in 15 seconds.' },
              { step: '04', title: 'Analyze & Scale', desc: 'Continuous SOP optimization updates playbooks based on real cycle metrics.' },
            ].map((item) => (
              <div key={item.step} className="space-y-2.5 p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
                <div className="font-mono text-xs font-bold text-purple-400 border-b border-white/[0.08] pb-2 flex items-center justify-between">
                  <span>{item.step}</span>
                  <span className="w-2 h-2 rounded-full bg-purple-500" />
                </div>
                <h4 className="font-semibold text-sm text-white">{item.title}</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. PRICING — CLEAN 3-CARD SYSTEM */}
      <section id="pricing" className="py-24 md:py-32 border-t border-white/[0.08]">
        <div className="master-container space-y-16">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
            <div className="max-w-xl space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-widest text-purple-400">Transparent Plans</span>
              <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-white">
                Simple, predictable pricing.
              </h2>
            </div>

            {/* Annual Billing Toggle */}
            <div className="flex items-center gap-2 bg-[#12121c] border border-white/[0.1] p-1.5 rounded-full text-xs">
              <button
                onClick={() => setIsAnnual(false)}
                className={`px-3.5 py-1.5 rounded-full transition-all ${!isAnnual ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold shadow-sm' : 'text-zinc-400 hover:text-white'}`}
              >
                Monthly
              </button>
              <button
                onClick={() => setIsAnnual(true)}
                className={`px-3.5 py-1.5 rounded-full transition-all ${isAnnual ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold shadow-sm' : 'text-zinc-400 hover:text-white'}`}
              >
                Annual <span className="text-[10px] text-emerald-400 font-mono ml-1">20% off</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Free */}
            <div className="p-8 rounded-3xl saas-card flex flex-col justify-between space-y-8 shadow-xl">
              <div className="space-y-4">
                <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider">Free Starter</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold font-mono text-white">$0</span>
                  <span className="text-xs text-zinc-500 font-mono">/ user / mo</span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">Essential task triage and personal workspace for small squads.</p>
                <div className="space-y-2.5 pt-4 border-t border-white/[0.08] text-xs text-zinc-300">
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>Up to 5 team members</span></div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>Today's Focus workspace</span></div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>Standard SLA alerts</span></div>
                </div>
              </div>
              <Link to="/register" className="h-10 px-5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/10 text-xs font-semibold flex items-center justify-center transition-all hover:scale-[1.02]">
                Start Free
              </Link>
            </div>

            {/* Pro */}
            <div className="p-8 rounded-3xl saas-card-glow flex flex-col justify-between space-y-8 relative">
              <div className="absolute -top-3 right-6 px-3.5 py-0.5 rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white font-mono text-[10px] font-bold shadow-lg shadow-purple-600/30">
                RECOMMENDED
              </div>
              <div className="space-y-4">
                <span className="text-xs font-mono text-purple-400 uppercase tracking-wider font-semibold">Professional</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold font-mono text-white">{isAnnual ? '$29' : '$36'}</span>
                  <span className="text-xs text-zinc-500 font-mono">/ user / mo</span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">Complete AI operations, blocker forecasting & capacity balancing.</p>
                <div className="space-y-2.5 pt-4 border-t border-white/[0.08] text-xs text-zinc-300">
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>Unlimited active workflows</span></div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>Predictive Blocker Engine</span></div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>Workforce Capacity Planner</span></div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>Dependency DAG Graph</span></div>
                </div>
              </div>
              <Link to="/register" className="h-10 px-5 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center justify-center transition-all shadow-[0_0_25px_rgba(168,85,247,0.4)] hover:scale-[1.02]">
                Get Started
              </Link>
            </div>

            {/* Business */}
            <div className="p-8 rounded-3xl saas-card flex flex-col justify-between space-y-8 shadow-xl">
              <div className="space-y-4">
                <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider">Enterprise Scale</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold font-mono text-white">{isAnnual ? '$79' : '$99'}</span>
                  <span className="text-xs text-zinc-500 font-mono">/ user / mo</span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">High-altitude COE governance, custom SLA paths & immutable audit.</p>
                <div className="space-y-2.5 pt-4 border-t border-white/[0.08] text-xs text-zinc-300">
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>All Professional features</span></div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>COE Command Center</span></div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>Continuous SOP Optimization</span></div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /><span>Immutable Compliance Audit</span></div>
                </div>
              </div>
              <Link to="/contact" className="h-10 px-5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/10 text-xs font-semibold flex items-center justify-center transition-all hover:scale-[1.02]">
                Contact Enterprise
              </Link>
            </div>
          </div>

          <div className="text-center pt-4">
            <button
              onClick={() => setIsPricingModalOpen(true)}
              className="text-xs text-purple-400 hover:text-purple-300 font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Compare all feature matrix & SLA guarantees</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 8. USE CASES — INTERACTIVE ROWS */}
      <section className="py-24 md:py-32 border-t border-white/[0.08]">
        <div className="master-container space-y-12">
          <div className="max-w-xl space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-purple-400">Target Personas</span>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-white">
              Built for every tier of execution.
            </h2>
          </div>

          <div className="divide-y divide-white/[0.08]">
            {useCases.map((uc, idx) => (
              <div
                key={uc.title}
                onClick={() => setSelectedUseCase(idx)}
                className={`py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer group transition-colors ${
                  selectedUseCase === idx ? 'text-white bg-purple-950/20 px-4 rounded-2xl border border-purple-500/20' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-xs font-mono font-bold tracking-wider text-purple-400">{uc.title}</div>
                  <h4 className="text-lg font-medium text-white group-hover:text-purple-200">{uc.subtitle}</h4>
                </div>
                <p className="text-xs text-zinc-400 max-w-md">{uc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ — CLEAN ACCORDION */}
      <section id="faq" className="py-24 md:py-32 border-t border-white/[0.08]">
        <div className="master-container grid-12">
          <div className="md:col-span-5 space-y-4">
            <span className="text-[11px] font-mono uppercase tracking-widest text-purple-400">Answers</span>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-white">
              Frequently asked questions.
            </h2>
          </div>

          <div className="md:col-span-7 divide-y divide-white/[0.08] md:pl-6">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div key={index} className="py-4">
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full flex items-center justify-between text-left py-2 gap-4 group"
                  >
                    <span className="text-sm font-medium text-zinc-200 group-hover:text-purple-300 transition-colors">
                      {faq.q}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-purple-400' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="text-xs text-zinc-400 leading-relaxed pt-2 pb-2">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. FINAL CTA */}
      <section className="py-24 md:py-32 border-t border-white/[0.08] relative overflow-hidden text-center">
        <div className="absolute inset-0 bg-gradient-to-b from-purple-950/25 via-transparent to-transparent pointer-events-none" />
        <div className="master-container relative z-10 max-w-2xl mx-auto space-y-6">
          <h2 className="text-3xl sm:text-5xl font-medium tracking-tight text-white leading-tight">
            Ready to accelerate your operational velocity?
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Join enterprise operations teams deploying autonomous SLA tracking and AI blocker intelligence today.
          </p>
          <div className="pt-2">
            <Link to="/register" className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-[0_0_30px_rgba(168,85,247,0.45)] hover:scale-[1.02] transition-all">
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 11. UNIVERSAL GLOBAL FOOTER */}
      <GlobalFooter />

      {/* 12. OVERLAY MODALS */}

      {/* Feature Details Modal */}
      <AnimatePresence>
        {selectedFeature && (
          <div className="overlay-backdrop" onClick={() => setSelectedFeature(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overlay-panel w-full max-w-xl p-6 md:p-8 space-y-6 text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <span className="text-xs font-mono text-purple-400">{selectedFeature.category}</span>
                <button
                  onClick={() => setSelectedFeature(null)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <h3 className="text-xl font-semibold text-white">{selectedFeature.title}</h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{selectedFeature.details}</p>
              </div>

              <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/20 text-xs text-purple-200 font-mono">
                ✓ Full API & Webhook Telemetry Integration Available
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Link to="/register" onClick={() => setSelectedFeature(null)} className="h-10 px-5 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold flex items-center gap-2 shadow-md">
                  <span>Get Started with This Feature</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Pricing Feature Comparison Drawer */}
      <AnimatePresence>
        {isPricingModalOpen && (
          <div className="overlay-backdrop" onClick={() => setIsPricingModalOpen(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overlay-panel w-full max-w-3xl p-6 md:p-8 space-y-6 text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">Full Feature Comparison Matrix</h3>
                  <p className="text-xs text-zinc-400">Complete breakdown by tier</p>
                </div>
                <button
                  onClick={() => setIsPricingModalOpen(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-white/[0.08] text-zinc-400 font-mono">
                    <th className="pb-3">Capability</th>
                    <th className="pb-3">Starter ($0)</th>
                    <th className="pb-3 text-purple-300 font-bold">Pro ($29)</th>
                    <th className="pb-3">Business ($79)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-zinc-300">
                  <tr>
                    <td className="py-2.5 font-medium">Team Member Focus Workspace</td>
                    <td className="py-2.5">✓</td>
                    <td className="py-2.5 font-bold text-white">✓</td>
                    <td className="py-2.5">✓</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-medium">Predictive Blocker Triage</td>
                    <td className="py-2.5 text-zinc-600">—</td>
                    <td className="py-2.5 font-bold text-white">✓ Real-time</td>
                    <td className="py-2.5">✓ Real-time</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-medium">Workforce Capacity Rebalancing</td>
                    <td className="py-2.5 text-zinc-600">—</td>
                    <td className="py-2.5 font-bold text-white">✓ 1-Click AI</td>
                    <td className="py-2.5">✓ 1-Click AI</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-medium">Directed Acyclic Dependency Graph</td>
                    <td className="py-2.5 text-zinc-600">—</td>
                    <td className="py-2.5 font-bold text-white">✓</td>
                    <td className="py-2.5">✓</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-medium">COE Command Center & Governance</td>
                    <td className="py-2.5 text-zinc-600">—</td>
                    <td className="py-2.5 text-zinc-600">—</td>
                    <td className="py-2.5 font-bold text-white">✓ Complete Suite</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-medium">Immutable Compliance Audit Logs</td>
                    <td className="py-2.5 text-zinc-600">—</td>
                    <td className="py-2.5 text-zinc-600">—</td>
                    <td className="py-2.5 font-bold text-white">✓ Unlimited Retention</td>
                  </tr>
                </tbody>
              </table>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setIsPricingModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-white/[0.06] text-zinc-300 hover:text-white border border-white/10 text-xs"
                >
                  Close Matrix
                </button>
                <Link to="/register" onClick={() => setIsPricingModalOpen(false)} className="px-5 py-2 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-xs shadow-md">
                  <span>Choose Plan</span>
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Product Preview Zoom Modal */}
      <AnimatePresence>
        {isProductZoomOpen && (
          <div className="overlay-backdrop" onClick={() => setIsProductZoomOpen(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="overlay-panel w-full max-w-5xl p-6 md:p-8 space-y-4 text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <span className="text-xs font-mono text-zinc-400">Streamage.ai — High-Definition Interface Snapshot</span>
                <button
                  onClick={() => setIsProductZoomOpen(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-8 rounded-2xl bg-[#0e0e16] border border-white/[0.08] space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-purple-500/20 space-y-1">
                    <span className="text-[10px] font-mono text-purple-400">HEALTH SCORE</span>
                    <div className="text-2xl font-bold font-mono text-white">94.8 / 100</div>
                  </div>
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                    <span className="text-[10px] font-mono text-zinc-400">ACTIVE DELIVERABLES</span>
                    <div className="text-2xl font-bold font-mono text-white">24 Tasks</div>
                  </div>
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-purple-500/20 space-y-1">
                    <span className="text-[10px] font-mono text-purple-400">SLA ON TRACK</span>
                    <div className="text-2xl font-bold font-mono text-purple-300">98.2%</div>
                  </div>
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                    <span className="text-[10px] font-mono text-zinc-400">ACTIVE BLOCKERS</span>
                    <div className="text-2xl font-bold font-mono text-rose-400">0 Critical</div>
                  </div>
                </div>

                <div className="p-6 rounded-xl bg-white/[0.01] border border-white/[0.06] space-y-3">
                  <div className="text-xs font-mono text-purple-400 uppercase">Automated Telemetry Stream</div>
                  <div className="space-y-2 text-xs font-mono text-zinc-300">
                    <div className="flex items-center gap-2"><span className="text-emerald-400">●</span> <span>[16:40:02] Task TSK-1001 automated SLA health score updated to 94.8</span></div>
                    <div className="flex items-center gap-2"><span className="text-emerald-400">●</span> <span>[16:38:15] Dependency graph verified: 0 cyclic deadlocks detected</span></div>
                    <div className="flex items-center gap-2"><span className="text-purple-400">●</span> <span>[16:35:44] SOP v2.4 continuous optimization suggestion generated (+34% velocity)</span></div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setIsProductZoomOpen(false)}
                  className="px-5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.12] text-white text-xs transition-all"
                >
                  Close Preview
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Landing;
