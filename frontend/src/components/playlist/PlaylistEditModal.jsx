import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import Select from "../ui/Select";
import { VISIBILITY_OPTIONS } from "../../lib/utils";
import { createPortal } from "react-dom";

export default function PlaylistEditModal({ playlist, isOpen, onClose, onSave, isPending }) {
    const [title, setTitle] = useState("");
    const [desc, setDesc] = useState("");
    const [visibility, setVisibility] = useState("PRIVATE");

    useEffect(() => {
        if (playlist) {
            setTitle(playlist.title || "");
            setDesc(playlist.description || "");
            setVisibility(playlist.visibility || "PRIVATE");
        }
    }, [playlist, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onSave({
            title: title.trim(),
            description: desc.trim(),
            visibility,
        });
    };

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            {/* Modal Container */}
            <div className="bg-card border border-border p-6 rounded-2xl max-w-md w-full shadow-2xl flex flex-col max-h-[85vh] animate-scale-in">
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-border">
                    <h3 className="text-base font-semibold">Chỉnh sửa danh sách phát</h3>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full hover:bg-accent text-stone hover:text-foreground transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-4 space-y-4 scrollbar-thin">
                    <div className="space-y-1.5">
                        <label className="text-muted-foreground" style={{ fontSize: 12, fontWeight: 500 }}>
                            Tên danh sách phát (bắt buộc)
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="Tên danh sách phát..."
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full h-10 bg-background border border-border rounded-lg px-3 focus:outline-none focus:border-stream-red focus:ring-2 focus:ring-stream-red/20"
                            style={{ fontSize: 13 }}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-muted-foreground" style={{ fontSize: 12, fontWeight: 500 }}>
                            Mô tả
                        </label>
                        <textarea
                            placeholder="Mô tả danh sách phát..."
                            value={desc}
                            onChange={(e) => setDesc(e.target.value)}
                            className="w-full bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:border-stream-red focus:ring-2 focus:ring-stream-red/20 min-h-20 max-h-40"
                            style={{ fontSize: 13 }}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Select
                            label="Chế độ hiển thị"
                            value={visibility}
                            onChange={(e) => setVisibility(e.target.value)}
                            options={VISIBILITY_OPTIONS}
                        />
                    </div>

                    <div className="flex gap-3 justify-end pt-3 border-t border-border mt-6">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-10 px-5 rounded-full border border-border hover:bg-accent text-foreground font-medium transition-colors"
                            style={{ fontSize: 13 }}
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={isPending || !title.trim()}
                            className="h-10 px-6 rounded-full bg-stream-red hover:bg-stream-red/90 text-white font-medium disabled:opacity-50 transition-colors flex items-center gap-2 shadow-[0_8px_20px_rgba(230,57,70,0.18)]"
                            style={{ fontSize: 13 }}
                        >
                            {isPending ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Đang lưu...
                                </>
                            ) : (
                                "Lưu thay đổi"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
