import { create } from "zustand";

const THEME_STORAGE_KEY = "xemi-theme";
const LEGACY_THEME_STORAGE_KEY = "vidstream-theme";

const getStoredTheme = () => {
    return (
        localStorage.getItem(THEME_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_THEME_STORAGE_KEY) ||
        "dark"
    );
};

export const useThemeStore = create((set) => ({
    mode: getStoredTheme(),
    toggle: () =>
        set((state) => {
            const next = state.mode === "light" ? "dark" : "light";
            localStorage.setItem(THEME_STORAGE_KEY, next);
            localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
            document.documentElement.classList.toggle("dark", next === "dark");
            return { mode: next };
        }),
    init: () => {
        const mode = getStoredTheme();
        localStorage.setItem(THEME_STORAGE_KEY, mode);
        localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
        document.documentElement.classList.toggle("dark", mode === "dark");
        set({ mode });
    },
}));
