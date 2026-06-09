import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { Compass } from "lucide-react";
import { recommendationService } from "../services/otherServices";
import videoService from "../services/videoService";
import { useCategories } from "../hooks/useCategories";
import VideoCard from "../components/video/VideoCard";
import VideoCardSkeleton from "../components/video/VideoCardSkeleton";
import PageHeader from "../components/layout/PageHeader";
import CategoryIcon from "../components/ui/CategoryIcon";
import Reveal from "../components/ui/Reveal";
import { useState } from "react";
import Pagination from "../components/ui/Pagination";
import EmptyState from "../components/ui/EmptyState";

export default function ExplorePage() {
  const [page, setPage] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  const categorySlugOrId = searchParams.get("category");

  // Fetch all categories for the grid
  const { categories: allCategories } = useCategories();

  // Derive the active category detail from already-loaded categories
  const categoryDetail = categorySlugOrId
    ? allCategories.find(
        (c) => c.slug === categorySlugOrId || c.id?.toString() === categorySlugOrId,
      )
    : null;

  const { data, isLoading } = useQuery({
    queryKey: ["explore", categorySlugOrId, page],
    queryFn: async () => {
      if (categorySlugOrId) {
        const res = await videoService.getByCategory(categorySlugOrId, { page, size: 20 });
        return {
          items: res.data?.data?.data || [],
          totalPages: res.data?.data?.totalPages || 0,
        };
      }
      const res = await recommendationService.getExplore({ page, size: 20 });
      const rawItems = res.data?.result?.items || [];
      const videoIds = rawItems.map((item) => item.video_id).filter(Boolean);

      if (videoIds.length === 0) {
        return {
          items: [],
          totalPages: 0,
        };
      }

      const detailsRes = await videoService.getVideosByIds(videoIds);
      const detailedVideos = detailsRes.data?.data || [];

      return {
        items: detailedVideos,
        totalPages: 1, // Explore feed recommendation is currently single-page
      };
    },
  });

  const videos = data?.items || [];
  const totalPages = data?.totalPages || 0;

  return (
    <div className="px-6 md:px-12 pt-20 pb-24 max-w-[1600px] mx-auto">
      <PageHeader
        overline={categoryDetail ? "Danh mục" : "Khám phá"}
        title={categoryDetail ? categoryDetail.name : "Duyệt"}
        description={
          categoryDetail
            ? `Khám phá các video trong danh mục ${categoryDetail.name}`
            : "Bản đồ yên tĩnh về những gì đang xảy ra trên Xemi ngay bây giờ."
        }
        action={<Compass className="w-5 h-5 text-stone" strokeWidth={1.75} />}
      />

      <Reveal
        className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-14"
        stagger={0.05}
        y={14}>
        {(allCategories || []).map((c) => {
          const slug = c.slug || c.id;
          const isActive = categorySlugOrId === String(slug);
          return (
            <button
              key={c.id || c.name}
              onClick={() => {
                if (isActive) {
                  navigate(`/explore`);
                } else {
                  navigate(`/explore?category=${slug}`);
                }
              }}
              className={`rounded-2xl border p-5 text-left transition-colors ${
                isActive
                  ? "bg-foreground text-background border-foreground"
                  : "bg-card border-border hover:bg-accent"
              }`}>
              <CategoryIcon name={c.iconUrl} className="w-5 h-5" strokeWidth={1.75} />
              <div className="mt-4" style={{ fontSize: 18, fontWeight: 500 }}>
                {c.name}
              </div>
              {c.videoCount != null && (
                <div className="mt-1" style={{ fontSize: 12, opacity: 0.6 }}>
                  {c.videoCount.toLocaleString()} video
                </div>
              )}
            </button>
          );
        })}
      </Reveal>

      {!categorySlugOrId && (
        <div
          className="text-stone mb-4"
          style={{
            fontSize: 11,
            fontWeight: 500,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}>
          Được đề xuất cho bạn
        </div>
      )}
      <Reveal
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10"
        stagger={0.04}
        y={14}>
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <VideoCardSkeleton key={i} />
            ))
          : videos.map((v) => <VideoCard key={v.videoId || v.id} video={v} />)}
      </Reveal>

      {videos.length > 0 && totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}

      {!isLoading && videos.length === 0 && (
        <EmptyState
          icon={Compass}
          title="Chưa có nội dung"
          description="Hiện chưa có nội dung khám phá nào lúc này."
        />
      )}
    </div>
  );
}
