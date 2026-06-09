import { Link } from "react-router-dom";
import { useState } from "react";
import { Send, X, Code, PlayCircle, Camera } from "lucide-react";

const linkGroups = [
    {
        title: "Xem",
        links: [
            { label: "Trang chủ", path: "/" },
            { label: "Thịnh hành", path: "/trending" },
            { label: "Khám phá", path: "/explore" },
            { label: "Đăng ký", path: "/subscriptions" },
        ],
    },
    {
        title: "Thư viện",
        links: [
            { label: "Thư viện của bạn", path: "/library" },
            { label: "Lịch sử", path: "/history" },
            { label: "Video yêu thích", path: "/liked" },
            { label: "Xem sau", path: "/watch-later" },
        ],
    },
    {
        title: "Nhà sáng tạo",
        links: [
            { label: "Studio", path: "/studio" },
            { label: "Cài đặt", path: "/settings" },
            { label: "Trở thành đối tác", path: "/" },
        ],
    },
    {
        title: "Công ty",
        links: [
            { label: "Giới thiệu", path: "/" },
            { label: "Tuyển dụng", path: "/" },
            { label: "Thương hiệu", path: "/" },
            { label: "Liên hệ", path: "/" },
            { label: "Gửi phản hồi", path: "/feedback" },
            { label: "Xác thực email", path: "/verify-email" },
            { label: "Chính sách bảo mật", path: "/" },
            { label: "Điều khoản dịch vụ", path: "/" },
        ],
    },
];

const socials = [
    { icon: X, label: "Twitter", href: "#" },
    { icon: Camera, label: "Instagram", href: "#" },
    { icon: PlayCircle, label: "YouTube", href: "#" },
    { icon: Code, label: "GitHub", href: "#" },
];

export default function Footer() {
    const [email, setEmail] = useState("");

    const onSubscribe = (e) => {
        e.preventDefault();
        if (!email.includes("@")) return;
        setEmail("");
        // TODO: handle newsletter subscription
    };

    return (
        <footer className="relative mt-24 border-t border-border bg-card/40">
            <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-px"
                style={{
                    background:
                        "linear-gradient(90deg, transparent, var(--stream-red) 50%, transparent)",
                    opacity: 0.4,
                }}
            />

            <div className="px-6 md:px-12 lg:px-16 max-w-[1600px] mx-auto">
                {/* Top: brand + newsletter */}
                <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-10 py-14 border-b border-border">
                    <div className="max-w-md">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-2xl bg-card border border-border/70 shadow-sm overflow-hidden flex items-center justify-center">
                                <img
                                    src="/favicon.svg"
                                    alt="Xemi"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="text-2xl font-bold">Xemi</div>
                        </div>
                        <p
                            className="text-stone mt-5"
                            style={{ fontSize: 14, lineHeight: 1.6 }}>
                            Nền tảng video trực tuyến với hệ thống gợi ý thông
                            minh, tương tác trực tiếp và công cụ sáng tạo nội
                            dung mạnh mẽ.
                        </p>
                        <div className="flex items-center gap-2 mt-6">
                            {socials.map((s) => {
                                const Icon = s.icon;
                                return (
                                    <a
                                        key={s.label}
                                        href={s.href}
                                        aria-label={s.label}
                                        className="w-9 h-9 rounded-full border border-border flex items-center justify-center text-stone hover:text-foreground hover:border-foreground/40 transition-colors"
                                        target="_blank"
                                        rel="noopener noreferrer">
                                        <Icon
                                            className="w-4 h-4"
                                            strokeWidth={1.75}
                                        />
                                    </a>
                                );
                            })}
                        </div>
                    </div>

                    {/* Newsletter */}
                    <div>
                        <div
                            style={{
                                fontSize: 14,
                                fontWeight: 500,
                                marginBottom: 12,
                            }}>
                            Đăng ký nhận tin tức mới
                        </div>
                        <form onSubmit={onSubscribe} className="flex gap-2">
                            <input
                                type="email"
                                placeholder="your@email.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="flex-1 h-11 px-4 rounded-full bg-card border border-border focus:outline-none focus:border-foreground"
                                style={{ fontSize: 13 }}
                            />
                            <button
                                type="submit"
                                className="h-11 px-5 rounded-full bg-stream-red text-white hover:bg-stream-red/90 transition-colors flex items-center justify-center"
                                style={{ fontSize: 13, fontWeight: 500 }}>
                                <Send className="w-4 h-4" />
                            </button>
                        </form>
                    </div>
                </div>

                {/* Links grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-12">
                    {linkGroups.map((group) => (
                        <div key={group.title}>
                            <div
                                style={{
                                    fontSize: 12,
                                    fontWeight: 600,
                                    textTransform: "uppercase",
                                    letterSpacing: "0.06em",
                                    marginBottom: 12,
                                }}>
                                {group.title}
                            </div>
                            <ul className="space-y-3">
                                {group.links.map((link) => (
                                    <li key={link.label}>
                                        <Link
                                            to={link.path}
                                            className="text-stone hover:text-foreground transition-colors"
                                            style={{ fontSize: 13 }}>
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom: copyright */}
                <div className="border-t border-border py-6 flex flex-col md:flex-row items-center justify-between">
                    <p className="text-stone" style={{ fontSize: 12 }}>
                        © 2026 Xemi. All rights reserved.
                    </p>
                    <p
                        className="text-stone mt-4 md:mt-0"
                        style={{ fontSize: 12 }}>
                        Made by Pham Ha Thang
                    </p>
                </div>
            </div>
        </footer>
    );
}
