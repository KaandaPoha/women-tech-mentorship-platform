import axiosInstance from './axiosInstance';

export const bookingApi = {
  createBooking: async (bookingData) => {
    const response = await axiosInstance.post('/bookings', bookingData);
    return response.data;
  },
  getMyBookings: async (params) => {
    const response = await axiosInstance.get('/bookings', { params });
    return response.data;
  },
  getBookingById: async (id) => {
    const response = await axiosInstance.get(`/bookings/${id}`);
    return response.data;
  },
  updateStatus: async (id, data) => {
    const response = await axiosInstance.patch(`/bookings/${id}/status`, data);
    return response.data;
  },
  getMentorAvailability: async (mentorId, date) => {
    const response = await axiosInstance.get(`/availability/${mentorId}`, {
      params: { date },
    });
    return response.data;
  },
  saveAvailability: async (schedules) => {
    const response = await axiosInstance.post('/availability', { schedules });
    return response.data;
  },
};
