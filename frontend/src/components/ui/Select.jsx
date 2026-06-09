import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Reusable Select component wrapping native <select> with consistent styling.
 *
 * @param {Object}   props
 * @param {string}   props.label      - Optional label above the select
 * @param {Array}    props.options     - Array of { value, label } objects
 * @param {string}   props.value      - Controlled value
 * @param {Function} props.onChange   - Change handler
 * @param {string}   props.placeholder - Optional first empty option text
 * @param {string}   props.className  - Additional classes for the wrapper div
 * @param {string}   props.error      - Error message to display below
 */
const Select = forwardRef(
    (
        {
            label,
            options = [],
            value,
            onChange,
            placeholder,
            className = "",
            error,
            disabled,
            ...props
        },
        ref,
    ) => {
        return (
            <div className={`grid gap-1.5 ${className}`}>
                {label && (
                    <label
                        className="text-muted-foreground"
                        style={{ fontSize: 12, fontWeight: 500 }}>
                        {label}
                    </label>
                )}
                <div className="relative">
                    <select
                        ref={ref}
                        value={value}
                        onChange={onChange}
                        disabled={disabled}
                        className={`w-full h-10 pl-4 pr-9 rounded-lg border bg-card appearance-none outline-none transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            error
                                ? "border-red-500 focus:ring-2 focus:ring-red-500/30"
                                : "border-border focus:ring-2 focus:ring-stream-red/30 focus:border-stream-red"
                        }`}
                        style={{ fontSize: 13 }}
                        {...props}>
                        {placeholder && (
                            <option value="">{placeholder}</option>
                        )}
                        {options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>
                {error && (
                    <p className="text-red-500" style={{ fontSize: 12 }}>
                        {error}
                    </p>
                )}
            </div>
        );
    },
);

Select.displayName = "Select";
export default Select;
