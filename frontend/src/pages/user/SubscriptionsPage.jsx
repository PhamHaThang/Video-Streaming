import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import videoService from "../../services/videoService";
import VideoCard from "../../components/video/VideoCard";
import VideoCardSkeleton from "../../components/video/VideoCardSkeleton";
import PageHeader from "../../components/layout/PageHeader";
import Pagination from "../../components/ui/Pagination";
import EmptyState from "../../components/ui/EmptyState";
import { BellRing } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";

export default function SubscriptionsPage() {
    const { isAuthenticated } = useAuthStore();
    const [page, setPage] = useState(0);

    const { data, isLoading } = useQuery({
        queryKey: ["subscription-feed", page],
        queryFn: () => videoService.getSubscriptionFeed({ page, size: 16 }),
        select: (res) => res.data?.data || {},
        enabled: isAuthenticated,
    });

    const videos = data?.data || data?.content || data?.items || [];
    const totalPages = data?.totalPages || 1;

    return (
        <div className="px-6 md:px-12 pt-20 pb-24 max-w-[1600px] mx-auto">
            <PageHeader
                title="Đăng ký"
                description="Video mới từ các kênh bạn theo dõi."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10">
                {isLoading
                    ? Array.from({ length: 8 }).map((_, i) => (
                          <VideoCardSkeleton key={i} />
                      ))
                    : videos.map((v) => <VideoCard key={v.videoId || v.id} video={v} />)}
            </div>

            {!isLoading && videos.length === 0 && (
                <EmptyState
                    icon={BellRing}
                    title="Chưa có video mới"
                    description="Đăng ký các kênh yêu thích để nhận thông báo và xem video mới ở đây."
                />
            )}

            {!isLoading && videos.length > 0 && (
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
