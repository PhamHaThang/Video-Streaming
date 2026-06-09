import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import reactionService from "../../services/reactionService";
import videoService from "../../services/videoService";
import { Bookmark, Clock, ListVideo } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import Pagination from "../../components/ui/Pagination";
import VideoCard from "../../components/video/VideoCard";
import VideoCardSkeleton from "../../components/video/VideoCardSkeleton";

/* ─── Page ─────────────────────────────────────────────────── */
export default function WatchLaterPage() {
    const { isAuthenticated } = useAuthStore();
    const [page, setPage] = useState(0);

    /* ── Fetch watch-later IDs ─────────────────────────────── */
    const {
        data: watchLaterPage,
        isLoading: watchLaterLoading,
        isError,
        refetch,
    } = useQuery({
        queryKey: ["watch-later", page],
        queryFn: () => reactionService.getWatchLater({ page, size: 12 }),
        select: (res) => res.data?.data ?? {},
        enabled: isAuthenticated,
    });

    const watchLaterItems = watchLaterPage?.data ?? [];
    const totalPages = watchLaterPage?.totalPages ?? 1;
    const totalElements = watchLaterPage?.totalElements ?? 0;
    const videoIds = watchLaterItems.map((item) => item.videoId).filter(Boolean);

    /* ── Fetch full video details ──────────────────────────── */
    const { data: videos = [], isLoading: videosLoading } = useQuery({
        queryKey: ["watch-later-videos", videoIds],
        queryFn: async () => {
            if (!videoIds.length) return [];
            if (videoService.getVideosByIds) {
                const res = await videoService.getVideosByIds(videoIds);
                return res.data?.data ?? [];
            }
            const results = await Promise.allSettled(
                videoIds.map((vid) => videoService.getVideo(vid))
            );
            return results
                .filter((r) => r.status === "fulfilled")
                .map((r) => r.value.data?.data)
                .filter(Boolean);
        },
        enabled: isAuthenticated && videoIds.length > 0,
        staleTime: 30_000,
    });

    const isLoading = watchLaterLoading || videosLoading;

    /* ── Unauthenticated ───────────────────────────────────── */
    if (!isAuthenticated) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
                <div className="w-20 h-20 rounded-2xl bg-stream-red/10 flex items-center justify-center mb-5">
                    <Clock className="w-10 h-10 text-stream-red" />
                </div>
                <h1 className="text-xl font-bold mb-2">Danh sách xem sau</h1>
                <p className="text-muted-foreground text-sm max-w-xs mb-6">
                    Đăng nhập để lưu video và xem bất cứ lúc nào bạn muốn.
                </p>
                <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-stream-red text-white text-sm font-semibold hover:bg-stream-red/90 transition-colors">
                    Đăng nhập ngay
                </Link>
            </div>
        );
    }

    return (
        <div className="px-6 md:px-12 pt-20 pb-28 max-w-[1400px] mx-auto">

            {/* ── Header ── */}
            <div className="flex items-end justify-between mb-8">
                <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-stream-red/20 to-stream-red/5 flex items-center justify-center border border-stream-red/20">
                        <Clock className="w-5 h-5 text-stream-red" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold leading-none">Xem sau</h1>
                        {!isLoading && (
                            <p className="text-xs text-muted-foreground mt-1">
                                {totalElements} video đã lưu
                            </p>
                        )}
                    </div>
                </div>
                {!isLoading && videos.length > 0 && (
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ListVideo className="w-4 h-4" />
                        Trang {page + 1} / {totalPages}
                    </span>
                )}
            </div>

            {/* ── Content ── */}
            {isError ? (
                <div className="flex flex-col items-center py-20 text-muted-foreground gap-3">
                    <p>Không thể tải danh sách xem sau.</p>
                    <button
                        onClick={() => refetch()}
                        className="text-sm text-stream-red hover:underline font-medium">
                        Thử lại
                    </button>
                </div>

            ) : isLoading ? (
                /* Skeleton — giống trending skeleton */
                <div className="space-y-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <VideoCardSkeleton key={i} layout="row" />
                    ))}
                </div>

            ) : videos.length > 0 ? (
                /* Video list — giống hệt TrendingPage */
                <div className="space-y-6">
                    {videos.map((v) => (
                        <VideoCard key={v.videoId || v.id} video={v} layout="row" />
                    ))}
                </div>

            ) : (
                /* Empty state */
                <div className="flex flex-col items-center py-24 text-center">
                    <div className="w-20 h-20 rounded-2xl bg-stream-red/10 flex items-center justify-center mb-5">
                        <Bookmark className="w-9 h-9 text-stream-red" />
                    </div>
                    <p className="font-semibold text-base mb-1">Chưa có video nào</p>
                    <p className="text-md text-muted-foreground max-w-xs">
                        Nhấn nút <strong>Lưu</strong> khi đang xem video để thêm vào đây.
                    </p>
                    <Link
                        to="/"
                        className="mt-5 inline-flex items-center gap-2 px-5 py-2 rounded-full bg-stream-red hover:bg-red-500/80 text-white text-sm font-medium transition-colors">
                        Khám phá video
                    </Link>
                </div>
            )}

            {/* ── Pagination ── */}
            {!isLoading && totalPages > 1 && (
                <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    isLoading={isLoading}
                />
            )}
        </div>
    );
}
