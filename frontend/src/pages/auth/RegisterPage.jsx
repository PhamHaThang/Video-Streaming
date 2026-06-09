import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, LockKeyhole, User, Phone, Eye, EyeOff } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const [form, setForm] = useState({
    username: "",
    displayName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPass, setShowPass] = useState(false);
  const { register, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const update = (field) => (e) =>
    setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }
    try {
      await register({
        username: form.username,
        displayName: form.displayName,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      toast.success("Đăng ký thành công! Vui lòng đăng nhập.");
      navigate("/login");
    } catch (err) {
      const response = err?.response?.data;

      const messages = response?.data?.map((item) => item.message) ?? [];

      const errorMessage =
        messages.length > 0
          ? messages.join("\n")
          : response?.message || "Đăng ký thất bại";

      toast.error(errorMessage);
    }
  };

  const fields = [
    {
      key: "username",
      label: "Tên đăng nhập",
      type: "text",
      icon: User,
      placeholder: "username123",
    },
    {
      key: "displayName",
      label: "Họ tên",
      type: "text",
      icon: User,
      placeholder: "Nguyễn Văn A",
    },
    {
      key: "email",
      label: "Email",
      type: "email",
      icon: Mail,
      placeholder: "name@example.com",
    },
    {
      key: "phone",
      label: "Số điện thoại",
      type: "tel",
      icon: Phone,
      placeholder: "0912345678",
      required: false,
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-14 pb-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-card border border-border/70 shadow-sm overflow-hidden flex items-center justify-center">
              <img
                src="/favicon.svg"
                alt="Xemi"
                className="w-full h-full object-cover"
              />
            </div>
            <span
              className="text-xl font-semibold"
              style={{ letterSpacing: "-0.3px" }}>
              Xemi
            </span>
          </Link>
          <h1 className="mt-6 text-xl font-semibold">Tạo tài khoản</h1>
          <p className="mt-2 text-muted-foreground" style={{ fontSize: 14 }}>
            Tham gia Xemi ngay hôm nay
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((f) => (
            <div key={f.key}>
              <label
                className="block mb-1.5 text-muted-foreground"
                style={{ fontSize: 12, fontWeight: 500 }}>
                {f.label}
              </label>
              <div className="relative">
                <f.icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone" />
                <input
                  type={f.type}
                  value={form[f.key]}
                  onChange={update(f.key)}
                  placeholder={f.placeholder}
                  required={f.required !== false}
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
                  style={{ fontSize: 13 }}
                />
              </div>
            </div>
          ))}

          <div>
            <label
              className="block mb-1.5 text-muted-foreground"
              style={{ fontSize: 12, fontWeight: 500 }}>
              Mật khẩu
            </label>
            <div className="relative">
              <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone" />
              <input
                type={showPass ? "text" : "password"}
                value={form.password}
                onChange={update("password")}
                placeholder="Ít nhất 8 ký tự"
                required
                minLength={8}
                className="w-full h-10 pl-10 pr-10 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
                style={{ fontSize: 13 }}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-foreground">
                {showPass ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              className="block mb-1.5 text-muted-foreground"
              style={{ fontSize: 12, fontWeight: 500 }}>
              Xác nhận mật khẩu
            </label>
            <div className="relative">
              <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone" />
              <input
                type={showPass ? "text" : "password"}
                value={form.confirmPassword}
                onChange={update("confirmPassword")}
                placeholder="Nhập lại mật khẩu"
                required
                className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
                style={{ fontSize: 13 }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-10 rounded-lg bg-stream-red text-white font-medium hover:bg-[#C42E3A] transition-colors disabled:opacity-50"
            style={{ fontSize: 14 }}>
            {isLoading ? "Đang xử lý..." : "Đăng ký"}
          </button>
        </form>

        <p
          className="mt-8 text-center text-muted-foreground"
          style={{ fontSize: 13 }}>
          Đã có tài khoản?{" "}
          <Link
            to="/login"
            className="text-stream-red hover:underline font-medium">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
