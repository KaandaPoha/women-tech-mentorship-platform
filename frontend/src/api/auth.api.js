import axiosInstance from './axiosInstance';

export const authApi = {
  login: async (credentials) => {
    const response = await axiosInstance.post('/auth/login', credentials);
    return response.data;
  },
  register: async (userData) => {
    const allowedRoles = ['learner', 'mentor'];
    const normalizedRole = allowedRoles.includes(userData.role) ? userData.role : 'learner';
    const payload = {
      firstName: userData.firstName?.trim() || '',
      lastName: userData.lastName?.trim() || '',
      email: userData.email?.trim() || '',
      password: userData.password || '',
      role: normalizedRole,
    };
    const response = await axiosInstance.post('/auth/register', payload);
    return response.data;
  },
  getMe: async () => {
    const response = await axiosInstance.get('/auth/me');
    return response.data;
  },
  updateProfile: async (data) => {
    const response = await axiosInstance.put('/auth/updatedetails', data);
    return response.data;
  },
};
