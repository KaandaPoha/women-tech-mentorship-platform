import axiosInstance from './axiosInstance';

export const userApi = {
  getUserProfile: async (id) => {
    const url = id ? `/users/profile/${id}` : '/users/profile';
    const response = await axiosInstance.get(url);
    return response.data;
  },
  updateProfile: async (userData) => {
    const response = await axiosInstance.put('/users/profile', userData);
    return response.data;
  },
  getAllUsers: async (params) => {
    const response = await axiosInstance.get('/users', { params });
    return response.data;
  },
  toggleUserStatus: async (id) => {
    const response = await axiosInstance.patch(`/users/${id}/toggle-status`);
    return response.data;
  },
};
