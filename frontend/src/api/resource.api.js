import axiosInstance from './axiosInstance';

export const resourceApi = {
  getResources: async (params) => {
    const response = await axiosInstance.get('/resources', { params });
    return response.data;
  },
  getResourceById: async (id) => {
    const response = await axiosInstance.get(`/resources/${id}`);
    return response.data;
  },
  createResource: async (data) => {
    const response = await axiosInstance.post('/resources', data);
    return response.data;
  },
  toggleLike: async (id) => {
    const response = await axiosInstance.post(`/resources/${id}/like`);
    return response.data;
  },
};
