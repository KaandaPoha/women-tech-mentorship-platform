import axiosInstance from './axiosInstance';

export const adminApi = {
  getOverview: async () => {
    const response = await axiosInstance.get('/admin/overview');
    return response.data;
  },
  getAllBookings: async (params) => {
    const response = await axiosInstance.get('/admin/bookings', { params });
    return response.data;
  },
  getWallets: async () => {
    const response = await axiosInstance.get('/admin/wallets');
    return response.data;
  },
};
