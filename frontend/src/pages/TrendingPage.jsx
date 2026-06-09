import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, Flame } from "lucide-react";
import videoService from "../services/videoService";
import VideoCard from "../components/video/VideoCard";
import VideoCardSkeleton from "../components/video/VideoCardSkeleton";
import PageHeader from "../components/layout/PageHeader";
import Pagination from "../components/ui/Pagination";
import EmptyState from "../components/ui/EmptyState";

export default function TrendingPage() {
    const [page, setPage] = useState(0);

    const { data, isLoading } = useQuery({
        queryKey: ["videos", "trending", page],
        queryFn: () => videoService.getTrending({ page, size: 20 }),
        select: (res) => res.data?.data || {},
    });

    const videos = data?.data || data?.items || data?.content || [];
    const totalPages = data?.totalPages || 1;

    return (
        <div className="px-6 md:px-12 pt-20 pb-24 max-w-[1400px] mx-auto">
            <PageHeader
                overline="Nóng nhất"
                title="Thịnh hành"
                description="Những video được xem nhiều nhất trên Xemi."
                action={
                    <div
                        className="hidden md:flex items-center gap-2 text-stone"
                        style={{ fontSize: 12 }}>
                        <Clock className="w-3.5 h-3.5 text-stream-red" />
                        <span>Cập nhật vài phút trước</span>
                    </div>
                }
            />
            <div className="space-y-6">
                {isLoading
                    ? Array.from({ length: 8 }).map((_, i) => (
                          <div key={i} className="flex items-start gap-6">
                              <div className="w-10" />
                              <div className="flex-1">
                                  <VideoCardSkeleton />
                              </div>
                          </div>
                      ))
                    : videos.map((v, i) => (
                          <div key={v.videoId || v.id} className="flex items-start gap-6">
                              <div
                                  className="w-10 text-right text-stone pt-3 flex-shrink-0"
                                  style={{
                                      fontFamily: "monospace",
                                      fontSize: 22,
                                      fontWeight: 500,
                                  }}>
                                  {String(page * 20 + i + 1).padStart(2, "0")}
                              </div>
                              <div className="flex-1">
                                  <VideoCard video={v} layout="row" />
                              </div>
                          </div>
                      ))}
            </div>

            {!isLoading && videos.length === 0 && (
                <EmptyState
                    icon={Flame}
                    title="Chưa có video thịnh hành"
                    description="Hãy quay lại sau để xem video đang hot nhất."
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
