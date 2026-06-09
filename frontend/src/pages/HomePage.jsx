import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import videoService from "../services/videoService";
import VideoCard from "../components/video/VideoCard";
import CategoryChips from "../components/ui/CategoryChips";
import Reveal from "../components/ui/Reveal";
import VideoCardSkeleton from "../components/video/VideoCardSkeleton";
import Pagination from "../components/ui/Pagination";
import EmptyState from "../components/ui/EmptyState";
import { Film } from "lucide-react";

export default function HomePage() {
  const [page, setPage] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState(null); // { name, slug } or null

  const { data, isLoading } = useQuery({
    queryKey: ["videos", "home", selectedCategory?.slug ?? "all", page],
    queryFn: () => {
      if (selectedCategory?.slug) {
        return videoService.getByCategory(selectedCategory.slug, {
          page,
          size: 16,
          sort: "createdAt,desc",
        });
      }
      return videoService.getVideos({ page, size: 16, sort: "createdAt,desc" });
    },
    select: (res) => res.data?.data || {},
  });

  const { data: featured } = useQuery({
    queryKey: ["videos", "featured"],
    queryFn: () => videoService.getTrending({ page: 0, size: 6 }),
    select: (res) => res.data?.data?.data || res.data?.data?.items || [],
  });

  const videos = data?.data || data?.content || [];
  const totalPages = data?.totalPages || 1;
  const featuredVideos = featured || [];

  const handleCategorySelect = (cat) => {
    // cat = { name, slug } — nếu "Tất cả" (slug=null) thì reset filter
    setSelectedCategory(cat.slug ? cat : null);
    setPage(0);
  };

  return (
    <>
      {/* Hero Banner */}
      <div className="relative h-[50vh] md:h-[60vh] w-full overflow-hidden bg-void mb-12">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 55% at 25% 30%, rgba(230,57,70,0.22) 0%, transparent 55%), radial-gradient(55% 45% at 80% 75%, rgba(30,174,219,0.10) 0%, transparent 70%), radial-gradient(40% 30% at 60% 10%, rgba(232,237,235,0.05) 0%, transparent 70%), var(--void)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.10]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(200,209,207,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(200,209,207,0.5) 1px, transparent 1px)",
            backgroundSize: "72px 72px",
            maskImage:
              "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
        />

        <div className="relative h-full flex flex-col justify-center px-6 md:px-16 lg:px-24">
          <div
            className="text-white/60 mb-4"
            style={{
              fontSize: 11,
              fontWeight: 500,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}>
            Nền tảng video trực tuyến
          </div>
          <h1
            className="text-white max-w-3xl"
            style={{
              fontSize: 48,
              fontWeight: 500,
              letterSpacing: "-1px",
              lineHeight: 1.1,
            }}>
            Khám phá, chia sẻ &amp; kết nối
          </h1>
          <p
            className="text-white/60 mt-6 max-w-xl"
            style={{ fontSize: 14, lineHeight: 1.6 }}>
            Xemi mang đến trải nghiệm xem video chất lượng cao với hệ thống gợi
            ý thông minh, tương tác trực tiếp và công cụ sáng tạo nội dung mạnh
            mẽ.
          </p>
        </div>
      </div>

      <div className="px-6 md:px-12 lg:px-16 pt-12 pb-24 max-w-[1600px] mx-auto">
        {/* Featured section */}
        {featuredVideos.length > 0 && (
          <div className="mb-16">
            <div className="flex items-end justify-between mb-6">
              <div>
                <div
                  className="text-stone mb-2"
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}>
                  Nổi bật
                </div>
                <h2
                  style={{
                    fontSize: 28,
                    fontWeight: 500,
                    letterSpacing: "-0.6px",
                  }}>
                  Video được chọn lọc
                </h2>
              </div>
            </div>

            <Reveal
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              stagger={0.06}
              y={16}>
              {featuredVideos.map((v) => (
                <VideoCard key={v.videoId || v.id} video={v} />
              ))}
            </Reveal>
          </div>
        )}

        {/* Category chips + video grid */}
        <div>
          <div className="flex items-end justify-between mb-6">
            <h2
              style={{
                fontSize: 28,
                fontWeight: 500,
                letterSpacing: "-0.6px",
              }}>
              {selectedCategory ? selectedCategory.name : "Duyệt video"}
            </h2>
          </div>
          <div className="mb-8">
            <CategoryChips onSelect={handleCategorySelect} />
          </div>

          {/* Video grid */}
          <Reveal
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10"
            stagger={0.04}
            y={14}>
            {isLoading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <VideoCardSkeleton key={i} />
                ))
              : videos.map((v, i) => (
                  <VideoCard key={v.videoId || v.id || i} video={v} />
                ))}
          </Reveal>

          {!isLoading && videos.length === 0 && (
            <EmptyState
              icon={Film}
              title="Chưa có video nào"
              description={
                selectedCategory
                  ? `Không có video nào trong danh mục "${selectedCategory.name}".`
                  : "Hãy là người đầu tiên upload video lên Xemi!"
              }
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
      </div>
    </>
  );
}
