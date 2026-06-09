import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../../stores/authStore";
import { useNavigate } from "react-router-dom";
import {
    Shield,
    Search,
    Lock,
    Unlock,
    Trash2,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../lib/api";
import Avatar from "../../components/common/Avatar";
import ConfirmationDialog from "../../components/ui/ConfirmationDialog";

const STATUS_CONFIG = {
    ACTIVE: {
        label: "Hoạt động",
        className: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_2px_12px_rgba(16,185,129,0.06)]",
    },
    INACTIVE: {
        label: "Không hoạt động",
        className: "bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-[0_2px_12px_rgba(245,158,11,0.06)]",
    },
    BANNED: {
        label: "Đã khóa",
        className: "bg-rose-500/10 text-rose-500 border border-rose-500/20 shadow-[0_2px_12px_rgba(244,63,94,0.06)]",
    },
    DELETED: {
        label: "Đã xóa",
        className: "bg-slate-500/10 text-slate-400 border border-slate-500/20",
    },
};

export default function AdminUsersPage() {
    const navigate = useNavigate();
    const { isAuthenticated, user } = useAuthStore();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(0);
    const [searchInput, setSearchInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [confirmLock, setConfirmLock] = useState(null);   // { id, username, currentStatus }
    const [confirmDelete, setConfirmDelete] = useState(null); // { id, username }
    const size = 20;
    const isAdmin = isAuthenticated && user?.roles?.includes("ADMIN");

    if (!isAdmin) {
        navigate("/");
        return null;
    }

    // ── Fetch users ──────────────────────────────────────────────────────────
    const { data: usersData, isLoading, isError, refetch } = useQuery({
        queryKey: ["admin", "users", page, searchQuery],
        queryFn: async () => {
            const response = await api.get("/api/v1/users", {
                params: {
                    page,
                    size,
                    sortBy: "createdAt",
                    sortDir: "desc",
                    ...(searchQuery && { search: searchQuery }),
                },
            });
            return response.data;
        },
        enabled: isAdmin,
    });

    const users = usersData?.data?.data || [];
    const totalPages = usersData?.data?.totalPages || 1;
    const totalElements = usersData?.data?.totalElements || 0;

    // ── Lock / Unlock mutation ────────────────────────────────────────────────
    const statusMutation = useMutation({
        mutationFn: ({ userId, status }) =>
            api.put(`/api/v1/users/${userId}/status`, null, { params: { status } }),
        onSuccess: (_, { status }) => {
            const msg = status === "BANNED" ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản";
            toast.success(msg);
            setConfirmLock(null);
            queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
        },
        onError: () => {
            toast.error("Cập nhật trạng thái thất bại");
        },
    });

    // ── Delete mutation ───────────────────────────────────────────────────────
    const deleteMutation = useMutation({
        mutationFn: (userId) => api.delete(`/api/v1/users/${userId}`),
        onSuccess: () => {
            toast.success("Đã xóa tài khoản người dùng");
            setConfirmDelete(null);
            queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
        },
        onError: () => {
            toast.error("Xóa tài khoản thất bại");
        },
    });

    // ── Handlers ─────────────────────────────────────────────────────────────
    const handleSearch = (e) => {
        e.preventDefault();
        setPage(0);
        setSearchQuery(searchInput.trim());
    };

    const handleLockConfirm = () => {
        if (!confirmLock) return;
        const newStatus = confirmLock.currentStatus === "BANNED" ? "ACTIVE" : "BANNED";
        statusMutation.mutate({ userId: confirmLock.id, status: newStatus });
    };

    const handleDeleteConfirm = () => {
        if (!confirmDelete) return;
        deleteMutation.mutate(confirmDelete.id);
    };

    // ── Loading / Error ───────────────────────────────────────────────────────
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
                <div className="relative flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-3 border-stream-red border-t-transparent shadow-lg" />
                    <Shield className="w-5 h-5 text-stream-red absolute" />
                </div>
                <p className="text-muted-foreground text-sm font-medium mt-2">Đang tải dữ liệu người dùng...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
                <div className="w-14 h-14 rounded-2xl bg-stream-red/10 flex items-center justify-center border border-stream-red/20 shadow-md">
                    <Shield className="w-6 h-6 text-stream-red" />
                </div>
                <p className="text-muted-foreground font-medium">Không thể tải danh sách người dùng.</p>
                <button
                    onClick={() => refetch()}
                    className="h-10 px-5 rounded-xl border border-border bg-card/60 backdrop-blur-sm hover:bg-accent hover:border-accent hover:scale-[1.02] flex items-center gap-2 text-sm font-semibold transition-all duration-300 shadow-sm cursor-pointer"
                >
                    <RefreshCw className="w-4 h-4 text-muted-foreground animate-spin-slow" /> Thử lại
                </button>
            </div>
        );
    }

    return (
        <div className="pb-12 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-stream-red/10 flex items-center justify-center border border-stream-red/20 shadow-[0_8px_20px_rgba(230,57,70,0.12)]">
                        <Shield className="w-6 h-6 text-stream-red" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Quản lý người dùng</h1>
                        <p className="text-muted-foreground text-sm mt-0.5">
                            Hệ thống có tổng cộng <span className="font-semibold text-foreground bg-accent/60 px-2 py-0.5 rounded-md mx-0.5">{totalElements}</span> tài khoản
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => refetch()}
                    className="group h-10 px-5 rounded-xl border border-border/80 bg-card/50 backdrop-blur-sm hover:bg-accent hover:border-accent hover:scale-[1.02] shadow-sm hover:shadow-md flex items-center gap-2.5 text-sm transition-all duration-300 self-start sm:self-auto cursor-pointer"
                >
                    <RefreshCw className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:rotate-180 transition-transform duration-500" />
                    <span className="font-medium">Làm mới</span>
                </button>
            </div>

            {/* Search filter card */}
            <form onSubmit={handleSearch} className="mb-8">
                <div className="p-4 rounded-2xl bg-card/30 backdrop-blur-md border border-border/80 shadow-[0_8px_30px_rgb(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.15)] flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-stream-red transition-colors duration-300" />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Tìm kiếm theo tên, email hoặc username..."
                            className="w-full pl-11 pr-4 py-3 rounded-xl border border-border/80 bg-background/50 focus:bg-background/90 focus:outline-none focus:ring-2 focus:ring-stream-red/20 focus:border-stream-red/60 transition-all duration-300 text-sm placeholder:text-muted-foreground/75"
                        />
                    </div>
                    <div className="flex gap-2.5">
                        <button
                            type="submit"
                            className="flex-1 md:flex-none h-11 px-6 rounded-xl bg-stream-red text-white hover:bg-stream-red/95 hover:shadow-[0_4px_20px_rgba(230,57,70,0.3)] text-sm font-semibold transition-all duration-300 hover:scale-[1.02] cursor-pointer"
                        >
                            Tìm kiếm
                        </button>
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => { setSearchInput(""); setSearchQuery(""); setPage(0); }}
                                className="h-11 px-5 rounded-xl border border-border/80 bg-card/60 backdrop-blur-sm hover:bg-accent hover:border-accent text-sm font-semibold transition-all duration-300 hover:scale-[1.02] cursor-pointer text-muted-foreground hover:text-foreground"
                            >
                                Xóa lọc
                            </button>
                        )}
                    </div>
                </div>
            </form>

            {/* Table Container */}
            {users.length > 0 ? (
                <>
                    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/35 backdrop-blur-md shadow-[0_20px_50px_rgba(0,0,0,0.03)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.2)]">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="border-b border-border/80 bg-muted/65">
                                        <th className="px-5 py-4 text-left font-semibold text-muted-foreground tracking-wide uppercase text-[11px]">Người dùng</th>
                                        <th className="px-5 py-4 text-left font-semibold text-muted-foreground tracking-wide uppercase text-[11px] hidden md:table-cell">Email</th>
                                        <th className="px-5 py-4 text-left font-semibold text-muted-foreground tracking-wide uppercase text-[11px] hidden lg:table-cell">Vai trò</th>
                                        <th className="px-5 py-4 text-left font-semibold text-muted-foreground tracking-wide uppercase text-[11px]">Trạng thái</th>
                                        <th className="px-5 py-4 text-left font-semibold text-muted-foreground tracking-wide uppercase text-[11px] hidden lg:table-cell">Ngày tạo</th>
                                        <th className="px-5 py-4 text-right font-semibold text-muted-foreground tracking-wide uppercase text-[11px]">Hành động</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/40">
                                    {users.map((u) => {
                                        const statusCfg = STATUS_CONFIG[u.status] || STATUS_CONFIG.INACTIVE;
                                        const isLocked = u.status === "BANNED";
                                        const isDeleted = u.status === "DELETED";
                                        return (
                                            <tr
                                                key={u.id}
                                                className="hover:bg-muted/40 transition-all duration-300 group/row"
                                            >
                                                {/* User info */}
                                                <td className="px-5 py-4.5">
                                                    <div className="flex items-center gap-3.5">
                                                        <div className="relative group-hover/row:scale-105 transition-transform duration-300">
                                                            <Avatar
                                                                src={u.avatarUrl}
                                                                name={u.displayName || u.username}
                                                                size="9"
                                                                fontSize="11px"
                                                            />
                                                            <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-card ${
                                                                isLocked ? "bg-rose-500" : isDeleted ? "bg-slate-400" : "bg-emerald-500"
                                                            }`} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="font-semibold text-foreground truncate max-w-[150px] leading-snug">
                                                                {u.displayName || u.username}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground/80 mt-0.5">@{u.username}</p>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Email */}
                                                <td className="px-5 py-4.5 text-muted-foreground hidden md:table-cell max-w-[200px]">
                                                    <span className="truncate block font-medium hover:text-foreground transition-colors duration-200">{u.email}</span>
                                                </td>

                                                {/* Roles */}
                                                <td className="px-5 py-4.5 hidden lg:table-cell">
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {(u.roles || ["USER"]).map((role) => (
                                                            <span
                                                                key={role}
                                                                className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase border ${
                                                                    role === "ADMIN"
                                                                        ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                                                                        : "bg-primary/10 text-primary border-primary/20"
                                                                }`}
                                                            >
                                                                {role}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </td>

                                                {/* Status */}
                                                <td className="px-5 py-4.5">
                                                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide border ${statusCfg.className}`}>
                                                        {statusCfg.label}
                                                    </span>
                                                </td>

                                                {/* Created At */}
                                                <td className="px-5 py-4.5 text-muted-foreground/80 hidden lg:table-cell text-xs font-medium">
                                                    {new Date(u.createdAt).toLocaleDateString("vi-VN", {
                                                        year: "numeric",
                                                        month: "2-digit",
                                                        day: "2-digit",
                                                    })}
                                                </td>

                                                {/* Actions */}
                                                <td className="px-5 py-4.5">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {/* Lock / Unlock */}
                                                        {!isDeleted && (
                                                            <button
                                                                onClick={() =>
                                                                    setConfirmLock({
                                                                        id: u.id,
                                                                        username: u.displayName || u.username,
                                                                        currentStatus: u.status,
                                                                    })
                                                                }
                                                                title={isLocked ? "Mở khóa tài khoản" : "Khóa tài khoản"}
                                                                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 border hover:scale-105 active:scale-95 cursor-pointer ${
                                                                    isLocked
                                                                        ? "border-rose-500/20 bg-rose-500/5 hover:bg-rose-500 hover:text-white text-rose-500 hover:shadow-[0_4px_15px_rgba(244,63,94,0.2)]"
                                                                        : "border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/15 text-amber-500 hover:border-amber-500/40"
                                                                }`}
                                                            >
                                                                {isLocked ? (
                                                                    <Unlock className="w-4 h-4" />
                                                                ) : (
                                                                    <Lock className="w-4 h-4" />
                                                                )}
                                                            </button>
                                                        )}

                                                        {/* Delete */}
                                                        {!isDeleted && (
                                                            <button
                                                                onClick={() =>
                                                                    setConfirmDelete({
                                                                        id: u.id,
                                                                        username: u.displayName || u.username,
                                                                    })
                                                                }
                                                                title="Xóa tài khoản"
                                                                className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500 hover:text-white text-rose-500 hover:scale-105 active:scale-95 cursor-pointer hover:shadow-[0_4px_15px_rgba(244,63,94,0.2)]"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-6 px-1">
                            <p className="text-sm text-muted-foreground font-medium">
                                Trang <span className="text-foreground font-bold">{page + 1}</span> / {totalPages}
                            </p>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                                    disabled={page === 0}
                                    className="w-9 h-9 rounded-xl border border-border/80 bg-card/60 backdrop-blur-sm hover:bg-accent flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.03] cursor-pointer"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                    const p = Math.max(0, Math.min(page - 2, totalPages - 5)) + i;
                                    return (
                                        <button
                                            key={p}
                                            onClick={() => setPage(p)}
                                            className={`w-9 h-9 rounded-xl border text-sm font-semibold transition-all duration-300 hover:scale-[1.03] cursor-pointer ${
                                                p === page
                                                    ? "bg-stream-red text-white border-stream-red shadow-[0_4px_15px_rgba(230,57,70,0.35)]"
                                                    : "border-border/80 bg-card/60 backdrop-blur-sm hover:bg-accent"
                                            }`}
                                        >
                                            {p + 1}
                                        </button>
                                    );
                                })}
                                <button
                                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                                    disabled={page >= totalPages - 1}
                                    className="w-9 h-9 rounded-xl border border-border/80 bg-card/60 backdrop-blur-sm hover:bg-accent flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.03] cursor-pointer"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            ) : (
                <div className="flex flex-col items-center justify-center py-20 gap-4 rounded-2xl border border-dashed border-border bg-card/10 backdrop-blur-sm shadow-inner">
                    <div className="w-14 h-14 rounded-2xl bg-muted/40 border border-border/60 flex items-center justify-center">
                        <Shield className="w-7 h-7 text-muted-foreground/50" />
                    </div>
                    <p className="text-muted-foreground font-medium">
                        {searchQuery ? `Không tìm thấy kết quả cho "${searchQuery}"` : "Chưa có người dùng nào"}
                    </p>
                </div>
            )}

            {/* Confirm Lock/Unlock Dialog */}
            <ConfirmationDialog
                isOpen={!!confirmLock}
                title={confirmLock?.currentStatus === "BANNED" ? "Mở khóa tài khoản" : "Khóa tài khoản"}
                message={
                    confirmLock?.currentStatus === "BANNED"
                        ? `Bạn chắc chắn muốn mở khóa tài khoản của "${confirmLock?.username}"? Người dùng sẽ có thể đăng nhập lại vào hệ thống.`
                        : `Bạn chắc chắn muốn khóa tài khoản của "${confirmLock?.username}"? Người dùng này sẽ ngay lập tức bị ngắt kết nối và không thể đăng nhập.`
                }
                confirmText={confirmLock?.currentStatus === "BANNED" ? "Mở khóa" : "Khóa tài khoản"}
                cancelText="Hủy bỏ"
                isDangerous={confirmLock?.currentStatus !== "BANNED"}
                onConfirm={handleLockConfirm}
                onCancel={() => setConfirmLock(null)}
            />

            {/* Confirm Delete Dialog */}
            <ConfirmationDialog
                isOpen={!!confirmDelete}
                title="Xóa tài khoản người dùng"
                message={`Bạn chắc chắn muốn xóa tài khoản của "${confirmDelete?.username}"? Hành động này sẽ vô hiệu hóa tài khoản vĩnh viễn và không thể hoàn tác.`}
                confirmText="Xóa vĩnh viễn"
                cancelText="Hủy bỏ"
                isDangerous={true}
                onConfirm={handleDeleteConfirm}
                onCancel={() => setConfirmDelete(null)}
            />
        </div>
    );
}
