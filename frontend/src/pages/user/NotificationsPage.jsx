import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { timeAgo } from "../../lib/utils";
import { notificationService } from "../../services/otherServices";
import { useAuthStore } from "../../stores/authStore";
import { toast } from "react-hot-toast";
import { Bell } from "lucide-react";

export default function NotificationsPage() {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuthStore();
    const queryClient = useQueryClient();

    const { data: notifications = [], isLoading } = useQuery({
        queryKey: ["notifications"],
        queryFn: () => notificationService.getAll({ page: 0, size: 50 }),
        select: (res) => res.data?.data?.data || [],
    });

    const markAsReadMutation = useMutation({
        mutationFn: (id) => notificationService.markAsRead(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
    });

    const markAllReadMutation = useMutation({
        mutationFn: () => notificationService.markAllRead(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
            toast.success("Đã đánh dấu tất cả là đã đọc");
        },
    });

    if (!isAuthenticated) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <h2 className="text-xl font-medium mb-4">
                    Vui lòng đăng nhập để xem thông báo
                </h2>
                <button
                    onClick={() => navigate("/login")}
                    className="px-6 py-2 bg-stream-red text-white rounded-full hover:bg-stream-red/90">
                    Đăng nhập
                </button>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="px-6 md:px-12 pt-20 max-w-[800px] mx-auto animate-pulse">
                <div className="h-8 bg-border rounded w-48 mb-8"></div>
                <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div
                            key={i}
                            className="h-24 bg-card border border-border rounded-xl"></div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="px-6 md:px-12 pt-20 pb-24 max-w-[800px] mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-semibold mb-1">Thông báo</h1>
                    <p className="text-muted-foreground text-sm">
                        Cập nhật mới nhất từ các kênh bạn theo dõi
                    </p>
                </div>
                {notifications.some((n) => !n.isRead) && (
                    <button
                        onClick={() => markAllReadMutation.mutate()}
                        disabled={markAllReadMutation.isPending}
                        className="px-4 h-9 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-full text-sm font-medium transition-colors">
                        Đánh dấu tất cả đã đọc
                    </button>
                )}
            </div>

            <div className="space-y-4">
                {notifications.length === 0 ? (
                    <div className="text-center py-20 bg-card border border-border rounded-xl">
                        <h3 className="text-lg font-medium text-muted-foreground">
                            Không có thông báo nào
                        </h3>
                    </div>
                ) : (
                    notifications.map((notif) => (
                        <div
                            key={notif.id}
                            onClick={() => {
                                if (!notif.isRead)
                                    markAsReadMutation.mutate(notif.id);
                            }}
                            className={`p-4 md:p-6 rounded-xl border transition-colors flex gap-4 cursor-pointer ${
                                notif.isRead
                                    ? "bg-card border-border hover:bg-accent/50"
                                    : "bg-stream-red/5 border-stream-red/20 hover:bg-stream-red/10"
                            }`}>
                            {notif.thumbnailUrl ? (
                                <img
                                    src={notif.thumbnailUrl}
                                    alt=""
                                    className="w-24 h-16 object-cover rounded-lg flex-shrink-0"
                                />
                            ) : (
                                <div className="w-12 h-12 rounded-full bg-stream-red flex items-center justify-center flex-shrink-0">
                                    <Bell className="w-5 h-5 text-white" />
                                </div>
                            )}

                            <div className="flex-1 min-w-0">
                                <p
                                    className={`text-sm md:text-base ${notif.isRead ? "text-foreground" : "font-medium"}`}>
                                    {notif.message}
                                </p>
                                <span className="text-xs text-muted-foreground mt-2 block">
                                    {timeAgo(notif.createdAt)}
                                </span>
                                {notif.referenceId &&
                                    notif.type === "NEW_VIDEO" && (
                                        <Link
                                            to={`/watch/${notif.referenceId}`}
                                            className="inline-block mt-3 text-sm text-stream-red hover:underline">
                                            Xem ngay
                                        </Link>
                                    )}
                            </div>

                            {!notif.isRead && (
                                <div className="w-2.5 h-2.5 rounded-full bg-stream-red flex-shrink-0 mt-2" />
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
