import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import reactionService from "../../services/reactionService";
import videoService from "../../services/videoService";
import VideoCard from "../../components/video/VideoCard";
import VideoCardSkeleton from "../../components/video/VideoCardSkeleton";
import { ThumbsUp } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import Pagination from "../../components/ui/Pagination";
import EmptyState from "../../components/ui/EmptyState";

export default function LikedPage() {
    const { isAuthenticated } = useAuthStore();
    const [page, setPage] = useState(0);

    const { data: likedData, isLoading: idsLoading } = useQuery({
        queryKey: ["liked-video-ids", page],
        queryFn: () => reactionService.getLikedVideos({ page, size: 12 }),
        select: (res) => res.data?.data || {},
        enabled: isAuthenticated,
    });

    const videoIds = likedData?.data || likedData?.content || [];
    const totalPages = likedData?.totalPages || 1;

    // Depending on whether backend returns just strings or objects with videoId
    // If objects, extract id:
    const idList = videoIds.map((item) => typeof item === 'object' ? item.videoId : item);

    const { data: videos, isLoading: videosLoading } = useQuery({
        queryKey: ["liked-videos", idList],
        queryFn: async () => {
            if (!idList || idList.length === 0) return [];
            if (videoService.getVideosByIds) {
                const response = await videoService.getVideosByIds(idList);
                return response.data?.data || [];
            }
            const results = await Promise.allSettled(
                idList.map((id) => videoService.getVideo(id)),
            );
            return results
                .map((r) =>
                    r.status === "fulfilled" ? r.value.data?.data : null,
                )
                .filter(Boolean);
        },
        enabled: isAuthenticated && !!idList && idList.length > 0,
    });

    const isLoading = idsLoading || videosLoading;
    const videoList = videos || [];

    return (
        <div className="px-6 md:px-12 lg:px-16 pt-20 pb-24 max-w-[1200px] mx-auto">
            <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded-xl bg-stream-red/10 flex items-center justify-center">
                    <ThumbsUp className="w-5 h-5 text-stream-red" />
                </div>
                <div>
                    <h1 className="text-lg font-semibold">Video đã thích</h1>
                </div>
            </div>

            {isLoading ? (
                <div className="space-y-6">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <VideoCardSkeleton key={i} layout="row" />
                    ))}
                </div>
            ) : videoList.length > 0 ? (
                <div className="space-y-6">
                    {videoList.map((v) => (
                        <VideoCard
                            key={v.id || v.videoId}
                            video={v}
                            layout="row"
                        />
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={ThumbsUp}
                    title="Bạn chưa thích video nào"
                    description="Hãy thả tim cho những video bạn yêu thích để dễ dàng tìm lại."
                />
            )}

            {!isLoading && videoIds.length > 0 && (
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
