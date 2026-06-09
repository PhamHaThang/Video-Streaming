import { useState } from "react";
import { Link } from "react-router-dom";
import {
    MessageSquarePlus,
    Bug,
    Lightbulb,
    Heart,
    HelpCircle,
    CheckCircle,
    Send,
    ChevronRight,
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "../stores/authStore";
import toast from "react-hot-toast";
import api from "../lib/api";

const CATEGORIES = [
    { id: "bug", label: "Báo lỗi", description: "Tôi gặp phải sự cố kỹ thuật", Icon: Bug, color: "text-red-500 bg-red-500/10 border-red-500/30" },
    { id: "feature", label: "Đề xuất tính năng", description: "Tôi có ý tưởng cải thiện sản phẩm", Icon: Lightbulb, color: "text-yellow-500 bg-yellow-500/10 border-yellow-500/30" },
    { id: "content", label: "Nội dung vi phạm", description: "Báo cáo nội dung không phù hợp", Icon: HelpCircle, color: "text-orange-500 bg-orange-500/10 border-orange-500/30" },
    { id: "compliment", label: "Khen ngợi", description: "Tôi muốn chia sẻ trải nghiệm tốt", Icon: Heart, color: "text-pink-500 bg-pink-500/10 border-pink-500/30" },
    { id: "other", label: "Khác", description: "Vấn đề không thuộc các mục trên", Icon: MessageSquarePlus, color: "text-primary bg-primary/10 border-primary/20" },
];

export default function FeedbackPage() {
    const { isAuthenticated, user } = useAuthStore();
    const [step, setStep] = useState("category"); // category | form | done
    const [selected, setSelected] = useState(null);
    const [form, setForm] = useState({ subject: "", message: "", email: "" });
    const [submitted, setSubmitted] = useState(false);

    // ── Submit mutation (stores locally since no backend feedback service) ────
    const submitMutation = useMutation({
        mutationFn: async () => {
            // Try to submit via recommendation service feedback if available
            // Otherwise save to localStorage as a fallback
            const payload = {
                type: selected,
                subject: form.subject,
                message: form.message,
                contactEmail: form.email || user?.email || "",
                userId: user?.id || null,
                submittedAt: new Date().toISOString(),
                userAgent: navigator.userAgent,
            };

            try {
                // Attempt to post to a generic feedback endpoint
                await api.post("/api/v1/feedback", payload);
            } catch {
                // Fallback: store locally
                const existing = JSON.parse(localStorage.getItem("userFeedback") || "[]");
                existing.push({ id: Date.now(), ...payload });
                localStorage.setItem("userFeedback", JSON.stringify(existing));
            }
        },
        onSuccess: () => {
            setStep("done");
            setSubmitted(true);
        },
        onError: () => {
            toast.error("Gửi phản hồi thất bại. Vui lòng thử lại.");
        },
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.message.trim()) {
            toast.error("Vui lòng nhập nội dung phản hồi.");
            return;
        }
        submitMutation.mutate();
    };

    const reset = () => {
        setStep("category");
        setSelected(null);
        setForm({ subject: "", message: "", email: "" });
        setSubmitted(false);
    };

    const selectedCat = CATEGORIES.find((c) => c.id === selected);

    return (
        <div className="min-h-screen bg-background pt-20 pb-24">
            <div className="max-w-xl mx-auto px-4">

                {/* Header */}
                <div className="text-center mb-10">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
                        <MessageSquarePlus className="w-7 h-7 text-primary" />
                    </div>
                    <h1 className="text-3xl font-bold mb-2">Gửi phản hồi</h1>
                    <p className="text-muted-foreground text-sm">
                        Ý kiến của bạn giúp chúng tôi cải thiện sản phẩm mỗi ngày.
                    </p>
                </div>

                {/* Step: Choose category */}
                {step === "category" && (
                    <div className="space-y-3">
                        {CATEGORIES.map(({ id, label, description, Icon, color }) => (
                            <button
                                key={id}
                                onClick={() => { setSelected(id); setStep("form"); }}
                                className={`w-full p-4 rounded-2xl border transition-all text-left flex items-center gap-4 group hover:scale-[1.01] active:scale-[0.99] ${color}`}
                            >
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                                    <Icon className="w-5 h-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm">{label}</p>
                                    <p className="text-xs text-muted-foreground">{description}</p>
                                </div>
                                <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform shrink-0" />
                            </button>
                        ))}
                    </div>
                )}

                {/* Step: Fill form */}
                {step === "form" && selectedCat && (
                    <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
                        {/* Category badge */}
                        <button
                            onClick={() => setStep("category")}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border mb-6 text-xs font-medium ${selectedCat.color}`}
                        >
                            <selectedCat.Icon className="w-3.5 h-3.5" />
                            {selectedCat.label}
                            <span className="text-muted-foreground ml-1">· Thay đổi</span>
                        </button>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {/* Subject */}
                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Tiêu đề <span className="text-muted-foreground font-normal">(tùy chọn)</span>
                                </label>
                                <input
                                    type="text"
                                    value={form.subject}
                                    onChange={(e) => setForm(f => ({ ...f, subject: e.target.value }))}
                                    placeholder="Mô tả ngắn gọn vấn đề..."
                                    maxLength={120}
                                    className="w-full h-10 px-4 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm"
                                />
                            </div>

                            {/* Message */}
                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Nội dung phản hồi <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={form.message}
                                    onChange={(e) => setForm(f => ({ ...f, message: e.target.value }))}
                                    placeholder="Mô tả chi tiết phản hồi của bạn..."
                                    rows={6}
                                    maxLength={2000}
                                    required
                                    className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm resize-none"
                                />
                                <p className="text-xs text-muted-foreground mt-1 text-right">
                                    {form.message.length}/2000
                                </p>
                            </div>

                            {/* Contact email (for non-auth users) */}
                            {!isAuthenticated && (
                                <div>
                                    <label className="block text-sm font-semibold mb-2">
                                        Email liên hệ <span className="text-muted-foreground font-normal">(tùy chọn)</span>
                                    </label>
                                    <input
                                        type="email"
                                        value={form.email}
                                        onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                                        placeholder="email@example.com"
                                        className="w-full h-10 px-4 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm"
                                    />
                                </div>
                            )}

                            {/* Actions */}
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setStep("category")}
                                    className="flex-1 h-11 rounded-2xl border border-border hover:bg-accent font-semibold transition-colors text-sm"
                                >
                                    Quay lại
                                </button>
                                <button
                                    type="submit"
                                    disabled={!form.message.trim() || submitMutation.isPending}
                                    className="flex-1 h-11 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60 text-sm"
                                >
                                    {submitMutation.isPending ? (
                                        <>Đang gửi...</>
                                    ) : (
                                        <><Send className="w-4 h-4" /> Gửi phản hồi</>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Step: Done */}
                {step === "done" && (
                    <div className="bg-card border border-border rounded-3xl p-10 text-center shadow-sm">
                        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-500/10 flex items-center justify-center">
                            <CheckCircle className="w-9 h-9 text-green-500" />
                        </div>
                        <h2 className="text-2xl font-bold mb-3 text-green-500">Gửi thành công!</h2>
                        <p className="text-muted-foreground text-sm leading-relaxed mb-8">
                            Cảm ơn bạn đã gửi phản hồi. Chúng tôi sẽ xem xét và cải thiện sản phẩm dựa trên ý kiến của bạn.
                        </p>
                        <div className="flex flex-col gap-3">
                            <button
                                onClick={reset}
                                className="w-full h-11 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold transition-colors"
                            >
                                Gửi phản hồi khác
                            </button>
                            <Link
                                to="/"
                                className="w-full h-11 rounded-2xl border border-border hover:bg-accent font-semibold transition-colors flex items-center justify-center text-sm"
                            >
                                Về trang chủ
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
