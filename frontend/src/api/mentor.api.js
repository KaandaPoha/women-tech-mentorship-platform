import axiosInstance from './axiosInstance';

export const mentorApi = {
  getMentors: async (params) => {
    const response = await axiosInstance.get('/mentors', { params });
    return response.data;
  },
  getMentorById: async (id) => {
    const response = await axiosInstance.get(`/mentors/${id}`);
    return response.data;
  },
  getFeaturedMentors: async () => {
    const response = await axiosInstance.get('/mentors/featured');
    return response.data;
  },
  applyAsMentor: async (data) => {
    const response = await axiosInstance.post('/mentors/apply', data);
    return response.data;
  },
  getMyMentorProfile: async () => {
    const response = await axiosInstance.get('/mentors/profile/me');
    return response.data;
  },
  saveMentorProfile: async (data) => {
    const response = await axiosInstance.post('/mentors/profile', data);
    return response.data;
  },
  getMentorStats: async () => {
    const response = await axiosInstance.get('/mentors/stats/me');
    return response.data;
  },
  getRecommendations: async (params) => {
    const response = await axiosInstance.get('/mentors/recommendations', { params });
    return response.data;
  },
  // Admin Mentor Management
  getAdminMentors: async (params) => {
    const response = await axiosInstance.get('/mentors/admin/all', { params });
    return response.data;
  },
  adminCreateMentor: async (data) => {
    const response = await axiosInstance.post('/mentors/admin', data);
    return response.data;
  },
  adminUpdateMentor: async (id, data) => {
    const response = await axiosInstance.put(`/mentors/admin/${id}`, data);
    return response.data;
  },
  approveMentor: async (id) => {
    const response = await axiosInstance.patch(`/mentors/admin/${id}/approve`);
    return response.data;
  },
  rejectMentor: async (id, reason = '') => {
    const response = await axiosInstance.patch(`/mentors/admin/${id}/reject`, { reason });
    return response.data;
  },
  toggleMentorStatus: async (id) => {
    const response = await axiosInstance.patch(`/mentors/admin/${id}/toggle-status`);
    return response.data;
  },
  deleteMentor: async (id) => {
    const response = await axiosInstance.delete(`/mentors/admin/${id}`);
    return response.data;
  },
};
