import api from '../lib/api';
import config from '../config';

const reactionService = {
  // Video reactions
  likeVideo: (videoId) => api.post(`${config.api.reactions}/videos/${videoId}/like`),
  dislikeVideo: (videoId) => api.post(`${config.api.reactions}/videos/${videoId}/dislike`),
  getReactionStatus: (videoId) => api.get(`${config.api.reactions}/videos/${videoId}/status`),
  recordView: (videoId) => api.post(`${config.api.reactions}/videos/${videoId}/view`),

  // Watch History
  recordHistory: (data) => api.post(`${config.api.reactions}/history`, data),
  getHistory: (params) => api.get(`${config.api.reactions}/history`, { params }),
  deleteHistoryItem: (videoId) => api.delete(`${config.api.reactions}/history/${videoId}`),
  clearHistory: () => api.delete(`${config.api.reactions}/history`),

  // Liked Videos
  getLikedVideos: (params) => api.get(`${config.api.reactions}/videos/liked`, { params }),

  // Watch Later
  addWatchLater: (videoId) => api.post(`${config.api.reactions}/watch-later/${videoId}`),
  removeWatchLater: (videoId) => api.delete(`${config.api.reactions}/watch-later/${videoId}`),
  getWatchLater: (params) => api.get(`${config.api.reactions}/watch-later`, { params }),
  checkWatchLater: (videoId) => api.get(`${config.api.reactions}/watch-later/${videoId}/check`),
};

export default reactionService;
