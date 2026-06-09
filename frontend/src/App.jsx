import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "react-hot-toast";

import { useThemeStore } from "./stores/themeStore";
import { useUIStore } from "./stores/uiStore";
import { useAuthStore } from "./stores/authStore";

import ErrorBoundary from "./components/common/ErrorBoundary";
import ProtectedRoute from "./components/common/ProtectedRoute";
import ScrollToTop from "./components/common/ScrollToTop";
import Navbar from "./components/layout/Navbar";
import Sidebar from "./components/layout/Sidebar";
import Footer from "./components/layout/Footer";

import HomePage from "./pages/HomePage";
import WatchPage from "./pages/WatchPage";
import SearchPage from "./pages/SearchPage";
import TrendingPage from "./pages/TrendingPage";
import ExplorePage from "./pages/ExplorePage";
import UploadModal from "./components/upload/UploadModal";
import ChannelPage from "./pages/ChannelPage";
import FeedbackPage from "./pages/FeedbackPage";

// Auth pages
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import OAuthCallbackPage from "./pages/auth/OAuthCallbackPage";
import VerifyEmailPage from "./pages/auth/VerifyEmailPage";

// User pages
import ProfilePage from "./pages/user/ProfilePage";
import SettingsPage from "./pages/user/SettingsPage";
import NotificationsPage from "./pages/user/NotificationsPage";
import HistoryPage from "./pages/user/HistoryPage";
import WatchLaterPage from "./pages/user/WatchLaterPage";
import SubscriptionsPage from "./pages/user/SubscriptionsPage";
import LikedPage from "./pages/user/LikedPage";

// Playlist pages
import PlaylistPage from "./pages/playlist/PlaylistPage";
import PlaylistDetailPage from "./pages/playlist/PlaylistDetailPage";

// Layouts
import StudioLayout from "./pages/studio/StudioLayout";
import AdminLayout from "./pages/admin/AdminLayout";



function AppLayout() {
    const { sidebarOpen, setMobile } = useUIStore();

    useEffect(() => {
        const onResize = () => setMobile(window.innerWidth < 1024);
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, [setMobile]);

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Navbar />
            <Sidebar />
            <main
                className="transition-all duration-200"
                style={{
                    marginLeft:
                        sidebarOpen && window.innerWidth >= 1024 ? 240 : 0,
                }}>
                <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route
                        path="/forgot-password"
                        element={<ForgotPasswordPage />}
                    />
                    <Route
                        path="/auth/:provider/callback"
                        element={<OAuthCallbackPage />}
                    />
                    <Route path="/watch/:id" element={<WatchPage />} />
                    <Route path="/search" element={<SearchPage />} />
                    <Route path="/trending" element={<TrendingPage />} />
                    <Route path="/explore" element={<ExplorePage />} />
                    <Route path="/channel/:id" element={<ChannelPage />} />
                    <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
                    <Route path="/watch-later" element={<ProtectedRoute><WatchLaterPage /></ProtectedRoute>} />
                    <Route path="/subscriptions" element={<ProtectedRoute><SubscriptionsPage /></ProtectedRoute>} />
                    <Route path="/liked" element={<ProtectedRoute><LikedPage /></ProtectedRoute>} />
                    <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                    <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
                    <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />

                    <Route path="/playlists" element={<ProtectedRoute><PlaylistPage /></ProtectedRoute>} />
                    <Route path="/playlist/:id" element={<ProtectedRoute><PlaylistDetailPage /></ProtectedRoute>} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />
                    <Route path="/feedback" element={<FeedbackPage />} />
                </Routes>
            </main>
            <Footer />
        </div>
    );
}

export default function App() {
    const initTheme = useThemeStore((s) => s.init);
    const { isAuthenticated, fetchCurrentUser } = useAuthStore();

    useEffect(() => {
        initTheme();
    }, [initTheme]);

    useEffect(() => {
        if (!isAuthenticated) return;

        fetchCurrentUser().catch((err) => {
            console.error("Lỗi khi tải thông tin user:", err);
        });
        const handleFocus = () => {
            fetchCurrentUser().catch((err) => {
                console.error("Lỗi khi cập nhật thông tin user khi focus:", err);
            });
        };
        window.addEventListener("focus", handleFocus);
        return () => {
            window.removeEventListener("focus", handleFocus);
        };
    }, [isAuthenticated, fetchCurrentUser]);

    return (
        <QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <ErrorBoundary>
                    <ScrollToTop />
                    <UploadModal />
                    <Routes>
                        <Route path="/studio" element={<ProtectedRoute><StudioLayout /></ProtectedRoute>} />
                        <Route path="/admin/*" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>} />
                        <Route path="/*" element={<AppLayout />} />
                    </Routes>
                </ErrorBoundary>
                <Toaster
                    position="bottom-right"
                    toastOptions={{
                        style: {
                            background: "var(--card)",
                            color: "var(--foreground)",
                            border: "1px solid var(--border)",
                            borderRadius: "12px",
                            fontSize: "13px",
                        },
                    }}
                />
            </BrowserRouter>
        </QueryClientProvider>
    );
}
