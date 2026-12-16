import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { mentorApi } from '../../api/mentor.api';
import { bookingApi } from '../../api/booking.api';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import BookingCard from '../../components/booking/BookingCard';

const MentorDashboard = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const fetchMentorData = async () => {
    try {
      const [profileRes, statsRes, bookingsRes] = await Promise.all([
        mentorApi.getMyMentorProfile(),
        mentorApi.getMentorStats(),
        bookingApi.getMyBookings(),
      ]);

      if (profileRes.success) setProfile(profileRes.data);
      if (statsRes.success) setStats(statsRes.data);
      if (bookingsRes.success) setBookings(bookingsRes.data || []);
    } catch (err) {
      console.error('Error fetching mentor dashboard:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentorData().catch(() => {});
  }, []);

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
    await fetchMentorData().catch(() => {});
    return res;
  };

  if (loading) return <Loader text="Loading your mentor portal..." />;

  const pendingRequests = bookings.filter((b) => b.status === 'pending');
  const confirmedSessions = bookings.filter((b) => b.status === 'confirmed');
  const approvalStatus = profile?.approvalStatus || (profile?.isApproved ? 'approved' : 'pending');

  return (
    <div className="space-y-8">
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
      {approvalStatus !== 'approved' && (
        <div
          className={`p-4 rounded-2xl border text-xs font-medium flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
            approvalStatus === 'rejected'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          <div>
            <p className="font-bold">
              {approvalStatus === 'rejected'
                ? 'Mentor Application Rejected'
                : 'Profile Pending Administrator Approval'}
            </p>
            <p className="mt-0.5">
              {approvalStatus === 'rejected'
                ? profile?.rejectionReason || 'Please update your mentor profile details and contact an administrator.'
                : 'Your profile is saved. Once approved by an administrator, learners can discover you and receive AI recommendations for your profile.'}
            </p>
          </div>
          <Link to="/mentor/profile">
            <Button variant="secondary" size="sm">
              Edit Mentor Profile
            </Button>
          </Link>
        </div>
      )}
      {/* Mentor Welcome Banner */}
      <div className="bg-gradient-to-r from-brand-700 via-purple-700 to-indigo-800 rounded-3xl p-8 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider mb-2">
            EmpowerHer Mentor Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.firstName || 'Mentor'}! 🌟
          </h1>
          <p className="mt-2 text-sm text-purple-100 max-w-xl leading-relaxed">
            Thank you for paying it forward and empowering aspiring women in technology. Manage your session requests, set your calendar, and guide the next generation.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/mentor/bookings">
              <Button variant="secondary" size="sm" className="bg-white text-brand-700 hover:bg-purple-50">
                Review Requests ({pendingRequests.length}) 📥
              </Button>
            </Link>
            <Link to="/mentor/availability">
              <Button variant="outline" size="sm" className="text-white border-white/50 hover:bg-white/10">
                Manage Schedule 📅
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <span className="text-2xl">⏳</span>
          <p className="text-2xl font-black text-brand-600 mt-2">{pendingRequests.length}</p>
          <p className="text-xs font-semibold text-slate-500">Pending Requests</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <span className="text-2xl">🤝</span>
          <p className="text-2xl font-black text-slate-900 mt-2">{profile?.totalSessions || 0}</p>
          <p className="text-xs font-semibold text-slate-500">Sessions Completed</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <span className="text-2xl">⭐</span>
          <p className="text-2xl font-black text-amber-500 mt-2">
            ★ {profile?.averageRating ? profile.averageRating.toFixed(1) : '5.0'}
          </p>
          <p className="text-xs font-semibold text-slate-500">Rating ({profile?.totalReviews || 0} reviews)</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <span className="text-2xl">💼</span>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {profile?.hourlyRate === 0 ? 'Free' : `$${profile?.hourlyRate}/h`}
          </p>
          <p className="text-xs font-semibold text-slate-500">Hourly Rate</p>
        </div>
      </div>

      {/* Pending Session Requests */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">New Session Requests</h2>
            <p className="text-xs text-slate-500">Mentees waiting for your response</p>
          </div>
          <Link to="/mentor/bookings" className="text-xs font-bold text-brand-600 hover:text-brand-700">
            View All Requests →
          </Link>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-xs text-slate-500">No pending session requests at this time. All caught up!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingRequests.slice(0, 2).map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                onUpdateStatus={handleUpdateStatus}
                isMentor={true}
              />
            ))}
          </div>
        )}
      </div>

      {/* Upcoming Confirmed Sessions */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Confirmed Upcoming Sessions</h2>
        {confirmedSessions.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No confirmed upcoming sessions scheduled.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {confirmedSessions.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                onUpdateStatus={handleUpdateStatus}
                isMentor={true}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MentorDashboard;
