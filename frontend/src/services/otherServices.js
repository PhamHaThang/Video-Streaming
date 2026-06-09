import api from '../lib/api';
import config from '../config';

export const subscriptionService = {
  subscribe: (channelId) => api.post(`${config.api.subscriptions}/${channelId}`),
  unsubscribe: (channelId) => api.delete(`${config.api.subscriptions}/${channelId}`),
  getSubscriptions: (params) => api.get(`${config.api.subscriptions}`, { params }),
  getStatus: (channelId) => api.get(`${config.api.subscriptions}/${channelId}/status`),
  toggleBell: (channelId, enabled) => api.put(`${config.api.subscriptions}/${channelId}/bell`, null, { params: { enabled } }),
};

export const searchService = {
  search: (params) => api.get(`${config.api.search}`, { params }),
  searchVideos: (params) => api.get(`${config.api.search}/videos`, { params }),
  searchChannels: (params) => api.get(`${config.api.search}/channels`, { params }),
  suggest: (params) => api.get(`${config.api.search}/suggest`, { params }),
  suggestRich: (params) => api.get(`${config.api.search}/suggest/rich`, { params }),
};

export const notificationService = {
  getAll: (params) => api.get(`${config.api.notifications}`, { params }),
  getUnreadCount: () => api.get(`${config.api.notifications}/unread-count`),
  markAsRead: (id) => api.put(`${config.api.notifications}/${id}/read`),
  markAllRead: () => api.put(`${config.api.notifications}/read-all`),
};

export const recommendationService = {
  getFeed: (params) => {
    const { size, limit, top_k, ...rest } = params || {};
    const finalTopK = top_k || size || limit || 20;
    return api.get(`${config.api.recommendations}/feed`, { params: { ...rest, top_k: finalTopK } });
  },
  getSimilar: (videoId, params) => {
    const { size, limit, top_k, ...rest } = params || {};
    const finalTopK = top_k || size || limit || 10;
    return api.get(`${config.api.recommendations}/similar/${videoId}`, { params: { ...rest, top_k: finalTopK } });
  },
  getTrending: (params) => {
    const { size, limit, top_k, ...rest } = params || {};
    const finalTopK = top_k || size || limit || 20;
    return api.get(`${config.api.recommendations}/trending`, { params: { ...rest, top_k: finalTopK } });
  },
  getExplore: (params) => {
    const { size, limit, top_k, ...rest } = params || {};
    const finalTopK = top_k || size || limit || 20;
    return api.get(`${config.api.recommendations}/explore`, { params: { ...rest, top_k: finalTopK } });
  },
  sendFeedback: (data) => api.post(`${config.api.recommendations}/feedback`, data),
};
