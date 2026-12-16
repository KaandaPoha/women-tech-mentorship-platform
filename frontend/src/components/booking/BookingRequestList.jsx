import React from 'react';
import BookingCard from './BookingCard';

const BookingRequestList = ({ bookings = [], onUpdateStatus, isMentor = false, emptyText = 'No session bookings found.' }) => {
  if (bookings.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <p className="text-sm font-medium text-slate-500">{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {bookings.map((booking) => (
        <BookingCard
          key={booking._id}
          booking={booking}
          onUpdateStatus={onUpdateStatus}
          isMentor={isMentor}
        />
      ))}
    </div>
  );
};

export default BookingRequestList;
