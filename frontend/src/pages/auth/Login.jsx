import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api/auth.api';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const DEMO_ACCOUNTS = [
  { role: 'Learner', label: 'Maya Lin', email: 'maya.learner@example.com' },
  { role: 'Learner', label: 'Priya Sharma', email: 'priya.learner@example.com' },
  { role: 'Mentor', label: 'Aisha Khan', email: 'mentor.demo@womentech.org' },
  { role: 'Mentor', label: 'Dr. Fei-Fei Li', email: 'feifei@stanford.edu' },
  { role: 'Mentor', label: 'Margaret Hamilton', email: 'margaret@apollo.org' },
  { role: 'Admin', label: 'Ada Lovelace', email: 'admin@womentech.org' },
];

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const sessionExpired = new URLSearchParams(location.search).get('expired') === '1';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await authApi.login({ email, password });
      if (res.success) {
        login(res.data.token, res.data.user);
        const roleDashboard =
          res.data.user.role === 'admin'
            ? '/admin/dashboard'
            : res.data.user.role === 'mentor'
            ? '/mentor/dashboard'
            : '/learner/dashboard';
        const redirectPath = location.state?.from?.pathname || roleDashboard;
        navigate(redirectPath, { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200/80 shadow-lg space-y-6">
        <div className="text-center">
          <span className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-rose-400 flex items-center justify-center text-white font-black text-2xl mx-auto shadow-md">
            W
          </span>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900 tracking-tight">
            Sign In to EmpowerHer
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Access your mentorship sessions, schedules, and learning network.
          </p>
        </div>

        {sessionExpired && !error && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
            Your session expired or the demo data was reset. Please sign in again.
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="email"
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
          />

          <Input
            id="password"
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          <Button type="submit" variant="primary" size="lg" className="w-full mt-2" loading={loading}>
            Sign In
          </Button>
        </form>

        <div className="pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
              Demo accounts — click to fill
            </p>
            <span className="text-[10px] font-mono font-bold text-slate-500">password123</span>
          </div>
          <div className="mt-2 space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword('password123');
                  setError('');
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 hover:border-brand-300 hover:bg-brand-50/50 transition text-left"
              >
                <span className="min-w-0">
                  <span className="block text-[10px] font-black uppercase tracking-wider text-brand-600">
                    {account.role}
                  </span>
                  <span className="block text-[11px] text-slate-600 truncate">
                    {account.label} · {account.email}
                  </span>
                </span>
                <span className="text-[10px] font-bold text-slate-400 flex-shrink-0">Use →</span>
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-slate-600">
          Don't have an account yet?{' '}
          <Link to="/register" className="font-bold text-brand-600 hover:text-brand-700">
            Sign up now
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
