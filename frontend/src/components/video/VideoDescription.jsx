import { useState } from "react";
import { formatViews, formatDate } from "../../lib/utils";

export default function VideoDescription({ video }) {
  const [descExpanded, setDescExpanded] = useState(false);

  if (!video) return null;

  return (
    <div className="mt-5 p-4 rounded-xl bg-card border border-border">
      <div
        className="flex items-center gap-3 text-muted-foreground mb-2"
        style={{ fontSize: 13 }}>
        <span>{formatViews(video.viewCount)} lượt xem</span>
        <span className="w-0.5 h-0.5 rounded-full bg-stone" />
        <span>
          {formatDate(video.publishedAt || video.createdAt)}
        </span>
      </div>
      <div className={descExpanded ? "" : "line-clamp-3"}>
        <p style={{ fontSize: 13, lineHeight: 1.7, whiteSpace: "pre-line" }}>
          {video.description || "Chưa có mô tả."}
        </p>
      </div>
      {video.description && video.description.length > 200 && (
        <button
          onClick={() => setDescExpanded(!descExpanded)}
          className="mt-2 text-stream-red hover:underline block"
          style={{ fontSize: 13, fontWeight: 500 }}>
          {descExpanded ? "Ẩn bớt" : "Xem thêm"}
        </button>
      )}
    </div>
  );
}
