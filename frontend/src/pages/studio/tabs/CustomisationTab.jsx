import { useState, useRef, useEffect } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { Camera, ImagePlus, Palette, Save, Loader2 } from "lucide-react";
import channelService from "../../../services/channelService";
import { useAuthStore } from "../../../stores/authStore";
import EmptyState from "../../../components/ui/EmptyState";
import Avatar from "../../../components/common/Avatar";

export default function CustomisationTab({ channel, user }) {
  const qc = useQueryClient();
  const { refreshMyChannel } = useAuthStore();
  const avatarRef = useRef(null);
  const bannerRef = useRef(null);

  const [form, setForm] = useState({
    name: channel?.channelName || "",
    handle: channel?.handle || "",
    description: channel?.description || "",
  });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);

  // Sync form when channel changes
  useEffect(() => {
    if (channel)
      setForm({
        name: channel.channelName || "",
        handle: (channel.handle || "").replace(/^@/, ""),
        description: channel.description || "",
      });
  }, [channel]);

  const updateMut = useMutation({
    mutationFn: async () => {
      // Update channel info
      await channelService.update(channel.channelId, {
        channelName: form.name.trim(),
        handle: form.handle ? `@${form.handle.trim()}` : "",
        description: form.description.trim(),
      });
      // Upload avatar if changed
      if (avatarFile) {
        const fd = new FormData();
        fd.append("file", avatarFile);
        await channelService.uploadAvatar(channel.channelId, fd);
      }
      // Upload banner if changed
      if (bannerFile) {
        const fd = new FormData();
        fd.append("file", bannerFile);
        await channelService.uploadBanner(channel.channelId, fd);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-channel"] });
      // Sync channel data into authStore so Navbar/ChannelPage reflect changes
      refreshMyChannel();
      toast.success("Đã cập nhật kênh");
      setAvatarFile(null);
      setBannerFile(null);
      setAvatarPreview(null);
      setBannerPreview(null);
    },
    onError: (err) => {
      console.error("Update error:", err);
      const msg = err?.response?.data?.message || "Không thể cập nhật kênh";
      toast.error(msg);
    },
  });

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handleBannerChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
    e.target.value = "";
  };

  if (!channel)
    return (
      <EmptyState
        icon={Palette}
        title="Chưa có kênh"
        description="Bạn cần tạo kênh trước khi tuỳ chỉnh."
      />
    );

  const hasChanges =
    form.name !== (channel.channelName || "") ||
    form.handle !== (channel.handle || "").replace(/^@/, "") ||
    form.description !== (channel.description || "") ||
    avatarFile ||
    bannerFile;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Tuỳ chỉnh kênh</h1>
        <p className="text-muted-foreground mt-1" style={{ fontSize: 13 }}>
          Thay đổi thông tin và giao diện kênh của bạn
        </p>
      </div>

      {/* Banner */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-5 border-b border-border">
          <h3 className="font-medium" style={{ fontSize: 15 }}>
            Ảnh bìa
          </h3>
          <p className="text-muted-foreground mt-0.5" style={{ fontSize: 12 }}>
            Khuyến nghị kích thước 2048 x 1152 px
          </p>
        </div>
        <div className="p-5">
          <div
            onClick={() => bannerRef.current?.click()}
            className="relative w-full aspect-[6/1] rounded-xl border-2 border-dashed border-border bg-accent/30 overflow-hidden cursor-pointer hover:border-stream-red/40 transition-colors group">
            {bannerPreview || channel.bannerUrl ? (
              <img
                src={bannerPreview || channel.bannerUrl}
                alt="Banner"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                <ImagePlus className="w-8 h-8 mb-2" />
                <span style={{ fontSize: 13 }}>Nhấn để tải ảnh bìa</span>
              </div>
            )}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <Camera className="w-6 h-6 text-white" />
            </div>
          </div>
          <input
            ref={bannerRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleBannerChange}
          />
        </div>
      </div>

      {/* Avatar + Info */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-5 border-b border-border">
          <h3 className="font-medium" style={{ fontSize: 15 }}>
            Thông tin kênh
          </h3>
        </div>
        <div className="p-5 space-y-6">
          {/* Avatar */}
          <div className="flex items-center gap-5">
            <div
              onClick={() => avatarRef.current?.click()}
              className="relative cursor-pointer group shrink-0">
              <Avatar
                src={avatarPreview || channel.avatarUrl}
                name={form.name || user?.displayName}
                size="24"
                className="border-2 border-dashed border-border group-hover:border-stream-red/40 transition-colors"
                fontSize="2rem"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
                <Camera className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <p className="font-medium" style={{ fontSize: 14 }}>
                Ảnh đại diện
              </p>
              <p
                className="text-muted-foreground mt-0.5"
                style={{ fontSize: 12 }}>
                Nhấn vào ảnh để thay đổi. Khuyến nghị 800 x 800 px.
              </p>
            </div>
            <input
              ref={avatarRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>

          {/* Name */}
          <label className="block">
            <span className="text-sm font-medium mb-1.5 block">Tên kênh</span>
            <input
              value={form.name}
              onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
              maxLength={100}
              className="w-full h-11 rounded-xl border border-border bg-background px-4 outline-none focus:border-stream-red transition-colors"
              placeholder="Tên kênh của bạn"
            />
          </label>

          {/* Handle */}
          <label className="block">
            <span className="text-sm font-medium mb-1.5 block">Handle</span>
            <div className="relative">
              <span
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                style={{ fontSize: 14 }}>
                @
              </span>
              <input
                value={form.handle}
                onChange={(e) =>
                  setForm((c) => ({
                    ...c,
                    handle: e.target.value.replace(/[^a-zA-Z0-9_]/g, ""),
                  }))
                }
                maxLength={49}
                className="w-full h-11 rounded-xl border border-border bg-background pl-8 pr-4 outline-none focus:border-stream-red transition-colors"
                placeholder="your_handle"
              />
            </div>
            <p className="text-muted-foreground mt-1" style={{ fontSize: 11 }}>
              Chỉ chứa chữ, số, và dấu gạch dưới
            </p>
          </label>

          {/* Description */}
          <label className="block">
            <span className="text-sm font-medium mb-1.5 block">Mô tả kênh</span>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((c) => ({ ...c, description: e.target.value }))
              }
              rows={5}
              maxLength={1000}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-stream-red transition-colors resize-y"
              placeholder="Giới thiệu về kênh của bạn..."
            />
            <p
              className="text-muted-foreground mt-1 text-right"
              style={{ fontSize: 11 }}>
              {form.description.length}/1000
            </p>
          </label>
        </div>
      </div>

      {/* Save */}
      <div className="flex justify-end">
        <button
          onClick={() => updateMut.mutate()}
          disabled={updateMut.isPending || !hasChanges}
          className="h-11 px-6 rounded-full bg-stream-red text-white font-medium flex items-center gap-2 hover:bg-stream-red/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ fontSize: 14 }}>
          {updateMut.isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Đang lưu...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" /> Lưu thay đổi
            </>
          )}
        </button>
      </div>
    </div>
  );
}
