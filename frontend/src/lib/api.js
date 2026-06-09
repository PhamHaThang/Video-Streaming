import axios from "axios";
import config from "../config";
import { useAuthStore } from "../stores/authStore";

const api = axios.create({
    baseURL: config.apiBaseUrl,
    timeout: 30000,
    headers: {
        "Content-Type": "application/json",
    },
});

// Request interceptor — attach JWT token and user headers
api.interceptors.request.use(
    (reqConfig) => {
        const state = useAuthStore.getState();
        const token = state.accessToken;
        const user = state.user;

        if (token) {
            reqConfig.headers.Authorization = `Bearer ${token}`;
        }

        // Let axios auto-set Content-Type for FormData (multipart/form-data with boundary)
        if (reqConfig.data instanceof FormData) {
            delete reqConfig.headers["Content-Type"];
        }

        if (user?.id) {
            reqConfig.headers["X-User-Id"] = user.id;
        }

        const displayName = user?.displayName || user?.username;
        if (displayName) {
            reqConfig.headers["X-User-Display-Name"] =
                encodeURIComponent(displayName);
        }

        if (user?.avatarUrl) {
            reqConfig.headers["X-User-Avatar"] = user.avatarUrl;
        }

        if (user?.email) {
            reqConfig.headers["X-User-Email"] = user.email;
        }

        return reqConfig;
    },
    (error) => Promise.reject(error),
);

// Response interceptor — handle token refresh and errors
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // If 401 and not already retried, attempt token refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            const { accessToken: currentToken, refreshToken } = useAuthStore.getState();

            // Guest users (no token at all) — do NOT redirect, just reject silently
            if (!currentToken && !refreshToken) {
                return Promise.reject(error);
            }

            try {
                if (!refreshToken) throw new Error("No refresh token");

                const res = await axios.post(`${config.api.auth}/refresh`, {
                    refreshToken,
                });

                const { accessToken, refreshToken: newRefresh } = res.data.data;
                useAuthStore.getState().setTokens(accessToken, newRefresh);

                originalRequest.headers.Authorization = `Bearer ${accessToken}`;
                return api(originalRequest);
            } catch (refreshError) {
                useAuthStore.getState().logout();
                window.location.href = "/login";
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    },
);

export default api;
