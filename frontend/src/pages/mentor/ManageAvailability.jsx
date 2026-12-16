import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { bookingApi } from '../../api/booking.api';
import AvailabilityEditor from '../../components/mentor/AvailabilityEditor';
import Loader from '../../components/common/Loader';

const ManageAvailability = () => {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchAvailability = async () => {
      if (!user?._id && !user?.id) return;
      try {
        const userId = user._id || user.id;
        const res = await bookingApi.getMentorAvailability(userId);
        if (res.success && res.data) {
          setSchedules(res.data.schedules || []);
        }
      } catch (err) {
        console.error('Error fetching availability:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAvailability();
  }, [user]);

  const handleSaveSchedules = async (newSchedules) => {
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await bookingApi.saveAvailability(newSchedules);
      if (res.success) {
        setSchedules(res.data || []);
        setMessage({ type: 'success', text: 'Weekly availability updated successfully!' });
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update availability schedule.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Loading your schedule..." />;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Manage Your Availability</h1>
        <p className="text-xs text-slate-500 mt-1">
          Define the regular weekly time windows when learners can book 1-on-1 sessions with you.
        </p>
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <AvailabilityEditor
        schedules={schedules}
        onSave={handleSaveSchedules}
        isSaving={saving}
      />
    </div>
  );
};

export default ManageAvailability;
