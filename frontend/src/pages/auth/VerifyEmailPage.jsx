import { useEffect, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { CheckCircle, XCircle, Mail, Loader2, RefreshCw } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import api from "../../lib/api";
import { useAuthStore } from "../../stores/authStore";
import toast from "react-hot-toast";

export default function VerifyEmailPage() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { isAuthenticated, fetchCurrentUser } = useAuthStore();
    const token = searchParams.get("token");

    const [status, setStatus] = useState("idle"); // idle | loading | success | error
    const [errorMsg, setErrorMsg] = useState("");

    // ── Verify email mutation ─────────────────────────────────────────────────
    const verifyMutation = useMutation({
        mutationFn: (t) =>
            api.post("/api/v1/auth/verify-email", null, { params: { token: t } }),
        onSuccess: () => {
            setStatus("success");
            if (isAuthenticated) {
                fetchCurrentUser().catch((err) => {
                    console.error("Lỗi cập nhật thông tin user sau xác thực:", err);
                });
            }
        },
        onError: (err) => {
            setStatus("error");
            setErrorMsg(
                err?.response?.data?.message ||
                "Token xác thực không hợp lệ hoặc đã hết hạn."
            );
        },
    });

    // ── Resend verification email mutation ────────────────────────────────────
    const resendMutation = useMutation({
        mutationFn: () => api.post("/api/v1/auth/request-verification-email"),
        onSuccess: () => toast.success("Email xác thực đã được gửi lại!"),
        onError: () => toast.error("Không thể gửi lại email. Vui lòng thử lại."),
    });

    // ── Auto-verify on mount if token present ─────────────────────────────────
    useEffect(() => {
        if (token) {
            setStatus("loading");
            verifyMutation.mutate(token);
        }
    }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Redirect after success ────────────────────────────────────────────────
    useEffect(() => {
        if (status === "success") {
            const timer = setTimeout(() => navigate("/"), 4000);
            return () => clearTimeout(timer);
        }
    }, [status, navigate]);

    return (
        <div className="min-h-screen bg-background flex items-center justify-center px-4">
            <div className="w-full max-w-md">
                <div className="bg-card border border-border rounded-3xl p-10 text-center shadow-xl">

                    {/* ── No token ── */}
                    {!token && status === "idle" && (
                        <>
                            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                                <Mail className="w-8 h-8 text-primary" />
                            </div>
                            <h1 className="text-2xl font-bold mb-3">Xác thực email</h1>
                            <p className="text-muted-foreground text-sm leading-relaxed mb-8">
                                Vui lòng kiểm tra hộp thư email của bạn và nhấp vào liên kết xác thực mà chúng tôi đã gửi.
                            </p>
                            {isAuthenticated ? (
                                <button
                                    onClick={() => resendMutation.mutate()}
                                    disabled={resendMutation.isPending}
                                    className="w-full h-11 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                                >
                                    {resendMutation.isPending ? (
                                        <><Loader2 className="w-4 h-4 animate-spin" /> Đang gửi...</>
                                    ) : (
                                        <><RefreshCw className="w-4 h-4" /> Gửi lại email xác thực</>
                                    )}
                                </button>
                            ) : (
                                <Link
                                    to="/login"
                                    className="w-full h-11 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold transition-colors flex items-center justify-center"
                                >
                                    Đăng nhập
                                </Link>
                            )}
                        </>
                    )}

                    {/* ── Loading ── */}
                    {status === "loading" && (
                        <>
                            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                            </div>
                            <h1 className="text-2xl font-bold mb-3">Đang xác thực...</h1>
                            <p className="text-muted-foreground text-sm">
                                Vui lòng chờ trong giây lát.
                            </p>
                        </>
                    )}

                    {/* ── Success ── */}
                    {status === "success" && (
                        <>
                            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-500/10 flex items-center justify-center">
                                <CheckCircle className="w-9 h-9 text-green-500" />
                            </div>
                            <h1 className="text-2xl font-bold mb-3 text-green-500">
                                Xác thực thành công!
                            </h1>
                            <p className="text-muted-foreground text-sm leading-relaxed mb-8">
                                Email của bạn đã được xác thực. Bạn sẽ được chuyển hướng về trang chủ sau vài giây.
                            </p>
                            <div className="flex flex-col gap-3">
                                <Link
                                    to="/"
                                    className="w-full h-11 rounded-2xl bg-green-500 text-white hover:bg-green-600 font-semibold transition-colors flex items-center justify-center"
                                >
                                    Về trang chủ
                                </Link>
                            </div>
                        </>
                    )}

                    {/* ── Error ── */}
                    {status === "error" && (
                        <>
                            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-500/10 flex items-center justify-center">
                                <XCircle className="w-9 h-9 text-red-500" />
                            </div>
                            <h1 className="text-2xl font-bold mb-3 text-red-500">
                                Xác thực thất bại
                            </h1>
                            <p className="text-muted-foreground text-sm leading-relaxed mb-8">
                                {errorMsg}
                            </p>
                            <div className="flex flex-col gap-3">
                                {isAuthenticated && (
                                    <button
                                        onClick={() => resendMutation.mutate()}
                                        disabled={resendMutation.isPending}
                                        className="w-full h-11 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                                    >
                                        {resendMutation.isPending ? (
                                            <><Loader2 className="w-4 h-4 animate-spin" /> Đang gửi...</>
                                        ) : (
                                            <><RefreshCw className="w-4 h-4" /> Gửi lại email xác thực</>
                                        )}
                                    </button>
                                )}
                                <Link
                                    to="/"
                                    className="w-full h-11 rounded-2xl border border-border hover:bg-accent font-semibold transition-colors flex items-center justify-center text-sm"
                                >
                                    Về trang chủ
                                </Link>
                            </div>
                        </>
                    )}
                </div>

                {/* Back link */}
                <p className="text-center text-sm text-muted-foreground mt-6">
                    Cần hỗ trợ?{" "}
                    <Link to="/login" className="text-primary hover:underline font-medium">
                        Đăng nhập
                    </Link>
                </p>
            </div>
        </div>
    );
}
