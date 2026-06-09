import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { timeAgo, formatViews, VISIBILITY_OPTIONS, STALE_TIME_MEDIUM } from "../../../lib/utils";
import { useCategories } from "../../../hooks/useCategories";
import { toast } from "react-hot-toast";
import {
  Video,
  Pencil,
  Trash2,
  Upload,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Image,
  X,
  Globe,
  Link2,
  Lock,
} from "lucide-react";
import videoService from "../../../services/videoService";
import categoryService from "../../../services/categoryService";
import ConfirmationDialog from "../../../components/ui/ConfirmationDialog";
import Pagination from "../../../components/ui/Pagination";
import EmptyState from "../../../components/ui/EmptyState";
import Button from "../../../components/ui/Button";
import Select from "../../../components/ui/Select";
import { useUIStore } from "../../../stores/uiStore";

/* ─── Status badge component ──────────────────── */
function StatusBadge({ status }) {
  const map = {
    READY: {
      icon: CheckCircle2,
      label: "Đã sẵn sàng",
      bg: "bg-emerald-500/10",
      text: "text-emerald-500",
      ring: "ring-emerald-500/20",
    },
    PROCESSING: {
      icon: Loader2,
      label: "Đang xử lý",
      bg: "bg-blue-500/10",
      text: "text-blue-500",
      ring: "ring-blue-500/20",
      spin: true,
    },
    PENDING: {
      icon: Clock,
      label: "Chờ xử lý",
      bg: "bg-amber-500/10",
      text: "text-amber-500",
      ring: "ring-amber-500/20",
    },
    FAILED: {
      icon: XCircle,
      label: "Lỗi xử lý",
      bg: "bg-red-500/10",
      text: "text-red-500",
      ring: "ring-red-500/20",
    },
  };

  const cfg = map[status] || {
    icon: AlertTriangle,
    label: status || "Không rõ",
    bg: "bg-gray-500/10",
    text: "text-gray-400",
    ring: "ring-gray-500/20",
  };

  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ring-1 ring-inset ${cfg.bg} ${cfg.text} ${cfg.ring} whitespace-nowrap`}>
      <Icon className={`w-3.5 h-3.5 shrink-0 ${cfg.spin ? "animate-spin" : ""}`} />
      {cfg.label}
    </span>
  );
}

/* ─── Visibility badge component ──────────────── */
function VisibilityBadge({ visibility }) {
  const map = {
    PUBLIC: {
      icon: Globe,
      label: "Công khai",
      bg: "bg-emerald-500/10",
      text: "text-emerald-500",
      ring: "ring-emerald-500/20",
    },
    UNLISTED: {
      icon: Link2,
      label: "Không công khai",
      bg: "bg-amber-500/10",
      text: "text-amber-500",
      ring: "ring-amber-500/20",
    },
    PRIVATE: {
      icon: Lock,
      label: "Riêng tư",
      bg: "bg-rose-500/10",
      text: "text-rose-500",
      ring: "ring-rose-500/20",
    },
  };

  const cfg = map[visibility] || {
    icon: AlertTriangle,
    label: visibility || "—",
    bg: "bg-gray-500/10",
    text: "text-gray-400",
    ring: "ring-gray-500/20",
  };

  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ring-1 ring-inset ${cfg.bg} ${cfg.text} ${cfg.ring} whitespace-nowrap`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {cfg.label}
    </span>
  );
}

