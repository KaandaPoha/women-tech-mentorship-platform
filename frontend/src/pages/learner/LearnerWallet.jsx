import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { walletApi } from '../../api/wallet.api';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { formatCurrency, TRANSACTION_LABELS, transactionSign } from '../../utils/formatCurrency';
import { formatDateTime } from '../../utils/formatDate';

const QUICK_AMOUNTS = [25, 50, 100];

const LearnerWallet = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('50');
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState(null);

  const fetchWallet = async () => {
    try {
      const res = await walletApi.getMyWallet();
      if (res.success) setSummary(res.data);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Unable to load your wallet.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  const handleAddMoney = async (event) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setMessage({ type: 'error', text: 'Enter an amount greater than zero.' });
      return;
    }

    setAdding(true);
    setMessage(null);
    try {
      const res = await walletApi.addMoney(value);
      if (res.success) {
        setMessage({ type: 'success', text: res.message });
        await fetchWallet();
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Top-up failed. Please try again.',
      });
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <Loader text="Loading your wallet..." />;
  if (!summary) return <div className="text-center py-16 text-slate-500 text-sm">Wallet unavailable.</div>;

  const { wallet, transactions, weekTotals } = summary;
  const payments = transactions.filter((t) => t.type === 'session_payment');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Wallet</h1>
          <p className="text-xs text-slate-500 mt-1">
            Session fees are paid from this balance. This is a demo wallet — no real charges.
          </p>
        </div>
        <Link to="/mentors">
          <Button variant="outline" size="sm">
            Book a session →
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
        <div className="lg:col-span-2 bg-gradient-to-br from-brand-700 via-brand-600 to-rose-500 rounded-3xl p-7 text-white shadow-md relative overflow-hidden">
          <div className="absolute -right-8 -top-10 w-48 h-48 rounded-full bg-white/10" />
          <div className="absolute right-16 bottom-0 w-24 h-24 rounded-full bg-white/10" />
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-pink-100">
            Available balance
          </p>
          <p className="text-5xl font-black tracking-tight mt-2">
            {formatCurrency(wallet.balance, wallet.currency)}
          </p>
          <div className="flex flex-wrap gap-x-8 gap-y-2 mt-6 text-[11px]">
            <div>
              <p className="text-pink-100">Total added</p>
              <p className="font-bold text-sm">{formatCurrency(wallet.totalDeposited, wallet.currency)}</p>
            </div>
            <div>
              <p className="text-pink-100">Spent on sessions</p>
              <p className="font-bold text-sm">{formatCurrency(wallet.totalSpent, wallet.currency)}</p>
            </div>
            <div>
              <p className="text-pink-100">Paid sessions</p>
              <p className="font-bold text-sm">{payments.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-sm font-bold text-slate-900">Add money</h2>
          <p className="text-[11px] text-slate-500 mt-1">
            Demo top-up — instantly credited to your wallet.
          </p>

          <div className="flex gap-2 mt-4">
            {QUICK_AMOUNTS.map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => setAmount(String(quick))}
                className={`flex-1 text-xs font-bold py-2 rounded-xl border transition ${
                  amount === String(quick)
                    ? 'bg-brand-50 border-brand-300 text-brand-700'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-brand-200'
                }`}
              >
                ${quick}
              </button>
            ))}
          </div>

          <form onSubmit={handleAddMoney} className="mt-3 space-y-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
              <input
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full text-sm font-semibold border border-slate-300 rounded-xl pl-7 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="50.00"
              />
            </div>
            <Button type="submit" variant="primary" size="md" className="w-full" loading={adding}>
              Add money (demo)
            </Button>
          </form>

          <p className="text-[10px] text-slate-400 mt-3 leading-relaxed">
            Fees are reserved when a request is placed and refunded automatically if the mentor
            declines or the session is cancelled.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Last 7 days added', value: formatCurrency(weekTotals.deposits, wallet.currency) },
          { label: 'Last 7 days spent', value: formatCurrency(weekTotals.spent, wallet.currency) },
          { label: 'Refunds', value: formatCurrency(transactions.filter((t) => t.type === 'refund').reduce((s, t) => s + t.amount, 0), wallet.currency) },
          { label: 'Currency', value: wallet.currency },
        ].map((stat) => (
          <div key={stat.label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">{stat.label}</p>
            <p className="text-lg font-black text-slate-900 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Transaction history</h2>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
            {transactions.length} records
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No transactions yet. Add money or book a session to get started.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider">
                <tr>
                  <th className="text-left font-bold px-6 py-3">Type</th>
                  <th className="text-left font-bold px-3 py-3">Description</th>
                  <th className="text-left font-bold px-3 py-3">Date</th>
                  <th className="text-right font-bold px-6 py-3">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((txn) => (
                  <tr key={txn._id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3 font-semibold text-slate-700 whitespace-nowrap">
                      {TRANSACTION_LABELS[txn.type] || txn.type}
                      {txn.status === 'pending' && (
                        <span className="ml-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">
                          pending
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600 max-w-[280px] truncate">{txn.description}</td>
                    <td className="px-3 py-3 text-slate-500 whitespace-nowrap">{formatDateTime(txn.createdAt)}</td>
                    <td
                      className={`px-6 py-3 text-right font-black whitespace-nowrap ${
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

export default LearnerWallet;
