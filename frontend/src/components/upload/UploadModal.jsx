import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import { Upload, Film, X, Image } from "lucide-react";
import videoService from "../../services/videoService";

import { useAuthStore } from "../../stores/authStore";
import { useUIStore } from "../../stores/uiStore";
import { useMyChannel } from "../../hooks/useMyChannel";
import { useCategoryOptions } from "../../hooks/useCategories";
import toast from "react-hot-toast";
import Button from "../ui/Button";
import Select from "../ui/Select";
import { VISIBILITY_OPTIONS } from "../../lib/utils";


export default function UploadModal() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();
  const { uploadModalOpen, setUploadModalOpen } = useUIStore();

  const [file, setFile] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "other",
    tags: "",
    visibility: "PUBLIC",
  });
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  // Manage body scroll overflow
  useEffect(() => {
    if (uploadModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [uploadModalOpen]);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && uploadModalOpen) {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [uploadModalOpen, uploading]); // rebind if uploading state changes

  const handleThumbnailChange = (e) => {
    const selectedFile = e.target.files?.[0] || null;
    setThumbnail(selectedFile);
    if (selectedFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setThumbnailPreview(null);
    }
    e.target.value = "";
  };

  const removeThumbnail = () => {
    setThumbnail(null);
    setThumbnailPreview(null);
  };

  // Fetch categories and channel
  const { options: categoryOptions } = useCategoryOptions({ enabled: uploadModalOpen });
  const { channel: myChannel } = useMyChannel();

  const onDrop = useCallback((accepted) => {
    if (accepted.length > 0) {
      const selectedFile = accepted[0];
      setFile(selectedFile);
      // Auto fill title from file name (minus extension)
      const nameWithoutExt = selectedFile.name.substring(0, selectedFile.name.lastIndexOf('.')) || selectedFile.name;
      setForm((prev) => ({ ...prev, title: nameWithoutExt.substring(0, 100) }));
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "video/*": [".mp4", ".mkv", ".webm", ".avi", ".mov"] },
    maxFiles: 1,
    maxSize: 2 * 1024 * 1024 * 1024, // 2GB
  });

  const update = (field) => (e) =>
    setForm({ ...form, [field]: e.target.value });

  const resetState = () => {
    setFile(null);
    setThumbnail(null);
    setThumbnailPreview(null);
    setForm({
      title: "",
      description: "",
      category: "other",
      tags: "",
      visibility: "PUBLIC",
    });
    setProgress(0);
    setUploading(false);
  };

  const handleClose = () => {
    if (uploading) {
      if (window.confirm("Quá trình tải video lên đang diễn ra. Bạn có chắc chắn muốn hủy và đóng cửa sổ này?")) {
        setUploadModalOpen(false);
        resetState();
      }
    } else {
      setUploadModalOpen(false);
      resetState();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("Vui lòng chọn file video");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    if (thumbnail) formData.append("thumbnail", thumbnail);
    
    const metadata = JSON.stringify({
      title: form.title,
      description: form.description,
      categorySlug: form.category,
      tags: form.tags
        ? form.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
      visibility: form.visibility,
    });
    formData.append(
      "metadata",
      new Blob([metadata], { type: "application/json" }),
    );

    setUploading(true);
    setProgress(0);
    try {
      await videoService.upload(formData, (progressEvent) => {
        const pct = Math.round(
          (progressEvent.loaded * 100) / (progressEvent.total || 1),
        );
        setProgress(pct);
      }, myChannel?.channelId);
      toast.success("Upload thành công! Video đang được xử lý.");
      
      queryClient.invalidateQueries({ queryKey: ["studio", "videos"] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
      setUploadModalOpen(false);
      resetState();

      // Check current page: if not on studio layout, navigate
      if (window.location.pathname !== "/studio" || new URLSearchParams(window.location.search).get("tab") !== "content") {
        navigate("/studio?tab=content");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload thất bại");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  if (!uploadModalOpen) return null;



  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div 
        className="absolute inset-0" 
        onClick={handleClose} 
      />

      <div 
        className={`relative z-10 w-full bg-background border border-border rounded-3xl shadow-[0_30px_80px_rgba(0,0,0,0.35)] overflow-hidden transition-all duration-300 flex flex-col max-h-[90vh] ${
          !file ? "max-w-2xl" : "max-w-5xl"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/80 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              {!file ? "Tải video lên" : "Chi tiết video"}
            </h2>
            {file && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[300px] md:max-w-xl">
                Tệp: <span className="font-medium text-foreground">{file.name}</span>
              </p>
            )}
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors shrink-0"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          {!file ? (
            <div className="relative overflow-hidden py-6">
              {/* Background Decorative Glow */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-stream-red/10 rounded-full blur-[100px] pointer-events-none -z-10" />

              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-2xl p-8 md:p-14 text-center cursor-pointer transition-all duration-300 ${
                  isDragActive
                    ? "border-stream-red bg-stream-red/5 scale-[0.99] shadow-inner"
                    : "border-border/60 hover:border-stream-red/60 hover:bg-muted/30"
                } relative group overflow-hidden`}
              >
                <input {...getInputProps()} />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-stream-red/[0.02] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-card/80 border border-border shadow-lg flex items-center justify-center group-hover:scale-110 group-hover:border-stream-red/30 group-hover:shadow-stream-red/10 transition-all duration-300 relative">
                  <div className="absolute inset-0 rounded-3xl bg-stream-red/5 animate-ping opacity-20 group-hover:opacity-40" />
                  <Upload className="w-9 h-9 text-stream-red" />
                </div>

                <h3 className="font-semibold text-base mb-2 text-foreground group-hover:text-stream-red transition-colors">
                  Kéo thả hoặc click để chọn file video
                </h3>
                <p className="text-muted-foreground text-xs max-w-sm mx-auto leading-relaxed">
                  Các định dạng hỗ trợ: MP4, MKV, WebM, AVI, MOV <br />
                  Dung lượng tối đa: 2 GB
                </p>
              </div>

              {/* Quick Perks / Guidelines footer inside card */}
              <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-border/40 text-center">
                <div className="space-y-1">
                  <span className="block text-xs font-semibold text-foreground">Ultra HD</span>
                  <span className="text-[10px] text-muted-foreground">Chất lượng cao</span>
                </div>
                <div className="space-y-1 border-x border-border/40">
                  <span className="block text-xs font-semibold text-foreground">Xử lý HLS</span>
                  <span className="text-[10px] text-muted-foreground">Streaming mượt mà</span>
                </div>
                <div className="space-y-1">
                  <span className="block text-xs font-semibold text-foreground">Đa thiết bị</span>
                  <span className="text-[10px] text-muted-foreground">Tự động tối ưu</span>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column (Metadata - 2/3 width) */}
              <div className="lg:col-span-2 space-y-5">
                {/* File summary */}
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-card border border-border shadow-sm">
                  <div className="w-12 h-12 rounded-xl bg-stream-red/10 flex items-center justify-center flex-shrink-0">
                    <Film className="w-6 h-6 text-stream-red" />
                  </div>
                  <div className="min-w-0 flex-1 flex justify-between items-center">
                    <div>
                      <p className="font-semibold line-clamp-1 text-sm text-foreground">
                        {file.name}
                      </p>
                      <p className="text-muted-foreground text-xs mt-0.5">
                        {(file.size / (1024 * 1024)).toFixed(1)} MB
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => { setFile(null); removeThumbnail(); }}
                      disabled={uploading}
                    >
                      Thay đổi file
                    </Button>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="block mb-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Tiêu đề (bắt buộc)
                  </label>
                  <input
                    value={form.title}
                    onChange={update("title")}
                    required
                    maxLength={100}
                    placeholder="Thêm tiêu đề mô tả video của bạn"
                    className="w-full h-11 px-4 rounded-xl border border-border bg-card/50 placeholder:text-stone/40 focus:border-stream-red outline-none transition-colors text-sm focus:bg-card focus:ring-1 focus:ring-stream-red"
                  />
                  <div className="flex justify-end text-[10px] text-muted-foreground mt-1">
                    {form.title.length}/100
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block mb-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Mô tả
                  </label>
                  <textarea
                    value={form.description}
                    onChange={update("description")}
                    rows={4}
                    maxLength={5000}
                    placeholder="Giới thiệu về nội dung video cho người xem biết..."
                    className="w-full px-4 py-3 rounded-xl border border-border bg-card/50 placeholder:text-stone/40 focus:border-stream-red outline-none transition-colors text-sm resize-y focus:bg-card focus:ring-1 focus:ring-stream-red"
                  />
                  <div className="flex justify-end text-[10px] text-muted-foreground mt-1">
                    {form.description.length}/5000
                  </div>
                </div>

                {/* Thumbnail Selector */}
                <div>
                  <label className="block mb-1 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Hình thu nhỏ (tùy chọn)
                  </label>
                  <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                    Tải lên một hình ảnh bắt mắt để kích thích người xem click vào video của bạn.
                  </p>
                  
                  <div className="flex items-start gap-4">
                    <input
                      type="file"
                      id="thumbnail-upload"
                      accept="image/*"
                      onChange={handleThumbnailChange}
                      className="hidden"
                    />

                    {!thumbnailPreview ? (
                      <label
                        htmlFor="thumbnail-upload"
                        className="flex flex-col items-center justify-center border border-dashed border-border rounded-2xl cursor-pointer hover:border-stream-red/50 hover:bg-muted/40 transition-all p-4 aspect-video w-48 shrink-0 bg-card/60 group shadow-sm"
                      >
                        <div className="w-8 h-8 rounded-xl bg-card border border-border flex items-center justify-center mb-1.5 group-hover:border-stream-red/30 transition-colors">
                          <Image className="w-4 h-4 text-muted-foreground group-hover:text-stream-red transition-colors" />
                        </div>
                        <span className="font-semibold text-[11px] text-foreground">Tải ảnh lên</span>
                        <span className="text-[8px] text-muted-foreground mt-0.5 text-center">
                          Tỷ lệ chuẩn 16:9
                        </span>
                      </label>
                    ) : (
                      <div className="relative aspect-video w-48 rounded-2xl overflow-hidden border border-border group bg-card shrink-0 shadow-md">
                        <img
                          src={thumbnailPreview}
                          alt="Thumbnail preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button
                            type="button"
                            onClick={removeThumbnail}
                            className="p-1.5 bg-red-600 rounded-full text-white hover:bg-red-700 transition-colors shadow-lg"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Tags */}
                <div>
                  <label className="block mb-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Thẻ (Tags)
                  </label>
                  <input
                    value={form.tags}
                    onChange={update("tags")}
                    placeholder="Ví dụ: bong da, hai huoc, vlog"
                    className="w-full h-11 px-4 rounded-xl border border-border bg-card/50 placeholder:text-stone/40 focus:border-stream-red outline-none transition-colors text-sm focus:bg-card focus:ring-1 focus:ring-stream-red"
                  />
                </div>
              </div>

              {/* Right Column (Sidebar/Controls - 1/3 width) */}
              <div className="space-y-5 bg-card/40 backdrop-blur-md p-5 rounded-2xl border border-border/80 self-start shadow-xl">
                {/* Video Preview Box */}
                <div className="aspect-video w-full rounded-xl bg-black/95 overflow-hidden relative border border-border shadow-inner flex items-center justify-center">
                  {thumbnailPreview ? (
                    <img
                      src={thumbnailPreview}
                      alt="Thumbnail preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <Film className="w-8 h-8 text-muted-foreground/80 animate-pulse" />
                    </div>
                  )}
                </div>

                {/* Upload progress & submit */}
                {uploading && (
                  <div className="space-y-3 py-3 border-y border-border/50">
                    <div className="w-full h-2.5 rounded-full bg-card border border-border overflow-hidden relative">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          progress === 100 
                            ? "bg-gradient-to-r from-stream-red via-red-400 to-stream-red animate-pulse w-full" 
                            : "bg-stream-red"
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="flex flex-col gap-1 text-xs">
                      <div className="flex justify-between font-medium">
                        {progress < 100 ? (
                          <>
                            <span className="text-muted-foreground">Đang tải video lên...</span>
                            <span className="text-stream-red font-semibold">{progress}%</span>
                          </>
                        ) : (
                          <>
                            <span className="text-stream-red font-bold animate-pulse">Đang lưu và xử lý video trên hệ thống...</span>
                            <span className="text-muted-foreground font-semibold">100%</span>
                          </>
                        )}
                      </div>
                      {progress === 100 && (
                        <p className="text-[10px] text-muted-foreground leading-relaxed animate-fade-in">
                          Hệ thống đang tải video lên kho lưu trữ MinIO và chuẩn bị khởi tạo dịch vụ giải mã/phân giải (HLS). Vui lòng không đóng tab này.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Visibility */}
                <Select
                  label="Chế độ hiển thị"
                  value={form.visibility}
                  onChange={update("visibility")}
                  options={VISIBILITY_OPTIONS}
                />

                {/* Category */}
                <Select
                  label="Danh mục"
                  value={form.category}
                  onChange={update("category")}
                  options={categoryOptions}
                />

                {/* Submit button */}
                <Button
                  type="submit"
                  disabled={uploading}
                  isLoading={uploading}
                  className="w-full rounded-xl"
                >
                  {uploading 
                    ? progress < 100 
                      ? `Đang tải lên... ${progress}%` 
                      : "Đang lưu & xử lý..." 
                    : "Xuất bản video"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
