import axiosInstance from './axiosInstance';

export const certificateApi = {
  getMyCertificates: async () => {
    const response = await axiosInstance.get('/certificates/me');
    return response.data;
  },
  getMentorCertificates: async () => {
    const response = await axiosInstance.get('/certificates/mentor');
    return response.data;
  },
  getById: async (id) => {
    const response = await axiosInstance.get(`/certificates/${id}`);
    return response.data;
  },
  verify: async (certificateId) => {
    const response = await axiosInstance.get(`/certificates/verify/${certificateId}`);
    return response.data;
  },
  getAll: async () => {
    const response = await axiosInstance.get('/certificates/admin/all');
    return response.data;
  },
};
