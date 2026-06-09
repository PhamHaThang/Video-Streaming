import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  Menu,
  Search,
  Bell,
  Upload,
  MoonStar,
  SunMedium,
  ChevronDown,
  LogOut,
  Settings,
  UserRound,
  Tv,
  Shield,
  KeyRound,
  X,
} from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { useThemeStore } from "../../stores/themeStore";
import { useUIStore } from "../../stores/uiStore";
import { timeAgo, getAvatar } from "../../lib/utils";
import Avatar from "../common/Avatar";
import {
  notificationService,
  searchService,
} from "../../services/otherServices";
import { useMyChannel } from "../../hooks/useMyChannel";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [suggestions, setSuggestions] = useState({ videos: [], channels: [], keywords: [] });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(-1);
  const suggestRef = useRef(null);
  const searchInputRef = useRef(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, logout } = useAuthStore();
  const { mode, toggle } = useThemeStore();
  const { toggleSidebar, setUploadModalOpen } = useUIStore();

  const { channel } = useMyChannel();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close suggestions on outside click
  useEffect(() => {
    const handler = (e) => {
      if (suggestRef.current && !suggestRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Debounced rich search suggestions
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setSuggestions({ videos: [], channels: [], keywords: [] });
      setShowSuggestions(false);
      setSelectedIdx(-1);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await searchService.suggestRich({ q: query.trim(), limit: 5 });
        const data = res.data?.data || {};
        const result = {
          videos: data.videos || [],
          channels: data.channels || [],
          keywords: data.keywords || [],
        };
        setSuggestions(result);
        setSelectedIdx(-1);
        const hasItems = result.videos.length > 0 || result.channels.length > 0 || result.keywords.length > 0;
        setShowSuggestions(hasItems);
      } catch {
        setSuggestions({ videos: [], channels: [], keywords: [] });
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Focus mobile search input when overlay opens
  useEffect(() => {
    if (mobileSearchOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [mobileSearchOpen]);

  // Build flat list for keyboard navigation
  const allItems = [
    ...suggestions.keywords.map((k) => ({ type: "keyword", text: k })),
    ...suggestions.videos.map((v) => ({ type: "video", ...v })),
    ...suggestions.channels.map((c) => ({ type: "channel", ...c })),
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setShowSuggestions(false);
      setMobileSearchOpen(false);
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleSuggestionClick = (item) => {
    setShowSuggestions(false);
    setMobileSearchOpen(false);
    if (item.type === "video" && item.id) {
      navigate(`/watch/${item.id}`);
    } else if (item.type === "channel" && item.id) {
      navigate(`/channel/${item.id}`);
    } else {
      const term = item.text || item.title || "";
      setQuery(term);
      navigate(`/search?q=${encodeURIComponent(term)}`);
    }
  };

  const handleKeyDown = (e) => {
    if (!showSuggestions || allItems.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((prev) => (prev < allItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((prev) => (prev > 0 ? prev - 1 : allItems.length - 1));
    } else if (e.key === "Enter" && selectedIdx >= 0) {
      e.preventDefault();
      handleSuggestionClick(allItems[selectedIdx]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  // Highlight matching text
  const highlightMatch = (text, q) => {
    if (!q || !text) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx < 0) return text;
    return (
      <>
        {text.slice(0, idx)}
        <span className="text-stream-red font-medium">{text.slice(idx, idx + q.length)}</span>
        {text.slice(idx + q.length)}
      </>
    );
  };

  // Track flat index for keyboard navigation
  let flatIdx = -1;

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => notificationService.getUnreadCount(),
    enabled: isAuthenticated,
    select: (res) => res.data?.data || 0,
  });

  const { data: notificationsList = [] } = useQuery({
    queryKey: ["notifications", "list"],
    queryFn: () => notificationService.getAll({ page: 0, size: 8 }),
    enabled: isAuthenticated && notificationsOpen,
    select: (res) => {
      const items = res.data?.data?.data || [];
      return Array.isArray(items) ? items.slice(0, 8) : [];
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id) => notificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
    },
  });

  // Search bar component (shared between desktop and mobile)
  const renderSearchBar = (isMobile = false) => (
    <form onSubmit={handleSearch} className="w-full">
      <div ref={suggestRef} className="relative w-full">
        <div className="w-full h-10 flex items-center rounded-full border border-border/80 bg-card/80 px-1.5 shadow-sm transition-all focus-within:border-stream-red/40 focus-within:shadow-[0_8px_30px_rgba(0,0,0,0.08)] hover:border-border">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-stone">
            <Search className="w-4 h-4" />
          </div>
          <input
            ref={isMobile ? searchInputRef : undefined}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              const hasItems = suggestions.videos.length > 0 || suggestions.channels.length > 0 || suggestions.keywords.length > 0;
              if (hasItems) setShowSuggestions(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Tìm kiếm video, kênh..."
            className="flex-1 bg-transparent outline-none px-2 pr-4 placeholder:text-stone/80 text-foreground"
            style={{ fontSize: 13 }}
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); setSuggestions({ videos: [], channels: [], keywords: [] }); setShowSuggestions(false); }}
              className="w-7 h-7 rounded-full flex items-center justify-center text-stone hover:text-foreground hover:bg-white/10 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-stone hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {/* Rich Suggestions dropdown */}
        {showSuggestions && allItems.length > 0 && (
          <div
            className="absolute left-0 right-0 top-12 z-[60] overflow-hidden rounded-2xl border border-border/70 shadow-[0_24px_60px_rgba(0,0,0,0.35)] animate-fade-in"
            style={{
              backgroundColor: "var(--card)",
              color: "var(--card-foreground)",
            }}>
            <div className="max-h-[420px] overflow-y-auto" style={{ scrollbarWidth: "thin" }}>

            {/* Keyword suggestions */}
            {suggestions.keywords.length > 0 && (
              <div className="px-2 pt-2 pb-1">
                {suggestions.keywords.map((k) => {
                  flatIdx++;
                  const idx = flatIdx;
                  return (
                    <button
                      key={`kw-${k}`}
                      type="button"
                      onClick={() => handleSuggestionClick({ type: "keyword", text: k })}
                      className={`w-full flex items-center gap-2.5 text-left px-3 py-2.5 rounded-xl transition-all duration-150 ${
                        selectedIdx === idx
                          ? "bg-stream-red/15 text-stream-red"
                          : "hover:bg-accent"
                      }`}
                      style={{ fontSize: 13.5 }}>
                      <Search className={`w-4 h-4 shrink-0 ${
                        selectedIdx === idx ? "text-stream-red" : "text-muted-foreground"
                      }`} />
                      <span className="truncate">
                        {highlightMatch(k, query)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Video suggestions */}
            {suggestions.videos.length > 0 && (
              <div className="px-2 pb-1">
                <div className="px-3 pt-2 pb-1.5 flex items-center gap-1.5">
                  <span className="uppercase tracking-wider font-semibold text-muted-foreground" style={{ fontSize: 10 }}>Video</span>
                  <div className="flex-1 h-px bg-border/50" />
                </div>
                {suggestions.videos.map((v) => {
                  flatIdx++;
                  const idx = flatIdx;
                  return (
                    <button
                      key={`vid-${v.id}`}
                      type="button"
                      onClick={() => handleSuggestionClick({ type: "video", ...v })}
                      className={`w-full flex items-center gap-3 text-left px-2.5 py-2 rounded-xl transition-all duration-150 ${
                        selectedIdx === idx ? "bg-stream-red/15" : "hover:bg-accent"
                      }`}>
                      {/* Thumbnail */}
                      <div className="w-16 h-10 rounded-lg overflow-hidden border border-white/10 shrink-0">
                        <img
                          src={v.thumbnailUrl || "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=200"}
                          alt=""
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium" style={{ fontSize: 13, lineHeight: 1.3 }}>
                          {highlightMatch(v.title, query)}
                        </p>
                        <p className="truncate text-muted-foreground" style={{ fontSize: 11 }}>
                          {v.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Channel suggestions */}
            {suggestions.channels.length > 0 && (
              <div className="px-2 pb-2">
                <div className="px-3 pt-2 pb-1.5 flex items-center gap-1.5">
                  <span className="uppercase tracking-wider font-semibold text-muted-foreground" style={{ fontSize: 10 }}>Kênh</span>
                  <div className="flex-1 h-px bg-border/50" />
                </div>
                {suggestions.channels.map((c) => {
                  flatIdx++;
                  const idx = flatIdx;
                  return (
                    <button
                      key={`ch-${c.id}`}
                      type="button"
                      onClick={() => handleSuggestionClick({ type: "channel", ...c })}
                      className={`w-full flex items-center gap-3 text-left px-2.5 py-2 rounded-xl transition-all duration-150 ${
                        selectedIdx === idx ? "bg-stream-red/15" : "hover:bg-accent"
                      }`}>
                      <div className="w-9 h-9 rounded-full overflow-hidden border border-white/10 shrink-0">
                        <img
                          src={c.thumbnailUrl || getAvatar(c.title)}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium" style={{ fontSize: 13 }}>
                          {highlightMatch(c.title, query)}
                        </p>
                        <p className="text-muted-foreground" style={{ fontSize: 11 }}>Kênh</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            </div>{/* end scrollable wrapper */}

            {/* Search all action */}
            <div className="border-t border-border/50 px-2 py-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowSuggestions(false);
                  setMobileSearchOpen(false);
                  navigate(`/search?q=${encodeURIComponent(query.trim())}`);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent transition-all duration-150 text-stream-red"
                style={{ fontSize: 13, fontWeight: 500 }}>
                <Search className="w-3.5 h-3.5" />
                Tìm kiếm &quot;{query}&quot;
              </button>
            </div>
          </div>
        )}
      </div>
    </form>
  );

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        backgroundColor: scrolled
          ? "var(--nav-glass)"
          : "color-mix(in srgb, var(--background) 88%, transparent)",
        backdropFilter: "blur(18px) saturate(150%)",
        WebkitBackdropFilter: "blur(18px) saturate(150%)",
        borderBottom: scrolled
          ? "1px solid color-mix(in srgb, var(--border) 75%, transparent)"
          : "1px solid transparent",
      }}>
      <div className={`relative h-14 px-4 md:px-6 flex items-center gap-3 md:gap-5 transition-all duration-200 ${mobileSearchOpen ? "opacity-0 pointer-events-none" : ""}`}>
        <button
          onClick={toggleSidebar}
          className="w-10 h-10 flex items-center justify-center rounded-full border border-border/70 bg-card/80 shadow-sm transition-all hover:-translate-y-0.5 hover:border-stream-red/40 hover:shadow-md"
          aria-label="Toggle menu">
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center gap-2.5 select-none shrink-0">
          <div className="w-9 h-9 rounded-2xl bg-card border border-border/70 shadow-sm overflow-hidden flex items-center justify-center">
            <img
              src="/favicon.svg"
              alt="Xemi"
              className="w-full h-full object-cover"
            />
          </div>
          <span
            className="hidden sm:inline font-semibold tracking-[-0.04em]"
            style={{ fontSize: 16 }}>
            Xemi
          </span>
        </Link>

        {/* Desktop search */}
        <div className="hidden lg:block absolute left-1/2 top-1/2 w-full max-w-[480px] xl:max-w-[600px] -translate-x-1/2 -translate-y-1/2 px-4 z-10">
          {renderSearchBar(false)}
        </div>

        <div className="flex items-center gap-1.5 ml-auto">
          {/* Mobile search toggle */}
          <button
            onClick={() => setMobileSearchOpen(true)}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-full border border-border/70 bg-card/80 shadow-sm transition-all hover:-translate-y-0.5 hover:border-stream-red/40 hover:shadow-md"
            aria-label="Tìm kiếm">
            <Search className="w-[18px] h-[18px]" />
          </button>

          <button
            onClick={toggle}
            className="w-10 h-10 flex items-center justify-center rounded-full border border-border/70 bg-card/80 shadow-sm transition-all hover:-translate-y-0.5 hover:border-stream-red/40 hover:shadow-md"
            aria-label="Toggle theme">
            {mode === "dark" ? (
              <SunMedium className="w-[18px] h-[18px]" />
            ) : (
              <MoonStar className="w-[18px] h-[18px]" />
            )}
          </button>

          {isAuthenticated ? (
            <>
              <button
                onClick={() => setUploadModalOpen(true)}
                className="h-10 px-4 hidden sm:flex items-center gap-2 rounded-full border border-border/70 bg-card/80 shadow-sm transition-all hover:-translate-y-0.5 hover:border-stream-red/40 hover:shadow-md"
                style={{ fontSize: 13 }}>
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">Upload</span>
              </button>

              <div className="relative">
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    setNotificationsOpen((v) => !v);
                  }}
                  className="w-10 h-10 flex items-center justify-center rounded-full border border-border/70 bg-card/80 shadow-sm transition-all hover:-translate-y-0.5 hover:border-stream-red/40 hover:shadow-md relative"
                  aria-label="Thông báo">
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-stream-red ring-2 ring-background" />
                  )}
                </button>

                {notificationsOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setNotificationsOpen(false)}
                    />
                    <div
                      className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-[22px] border border-border/70 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.14)] animate-fade-in"
                      style={{
                        backgroundColor: "var(--popover)",
                        backdropFilter: "blur(22px)",
                        color: "var(--popover-foreground)",
                      }}>
                      <div className="px-3 py-3 mb-2 rounded-2xl bg-white/5 border border-white/10">
                        <p className="font-medium" style={{ fontSize: 13 }}>
                          Thông báo
                        </p>
                        <p
                          className="text-muted-foreground"
                          style={{ fontSize: 12 }}>
                          {unreadCount > 0
                            ? `Bạn có ${unreadCount} thông báo chưa đọc.`
                            : "Bạn đã xem tất cả thông báo."}
                        </p>
                      </div>

                      {/* Notification list */}
                      <div className="max-h-64 overflow-y-auto scrollbar-thin">
                        {notificationsList.length > 0 ? (
                          notificationsList.map((n) => (
                            <button
                              key={n.id}
                              onClick={() => {
                                const targetUrl = n.action?.target || n.link || n.targetUrl;
                                if (!n.isRead) {
                                  markAsReadMutation.mutate(n.id);
                                }
                                setNotificationsOpen(false);
                                if (targetUrl) {
                                  navigate(targetUrl);
                                }
                              }}
                              className={`w-full flex items-start gap-2.5 text-left px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors ${!n.isRead ? "bg-white/5" : ""}`}>
                              <div className="w-8 h-8 rounded-full bg-stream-red/10 flex items-center justify-center shrink-0 mt-0.5">
                                <Bell className="w-3.5 h-3.5 text-stream-red" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p
                                  className="line-clamp-2"
                                  style={{ fontSize: 12, lineHeight: 1.5 }}>
                                  {n.message || n.content || n.title}
                                </p>
                                <p
                                  className="text-muted-foreground mt-0.5"
                                  style={{ fontSize: 11 }}>
                                  {timeAgo(n.createdAt)}
                                </p>
                              </div>
                              {!n.isRead && (
                                <span className="w-2 h-2 rounded-full bg-stream-red shrink-0 mt-2" />
                              )}
                            </button>
                          ))
                        ) : (
                          <p
                            className="text-center text-muted-foreground py-4"
                            style={{ fontSize: 12 }}>
                            Chưa có thông báo nào
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => markAllReadMutation.mutate()}
                        disabled={
                          markAllReadMutation.isPending || unreadCount === 0
                        }
                        className="w-full flex items-center justify-center text-center px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-1"
                        style={{ fontSize: 13 }}>
                        {markAllReadMutation.isPending
                          ? "Đang đánh dấu..."
                          : "Đánh dấu đã xem tất cả"}
                      </button>

                      <button
                        onClick={() => {
                          setNotificationsOpen(false);
                          navigate("/notifications");
                        }}
                        className="mt-1 w-full flex items-center justify-center text-center px-3 py-2.5 rounded-xl bg-stream-red text-white transition-colors hover:bg-stream-red/90"
                        style={{ fontSize: 13 }}>
                        Tất cả thông báo
                      </button>
                    </div>
                  </>
                )}
              </div>

              <div className="relative">
                <button
                  onClick={() => setProfileOpen((v) => !v)}
                  className="h-10 pl-1 pr-2 flex items-center gap-2 rounded-full border border-border/70 bg-card/80 shadow-sm transition-all hover:-translate-y-0.5 hover:border-stream-red/40 hover:shadow-md"
                  style={{ fontSize: 11, fontWeight: 600 }}
                  aria-label="Profile menu">
                  <Avatar
                    src={user?.avatarUrl || getAvatar(user?.displayName || user?.username)}
                    name={user?.displayName || user?.username}
                    size="8"
                  />
                  <ChevronDown className="hidden md:block w-4 h-4 text-stone" />
                </button>

                {profileOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setProfileOpen(false)}
                    />
                    <div
                      className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-[22px] border border-border/70 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.14)] animate-fade-in"
                      style={{
                        backgroundColor: "var(--popover)",
                        backdropFilter: "blur(22px)",
                        color: "var(--popover-foreground)",
                      }}>
                      <div className="px-3 py-3 mb-2 rounded-2xl bg-white/5 border border-white/10">
                        <p className="font-medium" style={{ fontSize: 13 }}>
                          {user?.displayName || user?.username}
                        </p>
                        <p
                          className="text-muted-foreground truncate"
                          style={{ fontSize: 12 }}>
                          {user?.email}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          navigate("/profile");
                        }}
                        className="w-full flex items-center gap-2 text-left px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors"
                        style={{ fontSize: 13 }}>
                        <UserRound className="w-4 h-4" />
                        Hồ sơ cá nhân
                      </button>
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          if (channel?.channelId) {
                            navigate(`/channel/${channel.channelId}`);
                          } else {
                            navigate("/studio");
                          }
                        }}
                        className="w-full flex items-center gap-2 text-left px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors"
                        style={{ fontSize: 13 }}>
                        <Tv className="w-4 h-4" />
                        Kênh của tôi
                      </button>
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          navigate("/settings?tab=password");
                        }}
                        className="w-full flex items-center gap-2 text-left px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors"
                        style={{ fontSize: 13 }}>
                        <KeyRound className="w-4 h-4" />
                        Đổi mật khẩu
                      </button>
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          navigate("/studio");
                        }}
                        className="w-full flex items-center gap-2 text-left px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors"
                        style={{ fontSize: 13 }}>
                        <img
                          src="/favicon.svg"
                          alt=""
                          className="w-4 h-4 rounded-sm"
                        />
                        Creator Studio
                      </button>
                      {user?.roles?.includes("ADMIN") && (
                        <div className="border-t border-white/10 mt-1 pt-2 pb-1">
                          <div className="px-3 mb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Quản trị
                          </div>
                          <button
                            onClick={() => {
                              setProfileOpen(false);
                              navigate("/admin/users");
                            }}
                            className="w-full flex items-center gap-2 text-left px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors text-stream-red"
                            style={{ fontSize: 13 }}>
                            <Shield className="w-4 h-4" />
                            Admin Dashboard
                          </button>
                        </div>
                      )}
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          navigate("/settings");
                        }}
                        className="w-full flex items-center gap-2 text-left px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors"
                        style={{ fontSize: 13 }}>
                        <Settings className="w-4 h-4" />
                        Cài đặt
                      </button>
                      <div className="border-t border-white/10 mt-1 pt-1">
                        <button
                          onClick={() => {
                            setProfileOpen(false);
                            logout();
                            navigate("/");
                          }}
                          className="w-full flex items-center gap-2 text-left px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors text-stream-red"
                          style={{ fontSize: 13 }}>
                          <LogOut className="w-4 h-4" />
                          Đăng xuất
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <Link
              to="/login"
              className="h-10 px-5 flex items-center gap-2 rounded-full bg-[linear-gradient(135deg,var(--stream-red),#ff7b6b)] text-white shadow-[0_12px_24px_rgba(230,57,70,0.22)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_30px_rgba(230,57,70,0.28)]"
              style={{ fontSize: 13, fontWeight: 500 }}>
              Đăng nhập
            </Link>
          )}
        </div>
      </div>

      {/* Mobile search overlay */}
      {mobileSearchOpen && (
        <div
          className="lg:hidden absolute inset-x-0 top-0 h-14 z-[60] flex items-center px-4 animate-fade-in"
          style={{
            backgroundColor: "var(--background)",
            backdropFilter: "blur(18px)",
          }}>
          <div className="w-full max-w-xl mx-auto">
            {renderSearchBar(true)}
          </div>
        </div>
      )}
    </header>
  );
}
