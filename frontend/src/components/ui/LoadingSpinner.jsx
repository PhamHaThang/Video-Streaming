export default function LoadingSpinner({ size = "md", className = "" }) {
    const sizes = {
        sm: "w-4 h-4 border-2",
        md: "w-6 h-6 border-2",
        lg: "w-10 h-10 border-3",
    };

    return (
        <div className={`flex items-center justify-center ${className}`}>
            <div
                className={`${sizes[size]} border-muted-foreground/30 border-t-stream-red rounded-full animate-spin`}
            />
        </div>
    );
}

export function PageLoader() {
    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
                <LoadingSpinner size="lg" className="mb-4" />
                <p
                    className="text-muted-foreground"
                    style={{ fontSize: 13 }}>
                    Đang tải...
                </p>
            </div>
        </div>
    );
}
