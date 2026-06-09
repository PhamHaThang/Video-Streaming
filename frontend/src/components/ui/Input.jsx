import { forwardRef } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Reusable Input component with optional label, error and helperText.
 */
const Input = forwardRef(({ label, error, helperText, className = "", ...props }, ref) => {
    return (
        <div className="grid gap-1.5">
            {label && (
                <label
                    className="text-muted-foreground"
                    style={{ fontSize: 12, fontWeight: 500 }}>
                    {label}
                </label>
            )}
            <input
                ref={ref}
                className={`w-full h-10 px-4 rounded-lg border bg-input-background placeholder:text-stone outline-none transition-all ${
                    error
                        ? "border-red-500 focus:ring-2 focus:ring-red-500/30"
                        : "border-border focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red"
                } ${className}`}
                style={{ fontSize: 13 }}
                {...props}
            />
            {(error || helperText) && (
                <p
                    className={error ? "text-red-500" : "text-muted-foreground"}
                    style={{ fontSize: 12 }}>
                    {error || helperText}
                </p>
            )}
        </div>
    );
});

Input.displayName = "Input";
export default Input;

/**
 * Password input with show/hide toggle button.
 * Props: label, show (boolean), onToggle (fn), + any <input> props.
 */
export const PasswordInput = forwardRef(({ label, show, onToggle, error, helperText, className = "", ...props }, ref) => {
    return (
        <div className="grid gap-1.5">
            {label && (
                <label
                    className="text-muted-foreground"
                    style={{ fontSize: 12, fontWeight: 500 }}>
                    {label}
                </label>
            )}
            <div className="relative">
                <input
                    ref={ref}
                    type={show ? "text" : "password"}
                    className={`w-full h-10 px-4 pr-11 rounded-lg border bg-input-background placeholder:text-stone outline-none transition-all ${
                        error
                            ? "border-red-500 focus:ring-2 focus:ring-red-500/30"
                            : "border-border focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red"
                    } ${className}`}
                    style={{ fontSize: 13 }}
                    {...props}
                />
                <button
                    type="button"
                    onClick={onToggle}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    tabIndex={-1}
                    aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                    {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
            </div>
            {(error || helperText) && (
                <p
                    className={error ? "text-red-500" : "text-muted-foreground"}
                    style={{ fontSize: 12 }}>
                    {error || helperText}
                </p>
            )}
        </div>
    );
});

PasswordInput.displayName = "PasswordInput";
