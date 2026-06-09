import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import {
  Eye,
  Clock,
  Users,
  TrendingUp,
  ThumbsUp,
  MessageSquare,
  Video,
} from "lucide-react";
import analyticsService from "../../../services/analyticsService";
import videoService from "../../../services/videoService";
import Select from "../../../components/ui/Select";
import { formatViews, PERIOD_OPTIONS } from "../../../lib/utils";

function MiniBarChart({ data = [], color = "#E63946" }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-[3px] h-28 w-full mt-3">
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

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="p-5 rounded-xl border border-border bg-card hover:border-stream-red/20 transition-colors">
      <div className="flex items-center gap-3 mb-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center"
          style={{ background: color + "18" }}>
          <Icon className="w-4.5 h-4.5" style={{ color }} />
        </div>
        <span
          className="text-muted-foreground"
          style={{ fontSize: 12, fontWeight: 500 }}>
          {label}
        </span>
      </div>
      <div
        className="font-semibold"
        style={{ fontSize: 26, letterSpacing: "-0.5px" }}>
        {value}
      </div>
      {sub && (
        <p className="text-muted-foreground mt-1" style={{ fontSize: 11 }}>
          {sub}
        </p>
      )}
    </div>
  );
}

export default function DashboardTab({ channel }) {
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
      const end = new Date().toISOString().split("T")[0];
      const start = new Date(Date.now() - days * 86400000)
        .toISOString()
        .split("T")[0];
      return analyticsService.getChannelViews(channel.channelId, start, end);
    },
    select: (res) => res.data?.data || [],
    enabled: !!channel?.channelId,
  });

  const { data: subSeries = [] } = useQuery({
    queryKey: ["analytics", "subscribers", channel?.channelId, days],
    queryFn: () => {
      const end = new Date().toISOString().split("T")[0];
      const start = new Date(Date.now() - days * 86400000)
        .toISOString()
        .split("T")[0];
      return analyticsService.getSubscriberGrowth(
        channel.channelId,
        start,
        end,
      );
    },
    select: (res) => res.data?.data || [],
    enabled: !!channel?.channelId,
  });

  const { data: topVideos = [] } = useQuery({
    queryKey: ["analytics", "top-videos", channel?.channelId],
    queryFn: () =>
      videoService.getMyVideos({ page: 0, size: 5, sort: "newest" }),
    select: (res) => {
      const p = res.data?.data;
      return p?.data || p?.content || [];
    },
    enabled: !!channel?.channelId,
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-border rounded w-56" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 bg-card border border-border rounded-xl"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Tổng quan kênh</h1>
          <p className="text-muted-foreground mt-1" style={{ fontSize: 13 }}>
            Số liệu hiệu suất kênh của bạn
          </p>
        </div>
        <div className="relative">
          <Select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            options={PERIOD_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} qua` }))}
          />
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Eye}
          label="Lượt xem"
          value={formatViews(overview?.totalViews)}
          color="#E63946"
          sub={`${days} ngày qua`}
        />
        <StatCard
          icon={Clock}
          label="Thời gian xem"
          value={`${(overview?.totalWatchTimeHours || 0).toFixed(1)}h`}
          color="#1EAED8"
          sub="Tổng giờ xem"
        />
        <StatCard
          icon={Users}
          label="Người đăng ký mới"
          value={formatViews(overview?.newSubscribers)}
          color="#2A9D8F"
          sub={`${days} ngày qua`}
        />
        <StatCard
          icon={TrendingUp}
          label="Người xem duy nhất"
          value={formatViews(overview?.uniqueViewers)}
          color="#E9C46A"
          sub="Unique viewers"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border border-border bg-card">
          <h3 className="font-medium mb-1" style={{ fontSize: 15 }}>
            Lượt xem theo ngày
          </h3>
          <p className="text-muted-foreground" style={{ fontSize: 11 }}>
            {days} ngày gần nhất
          </p>
          {viewsSeries.length > 0 ? (
            <MiniBarChart data={viewsSeries} color="#E63946" />
          ) : (
            <div className="h-28 flex items-center justify-center text-muted-foreground text-sm">
              Chưa có dữ liệu
            </div>
          )}
        </div>
        <div className="p-6 rounded-xl border border-border bg-card">
          <h3 className="font-medium mb-1" style={{ fontSize: 15 }}>
            Tăng trưởng đăng ký
          </h3>
          <p className="text-muted-foreground" style={{ fontSize: 11 }}>
            {days} ngày gần nhất
          </p>
          {subSeries.length > 0 ? (
            <MiniBarChart data={subSeries} color="#2A9D8F" />
          ) : (
            <div className="h-28 flex items-center justify-center text-muted-foreground text-sm">
              Chưa có dữ liệu
            </div>
          )}
        </div>
      </div>

      {/* Latest videos */}
      {topVideos.length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="p-5 border-b border-border">
            <h3 className="font-medium" style={{ fontSize: 15 }}>
              Video gần đây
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
                    <Eye className="w-3.5 h-3.5 inline mr-1" />
                    Xem
                  </th>
                  <th
                    className="text-right px-5 py-3 text-muted-foreground font-medium"
                    style={{ fontSize: 11 }}>
                    <ThumbsUp className="w-3.5 h-3.5 inline mr-1" />
                    Thích
                  </th>
                  <th
                    className="text-right px-5 py-3 text-muted-foreground font-medium"
                    style={{ fontSize: 11 }}>
                    <MessageSquare className="w-3.5 h-3.5 inline mr-1" />
                    Bình luận
                  </th>
                </tr>
              </thead>
              <tbody>
                {topVideos.map((v) => (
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
