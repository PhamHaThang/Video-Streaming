import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { Lock, LogIn } from "lucide-react";

export default function ProtectedRoute({ children }) {
    const { isAuthenticated } = useAuthStore();
    const location = useLocation();

    if (!isAuthenticated) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center px-6">
                <div className="text-center max-w-md">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-stream-red/10 border border-stream-red/20 flex items-center justify-center">
                        <Lock className="w-9 h-9 text-stream-red" />
                    </div>
                    <h1
                        className="font-semibold mb-2"
                        style={{ fontSize: 22 }}>
                        Yêu cầu đăng nhập
                    </h1>
                    <p
                        className="text-muted-foreground mb-8"
                        style={{ fontSize: 14, lineHeight: 1.7 }}>
                        Bạn cần đăng nhập để truy cập trang này.
                        Đăng nhập để tiếp tục sử dụng đầy đủ tính năng của Xemi.
                    </p>
                    <div className="flex items-center justify-center gap-3">
                        <Link
                            to="/login"
                            state={{ from: location }}
                            className="h-11 px-6 rounded-full bg-stream-red text-white flex items-center gap-2 hover:bg-stream-red/90 transition-colors"
                            style={{ fontSize: 14, fontWeight: 500 }}>
                            <LogIn className="w-4 h-4" />
                            Đăng nhập
                        </Link>
                        <Link
                            to="/register"
                            className="h-11 px-6 rounded-full border border-border flex items-center gap-2 hover:bg-accent transition-colors"
                            style={{ fontSize: 14, fontWeight: 500 }}>
                            Tạo tài khoản
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return children;
}
