// When running in Docker, VITE_API_BASE_URL is empty — nginx proxies /api/* to the gateway
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';
const WS_URL = import.meta.env.VITE_WS_URL ?? 'ws://localhost:8080/ws';

const config = {
  apiBaseUrl: API_BASE_URL,
  wsUrl: WS_URL,
  api: {
    auth: `${API_BASE_URL}/api/v1/auth`,
    users: `${API_BASE_URL}/api/v1/users`,
    videos: `${API_BASE_URL}/api/v1/videos`,
    channels: `${API_BASE_URL}/api/v1/channels`,
    subscriptions: `${API_BASE_URL}/api/v1/subscriptions`,
    playlists: `${API_BASE_URL}/api/v1/playlists`,
    comments: `${API_BASE_URL}/api/v1/comments`,
    reactions: `${API_BASE_URL}/api/v1/reactions`,
    search: `${API_BASE_URL}/api/v1/search`,
    notifications: `${API_BASE_URL}/api/v1/notifications`,
    analytics: `${API_BASE_URL}/api/v1/analytics`,
    recommendations: `${API_BASE_URL}/api/v1/recommendations`,
    categories: `${API_BASE_URL}/api/v1/categories`,
  },
};

export default config;
