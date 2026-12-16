import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/admin.api';
import Loader from '../../components/common/Loader';
import { formatCurrency, TRANSACTION_LABELS, transactionSign } from '../../utils/formatCurrency';
import { formatDateTime } from '../../utils/formatDate';
import { Link } from 'react-router-dom';

const ROLE_FILTERS = [
  { label: 'All accounts', value: '' },
  { label: 'Learners', value: 'learner' },
  { label: 'Mentors', value: 'mentor' },
  { label: 'Admins', value: 'admin' },
];

const AdminWallets = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    const fetchWallets = async () => {
      try {
        const res = await adminApi.getWallets();
        if (res.success) setData(res.data);
      } catch (err) {
        console.error('Error fetching wallets:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchWallets();
  }, []);

  if (loading) return <Loader text="Loading wallet ledger..." />;
  if (!data) return <div className="text-center py-16 text-slate-500 text-sm">Wallet data unavailable.</div>;

  const { wallets, summary, recentTransactions } = data;
  const filteredWallets = roleFilter
    ? wallets.filter((wallet) => wallet.user?.role === roleFilter)
    : wallets;

  const cards = [
    { label: 'Wallet float (held)', value: formatCurrency(summary.totalBalance) },
    { label: 'Total top-ups', value: formatCurrency(summary.totalDeposited) },
    { label: 'Mentor earnings released', value: formatCurrency(summary.totalEarned) },
    { label: 'Learner spend on sessions', value: formatCurrency(summary.totalSpent) },
    { label: 'Total withdrawn', value: formatCurrency(summary.totalWithdrawn) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Wallet Ledger</h1>
          <p className="text-xs text-slate-500 mt-1">
            Platform-wide wallet balances, top-ups, session payments and mentor payouts.
          </p>
        </div>
        <Link to="/admin/sessions" className="text-xs font-bold text-brand-600 hover:text-brand-700">
          View paid sessions →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">{card.label}</p>
            <p className="text-lg font-black text-slate-900 mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {ROLE_FILTERS.map((filter) => (
          <button
            key={filter.value || 'all'}
            type="button"
            onClick={() => setRoleFilter(filter.value)}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl transition ${
              roleFilter === filter.value
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {filter.label}
          </button>
        ))}
        <span className="ml-auto text-[11px] font-semibold text-slate-500 self-center">
          {filteredWallets.length} wallets
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-right">Top-ups</th>
                <th className="px-4 py-3 text-right">Spent</th>
                <th className="px-4 py-3 text-right">Earned</th>
                <th className="px-4 py-3 text-right">Withdrawn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredWallets.map((wallet) => (
                <tr key={wallet._id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3.5">
                    <div className="font-bold text-slate-900">
                      {wallet.user?.firstName} {wallet.user?.lastName}
                    </div>
                    <div className="text-slate-400 text-[11px]">{wallet.user?.email}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="uppercase font-bold text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {wallet.user?.role || 'user'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right font-black text-slate-900">
                    {formatCurrency(wallet.balance, wallet.currency)}
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-600">
                    {formatCurrency(wallet.totalDeposited, wallet.currency)}
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-600">
                    {formatCurrency(wallet.totalSpent, wallet.currency)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold text-emerald-600">
                    {formatCurrency(wallet.totalEarned, wallet.currency)}
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-600">
                    {formatCurrency(wallet.totalWithdrawn, wallet.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Recent transactions (platform-wide)</h2>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
            last {recentTransactions.length}
          </span>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">No transactions yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {recentTransactions.map((txn) => (
                  <tr key={txn._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-slate-800">
                        {txn.user?.firstName} {txn.user?.lastName}
                      </div>
                      <div className="text-[10px] uppercase font-bold text-slate-400">
                        {txn.user?.role}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-semibold">
                      {TRANSACTION_LABELS[txn.type] || txn.type}
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-[260px] truncate">
                      {txn.description}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {formatDateTime(txn.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          txn.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : txn.status === 'pending'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {txn.status}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-black whitespace-nowrap ${
                        transactionSign(txn.type) === '+' ? 'text-emerald-600' : 'text-slate-800'
                      }`}
                    >
                      {transactionSign(txn.type)}
                      {formatCurrency(txn.amount, txn.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminWallets;
