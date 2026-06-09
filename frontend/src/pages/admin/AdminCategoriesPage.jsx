import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../../stores/authStore";
import { useNavigate } from "react-router-dom";
import { Shield, Plus, Edit2, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../lib/api";
import ConfirmationDialog from "../../components/ui/ConfirmationDialog";
import Pagination from "../../components/ui/Pagination";
import EmptyState from "../../components/ui/EmptyState";
import CategoryIcon from "../../components/ui/CategoryIcon";
import Modal from "../../components/ui/Modal";

const PRESET_ICONS = [
  "Flame", "Music", "Gamepad2", "BookOpen", "Trophy", "Film",
  "Newspaper", "Cpu", "Laugh", "Heart", "Compass", "Tv",
  "Radio", "Clapperboard", "Hammer", "Camera", "Shield", "Tag"
];

const generateSlug = (str) => {
    if (!str) return "";
    return str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // remove accents
        .replace(/đ/g, "d")
        .replace(/Đ/g, "d")
        .replace(/[^a-z0-9\s-]/g, "") // remove special chars
        .trim()
        .replace(/\s+/g, "-") // replace spaces with hyphens
        .replace(/-+/g, "-"); // remove duplicate hyphens
};

export default function AdminCategoriesPage() {
    const navigate = useNavigate();
    const { isAuthenticated, user } = useAuthStore();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(0);
    const [isCreating, setIsCreating] = useState(false);
    const [newCategory, setNewCategory] = useState({ name: "", description: "", iconUrl: "Tag", sortOrder: 0 });
    const [editingCategory, setEditingCategory] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const size = 20;
    const isAdmin = isAuthenticated && user?.roles?.includes("ADMIN");

    // Redirect non-admin users
    useEffect(() => {
        if (!isAdmin) navigate("/");
    }, [isAdmin, navigate]);

    // Fetch categories - backend returns plain List (not paginated)
    const { data: categoriesData, isLoading } = useQuery({
        queryKey: ["admin", "categories"],
        queryFn: async () => {
            const response = await api.get("/api/v1/categories");
            return response.data;
        },
    });

    const categories = Array.isArray(categoriesData?.data)
        ? categoriesData.data
        : categoriesData?.data?.content || [];
    const totalElements = categories.length;
    const totalPages = 1;

    // Create category mutation
    const createMutation = useMutation({
        mutationFn: (data) =>
            api.post("/api/v1/categories", data),
        onSuccess: () => {
            toast.success("Tạo danh mục thành công");
            setIsCreating(false);
            setNewCategory({ name: "", description: "", iconUrl: "Tag", sortOrder: 0 });
            queryClient.invalidateQueries({
                queryKey: ["admin", "categories"],
            });
        },
        onError: () => {
            toast.error("Tạo danh mục thất bại");
        },
    });

    // Update category mutation
    const updateMutation = useMutation({
        mutationFn: (data) =>
            api.put(`/api/v1/categories/${editingCategory.id}`, data),
        onSuccess: () => {
            toast.success("Cập nhật danh mục thành công");
            setEditingCategory(null);
            queryClient.invalidateQueries({
                queryKey: ["admin", "categories"],
            });
        },
        onError: () => {
            toast.error("Cập nhật danh mục thất bại");
        },
    });

    // Delete category mutation
    const deleteMutation = useMutation({
        mutationFn: (id) =>
            api.delete(`/api/v1/categories/${id}`),
        onSuccess: () => {
            toast.success("Xóa danh mục thành công");
            setDeleteConfirm(null);
            queryClient.invalidateQueries({
                queryKey: ["admin", "categories"],
            });
        },
        onError: () => {
            toast.error("Xóa danh mục thất bại");
        },
    });

    const handleCreateCategory = () => {
        if (!newCategory.name.trim()) {
            toast.error("Vui lòng nhập tên danh mục");
            return;
        }
        createMutation.mutate({
            ...newCategory,
            slug: generateSlug(newCategory.name)
        });
    };

    const handleDeleteCategory = () => {
        if (deleteConfirm) {
            deleteMutation.mutate(deleteConfirm);
        }
    };

    if (!isAdmin) return null;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border border-primary border-t-transparent"></div>
            </div>
        );
    }

    return (
        <div className="pb-12 max-w-5xl mx-auto animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-stream-red/10 flex items-center justify-center border border-stream-red/20 shadow-[0_8px_20px_rgba(230,57,70,0.12)]">
                        <Shield className="w-6 h-6 text-stream-red" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Quản lý danh mục</h1>
                        <p className="text-muted-foreground text-sm mt-0.5">
                            Hệ thống có tổng cộng <span className="font-semibold text-foreground bg-accent/60 px-2 py-0.5 rounded-md mx-0.5">{totalElements}</span> danh mục
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => setIsCreating(true)}
                    className="h-11 px-5 rounded-xl bg-stream-red hover:bg-stream-red/95 text-white flex items-center gap-2.5 text-sm font-semibold transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_4px_20px_rgba(230,57,70,0.3)] shadow-sm cursor-pointer self-start sm:self-auto"
                >
                    <Plus className="w-4 h-4" />
                    Thêm danh mục mới
                </button>
            </div>

            {/* Create Modal */}
            <Modal
                isOpen={isCreating}
                onClose={() => {
                    setIsCreating(false);
                    setNewCategory({ name: "", description: "", iconUrl: "Tag", sortOrder: 0 });
                }}
                title="Tạo danh mục mới"
            >
                <div className="space-y-4 pt-1">
                    <div>
                        <label className="text-sm font-semibold text-foreground/80 mb-1.5 block">Tên danh mục</label>
                        <input
                            type="text"
                            value={newCategory.name}
                            onChange={(e) =>
                                setNewCategory({
                                    ...newCategory,
                                    name: e.target.value,
                                })
                            }
                            placeholder="Nhập tên danh mục..."
                            className="w-full px-4 py-2.5 rounded-xl border border-border/80 bg-background/50 focus:bg-background/90 focus:outline-none focus:ring-2 focus:ring-stream-red/20 focus:border-stream-red/60 transition-all duration-300 text-sm"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-semibold text-foreground/80 mb-1.5 block">Mô tả danh mục</label>
                        <textarea
                            value={newCategory.description}
                            onChange={(e) =>
                                setNewCategory({
                                    ...newCategory,
                                    description: e.target.value,
                                })
                            }
                            placeholder="Mô tả danh mục (tùy chọn)..."
                            rows="3"
                            className="w-full px-4 py-2.5 rounded-xl border border-border/80 bg-background/50 focus:bg-background/90 focus:outline-none focus:ring-2 focus:ring-stream-red/20 focus:border-stream-red/60 transition-all duration-300 resize-none text-sm"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-semibold text-foreground/80 mb-1.5 block">Thứ tự hiển thị (Order)</label>
                        <input
                            type="number"
                            value={newCategory.sortOrder ?? 0}
                            onChange={(e) =>
                                setNewCategory({
                                    ...newCategory,
                                    sortOrder: parseInt(e.target.value) || 0,
                                })
                            }
                            placeholder="Ví dụ: 1, 2, 3..."
                            className="w-full px-4 py-2.5 rounded-xl border border-border/80 bg-background/50 focus:bg-background/90 focus:outline-none focus:ring-2 focus:ring-stream-red/20 focus:border-stream-red/60 transition-all duration-300 text-sm"
                        />
                    </div>
                    
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-foreground/80 block">Chọn icon</label>
                        <div className="flex gap-4 items-start">
                            <div className="w-12 h-12 rounded-xl bg-stream-red/5 flex items-center justify-center border border-stream-red/20 shrink-0 shadow-inner">
                                <CategoryIcon name={newCategory.iconUrl} className="w-6 h-6 text-stream-red" />
                            </div>
                            <div className="flex-1 space-y-3">
                                <input
                                    type="text"
                                    value={newCategory.iconUrl}
                                    onChange={(e) => setNewCategory({ ...newCategory, iconUrl: e.target.value })}
                                    placeholder="Tên icon Lucide (ví dụ: Flame, Gamepad2...)"
                                    className="w-full px-4 py-2 rounded-lg border border-border bg-card focus:outline-none focus:ring-2 focus:ring-stream-red/25 text-sm"
                                />
                                <div className="flex flex-wrap gap-2 p-3 bg-accent/30 rounded-xl border border-border/60 max-h-40 overflow-y-auto">
                                    {PRESET_ICONS.map((iconName) => (
                                        <button
                                            key={iconName}
                                            type="button"
                                            onClick={() => setNewCategory({ ...newCategory, iconUrl: iconName })}
                                            className={`p-2 rounded-lg transition-all border cursor-pointer hover:scale-105 active:scale-95 ${
                                                newCategory.iconUrl === iconName
                                                    ? "bg-stream-red/10 border-stream-red text-stream-red font-semibold scale-110"
                                                    : "bg-card border-border/80 text-foreground/70 hover:border-foreground/45 hover:text-foreground"
                                            }`}
                                            title={iconName}
                                        >
                                            <CategoryIcon name={iconName} className="w-4 h-4" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-3">
                        <button
                            onClick={() => {
                                setIsCreating(false);
                                setNewCategory({
                                    name: "",
                                    description: "",
                                    iconUrl: "Tag",
                                    sortOrder: 0,
                                });
                            }}
                            className="flex-1 h-10 rounded-xl border border-border/80 hover:bg-accent transition-all duration-200 text-sm font-semibold cursor-pointer"
                        >
                            Hủy bỏ
                        </button>
                        <button
                            onClick={handleCreateCategory}
                            disabled={createMutation.isPending}
                            className="flex-1 h-10 rounded-xl bg-stream-red hover:bg-stream-red/90 text-white font-semibold transition-all duration-300 disabled:opacity-50 text-sm cursor-pointer shadow-sm hover:shadow-[0_4px_12px_rgba(230,57,70,0.25)]"
                        >
                            {createMutation.isPending ? "Đang tạo..." : "Tạo danh mục"}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Edit Modal */}
            <Modal
                isOpen={!!editingCategory}
                onClose={() => setEditingCategory(null)}
                title="Chỉnh sửa danh mục"
            >
                {editingCategory && (
                    <div className="space-y-4 pt-1">
                        <div>
                            <label className="text-sm font-semibold text-foreground/80 mb-1.5 block">Tên danh mục</label>
                            <input
                                type="text"
                                value={editingCategory.name || ""}
                                onChange={(e) =>
                                    setEditingCategory({
                                        ...editingCategory,
                                        name: e.target.value,
                                    })
                                }
                                placeholder="Nhập tên danh mục..."
                                className="w-full px-4 py-2.5 rounded-xl border border-border/80 bg-background/50 focus:bg-background/90 focus:outline-none focus:ring-2 focus:ring-stream-red/20 focus:border-stream-red/60 transition-all duration-300 text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-sm font-semibold text-foreground/80 mb-1.5 block">Mô tả danh mục</label>
                            <textarea
                                value={editingCategory.description || ""}
                                onChange={(e) =>
                                    setEditingCategory({
                                        ...editingCategory,
                                        description: e.target.value,
                                    })
                                }
                                placeholder="Mô tả danh mục (tùy chọn)..."
                                rows="3"
                                className="w-full px-4 py-2.5 rounded-xl border border-border/80 bg-background/50 focus:bg-background/90 focus:outline-none focus:ring-2 focus:ring-stream-red/20 focus:border-stream-red/60 transition-all duration-300 resize-none text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-sm font-semibold text-foreground/80 mb-1.5 block">Thứ tự hiển thị (Order)</label>
                            <input
                                type="number"
                                value={editingCategory.sortOrder ?? 0}
                                onChange={(e) =>
                                    setEditingCategory({
                                        ...editingCategory,
                                        sortOrder: parseInt(e.target.value) || 0,
                                    })
                                }
                                placeholder="Ví dụ: 1, 2, 3..."
                                className="w-full px-4 py-2.5 rounded-xl border border-border/80 bg-background/50 focus:bg-background/90 focus:outline-none focus:ring-2 focus:ring-stream-red/20 focus:border-stream-red/60 transition-all duration-300 text-sm"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-foreground/80 block">Chọn icon</label>
                            <div className="flex gap-4 items-start">
                                <div className="w-12 h-12 rounded-xl bg-stream-red/5 flex items-center justify-center border border-stream-red/20 shrink-0 shadow-inner">
                                    <CategoryIcon name={editingCategory.iconUrl || "Tag"} className="w-6 h-6 text-stream-red" />
                                </div>
                                <div className="flex-1 space-y-3">
                                    <input
                                        type="text"
                                        value={editingCategory.iconUrl || ""}
                                        onChange={(e) => setEditingCategory({ ...editingCategory, iconUrl: e.target.value })}
                                        placeholder="Tên icon Lucide (ví dụ: Flame, Gamepad2...)"
                                        className="w-full px-4 py-2 rounded-lg border border-border bg-card focus:outline-none focus:ring-2 focus:ring-stream-red/25 text-sm"
                                    />
                                    <div className="flex flex-wrap gap-2 p-3 bg-accent/30 rounded-xl border border-border/60 max-h-40 overflow-y-auto">
                                        {PRESET_ICONS.map((iconName) => (
                                            <button
                                                key={iconName}
                                                type="button"
                                                onClick={() => setEditingCategory({ ...editingCategory, iconUrl: iconName })}
                                                className={`p-2 rounded-lg transition-all border cursor-pointer hover:scale-105 active:scale-95 ${
                                                    editingCategory.iconUrl === iconName
                                                        ? "bg-stream-red/10 border-stream-red text-stream-red font-semibold scale-110"
                                                        : "bg-card border-border/80 text-foreground/70 hover:border-foreground/45 hover:text-foreground"
                                                }`}
                                                title={iconName}
                                            >
                                                <CategoryIcon name={iconName} className="w-4 h-4" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 pt-3">
                            <button
                                onClick={() => setEditingCategory(null)}
                                className="flex-1 h-10 rounded-xl border border-border/80 hover:bg-accent transition-all duration-200 text-sm font-semibold cursor-pointer"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                onClick={() => {
                                    updateMutation.mutate({
                                        name: editingCategory.name,
                                        description: editingCategory.description,
                                        iconUrl: editingCategory.iconUrl || "Tag",
                                        sortOrder: parseInt(editingCategory.sortOrder) || 0,
                                    });
                                }}
                                disabled={updateMutation.isPending}
                                className="flex-1 h-10 rounded-xl bg-stream-red hover:bg-stream-red/90 text-white font-semibold transition-all duration-300 disabled:opacity-50 text-sm cursor-pointer shadow-sm hover:shadow-[0_4px_12px_rgba(230,57,70,0.25)]"
                            >
                                {updateMutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Categories Grid */}
            {categories.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    {categories.map((category) => (
                        <div key={category.id} className="p-5 rounded-2xl border border-border/80 bg-card/35 backdrop-blur-md hover:bg-muted/45 transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_12px_30px_rgba(0,0,0,0.03)] dark:hover:shadow-[0_12px_30px_rgba(0,0,0,0.15)] flex flex-col gap-4 group/card shadow-sm">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3.5">
                                    <div className="w-11 h-11 rounded-xl bg-stream-red/10 border border-stream-red/20 flex items-center justify-center shadow-[0_4px_12px_rgba(230,57,70,0.08)] group-hover/card:scale-105 transition-all duration-300">
                                        <CategoryIcon name={category.iconUrl} className="w-5 h-5 text-stream-red" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-foreground tracking-tight text-[15px]">{category.name}</h3>
                                        <span className="inline-flex items-center gap-1 mt-1 text-[11px] px-2.5 py-0.5 rounded-md bg-accent/60 text-muted-foreground font-bold border border-border/40 uppercase tracking-wide">
                                            Thứ tự: {category.sortOrder ?? 0}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex gap-2">
                                    <button
                                        onClick={() =>
                                            setEditingCategory(category)
                                        }
                                        className="w-9 h-9 rounded-xl border border-border/80 bg-card/50 hover:bg-accent flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer text-muted-foreground hover:text-foreground"
                                        title="Chỉnh sửa"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() =>
                                            setDeleteConfirm(
                                                category.id || category.slug
                                            )
                                        }
                                        className="w-9 h-9 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500 hover:text-white text-rose-500 flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer hover:shadow-[0_4px_12px_rgba(244,63,94,0.15)]"
                                        title="Xóa danh mục"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                            {category.description && (
                                <p className="text-sm text-muted-foreground/90 leading-relaxed font-medium line-clamp-2">
                                    {category.description}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={Shield}
                    title="Chưa có danh mục nào"
                    description="Hiện chưa có danh mục nào trên hệ thống."
                />
            )}

            {totalPages > 1 && (
                <div className="mt-8">
                    <Pagination
                        page={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                    />
                </div>
            )}

            {/* Delete Confirmation */}
            <ConfirmationDialog
                isOpen={!!deleteConfirm}
                title="Xóa danh mục"
                message="Bạn chắc chắn muốn xóa danh mục này? Hành động này sẽ loại bỏ hoàn toàn danh mục khỏi hệ thống và không thể hoàn tác."
                confirmText="Xóa danh mục"
                cancelText="Hủy bỏ"
                isDangerous={true}
                onConfirm={handleDeleteCategory}
                onCancel={() => setDeleteConfirm(null)}
            />
        </div>
    );
}
