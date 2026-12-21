import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const DEMO_ACCOUNTS = [
  { name: 'Arjun Sharma',  email: 'arjun@demo.com', password: 'demo1234', label: 'Candidate 1' },
  { name: 'Priya Patel',   email: 'priya@demo.com', password: 'demo1234', label: 'Candidate 2' },
  { name: 'Rahul Verma',   email: 'rahul@demo.com', password: 'demo1234', label: 'Candidate 3' },
  { name: 'HR Manager',    email: 'hr@demo.com',    password: 'demo1234', label: 'HR View'     },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm]       = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error('Fill in all fields');
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const loginAsDemo = async (account) => {
    setDemoLoading(account.email);
    try {
      await login(account.email, account.password);
      toast.success(`Logged in as ${account.name}`);
      navigate('/dashboard');
    } catch {
      toast.error('Demo login failed — run "npm run seed" in backend first');
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-brand-700 opacity-10 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 mb-4">
            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H4a2 2 0 01-2-2V5a2 2 0 012-2h16a2 2 0 012 2v10a2 2 0 01-2 2h-1" />
            </svg>
          </div>
          <h1 className="text-3xl font-display font-bold text-white">InterviewAI</h1>
          <p className="text-slate-400 mt-1 text-sm">AI-powered mock interview platform</p>
        </div>

        <div className="bg-surface-card border border-surface-border rounded-2xl p-7">

          {/* Demo accounts */}
          <div className="mb-6">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              ⚡ Quick Demo Login
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  onClick={() => loginAsDemo(account)}
                  disabled={!!demoLoading}
                  className="flex flex-col items-start px-3 py-2.5 rounded-xl border border-surface-border hover:border-brand-600/50 hover:bg-brand-600/10 transition-colors text-left disabled:opacity-50 group">
                  <span className="text-xs font-semibold text-brand-400 group-hover:text-brand-300">
                    {demoLoading === account.email ? 'Logging in...' : account.label}
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5 truncate w-full">{account.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="relative mb-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-surface-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-surface-card text-slate-500">or sign in with email</span>
            </div>
          </div>

          {/* Email login form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full bg-surface border border-surface-border text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full bg-surface border border-surface-border text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        <p className="text-center text-slate-500 text-sm mt-5">
          Don&apos;t have an account?{' '}
          <Link to="/auth/register" className="text-brand-400 hover:text-brand-300 font-medium">
            Create one free
          </Link>
        </p>
      </div>
    </div>
  );
}
