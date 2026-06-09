import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Eye,
  Clock,
  Users,
  TrendingUp,
  ChevronDown,
  BarChart3,
  Video,
} from "lucide-react";
import analyticsService from "../../../services/analyticsService";
import videoService from "../../../services/videoService";
import EmptyState from "../../../components/ui/EmptyState";
import Select from "../../../components/ui/Select";
import { formatViews, PERIOD_OPTIONS } from "../../../lib/utils";

function MiniBarChart({ data = [], color = "#E63946" }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-[3px] h-32 w-full mt-4">
      {data.map((d, i) => (
        <div
          key={i}
          className="flex-1 rounded-t transition-all duration-300 hover:opacity-80 group relative"
          style={{
            height: `${Math.max((d.value / max) * 100, 4)}%`,
            background: color,
            opacity: 0.7 + (i / data.length) * 0.3,
          }}
          title={`${d.date}: ${d.value.toLocaleString()}`}>
          <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-card border border-border text-foreground rounded px-1.5 py-0.5 text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
            {d.date}: {d.value.toLocaleString()}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsTab({ channel }) {
  const [days, setDays] = useState(28);
  const navigate = useNavigate();

  const { data: overview, isLoading } = useQuery({
    queryKey: ["analytics", "overview", channel?.channelId, days],
    queryFn: () => analyticsService.getChannelOverview(channel.channelId, days),
    select: (res) => res.data?.data,
    enabled: !!channel?.channelId,
  });

  const { data: viewsSeries = [] } = useQuery({
    queryKey: ["analytics", "views", channel?.channelId, days],
    queryFn: () => {
      const e = new Date().toISOString().split("T")[0];
      const s = new Date(Date.now() - days * 86400000)
        .toISOString()
        .split("T")[0];
      return analyticsService.getChannelViews(channel.channelId, s, e);
    },
    select: (res) => res.data?.data || [],
    enabled: !!channel?.channelId,
  });

  const { data: subSeries = [] } = useQuery({
    queryKey: ["analytics", "subscribers", channel?.channelId, days],
    queryFn: () => {
      const e = new Date().toISOString().split("T")[0];
      const s = new Date(Date.now() - days * 86400000)
        .toISOString()
        .split("T")[0];
      return analyticsService.getSubscriberGrowth(channel.channelId, s, e);
    },
    select: (res) => res.data?.data || [],
    enabled: !!channel?.channelId,
  });

  const { data: videos = [] } = useQuery({
    queryKey: ["analytics", "my-videos-all"],
    queryFn: () =>
      videoService.getMyVideos({ page: 0, size: 10, sort: "newest" }),
    select: (res) => {
      const p = res.data?.data;
      return p?.data || p?.content || [];
    },
    enabled: !!channel?.channelId,
  });

  if (!channel)
    return (
      <EmptyState
        icon={BarChart3}
        title="Chưa có kênh"
        description="Bạn cần tạo kênh trước."
      />
    );

  if (isLoading)
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-border rounded w-56" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 bg-card border border-border rounded-xl"
            />
          ))}
        </div>
      </div>
    );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Thống kê kênh</h1>
        <div className="relative">
          <Select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            options={PERIOD_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} qua` }))}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: Eye,
            label: "Lượt xem",
            value: formatViews(overview?.totalViews),
            color: "#E63946",
          },
          {
            icon: Clock,
            label: "Giờ xem",
            value: `${(overview?.totalWatchTimeHours || 0).toFixed(1)}h`,
            color: "#1EAED8",
          },
          {
            icon: Users,
            label: "Đăng ký mới",
            value: formatViews(overview?.newSubscribers),
            color: "#2A9D8F",
          },
          {
            icon: TrendingUp,
            label: "Người xem duy nhất",
            value: formatViews(overview?.uniqueViewers),
            color: "#E9C46A",
          },
        ].map((s, i) => (
          <div key={i} className="p-5 rounded-xl border border-border bg-card">
            <div className="flex items-center gap-2 mb-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: s.color + "18" }}>
                <s.icon className="w-4 h-4" style={{ color: s.color }} />
              </div>
              <span
                className="text-muted-foreground"
                style={{ fontSize: 12, fontWeight: 500 }}>
                {s.label}
              </span>
            </div>
            <div className="font-semibold" style={{ fontSize: 24 }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border border-border bg-card">
          <h3 className="font-medium" style={{ fontSize: 15 }}>
            Lượt xem theo ngày
          </h3>
          {viewsSeries.length > 0 ? (
            <MiniBarChart data={viewsSeries} color="#E63946" />
          ) : (
            <div className="h-32 flex items-center justify-center text-muted-foreground text-sm">
              Chưa có dữ liệu
            </div>
          )}
        </div>
        <div className="p-6 rounded-xl border border-border bg-card">
          <h3 className="font-medium" style={{ fontSize: 15 }}>
            Tăng trưởng đăng ký
          </h3>
          {subSeries.length > 0 ? (
            <MiniBarChart data={subSeries} color="#2A9D8F" />
          ) : (
            <div className="h-32 flex items-center justify-center text-muted-foreground text-sm">
              Chưa có dữ liệu
            </div>
          )}
        </div>
      </div>

      {videos.length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="p-5 border-b border-border">
            <h3 className="font-medium" style={{ fontSize: 15 }}>
              Hiệu suất video
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th
                    className="text-left px-5 py-3 text-muted-foreground font-medium"
                    style={{ fontSize: 11 }}>
                    Video
                  </th>
                  <th
                    className="text-right px-5 py-3 text-muted-foreground font-medium"
                    style={{ fontSize: 11 }}>
                    Xem
                  </th>
                  <th
                    className="text-right px-5 py-3 text-muted-foreground font-medium"
                    style={{ fontSize: 11 }}>
                    Thích
                  </th>
                  <th
                    className="text-right px-5 py-3 text-muted-foreground font-medium"
                    style={{ fontSize: 11 }}>
                    Bình luận
                  </th>
                </tr>
              </thead>
              <tbody>
                {videos.map((v) => (
                  <tr
                    key={v.videoId || v.id}
                    className="border-b border-border/50 hover:bg-accent/30 transition-colors cursor-pointer"
                    onClick={() => navigate(`/watch/${v.videoId || v.id}`)}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-20 h-12 rounded-lg shrink-0 bg-muted overflow-hidden">
                          {v.thumbnailUrl ? (
                            <img
                              src={v.thumbnailUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Video className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
                            </div>
                          )}
                        </div>
                        <span
                          className="font-medium line-clamp-2"
                          style={{ fontSize: 13 }}>
                          {v.title}
                        </span>
                      </div>
                    </td>
                    <td
                      className="text-right px-5 py-3 text-muted-foreground"
                      style={{ fontSize: 13 }}>
                      {formatViews(v.statistics?.viewCount ?? v.viewCount ?? 0)}
                    </td>
                    <td
                      className="text-right px-5 py-3 text-muted-foreground"
                      style={{ fontSize: 13 }}>
                      {formatViews(v.statistics?.likeCount ?? v.likeCount ?? 0)}
                    </td>
                    <td
                      className="text-right px-5 py-3 text-muted-foreground"
                      style={{ fontSize: 13 }}>
                      {formatViews(v.statistics?.commentCount ?? v.commentCount ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
