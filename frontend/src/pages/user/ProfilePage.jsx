import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import userService from "../../services/userService";
import authService from "../../services/authService";
import { BadgeCheck, Mail } from "lucide-react";
import { toast } from "react-hot-toast";
import Avatar from "../../components/common/Avatar";
import Button from "../../components/ui/Button";

export default function ProfilePage() {
    const { user, fetchCurrentUser, isAuthenticated } = useAuthStore();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [deleteAvatarLoading, setDeleteAvatarLoading] = useState(false);
    const [verifyLoading, setVerifyLoading] = useState(false);
    const [formData, setFormData] = useState(() => ({
        displayName: user?.displayName || "",
        bio: user?.bio || "",
    }));
    const fileInputRef = useRef(null);

    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
        if (isAuthenticated && user) {
            setFormData({
                displayName: user.displayName || "",
                bio: user.bio || "",
            });
        }
    }, [isAuthenticated, user]);
    /* eslint-enable react-hooks/set-state-in-effect */

    const handleChange = (e) =>
        setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            await userService.updateProfile(formData);
            await fetchCurrentUser();
            toast.success("Hồ sơ đã được cập nhật");
        } catch {
            toast.error("Lỗi khi cập nhật hồ sơ");
        } finally {
            setLoading(false);
        }
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            setLoading(true);
            const data = new FormData();
            data.append("file", file);
            await userService.updateAvatar(data);
            await fetchCurrentUser();
            toast.success("Ảnh đại diện đã được cập nhật");
        } catch {
            toast.error("Lỗi khi cập nhật ảnh đại diện");
        } finally {
            setLoading(false);
            e.target.value = "";
        }
    };

    const handleDeleteAvatar = async () => {
        try {
            setDeleteAvatarLoading(true);
            await userService.deleteAvatar();
            await fetchCurrentUser();
            toast.success("Đã xóa ảnh đại diện");
        } catch {
            toast.error("Không thể xóa ảnh đại diện");
        } finally {
            setDeleteAvatarLoading(false);
        }
    };

    const handleRequestVerification = async () => {
        try {
            setVerifyLoading(true);
            await authService.requestVerificationEmail();
            toast.success(
                "Email xác thực đã được gửi! Vui lòng kiểm tra hộp thư.",
            );
        } catch (error) {
            const msg =
                error.response?.data?.message || "Không thể gửi email xác thực";
            toast.error(msg);
        } finally {
            setVerifyLoading(false);
        }
    };

    if (!isAuthenticated) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <h2 className="text-xl font-medium mb-4">
                    Vui lòng đăng nhập để xem hồ sơ cá nhân
                </h2>
                <Button onClick={() => navigate("/login")}>Đăng nhập</Button>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="px-6 md:px-12 lg:px-16 pt-20 pb-24 max-w-[1000px] mx-auto">
            <div className="mb-8">
                <h1 className="text-2xl font-semibold mb-2">Hồ sơ của bạn</h1>
                <p className="text-muted-foreground text-sm">
                    Quản lý thông tin cá nhân và tùy chọn bảo mật
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Avatar Section */}
                <div className="bg-card border border-border rounded-xl p-6 flex flex-col items-center">
                    <div className="relative group w-32 h-32 mb-4">
                        <Avatar 
                            src={user?.avatarUrl} 
                            name={user?.displayName || user?.username} 
                            size="32"
                            fontSize="30px"
                            className="border-4 border-background"
                        />
                        <div
                            className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            onClick={() => fileInputRef.current?.click()}>
                            <span className="text-white text-sm font-medium">
                                Thay đổi
                            </span>
                        </div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleAvatarChange}
                        />
                    </div>
                    <h3 className="font-semibold text-lg">
                        {user.displayName}
                    </h3>
                    <p className="text-muted-foreground text-sm">
                        {user.email}
                    </p>

                    {/* Delete avatar button — only if avatar exists */}
                    {user?.avatarUrl && (
                        <Button
                            variant="danger"
                            size="sm"
                            onClick={handleDeleteAvatar}
                            disabled={deleteAvatarLoading || loading}
                            isLoading={deleteAvatarLoading}
                            className="mt-3 !rounded-full border border-red-500/30 !bg-transparent !text-red-500 hover:!bg-red-500/10">
                            {deleteAvatarLoading ? "Đang xóa..." : "Xóa ảnh đại diện"}
                        </Button>
                    )}

                    {/* Email Verification Status */}
                    <div className="mt-4 w-full">
                        {user.emailVerified ? (
                            <div className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-green-500/10 border border-green-500/20">
                                <BadgeCheck className="w-5 h-5 text-green-500" />
                                <span
                                    className="text-green-600 dark:text-green-400 font-medium"
                                    style={{ fontSize: 13 }}>
                                    Email đã xác thực
                                </span>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                                    <Mail className="w-5 h-5 text-amber-500" />
                                    <span
                                        className="text-amber-600 dark:text-amber-400 font-medium"
                                        style={{ fontSize: 13 }}>
                                        Email chưa xác thực
                                    </span>
                                </div>
                                <Button
                                    onClick={handleRequestVerification}
                                    disabled={verifyLoading}
                                    isLoading={verifyLoading}
                                    className="w-full rounded-lg flex items-center justify-center">
                                    <Mail className="w-4 h-4" />
                                    {verifyLoading ? "Đang gửi..." : "Gửi email xác thực"}
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Info Section */}
                <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Tên hiển thị
                            </label>
                            <input
                                type="text"
                                name="displayName"
                                value={formData.displayName}
                                onChange={handleChange}
                                className="w-full h-11 bg-background border border-border rounded-lg px-4 focus:outline-none focus:border-stream-red transition-colors"
                                placeholder="Nhập tên hiển thị"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Giới thiệu (Bio)
                            </label>
                            <textarea
                                name="bio"
                                value={formData.bio}
                                onChange={handleChange}
                                className="w-full bg-background border border-border rounded-lg px-4 py-3 focus:outline-none focus:border-stream-red transition-colors min-h-[120px] resize-y"
                                placeholder="Vài nét về bản thân..."
                            />
                        </div>

                        <div className="flex justify-end pt-4">
                            <Button
                                type="submit"
                                disabled={loading}
                                isLoading={loading}>
                                {loading ? "Đang lưu..." : "Lưu thay đổi"}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
