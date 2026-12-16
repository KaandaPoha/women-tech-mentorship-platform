import React from 'react';

const SlotPicker = ({ slots = [], selectedSlot, onSelectSlot, loading = false }) => {
  if (loading) {
    return <p className="text-xs text-slate-400 py-3">Loading available slots...</p>;
  }

  if (slots.length === 0) {
    return (
      <p className="text-xs text-slate-500 py-3 bg-slate-50 rounded-xl p-3 text-center border border-slate-200">
        No open slots available on this date. Please pick another day.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
      {slots.map((slot, idx) => {
        const isSelected =
          selectedSlot?.startTime === slot.startTime && selectedSlot?.endTime === slot.endTime;

        return (
          <button
            key={idx}
            type="button"
            disabled={slot.isBooked}
            onClick={() => onSelectSlot(slot)}
            className={`py-2 px-3 text-xs rounded-xl font-semibold border transition text-center ${
              slot.isBooked
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                : isSelected
                ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300 hover:border-brand-500'
            }`}
          >
            {slot.startTime} - {slot.endTime}
          </button>
        );
      })}
    </div>
  );
};

export default SlotPicker;
