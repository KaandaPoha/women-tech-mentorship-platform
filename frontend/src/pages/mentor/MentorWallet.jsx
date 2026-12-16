import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { walletApi } from '../../api/wallet.api';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { formatCurrency, TRANSACTION_LABELS, transactionSign } from '../../utils/formatCurrency';
import { formatDateTime } from '../../utils/formatDate';

const MentorWallet = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [message, setMessage] = useState(null);

  const fetchWallet = async () => {
    try {
      const res = await walletApi.getMyWallet();
      if (res.success) setSummary(res.data);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Unable to load your earnings.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  const handleWithdraw = async (event) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setMessage({ type: 'error', text: 'Enter an amount greater than zero.' });
      return;
    }

    setWithdrawing(true);
    setMessage(null);
    try {
      const res = await walletApi.withdraw(value);
      if (res.success) {
        setMessage({ type: 'success', text: res.message });
        setAmount('');
        await fetchWallet();
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Withdrawal failed. Please try again.',
      });
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) return <Loader text="Loading your earnings..." />;
  if (!summary) return <div className="text-center py-16 text-slate-500 text-sm">Earnings unavailable.</div>;

  const { wallet, transactions, mentorStats, weekTotals } = summary;
  const releasedEarnings = transactions.filter(
    (t) => t.type === 'session_earning' && t.status === 'completed'
  );
  const pendingEarnings = transactions.filter(
    (t) => t.type === 'session_earning' && t.status === 'pending'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Earnings & Wallet</h1>
          <p className="text-xs text-slate-500 mt-1">
            Earnings are released to your wallet when a paid session is marked completed.
          </p>
        </div>
        <Link to="/mentor/bookings">
          <Button variant="outline" size="sm">
            Session requests →
          </Button>
        </Link>
      </div>

      {message && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-slate-900 rounded-3xl p-7 text-white shadow-md relative overflow-hidden">
          <div className="absolute -right-10 -top-12 w-52 h-52 rounded-full bg-white/5" />
          <div className="absolute right-24 bottom-0 w-24 h-24 rounded-full bg-white/5" />
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Available to withdraw
          </p>
          <p className="text-5xl font-black tracking-tight mt-2">
            {formatCurrency(wallet.balance, wallet.currency)}
          </p>
          <div className="flex flex-wrap gap-x-8 gap-y-2 mt-6 text-[11px]">
            <div>
              <p className="text-slate-400">Total earned</p>
              <p className="font-bold text-sm">{formatCurrency(wallet.totalEarned, wallet.currency)}</p>
            </div>
            <div>
              <p className="text-slate-400">Withdrawn</p>
              <p className="font-bold text-sm">{formatCurrency(wallet.totalWithdrawn, wallet.currency)}</p>
            </div>
            <div>
              <p className="text-slate-400">Completed sessions</p>
              <p className="font-bold text-sm">{mentorStats?.completedSessions || 0}</p>
            </div>
            <div>
              <p className="text-slate-400">Last 7 days earned</p>
              <p className="font-bold text-sm">{formatCurrency(weekTotals.earned, wallet.currency)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-sm font-bold text-slate-900">Withdraw earnings</h2>
          <p className="text-[11px] text-slate-500 mt-1">
            Demo payout to your bank account — no real transfer.
          </p>

          <form onSubmit={handleWithdraw} className="mt-4 space-y-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
              <input
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full text-sm font-semibold border border-slate-300 rounded-xl pl-7 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder={wallet.balance.toFixed(2)}
              />
            </div>
            <Button type="submit" variant="primary" size="md" className="w-full" loading={withdrawing}>
              Withdraw (demo)
            </Button>
            <button
              type="button"
              onClick={() => setAmount(wallet.balance.toFixed(2))}
              className="w-full text-[11px] font-bold text-brand-600 hover:text-brand-700"
            >
              Withdraw full balance
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-100 text-[10px] text-slate-400 leading-relaxed">
            A 10% platform fee is applied to each paid session. Free sessions do not earn wallet
            credit but still issue certificates.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Paid sessions', value: mentorStats?.paidSessions || 0 },
          { label: 'Released earnings', value: releasedEarnings.length },
          { label: 'Pending (booked)', value: formatCurrency(pendingEarnings.reduce((s, t) => s + t.amount, 0), wallet.currency) },
          { label: 'Total transactions', value: transactions.length },
        ].map((stat) => (
          <div key={stat.label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">{stat.label}</p>
            <p className="text-lg font-black text-slate-900 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Earnings ledger</h2>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
            {transactions.length} records
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No earnings yet. Complete your first paid session to see it here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider">
                <tr>
                  <th className="text-left font-bold px-6 py-3">Type</th>
                  <th className="text-left font-bold px-3 py-3">Description</th>
                  <th className="text-left font-bold px-3 py-3">Date</th>
                  <th className="text-left font-bold px-3 py-3">Status</th>
                  <th className="text-right font-bold px-6 py-3">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((txn) => (
                  <tr key={txn._id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3 font-semibold text-slate-700 whitespace-nowrap">
                      {TRANSACTION_LABELS[txn.type] || txn.type}
                    </td>
                    <td className="px-3 py-3 text-slate-600 max-w-[280px] truncate">{txn.description}</td>
                    <td className="px-3 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(txn.createdAt)}</td>
                    <td className="px-3 py-3">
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
                    <td className="px-6 py-3 text-right font-black whitespace-nowrap text-emerald-600">
                      +{formatCurrency(txn.amount, txn.currency)}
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

export default MentorWallet;
