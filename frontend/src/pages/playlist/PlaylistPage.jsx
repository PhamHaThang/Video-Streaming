import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import playlistService from "../../services/playlistService";
import { useMyChannel } from "../../hooks/useMyChannel";
import { useAuthStore } from "../../stores/authStore";
import { toast } from "react-hot-toast";
import { ListVideo, Trash2, Edit2 } from "lucide-react";
import ConfirmationDialog from "../../components/ui/ConfirmationDialog";
import Pagination from "../../components/ui/Pagination";
import EmptyState from "../../components/ui/EmptyState";
import PlaylistEditModal from "../../components/playlist/PlaylistEditModal";

export default function PlaylistPage() {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuthStore();
    const queryClient = useQueryClient();
    const [isCreating, setIsCreating] = useState(false);
    const [newPlaylistName, setNewPlaylistName] = useState("");
    const [newPlaylistDesc, setNewPlaylistDesc] = useState("");
    const [page, setPage] = useState(0);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [editingPlaylist, setEditingPlaylist] = useState(null);
    const size = 12;

    const { channel: myChannel, isLoading: channelLoading } = useMyChannel();

    const channelId = myChannel?.channelId;

    const { data: playlistsPage, isLoading } = useQuery({
        queryKey: ["playlists", channelId, page],
        queryFn: () =>
            playlistService.getUserPlaylists(channelId, {
                page,
                size,
                sort: "newest",
            }),
        select: (res) => res.data?.data,
        enabled: !!channelId,
    });

    const playlists = playlistsPage?.data || [];
    const totalPages = playlistsPage?.totalPages || 0;

    const createMutation = useMutation({
        mutationFn: (data) => playlistService.create(channelId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["playlists", channelId],
            });
            setIsCreating(false);
            setNewPlaylistName("");
            setNewPlaylistDesc("");
            toast.success("Đã tạo danh sách phát mới");
        },
        onError: () => toast.error("Không thể tạo danh sách phát"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => playlistService.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["playlists", channelId],
            });
            toast.success("Đã xóa danh sách phát");
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => playlistService.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["playlists", channelId],
            });
            toast.success("Đã cập nhật danh sách phát");
            setEditingPlaylist(null);
        },
        onError: () => toast.error("Không thể cập nhật danh sách phát"),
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

    if (!channelLoading && !channelId) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <h2 className="text-xl font-medium mb-4">
                    Bạn cần tạo kênh để quản lý playlist
                </h2>
                <Link
                    to="/studio"
                    className="px-6 py-2 bg-stream-red text-white rounded-full hover:bg-stream-red/90">
                    Tới Studio
                </Link>
            </div>
        );
    }

    const handleCreate = (e) => {
        e.preventDefault();
        if (!newPlaylistName.trim() || !channelId) return;
        createMutation.mutate({
            title: newPlaylistName,
            description: newPlaylistDesc,
            visibility: "PRIVATE", // default
        });
    };

    if (isLoading || channelLoading) {
        return (
            <div className="px-6 md:px-12 pt-20 max-w-300 mx-auto animate-pulse">
                <div className="h-8 bg-border rounded w-48 mb-8"></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="h-48 bg-card rounded-xl border border-border"></div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="px-6 md:px-12 pt-20 pb-24 max-w-300 mx-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-2xl font-semibold mb-1">
                        Danh sách phát
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Quản lý các danh sách phát video của bạn
                    </p>
                </div>
                <button
                    onClick={() => setIsCreating(!isCreating)}
                    className="px-5 h-10 bg-stream-red text-white rounded-full font-medium hover:bg-stream-red/90 transition-colors">
                    {isCreating ? "Hủy" : "+ Tạo mới"}
                </button>
            </div>

            {isCreating && (
                <div className="mb-10 bg-card border border-border rounded-xl p-6">
                    <h3 className="font-semibold text-lg mb-4">
                        Tạo danh sách phát mới
                    </h3>
                    <form
                        onSubmit={handleCreate}
                        className="space-y-4 max-w-md">
                        <div>
                            <input
                                type="text"
                                value={newPlaylistName}
                                onChange={(e) =>
                                    setNewPlaylistName(e.target.value)
                                }
                                placeholder="Tên danh sách phát (bắt buộc)"
                                className="w-full h-11 bg-background border border-border rounded-lg px-4 focus:outline-none focus:border-stream-red"
                                autoFocus
                            />
                        </div>
                        <div>
                            <textarea
                                value={newPlaylistDesc}
                                onChange={(e) =>
                                    setNewPlaylistDesc(e.target.value)
                                }
                                placeholder="Mô tả..."
                                className="w-full bg-background border border-border rounded-lg px-4 py-3 focus:outline-none focus:border-stream-red min-h-20"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={
                                createMutation.isPending ||
                                !newPlaylistName.trim()
                            }
                            className="px-6 h-10 bg-foreground text-background rounded-full font-medium hover:bg-foreground/90 disabled:opacity-50 transition-colors">
                            {createMutation.isPending
                                ? "Đang tạo..."
                                : "Lưu lại"}
                        </button>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {playlists.length === 0 && !isCreating ? (
                    <div className="col-span-full">
                        <EmptyState
                            icon={ListVideo}
                            title="Chưa có danh sách phát"
                            description="Bạn chưa tạo danh sách phát nào."
                        />
                    </div>
                ) : (
                    playlists.map((playlist) => (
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
                                <div className="flex justify-between items-start gap-2">
                                    <h3 className="font-semibold line-clamp-1 flex-1">
                                        {playlist.title}
                                    </h3>
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            onClick={() => setEditingPlaylist(playlist)}
                                            className="text-muted-foreground hover:text-foreground transition-colors p-1"
                                            title="Sửa">
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => setDeleteConfirm(playlist.playlistId)}
                                            className="text-muted-foreground hover:text-stream-red transition-colors p-1"
                                            title="Xóa">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1 line-clamp-2 min-h-10">
                                    {playlist.description || "Không có mô tả"}
                                </p>
                                <div className="mt-4 text-xs font-medium text-stream-red bg-stream-red/10 px-2 py-1 rounded inline-block">
                                    {playlist.visibility === "PUBLIC"
                                        ? "Công khai"
                                        : playlist.visibility === "UNLISTED"
                                          ? "Không công khai"
                                          : "Riêng tư"}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {totalPages > 1 && (
                <div className="mt-8">
                    <Pagination
                        page={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                    />
                </div>
            )}

            <ConfirmationDialog
                isOpen={!!deleteConfirm}
                title="Xóa danh sách phát"
                message="Bạn có chắc muốn xóa danh sách phát này?"
                confirmText="Xóa"
                cancelText="Hủy"
                isDangerous={true}
                onConfirm={() => {
                    deleteMutation.mutate(deleteConfirm);
                    setDeleteConfirm(null);
                }}
                onCancel={() => setDeleteConfirm(null)}
            />

            <PlaylistEditModal
                playlist={editingPlaylist}
                isOpen={!!editingPlaylist}
                onClose={() => setEditingPlaylist(null)}
                onSave={(data) => {
                    updateMutation.mutate({ id: editingPlaylist.playlistId, data });
                }}
                isPending={updateMutation.isPending}
            />
        </div>
    );
}
