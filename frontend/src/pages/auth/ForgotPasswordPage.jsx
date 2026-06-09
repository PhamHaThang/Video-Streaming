import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Mail, KeyRound, Lock, CheckCircle2, ArrowLeft, RefreshCw, Eye, EyeOff } from "lucide-react";
import authService from "../../services/authService";
import toast from "react-hot-toast";

// ─── Step indicator ──────────────────────────────────────────────────────────
function StepIndicator({ current }) {
  const steps = ["Nhập email", "Xác nhận OTP", "Hoàn tất"];
  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {steps.map((label, i) => {
        const idx = i + 1;
        const done = idx < current;
        const active = idx === current;
        return (
          <div key={i} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${
                  done
                    ? "bg-green-500 text-white"
                    : active
                    ? "bg-stream-red text-white ring-4 ring-stream-red/20"
                    : "bg-card border border-border text-muted-foreground"
                }`}
              >
                {done ? "✓" : idx}
              </div>
              <span
                className={`mt-1 text-xs ${active ? "text-foreground font-medium" : "text-muted-foreground"}`}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`w-16 h-0.5 mb-5 mx-1 transition-all duration-300 ${
                  done ? "bg-green-500" : "bg-border"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── OTP Input ───────────────────────────────────────────────────────────────
function OtpInput({ value, onChange }) {
  const inputs = useRef([]);
  const digits = value.split("").concat(Array(6).fill("")).slice(0, 6);

  const handleChange = (i, e) => {
    const val = e.target.value.replace(/\D/g, "").slice(-1);
    const next = digits.map((d, idx) => (idx === i ? val : d));
    onChange(next.join(""));
    if (val && i < 5) inputs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(pasted.padEnd(6, "").slice(0, 6));
    const focusIdx = Math.min(pasted.length, 5);
    setTimeout(() => inputs.current[focusIdx]?.focus(), 0);
    e.preventDefault();
  };

  return (
    <div className="flex gap-2 justify-center" onPaste={handlePaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (inputs.current[i] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={d}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          className={`w-11 h-13 text-center text-xl font-bold rounded-lg border bg-input-background outline-none transition-all duration-200 ${
            d
              ? "border-stream-red ring-2 ring-stream-red/20 text-foreground"
              : "border-border text-muted-foreground"
          } focus:border-stream-red focus:ring-2 focus:ring-stream-red/20`}
          style={{ height: 52 }}
        />
      ))}
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // countdown timer
  const startCountdown = (seconds = 60) => {
    setCountdown(seconds);
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { clearInterval(timer); return 0; }
        return c - 1;
      });
    }, 1000);
  };

  // Bước 1: Gửi OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await authService.forgotPassword(email);
      toast.success("OTP đã được gửi tới email của bạn!");
      setStep(2);
      startCountdown(60);
    } catch (err) {
      const response = err?.response?.data;
      const messages = response?.data?.map((item) => item?.message) ?? [];
      toast.error(
        messages.length > 0 ? messages.join("\n") : response?.message || "Không thể gửi OTP"
      );
    } finally {
      setLoading(false);
    }
  };

  // Gửi lại OTP
  const handleResendOtp = async () => {
    if (countdown > 0) return;
    try {
      setLoading(true);
      await authService.forgotPassword(email);
      toast.success("OTP mới đã được gửi!");
      startCountdown(60);
      setOtp("");
    } catch (err) {
      toast.error("Không thể gửi lại OTP");
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Đặt lại mật khẩu
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error("Vui lòng nhập đủ 6 chữ số OTP");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }
    try {
      setLoading(true);
      await authService.resetPassword(email, otp, newPassword);
      toast.success("Đặt lại mật khẩu thành công!");
      setStep(3);
    } catch (err) {
      const response = err?.response?.data;
      const messages = response?.data?.map((item) => item?.message) ?? [];
      const errorMessage =
        messages.length > 0 ? messages.join("\n") : response?.message || "OTP không hợp lệ hoặc đã hết hạn";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-14">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-card border border-border/70 shadow-sm overflow-hidden flex items-center justify-center">
              <img src="/favicon.svg" alt="Xemi" className="w-full h-full object-cover" />
            </div>
            <span className="text-xl font-semibold" style={{ letterSpacing: "-0.3px" }}>
              Xemi
            </span>
          </Link>
          <h1 className="mt-5 text-xl font-semibold">Quên mật khẩu</h1>
          <p className="mt-1.5 text-muted-foreground" style={{ fontSize: 14 }}>
            {step === 1 && "Nhập email để nhận mã OTP xác nhận"}
            {step === 2 && "Nhập OTP và mật khẩu mới"}
            {step === 3 && "Mật khẩu đã được đặt lại thành công"}
          </p>
        </div>

        <StepIndicator current={step} />

        <div className="bg-card border border-border rounded-xl p-6">
          {/* ── Bước 1: Nhập email ── */}
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block mb-1.5 text-muted-foreground" style={{ fontSize: 12, fontWeight: 500 }}>
                  Địa chỉ email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                    className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
                    style={{ fontSize: 13 }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-lg bg-stream-red text-white font-medium hover:bg-[#C42E3A] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ fontSize: 14 }}
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Đang gửi...
                  </>
                ) : (
                  "Gửi mã OTP"
                )}
              </button>

              <p className="text-center text-muted-foreground" style={{ fontSize: 13 }}>
                <Link to="/login" className="text-stream-red hover:underline font-medium">
                  Quay lại đăng nhập
                </Link>
              </p>
            </form>
          )}

          {/* ── Bước 2: Nhập OTP + mật khẩu mới ── */}
          {step === 2 && (
            <form onSubmit={handleResetPassword} className="space-y-5">
              {/* OTP */}
              <div>
                <label className="block mb-3 text-center text-muted-foreground" style={{ fontSize: 12, fontWeight: 500 }}>
                  Nhập mã OTP 6 chữ số được gửi tới{" "}
                  <span className="text-foreground font-semibold">{email}</span>
                </label>
                <OtpInput value={otp} onChange={setOtp} />

                {/* Resend */}
                <div className="mt-3 text-center">
                  {countdown > 0 ? (
                    <p className="text-muted-foreground" style={{ fontSize: 12 }}>
                      Gửi lại OTP sau{" "}
                      <span className="text-stream-red font-semibold">{countdown}s</span>
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={loading}
                      className="inline-flex items-center gap-1.5 text-stream-red hover:underline font-medium disabled:opacity-50"
                      style={{ fontSize: 12 }}
                    >
                      <RefreshCw className="w-3 h-3" />
                      Gửi lại OTP
                    </button>
                  )}
                </div>
              </div>

              <hr className="border-border" />

              {/* Mật khẩu mới */}
              <div>
                <label className="block mb-1.5 text-muted-foreground" style={{ fontSize: 12, fontWeight: 500 }}>
                  Mật khẩu mới
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone" />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    required
                    minLength={6}
                    className="w-full h-10 pl-10 pr-10 rounded-lg border border-border bg-input-background placeholder:text-stone focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red outline-none transition-all"
                    style={{ fontSize: 13 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-foreground transition-colors"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="mt-1 text-muted-foreground" style={{ fontSize: 11 }}>
                  Phải chứa chữ hoa, chữ thường, số và ký tự đặc biệt
                </p>
              </div>

              {/* Xác nhận mật khẩu */}
              <div>
                <label className="block mb-1.5 text-muted-foreground" style={{ fontSize: 12, fontWeight: 500 }}>
                  Xác nhận mật khẩu
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    required
                    className={`w-full h-10 pl-10 pr-10 rounded-lg border bg-input-background placeholder:text-stone outline-none transition-all ${
                      confirmPassword && confirmPassword !== newPassword
                        ? "border-red-500 focus:ring-2 focus:ring-red-500/20"
                        : "border-border focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red"
                    }`}
                    style={{ fontSize: 13 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-foreground transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {confirmPassword && confirmPassword !== newPassword && (
                  <p className="mt-1 text-red-500" style={{ fontSize: 11 }}>
                    Mật khẩu không khớp
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full h-10 rounded-lg bg-stream-red text-white font-medium hover:bg-[#C42E3A] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ fontSize: 14 }}
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    Đặt lại mật khẩu
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => { setStep(1); setOtp(""); }}
                className="w-full flex items-center justify-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                style={{ fontSize: 13 }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Nhập lại email khác
              </button>
            </form>
          )}

          {/* ── Bước 3: Thành công ── */}
          {step === 3 && (
            <div className="text-center py-4">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
              <h2 className="font-semibold text-lg mb-2">Đặt lại mật khẩu thành công!</h2>
              <p className="text-muted-foreground mb-6" style={{ fontSize: 13 }}>
                Mật khẩu của bạn đã được cập nhật. Hãy đăng nhập với mật khẩu mới.
              </p>
              <Link
                to="/login"
                className="inline-block w-full h-10 rounded-lg bg-stream-red text-white font-medium hover:bg-[#C42E3A] transition-colors leading-10 text-center"
                style={{ fontSize: 14 }}
              >
                Đăng nhập ngay
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
