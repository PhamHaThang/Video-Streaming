import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import playlistService from "../../services/playlistService";
import videoService from "../../services/videoService";
import { useAuthStore } from "../../stores/authStore";
import VideoCard from "../../components/video/VideoCard";
import VideoCardSkeleton from "../../components/video/VideoCardSkeleton";
import { ListVideo, Trash2, Edit2 } from "lucide-react";
import toast from "react-hot-toast";
import { useState } from "react";
import Pagination from "../../components/ui/Pagination";
import EmptyState from "../../components/ui/EmptyState";
import { useMyChannel } from "../../hooks/useMyChannel";
import PlaylistEditModal from "../../components/playlist/PlaylistEditModal";

export default function PlaylistDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuthStore();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(0);
    const [isEditing, setIsEditing] = useState(false);
    const { channel: myChannel } = useMyChannel();
    const size = 10;

    const updateMutation = useMutation({
        mutationFn: (data) => playlistService.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["playlist", id] });
            toast.success("Đã cập nhật danh sách phát");
            setIsEditing(false);
        },
        onError: () => toast.error("Không thể cập nhật danh sách phát"),
    });

    const { data: playlist, isLoading: playlistLoading } = useQuery({
        queryKey: ["playlist", id],
        queryFn: () => playlistService.getById(id),
        select: (res) => res.data?.data,
        enabled: !!id,
    });

    const { data: playlistVideosPage, isLoading: playlistVideosLoading } =
        useQuery({
            queryKey: ["playlist-videos", id, page],
            queryFn: () =>
                playlistService.getVideos(id, {
                    page,
                    size,
                    sort: "newest",
                }),
            select: (res) => res.data?.data,
            enabled: !!id,
        });

    const playlistVideoIds = (playlistVideosPage?.data || []).map(
        (item) => item.videoId,
    );

    const { data: videos, isLoading: videosLoading } = useQuery({
        queryKey: ["playlist-videos-detail", id, page, playlistVideoIds],
        queryFn: async () => {
            if (!playlistVideoIds.length) return [];
            const response =
                await videoService.getVideosByIds(playlistVideoIds);
            return response.data?.data || [];
        },
        enabled: playlistVideoIds.length > 0,
    });

    const totalPages = playlistVideosPage?.totalPages || 0;

    const removeVideoMutation = useMutation({
        mutationFn: (videoId) => playlistService.removeVideo(id, videoId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["playlist", id] });
            queryClient.invalidateQueries({
                queryKey: ["playlist-videos", id],
            });
            queryClient.invalidateQueries({
                queryKey: ["playlist-videos-detail", id],
            });
            toast.success("Đã xóa video khỏi danh sách");
        },
    });
    if (!isAuthenticated) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <h2 className="text-xl font-medium mb-4">
                    Vui lòng đăng nhập để truy cập danh sách phát
                </h2>
                <button
                    onClick={() => navigate("/login")}
                    className="px-6 py-2 bg-stream-red text-white rounded-full hover:bg-stream-red/90">
                    Đăng nhập
                </button>
            </div>
        );
    }
    if (playlistLoading || playlistVideosLoading || videosLoading) {
        return (
            <div className="px-6 md:px-12 lg:px-16 pt-20 pb-24 max-w-300 mx-auto">
                <div className="h-8 skeleton rounded w-48 mb-8" />
                <div className="space-y-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <VideoCardSkeleton key={i} layout="row" />
                    ))}
                </div>
            </div>
        );
    }

    if (!playlist) {
        return (
            <div className="pt-20 text-center">
                <h2 className="text-lg font-medium">
                    Danh sách phát không tồn tại
                </h2>
                <Link
                    to="/playlists"
                    className="text-stream-red hover:underline mt-4 inline-block">
                    ← Quay lại
                </Link>
            </div>
        );
    }

    const videosList = videos || [];
    const isOwner = myChannel && playlist && myChannel.channelId === playlist.channelId;

    return (
        <div className="px-6 md:px-12 lg:px-16 pt-20 pb-24 max-w-300 mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6 gap-4 flex-wrap border-b border-border/60 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-stream-red/10 flex items-center justify-center shrink-0">
                        <ListVideo className="w-5 h-5 text-stream-red" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-lg font-semibold">{playlist.title}</h1>
                            {playlist.visibility === "PRIVATE" && (
                                <span className="text-[10px] font-medium text-stone bg-white/5 border border-white/10 px-1.5 py-0.5 rounded">
                                    Riêng tư
                                </span>
                            )}
                            {playlist.visibility === "UNLISTED" && (
                                <span className="text-[10px] font-medium text-stone bg-white/5 border border-white/10 px-1.5 py-0.5 rounded">
                                    Không công khai
                                </span>
                            )}
                        </div>
                        <p
                            className="text-muted-foreground"
                            style={{ fontSize: 13 }}>
                            {playlist.videoCount ?? videosList.length} video
                        </p>
                    </div>
                </div>
                {isOwner && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="h-9 px-4 rounded-full border border-border hover:bg-accent text-foreground font-medium transition-colors flex items-center gap-2"
                        style={{ fontSize: 13 }}
                    >
                        <Edit2 className="w-4 h-4 text-muted-foreground" />
                        Chỉnh sửa
                    </button>
                )}
            </div>

            {playlist.description ? (
                <p
                    className="text-muted-foreground mb-8 ml-13"
                    style={{ fontSize: 13 }}>
                    {playlist.description}
                </p>
            ) : (
                <p
                    className="text-stone/60 mb-8 ml-13 italic"
                    style={{ fontSize: 13 }}>
                    Chưa có mô tả
                </p>
            )}

            {/* Video list */}
            {videosList.length > 0 ? (
                <>
                    <div className="space-y-6">
                        {videosList.map((v, index) => (
                            <div
                                key={v.id || v.videoId}
                                className="flex items-start gap-4">
                                <span
                                    className="w-6 text-muted-foreground text-center shrink-0 pt-2"
                                    style={{ fontSize: 13 }}>
                                    {index + 1}
                                </span>
                                <div className="flex-1">
                                    <VideoCard video={v} layout="row" />
                                </div>
                                <button
                                    onClick={() =>
                                        removeVideoMutation.mutate(
                                            v.id || v.videoId,
                                        )
                                    }
                                    className="shrink-0 p-2 text-muted-foreground hover:text-stream-red transition-colors mt-2"
                                    title="Xóa khỏi danh sách">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                    {totalPages > 1 && (
                        <div className="mt-8">
                            <Pagination
                                page={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                isLoading={videosLoading}
                            />
                        </div>
                    )}
                </>
            ) : (
                <EmptyState
                    icon={ListVideo}
                    title="Danh sách phát trống"
                    description="Chưa có video nào trong danh sách phát này."
                />
            )}

            <PlaylistEditModal
                playlist={playlist}
                isOpen={isEditing}
                onClose={() => setIsEditing(false)}
                onSave={(data) => {
                    updateMutation.mutate(data);
                }}
                isPending={updateMutation.isPending}
            />
        </div>
    );
}
