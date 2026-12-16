import React, { useState, useEffect } from 'react';
import { bookingApi } from '../../api/booking.api';
import BookingRequestList from '../../components/booking/BookingRequestList';
import Loader from '../../components/common/Loader';

const BookingRequests = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [notice, setNotice] = useState('');

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await bookingApi.getMyBookings(selectedStatus ? { status: selectedStatus } : {});
      if (res.success) {
        setBookings(res.data || []);
      }
    } catch (err) {
      console.error('Error fetching booking requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [selectedStatus]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleUpdateStatus = async (bookingId, newStatus) => {
    const res = await bookingApi.updateStatus(bookingId, { status: newStatus });
    if (!res.success) {
      throw new Error(res.message || 'Failed to update booking status');
    }
    setNotice(res.message || 'Booking updated');
    await fetchBookings();
    return res;
  };

  const tabs = [
    { label: 'All Requests', value: '' },
    { label: 'Pending', value: 'pending' },
    { label: 'Confirmed', value: 'confirmed' },
    { label: 'Completed', value: 'completed' },
    { label: 'Declined/Cancelled', value: 'rejected' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mentorship Session Requests</h1>
        <p className="text-xs text-slate-500 mt-1">
          Review, approve, or reschedule 1-on-1 mentorship bookings from mentees.
        </p>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-3">
          <span>✓ {notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-emerald-600 hover:text-emerald-800 font-black"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      <div className="flex border-b border-slate-200 space-x-2">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setSelectedStatus(tab.value)}
            className={`pb-3 px-3 text-xs font-bold transition border-b-2 ${
              selectedStatus === tab.value
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Loader text="Loading session requests..." />
      ) : (
        <BookingRequestList
          bookings={bookings}
          onUpdateStatus={handleUpdateStatus}
          isMentor={true}
          emptyText="No session requests in this category."
        />
      )}
    </div>
  );
};

export default BookingRequests;
