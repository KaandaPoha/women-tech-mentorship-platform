import axiosInstance from './axiosInstance';

export const walletApi = {
  getMyWallet: async () => {
    const response = await axiosInstance.get('/wallet/me');
    return response.data;
  },
  addMoney: async (amount) => {
    const response = await axiosInstance.post('/wallet/add-money', { amount });
    return response.data;
  },
  withdraw: async (amount) => {
    const response = await axiosInstance.post('/wallet/withdraw', { amount });
    return response.data;
  },
  getTransactions: async (params) => {
    const response = await axiosInstance.get('/wallet/transactions', { params });
    return response.data;
  },
};
