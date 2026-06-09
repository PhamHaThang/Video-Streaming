import api from '../lib/api';
import config from '../config';

const channelService = {
  create: (data) => api.post(`${config.api.channels}`, data),
  getById: (id) => api.get(`${config.api.channels}/${id}`),
  getByHandle: (handle) => api.get(`${config.api.channels}/handle/${handle}`),
  getByUser: (userId) => api.get(`${config.api.channels}/user/${userId}`),
  getMyChannel: () => api.get(`${config.api.channels}/me`),
  update: (id, data) => api.put(`${config.api.channels}/${id}`, data),
  delete: (id) => api.delete(`${config.api.channels}/${id}`),
  uploadAvatar: (id, formData) =>
    api.post(`${config.api.channels}/${id}/avatar`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  uploadBanner: (id, formData) =>
    api.post(`${config.api.channels}/${id}/banner`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};

export default channelService;
