import { createPortal } from "react-dom";

export default function ConfirmationDialog({
    isOpen,
    title = "Xác nhận",
    message,
    confirmText = "Xác nhận",
    cancelText = "Hủy",
    isDangerous = false,
    onConfirm,
    onCancel,
}) {
    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
                onClick={onCancel}
            />
            <div className="relative z-10 w-full max-w-md rounded-3xl border border-border bg-background p-6 shadow-[0_30px_80px_rgba(0,0,0,0.22)] animate-fade-in">
                <div className="mb-4">
                    <h2 className="text-lg font-semibold">{title}</h2>
                </div>

                <p className="text-muted-foreground mb-6" style={{ fontSize: 14 }}>
                    {message}
                </p>

                <div className="flex items-center justify-end gap-3">
                    <button
                        onClick={onCancel}
                        className="px-5 h-10 rounded-full border border-border font-medium hover:bg-accent transition-colors">
                        {cancelText}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`px-5 h-10 rounded-full font-medium transition-all duration-200 bg-stream-red hover:bg-stream-red/90 text-white shadow-[0_8px_20px_rgba(230,57,70,0.18)]`}>
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
