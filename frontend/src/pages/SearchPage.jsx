import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  SlidersHorizontal,
  Search,
  Video,
  Users,
  LayoutGrid,
} from "lucide-react";
import { searchService } from "../services/otherServices";
import { useCategories } from "../hooks/useCategories";
import VideoCard from "../components/video/VideoCard";
import VideoCardSkeleton from "../components/video/VideoCardSkeleton";
import ChannelCard from "../components/channel/ChannelCard";
import Pagination from "../components/ui/Pagination";
import EmptyState from "../components/ui/EmptyState";
import SearchFilters, { FilterChip } from "../components/search/SearchFilters";

/* ─── Filter options ─── */
const typeFilters = [
  { label: "Tất cả", value: "all", icon: LayoutGrid },
  { label: "Video", value: "video", icon: Video },
  { label: "Kênh", value: "channel", icon: Users },
];

const sortFilters = [
  { label: "Liên quan nhất", value: "relevance" },
  { label: "Mới nhất", value: "date" },
  { label: "Xem nhiều nhất", value: "viewCount" },
  { label: "Đánh giá cao", value: "rating" },
];

const durationFilters = [
  { label: "Tất cả", value: "" },
  { label: "Dưới 4 phút", value: "short" },
  { label: "4 – 20 phút", value: "medium" },
  { label: "Trên 20 phút", value: "long" },
];

const dateFilters = [
  { label: "Bất kỳ", value: "" },
  { label: "Hôm nay", value: "today" },
  { label: "Tuần này", value: "week" },
  { label: "Tháng này", value: "month" },
  { label: "Năm nay", value: "year" },
];



/* ─── Main SearchPage component ─── */
export default function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get("q") || "";

  const [type, setType] = useState("all");
  const [sortBy, setSortBy] = useState("relevance");
  const [category, setCategory] = useState("");
  const [duration, setDuration] = useState("");
  const [uploadDate, setUploadDate] = useState("");
  const [page, setPage] = useState(0);

  // Reset page when filters change
  useEffect(() => {
    setPage(0);
  }, [type, sortBy, category, duration, uploadDate, q]);

  // Fetch categories
  const { categories } = useCategories();

  // Build search params
  const searchParams = {
    q,
    sort: sortBy,
    page,
    size: 20,
    ...(category && { category }),
    ...(duration && { duration }),
    ...(uploadDate && { uploadDate }),
  };

  // Fetch results
  const searchFn =
    type === "channel"
      ? searchService.searchChannels
      : type === "video"
        ? searchService.searchVideos
        : searchService.search;

  const { data, isLoading } = useQuery({
    queryKey: ["search", q, type, sortBy, category, duration, uploadDate, page],
    queryFn: () => searchFn(searchParams),
    select: (res) => res.data?.data || {},
    enabled: q.length > 0,
  });

  const videos = data?.videos || [];
  const channels = data?.channels || [];
  const totalResults = data?.totalResults || 0;
  const totalPages = data?.totalPages || 1;

  // Count active filters
  const activeFilterCount = [category, duration, uploadDate].filter(Boolean).length;

  return (
    <div className="px-6 md:px-12 pt-20 pb-24 max-w-[1400px] mx-auto">
      {/* Header */}
      <div
        className="text-muted-foreground mb-2"
        style={{
          fontSize: 11,
          fontWeight: 500,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
        }}>
        Kết quả tìm kiếm
      </div>
      <h1
        style={{
          fontSize: 28,
          fontWeight: 500,
          letterSpacing: "-0.6px",
        }}>
        &quot;{q}&quot;
      </h1>
      <div className="text-muted-foreground mt-2" style={{ fontSize: 13 }}>
        {isLoading
          ? "Đang tìm kiếm..."
          : `${totalResults.toLocaleString()} kết quả`}
      </div>

      {/* Type tabs */}
      <div className="mt-6 flex items-center gap-1.5 border-b border-border pb-0">
        {typeFilters.map((f) => {
          const active = f.value === type;
          const Icon = f.icon;
          return (
            <button
              key={f.value}
              onClick={() => setType(f.value)}
              className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition-all duration-150 ${
                active
                  ? "border-stream-red text-stream-red font-medium"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
              }`}
              style={{ fontSize: 13 }}>
              <Icon className="w-4 h-4" />
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Sort + Filter toggle bar */}
      <div className="mt-4 flex items-center justify-between flex-wrap gap-3">
        {/* Sort chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <SlidersHorizontal className="w-3.5 h-3.5 text-muted-foreground mr-0.5" />
          {sortFilters.map((f) => (
            <FilterChip
              key={f.value}
              active={f.value === sortBy}
              onClick={() => setSortBy(f.value)}>
              {f.label}
            </FilterChip>
          ))}
        </div>

      </div>

      <SearchFilters
        categories={categories}
        category={category}
        setCategory={setCategory}
        duration={duration}
        setDuration={setDuration}
        uploadDate={uploadDate}
        setUploadDate={setUploadDate}
        setSortBy={setSortBy}
        type={type}
      />

      {/* Results */}
      {/* Video results */}
      {(type === "all" || type === "video") && (
        <div className="mt-8">
          {type === "all" && videos.length > 0 && (
            <h2
              className="flex items-center gap-2 mb-4 text-muted-foreground"
              style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              <Video className="w-4 h-4" />
              Video ({videos.length})
            </h2>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10">
            {isLoading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <VideoCardSkeleton key={i} />
                ))
              : videos.map((v) => (
                  <VideoCard key={v.videoId || v.id} video={v} />
                ))}
          </div>
        </div>
      )}

      {/* Channel results */}
      {(type === "all" || type === "channel") && channels.length > 0 && (
        <div className={type === "all" && videos.length > 0 ? "mt-12" : "mt-8"}>
          {type === "all" && (
            <h2
              className="flex items-center gap-2 mb-4 text-muted-foreground"
              style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              <Users className="w-4 h-4" />
              Kênh ({channels.length})
            </h2>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {channels.map((c) => (
              <ChannelCard key={c.channelId || c.id} channel={c} />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!isLoading &&
        videos.length === 0 &&
        channels.length === 0 && (
          <EmptyState
            icon={Search}
            title="Không tìm thấy kết quả"
            description={`Không có kết quả nào khớp với "${q}"${activeFilterCount > 0 ? ". Thử xóa bớt bộ lọc." : ". Thử tìm kiếm với từ khóa khác."}`}
          />
        )}

      {/* Pagination */}
      {!isLoading && (videos.length > 0 || channels.length > 0) && (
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
