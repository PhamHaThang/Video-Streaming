import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useState } from "react";
import channelService from "../services/channelService";
import videoService from "../services/videoService";
import playlistService from "../services/playlistService";
import { subscriptionService } from "../services/otherServices";
import { useSubscription } from "../hooks/useSubscription";
import VideoCard from "../components/video/VideoCard";
import VideoCardSkeleton from "../components/video/VideoCardSkeleton";
import { useAuthStore } from "../stores/authStore";
import Avatar from "../components/common/Avatar";
import { formatViews, getInitials, getAvatarColor } from "../lib/utils";
import toast from "react-hot-toast";
import Pagination from "../components/ui/Pagination";
import EmptyState from "../components/ui/EmptyState";
import { Film, ListVideo, Play } from "lucide-react";

const tabs = ["Video", "Danh sách phát", "Giới thiệu"];
const pageSize = 8;

export default function ChannelPage() {
  const { id } = useParams();
  const { isAuthenticated, user, myChannel } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Video");

  const [videoPage, setVideoPage] = useState(0);
  const [playlistPage, setPlaylistPage] = useState(0);

  const { data: channel, isLoading } = useQuery({
    queryKey: ["channel", id],
    queryFn: () => channelService.getById(id),
    select: (res) => res.data?.data,
    enabled: !!id,
  });

  const { data: videosPage, isLoading: videosLoading } = useQuery({
    queryKey: ["channel-videos", id, videoPage],
    queryFn: () =>
      videoService.getByChannel(id, {
        page: videoPage,
        size: pageSize,
        sort: "newest",
      }),
    select: (res) => res.data?.data,
    enabled: !!id,
  });

  const { data: playlistsPage, isLoading: playlistsLoading } = useQuery({
    queryKey: ["channel-playlists", id, playlistPage],
    queryFn: () =>
      playlistService.getByChannel(id, {
        visibility: "PUBLIC",
        page: playlistPage,
        size: pageSize,
        sort: "newest",
      }),
    select: (res) => res.data?.data,
    enabled: !!id,
  });

  // Subscription
  const {
    isSubscribed,
    subscribe,
    unsubscribe,
    isPending: subscribePending,
  } = useSubscription(id);

  if (isLoading) {
    return (
      <div className="pt-14">
        <div className="h-44 md:h-56 bg-card skeleton" />
        <div className="px-6 md:px-12 max-w-400 mx-auto">
          <div className="flex gap-4 -mt-12">
            <div className="w-28 h-28 rounded-full skeleton border-4 border-background" />
            <div className="pt-4 space-y-2">
              <div className="h-8 skeleton rounded w-40" />
              <div className="h-4 skeleton rounded w-48" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="pt-20 text-center">
        <h2>Kênh không tồn tại</h2>
      </div>
    );
  }

  const channelBanner =
    channel.bannerUrl ||
    "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1200&h=300&fit=crop";
  const channelAvatar = channel.avatarUrl || "";
  const videos = videosPage?.data || [];
  const videoTotalPages = videosPage?.totalPages || 0;
  const playlists = playlistsPage?.data || [];
  const playlistTotalPages = playlistsPage?.totalPages || 0;

  // Determine if current user owns this channel
  // Compare against myChannel (fetched from /channels/me) for accuracy
  const isChannelOwner =
    isAuthenticated &&
    !!myChannel &&
    (myChannel.channelId === id ||
      myChannel.channelId === channel?.channelId);

  // videoCount: prefer channel.videoCount, fallback to paginated totalElements
  // If viewing own channel, also use myChannel data
  const ownData = isChannelOwner ? myChannel : null;
  const videoCount =
    channel.videoCount ||
    ownData?.videoCount ||
    videosPage?.totalElements ||
    0;

  // requireAuth helper
  const requireAuth = (fn) => {
    if (!isAuthenticated) { navigate("/login"); return; }
    fn();
  };

  return (
    <div className="pt-14">
      <div className="px-6 md:px-12 pt-6 max-w-400 mx-auto">
        <div className="relative h-44 md:h-56 rounded-2xl overflow-hidden bg-card border border-border">
          <img
            src={channelBanner}
            alt=""
            className="w-full h-full object-cover"
          />
        </div>

        <div className="mt-6 flex items-end gap-6 flex-wrap">
          <Avatar
            src={channelAvatar}
            name={channel.channelName}
            size="28"
            className="border-4 border-background -mt-12 ml-2"
            fontSize="36px"
          />
          <div className="flex-1 min-w-0">
            <h1
              style={{
                fontSize: 28,
                fontWeight: 500,
                letterSpacing: "-0.6px",
              }}>
              {channel.channelName}
            </h1>
            <div
              className="text-stone mt-1 flex items-center gap-3 flex-wrap"
              style={{ fontSize: 13 }}>
              <span>{channel.handle || channel.channelId}</span>
              <span className="w-0.5 h-0.5 rounded-full bg-stone" />
              <span>{formatViews(channel.subscriberCount)} người đăng ký</span>
              <span className="w-0.5 h-0.5 rounded-full bg-stone" />
              <span>{videoCount} video</span>
            </div>
            {channel.description && (
              <p
                className="mt-3 text-stone max-w-xl"
                style={{ fontSize: 14, lineHeight: 1.6 }}>
                {channel.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isChannelOwner ? (
              <Link
                to="/studio"
                className="h-10 px-5 rounded-full bg-card border border-border hover:bg-accent transition-colors flex items-center gap-2"
                style={{ fontSize: 13, fontWeight: 500 }}>
                Quản lý kênh
              </Link>
            ) : (
              <button
                onClick={() => requireAuth(() => isSubscribed ? unsubscribe() : subscribe())}
                disabled={subscribePending}
                className={`h-10 px-5 rounded-full transition-colors flex items-center gap-2 ${
                  isSubscribed
                    ? "bg-card text-foreground border border-border hover:bg-accent"
                    : "bg-stream-red text-white hover:bg-stream-red/90"
                }`}
                style={{ fontSize: 13, fontWeight: 500 }}>
                {isSubscribed && (
                  <Bell className="w-4 h-4" strokeWidth={1.75} />
                )}
                {isSubscribed ? "Đã đăng ký" : "Đăng ký"}
              </button>
            )}
          </div>
        </div>

        <div className="mt-8 flex gap-1 border-b border-border">
          {tabs.map((t) => {
            const active = t === activeTab;
            return (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className="relative h-10 px-4 transition-colors"
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: active ? "var(--foreground)" : "var(--stone)",
                }}>
                {t}
                {active && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground" />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-8 pb-24">
          {activeTab === "Video" && (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10">
                {videosLoading
                  ? Array.from({ length: 8 }).map((_, i) => (
                      <VideoCardSkeleton key={i} />
                    ))
                  : videos.map((v) => (
                      <VideoCard key={v.videoId || v.id} video={v} />
                    ))}
              </div>

              {!videosLoading && videos.length === 0 && (
                <EmptyState
                  icon={Film}
                  title="Chưa có video nào"
                  description="Kênh này chưa đăng tải bất kỳ video nào."
                />
              )}

              {!videosLoading && videos.length > 0 && (
                <Pagination
                  page={videoPage}
                  totalPages={videoTotalPages}
                  onPageChange={setVideoPage}
                  isLoading={videosLoading}
                />
              )}
            </div>
          )}

          {activeTab === "Danh sách phát" && (
            <div>
              {playlistsLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-48 bg-card rounded-xl border border-border animate-pulse"
                    />
                  ))}
                </div>
              ) : playlists.length === 0 ? (
                <EmptyState
                  icon={ListVideo}
                  title="Chưa có danh sách phát"
                  description="Kênh này chưa tạo danh sách phát công khai nào."
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {playlists.map((playlist) => (
                      <div
                        key={playlist.playlistId}
                        className="bg-card border border-border rounded-xl overflow-hidden group">
                        <Link
                          to={`/playlist/${playlist.playlistId}`}
                          className="block relative aspect-video bg-accent">
                          {playlist.thumbnailUrl ? (
                            <img
                              src={playlist.thumbnailUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full relative bg-accent overflow-hidden">
                              <img
                                src="https://images.unsplash.com/photo-1494232410401-ad00d5433cfa?w=400&fit=crop&q=60"
                                alt="Danh sách phát"
                                className="w-full h-full object-cover brightness-[0.35] group-hover:scale-105 transition-transform duration-500"
                              />
                             
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white font-medium">
                            Xem tất cả
                          </div>
                          <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/80 text-white text-xs rounded font-medium">
                            {playlist.videoCount || 0} video
                          </div>
                        </Link>
                        <div className="p-4">
                          <h3 className="font-semibold line-clamp-1">
                            {playlist.title}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2 min-h-10">
                            {playlist.description || "Không có mô tả"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Pagination
                    page={playlistPage}
                    totalPages={playlistTotalPages}
                    onPageChange={setPlaylistPage}
                    isLoading={playlistsLoading}
                  />
                </>
              )}
            </div>
          )}

          {activeTab === "Giới thiệu" && (
            <div className="max-w-2xl space-y-6">
              <div>
                <div
                  className="text-stone mb-2"
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}>
                  Mô tả
                </div>
                <p style={{ fontSize: 14, lineHeight: 1.6 }}>
                  {channel.description || "Chưa có mô tả"}
                </p>
              </div>
              <div>
                <div
                  className="text-stone mb-2"
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}>
                  Thống kê
                </div>
                <dl className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-card border border-border p-4">
                    <dt className="text-stone" style={{ fontSize: 12 }}>
                      Người đăng ký
                    </dt>
                    <dd
                      style={{
                        fontSize: 15,
                        fontWeight: 500,
                      }}>
                      {formatViews(channel.subscriberCount)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-card border border-border p-4">
                    <dt className="text-stone" style={{ fontSize: 12 }}>
                      Tổng lượt xem
                    </dt>
                    <dd
                      style={{
                        fontSize: 15,
                        fontWeight: 500,
                      }}>
                      {formatViews(channel.totalViews || 0)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
