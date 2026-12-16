import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { bookingApi } from '../../api/booking.api';
import { mentorApi } from '../../api/mentor.api';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatDate';

const LearnerDashboard = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [recommendedMentors, setRecommendedMentors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const bookingsRes = await bookingApi.getMyBookings();
        if (bookingsRes.success) {
          setBookings(bookingsRes.data || []);
        }

        try {
          const recRes = await mentorApi.getRecommendations({ top_n: 3 });
          if (recRes.success && recRes.data?.recommendations?.length > 0) {
            setRecommendedMentors(recRes.data.recommendations);
          } else {
            const featured = await mentorApi.getFeaturedMentors();
            if (featured.success) setRecommendedMentors(featured.data || []);
          }
        } catch {
          const featured = await mentorApi.getFeaturedMentors();
          if (featured.success) setRecommendedMentors(featured.data || []);
        }
      } catch (err) {
        console.error('Error fetching learner dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) return <Loader text="Loading your dashboard..." />;

  const upcomingBookings = bookings.filter(
    (b) => b.status === 'confirmed' || b.status === 'pending'
  );
  const completedBookings = bookings.filter((b) => b.status === 'completed');

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-brand-600 via-rose-500 to-indigo-600 rounded-3xl p-8 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider mb-2">
            EmpowerHer Learner Hub
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.firstName || 'Learner'}! ✨
          </h1>
          <p className="mt-2 text-sm text-pink-100 max-w-xl leading-relaxed">
            Track your mentorship sessions, discover senior tech leaders, and build your engineering career with confidence.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/mentors">
              <Button variant="secondary" size="sm" className="bg-white text-brand-700 hover:bg-pink-50">
                Explore Mentors 🚀
              </Button>
            </Link>
            <Link to="/learner/profile">
              <Button variant="outline" size="sm" className="text-white border-white/50 hover:bg-white/10">
                Update Skills & Goals 🎯
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <span className="text-2xl">📅</span>
          <p className="text-2xl font-black text-slate-900 mt-2">{upcomingBookings.length}</p>
          <p className="text-xs font-semibold text-slate-500">Upcoming Sessions</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <span className="text-2xl">🎓</span>
          <p className="text-2xl font-black text-slate-900 mt-2">{completedBookings.length}</p>
          <p className="text-xs font-semibold text-slate-500">Completed Sessions</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <span className="text-2xl">🎯</span>
          <p className="text-2xl font-black text-slate-900 mt-2">{user?.interests?.length || 3}</p>
          <p className="text-xs font-semibold text-slate-500">Target Interests</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <span className="text-2xl">⚡</span>
          <p className="text-2xl font-black text-slate-900 mt-2">{user?.skills?.length || 2}</p>
          <p className="text-xs font-semibold text-slate-500">Logged Skills</p>
        </div>
      </div>

      {/* Upcoming Mentorship Sessions */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Upcoming Mentorship Sessions</h2>
          <Link to="/learner/bookings" className="text-xs font-bold text-brand-600 hover:text-brand-700">
            View All ({bookings.length}) →
          </Link>
        </div>

        {upcomingBookings.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-xs text-slate-500 mb-3">No upcoming sessions booked yet.</p>
            <Link to="/mentors">
              <Button variant="primary" size="sm">
                Find and Book a Mentor
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {upcomingBookings.slice(0, 3).map((booking) => {
              const mentorName = booking.mentor
                ? `${booking.mentor.firstName} ${booking.mentor.lastName}`
                : 'Mentor';
              return (
                <div key={booking._id} className="py-3.5 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-sm">
                      {mentorName[0]}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">{mentorName}</h4>
                      <p className="text-xs text-slate-500">{booking.topic}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-700">{formatDate(booking.date)}</p>
                    <span className="text-xs uppercase font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                      {booking.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recommended Mentors Preview */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recommended Mentors for You</h2>
            <p className="text-xs text-slate-500">Based on popular skill tracks and community ratings</p>
          </div>
          <Link to="/mentors" className="text-xs font-bold text-brand-600 hover:text-brand-700">
            Explore All Mentors →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {recommendedMentors.slice(0, 3).map((mentor, idx) => {
            const mUser = mentor.user || {};
            const name = mentor.name || `${mUser.firstName || ''} ${mUser.lastName || ''}`.trim() || 'Tech Mentor';
            const title = mentor.job_title || mentor.headline || mentor.jobTitle || 'Senior Software Engineer';
            const mentorKey = mentor._id || mentor.mentor_id || idx;

            return (
              <div key={mentorKey} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900">{name}</h4>
                    {mentor.similarity_score !== undefined && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-brand-50 text-brand-700" title={`Raw cosine similarity: ${mentor.similarity_score}`}>
                        Similarity Score: {(mentor.similarity_score * 100).toFixed(1)}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{title}</p>
                  {mentor.explanation ? (
                    <p className="text-[11px] text-slate-600 line-clamp-2 mt-2 italic">
                      "{mentor.explanation}"
                    </p>
                  ) : (
                    <div className="flex items-center space-x-1 mt-2 text-xs">
                      <span className="text-amber-500 font-bold">★ {mentor.averageRating?.toFixed(1) || '5.0'}</span>
                      <span className="text-slate-400">({mentor.totalReviews || 0})</span>
                    </div>
                  )}
                </div>
                <Link to={mentor._id ? `/mentors/${mentor._id}` : '/mentors'} className="mt-4">
                  <Button variant="secondary" size="sm" className="w-full">
                    View Mentor Profile
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LearnerDashboard;
