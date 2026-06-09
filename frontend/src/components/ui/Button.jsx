import { forwardRef } from "react";

const variants = {
    primary:
        "bg-stream-red text-white hover:bg-[#C42E3A] shadow-[0_8px_20px_rgba(230,57,70,0.18)]",
    secondary:
        "bg-foreground text-background hover:opacity-90",
    outline:
        "border border-border bg-card hover:bg-accent",
    ghost:
        "hover:bg-accent",
    danger:
        "bg-red-600 text-white hover:bg-red-700",
};

const sizes = {
    sm: "h-8 px-3 text-[12px] gap-1.5 rounded-lg",
    md: "h-10 px-5 text-[13px] gap-2 rounded-full",
    lg: "h-11 px-6 text-[14px] gap-2 rounded-full",
    icon: "w-10 h-10 rounded-full justify-center",
};

const Button = forwardRef(
    (
        {
            variant = "primary",
            size = "md",
            className = "",
            disabled,
            isLoading,
            children,
            ...props
        },
        ref,
    ) => {
        return (
            <button
                ref={ref}
                disabled={disabled || isLoading}
                className={`inline-flex items-center font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
                {...props}>
                {isLoading && (
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
                )}
                {children}
            </button>
        );
    },
);

Button.displayName = "Button";
export default Button;
