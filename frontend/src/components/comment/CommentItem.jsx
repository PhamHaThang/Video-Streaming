import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ThumbsUp,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Pin,
  PinOff,
  Trash2,
  Pencil,
  Heart,
} from "lucide-react";
import Avatar from "../common/Avatar";
import { timeAgo } from "../../lib/utils";
import commentService from "../../services/commentService";

export default function CommentItem({
  comment,
  videoId,
  channel,
  user,
  isAuthenticated,
  isChannelOwner,
}) {
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content || "");
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [showReplies, setShowReplies] = useState(false);
  const [replies, setReplies] = useState([]);
  const [isRepliesLoading, setIsRepliesLoading] = useState(false);

  // Edit Comment
  const editCommentMutation = useMutation({
    mutationFn: ({ commentId, content }) =>
      commentService.updateComment(commentId, { content }),
    onSuccess: () => {
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ["comments", videoId] });
      toast.success("Đã cập nhật bình luận");
      if (comment.parentId) {
        // If this is a reply, refresh parent's replies
        fetchReplies();
      }
    },
    onError: () => toast.error("Không thể chỉnh sửa bình luận"),
  });

  // Delete Comment
  const deleteCommentMutation = useMutation({
    mutationFn: (commentId) => commentService.deleteComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", videoId] });
      toast.success("Đã xóa bình luận");
      if (comment.parentId) {
        // If this is a reply, refresh parent's replies
        fetchReplies();
      }
    },
    onError: () => toast.error("Không thể xóa bình luận"),
  });

  // Pin Comment
  const pinMutation = useMutation({
    mutationFn: (commentId) => commentService.pinComment(commentId, videoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", videoId] });
      toast.success("Đã cập nhật ghim bình luận");
    },
    onError: () => toast.error("Không thể ghim bình luận"),
  });

  // Heart Comment
  const heartMutation = useMutation({
    mutationFn: (commentId) => commentService.heart(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", videoId] });
      toast.success("Cập nhật trạng thái thả tim thành công");
      if (comment.parentId) {
        fetchReplies();
      }
    },
    onError: () => toast.error("Không thể cập nhật thả tim"),
  });

  // Reply Mutation
  const replyMutation = useMutation({
    mutationFn: (data) => commentService.create(data),
    onSuccess: () => {
      setReplyText("");
      setIsReplying(false);
      queryClient.invalidateQueries({ queryKey: ["comments", videoId] });
      fetchReplies();
      setShowReplies(true);
      toast.success("Đã trả lời bình luận");
    },
    onError: () => toast.error("Không thể gửi phản hồi"),
  });

  const fetchReplies = useCallback(async () => {
    setIsRepliesLoading(true);
    try {
      const res = await commentService.getReplies(comment.commentId || comment.id, { limit: 10 });
      const items = res.data?.data?.replies || res.data?.data?.comments || res.data?.data || [];
      setReplies(Array.isArray(items) ? items : []);
    } catch {
      setReplies([]);
    } finally {
      setIsRepliesLoading(false);
    }
  }, [comment.commentId, comment.id]);

  const handleToggleReplies = () => {
    const nextShow = !showReplies;
    setShowReplies(nextShow);
    if (nextShow && replies.length === 0) {
      fetchReplies();
    }
  };

  const handleReplySubmit = (e) => {
    e.preventDefault();
    if (!replyText.trim() || replyMutation.isPending) return;
    replyMutation.mutate({
      videoId,
      content: replyText.trim(),
      parentId: comment.commentId || comment.id,
    });
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editText.trim() || editCommentMutation.isPending) return;
    editCommentMutation.mutate({
      commentId: comment.commentId || comment.id,
      content: editText.trim(),
    });
  };

  const hasReplies = comment.replyCount > 0 || comment.repliesCount > 0;

  return (
    <div className={`animate-fade-in rounded-xl transition-colors ${comment.isPinned ? "bg-primary/5 border border-primary/20 p-3" : ""}`}>
      {/* Pin badge */}
      {comment.isPinned && (
        <div className="flex items-center gap-1.5 text-primary mb-2" style={{ fontSize: 11 }}>
          <Pin className="w-3 h-3" />
          <span className="font-medium">Bình luận được ghim</span>
        </div>
      )}

      <div className="flex gap-3">
        <Avatar
          src={comment.user?.avatarUrl || comment.userAvatarUrl}
          name={comment.user?.displayName || comment.displayName || comment.username}
          size="8"
          fontSize="11px"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-medium" style={{ fontSize: 13 }}>
                {comment.user?.displayName || comment.displayName || "Ẩn danh"}
              </span>
              <span className="text-muted-foreground" style={{ fontSize: 11 }}>
                {timeAgo(comment.createdAt)}
              </span>
            </div>
            {/* Actions */}
            {(isChannelOwner || (isAuthenticated && (comment.user?.userId === user?.id || comment.userId === user?.id))) && (
              <div className="flex items-center gap-1 shrink-0">
                {isChannelOwner && !comment.parentId && (
                  <button
                    onClick={() => pinMutation.mutate(comment.commentId || comment.id)}
                    disabled={pinMutation.isPending}
                    title={comment.isPinned ? "Bỏ ghim" : "Ghim bình luận"}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                      comment.isPinned
                        ? "text-primary bg-primary/10 hover:bg-primary/20"
                        : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                    }`}>
                    {comment.isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                  </button>
                )}
                {isAuthenticated && (comment.user?.userId === user?.id || comment.userId === user?.id) && (
                  <button
                    onClick={() => {
                      setIsEditing(true);
                      setEditText(comment.content);
                    }}
                    title="Chỉnh sửa"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => deleteCommentMutation.mutate(comment.commentId || comment.id)}
                  disabled={deleteCommentMutation.isPending}
                  title="Xóa bình luận"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Edit form / Content */}
          {isEditing ? (
            <form onSubmit={handleEditSubmit} className="mt-2 flex gap-2">
              <input
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="flex-1 h-9 px-3 rounded-lg border border-border bg-input-background focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
                style={{ fontSize: 12 }}
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditText(comment.content);
                }}
                className="h-9 px-3 rounded-full hover:bg-accent transition-colors text-xs">
                Hủy
              </button>
              <button
                type="submit"
                disabled={!editText.trim() || editCommentMutation.isPending}
                className="h-9 px-4 rounded-full bg-stream-red text-white hover:bg-[#C42E3A] transition-colors disabled:opacity-50 text-xs">
                Lưu
              </button>
            </form>
          ) : (
            <p className="mt-1" style={{ fontSize: 13, lineHeight: 1.6 }}>
              {comment.content}
            </p>
          )}

          <div className="mt-2 flex items-center gap-4">
            <button
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
              style={{ fontSize: 12 }}>
              <ThumbsUp className="w-3.5 h-3.5" />
              {comment.likeCount || 0}
            </button>

            {/* Heart button */}
            {isChannelOwner ? (
              <button
                type="button"
                onClick={() => heartMutation.mutate(comment.commentId || comment.id)}
                disabled={heartMutation.isPending}
                className="flex items-center justify-center transition-transform hover:scale-110 focus:outline-none flex-shrink-0"
                title={comment.isHearted ? "Bỏ thả tim" : "Thả tim"}>
                {comment.isHearted ? (
                  <div className="relative w-6 h-6 flex-shrink-0">
                    <Avatar
                      src={channel?.avatarUrl}
                      name={channel?.displayName || "Chủ kênh"}
                      size="6"
                      fontSize="8px"
                    />
                    <div className="absolute -bottom-0.5 -right-0.5 bg-background rounded-full p-[1px] border border-border flex items-center justify-center">
                      <Heart className="w-2.5 h-2.5 fill-red-500 text-red-500" />
                    </div>
                  </div>
                ) : (
                  <Heart className="w-4 h-4 text-muted-foreground hover:text-red-500 transition-colors" />
                )}
              </button>
            ) : (
              comment.isHearted && (
                <div
                  className="relative w-6 h-6 flex-shrink-0 cursor-help select-none"
                  title={`${channel?.displayName || "Chủ kênh"} đã thả tim`}>
                  <Avatar
                    src={channel?.avatarUrl}
                    name={channel?.displayName || "Chủ kênh"}
                    size="6"
                    fontSize="8px"
                  />
                  <div className="absolute -bottom-0.5 -right-0.5 bg-background rounded-full p-[1px] border border-border flex items-center justify-center">
                    <Heart className="w-2.5 h-2.5 fill-red-500 text-red-500" />
                  </div>
                </div>
              )
            )}

            {/* Reply trigger */}
            {isAuthenticated && !comment.parentId && (
              <button
                onClick={() => setIsReplying(!isReplying)}
                className="text-muted-foreground hover:text-foreground transition-colors"
                style={{ fontSize: 12 }}>
                Trả lời
              </button>
            )}

            {/* Toggle replies */}
            {hasReplies && (
              <button
                onClick={handleToggleReplies}
                className="flex items-center gap-1 text-stream-red hover:underline"
                style={{ fontSize: 12, fontWeight: 500 }}>
                <MessageCircle className="w-3.5 h-3.5" />
                {showReplies ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" /> Ẩn {comment.replyCount || comment.repliesCount} phản hồi
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" /> Xem {comment.replyCount || comment.repliesCount} phản hồi
                  </>
                )}
              </button>
            )}
          </div>

          {/* Reply form */}
          {isReplying && (
            <form onSubmit={handleReplySubmit} className="flex gap-2 mt-3">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Trả lời ${comment.user?.displayName || comment.displayName || "bình luận"}...`}
                className="flex-1 h-9 px-3 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
                style={{ fontSize: 12 }}
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  setIsReplying(false);
                  setReplyText("");
                }}
                className="h-9 px-3 rounded-full hover:bg-accent transition-colors"
                style={{ fontSize: 12 }}>
                Hủy
              </button>
              <button
                type="submit"
                disabled={!replyText.trim() || replyMutation.isPending}
                className="h-9 px-4 rounded-full bg-stream-red text-white hover:bg-[#C42E3A] transition-colors disabled:opacity-50"
                style={{ fontSize: 12 }}>
                Gửi
              </button>
            </form>
          )}

          {/* Nested replies list */}
          {showReplies && (
            <div className="mt-3 ml-2 pl-4 border-l-2 border-border/50 space-y-4">
              {isRepliesLoading && replies.length === 0 ? (
                <p className="text-xs text-muted-foreground">Đang tải phản hồi...</p>
              ) : (
                replies.map((reply) => (
                  <CommentItem
                    key={reply.commentId || reply.id}
                    comment={reply}
                    videoId={videoId}
                    channel={channel}
                    user={user}
                    isAuthenticated={isAuthenticated}
                    isChannelOwner={isChannelOwner}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
