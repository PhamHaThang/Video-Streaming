import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import commentService from "../../services/commentService";
import Avatar from "../common/Avatar";
import CommentItem from "./CommentItem";

export default function CommentSection({
  videoId,
  channel,
  user,
  isAuthenticated,
  isChannelOwner,
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState("");
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Fetch comments
  const { data: comments = [], isLoading } = useQuery({
    queryKey: ["comments", videoId],
    queryFn: () => commentService.getByVideo(videoId, { limit: 20, sort: "newest" }),
    select: (res) => res.data?.data?.comments || [],
    enabled: !!videoId,
  });

  // Comment posting mutation
  const commentMutation = useMutation({
    mutationFn: (data) => commentService.create(data),
    onSuccess: () => {
      setCommentText("");
      queryClient.invalidateQueries({ queryKey: ["comments", videoId] });
      toast.success("Đã thêm bình luận");
    },
    onError: () => {
      toast.error("Không thể gửi bình luận");
    },
  });

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    if (!commentText.trim() || commentMutation.isPending) return;
    commentMutation.mutate({ videoId: videoId, content: commentText.trim() });
  };

  const handleGuestClick = () => {
    setShowLoginModal(!showLoginModal);
  };

  // Sort pinned comments first
  const sortedComments = [...comments].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  return (
    <div className="mt-8">
      <h3 className="mb-5" style={{ fontSize: 16, fontWeight: 600 }}>
        {comments.length} bình luận
      </h3>

      {/* Main Comment Form */}
      {isAuthenticated ? (
        <form onSubmit={handleCommentSubmit} className="flex gap-3 mb-8">
          <Avatar
            src={user?.avatarUrl}
            name={user?.displayName || user?.username}
            size="9"
            fontSize="11px"
          />
          <div className="flex-1">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Viết bình luận..."
              className="w-full h-10 px-4 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
              style={{ fontSize: 13 }}
            />
            {commentText && (
              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setCommentText("")}
                  className="h-8 px-4 rounded-full hover:bg-accent transition-colors"
                  style={{ fontSize: 13 }}>
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={commentMutation.isPending}
                  className="h-8 px-4 rounded-full bg-stream-red text-white hover:bg-[#C42E3A] transition-colors disabled:opacity-50"
                  style={{ fontSize: 13 }}>
                  {commentMutation.isPending ? "Đang gửi..." : "Bình luận"}
                </button>
              </div>
            )}
          </div>
        </form>
      ) : (
        <div className="relative mb-8">
          <div onClick={handleGuestClick} className="flex gap-3 cursor-pointer">
            <Avatar src={null} name="Guest" size="9" fontSize="11px" />
            <div className="flex-1">
              <input
                readOnly
                placeholder="Viết bình luận..."
                className="w-full h-10 px-4 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all cursor-pointer"
                style={{ fontSize: 13 }}
              />
            </div>
          </div>

          {/* Floating Sign-in Popover for guests */}
          {showLoginModal && (
            <>
              {/* Click outside capture overlay */}
              <div
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setShowLoginModal(false)}
              />
              {/* Popover Card */}
              <div className="absolute top-[48px] left-[48px] z-50 bg-[#1E1E1E] text-white rounded-[16px] p-6 max-w-xs w-full sm:w-[320px] shadow-2xl border border-white/10 text-center animate-fade-in">
                <h3 className="text-sm font-bold mb-1.5 tracking-tight text-white">
                  Bạn muốn tham gia thảo luận?
                </h3>
                <p className="text-white/50 text-[11px] mb-4">
                  Đăng nhập để chia sẻ cảm nghĩ của bạn về video.
                </p>
                <button
                  onClick={() => navigate("/login")}
                  className="w-full py-2 px-4 rounded-full bg-white text-black hover:bg-white/90 font-semibold transition-all duration-200 shadow-md text-xs active:scale-[0.98]">
                  Đăng nhập
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-6">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Đang tải bình luận...</p>
        ) : sortedComments.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có bình luận nào.</p>
        ) : (
          sortedComments.map((c) => (
            <CommentItem
              key={c.commentId || c.id}
              comment={c}
              videoId={videoId}
              channel={channel}
              user={user}
              isAuthenticated={isAuthenticated}
              isChannelOwner={isChannelOwner}
            />
          ))
        )}
      </div>
    </div>
  );
}
