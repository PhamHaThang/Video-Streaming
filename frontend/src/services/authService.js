import api from '../lib/api';
import config from '../config';

const authService = {
  register: (data) => api.post(`${config.api.auth}/register`, data),
  login: (data) => api.post(`${config.api.auth}/login`, data),
  logout: () => api.post(`${config.api.auth}/logout`),
  refresh: (refreshToken) => api.post(`${config.api.auth}/refresh`, { refreshToken }),
  forgotPassword: (email) => api.post(`${config.api.auth}/forgot-password`, { email }),
  resetPassword: (email, otp, newPassword) => api.post(`${config.api.auth}/reset-password`, { email, otp, newPassword }),
  verifyEmail: (token) => api.post(`${config.api.auth}/verify-email`, null, { params: { token } }),
  requestVerificationEmail: () => api.post(`${config.api.auth}/request-verification-email`),
  oauthGoogle: (authorizationCode) => api.post(`${config.api.auth}/oauth2/google`, null, { params: { authorizationCode } }),
  oauthGithub: (authorizationCode) => api.post(`${config.api.auth}/oauth2/github`, null, { params: { authorizationCode } }),
};

export default authService;
