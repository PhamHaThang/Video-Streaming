import { useState } from "react";
import {
  X,
  LayoutGrid,
  Clock,
  Calendar,
  ChevronDown,
  Filter,
} from "lucide-react";

/* ─── Filter options ─── */
const durationFilters = [
  { label: "Tất cả", value: "" },
  { label: "Dưới 4 phút", value: "short" },
  { label: "4 – 20 phút", value: "medium" },
  { label: "Trên 20 phút", value: "long" },
];

const dateFilters = [
  { label: "Bất kỳ", value: "" },
  { label: "Hôm nay", value: "today" },
  { label: "Tuần này", value: "week" },
  { label: "Tháng này", value: "month" },
  { label: "Năm nay", value: "year" },
];

/* ─── Chip button component ─── */
export function FilterChip({ active, onClick, children, icon: Icon }) {
  return (
    <button
      onClick={onClick}
      className={`h-8 px-3.5 rounded-full whitespace-nowrap border flex items-center gap-1.5 transition-all duration-150 ${
        active
          ? "bg-foreground text-background border-foreground shadow-sm"
          : "bg-card text-foreground border-border hover:bg-accent hover:border-accent-foreground/20"
      }`}
      style={{ fontSize: 12, fontWeight: 500 }}>
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {children}
    </button>
  );
}

/* ─── Filter group with label ─── */
function FilterGroup({ label, icon: Icon, children }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span
        className="text-muted-foreground flex items-center gap-1.5 shrink-0"
        style={{ fontSize: 12, fontWeight: 500 }}>
        {Icon && <Icon className="w-3.5 h-3.5" />}
        {label}
      </span>
      <div className="flex items-center gap-1.5 flex-wrap">{children}</div>
    </div>
  );
}

/* ─── Active filter badge ─── */
function ActiveFilterBadge({ label, onRemove }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stream-red/10 text-stream-red border border-stream-red/20"
      style={{ fontSize: 11, fontWeight: 500 }}>
      {label}
      <button
        onClick={onRemove}
        className="w-3.5 h-3.5 rounded-full flex items-center justify-center hover:bg-stream-red/20 transition-colors">
        <X className="w-2.5 h-2.5" />
      </button>
    </span>
  );
}

export default function SearchFilters({
  categories,
  category,
  setCategory,
  duration,
  setDuration,
  uploadDate,
  setUploadDate,
  setSortBy,
  type,
}) {
  const [showFilters, setShowFilters] = useState(false);

  // Count active filters
  const activeFilterCount = [category, duration, uploadDate].filter(Boolean).length;

  // Active filter labels for badges
  const activeFilters = [];
  if (category) {
    const cat = categories.find(
      (c) => c.name === category || c.slug === category
    );
    activeFilters.push({
      label: cat?.name || category,
      onRemove: () => setCategory(""),
    });
  }
  if (duration) {
    const d = durationFilters.find((f) => f.value === duration);
    activeFilters.push({
      label: d?.label || duration,
      onRemove: () => setDuration(""),
    });
  }
  if (uploadDate) {
    const d = dateFilters.find((f) => f.value === uploadDate);
    activeFilters.push({
      label: d?.label || uploadDate,
      onRemove: () => setUploadDate(""),
    });
  }

  const clearAllFilters = () => {
    setCategory("");
    setDuration("");
    setUploadDate("");
    setSortBy("relevance");
  };

  if (type === "channel") return null;

  return (
    <div className="w-full">
      {/* Filter toggle button */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-1.5 px-3.5 h-8 rounded-full border transition-all duration-150 ${
            showFilters || activeFilterCount > 0
              ? "bg-stream-red/10 text-stream-red border-stream-red/30"
              : "bg-card text-foreground border-border hover:bg-accent"
          }`}
          style={{ fontSize: 12, fontWeight: 500 }}>
          <Filter className="w-3.5 h-3.5" />
          Bộ lọc
          {activeFilterCount > 0 && (
            <span
              className="w-5 h-5 rounded-full bg-stream-red text-white flex items-center justify-center"
              style={{ fontSize: 10, fontWeight: 600 }}>
              {activeFilterCount}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              showFilters ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {/* Expandable filter panel */}
      {showFilters && (
        <div className="mt-3 p-4 rounded-2xl border border-border bg-card/60 animate-fade-in space-y-4">
          {/* Category filter */}
          {categories.length > 0 && (
            <FilterGroup label="Danh mục" icon={LayoutGrid}>
              <FilterChip active={!category} onClick={() => setCategory("")}>
                Tất cả
              </FilterChip>
              {categories.map((c) => (
                <FilterChip
                  key={c.id || c.slug}
                  active={category === c.name}
                  onClick={() =>
                    setCategory(category === c.name ? "" : c.name)
                  }>
                  {c.name}
                </FilterChip>
              ))}
            </FilterGroup>
          )}

          {/* Duration filter */}
          <FilterGroup label="Thời lượng" icon={Clock}>
            {durationFilters.map((f) => (
              <FilterChip
                key={f.value}
                active={duration === f.value}
                onClick={() => setDuration(f.value)}>
                {f.label}
              </FilterChip>
            ))}
          </FilterGroup>

          {/* Upload date filter */}
          <FilterGroup label="Ngày đăng" icon={Calendar}>
            {dateFilters.map((f) => (
              <FilterChip
                key={f.value}
                active={uploadDate === f.value}
                onClick={() => setUploadDate(f.value)}>
                {f.label}
              </FilterChip>
            ))}
          </FilterGroup>

          {/* Clear all */}
          {activeFilterCount > 0 && (
            <div className="pt-2 border-t border-border/50">
              <button
                onClick={clearAllFilters}
                className="text-stream-red hover:underline"
                style={{ fontSize: 12, fontWeight: 500 }}>
                Xóa tất cả bộ lọc
              </button>
            </div>
          )}
        </div>
      )}

      {/* Active filter badges */}
      {activeFilters.length > 0 && !showFilters && (
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <span
            className="text-muted-foreground"
            style={{ fontSize: 11, fontWeight: 500 }}>
            Đang lọc:
          </span>
          {activeFilters.map((f) => (
            <ActiveFilterBadge
              key={f.label}
              label={f.label}
              onRemove={f.onRemove}
            />
          ))}
          <button
            onClick={clearAllFilters}
            className="text-muted-foreground hover:text-stream-red transition-colors"
            style={{ fontSize: 11, fontWeight: 500 }}>
            Xóa tất cả
          </button>
        </div>
      )}
    </div>
  );
}
