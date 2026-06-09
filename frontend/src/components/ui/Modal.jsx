import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

export default function Modal({
    isOpen,
    onClose,
    title,
    description,
    children,
    maxWidth = "max-w-lg",
}) {
    const overlayRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleEsc = (e) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handleEsc);
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", handleEsc);
            document.body.style.overflow = "";
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                ref={overlayRef}
                className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
                onClick={onClose}
            />
            <div
                className={`relative z-10 w-full ${maxWidth} rounded-3xl border border-border bg-background p-6 shadow-[0_30px_80px_rgba(0,0,0,0.22)] animate-fade-in`}>
                <div className="flex items-start justify-between gap-4 mb-5">
                    <div>
                        {title && (
                            <h2 className="text-xl font-semibold">{title}</h2>
                        )}
                        {description && (
                            <p className="text-sm text-muted-foreground mt-1">
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-accent transition-colors shrink-0"
                        aria-label="Đóng">
                        <X className="w-4 h-4" />
                    </button>
                </div>
                {children}
            </div>
        </div>,
        document.body
    );
}
