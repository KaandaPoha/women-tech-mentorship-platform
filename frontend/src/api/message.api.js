import axiosInstance from './axiosInstance';

export const messageApi = {
  getConversations: async () => {
    const response = await axiosInstance.get('/messages/conversations');
    return response.data;
  },
  startConversation: async (data) => {
    const response = await axiosInstance.post('/messages/conversations', data);
    return response.data;
  },
  getMessages: async (conversationId) => {
    const response = await axiosInstance.get(`/messages/conversations/${conversationId}`);
    return response.data;
  },
  sendMessage: async (conversationId, text) => {
    const response = await axiosInstance.post(`/messages/conversations/${conversationId}`, { text });
    return response.data;
  },
  markRead: async (conversationId) => {
    const response = await axiosInstance.patch(`/messages/conversations/${conversationId}/read`);
    return response.data;
  },
  getUnreadCount: async () => {
    const response = await axiosInstance.get('/messages/unread-count');
    return response.data;
  },
};
