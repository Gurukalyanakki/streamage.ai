import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../features/auth/AuthContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/ToastContext';
import { Mail, Lock, KeyRound, Eye, EyeOff, ArrowRight } from 'lucide-react';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { toast } = useToast();

  const [identifier, setIdentifier] = useState('admin@streamage.ai');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim()) {
      setError('Please enter your Work Email or Employee ID');
      return;
    }
    if (!password) {
      setError('Please enter your password');
      return;
    }

    setIsLoading(true);
    try {
      await login(identifier, password);
      toast('Authenticated successfully', {
        type: 'success',
        description: 'Session active. Welcome back to Streamage!',
      });
      navigate('/app/dashboard');
    } catch (err: any) {
      console.error('Login error:', err);
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Invalid email or password credentials. Please verify your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (presetIdentifier: string) => {
    setIdentifier(presetIdentifier);
    setPassword('password123');
    setError(null);
    setIsLoading(true);
    try {
      await login(presetIdentifier, 'password123');
      toast('Authenticated successfully', {
        type: 'success',
        description: `Logged in as ${presetIdentifier}`,
      });
      navigate('/app/dashboard');
    } catch (err: any) {
      console.error('Quick login error:', err);
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Quick login failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-md my-8 text-left"
    >
      <div className="p-8 rounded-3xl bg-[#0f101a] border border-white/14 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.95)] space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 p-0.5 mx-auto flex items-center justify-center shadow-md shadow-indigo-500/20">
            <div className="w-full h-full bg-[#0d0d16] rounded-[10px] flex items-center justify-center">
              <div className="w-3 h-3 rounded-sm bg-indigo-400" />
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Sign in to Streamage
          </h2>
          <p className="text-xs text-slate-400">
            Authenticate to access your operational intelligence workspace
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Work Email or Employee Code"
            type="text"
            required
            startIcon={<Mail className="w-4 h-4 text-slate-400" />}
            placeholder="admin@streamage.ai or EMP-001"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            required
            startIcon={<Lock className="w-4 h-4 text-slate-400" />}
            endIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="pt-2">
            <Button
              type="submit"
              disabled={isLoading}
              variant="primary"
              size="lg"
              className="w-full justify-center"
              isLoading={isLoading}
              icon={<ArrowRight className="w-4 h-4" />}
              iconPosition="right"
            >
              Sign In to Workspace
            </Button>
          </div>
        </form>

        {/* Demo One-Click Role Presets */}
        <div className="border-t border-white/[0.08] pt-5 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-indigo-400" /> One-Click Demo Sign-in
            </p>
            <span className="text-[10px] text-slate-400 font-mono">Password: password123</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickLogin('admin@streamage.ai')}
              className="p-3 rounded-xl bg-[#141522] border border-white/10 text-left hover:border-indigo-500/50 hover:bg-[#181a2b] transition-all group cursor-pointer"
            >
              <div className="font-semibold text-white group-hover:text-indigo-300">Admin / COE</div>
              <div className="text-[10px] text-slate-400 truncate font-mono">admin@streamage.ai</div>
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickLogin('head.eng@streamage.ai')}
              className="p-3 rounded-xl bg-[#141522] border border-white/10 text-left hover:border-indigo-500/50 hover:bg-[#181a2b] transition-all group cursor-pointer"
            >
              <div className="font-semibold text-white group-hover:text-indigo-300">Dept Head</div>
              <div className="text-[10px] text-slate-400 truncate font-mono">head.eng@streamage.ai</div>
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickLogin('dev.john@streamage.ai')}
              className="p-3 rounded-xl bg-[#141522] border border-white/10 text-left hover:border-indigo-500/50 hover:bg-[#181a2b] transition-all group cursor-pointer"
            >
              <div className="font-semibold text-white group-hover:text-indigo-300">Team Member</div>
              <div className="text-[10px] text-slate-400 truncate font-mono">dev.john@streamage.ai</div>
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickLogin('analyst.mike@streamage.ai')}
              className="p-3 rounded-xl bg-[#141522] border border-white/10 text-left hover:border-indigo-500/50 hover:bg-[#181a2b] transition-all group cursor-pointer"
            >
              <div className="font-semibold text-white group-hover:text-indigo-300">Leadership</div>
              <div className="text-[10px] text-slate-400 truncate font-mono">analyst.mike@streamage.ai</div>
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400 border-t border-white/[0.08] pt-4">
          Don't have an account?{' '}
          <Link to="/register" className="text-indigo-400 hover:text-indigo-300 hover:underline font-semibold ml-1">
            Register new employee
          </Link>
        </div>
      </div>
    </motion.div>
  );
};

export default Login;
