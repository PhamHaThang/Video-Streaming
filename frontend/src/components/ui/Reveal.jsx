import { useEffect, useRef } from "react";

const reduce = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Stagger-reveals direct children when they enter the viewport.
 * Uses IntersectionObserver + simple fade/transform animation.
 * Respects prefers-reduced-motion.
 */
export default function Reveal({
    children,
    stagger = 0.05,
    y = 12,
    duration = 0.32,
    once = true,
    className,
}) {
    const ref = useRef(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const items = Array.from(el.children);
        if (reduce()) {
            items.forEach((item) => {
                item.style.opacity = "1";
                item.style.transform = "translateY(0)";
            });
            return;
        }

        // Set initial state
        items.forEach((item) => {
            item.style.opacity = "0";
            item.style.transform = `translateY(${y}px)`;
            item.style.transition = "none";
        });

        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        items.forEach((item, idx) => {
                            item.style.transition = `opacity ${duration}s ease-out, transform ${duration}s ease-out`;
                            item.style.transitionDelay = `${idx * stagger}s`;
                            item.style.opacity = "1";
                            item.style.transform = "translateY(0)";
                        });
                        if (once) io.disconnect();
                    } else if (!once) {
                        items.forEach((item) => {
                            item.style.transition =
                                "opacity 0.2s ease-out, transform 0.2s ease-out";
                            item.style.transitionDelay = "0s";
                            item.style.opacity = "0";
                            item.style.transform = `translateY(${y}px)`;
                        });
                    }
                }
            },
            { rootMargin: "0px 0px -10% 0px", threshold: 0.05 },
        );

        io.observe(el);
        return () => io.disconnect();
    }, [stagger, y, duration, once]);

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}
