import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Plus, Lock, Globe, EyeOff, Loader2 } from "lucide-react";
import playlistService from "../../services/playlistService";
import { useMyChannel } from "../../hooks/useMyChannel";
import { useAuthStore } from "../../stores/authStore";
import toast from "react-hot-toast";
import Select from "../../components/ui/Select";
import { VISIBILITY_OPTIONS } from "../../lib/utils";

export default function PlaylistSaveModal({ videoId, isOpen, onClose }) {
    const { isAuthenticated } = useAuthStore();
    const queryClient = useQueryClient();
    const [checkedPlaylists, setCheckedPlaylists] = useState({});
    const [loadingMap, setLoadingMap] = useState({});
    
    // Create new playlist form state
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newDesc, setNewDesc] = useState("");
    const [newVisibility, setNewVisibility] = useState("PRIVATE");

    // 1. Get user channel
    const { channel: myChannel, isLoading: channelLoading } = useMyChannel();

    const channelId = myChannel?.channelId;

    // 2. Get playlists by channel
    const { data: playlistsData, isLoading: playlistsLoading } = useQuery({
        queryKey: ["playlist-save-list", channelId],
        queryFn: () => playlistService.getUserPlaylists(channelId, { page: 0, size: 50, sort: "newest" }),
        select: (res) => res.data?.data?.data || [],
        enabled: !!channelId && isOpen,
    });

    const playlists = playlistsData || [];

    // 3. Load which playlists contain the video
    useEffect(() => {
        if (!playlists.length || !isOpen) return;
        
        let active = true;
        const loadStatus = async () => {
            const statusMap = {};
            // Concurrently fetch the video lists of the playlists
            await Promise.all(
                playlists.map(async (p) => {
                    try {
                        const res = await playlistService.getVideos(p.playlistId, { page: 0, size: 100 });
                        const videoList = res.data?.data?.data || [];
                        if (active) {
                            statusMap[p.playlistId] = videoList.some((item) => item.videoId === videoId);
                        }
                    } catch (e) {
                        console.error("Failed to check playlist status for playlist: " + p.playlistId, e);
                    }
                })
            );
            if (active) {
                setCheckedPlaylists(statusMap);
            }
        };

        loadStatus();
        return () => {
            active = false;
        };
    }, [playlists, videoId, isOpen]);

    // Handle check toggle
    const handleToggle = async (playlistId, isCurrentlyChecked) => {
        if (loadingMap[playlistId]) return;
        
        setLoadingMap((prev) => ({ ...prev, [playlistId]: true }));
        try {
            if (isCurrentlyChecked) {
                await playlistService.removeVideo(playlistId, videoId);
                setCheckedPlaylists((prev) => ({ ...prev, [playlistId]: false }));
                toast.success("Đã xóa khỏi danh sách phát");
            } else {
                await playlistService.addVideo(playlistId, videoId);
                setCheckedPlaylists((prev) => ({ ...prev, [playlistId]: true }));
                toast.success("Đã thêm vào danh sách phát");
            }
            // Invalidate queries so updates propagate to other pages
            queryClient.invalidateQueries({ queryKey: ["playlist", playlistId] });
            queryClient.invalidateQueries({ queryKey: ["playlist-videos", playlistId] });
            queryClient.invalidateQueries({ queryKey: ["playlists", channelId] });
        } catch (error) {
            toast.error("Không thể cập nhật danh sách phát");
        } finally {
            setLoadingMap((prev) => ({ ...prev, [playlistId]: false }));
        }
    };

    // Create playlist mutation
    const createPlaylistMutation = useMutation({
        mutationFn: (data) => playlistService.create(channelId, data),
        onSuccess: async (res) => {
            const newPlaylist = res.data?.data;
            if (newPlaylist) {
                // Add the video immediately to the new playlist
                try {
                    await playlistService.addVideo(newPlaylist.playlistId, videoId);
                    setCheckedPlaylists((prev) => ({ ...prev, [newPlaylist.playlistId]: true }));
                    toast.success("Đã tạo danh sách phát và lưu video");
                } catch {
                    toast.success("Đã tạo danh sách phát");
                }
            }
            
            queryClient.invalidateQueries({ queryKey: ["playlists", channelId] });
            queryClient.invalidateQueries({ queryKey: ["playlist-save-list", channelId] });
            
            // Reset form
            setShowCreateForm(false);
            setNewTitle("");
            setNewDesc("");
            setNewVisibility("PRIVATE");
        },
        onError: () => toast.error("Không thể tạo danh sách phát"),
    });

    const handleCreate = (e) => {
        e.preventDefault();
        if (!newTitle.trim() || !channelId) return;
        createPlaylistMutation.mutate({
            title: newTitle.trim(),
            description: newDesc.trim(),
            visibility: newVisibility,
        });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            {/* Modal Container */}
            <div className="bg-card border border-border p-6 rounded-2xl max-w-sm w-full shadow-2xl flex flex-col max-h-[85vh] animate-scale-in">
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-border">
                    <h3 className="text-base font-semibold">Lưu video vào...</h3>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full hover:bg-accent text-stone hover:text-foreground transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto py-4 space-y-3 scrollbar-thin">
                    {channelLoading || playlistsLoading ? (
                        <div className="flex flex-col items-center justify-center py-6 gap-2">
                            <Loader2 className="w-5 h-5 text-stream-red animate-spin" />
                            <span className="text-xs text-muted-foreground">Đang tải danh sách phát...</span>
                        </div>
                    ) : !channelId ? (
                        <div className="text-center py-4">
                            <p className="text-sm text-muted-foreground mb-3">Bạn cần tạo kênh để có thể tạo danh sách phát</p>
                            <a
                                href="/studio"
                                className="inline-block px-4 py-2 bg-stream-red text-white text-xs font-semibold rounded-full hover:bg-stream-red/90 transition-colors"
                            >
                                Tạo kênh tại Studio
                            </a>
                        </div>
                    ) : (
                        <>
                            {playlists.length === 0 ? (
                                <p className="text-xs text-muted-foreground text-center py-2">
                                    Chưa có danh sách phát nào.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {playlists.map((playlist) => {
                                        const isChecked = !!checkedPlaylists[playlist.playlistId];
                                        const isLoading = !!loadingMap[playlist.playlistId];
                                        
                                        return (
                                            <div
                                                key={playlist.playlistId}
                                                className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-accent/40 transition-colors"
                                            >
                                                <label className="flex items-center gap-3 cursor-pointer text-sm select-none flex-1 min-w-0 pr-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        disabled={isLoading}
                                                        onChange={() => handleToggle(playlist.playlistId, isChecked)}
                                                        className="w-4 h-4 accent-stream-red rounded border-border focus:ring-stream-red/20 focus:ring-offset-0 disabled:opacity-50"
                                                    />
                                                    <span className="truncate text-foreground font-medium pr-1">
                                                        {playlist.title}
                                                    </span>
                                                </label>
                                                <div className="flex items-center shrink-0">
                                                    {isLoading ? (
                                                        <Loader2 className="w-3.5 h-3.5 text-stream-red animate-spin" />
                                                    ) : playlist.visibility === "PUBLIC" ? (
                                                        <Globe className="w-3.5 h-3.5 text-stone" title="Công khai" />
                                                    ) : playlist.visibility === "UNLISTED" ? (
                                                        <EyeOff className="w-3.5 h-3.5 text-stone" title="Không công khai" />
                                                    ) : (
                                                        <Lock className="w-3.5 h-3.5 text-stone" title="Riêng tư" />
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Create Form Section */}
                            <div className="border-t border-border pt-4 mt-2">
                                {!showCreateForm ? (
                                    <button
                                        onClick={() => setShowCreateForm(true)}
                                        className="w-full flex items-center justify-center gap-2 py-2 border border-dashed border-border hover:border-stream-red/40 hover:bg-stream-red/5 rounded-xl text-stone hover:text-stream-red transition-all"
                                        style={{ fontSize: 13 }}
                                    >
                                        <Plus className="w-4 h-4" />
                                        Tạo danh sách phát mới
                                    </button>
                                ) : (
                                    <form onSubmit={handleCreate} className="space-y-3 animate-fade-in">
                                        <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-2">Danh sách phát mới</h4>
                                        <div>
                                            <input
                                                type="text"
                                                required
                                                placeholder="Tên danh sách phát..."
                                                value={newTitle}
                                                onChange={(e) => setNewTitle(e.target.value)}
                                                className="w-full h-9 bg-background border border-border rounded-lg px-3 focus:outline-none focus:border-stream-red"
                                                style={{ fontSize: 12 }}
                                            />
                                        </div>
                                        <div>
                                            <textarea
                                                placeholder="Mô tả danh sách..."
                                                value={newDesc}
                                                onChange={(e) => setNewDesc(e.target.value)}
                                                className="w-full bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:border-stream-red min-h-12 max-h-24"
                                                style={{ fontSize: 12 }}
                                            />
                                        </div>
                                        <div>
                                            <Select
                                            value={newVisibility}
                                            onChange={(e) => setNewVisibility(e.target.value)}
                                            options={VISIBILITY_OPTIONS}
                                            className=""
                                        />
                                        </div>
                                        <div className="flex gap-2 justify-end pt-1">
                                            <button
                                                type="button"
                                                onClick={() => setShowCreateForm(false)}
                                                className="h-8 px-3 rounded-full border border-border hover:bg-accent text-stone"
                                                style={{ fontSize: 12 }}
                                            >
                                                Hủy
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={createPlaylistMutation.isPending || !newTitle.trim()}
                                                className="h-8 px-4 rounded-full bg-stream-red text-white hover:bg-stream-red/90 disabled:opacity-50 transition-colors"
                                                style={{ fontSize: 12 }}
                                            >
                                                {createPlaylistMutation.isPending ? "Đang tạo..." : "Tạo"}
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
