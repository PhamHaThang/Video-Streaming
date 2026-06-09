import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import api from "../lib/api";
import config from "../config";
import { queryClient } from "../lib/queryClient";

const AUTH_STORAGE_KEY = "xemi-auth";
const LEGACY_AUTH_STORAGE_KEY = "vidstream-auth";

const authStorage = createJSONStorage(() => ({
    getItem: (key) => {
        const value =
            localStorage.getItem(key) ??
            localStorage.getItem(LEGACY_AUTH_STORAGE_KEY);
        if (
            value &&
            key === AUTH_STORAGE_KEY &&
            localStorage.getItem(LEGACY_AUTH_STORAGE_KEY)
        ) {
            localStorage.setItem(AUTH_STORAGE_KEY, value);
            localStorage.removeItem(LEGACY_AUTH_STORAGE_KEY);
        }
        return value;
    },
    setItem: (key, value) => {
        localStorage.setItem(key, value);
        if (key === AUTH_STORAGE_KEY) {
            localStorage.removeItem(LEGACY_AUTH_STORAGE_KEY);
        }
    },
    removeItem: (key) => {
        localStorage.removeItem(key);
        if (key === AUTH_STORAGE_KEY) {
            localStorage.removeItem(LEGACY_AUTH_STORAGE_KEY);
        }
    },
}));

export const useAuthStore = create(
    persist(
        (set, get) => ({
            user: null,
            myChannel: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
            isLoading: false,

            setTokens: (accessToken, refreshToken) => {
                set({ accessToken, refreshToken, isAuthenticated: true });
            },

            setUser: (user) => set({ user }),

            login: async (email, password) => {
                set({ isLoading: true });
                try {
                    const res = await api.post(`${config.api.auth}/login`, {
                        email,
                        password,
                    });
                    const { accessToken, refreshToken, user } = res.data.data;
                    set({
                        accessToken,
                        refreshToken,
                        user,
                        isAuthenticated: true,
                        isLoading: false,
                    });
                    // Fetch channel in background
                    api.get(`${config.api.channels}/me`)
                        .then((r) => set({ myChannel: r.data?.data }))
                        .catch(() => {});
                    return res.data;
                } catch (error) {
                    set({ isLoading: false });
                    throw error;
                }
            },

            loginWithOAuth: async (provider, code) => {
                set({ isLoading: true });
                try {
                    const res = await api.post(
                        `${config.api.auth}/oauth2/${provider}?authorizationCode=${encodeURIComponent(code)}`,
                    );
                    const { accessToken, refreshToken, user } = res.data.data;
                    set({
                        accessToken,
                        refreshToken,
                        user,
                        isAuthenticated: true,
                        isLoading: false,
                    });
                    // Fetch channel in background
                    api.get(`${config.api.channels}/me`)
                        .then((r) => set({ myChannel: r.data?.data }))
                        .catch(() => {});
                    return res.data;
                } catch (error) {
                    set({ isLoading: false });
                    throw error;
                }
            },

            register: async (data) => {
                set({ isLoading: true });
                try {
                    const res = await api.post(
                        `${config.api.auth}/register`,
                        data,
                    );
                    set({ isLoading: false });
                    return res.data;
                } catch (error) {
                    set({ isLoading: false });
                    throw error;
                }
            },

            fetchCurrentUser: async () => {
                try {
                    const res = await api.get(`${config.api.users}/me`);
                    set({ user: res.data.data });
                    // Also refresh channel data
                    api.get(`${config.api.channels}/me`)
                        .then((r) => set({ myChannel: r.data?.data }))
                        .catch(() => {});
                    return res.data.data;
                } catch (error) {
                    if (error.response?.status === 401) {
                        get().logout();
                    }
                    throw error;
                }
            },

            // Call this after updating channel avatar/description/banner
            refreshMyChannel: async () => {
                try {
                    const r = await api.get(`${config.api.channels}/me`);
                    set({ myChannel: r.data?.data });
                    return r.data?.data;
                } catch {
                    // silently fail — channel may not exist yet
                }
            },

            logout: () => {
                const token = get().accessToken;
                if (token) {
                    api.post(`${config.api.auth}/logout`, null, { _retry: true }).catch(() => {});
                }
                set({
                    user: null,
                    myChannel: null,
                    accessToken: null,
                    refreshToken: null,
                    isAuthenticated: false,
                });
                queryClient.clear();
            },
        }),
        {
            name: AUTH_STORAGE_KEY,
            storage: authStorage,
            partialize: (state) => ({
                accessToken: state.accessToken,
                refreshToken: state.refreshToken,
                user: state.user,
                myChannel: state.myChannel,
                isAuthenticated: state.isAuthenticated,
            }),
        },
    ),
);
