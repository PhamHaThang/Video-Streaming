import { Link } from "react-router-dom";
import Avatar from "../common/Avatar";

export default function ChannelCard({ channel }) {
  const name = channel.channelName || channel.name || "Unknown";
  const handle = channel.handleName || channel.handle || "";
  const subscriberCount = channel.subscriberCount || 0;
  const videoCount = channel.videoCount || 0;

  return (
    <Link
      to={`/channel/${channel.channelId}`}
      className="group flex items-center gap-4 p-4 rounded-2xl border border-border bg-card/60 hover:bg-accent/60 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Avatar
        src={channel.avatarUrl || ""}
        name={name}
        size="14"
        className="shrink-0"
      />
      <div className="min-w-0 flex-1">
        <h3
          className="font-medium line-clamp-1 group-hover:text-stream-red transition-colors"
          style={{ fontSize: 14 }}>
          {name}
        </h3>
        {handle && (
          <p
            className="text-muted-foreground mt-0.5 truncate"
            style={{ fontSize: 12 }}>
            {handle}
          </p>
        )}
        <p className="text-stone mt-1" style={{ fontSize: 12 }}>
          {subscriberCount.toLocaleString()} người đăng ký
          {videoCount > 0 && ` · ${videoCount} video`}
        </p>
      </div>
    </Link>
  );
}
