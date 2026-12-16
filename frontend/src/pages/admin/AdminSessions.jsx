import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/admin.api';
import { bookingApi } from '../../api/booking.api';
import Button from '../../components/common/Button';
import Pagination from '../../components/common/Pagination';
import Loader from '../../components/common/Loader';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate, formatTime } from '../../utils/formatDate';

const STATUS_FILTERS = ['', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected'];

const statusStyle = (status) => {
  switch (status) {
    case 'confirmed':
      return 'bg-emerald-50 text-emerald-700';
    case 'pending':
      return 'bg-amber-50 text-amber-700';
    case 'completed':
      return 'bg-blue-50 text-blue-700';
    case 'rejected':
    case 'cancelled':
      return 'bg-rose-50 text-rose-700';
    default:
      return 'bg-slate-100 text-slate-600';
  }
};

const paymentStyle = (paymentStatus) => {
  switch (paymentStatus) {
    case 'paid':
      return 'bg-emerald-50 text-emerald-700';
    case 'refunded':
      return 'bg-rose-50 text-rose-700';
    default:
      return 'bg-slate-100 text-slate-600';
  }
};

const AdminSessions = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionId, setActionId] = useState(null);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAllBookings({
        page: currentPage,
        limit: 10,
        status: status || undefined,
      });
      if (res.success) {
        setBookings(res.data || []);
        setTotalPages(res.pagination?.pages || 1);
        setTotal(res.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Error fetching sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, currentPage]);

  const handleStatusChange = async (booking, nextStatus) => {
    const label =
      nextStatus === 'confirmed' ? 'confirm this request' : 'mark this session as completed';
    if (!window.confirm(`Are you sure you want to ${label}?`)) return;

    setActionId(booking._id);
    try {
      const res = await bookingApi.updateStatus(booking._id, { status: nextStatus });
      if (res.success) {
        await fetchBookings();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Status update failed');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">All Sessions</h1>
        <p className="text-xs text-slate-500 mt-1">
          Every mentorship session across the platform — requests, approvals, completions and
          payments.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter || 'all'}
            type="button"
            onClick={() => {
              setStatus(filter);
              setCurrentPage(1);
            }}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl capitalize transition ${
              status === filter
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {filter || 'All'}
          </button>
        ))}
        <span className="ml-auto text-[11px] font-semibold text-slate-500 self-center">
          {total} session{total === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <Loader text="Loading all sessions..." />
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          No sessions match this filter.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Mentor</th>
                  <th className="px-4 py-3">Session</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {bookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-slate-50/50 align-top">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900">
                        {booking.learner?.firstName} {booking.learner?.lastName}
                      </div>
                      <div className="text-slate-400 text-[11px]">{booking.learner?.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900">
                        {booking.mentor?.firstName} {booking.mentor?.lastName}
                      </div>
                      <div className="text-slate-400 text-[11px]">{booking.mentor?.email}</div>
                    </td>
                    <td className="px-4 py-3.5 max-w-[220px]">
                      <div className="font-semibold text-slate-800 line-clamp-2">{booking.topic}</div>
                      <div className="text-slate-400 text-[11px] mt-0.5">
                        {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                      {formatDate(booking.date)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-slate-800">
                        {booking.amount > 0 ? formatCurrency(booking.amount, booking.currency) : 'Free'}
                      </div>
                      <span
                        className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${paymentStyle(
                          booking.paymentStatus
                        )}`}
                      >
                        {booking.paymentStatus || 'free'}
                      </span>
                      {booking.paymentStatus === 'paid' && (
                        <div className="text-[10px] text-slate-400 mt-1">
                          fee {formatCurrency(booking.platformFee)} · mentor{' '}
                          {formatCurrency(booking.mentorEarning)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${statusStyle(
                          booking.status
                        )}`}
                      >
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {booking.status === 'pending' && (
                        <Button
                          variant="outline"
                          size="sm"
                          loading={actionId === booking._id}
                          onClick={() => handleStatusChange(booking, 'confirmed')}
                        >
                          Confirm
                        </Button>
                      )}
                      {booking.status === 'confirmed' && (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={actionId === booking._id}
                          onClick={() => handleStatusChange(booking, 'completed')}
                        >
                          Mark completed
                        </Button>
                      )}
                      {booking.status === 'completed' && (
                        <span className="text-[10px] font-bold text-emerald-600">
                          ✓ Certificate issued
                        </span>
                      )}
                      {(booking.status === 'cancelled' || booking.status === 'rejected') && (
                        <span className="text-[10px] text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => setCurrentPage(page)}
          />
        </div>
      )}
    </div>
  );
};

export default AdminSessions;
