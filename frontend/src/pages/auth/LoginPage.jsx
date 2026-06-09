import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, LockKeyhole, Eye, EyeOff } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import toast from "react-hot-toast";

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  "297006096197-9a64orsbcogouts73t8g1f0ads2fan98.apps.googleusercontent.com";
const GITHUB_CLIENT_ID =
  import.meta.env.VITE_GITHUB_CLIENT_ID || "Ov23liX1XaFCEl6yQgJU";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      toast.success("Đăng nhập thành công!");
      navigate("/");
    } catch (err) {
      const response = err?.response?.data;
      const messages = response?.data?.map((item) => item?.message) ?? [];

      const errorMessage =
        messages.length > 0
          ? messages.join("\n")
          : response?.message || "Đăng nhập thất bại";

      toast.error(errorMessage);
    }
  };

  const handleGoogleLogin = () => {
    const redirectUri = `${window.location.origin}/auth/google/callback`;
    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      prompt: "consent",
    });
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  };

  const handleGitHubLogin = () => {
    const redirectUri = `${window.location.origin}/auth/github/callback`;
    const params = new URLSearchParams({
      client_id: GITHUB_CLIENT_ID,
      redirect_uri: redirectUri,
      scope: "user:email",
    });
    window.location.href = `https://github.com/login/oauth/authorize?${params}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-14">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-card border border-border/70 shadow-sm overflow-hidden flex items-center justify-center">
              <img
                src="/favicon.svg"
                alt="Xemi"
                className="w-full h-full object-cover"
              />
            </div>
            <span
              className="text-xl font-semibold"
              style={{ letterSpacing: "-0.3px" }}>
              Xemi
            </span>
          </Link>
          <h1 className="mt-6 text-xl font-semibold">Đăng nhập</h1>
          <p className="mt-2 text-muted-foreground" style={{ fontSize: 14 }}>
            Chào mừng bạn trở lại
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              className="block mb-1.5 text-muted-foreground"
              style={{ fontSize: 12, fontWeight: 500 }}>
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
                style={{ fontSize: 13 }}
              />
            </div>
          </div>

          <div>
            <label
              className="block mb-1.5 text-muted-foreground"
              style={{ fontSize: 12, fontWeight: 500 }}>
              Mật khẩu
            </label>
            <div className="relative">
              <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone" />
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full h-10 pl-10 pr-10 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
                style={{ fontSize: 13 }}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-foreground">
                {showPass ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="w-4 h-4 rounded border-border accent-stream-red"
              />
              <span className="text-muted-foreground" style={{ fontSize: 12 }}>
                Ghi nhớ đăng nhập
              </span>
            </label>
            <Link
              to="/forgot-password"
              className="text-stream-red hover:underline"
              style={{ fontSize: 12 }}>
              Quên mật khẩu?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-10 rounded-lg bg-stream-red text-white font-medium hover:bg-[#C42E3A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ fontSize: 14 }}>
            {isLoading ? "Đang xử lý..." : "Đăng nhập"}
          </button>
        </form>

        {/* Divider */}
        <div className="mt-6 flex items-center gap-4">
          <div className="flex-1 border-t border-border" />
          <span className="text-stone" style={{ fontSize: 12 }}>
            hoặc
          </span>
          <div className="flex-1 border-t border-border" />
        </div>

        {/* OAuth buttons */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="h-10 rounded-lg border border-border bg-card hover:bg-accent transition-colors flex items-center justify-center gap-2 cursor-pointer"
            style={{ fontSize: 13 }}>
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Google
          </button>
          <button
            type="button"
            onClick={handleGitHubLogin}
            className="h-10 rounded-lg border border-border bg-card hover:bg-accent transition-colors flex items-center justify-center gap-2 cursor-pointer"
            style={{ fontSize: 13 }}>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            GitHub
          </button>
        </div>

        <p
          className="mt-8 text-center text-muted-foreground"
          style={{ fontSize: 13 }}>
          Chưa có tài khoản?{" "}
          <Link
            to="/register"
            className="text-stream-red hover:underline font-medium">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
