import { useQuery } from "@tanstack/react-query";
import categoryService from "../services/categoryService";
import { STALE_TIME_MEDIUM } from "../lib/utils";

/** Shared query key — changes here propagate everywhere */
export const CATEGORIES_QUERY_KEY = ["categories"];

const FALLBACK_CATEGORIES = [
  { id: "music",         slug: "music",         name: "Music" },
  { id: "gaming",        slug: "gaming",        name: "Gaming" },
  { id: "education",     slug: "education",     name: "Education" },
  { id: "sports",        slug: "sports",        name: "Sports" },
  { id: "entertainment", slug: "entertainment", name: "Entertainment" },
  { id: "news",          slug: "news",          name: "News" },
  { id: "technology",    slug: "technology",    name: "Technology" },
  { id: "comedy",        slug: "comedy",        name: "Comedy" },
  { id: "other",         slug: "other",         name: "Other" },
];

/**
 * Fetch all categories and expose them in a normalized shape.
 *
 * @param {object} opts
 * @param {boolean} [opts.enabled=true]  - whether the query should run
 * @param {number}  [opts.limit]         - optional cap on returned items
 * @returns {{ categories, isLoading, isError }}
 *
 * Each category item:
 *   { id: string, slug: string, name: string, iconUrl?: string }
 */
export function useCategories({ enabled = true, limit } = {}) {
  const { data: categories = FALLBACK_CATEGORIES, isLoading, isError } = useQuery({
    queryKey: CATEGORIES_QUERY_KEY,
    queryFn: () => categoryService.getAll(),
    select: (res) => {
      const raw = res.data?.data;
      if (!Array.isArray(raw) || raw.length === 0) return FALLBACK_CATEGORIES;
      const mapped = raw.map((c) => ({
        id:      c.id   ?? c.slug ?? c.name,
        slug:    c.slug ?? c.id   ?? c.name,
        name:    c.name,
        iconUrl: c.iconUrl ?? null,
      }));
      return limit ? mapped.slice(0, limit) : mapped;
    },
    staleTime: STALE_TIME_MEDIUM,
    enabled,
  });

  return { categories, isLoading, isError };
}

/**
 * Same data but formatted as <Select> / <option> options:
 *   [{ value: slug, label: name }, ...]
 */
export function useCategoryOptions({ enabled = true, withAll = false } = {}) {
  const { categories, isLoading, isError } = useCategories({ enabled });

  const options = categories.map((c) => ({ value: c.slug, label: c.name }));
  if (withAll) options.unshift({ value: "", label: "Tất cả danh mục" });

  return { options, isLoading, isError };
}
