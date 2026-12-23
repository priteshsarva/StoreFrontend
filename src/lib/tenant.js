import { resolveSlug, isQueryTenantHost } from "./storeApi";

// Where the tenant lives in ?store=<slug> (local dev + shared preview hosts like
// *.netlify.app), a bare href like /p/watches/1 loses it — so a refresh, a
// "copy link address", or open-in-new-tab would land on "no store". Append the
// param to every link target on those hosts so the tenant always survives. On a
// real per-store domain the subdomain carries the tenant — return path untouched.
export function withStore(path) {
  if (typeof window === "undefined" || !isQueryTenantHost()) return path;
  const slug = resolveSlug();
  if (!slug) return path;
  return `${path}${path.includes("?") ? "&" : "?"}store=${encodeURIComponent(slug)}`;
}

// Categories a home layout should feature: the vendor's "on home" selection from
// the portal Navigation panel (config.nav.items, in their order), falling back to
// every category the store sells when they haven't curated any. Every home layout
// uses this so the "show on home" toggle works on all of them, not just the default.
// Round-robin the per-category product lists into ONE mixed pool, so grids and
// rails show a mix across categories (cat1#0, cat2#0, cat3#0, cat1#1, …) instead
// of all of one category then the next. Each group is { cat, items }. Used by
// every multi-category home layout; the single-category layouts (Velocity/Chrono)
// don't need it.
export function mixGroups(groups) {
  const gs = groups || [];
  const flat = [];
  for (let i = 0; ; i++) {
    const row = gs.map((g) => g.items[i]).filter(Boolean);
    if (!row.length) break;
    flat.push(...row);
  }
  return flat;
}

// Catch-all/junk category db-names that must NEVER be shown as a category on the
// storefront — not as a tile, tab, nav item, menu entry or rail. Their PRODUCTS
// stay fully visible (search + mixed rails) because product fetch/search is not
// filtered by this — only the category *display* lists are.
export const HIDDEN_CATEGORIES = new Set(["jd"]);
export const isHiddenCategory = (c) => HIDDEN_CATEGORIES.has(String(c || "").trim().toLowerCase());

// Every category the store sells, minus the hidden ones. Use this for ANY shopper-
// facing category list; never for product fetch/search (which must keep hidden ones).
export function displayCategories(config) {
  return (config?.categories || []).filter((c) => !isHiddenCategory(c));
}

export function homeCategories(config) {
  const items = config?.nav?.items;
  // Vendor curated a menu → honour it EXACTLY, including "none on home" (returns [] →
  // no categories shown). Only a store that never curated falls back to all categories.
  if (Array.isArray(items) && items.length) {
    return items.filter((i) => i && i.category && i.on_home !== false && !isHiddenCategory(i.category)).map((i) => i.category);
  }
  return displayCategories(config);
}
