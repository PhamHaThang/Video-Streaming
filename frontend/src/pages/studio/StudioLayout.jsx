import { useState, useCallback, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Film,
  BarChart3,
  MessageSquare,
  Palette,
  ChevronLeft,
  Menu,
  Upload,
  Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuthStore } from "../../stores/authStore";
import { useMyChannel } from "../../hooks/useMyChannel";
import Avatar from "../../components/common/Avatar";
import Navbar from "../../components/layout/Navbar";
import EmptyState from "../../components/ui/EmptyState";
import DashboardTab from "./tabs/DashboardTab";
import ContentTab from "./tabs/ContentTab";
import CommentsTab from "./tabs/CommentsTab";
import CustomisationTab from "./tabs/CustomisationTab";

const TABS = [
  { id: "dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { id: "content", label: "Nội dung", icon: Film },
  { id: "comments", label: "Bình luận", icon: MessageSquare },
  { id: "customisation", label: "Tuỳ chỉnh kênh", icon: Palette },
];

export default function StudioLayout() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TABS.some((t) => t.id === searchParams.get("tab"))
    ? searchParams.get("tab")
    : "dashboard";
  const setActiveTab = useCallback(
    (tabId) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", tabId);
        return next;
      }, { replace: true });
      // Invalidate studio queries for the new tab so data is always fresh
      qc.invalidateQueries({ queryKey: ["studio"] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
    },
    [setSearchParams, qc]
  );

  // Also refetch when the tab is first shown (e.g. after an upload)
  useEffect(() => {
    qc.invalidateQueries({ queryKey: ["studio"] });
    qc.invalidateQueries({ queryKey: ["analytics"] });
  }, [activeTab, qc]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const { channel, isLoading: isChannelLoading } = useMyChannel();

  const createChannelMut = useMutation({
    mutationFn: async () => {
      // Generate a safe handle: lowercase, alphanumeric + underscore only
      const baseHandle = (user?.username || "user")
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "");
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const handle = `@${baseHandle}${randomSuffix}`;
      const channelName = user?.displayName || user?.username || "Kênh của tôi";

      return channelService.create({
        channelName,
        handle,
        description: "Kênh mới tạo",
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-channel"] });
      toast.success("Tạo kênh thành công!");
    },
    onError: () => {
      toast.error("Không thể tạo kênh, vui lòng thử lại sau.");
    },
  });

  const renderTab = () => {
    if (isChannelLoading) {
      return (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-stream-red" />
        </div>
      );
    }

    if (!channel) {
      return (
        <EmptyState
          icon={Upload}
          title="Bạn chưa có kênh"
          description="Hãy tạo một kênh để bắt đầu tải lên video và sử dụng Studio."
          action={
            <button
              onClick={() => createChannelMut.mutate()}
              disabled={createChannelMut.isPending}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-stream-red text-white font-medium hover:bg-stream-red/90 transition-colors disabled:opacity-50"
              style={{ fontSize: 13 }}>
              {createChannelMut.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : null}
              {createChannelMut.isPending ? "Đang tạo..." : "Tạo kênh ngay"}
            </button>
          }
        />
      );
    }

    switch (activeTab) {
      case "dashboard":
        return <DashboardTab channel={channel} user={user} />;
      case "content":
        return <ContentTab channel={channel} user={user} />;
      case "comments":
        return <CommentsTab channel={channel} user={user} />;
      case "customisation":
        return <CustomisationTab channel={channel} user={user} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="flex min-h-[calc(100vh-56px)] pt-14">
        {/* Studio Sidebar */}
        <aside
          className="fixed left-0 top-14 bottom-0 z-30 border-r border-border bg-card/80 transition-all duration-300 flex flex-col"
          style={{
            width: sidebarCollapsed ? 72 : 240,
            backdropFilter: "blur(16px)",
          }}>
          {/* Channel info */}
          <div className="p-4 border-b border-border">
            <div
              className={`flex items-center gap-3 ${sidebarCollapsed ? "justify-center" : ""}`}>
              <Avatar
                src={channel?.avatarUrl}
                name={channel?.channelName || user?.displayName || user?.username}
                size="10"
              />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="font-medium truncate" style={{ fontSize: 13 }}>
                    {channel?.channelName ||
                      user?.displayName ||
                      user?.username ||
                      "Chưa có kênh"}
                  </p>
                  <p
                    className="text-muted-foreground truncate"
                    style={{ fontSize: 11 }}>
                    {channel?.handle ? `${channel.handle}` : "Xemi Studio"}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Nav items */}
          <nav className="flex-1 py-2 px-2 space-y-0.5 overflow-y-auto">
            {TABS.map((tab) => {
              const active = tab.id === activeTab;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  disabled={!channel}
                  className={`w-full flex items-center gap-3 rounded-xl transition-all duration-200 ${
                    active
                      ? "bg-stream-red/10 text-stream-red font-medium"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                  } ${sidebarCollapsed ? "justify-center px-2 h-11" : "px-3 h-11"}`}
                  style={{ fontSize: 13 }}
                  title={sidebarCollapsed ? tab.label : undefined}>
                  <Icon
                    className="w-[18px] h-[18px] shrink-0"
                    strokeWidth={active ? 2 : 1.6}
                  />
                  {!sidebarCollapsed && <span>{tab.label}</span>}
                </button>
              );
            })}
          </nav>

          {/* Collapse toggle + back */}
          <div className="p-2 border-t border-border space-y-1">
            <button
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="w-full flex items-center gap-3 px-3 h-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              style={{ fontSize: 13 }}
              title={sidebarCollapsed ? "Mở rộng" : "Thu gọn"}>
              <Menu className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
              {!sidebarCollapsed && <span>Thu gọn</span>}
            </button>
            <Link
              to="/"
              className="w-full flex items-center gap-3 px-3 h-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              style={{ fontSize: 13 }}>
              <ChevronLeft
                className="w-[18px] h-[18px] shrink-0"
                strokeWidth={1.6}
              />
              {!sidebarCollapsed && <span>Quay lại Xemi</span>}
            </Link>
          </div>
        </aside>

        {/* Main content */}
        <main
          className="flex-1 transition-all duration-300"
          style={{ marginLeft: sidebarCollapsed ? 72 : 240 }}>
          <div className="px-6 md:px-10 py-8 max-w-[1100px] mx-auto">
            {renderTab()}
          </div>
        </main>
      </div>
    </div>
  );
}