export default function ContentTab({ user }) {
  const qc = useQueryClient();
  const { setUploadModalOpen } = useUIStore();
  const [editingVideo, setEditingVideo] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    visibility: "PUBLIC",
    categoryId: "",
    tags: "",
  });
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [page, setPage] = useState(0);

  // Fetch categories from API
  const { categories } = useCategories();

  const { data: videoPage, isLoading } = useQuery({
    queryKey: ["studio", "videos", user?.id, page],
    queryFn: () =>
      videoService.getMyVideos({ page, size: 10, sort: "newest" }),
    enabled: !!user?.id,
    select: (res) => res.data?.data || null,
    // Auto-poll every 8s if any video is still processing/pending
    refetchInterval: (query) => {
      try {
        const raw = query.state.data;
        let videos = [];
        if (Array.isArray(raw?.data)) {
          videos = raw.data;
        } else if (Array.isArray(raw?.data?.data?.data)) {
          videos = raw.data.data.data;
        } else if (Array.isArray(raw?.data?.data)) {
          videos = raw.data.data;
        }
        const hasProcessing = videos.some(
          (v) => v.status === "PENDING" || v.status === "PROCESSING",
        );
        return hasProcessing ? 8000 : false;
      } catch {
        return false;
      }
    },
  });

  const videos = videoPage?.data || [];
  const totalPages = videoPage?.totalPages || 0;

  const handleStartEdit = (v) => {
    setEditingVideo(v);
    setThumbnailFile(null);
    setThumbnailPreview(v.thumbnailUrl || "");
    setEditForm({
      title: v.title || "",
      description: v.description || "",
      visibility: v.visibility || "PUBLIC",
      categoryId: v.category?.id || "",
      tags: (v.tags || []).join(", "),
    });
  };

  const handleThumbnailChange = (e) => {
    const selectedFile = e.target.files?.[0] || null;
    if (selectedFile) {
      setThumbnailFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    }
    e.target.value = "";
  };

  const removeSelectedThumbnail = () => {
    setThumbnailFile(null);
    setThumbnailPreview(editingVideo?.thumbnailUrl || "");
  };

  const updateMut = useMutation({
    mutationFn: async ({ id, payload, thumbnailFile }) => {
      if (thumbnailFile) {
        await videoService.updateThumbnail(id, thumbnailFile);
      }
      return videoService.update(id, payload);
    },
    onSuccess: (data, variables) => {
      const keys = [
        ["studio", "videos"],
        ["videos"],
        ["video"],
        ["similar"],
        ["search"],
        ["channel-videos"],
        ["explore"],
        ["history-videos"],
        ["liked-videos"],
        ["watch-later-videos"],
        ["subscription-feed"]
      ];
      keys.forEach(k => qc.invalidateQueries({ queryKey: k }));
      toast.success("Đã cập nhật thành công");
      setEditingVideo(null);
    },
    onError: (err) => {
      console.error(err);
      toast.error(err.response?.data?.message || "Không thể cập nhật");
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id) => videoService.delete(id),
    onSuccess: () => {
      const keys = [
        ["studio", "videos"],
        ["videos"],
        ["video"],
        ["similar"],
        ["search"],
        ["channel-videos"],
        ["explore"],
        ["history-videos"],
        ["liked-videos"],
        ["watch-later-videos"],
        ["subscription-feed"]
      ];
      keys.forEach(k => qc.invalidateQueries({ queryKey: k }));
      toast.success("Đã xóa");
    },
    onError: () => toast.error("Không thể xóa"),
  });

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Nội dung kênh</h1>
          <p
            className="text-muted-foreground mt-1"
            style={{ fontSize: 13 }}>
            Quản lý tất cả video của bạn
          </p>
        </div>
        <button
          onClick={() => setUploadModalOpen(true)}
          className="h-10 px-5 bg-stream-red text-white flex items-center gap-2 rounded-full font-medium hover:bg-stream-red/90 transition-colors"
          style={{ fontSize: 13 }}>
          <Upload className="w-4 h-4" /> Tải video lên
        </button>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th
                  className="py-3.5 px-5 font-medium text-muted-foreground"
                  style={{ fontSize: 12 }}>
                  Video
                </th>
                <th
                  className="py-3.5 px-5 font-medium text-muted-foreground"
                  style={{ fontSize: 12 }}>
                  Trạng thái
                </th>
                <th
                  className="py-3.5 px-5 font-medium text-muted-foreground"
                  style={{ fontSize: 12 }}>
                  Hiển thị
                </th>
                <th
                  className="py-3.5 px-5 font-medium text-muted-foreground"
                  style={{ fontSize: 12 }}>
                  Ngày đăng
                </th>
                <th
                  className="py-3.5 px-5 font-medium text-muted-foreground"
                  style={{ fontSize: 12 }}>
                  Lượt xem
                </th>
                <th
                  className="py-3.5 px-5 font-medium text-muted-foreground text-right"
                  style={{ fontSize: 12 }}>
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    <td className="py-4 px-5" colSpan={6}>
                      <div className="h-14 bg-accent rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : videos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16">
                    <EmptyState
                      icon={Video}
                      title="Chưa có video"
                      description="Bạn chưa tải lên video nào."
                    />
                  </td>
                </tr>
              ) : (
                videos.map((v) => {
                  const isProcessing =
                    v.status === "PENDING" || v.status === "PROCESSING";
                  const isFailed = v.status === "FAILED";

                  return (
                    <tr
                      key={v.videoId || v.id}
                      className={`border-b border-border hover:bg-muted/10 transition-colors ${isFailed ? "opacity-75" : ""}`}>
                      {/* Thumbnail + Title */}
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-28 aspect-video bg-accent rounded-lg overflow-hidden shrink-0 relative">
                            {v.thumbnailUrl ? (
                              <>
                                <img
                                  src={v.thumbnailUrl}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                                {/* Processing overlay on existing thumbnail */}
                                {isProcessing && (
                                  <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-1">
                                    <Loader2 className="w-4 h-4 text-white animate-spin" />
                                    <span className="text-white text-[9px] font-medium">Đang xử lý</span>
                                  </div>
                                )}
                              </>
                            ) : isProcessing ? (
                              /* Animated shimmer for PENDING/PROCESSING */
                              <div className="w-full h-full relative overflow-hidden bg-gradient-to-br from-blue-950/60 to-slate-800 flex flex-col items-center justify-center gap-1.5">
                                {/* shimmer sweep */}
                                <div
                                  className="absolute inset-0 -translate-x-full"
                                  style={{
                                    background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.07) 50%, transparent 100%)",
                                    animation: "shimmer-sweep 1.8s infinite",
                                  }}
                                />
                                <Loader2 className="w-5 h-5 text-blue-400 animate-spin relative z-10" />
                                <span className="text-blue-300 font-medium relative z-10" style={{ fontSize: 9 }}>
                                  {v.status === "PENDING" ? "Đang chờ" : "Đang xử lý"}
                                </span>
                              </div>
                            ) : isFailed ? (
                              <div className="w-full h-full flex items-center justify-center bg-red-950/40">
                                <XCircle className="w-5 h-5 text-red-400" />
                              </div>
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-muted">
                                <Video className="w-5 h-5 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            {v.status === "READY" ? (
                              <Link
                                to={`/watch/${v.videoId || v.id}`}
                                className="font-medium text-foreground hover:text-stream-red line-clamp-2"
                                style={{ fontSize: 13 }}>
                                {v.title}
                              </Link>
                            ) : (
                              <span
                                className="font-medium text-foreground line-clamp-2"
                                style={{ fontSize: 13 }}>
                                {v.title}
                              </span>
                            )}
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                              {v.description}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-5">
                        <StatusBadge status={v.status} />
                      </td>

                      {/* Visibility */}
                      <td className="py-3 px-5">
                        <VisibilityBadge visibility={v.visibility} />
                      </td>

                      {/* Date */}
                      <td
                        className="py-3 px-5 text-muted-foreground"
                        style={{ fontSize: 13 }}>
                        {v.createdAt ? timeAgo(v.createdAt) : "—"}
                      </td>

                      {/* Views */}
                      <td className="py-3 px-5" style={{ fontSize: 13 }}>
                        {formatViews(
                          v.statistics?.viewCount ??
                            v.viewCount ??
                            v.views,
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleStartEdit(v)}
                            className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-accent transition-colors"
                            title="Chỉnh sửa">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              setDeleteConfirm(v.videoId || v.id)
                            }
                            className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-stream-red/10 hover:text-stream-red hover:border-stream-red/30 transition-colors"
                            title="Xóa video">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="mt-6">
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}

      <ConfirmationDialog
        isOpen={!!deleteConfirm}
        title="Xóa video"
        message="Bạn có chắc chắn muốn xóa video này?"
        confirmText="Xóa"
        cancelText="Hủy"
        isDangerous
        onConfirm={() => {
          deleteMut.mutate(deleteConfirm);
          setDeleteConfirm(null);
        }}
        onCancel={() => setDeleteConfirm(null)}
      />

      {editingVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setEditingVideo(null)}
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateMut.mutate({
                id: editingVideo.videoId || editingVideo.id,
                payload: {
                  title: editForm.title.trim(),
                  description: editForm.description.trim(),
                  visibility: editForm.visibility,
                  categoryId: editForm.categoryId || null,
                  tags: editForm.tags
                    ? editForm.tags
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean)
                    : [],
                },
                thumbnailFile,
              });
            }}
            className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl border border-border bg-background shadow-2xl flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-border bg-background shrink-0">
              <h2 className="text-lg font-semibold">Chi tiết video</h2>
              <button
                type="button"
                onClick={() => setEditingVideo(null)}
                className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto flex-1 max-h-[calc(90vh-130px)]">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column (Main details) */}
                <div className="lg:col-span-2 space-y-5">
                  {/* Title */}
                  <div>
                    <label className="block mb-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Tiêu đề (bắt buộc)
                    </label>
                    <input
                      value={editForm.title}
                      onChange={(e) =>
                        setEditForm((c) => ({ ...c, title: e.target.value }))
                      }
                      required
                      maxLength={200}
                      placeholder="Thêm tiêu đề mô tả video"
                      className="w-full h-11 rounded-xl border border-border bg-card px-4 outline-none focus:border-stream-red transition-colors text-sm"
                    />
                    <div className="flex justify-end text-[10px] text-muted-foreground mt-1">
                      {editForm.title.length}/200
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block mb-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Mô tả
                    </label>
                    <textarea
                      value={editForm.description}
                      onChange={(e) =>
                        setEditForm((c) => ({
                          ...c,
                          description: e.target.value,
                        }))
                      }
                      rows={6}
                      maxLength={5000}
                      placeholder="Giới thiệu về video cho người xem"
                      className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:border-stream-red transition-colors text-sm resize-y"
                    />
                    <div className="flex justify-end text-[10px] text-muted-foreground mt-1">
                      {editForm.description.length}/5000
                    </div>
                  </div>

                  {/* Thumbnail section */}
                  <div>
                    <label className="block mb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Hình thu nhỏ
                    </label>
                    <p className="text-xs text-muted-foreground mb-3">
                      Chọn hoặc tải một hình ảnh lên để làm ảnh đại diện cho video.
                    </p>
                    
                    <div className="flex items-start gap-4">
                      <input
                        type="file"
                        id="edit-thumbnail-upload"
                        accept="image/*"
                        onChange={handleThumbnailChange}
                        className="hidden"
                      />
                      
                      <label
                        htmlFor="edit-thumbnail-upload"
                        className="relative aspect-video w-56 rounded-xl overflow-hidden border border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-stream-red/50 hover:bg-card/50 transition-all shrink-0 bg-card group">
                        {thumbnailPreview ? (
                          <>
                            <img
                              src={thumbnailPreview}
                              alt="Thumbnail"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5">
                              <Image className="w-5 h-5 text-white" />
                              <span className="text-white text-xs font-medium">Thay đổi ảnh</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <Image className="w-5 h-5 text-muted-foreground mb-1" />
                            <span className="text-xs font-medium">Tải ảnh lên</span>
                          </>
                        )}
                      </label>

                      {thumbnailFile && (
                        <div className="flex flex-col gap-2">
                          <span className="text-xs text-emerald-500 font-medium">Đã chọn ảnh mới</span>
                          <button
                            type="button"
                            onClick={removeSelectedThumbnail}
                            className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-accent text-red-500 flex items-center gap-1.5 transition-colors">
                            <X className="w-3.5 h-3.5" /> Hủy ảnh mới
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tags */}
                  <div>
                    <label className="block mb-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Thẻ (Tags)
                    </label>
                    <input
                      value={editForm.tags}
                      onChange={(e) =>
                        setEditForm((c) => ({ ...c, tags: e.target.value }))
                      }
                      placeholder="Phân cách bằng dấu phẩy: bong da, hai huoc, vlog"
                      className="w-full h-11 rounded-xl border border-border bg-card px-4 outline-none focus:border-stream-red transition-colors text-sm"
                    />
                  </div>
                </div>

                {/* Right Column (Sidebar details) */}
                <div className="space-y-5 bg-card/30 p-5 rounded-2xl border border-border/50 self-start">
                  {/* Preview Screen */}
                  <div className="aspect-video w-full rounded-xl bg-black overflow-hidden relative group border border-border">
                    {thumbnailPreview ? (
                      <img
                        src={thumbnailPreview}
                        alt="Thumbnail preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Video className="w-8 h-8 text-muted-foreground" />
                      </div>
                    )}
                    {editingVideo.status === "READY" && (
                      <Link
                        to={`/watch/${editingVideo.videoId || editingVideo.id}`}
                        target="_blank"
                        className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="px-3 py-1.5 rounded-full bg-black/75 text-white text-xs font-medium backdrop-blur-sm">
                          Xem video
                        </span>
                      </Link>
                    )}
                  </div>

                  <div className="text-xs space-y-2 py-2 border-b border-border/50 text-muted-foreground">
                    <div className="flex justify-between gap-2">
                      <span className="shrink-0">Liên kết video:</span>
                      {editingVideo.status === "READY" ? (
                        <Link
                          to={`/watch/${editingVideo.videoId || editingVideo.id}`}
                          target="_blank"
                          className="text-stream-red hover:underline break-all truncate max-w-[150px] text-right">
                          /watch/{editingVideo.videoId || editingVideo.id}
                        </Link>
                      ) : (
                        <span>Đang xử lý...</span>
                      )}
                    </div>
                    <div className="flex justify-between">
                      <span>Trạng thái xử lý:</span>
                      <span className="font-medium text-foreground">{editingVideo.status}</span>
                    </div>
                  </div>

                  {/* Visibility Select */}
                  <Select
                    label="Chế độ hiển thị"
                    value={editForm.visibility}
                    onChange={(e) =>
                      setEditForm((c) => ({
                        ...c,
                        visibility: e.target.value,
                      }))
                    }
                    options={VISIBILITY_OPTIONS}
                  />

                  {/* Category Select */}
                  <Select
                    label="Danh mục"
                    value={editForm.categoryId}
                    onChange={(e) =>
                      setEditForm((c) => ({
                        ...c,
                        categoryId: e.target.value,
                      }))
                    }
                    placeholder="Chọn danh mục"
                    options={categories.map((c) => ({ value: c.id, label: c.name }))}
                  />
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-3 p-5 border-t border-border bg-background shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingVideo(null)}>
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={updateMut.isPending}
                isLoading={updateMut.isPending}>
                {updateMut.isPending ? "Đang lưu..." : "Lưu"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
