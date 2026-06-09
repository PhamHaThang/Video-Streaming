import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import toast from "react-hot-toast";
import { formatViews, formatDuration, timeAgo, getAvatar, resolveMediaUrl } from "../../lib/utils";
import Avatar from "../common/Avatar";
import { useWatchLater } from "../../hooks/useWatchLater";

export default function VideoCard({ video, layout = "grid" }) {
    const { isAuthenticated } = useAuthStore();
    const [hovered, setHovered] = useState(false);
    const videoId = video.videoId || video.id;

    const thumbnailUrl =
        resolveMediaUrl(video.thumbnailUrl) ||
        resolveMediaUrl(video.thumbnail_key) ||
        "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800";
    const channelAvatar =
        video.channelAvatarUrl || video.channel?.avatarUrl || "";
    const channelName =
        video.channelName || video.channel?.channelName || "Unknown";
    const channelId = video.channelId || video.channel?.channelId || "";

    const { isSaved, toggle: toggleWatchLater, isPending: watchLaterPending } = useWatchLater(videoId);

    const handleWatchLater = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isAuthenticated) {
            toast.error("Vui lòng đăng nhập để dùng tính năng này");
            return;
        }
        toggleWatchLater();
    };


    if (layout === "row") {
        return (
            <div className="flex gap-4 cursor-pointer group">
                <div className="relative shrink-0 w-44 md:w-60 aspect-video rounded-xl overflow-hidden bg-card border border-border">
                    <Link
                        to={`/watch/${videoId}`}
                        className="block w-full h-full">
                        <img
                            src={thumbnailUrl}
                            alt={video.title}
                            className="w-full h-full object-cover"
                            loading="lazy"
                        />
                        {video.duration > 0 && (
                            <div
                                className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-white"
                                style={{ fontSize: 11, backgroundColor: "rgba(0,0,0,0.65)" }}>
                                {formatDuration(video.duration)}
                            </div>
                        )}
                    </Link>
                    {/* Save button on thumbnail */}
                    <button
                        onClick={handleWatchLater}
                        disabled={watchLaterPending}
                        title={isSaved ? "Bỏ lưu" : "Lưu vào xem sau"}
                        className={`absolute top-2 right-2 w-8 h-8 rounded-full backdrop-blur-sm text-white opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center
                            ${isSaved ? "bg-stream-red/80 hover:bg-stream-red" : "bg-black/60 hover:bg-black/80"}`}>
                        <Bookmark className={`w-4 h-4 ${isSaved ? "fill-white" : ""}`} />
                    </button>
                </div>
                <div className="min-w-0 flex-1 py-1">
                    <Link to={`/watch/${videoId}`}>
                        <h3
                            className="line-clamp-2"
                            style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.4 }}>
                            {video.title}
                        </h3>
                    </Link>
                    <div className="text-stone mt-1 flex items-center gap-1.5" style={{ fontSize: 12 }}>
                        <span>{formatViews(video.viewCount)} lượt xem</span>
                        <span className="w-0.5 h-0.5 rounded-full bg-stone" />
                        <span>{timeAgo(video.publishedAt || video.createdAt)}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                        <Link
                            to={channelId ? `/channel/${channelId}` : "#"}
                            className="flex items-center gap-2 min-w-0"
                            onClick={(e) => e.stopPropagation()}>
                            <Avatar src={channelAvatar || getAvatar(channelName)} name={channelName} size="6" fontSize="8px" />
                            <span className="text-stone truncate" style={{ fontSize: 12 }}>
                                {channelName}
                            </span>
                        </Link>
                        {/* Save button with label */}
                        <button
                            onClick={handleWatchLater}
                            disabled={watchLaterPending}
                            title={isSaved ? "Bỏ lưu" : "Lưu vào xem sau"}
                            className={`shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full border transition-all
                                ${isSaved
                                    ? "border-stream-red/50 bg-stream-red/10 text-stream-red hover:bg-stream-red/20"
                                    : "border-border hover:bg-accent text-foreground"
                                }`}
                            style={{ fontSize: 12 }}>
                            <Bookmark className={`w-4 h-4 ${isSaved ? "fill-stream-red text-stream-red" : ""}`} />
                            {isSaved ? "Đã lưu" : "Lưu"}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ── Grid layout ─────────────────────────────────────────────
    return (
        <article
            className="group cursor-pointer animate-fade-in"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}>
            <div className="relative">
                <Link to={`/watch/${videoId}`}>
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-card border border-border">
                        <img
                            src={thumbnailUrl}
                            alt={video.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                            loading="lazy"
                        />
                        {video.duration > 0 && (
                            <div
                                className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-white"
                                style={{
                                    fontSize: 11,
                                    backgroundColor: "rgba(0,0,0,0.65)",
                                    backdropFilter: "blur(8px)",
                                }}>
                                {formatDuration(video.duration)}
                            </div>
                        )}
                    </div>
                </Link>

                {/* Save button — always show if saved, else show on hover */}
                <button
                    onClick={handleWatchLater}
                    disabled={watchLaterPending}
                    title={isSaved ? "Bỏ lưu" : "Lưu vào xem sau"}
                    className={`absolute top-2 right-2 w-9 h-9 rounded-full backdrop-blur-sm flex items-center justify-center transition-all duration-200
                        ${isSaved
                            ? "bg-stream-red/85 hover:bg-stream-red opacity-100"
                            : "bg-black/60 hover:bg-black/80 opacity-0 group-hover:opacity-100"
                        }`}>
                    <Bookmark
                        className={`w-4 h-4 transition-all ${
                            isSaved ? "fill-white text-white scale-110" : "text-white"
                        }`}
                    />
                </button>
            </div>

            <div className="mt-3 flex gap-3">
                <Link
                    to={channelId ? `/channel/${channelId}` : "#"}
                    className="w-9 h-9 rounded-full overflow-hidden bg-muted shrink-0"
                    onClick={(e) => e.stopPropagation()}>
                    <img
                        src={channelAvatar || getAvatar(channelName)}
                        alt={channelName}
                        className="w-full h-full object-cover"
                    />
                </Link>
                <div className="min-w-0 flex-1">
                    <Link to={`/watch/${videoId}`}>
                        <h3
                            className="line-clamp-2"
                            style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.4 }}>
                            {video.title}
                        </h3>
                    </Link>
                    <Link
                        to={channelId ? `/channel/${channelId}` : "#"}
                        className="mt-1 text-stone hover:text-foreground transition-colors block"
                        style={{ fontSize: 12 }}>
                        {channelName}
                    </Link>
                    <div className="text-stone flex items-center gap-1.5" style={{ fontSize: 12 }}>
                        <span>{formatViews(video.viewCount)} lượt xem</span>
                        <span className="w-0.5 h-0.5 rounded-full bg-stone" />
                        <span>{timeAgo(video.publishedAt || video.createdAt)}</span>
                    </div>
                </div>
            </div>
        </article>
    );
}
