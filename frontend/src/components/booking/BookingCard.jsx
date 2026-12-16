import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatDate, formatTime } from '../../utils/formatDate';
import { formatCurrency } from '../../utils/formatCurrency';
import { messageApi } from '../../api/message.api';
import { useAuth } from '../../hooks/useAuth';
import Button from '../common/Button';

const idOf = (value) => String(value?._id || value || '');

const BookingCard = ({ booking, onUpdateStatus, isMentor = false }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [messaging, setMessaging] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState('');

  const mentorId = idOf(booking.mentor);
  const learnerId = idOf(booking.learner);
  const viewerId = idOf(user?.id || user?._id);

  // Derive permissions from the real account + booking ids instead of trusting a page prop,
  // so the booking's own mentor always sees working Accept / Decline / Complete actions.
  const viewerIsMentor = viewerId && mentorId ? viewerId === mentorId : isMentor;
  const viewerIsAdmin = user?.role === 'admin';
  const viewerIsLearner = viewerId && learnerId ? viewerId === learnerId : !isMentor;
  const canManage = viewerIsMentor || viewerIsAdmin;

  const otherParty = viewerIsMentor ? booking.learner : booking.mentor;
  const otherName = otherParty ? `${otherParty.firstName} ${otherParty.lastName}` : 'User';

  const statusColors = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    completed: 'bg-blue-50 text-blue-700 border-blue-200',
    cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  const handleAction = async (nextStatus) => {
    if (updating) return;
    setUpdating(true);
    setActionError('');
    try {
      await onUpdateStatus(booking._id, nextStatus);
    } catch (err) {
      setActionError(
        err.response?.data?.message || err.message || 'Could not update this request. Please try again.'
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleMessage = async () => {
    if (!otherParty?._id) return;
    setMessaging(true);
    try {
      const res = viewerIsMentor
        ? await messageApi.startConversation({ learnerId: otherParty._id })
        : await messageApi.startConversation({ mentorId: otherParty._id });
      if (res.success) {
        navigate(`${viewerIsMentor ? '/mentor' : '/learner'}/messages?c=${res.data.id}`);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not open the conversation.');
    } finally {
      setMessaging(false);
    }
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase">
              {viewerIsMentor ? 'Learner' : 'Mentor'}
            </span>
            <h4 className="font-bold text-slate-900 text-base">{otherName}</h4>
          </div>
          <span className={`text-xs uppercase font-extrabold px-2.5 py-1 rounded-full border ${statusColors[booking.status] || statusColors.pending}`}>
            {booking.status}
          </span>
        </div>

        <div className="mt-3 text-xs text-slate-600 space-y-1">
          <p><strong className="text-slate-800">Topic:</strong> {booking.topic}</p>
          <p><strong className="text-slate-800">Date:</strong> {formatDate(booking.date)}</p>
          <p>
            <strong className="text-slate-800">Time:</strong> {formatTime(booking.startTime)} -{' '}
            {formatTime(booking.endTime)}
          </p>
          <p className="flex items-center gap-2 flex-wrap">
            <strong className="text-slate-800">Session fee:</strong>
            <span className="font-bold text-slate-900">
              {booking.amount > 0 ? formatCurrency(booking.amount, booking.currency) : 'Free'}
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                booking.paymentStatus === 'paid'
                  ? 'bg-emerald-50 text-emerald-700'
                  : booking.paymentStatus === 'refunded'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              {booking.paymentStatus || 'free'}
            </span>
            {viewerIsMentor && booking.paymentStatus === 'paid' && booking.mentorEarning > 0 && (
              <span className="text-[10px] text-slate-500">
                your earning {formatCurrency(booking.mentorEarning, booking.currency)}
              </span>
            )}
          </p>
          {booking.message && <p className="italic text-slate-500">"{booking.message}"</p>}
          {booking.meetingLink && (
            <p>
              <strong className="text-slate-800">Meeting:</strong>{' '}
              <a
                href={booking.meetingLink}
                target="_blank"
                rel="noreferrer"
                className="text-brand-600 font-semibold hover:underline"
              >
                Join link
              </a>
            </p>
          )}
        </div>
      </div>

      {actionError && (
        <p className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
          {actionError}
        </p>
      )}

      {canManage && booking.status === 'pending' && (
        <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
          <Button
            variant="primary"
            size="sm"
            loading={updating}
            disabled={updating}
            onClick={() => handleAction('confirmed')}
          >
            Accept
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={updating}
            onClick={() => handleAction('rejected')}
          >
            Decline
          </Button>
          <Button variant="ghost" size="sm" onClick={handleMessage} loading={messaging}>
            Message
          </Button>
        </div>
      )}

      {canManage && booking.status === 'confirmed' && (
        <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
          <Button
            variant="secondary"
            size="sm"
            loading={updating}
            disabled={updating}
            onClick={() => handleAction('completed')}
          >
            Mark as Completed
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={updating}
            onClick={() => handleAction('cancelled')}
          >
            Cancel
          </Button>
          <Button variant="ghost" size="sm" onClick={handleMessage} loading={messaging}>
            Message
          </Button>
        </div>
      )}

      {!canManage && viewerIsLearner && (booking.status === 'pending' || booking.status === 'confirmed') && (
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <button
            onClick={() => handleAction('cancelled')}
            disabled={updating}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
          >
            {updating ? 'Cancelling…' : 'Cancel Session'}
          </button>
          <Button variant="outline" size="sm" onClick={handleMessage} loading={messaging}>
            Message
          </Button>
        </div>
      )}

      {booking.status === 'completed' && (
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
          {viewerIsLearner && !canManage ? (
            <Link
              to="/learner/certificates"
              className="text-xs font-bold text-brand-600 hover:text-brand-700"
            >
              🎓 View certificate →
            </Link>
          ) : (
            <span className="text-[11px] font-semibold text-emerald-600">
              ✓ Completed — certificate issued to learner
            </span>
          )}
          <Button variant="outline" size="sm" onClick={handleMessage} loading={messaging}>
            Message
          </Button>
        </div>
      )}

      {(booking.status === 'cancelled' || booking.status === 'rejected') && (
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <span className="text-[11px] text-slate-500">
            {booking.paymentStatus === 'refunded' ? 'Fee refunded to wallet' : 'Session closed'}
          </span>
          <Button variant="outline" size="sm" onClick={handleMessage} loading={messaging}>
            Message
          </Button>
        </div>
      )}
    </div>
  );
};

export default BookingCard;
