import { Link } from "react-router-dom";
import { Play } from "lucide-react";

export default function FeaturedCard({ video }) {
    const thumbnailUrl =
        video.thumbnailUrl ||
        video.thumbnail_key ||
        "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800";
    const channelName =
        video.channelName || video.channel?.channelName || "Unknown";

    return (
        <article className="group cursor-pointer">
            <Link to={`/watch/${video.videoId || video.id}`}>
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-card border border-border">
                    <img
                        src={thumbnailUrl}
                        alt={video.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                        loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                        <button
                            className="w-14 h-14 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            style={{ backgroundColor: "rgba(230,57,70,0.9)" }}>
                            <Play
                                size={20}
                                fill="white"
                                className="text-white ml-0.5"
                                strokeWidth={0}
                            />
                        </button>
                    </div>
                </div>
            </Link>
            <div className="mt-4">
                <h3
                    className="line-clamp-2"
                    style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.4 }}>
                    {video.title}
                </h3>
                <p className="text-stone mt-2" style={{ fontSize: 13 }}>
                    {channelName}
                </p>
            </div>
        </article>
    );
}
