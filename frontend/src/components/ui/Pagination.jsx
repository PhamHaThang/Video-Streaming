import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({
    page = 0,
    totalPages = 1,
    onPageChange,
    hasMore,
    isLoading,
    variant = "numbered", // "numbered" | "load-more"
    loadMoreText = "Xem thêm",
}) {
    if (variant === "load-more") {
        if (!hasMore) return null;
        return (
            <div className="flex justify-center mt-10">
                <button
                    onClick={() => onPageChange(page + 1)}
                    disabled={isLoading}
                    className="h-10 px-6 rounded-full border border-border bg-card hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    style={{ fontSize: 13, fontWeight: 500 }}>
                    {isLoading ? (
                        <>
                            <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            Đang tải...
                        </>
                    ) : (
                        loadMoreText
                    )}
                </button>
            </div>
        );
    }

    if (totalPages <= 1) return null;

    const getPageNumbers = () => {
        const pages = [];
        const maxVisible = 5;
        let start = Math.max(0, page - Math.floor(maxVisible / 2));
        let end = Math.min(totalPages - 1, start + maxVisible - 1);

        if (end - start < maxVisible - 1) {
            start = Math.max(0, end - maxVisible + 1);
        }

        if (start > 0) {
            pages.push(0);
            if (start > 1) pages.push("...");
        }

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        if (end < totalPages - 1) {
            if (end < totalPages - 2) pages.push("...");
            pages.push(totalPages - 1);
        }

        return pages;
    };

    return (
        <div className="flex items-center justify-center gap-1.5 mt-10">
            <button
                onClick={() => onPageChange(page - 1)}
                disabled={page === 0 || isLoading}
                className="w-9 h-9 rounded-full border border-border flex items-center justify-center hover:bg-accent transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Trang trước">
                <ChevronLeft className="w-4 h-4" />
            </button>

            {getPageNumbers().map((p, i) =>
                p === "..." ? (
                    <span
                        key={`ellipsis-${i}`}
                        className="w-9 h-9 flex items-center justify-center text-muted-foreground"
                        style={{ fontSize: 13 }}>
                        …
                    </span>
                ) : (
                    <button
                        key={p}
                        onClick={() => onPageChange(p)}
                        disabled={isLoading}
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                            p === page
                                ? "bg-stream-red text-white"
                                : "border border-border hover:bg-accent"
                        }`}
                        style={{ fontSize: 13, fontWeight: p === page ? 600 : 400 }}>
                        {p + 1}
                    </button>
                ),
            )}

            <button
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages - 1 || isLoading}
                className="w-9 h-9 rounded-full border border-border flex items-center justify-center hover:bg-accent transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Trang sau">
                <ChevronRight className="w-4 h-4" />
            </button>
        </div>
    );
}
