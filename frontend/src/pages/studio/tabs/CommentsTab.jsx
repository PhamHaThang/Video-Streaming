import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { MessageSquare, Heart, Trash2, Pin, Tv, ChevronDown, ChevronUp, CornerDownRight } from "lucide-react";
import videoService from "../../../services/videoService";
import commentService from "../../../services/commentService";
import EmptyState from "../../../components/ui/EmptyState";
import ConfirmationDialog from "../../../components/ui/ConfirmationDialog";
import { timeAgo } from "../../../lib/utils";
import Avatar from "../../../components/common/Avatar";

// ── Reply row (bình luận con) ────────────────────────────────────────────────
function ReplyRow({ reply, onDelete }) {
    return (
        <div className="flex items-start gap-2.5 py-2.5 px-3 rounded-lg bg-accent/30 hover:bg-accent/50 transition-colors group">
            <CornerDownRight className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0 mt-0.5" />
            <Avatar
                src={reply.user?.avatarUrl}
                name={reply.user?.displayName}
                size="7"
                fontSize="9px"
            />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-medium text-foreground/90" style={{ fontSize: 12 }}>
                        {reply.user?.displayName || "Người dùng"}
                    </span>
                    <span className="text-muted-foreground" style={{ fontSize: 10 }}>
                        {timeAgo(reply.createdAt)}
                    </span>
                </div>
                <p className="text-foreground/80" style={{ fontSize: 12, lineHeight: 1.5 }}>
                    {reply.content || reply.text}
                </p>
            </div>
            <button
                onClick={() => onDelete(reply.commentId || reply.id)}
                className="w-6 h-6 rounded-md flex items-center justify-center text-muted-foreground/50 hover:text-red-500 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100 shrink-0"
                title="Xóa trả lời"
            >
                <Trash2 className="w-3 h-3" />
            </button>
        </div>
    );
}

