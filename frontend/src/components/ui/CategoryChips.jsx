import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCategories } from "../../hooks/useCategories";


export default function CategoryChips({ onSelect, navigateToExplore = false }) {
    const [active, setActive] = useState("Tất cả");
    const navigate = useNavigate();

    const { categories: apiCategories } = useCategories();

    const categories = [{ name: "Tất cả", slug: null }, ...apiCategories];

    const handleClick = (cat) => {
        setActive(cat.name);
        if (onSelect) {
            onSelect(cat);
        }
        if (navigateToExplore) {
            if (cat.slug) {
                navigate(`/explore?category=${cat.slug}`);
            } else {
                navigate(`/explore`);
            }
        }
    };

    return (
        <div
            className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1"
            style={{ scrollbarWidth: "none" }}>
            {categories.map((c) => {
                const isActive = c.name === active;
                return (
                    <button
                        key={c.name}
                        onClick={() => handleClick(c)}
                        className={`h-8 px-3 rounded-full whitespace-nowrap border transition-colors ${
                            isActive
                                ? "bg-foreground text-background border-foreground"
                                : "bg-card text-foreground border-border hover:bg-accent"
                        }`}
                        style={{ fontSize: 12, fontWeight: 500 }}>
                        {c.name}
                    </button>
                );
            })}
        </div>
    );
}
