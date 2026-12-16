import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/admin.api';
import Loader from '../../components/common/Loader';
import { formatCurrency } from '../../utils/formatCurrency';

const AdminDashboard = () => {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const res = await adminApi.getOverview();
        if (res.success) setOverview(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load the admin overview.');
      } finally {
        setLoading(false);
      }
    };
    fetchOverview();
  }, []);

  if (loading) return <Loader text="Loading admin overview..." />;
  if (!overview) {
    return (
      <div className="text-center py-16">
        <p className="text-sm font-bold text-slate-700">{error || 'Overview unavailable.'}</p>
      </div>
    );
  }

  const { users, sessions, finances, certificates, conversations } = overview;

  const statCards = [
    {
      label: 'Total users',
      value: users.total,
      hint: `${users.learners} learners · ${users.mentors} mentors`,
      accent: 'bg-brand-50 text-brand-700',
    },
    {
      label: 'Active mentors',
      value: users.activeMentors,
      hint: `${users.pendingMentors} pending approval`,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Sessions',
      value: sessions.total,
      hint: `${sessions.pending} pending · ${sessions.completed} completed`,
      accent: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Certificates issued',
      value: certificates,
      hint: `${conversations} learner ↔ mentor chats`,
      accent: 'bg-amber-50 text-amber-700',
    },
  ];

  const quickActions = [
    {
      label: 'Manage Mentors',
      description: 'Approve applications and monitor mentor quality.',
      to: '/admin/mentors',
      icon: '👩‍💻',
    },
    {
      label: 'Manage Users',
      description: 'Search, verify and deactivate accounts.',
      to: '/admin/users',
      icon: '👥',
    },
    {
      label: 'All Sessions',
      description: 'Track every request, completion and payment.',
      to: '/admin/sessions',
      icon: '📅',
    },
    {
      label: 'Wallet Ledger',
      description: 'Balances, top-ups, fees and mentor payouts.',
      to: '/admin/wallets',
      icon: '💳',
    },
    {
      label: 'Message Oversight',
      description: 'Read-only view of all learner ↔ mentor chats.',
      to: '/admin/messages',
      icon: '💬',
    },
    {
      label: 'Manage Resources',
      description: 'Curate learning resources for the community.',
      to: '/admin/resources',
      icon: '📚',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            Full platform oversight — mentors, learners, sessions, payments and certificates.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Platform healthy
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {card.label}
              </p>
              <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black ${card.accent}`}>
                {String(card.value).slice(0, 2)}
              </span>
            </div>
            <p className="text-3xl font-black text-slate-900 mt-2">{card.value}</p>
            <p className="text-[11px] text-slate-500 mt-1">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="bg-slate-900 rounded-3xl p-6 sm:p-7 text-white shadow-md relative overflow-hidden">
        <div className="absolute -right-16 -top-20 w-64 h-64 rounded-full bg-white/5" />
        <div className="relative">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">Money flow</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Live totals from the demo wallet ledger
              </p>
            </div>
            <Link
              to="/admin/wallets"
              className="text-[11px] font-bold text-brand-300 hover:text-brand-200"
            >
              Open wallet ledger →
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mt-5">
            {[
              { label: 'Gross paid sessions', value: finances.grossSessionVolume },
              { label: 'Platform fees (10%)', value: finances.platformFees },
              { label: 'Mentor payouts', value: finances.mentorPayouts },
              { label: 'Wallet float', value: finances.walletBalances },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">{item.label}</p>
                <p className="text-xl font-black mt-1">{formatCurrency(item.value)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-sm font-bold text-slate-900 mb-3">Management console</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {quickActions.map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className="group bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-brand-200 hover:shadow-md transition"
            >
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-lg">
                  {action.icon}
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-800 group-hover:text-brand-700">
                    {action.label}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    {action.description}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">Demo accounts</h2>
        <p className="text-[11px] text-slate-500 mt-1">
          All passwords are <span className="font-mono font-bold">password123</span>.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-[11px]">
          {[
            ['Learner', 'maya.learner@example.com'],
            ['Learner', 'priya.learner@example.com'],
            ['Mentor', 'mentor.demo@womentech.org'],
            ['Mentor', 'feifei@stanford.edu'],
            ['Mentor', 'margaret@apollo.org'],
            ['Admin', 'admin@womentech.org'],
          ].map(([role, email]) => (
            <div key={email} className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2">
              <span className="font-bold text-slate-500 uppercase text-[9px] tracking-wider">{role}</span>
              <span className="font-mono text-slate-700">{email}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
