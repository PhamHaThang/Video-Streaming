import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { useThemeStore } from "../../stores/themeStore";
import userService from "../../services/userService";
import { toast } from "react-hot-toast";
import {
  User,
  Palette,
  Bell,
  KeyRound,
  Sun,
  Moon,
} from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import Button from "../../components/ui/Button";
import Input, { PasswordInput } from "../../components/ui/Input";

const tabs = [
  { id: "account", label: "Tài khoản", icon: User },
  { id: "password", label: "Đổi mật khẩu", icon: KeyRound },
  { id: "appearance", label: "Giao diện", icon: Palette },
  { id: "notifications", label: "Thông báo", icon: Bell },
];

export default function SettingsPage() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { mode, toggle } = useThemeStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState("account");

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [loading, setLoading] = useState(false);

  // Handle tab query param from URL
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && tabs.some((t) => t.id === tabParam)) {
      setTab(tabParam);
    }
  }, [searchParams]);

  if (!isAuthenticated) {
    navigate("/login");
    return null;
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error("Mật khẩu mới phải ít nhất 8 ký tự");
      return;
    }
    try {
      setLoading(true);
      await userService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success("Đã đổi mật khẩu thành công");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setShowPasswords({ current: false, new: false, confirm: false });
    } catch (error) {
      toast.error(error.response?.data?.message || "Đổi mật khẩu thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-6 md:px-12 pt-20 pb-24 max-w-[1200px] mx-auto">
      <PageHeader
        title="Cài đặt"
        description="Quản lý tài khoản, giao diện và thông báo của bạn."
      />

      <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-8">
        <aside>
          <ul className="space-y-1">
            {tabs.map((t) => {
              const active = t.id === tab;
              const Icon = t.icon;
              return (
                <li key={t.id}>
                  <button
                    onClick={() => setTab(t.id)}
                    className={`w-full h-10 px-3 rounded-md flex items-center gap-3 transition-colors ${
                      active
                        ? "bg-accent text-foreground"
                        : "text-foreground/70 hover:bg-accent"
                    }`}
                    style={{
                      fontSize: 13,
                      fontWeight: active ? 500 : 400,
                    }}>
                    <Icon className="w-4 h-4" strokeWidth={1.75} />
                    {t.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="space-y-6">
          {tab === "account" && (
            <Section title="Hồ sơ" desc="Chi tiết công khai trên kênh của bạn.">
              <div className="space-y-4">
                <Input label="Tên" value={user?.username} readOnly />
                <Input label="Email" value={user?.email} readOnly />
              </div>
            </Section>
          )}

          {tab === "password" && (
            <Section
              title="Đổi mật khẩu"
              desc="Cập nhật mật khẩu tài khoản của bạn.">
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <PasswordInput
                  label="Mật khẩu hiện tại"
                  value={passwordForm.currentPassword}
                  show={showPasswords.current}
                  onToggle={() =>
                    setShowPasswords((s) => ({ ...s, current: !s.current }))
                  }
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      currentPassword: e.target.value,
                    })
                  }
                  required
                  placeholder="Nhập mật khẩu hiện tại"
                />
                <PasswordInput
                  label="Mật khẩu mới"
                  value={passwordForm.newPassword}
                  show={showPasswords.new}
                  onToggle={() =>
                    setShowPasswords((s) => ({ ...s, new: !s.new }))
                  }
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      newPassword: e.target.value,
                    })
                  }
                  required
                  placeholder="Nhập mật khẩu mới (ít nhất 8 ký tự)"
                />
                <PasswordInput
                  label="Xác nhận mật khẩu"
                  value={passwordForm.confirmPassword}
                  show={showPasswords.confirm}
                  onToggle={() =>
                    setShowPasswords((s) => ({ ...s, confirm: !s.confirm }))
                  }
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      confirmPassword: e.target.value,
                    })
                  }
                  required
                  placeholder="Nhập lại mật khẩu mới"
                />
                {passwordForm.newPassword &&
                  passwordForm.confirmPassword &&
                  passwordForm.newPassword !== passwordForm.confirmPassword && (
                    <p className="text-red-500" style={{ fontSize: 12 }}>
                      Mật khẩu xác nhận không khớp
                    </p>
                  )}
                <Button type="submit" disabled={loading} isLoading={loading}>
                  {loading ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                </Button>
              </form>
            </Section>
          )}

          {tab === "appearance" && (
            <Section title="Chế độ" desc="Chọn chế độ sáng hoặc tối.">
              <div className="flex items-center gap-4">
                <button
                  onClick={toggle}
                  className={`h-10 px-5 rounded-full border flex items-center gap-2 transition-colors ${
                    mode === "dark"
                      ? "bg-foreground text-background border-foreground"
                      : "bg-card border-border hover:bg-accent"
                  }`}
                  style={{ fontSize: 13, fontWeight: 500 }}>
                  <Sun className="w-4 h-4" strokeWidth={1.75} />
                  Sáng
                </button>
                <button
                  onClick={toggle}
                  className={`h-10 px-5 rounded-full border flex items-center gap-2 transition-colors ${
                    mode === "dark"
                      ? "bg-accent border-border hover:bg-accent"
                      : "bg-foreground text-background border-foreground"
                  }`}
                  style={{ fontSize: 13, fontWeight: 500 }}>
                  <Moon className="w-4 h-4" strokeWidth={1.75} />
                  Tối
                </button>
              </div>
            </Section>
          )}

          {tab === "notifications" && (
            <Section
              title="Thông báo"
              desc="Quản lý tùy chọn thông báo của bạn.">
              <div className="space-y-4">
                <Checkbox
                  label="Thông báo về video mới từ những kênh bạn theo dõi"
                  defaultChecked
                />
                <Checkbox
                  label="Thông báo về bình luận trên video của bạn"
                  defaultChecked
                />
                <Checkbox label="Thông báo về lượt like và phản ứng" />
              </div>
            </Section>
          )}

          {tab === "privacy" && (
            <Section
              title="Quyền riêng tư"
              desc="Kiểm soát ai có thể xem dữ liệu của bạn.">
              <div className="space-y-4">
                <Checkbox label="Cho phép người khác xem lịch sử xem của bạn" />
                <Checkbox label="Cho phép người khác xem danh sách phát của bạn" />
                <Checkbox label="Cho phép nhận thư từ các kênh được đề xuất" />
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

function Section({ title, desc, children }) {
  return (
    <div className="border border-border rounded-xl p-6">
      <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>
        {title}
      </h3>
      {desc && (
        <p className="text-stone" style={{ fontSize: 13, marginBottom: 16 }}>
          {desc}
        </p>
      )}
      {children}
    </div>
  );
}

function Checkbox({ label, defaultChecked }) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
        className="w-4 h-4 rounded border border-border"
      />
      <span style={{ fontSize: 13 }}>{label}</span>
    </label>
  );
}
