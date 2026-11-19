import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../features/auth/AuthContext';
import { authApi } from '../services/authApi';
import { Department } from '../types';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/ToastContext';
import { User, Mail, Lock, CreditCard, UserPlus, Eye, EyeOff, ArrowRight } from 'lucide-react';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { toast } = useToast();

  const [employeeCode, setEmployeeCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [departments, setDepartments] = useState<Department[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    authApi.getPublicDepartments()
      .then((data) => {
        setDepartments(data);
        if (data.length > 0) setDepartmentId(data[0].id);
      })
      .catch((err) => {
        console.error('Failed to load public departments', err);
        setError('Failed to fetch departments from server. Ensure backend is running.');
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!fullName.trim()) {
      setError('Full Name is required');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Valid work email address is required');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify your password entry.');
      return;
    }

    setIsLoading(true);
    try {
      await register({
        employee_code: employeeCode.trim() ? employeeCode.trim().toUpperCase() : undefined,
        full_name: fullName,
        email,
        password,
        department_id: departmentId,
      });
      toast('Employee onboarding successful', {
        type: 'success',
        description: `Welcome ${fullName}! Role assigned: Team Member.`,
      });
      navigate('/app/dashboard');
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Registration failed. Check inputs.');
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
      <div className="p-8 rounded-3xl bg-[#0f101a] border border-white/14 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.95)] space-y-5">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 p-0.5 mx-auto flex items-center justify-center shadow-md shadow-indigo-500/20">
            <div className="w-full h-full bg-[#0d0d16] rounded-[10px] flex items-center justify-center">
              <UserPlus className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Create Account
          </h2>
          <p className="text-xs text-slate-400">
            Join the operational execution & COE governance platform
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name *"
            type="text"
            required
            startIcon={<User className="w-4 h-4 text-slate-400" />}
            placeholder="Alexandra Vance"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />

          <Input
            label="Corporate Work Email *"
            type="email"
            required
            startIcon={<Mail className="w-4 h-4 text-slate-400" />}
            placeholder="alexandra@streamage.ai"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            label="Employee Code (Optional)"
            type="text"
            startIcon={<CreditCard className="w-4 h-4 text-slate-400" />}
            placeholder="EMP-099 (Leave blank for auto-generate)"
            value={employeeCode}
            onChange={(e) => setEmployeeCode(e.target.value.toUpperCase())}
          />

          {/* Department Select */}
          <div className="space-y-1.5 text-left">
            <label className="block text-xs font-semibold text-slate-200">
              Department *
            </label>
            <select
              value={departmentId || ''}
              onChange={(e) => setDepartmentId(parseInt(e.target.value))}
              className="w-full bg-[#11121d] border border-white/14 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500 focus:bg-[#151624] cursor-pointer"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id} className="bg-[#11121d]">
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Password (min 6 characters) *"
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

          <Input
            label="Confirm Password *"
            type={showPassword ? 'text' : 'password'}
            required
            startIcon={<Lock className="w-4 h-4 text-slate-400" />}
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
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
              Create Account
            </Button>
          </div>
        </form>

        <div className="text-center text-xs text-slate-400 border-t border-white/[0.08] pt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-400 hover:text-indigo-300 hover:underline font-semibold ml-1">
            Sign in
          </Link>
        </div>
      </div>
    </motion.div>
  );
};

export default Register;
