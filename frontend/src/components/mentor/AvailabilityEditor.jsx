import React, { useState } from 'react';
import { DAYS_OF_WEEK } from '../../utils/constants';
import Button from '../common/Button';

const AvailabilityEditor = ({ schedules = [], onSave, isSaving = false }) => {
  const [slotList, setSlotList] = useState(schedules);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('19:00');

  const handleAddSlot = () => {
    if (startTime >= endTime) {
      alert('End time must be after start time');
      return;
    }
    const newSlot = {
      dayOfWeek: parseInt(dayOfWeek, 10),
      startTime,
      endTime,
      isActive: true,
    };
    setSlotList([...slotList, newSlot]);
  };

  const handleRemoveSlot = (index) => {
    setSlotList(slotList.filter((_, idx) => idx !== index));
  };

  const handleSave = () => {
    onSave(slotList);
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
      <div>
        <h3 className="font-bold text-slate-800 text-base mb-1">Weekly Availability Window</h3>
        <p className="text-xs text-slate-500">
          Specify standard hours when you are free to accept 1-on-1 mentorship sessions.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end p-4 bg-slate-50 rounded-xl border border-slate-200">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Day of Week</label>
          <select
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(e.target.value)}
            className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800"
          >
            {DAYS_OF_WEEK.map((day, idx) => (
              <option key={idx} value={idx}>{day}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Start Time</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">End Time</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800"
          />
        </div>

        <Button variant="secondary" size="sm" onClick={handleAddSlot}>
          + Add Time Slot
        </Button>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Time Windows</h4>
        {slotList.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No availability slots added yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {slotList.map((slot, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 text-xs">
                <span className="font-semibold text-slate-800 w-28">
                  {DAYS_OF_WEEK[slot.dayOfWeek]}
                </span>
                <span className="text-slate-600 font-mono">
                  {slot.startTime} - {slot.endTime}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveSlot(idx)}
                  className="text-rose-500 hover:text-rose-700 font-semibold"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-slate-100 flex justify-end">
        <Button variant="primary" size="md" onClick={handleSave} loading={isSaving}>
          Save Availability Schedule
        </Button>
      </div>
    </div>
  );
};

export default AvailabilityEditor;
