import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mentorApi } from '../../api/mentor.api';
import { bookingApi } from '../../api/booking.api';
import { messageApi } from '../../api/message.api';
import { useAuth } from '../../hooks/useAuth';
import SlotPicker from '../../components/booking/SlotPicker';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import { DAYS_OF_WEEK } from '../../utils/constants';

const MentorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [mentorData, setMentorData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() + 1);
    return today.toISOString().split('T')[0];
  });
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingTopic, setBookingTopic] = useState('');
  const [bookingMessage, setBookingMessage] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [messagingMentor, setMessagingMentor] = useState(false);

  useEffect(() => {
    const fetchMentor = async () => {
      try {
        const res = await mentorApi.getMentorById(id);
        if (res.success) {
          setMentorData(res.data);
        }
      } catch (err) {
        console.error('Error fetching mentor details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMentor();
  }, [id]);

  useEffect(() => {
    const fetchSlots = async () => {
      if (!mentorData?.profile?.user?._id) return;
      setLoadingSlots(true);
      try {
        const res = await bookingApi.getMentorAvailability(
          mentorData.profile.user._id,
          selectedDate
        );
        if (res.success) {
          setAvailableSlots(res.data.slots || []);
        }
      } catch (err) {
        console.error('Error fetching slots:', err);
      } finally {
        setLoadingSlots(false);
      }
    };

    fetchSlots();
  }, [mentorData, selectedDate]);

  const handleOpenBooking = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!selectedSlot) {
      alert('Please select an available time slot first.');
      return;
    }
    setBookingModalOpen(true);
  };

  const handleMessageMentor = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (user?.role !== 'learner') {
      alert('Sign in with a learner account to message this mentor.');
      return;
    }

    setMessagingMentor(true);
    try {
      const res = await messageApi.startConversation({ mentorId: mentorData.profile.user._id });
      if (res.success) {
        navigate(`/learner/messages?c=${res.data.id}`);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not start the conversation.');
    } finally {
      setMessagingMentor(false);
    }
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!bookingTopic.trim()) {
      alert('Please provide a session topic');
      return;
    }

    setSubmittingBooking(true);
    try {
      const res = await bookingApi.createBooking({
        mentorId: mentorData.profile.user._id,
        date: selectedDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        topic: bookingTopic,
        message: bookingMessage,
      });

      if (res.success) {
        setBookingSuccess(true);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit booking request');
    } finally {
      setSubmittingBooking(false);
    }
  };

  if (loading) return <Loader fullScreen />;
  if (!mentorData || !mentorData.profile) {
    return <div className="text-center py-20 text-slate-500">Mentor not found.</div>;
  }

  const { profile, availability = [], reviews = [] } = mentorData;
  const mentorUser = profile.user || {};
  const fullName = `${mentorUser.firstName || ''} ${mentorUser.lastName || ''}`.trim();
  const avatar = mentorUser.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=fce7f3&color=be185d`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Profile Details */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
              <img
                src={avatar}
                alt={fullName}
                className="w-24 h-24 rounded-3xl object-cover border-2 border-slate-100 shadow-md"
              />
              <div>
                <h1 className="text-2xl font-black text-slate-900">{fullName}</h1>
                <p className="text-sm font-semibold text-slate-600 mt-0.5">
                  {profile.jobTitle ? `${profile.jobTitle} • ${profile.company}` : profile.headline}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                  <span className="text-amber-500 font-bold">★ {profile.averageRating?.toFixed(1) || '5.0'}</span>
                  <span className="text-slate-400">({profile.totalReviews || 0} reviews)</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-600 font-semibold">{profile.yearsOfExperience}+ Years Experience</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-emerald-600 font-semibold">{profile.totalSessions || 0} Sessions Given</span>
                  {profile.linkedIn && (
                    <>
                      <span className="text-slate-300">•</span>
                      <a
                        href={profile.linkedIn}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-brand-600 hover:underline"
                      >
                        LinkedIn ↗
                      </a>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-slate-100 pt-6">
              <h3 className="text-xs uppercase font-extrabold text-slate-400 tracking-wider mb-2">
                About Me
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {profile.about || mentorUser.bio || 'Experienced engineering leader dedicated to mentoring women in technology.'}
              </p>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="text-xs uppercase font-extrabold text-slate-400 tracking-wider mb-3">
                Core Expertise & Domains
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.expertise?.map((exp, idx) => (
                  <span key={idx} className="text-xs font-bold px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-100">
                    {exp}
                  </span>
                ))}
                {profile.domains?.map((dom, idx) => (
                  <span key={idx} className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-100">
                    {dom}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="text-xs uppercase font-extrabold text-slate-400 tracking-wider mb-3">
                Technical Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.skills?.map((skill, idx) => (
                  <span key={idx} className="text-xs font-medium px-3 py-1 rounded-lg bg-slate-100 text-slate-700">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Reviews section */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Mentees Reviews</h3>
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-400">No public reviews submitted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <div key={rev._id} className="py-4 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{rev.learner?.firstName || 'Learner'}</span>
                      <span className="text-amber-500 font-bold">★ {rev.rating}</span>
                    </div>
                    <p className="text-xs text-slate-600 italic">"{rev.comment}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Booking widget */}
        <aside className="lg:col-span-1">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-md sticky top-24 space-y-5">
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-xs text-slate-400 font-semibold uppercase">Rate</span>
                <p className="text-2xl font-black text-slate-900">
                  {profile.hourlyRate === 0 ? 'Free' : `$${profile.hourlyRate}/hr`}
                </p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                Accepting Mentees
              </span>
            </div>

            {availability.length > 0 && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 space-y-1">
                <p className="font-bold text-slate-700">Weekly Availability Windows:</p>
                {availability.map((a) => (
                  <p key={a._id}>
                    {DAYS_OF_WEEK[a.dayOfWeek]}: <span className="font-mono">{a.startTime} - {a.endTime}</span>
                  </p>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Select Date
              </label>
              <input
                type="date"
                value={selectedDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setSelectedSlot(null);
                }}
                className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2.5 bg-white text-slate-800 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Available Time Slots
              </label>
              <SlotPicker
                slots={availableSlots}
                selectedSlot={selectedSlot}
                onSelectSlot={(slot) => setSelectedSlot(slot)}
                loading={loadingSlots}
              />
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full shadow-md shadow-brand-500/20"
              onClick={handleOpenBooking}
              disabled={!selectedSlot}
            >
              {selectedSlot ? `Book for ${selectedSlot.startTime}` : 'Select a Slot'}
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={handleMessageMentor}
              loading={messagingMentor}
            >
              💬 Message {mentorUser.firstName || 'Mentor'}
            </Button>

            <p className="text-[10px] text-slate-400 text-center leading-relaxed">
              Session fees are paid from your wallet and refunded automatically if the mentor
              declines or you cancel.
            </p>
          </div>
        </aside>
      </div>

      {/* Booking confirmation modal */}
      <Modal
        isOpen={bookingModalOpen}
        onClose={() => { setBookingModalOpen(false); setBookingSuccess(false); }}
        title="Schedule Mentorship Session"
      >
        {bookingSuccess ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto">
              ✓
            </div>
            <h4 className="text-lg font-bold text-slate-900">Booking Request Sent!</h4>
            <p className="text-xs text-slate-600 max-w-sm mx-auto">
              Your request has been delivered to {fullName}. The session fee has been reserved
              from your wallet and will be refunded automatically if the mentor declines.
            </p>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setBookingModalOpen(false);
                navigate('/learner/bookings');
              }}
            >
              Go to My Bookings
            </Button>
          </div>
        ) : (
          <form onSubmit={handleConfirmBooking} className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 text-slate-700">
              <p><strong>Mentor:</strong> {fullName}</p>
              <p><strong>Date:</strong> {selectedDate}</p>
              <p><strong>Time:</strong> {selectedSlot?.startTime} - {selectedSlot?.endTime}</p>
              <p>
                <strong>Fee:</strong>{' '}
                {profile.hourlyRate > 0
                  ? `$${profile.hourlyRate} (charged from your wallet)`
                  : 'Free'}
              </p>
            </div>

            <Input
              id="bookingTopic"
              label="Session Goal / Topic"
              required
              value={bookingTopic}
              onChange={(e) => setBookingTopic(e.target.value)}
              placeholder="e.g. Career transition to ML, code review, mock interview"
            />

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Message / Notes for Mentor
              </label>
              <textarea
                value={bookingMessage}
                onChange={(e) => setBookingMessage(e.target.value)}
                placeholder="Share your current challenges or specific questions you'd like to discuss..."
                rows={4}
                className="w-full text-xs border border-slate-300 rounded-xl p-3 focus:ring-brand-500"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
              <Button variant="ghost" size="md" onClick={() => setBookingModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="md" loading={submittingBooking}>
                Confirm Booking Request
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default MentorDetails;
