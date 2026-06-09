import { useState } from "react";
import { Link, Routes, Route, Navigate, useLocation } from "react-router-dom";
import {
  Users,
  FolderTree,
  ChevronLeft,
  ShieldAlert,
  Menu,
} from "lucide-react";
import Navbar from "../../components/layout/Navbar";
import AdminUsersPage from "./AdminUsersPage";
import AdminCategoriesPage from "./AdminCategoriesPage";
import { useAuthStore } from "../../stores/authStore";

const ADMIN_NAV = [
  {
    id: "users",
    path: "/admin/users",
    label: "Quản lý người dùng",
    icon: Users,
  },
  {
    id: "categories",
    path: "/admin/categories",
    label: "Quản lý danh mục",
    icon: FolderTree,
  },
];

export default function AdminLayout() {
  const { isAuthenticated, user } = useAuthStore();
  const isAdmin = isAuthenticated && user?.roles?.includes("ADMIN");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="flex min-h-[calc(100vh-56px)] pt-14">
        <aside
          className="fixed left-0 top-14 bottom-0 z-30 border-r border-border bg-card/80 transition-all duration-300 flex flex-col"
          style={{
            width: sidebarCollapsed ? 72 : 240,
            backdropFilter: "blur(16px)",
          }}>
          <div className="h-16 flex items-center justify-center border-b border-border/80 bg-card/15">
            {!sidebarCollapsed ? (
              <div className="flex items-center gap-3.5 px-3 w-full animate-fade-in">
                <div className="relative flex items-center justify-center shrink-0">
                  {/* Glow aura */}
                  <div className="absolute -inset-1 rounded-xl bg-stream-red/25 blur-md" />
                  <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-stream-red to-rose-600 flex items-center justify-center border border-stream-red/35 shadow-[0_4px_16px_rgba(230,57,70,0.25)]">
                    <ShieldAlert className="w-4.5 h-4.5 text-white" />
                  </div>
                </div>
                <div className="flex flex-col min-w-0 animate-fade-in leading-none">
                  <span className="font-extrabold tracking-widest text-[11px] text-foreground select-none">
                    DASHBOARD
                  </span>
                  <span className="text-[9px] font-bold text-stream-red mt-1 tracking-wider select-none uppercase">
                    Admin Access
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-full flex justify-center animate-fade-in">
                <div className="relative flex items-center justify-center">
                  <div className="absolute -inset-1 rounded-xl bg-stream-red/20 blur-md" />
                  <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-stream-red to-rose-600 flex items-center justify-center border border-stream-red/30 shadow-[0_4px_16px_rgba(230,57,70,0.25)]">
                    <ShieldAlert className="w-4.5 h-4.5 text-white" />
                  </div>
                </div>
              </div>
            )}
          </div>

          <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
            {ADMIN_NAV.map((item) => {
              const active = location.pathname.startsWith(item.path);
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className={`w-full flex items-center gap-3 rounded-xl transition-all duration-300 group/nav ${
                    active
                      ? "bg-stream-red/10 text-stream-red font-semibold border-l-2 border-stream-red pl-2.5"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground hover:translate-x-0.5"
                  } ${sidebarCollapsed ? "justify-center px-2 h-11" : "px-3 h-11"}`}
                  style={{ fontSize: 13 }}
                  title={sidebarCollapsed ? item.label : undefined}>
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-transform duration-300 group-hover/nav:scale-105 ${
                      active ? "text-stream-red" : "text-muted-foreground group-hover/nav:text-foreground"
                    }`}
                    strokeWidth={active ? 2.2 : 1.6}
                  />
                  {!sidebarCollapsed && <span className="tracking-wide">{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          <div className="p-2 border-t border-border/80 space-y-1">
            <button
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="w-full flex items-center gap-3 px-3 h-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-200 cursor-pointer"
              style={{ fontSize: 13 }}
              title={sidebarCollapsed ? "Mở rộng" : "Thu gọn"}>
              <Menu className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
              {!sidebarCollapsed && <span>Thu gọn</span>}
            </button>
            <Link
              to="/"
              className="w-full flex items-center gap-3 px-3 h-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-200"
              style={{ fontSize: 13 }}>
              <ChevronLeft
                className="w-[18px] h-[18px] shrink-0"
                strokeWidth={1.6}
              />
              {!sidebarCollapsed && <span>Quay lại Xemi</span>}
            </Link>
          </div>
        </aside>

        <main
          className="flex-1 transition-all duration-300"
          style={{ marginLeft: sidebarCollapsed ? 72 : 240 }}>
          <div className="px-6 md:px-10 py-8 max-w-[1100px] mx-auto">
            <Routes>
              <Route
                path="/"
                element={<Navigate to="/admin/users" replace />}
              />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}