// ── Main component ───────────────────────────────────────────────────────────
export default function CommentsTab({ channel, user }) {
    const qc = useQueryClient();
    const navigate = useNavigate();
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    // Map<commentId, boolean> — track which threads have expanded replies
    const [expandedReplies, setExpandedReplies] = useState({});
    // Map<commentId, CommentResponse[]> — extra replies loaded via API
    const [loadedReplies, setLoadedReplies] = useState({});
    const [loadingReplies, setLoadingReplies] = useState({});

    // Fetch user's videos
    const { data: videos = [] } = useQuery({
        queryKey: ["studio", "my-videos-comments"],
        queryFn: () => videoService.getMyVideos({ page: 0, size: 50, sort: "newest" }),
        select: (res) => { const p = res.data?.data; return p?.data || p?.content || []; },
        enabled: !!user?.id,
    });

    // Fetch comments for the first 10 videos
    const videoIds = videos.slice(0, 10).map(v => v.videoId || v.id);
    const { data: allComments = [], isLoading } = useQuery({
        queryKey: ["studio", "comments", videoIds],
        queryFn: async () => {
            const results = await Promise.all(
                videoIds.map(id =>
                    commentService.getByVideo(id, { limit: 20, sort: "newest" })
                        .catch(() => ({ data: { data: [] } }))
                )
            );
            return results.flatMap((res, idx) => {
                const listResponse = res.data?.data;
                const items = listResponse?.comments || listResponse?.content || (Array.isArray(listResponse) ? listResponse : []);
                return items.map(c => ({
                    ...c,
                    videoTitle: videos[idx]?.title,
                    videoId: videos[idx]?.videoId || videos[idx]?.id,
                }));
            }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        },
        enabled: videoIds.length > 0,
    });

    // ── Load thêm replies ────────────────────────────────────────────────────
    const loadMoreReplies = async (commentId) => {
        if (loadingReplies[commentId]) return;
        setLoadingReplies(p => ({ ...p, [commentId]: true }));
        try {
            const res = await commentService.getReplies(commentId, { limit: 50 });
            const replies = res.data?.data?.comments || res.data?.data || [];
            setLoadedReplies(p => ({ ...p, [commentId]: replies }));
        } catch {
            toast.error("Không thể tải bình luận trả lời");
        } finally {
            setLoadingReplies(p => ({ ...p, [commentId]: false }));
        }
    };

    const toggleReplies = (commentId, replyCount, topReplies) => {
        const willExpand = !expandedReplies[commentId];
        if (willExpand && replyCount > (topReplies?.length || 0) && !loadedReplies[commentId]) {
            loadMoreReplies(commentId);
        }
        setExpandedReplies(p => ({ ...p, [commentId]: !p[commentId] }));
    };

    // ── Mutations ────────────────────────────────────────────────────────────
    const deleteMut = useMutation({
        mutationFn: (commentId) => commentService.delete(commentId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ["studio", "comments"] });
            // Also clear loaded replies cache that might contain deleted comment
            setLoadedReplies({});
            toast.success("Đã xóa bình luận");
        },
        onError: () => toast.error("Không thể xóa bình luận"),
    });

    const heartMut = useMutation({
        mutationFn: ({ commentId }) => commentService.heart(commentId),
        onMutate: async ({ commentId, currentHearted }) => {
            await qc.cancelQueries({ queryKey: ["studio", "comments"] });
            const prevData = qc.getQueriesData({ queryKey: ["studio", "comments"] });
            qc.setQueriesData({ queryKey: ["studio", "comments"] }, (old) => {
                if (!Array.isArray(old)) return old;
                return old.map(c =>
                    (c.commentId || c.id) === commentId
                        ? { ...c, isHearted: !currentHearted }
                        : c
                );
            });
            return { prevData };
        },
        onSuccess: (_res, { currentHearted }) => {
            qc.invalidateQueries({ queryKey: ["studio", "comments"] });
            toast.success(currentHearted ? "Đã bỏ thích bình luận" : "Đã thích bình luận");
        },
        onError: (_err, _vars, ctx) => {
            if (ctx?.prevData) ctx.prevData.forEach(([key, data]) => qc.setQueryData(key, data));
            toast.error("Không thể thực hiện thao tác");
        },
    });

    const pinMut = useMutation({
        mutationFn: ({ id, videoId }) => commentService.pin(id, videoId),
        onMutate: async ({ id, videoId: targetVideoId, currentPinned }) => {
            await qc.cancelQueries({ queryKey: ["studio", "comments"] });
            const prevData = qc.getQueriesData({ queryKey: ["studio", "comments"] });
            qc.setQueriesData({ queryKey: ["studio", "comments"] }, (old) => {
                if (!Array.isArray(old)) return old;
                return old.map(c => {
                    const cId = c.commentId || c.id;
                    if (cId === id) return { ...c, isPinned: !currentPinned };
                    if (!currentPinned && c.videoId === targetVideoId) return { ...c, isPinned: false };
                    return c;
                });
            });
            return { prevData };
        },
        onSuccess: (_res, { currentPinned }) => {
            qc.invalidateQueries({ queryKey: ["studio", "comments"] });
            toast.success(currentPinned ? "Đã bỏ ghim bình luận" : "Đã ghim bình luận");
        },
        onError: (_err, _vars, ctx) => {
            if (ctx?.prevData) ctx.prevData.forEach(([key, data]) => qc.setQueryData(key, data));
            toast.error("Không thể thực hiện thao tác");
        },
    });

    if (!channel) return <EmptyState icon={MessageSquare} title="Chưa có kênh" description="Tạo kênh để quản lý bình luận." />;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-semibold">Bình luận</h1>
                <p className="text-muted-foreground mt-1" style={{ fontSize: 13 }}>
                    Quản lý bình luận trên video của bạn
                </p>
            </div>

            {isLoading ? (
                <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="h-24 bg-card border border-border rounded-xl animate-pulse" />
                    ))}
                </div>
            ) : allComments.length === 0 ? (
                <EmptyState
                    icon={MessageSquare}
                    title="Chưa có bình luận"
                    description="Video của bạn chưa nhận được bình luận nào."
                />
            ) : (
                <div className="space-y-3">
                    {allComments.map(c => {
                        const commentId = c.commentId || c.id;
                        const isHearted = !!c.isHearted;
                        const isPinned = !!c.isPinned;
                        const isHeartPending = heartMut.isPending && heartMut.variables?.commentId === commentId;
                        const isPinPending = pinMut.isPending && pinMut.variables?.id === commentId;
                        const isExpanded = !!expandedReplies[commentId];

                        // Replies: ưu tiên loaded (full) > topReplies (2 đầu từ backend)
                        const topReplies = c.topReplies || [];
                        const fullReplies = loadedReplies[commentId];
                        const displayedReplies = isExpanded
                            ? (fullReplies || topReplies)
                            : topReplies.slice(0, 2);
                        const replyCount = c.replyCount || 0;
                        const hasMoreReplies = replyCount > displayedReplies.length;
                        const isLoadingMore = !!loadingReplies[commentId];

                        return (
                            <div
                                key={commentId}
                                className={`rounded-xl border transition-all duration-200 ${
                                    isPinned
                                        ? "border-amber-400/40 bg-amber-400/5"
                                        : "border-border bg-card hover:border-border/70"
                                }`}
                            >
                                {/* ── Parent comment ─────────────────── */}
                                <div className="p-4">
                                    {/* Pinned badge */}
                                    {isPinned && (
                                        <div className="flex items-center gap-1.5 mb-2.5">
                                            <Pin className="w-3 h-3 text-amber-500 fill-amber-500" />
                                            <span className="text-amber-600 dark:text-amber-400 font-medium" style={{ fontSize: 11 }}>
                                                Bình luận được ghim
                                            </span>
                                        </div>
                                    )}

                                    <div className="flex items-start gap-3">
                                        <Avatar
                                            src={c.user?.avatarUrl}
                                            name={c.user?.displayName}
                                            size="9"
                                            fontSize="10px"
                                        />
                                        <div className="flex-1 min-w-0">
                                            {/* Author + time */}
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-medium" style={{ fontSize: 13 }}>
                                                    {c.user?.displayName || "Người dùng"}
                                                </span>
                                                <span className="text-muted-foreground" style={{ fontSize: 11 }}>
                                                    {timeAgo(c.createdAt)}
                                                </span>
                                            </div>

                                            {/* Content */}
                                            <p className="text-foreground/90 mb-2" style={{ fontSize: 13, lineHeight: 1.6 }}>
                                                {c.content || c.text}
                                            </p>

                                            {/* Video source */}
                                            <button
                                                onClick={() => navigate(`/watch/${c.videoId}`)}
                                                className="text-muted-foreground hover:text-stream-red transition-colors mb-3 flex items-center gap-1"
                                                style={{ fontSize: 11 }}
                                            >
                                                <Tv className="w-3 h-3" />
                                                {c.videoTitle || "Video"}
                                            </button>

                                            {/* Actions */}
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                {/* Heart */}
                                                <button
                                                    onClick={() => heartMut.mutate({ commentId, currentHearted: isHearted })}
                                                    disabled={isHeartPending}
                                                    className={`h-7 px-2.5 rounded-full border flex items-center gap-1.5 transition-all duration-200 ${
                                                        isHearted
                                                            ? "bg-red-500/10 border-red-400/40 text-red-500 dark:text-red-400"
                                                            : "border-border text-muted-foreground hover:bg-red-500/10 hover:text-red-500 hover:border-red-400/40"
                                                    } ${isHeartPending ? "opacity-60 cursor-not-allowed" : ""}`}
                                                    style={{ fontSize: 11 }}
                                                    title={isHearted ? "Bỏ thích" : "Thích"}
                                                >
                                                    <Heart className={`w-3 h-3 transition-all duration-200 ${isHearted ? "fill-red-500 text-red-500" : ""}`} />
                                                    <span>{isHearted ? "Đã thích" : "Thích"}</span>
                                                </button>

                                                {/* Pin */}
                                                <button
                                                    onClick={() => pinMut.mutate({ id: commentId, videoId: c.videoId, currentPinned: isPinned })}
                                                    disabled={isPinPending}
                                                    className={`h-7 px-2.5 rounded-full border flex items-center gap-1.5 transition-all duration-200 ${
                                                        isPinned
                                                            ? "bg-amber-400/10 border-amber-400/40 text-amber-600 dark:text-amber-400"
                                                            : "border-border text-muted-foreground hover:bg-amber-400/10 hover:text-amber-600 hover:border-amber-400/40"
                                                    } ${isPinPending ? "opacity-60 cursor-not-allowed" : ""}`}
                                                    style={{ fontSize: 11 }}
                                                    title={isPinned ? "Bỏ ghim" : "Ghim bình luận"}
                                                >
                                                    <Pin className={`w-3 h-3 transition-all duration-200 ${isPinned ? "fill-amber-500 text-amber-500" : ""}`} />
                                                    <span>{isPinned ? "Bỏ ghim" : "Ghim"}</span>
                                                </button>

                                                {/* Delete */}
                                                <button
                                                    onClick={() => setDeleteConfirm(commentId)}
                                                    className="h-7 px-2.5 rounded-full border border-border text-muted-foreground flex items-center gap-1.5 hover:bg-red-500/10 hover:text-red-500 hover:border-red-400/40 transition-all duration-200"
                                                    style={{ fontSize: 11 }}
                                                    title="Xóa bình luận"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                    <span>Xóa</span>
                                                </button>

                                                {/* Toggle replies */}
                                                {replyCount > 0 && (
                                                    <button
                                                        onClick={() => toggleReplies(commentId, replyCount, topReplies)}
                                                        className="h-7 px-2.5 rounded-full border border-border text-muted-foreground flex items-center gap-1.5 hover:bg-accent transition-all duration-200 ml-auto"
                                                        style={{ fontSize: 11 }}
                                                    >
                                                        {isExpanded
                                                            ? <><ChevronUp className="w-3 h-3" /><span>Ẩn trả lời</span></>
                                                            : <><ChevronDown className="w-3 h-3" /><span>{replyCount} trả lời</span></>
                                                        }
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* ── Replies section ─────────────────── */}
                                {replyCount > 0 && isExpanded && (
                                    <div className="px-4 pb-3 space-y-1.5 border-t border-border/50 pt-3">
                                        {displayedReplies.map(reply => (
                                            <ReplyRow
                                                key={reply.commentId || reply.id}
                                                reply={reply}
                                                onDelete={(id) => setDeleteConfirm(id)}
                                            />
                                        ))}

                                        {/* Loading more */}
                                        {isLoadingMore && (
                                            <div className="flex items-center gap-2 py-2 px-3 text-muted-foreground" style={{ fontSize: 12 }}>
                                                <div className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                                                Đang tải...
                                            </div>
                                        )}

                                        {/* Load more button */}
                                        {!isLoadingMore && hasMoreReplies && !fullReplies && (
                                            <button
                                                onClick={() => loadMoreReplies(commentId)}
                                                className="w-full py-2 text-muted-foreground hover:text-foreground transition-colors text-center"
                                                style={{ fontSize: 12 }}
                                            >
                                                Xem thêm {replyCount - displayedReplies.length} trả lời...
                                            </button>
                                        )}

                                        {/* Nút ẩn ở cuối replies — luôn hiển thị khi đang mở */}
                                        <button
                                            onClick={() => setExpandedReplies(p => ({ ...p, [commentId]: false }))}
                                            className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors pt-1"
                                            style={{ fontSize: 12 }}
                                        >
                                            <ChevronUp className="w-3.5 h-3.5" />
                                            Ẩn trả lời
                                        </button>
                                    </div>
                                )}


                            </div>
                        );
                    })}
                </div>
            )}

            <ConfirmationDialog
                isOpen={!!deleteConfirm}
                title="Xóa bình luận"
                message="Bạn có chắc chắn muốn xóa bình luận này? Thao tác này không thể hoàn tác."
                confirmText="Xóa"
                cancelText="Hủy"
                isDangerous
                onConfirm={() => { deleteMut.mutate(deleteConfirm); setDeleteConfirm(null); }}
                onCancel={() => setDeleteConfirm(null)}
            />
        </div>
    );
}
