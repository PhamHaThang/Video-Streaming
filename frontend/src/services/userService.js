import api from '../lib/api';
import config from '../config';

const userService = {
  getCurrentUser: () => api.get(`${config.api.users}/me`),
  getUserById: (id) => api.get(`${config.api.users}/${id}`),
  updateProfile: (data) => api.put(`${config.api.users}/me`, data),
  updateAvatar: (formData) => api.post(`${config.api.users}/me/avatar`, formData),
  deleteAvatar: () => api.delete(`${config.api.users}/me/avatar`),
  changePassword: (data) => api.put(`${config.api.users}/me/password`, data),
  deleteAccount: (userId) => api.delete(`${config.api.users}/${userId}`),
};

export default userService;
