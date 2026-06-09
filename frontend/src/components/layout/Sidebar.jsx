import { NavLink, useLocation } from "react-router-dom";


import {
  Home,
  ThumbsUp,
  Bookmark,
  ListVideo,
  ChevronRight,
  TvMinimal,
  Globe,
  TrendingUp,
  History,
  Tag,
  Gamepad2,
  Music2,
  Film,
  GraduationCap,
  Newspaper,
  Dumbbell,
  Palette,
  Utensils,
  Cpu,
  Layers,
} from "lucide-react";
import { useUIStore } from "../../stores/uiStore";
import { useCategories } from "../../hooks/useCategories";
import CategoryIcon from "../ui/CategoryIcon";

// Map category slugs to icons for a richer sidebar
const CATEGORY_ICON_MAP = {
  gaming: "Gamepad2",
  music: "Music2",
  film: "Film",
  movie: "Film",
  education: "GraduationCap",
  news: "Newspaper",
  sport: "Dumbbell",
  sports: "Dumbbell",
  art: "Palette",
  food: "Utensils",
  cooking: "Utensils",
  technology: "Cpu",
  tech: "Cpu",
  science: "GraduationCap",
  entertainment: "Film",
};

const primaryItems = [
  { icon: Home, label: "Trang chủ", to: "/" },
  { icon: Globe, label: "Khám phá", to: "/explore" },
  { icon: TrendingUp, label: "Thịnh hành", to: "/trending" },
  { icon: TvMinimal, label: "Đăng ký", to: "/subscriptions" },
];

const libraryItems = [
  { icon: History, label: "Lịch sử", to: "/history" },
  { icon: ListVideo, label: "Danh sách phát", to: "/playlists" },
  { icon: ThumbsUp, label: "Đã thích", to: "/liked" },
  { icon: Bookmark, label: "Xem sau", to: "/watch-later" },
];

function SidebarSection({ title, items }) {
  const { isMobile, closeSidebar } = useUIStore();
  const location = useLocation();

  return (
    <div className="px-3 py-3">
      {title && (
        <div
          className="px-3 mb-2 text-stone"
          style={{
            fontSize: 11,
            fontWeight: 500,
            textTransform: "uppercase",
            letterSpacing: "0.12em",
          }}>
          {title}
        </div>
      )}
      <ul className="space-y-1">
        {items.map((item) => {
          let isItemActive = false;
          if (item.to === "/") {
            isItemActive = location.pathname === "/";
          } else if (item.to === "/explore") {
            isItemActive =
              location.pathname === "/explore" &&
              !location.search.includes("category=");
          } else {
            isItemActive = location.pathname.startsWith(item.to);
          }

          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={isMobile ? closeSidebar : undefined}
                className={() =>
                  `group relative w-full h-11 flex items-center gap-3 px-3 rounded-2xl transition-all duration-200 ${
                    isItemActive
                      ? "bg-stream-red/10 text-stream-red font-medium shadow-sm shadow-stream-red/10"
                      : "text-foreground/78 hover:bg-accent/80 hover:text-foreground"
                  }`
                }
                style={{ fontSize: 13 }}>
                {isItemActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-stream-red opacity-100" />
                )}
                <item.icon
                  className="w-4.5 h-4.5 flex-shrink-0 transition-transform duration-200 group-hover:scale-105"
                  strokeWidth={1.8}
                />
                <span className="flex-1">{item.label}</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-60 group-hover:translate-x-0" />
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CategorySection() {
  const { isMobile, closeSidebar } = useUIStore();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const currentCategory = searchParams.get("category");

  const { categories } = useCategories({ limit: 9 });

  if (categories.length === 0) return null;

  const categoryItems = categories.map((cat) => {
    const slug = (cat.slug || cat.name || "").toLowerCase();
    return {
      iconName: cat.iconUrl,
      slug: slug,
      label: cat.name,
      to: `/explore?category=${cat.slug || cat.id}`,
      value: (cat.slug || cat.id)?.toString(),
    };
  });

  return (
    <div className="px-3 py-3">
      <div
        className="px-3 mb-2 text-stone"
        style={{
          fontSize: 11,
          fontWeight: 500,
          textTransform: "uppercase",
          letterSpacing: "0.12em",
        }}>
        Danh mục
      </div>
      <ul className="space-y-1">
        {categoryItems.map((item) => {
          const isCategoryActive =
            location.pathname === "/explore" && currentCategory === item.value;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={isMobile ? closeSidebar : undefined}
                className={() =>
                  `group relative w-full h-10 flex items-center gap-3 px-3 rounded-2xl transition-all duration-200 ${
                    isCategoryActive
                      ? "bg-stream-red/10 text-stream-red font-medium shadow-sm shadow-stream-red/10"
                      : "text-foreground/78 hover:bg-accent/80 hover:text-foreground"
                  }`
                }
                style={{ fontSize: 13 }}>
                {isCategoryActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-stream-red opacity-100" />
                )}
                <CategoryIcon
                  name={item.iconName || CATEGORY_ICON_MAP[item.slug]}
                  className="w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:scale-105"
                  strokeWidth={1.8}
                />
                <span className="flex-1 truncate">{item.label}</span>
              </NavLink>
            </li>
          );
        })}
        {/* <li>
                    <NavLink
                        to="/explore"
                        onClick={isMobile ? closeSidebar : undefined}
                        className={() => {
                            const isAllCategoriesActive = location.pathname === "/explore" && !currentCategory;
                            return `group relative w-full h-10 flex items-center gap-3 px-3 rounded-2xl transition-all duration-200 ${
                                isAllCategoriesActive
                                    ? "bg-stream-red/10 text-stream-red font-medium shadow-sm shadow-stream-red/10"
                                    : "text-foreground/78 hover:bg-accent/80 hover:text-foreground"
                            }`;
                        }}
                        style={{ fontSize: 13 }}>
                        {location.pathname === "/explore" && !currentCategory && <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-stream-red opacity-100" />}
                        <Layers className="w-4 h-4 flex-shrink-0" strokeWidth={1.8} />
                        <span className="flex-1">Tất cả danh mục</span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-60 group-hover:translate-x-0" />
                    </NavLink>
                </li> */}
      </ul>
    </div>
  );
}

export default function Sidebar() {
  const { sidebarOpen, closeSidebar, isMobile } = useUIStore();

  return (
    <>
      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-sm z-30 animate-fade-in"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className="fixed left-0 top-14 bottom-0 z-40 overflow-y-auto transition-all duration-300"
        style={{
          width: sidebarOpen ? 272 : 0,
          opacity: sidebarOpen ? 1 : 0,
          pointerEvents: sidebarOpen ? "auto" : "none",
        }}>
        <div
          className="h-full w-[272px] border-r border-sidebar-border/80 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--sidebar)_94%,transparent),var(--sidebar))] shadow-[12px_0_30px_rgba(0,0,0,0.06)]"
          style={{
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
          }}>
          <SidebarSection items={primaryItems} />
          <div className="mx-6 border-t border-sidebar-border/80" />
          <SidebarSection title="Thư viện" items={libraryItems} />
          <div className="mx-6 border-t border-sidebar-border/80" />
          <CategorySection />
        </div>
      </aside>
    </>
  );
}
