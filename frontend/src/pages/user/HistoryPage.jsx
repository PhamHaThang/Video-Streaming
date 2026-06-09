import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import reactionService from "../../services/reactionService";
import videoService from "../../services/videoService";
import VideoCard from "../../components/video/VideoCard";
import VideoCardSkeleton from "../../components/video/VideoCardSkeleton";
import { Clock3, Trash2, X } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import toast from "react-hot-toast";
import ConfirmationDialog from "../../components/ui/ConfirmationDialog";
import Pagination from "../../components/ui/Pagination";
import EmptyState from "../../components/ui/EmptyState";

export default function HistoryPage() {
    const { isAuthenticated } = useAuthStore();
    const queryClient = useQueryClient();
    const [clearConfirm, setClearConfirm] = useState(false);
    const [page, setPage] = useState(0);

    const { data: historyData, isLoading: historyLoading } = useQuery({
        queryKey: ["history", page],
        queryFn: () => reactionService.getHistory({ page, size: 12 }),
        select: (res) => res.data?.data || {},
        enabled: isAuthenticated,
    });

    const historyItems = historyData?.data || historyData?.content || [];
    const totalPages = historyData?.totalPages || 1;
    const historyIds = historyItems.map((item) => item.videoId);

    const clearMutation = useMutation({
        mutationFn: () => reactionService.clearHistory(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["history"] });
            toast.success("Đã xóa tất cả lịch sử xem");
        },
        onError: () => toast.error("Không thể xóa lịch sử"),
    });

    const deleteMutation = useMutation({
        mutationFn: (videoId) => reactionService.deleteHistoryItem(videoId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["history"] });
            toast.success("Đã xóa khỏi lịch sử xem");
        },
        onError: () => toast.error("Không thể xóa video khỏi lịch sử"),
    });

    const handleDeleteItem = (videoId) => {
        deleteMutation.mutate(videoId);
    };

    const { data: videos, isLoading: videosLoading } = useQuery({
        queryKey: ["history-videos", historyIds],
        queryFn: async () => {
            if (!historyIds.length) return [];
            // Assuming videoService has getVideosByIds or we fetch them concurrently
            if (videoService.getVideosByIds) {
                const response = await videoService.getVideosByIds(historyIds);
                return response.data?.data || [];
            }
            const results = await Promise.allSettled(
                historyIds.map((id) => videoService.getVideo(id)),
            );
            return results
                .map((r) =>
                    r.status === "fulfilled" ? r.value.data?.data : null,
                )
                .filter(Boolean);
        },
        enabled: isAuthenticated && historyIds.length > 0,
    });

    const isLoading = historyLoading || videosLoading;
    const videosList = videos || [];

    return (
        <div className="px-6 md:px-12 lg:px-16 pt-20 pb-24 max-w-[1200px] mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                        <Clock3 className="w-5 h-5 text-amber-500" />
                    </div>
                    <div>
                        <h1 className="text-lg font-semibold">Lịch sử xem</h1>
                    </div>
                </div>
                {videosList.length > 0 && (
                    <button
                        onClick={() => setClearConfirm(true)}
                        disabled={clearMutation.isPending}
                        className="h-9 px-4 rounded-full border border-border hover:bg-accent flex items-center gap-2 transition-colors disabled:opacity-50"
                        style={{ fontSize: 13 }}>
                        <Trash2 className="w-4 h-4" />
                        Xóa tất cả
                    </button>
                )}
            </div>

            {isLoading ? (
                <div className="space-y-6">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <VideoCardSkeleton key={i} layout="row" />
                    ))}
                </div>
            ) : videosList.length > 0 ? (
                <div className="space-y-6">
                    {videosList.map((v) => (
                        <div key={v.id || v.videoId} className="relative group flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                                <VideoCard
                                    video={v}
                                    layout="row"
                                />
                            </div>
                            <button
                                onClick={() => handleDeleteItem(v.id || v.videoId)}
                                title="Xóa khỏi lịch sử xem"
                                className="w-9 h-9 rounded-full border border-border/80 bg-card/50 backdrop-blur-sm text-stone hover:text-stream-red hover:border-stream-red/40 hover:bg-stream-red/5 shadow-sm transition-all flex items-center justify-center shrink-0 mt-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 focus:ring-2 focus:ring-stream-red/20"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={Clock3}
                    title="Lịch sử xem trống"
                    description="Bạn chưa xem video nào gần đây."
                />
            )}

            {!isLoading && historyItems.length > 0 && (
                <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    isLoading={isLoading}
                />
            )}

            <ConfirmationDialog
                isOpen={clearConfirm}
                title="Xóa lịch sử xem"
                message="Bạn có chắc muốn xóa tất cả lịch sử xem? Thao tác này không thể hoàn tác."
                confirmText="Xóa"
                cancelText="Hủy"
                isDangerous={true}
                onConfirm={() => {
                    clearMutation.mutate();
                    setClearConfirm(false);
                }}
                onCancel={() => setClearConfirm(false)}
            />
        </div>
    );
}
