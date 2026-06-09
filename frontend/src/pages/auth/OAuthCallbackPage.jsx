import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams, useParams } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import toast from "react-hot-toast";

export default function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const { provider } = useParams();
  const navigate = useNavigate();
  const { loginWithOAuth } = useAuthStore();
  const called = useRef(false);

  useEffect(() => {
    // Prevent double-call in React StrictMode
    if (called.current) return;
    called.current = true;

    const code = searchParams.get("code");
    const error = searchParams.get("error");

    if (error) {
      toast.error(`Đăng nhập ${provider} thất bại: ${error}`);
      navigate("/login", { replace: true });
      return;
    }

    if (!code) {
      toast.error("Không nhận được mã xác thực");
      navigate("/login", { replace: true });
      return;
    }

    loginWithOAuth(provider, code)
      .then(() => {
        toast.success(
          `Đăng nhập bằng ${provider === "google" ? "Google" : "GitHub"} thành công!`,
        );
        navigate("/", { replace: true });
      })
      .catch((err) => {
        const response = err?.response?.data;

        const messages = response?.data?.map((item) => item?.message) ?? [];

        const errorMessage =
          messages.length > 0
            ? messages.join("\n")
            : response?.message || `Đăng nhập ${provider} thất bại`;

        toast.error(errorMessage);
        navigate("/login", { replace: true });
      });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center pt-14">
      <div className="text-center space-y-4">
        <div className="w-10 h-10 border-4 border-stream-red border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-muted-foreground" style={{ fontSize: 14 }}>
          Đang xử lý đăng nhập...
        </p>
      </div>
    </div>
  );
}
