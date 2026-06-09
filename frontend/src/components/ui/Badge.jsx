const badgeVariants = {
    default: "bg-muted text-muted-foreground",
    success: "bg-green-500/10 text-green-500",
    warning: "bg-amber-500/10 text-amber-500",
    danger: "bg-red-500/10 text-red-500",
    info: "bg-blue-500/10 text-blue-500",
    primary: "bg-stream-red/10 text-stream-red",
};

export default function Badge({
    children,
    variant = "default",
    className = "",
}) {
    return (
        <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-md font-medium ${badgeVariants[variant]} ${className}`}
            style={{ fontSize: 11 }}>
            {children}
        </span>
    );
}
