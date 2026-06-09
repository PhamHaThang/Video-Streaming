import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import HlsPlayer from "../components/video/HlsPlayer";
import { ThumbsUp, ThumbsDown, Bookmark, Share2, Bell, BellRing, BellOff, ListPlus, EyeOff, MessageCircle } from "lucide-react";
import videoService from "../services/videoService";
import channelService from "../services/channelService";
import reactionService from "../services/reactionService";
import Avatar from "../components/common/Avatar";
import { subscriptionService } from "../services/otherServices";
import { recommendationService } from "../services/otherServices";
import { useWatchLater } from "../hooks/useWatchLater";
import { useSubscription } from "../hooks/useSubscription";
import VideoCard from "../components/video/VideoCard";
import VideoCardSkeleton from "../components/video/VideoCardSkeleton";
import { useAuthStore } from "../stores/authStore";
import { formatViews, timeAgo, formatDate, resolveMediaUrl } from "../lib/utils";
import toast from "react-hot-toast";
import PlaylistSaveModal from "../components/playlist/PlaylistSaveModal";
import VideoDescription from "../components/video/VideoDescription";
import CommentSection from "../components/comment/CommentSection";


export default function WatchPage() {
    const { id } = useParams();
    const { isAuthenticated, user } = useAuthStore();
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    // Helper: redirect to login if guest
    const requireAuth = (fn) => {
        if (!isAuthenticated) {
            navigate("/login");
            return;
        }
        fn();
    };
    const [sharePending, setSharePending] = useState(false);
    const [dismissedVideos, setDismissedVideos] = useState(new Set());
    const [playlistModalOpen, setPlaylistModalOpen] = useState(false);

    // Fetch video
    const { data: video, isLoading: videoLoading } = useQuery({
        queryKey: ["video", id],
        queryFn: () => videoService.getVideo(id),
        select: (res) => res.data?.data,
        enabled: !!id,
    });

    // Fetch channel
    const { data: channel } = useQuery({
        queryKey: ["channel", video?.channelId],
        queryFn: () => channelService.getById(video.channelId),
        select: (res) => res.data?.data,
        enabled: !!video?.channelId,
    });

    // Fetch similar videos
    const { data: similar, isLoading: similarLoading } = useQuery({
        queryKey: ["similar", id],
        queryFn: async () => {
            try {
                const res = await recommendationService.getSimilar(id, { limit: 8 });
                const rawItems = res.data?.result?.items || res.data?.data?.items || res.data?.data?.data || [];
                // Always filter out the current video from recommendations
                const videoIds = rawItems
                    .map((item) => item.video_id || item.videoId)
                    .filter((vid) => vid && vid !== id);

                if (videoIds.length > 0) {
                    const detailsRes = await videoService.getVideosByIds(videoIds);
                    const videos = detailsRes.data?.data || [];
                    // Double-guard: filter out the current video from fetched details
                    return videos.filter((v) => (v.id || v.videoId) !== id);
                }
            } catch (err) {
                console.error("Failed to fetch similar videos from recommendations, falling back...", err);
            }

            // Fallback: use explore feed (recommendation-based) instead of raw video list
            try {
                const fallbackRes = await recommendationService.getExplore({ top_k: 10 });
                const rawItems = fallbackRes.data?.result?.items || fallbackRes.data?.data?.items || [];
                const videoIds = rawItems
                    .map((item) => item.video_id || item.videoId)
                    .filter((vid) => vid && vid !== id);

                if (videoIds.length > 0) {
                    const detailsRes = await videoService.getVideosByIds(videoIds);
                    const videos = detailsRes.data?.data || [];
                    return videos.filter((v) => (v.id || v.videoId) !== id).slice(0, 8);
                }
            } catch (err) {
                console.error("Explore feed fallback failed:", err);
            }

            return [];
        },
        enabled: !!id,
        retry: 1,
        staleTime: 0,
        gcTime: 0,
    });

    // Record view (no auth required) + watch history (auth required)
    useEffect(() => {
        if (!id) return;
        reactionService.recordView(id).catch(() => {});
        if (isAuthenticated) {
            // Record to watch history (best-effort)
            reactionService.recordHistory({ videoId: id, watchedSeconds: 0 }).catch(() => {});
        }
    }, [id, isAuthenticated]);

    // Fetch reaction status
    // Backend returns: { videoId, userReaction: "LIKE"|"DISLIKE"|"NONE", likeCount, dislikeCount }
    const { data: reactionStatus } = useQuery({
        queryKey: ["reactionStatus", id],
        queryFn: () => reactionService.getReactionStatus(id),
        select: (res) => res.data?.data,
        enabled: !!id && isAuthenticated,
    });

    // Watch Later
    const { isSaved: isInWatchLater, toggle: toggleWatchLater, isPending: watchLaterPending } = useWatchLater(id);

    // Subscription
    const {
        isSubscribed,
        subscribe,
        unsubscribe,
        isPending: subscribePending,
    } = useSubscription(video?.channelId);

    // Like mutation
    const likeMutation = useMutation({
        mutationFn: () => reactionService.likeVideo(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["video", id] });
            queryClient.invalidateQueries({ queryKey: ["reactionStatus", id] });
        },
    });

    // Dislike mutation
    const dislikeMutation = useMutation({
        mutationFn: () => reactionService.dislikeVideo(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["video", id] });
            queryClient.invalidateQueries({ queryKey: ["reactionStatus", id] });
        },
    });

    // Toggle Bell notification mutation (best-effort, no bell state from backend)
    const [bellEnabled, setBellEnabled] = useState(true);
    const toggleBellMutation = useMutation({
        mutationFn: () => subscriptionService.toggleBell(video?.channelId, !bellEnabled),
        onSuccess: () => {
            setBellEnabled((prev) => !prev);
            toast.success(bellEnabled ? "Tắt thông báo cho kênh này" : "Bật thông báo cho kênh này");
        },
        onError: () => toast.error("Không thể thay đổi cài đặt thông báo"),
    });

    const handleComment = (e) => {
        e.preventDefault();
        if (!commentText.trim() || commentMutation.isPending) return;
        commentMutation.mutate({ videoId: id, content: commentText.trim() });
    };

    const handleWatchLater = () => toggleWatchLater();

    const handleShare = async () => {
        const shareUrl = window.location.href;
        const shareData = {
            title: video?.title || "Video",
            text: video?.description || "Xem video này",
            url: shareUrl,
        };

        try {
            setSharePending(true);
            if (navigator.share) {
                await navigator.share(shareData);
                return;
            }
            await navigator.clipboard.writeText(shareUrl);
            toast.success("Đã sao chép liên kết video");
        } catch (error) {
            if (error?.name !== "AbortError") {
                toast.error("Không thể chia sẻ video");
            }
        } finally {
            setSharePending(false);
        }
    };

    const relatedVideos = similar || [];

    // Is current user the channel owner?
    const isChannelOwner = isAuthenticated && channel && user &&
        (channel.userId === user.id || channel.ownerId === user.id);

    if (videoLoading) {
        return (
            <div className="px-6 md:px-12 pt-20 pb-24 max-w-400 mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-4">
                        <div className="aspect-video rounded-xl skeleton" />
                        <div className="h-6 skeleton rounded w-3/4" />
                        <div className="h-4 skeleton rounded w-1/2" />
                    </div>
                    <div className="space-y-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <VideoCardSkeleton key={i} layout="row" />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (!video) {
        return (
            <div className="px-6 pt-20 pb-24 text-center">
                <h2 className="text-lg font-medium">Video không tồn tại</h2>
            </div>
        );
    }

    return (
        <div className="px-4 md:px-8 lg:px-12 pt-16 pb-24 max-w-400 mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main content */}
                <div className="lg:col-span-2">
                    {/* Video Player */}
                    <div className="rounded-2xl overflow-hidden bg-black border border-border">
                        <HlsPlayer
                            src={resolveMediaUrl(video.hlsUrl) || resolveMediaUrl(video.videoUrl) || video.video_key}
                            title={video.title}
                        />
                    </div>

                    {/* Tags */}
                    {video.tags && video.tags.length > 0 && (
                        <div className="mt-5 flex flex-wrap gap-2 text-xs font-medium text-stream-red">
                            {video.tags.slice(0, 3).map((tag, idx) => (
                                <span
                                    key={idx}
                                    onClick={() => navigate(`/search?q=${encodeURIComponent(tag)}`)}
                                    className="hover:underline cursor-pointer">
                                    #{tag}
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Title */}
                    <h1
                        className={`${video.tags && video.tags.length > 0 ? "mt-2" : "mt-5"} text-lg font-semibold`}
                        style={{ lineHeight: 1.4, letterSpacing: "-0.3px" }}>
                        {video.title}
                    </h1>

                    {/* Meta and actions */}
                    <div className="mt-4 flex flex-wrap items-center gap-4">
                        {/* Channel info */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <Link to={`/channel/${video.channelId}`} className="shrink-0">
                                <Avatar 
                                    src={channel?.avatarUrl} 
                                    name={channel?.channelName || video.channelName || "Kênh"} 
                                    size="10" 
                                />
                            </Link>
                            <div className="min-w-0">
                                <Link
                                    to={`/channel/${video.channelId}`}
                                    className="font-medium hover:text-stream-red transition-colors line-clamp-1"
                                    style={{ fontSize: 14 }}>
                                    {channel?.channelName ||
                                        video.channelName ||
                                        "Kênh"}
                                </Link>
                                <p
                                    className="text-muted-foreground"
                                    style={{ fontSize: 12 }}>
                                    {formatViews(channel?.subscriberCount)}{" "}
                                    người đăng ký
                                </p>
                            </div>
                            <div className="ml-3 flex items-center gap-2">
                                    {isChannelOwner ? (
                                        <Link
                                            to="/studio"
                                            className="h-9 px-5 rounded-full bg-card border border-border hover:bg-accent transition-all flex items-center gap-2"
                                            style={{ fontSize: 13, fontWeight: 500 }}>
                                            Quản lý kênh
                                        </Link>
                                    ) : (
                                        <>
                                            <button
                                                onClick={() => requireAuth(() => isSubscribed ? unsubscribe() : subscribe())}
                                                disabled={subscribePending}
                                                className={`h-9 px-5 rounded-full transition-all flex items-center gap-2 ${isSubscribed ? "bg-card border border-border hover:bg-accent" : "bg-foreground text-background hover:opacity-90"}`}
                                                style={{ fontSize: 13, fontWeight: 500 }}>
                                                {isSubscribed ? (
                                                    <><BellOff className="w-4 h-4" /> Đã đăng ký</>
                                                ) : (
                                                    <><BellRing className="w-4 h-4" /> Đăng ký</>
                                                )}
                                            </button>
                                            {isAuthenticated && isSubscribed && (
                                                <button
                                                    onClick={() => toggleBellMutation.mutate()}
                                                    disabled={toggleBellMutation.isPending}
                                                    title={bellEnabled ? "Tắt thông báo" : "Bật thông báo"}
                                                    className={`h-9 w-9 rounded-full border flex items-center justify-center transition-all ${bellEnabled ? "bg-stream-red/10 border-stream-red/30 text-stream-red hover:bg-stream-red/20" : "bg-card border-border hover:bg-accent text-foreground/50"}`}>
                                                    {bellEnabled ? (
                                                        <Bell className="w-4 h-4 fill-current" />
                                                    ) : (
                                                        <Bell className="w-4 h-4" />
                                                    )}
                                                </button>
                                            )}
                                        </>
                                    )}
                                </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2">
                            <div className="flex items-center h-9 rounded-full border border-border overflow-hidden">
                                <button
                                    onClick={() => requireAuth(() => likeMutation.mutate())}
                                    disabled={likeMutation.isPending}
                                    className={`h-full px-4 flex items-center gap-1.5 hover:bg-accent transition-colors ${reactionStatus?.userReaction === "LIKE" ? "text-stream-red" : ""}`}
                                    style={{ fontSize: 13 }}>
                                    {reactionStatus?.userReaction === "LIKE" ? (
                                        <ThumbsUp className="w-4 h-4 fill-current" />
                                    ) : (
                                        <ThumbsUp className="w-4 h-4" />
                                    )}
                                    {formatViews(reactionStatus?.likeCount ?? video.likeCount)}
                                </button>
                                <div className="w-px h-5 bg-border" />
                                <button
                                    onClick={() => requireAuth(() => dislikeMutation.mutate())}
                                    disabled={dislikeMutation.isPending}
                                    className={`h-full px-3 hover:bg-accent transition-colors ${reactionStatus?.userReaction === "DISLIKE" ? "text-stream-red" : ""}`}>
                                    {reactionStatus?.userReaction === "DISLIKE" ? (
                                        <ThumbsDown className="w-4 h-4 fill-current" />
                                    ) : (
                                        <ThumbsDown className="w-4 h-4" />
                                    )}
                                </button>
                            </div>
                            <button
                                onClick={() => requireAuth(handleWatchLater)}
                                disabled={watchLaterPending}
                                className={`h-9 px-4 rounded-full border transition-colors flex items-center gap-1.5 ${
                                    isInWatchLater
                                        ? "border-stream-red/40 bg-stream-red/10 text-stream-red hover:bg-stream-red/20"
                                        : "border-border hover:bg-accent"
                                }`}
                                style={{ fontSize: 13 }}>
                                <Bookmark
                                    className={`w-4 h-4 ${isInWatchLater ? "fill-current" : ""}`}
                                />
                                <span className="hidden sm:inline">
                                    {isInWatchLater ? "Đã lưu" : "Lưu"}
                                </span>
                            </button>
                            <button
                                onClick={() => requireAuth(() => setPlaylistModalOpen(true))}
                                className="h-9 px-4 rounded-full border border-border hover:bg-accent transition-colors flex items-center gap-1.5"
                                style={{ fontSize: 13 }}>
                                <ListPlus className="w-4 h-4" />
                                <span className="hidden sm:inline">Lưu vào playlist</span>
                            </button>
                            <button
                                onClick={handleShare}
                                disabled={sharePending}
                                className="h-9 px-4 rounded-full border border-border hover:bg-accent transition-colors flex items-center gap-1.5"
                                style={{ fontSize: 13 }}>
                                <Share2 className="w-4 h-4" />
                                <span className="hidden sm:inline">
                                    {sharePending
                                        ? "Đang chia sẻ..."
                                        : "Chia sẻ"}
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* Description */}
                    <VideoDescription video={video} />

                    {/* Comments */}
                    <CommentSection
                        videoId={id}
                        channel={channel}
                        user={user}
                        isAuthenticated={isAuthenticated}
                        isChannelOwner={isChannelOwner}
                    />
                </div>

                {/* Sidebar — related videos */}
                <div className="space-y-5">
                    <h3 className="font-medium" style={{ fontSize: 14 }}>
                        Video liên quan
                    </h3>
                    {similarLoading
                        ? Array.from({ length: 4 }).map((_, i) => (
                              <VideoCardSkeleton key={i} layout="row" />
                          ))
                        : relatedVideos
                              .filter((v) => !dismissedVideos.has(v.videoId || v.id))
                              .map((v) => (
                                  <div key={v.videoId || v.id} className="group/rec relative animate-fade-in">
                                      <VideoCard video={v} layout="row" />
                                      {isAuthenticated && (
                                          <button
                                              onClick={(e) => {
                                                  e.preventDefault();
                                                  e.stopPropagation();
                                                  setDismissedVideos((prev) => new Set([...prev, v.videoId || v.id]));
                                                  recommendationService.sendFeedback({
                                                      videoId: v.videoId || v.id,
                                                      type: "not_interested",
                                                      sourceVideoId: id,
                                                  }).catch(() => {});
                                                  toast.success("Đã ẩn gợi ý này");
                                              }}
                                              className="absolute top-1 right-1 w-7 h-7 rounded-full bg-card/90 border border-border/70 flex items-center justify-center opacity-0 group-hover/rec:opacity-100 transition-opacity hover:bg-accent"
                                              title="Không quan tâm">
                                              <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                                          </button>
                                      )}
                                  </div>
                              ))
                    }
                    {!similarLoading &&
                        relatedVideos.filter((v) => !dismissedVideos.has(v.videoId || v.id)).length === 0 && (
                            <div className="flex flex-col items-center justify-center py-10 px-4 rounded-2xl border border-dashed border-border text-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center">
                                    <MessageCircle className="w-5 h-5 text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="font-medium" style={{ fontSize: 13 }}>
                                        Chưa có video liên quan
                                    </p>
                                    <p className="text-muted-foreground mt-1" style={{ fontSize: 12, lineHeight: 1.5 }}>
                                        Hệ thống chưa tìm thấy gợi ý phù hợp cho video này.
                                    </p>
                                </div>
                            </div>
                        )}
                </div>

            </div>
            
            <PlaylistSaveModal
                videoId={id}
                isOpen={playlistModalOpen}
                onClose={() => setPlaylistModalOpen(false)}
            />
        </div>
    );
}
