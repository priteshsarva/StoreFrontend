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

export function homeCategories(config) {
  const items = config?.nav?.items;
  // Vendor curated a menu → honour it EXACTLY, including "none on home" (returns [] →
  // no categories shown). Only a store that never curated falls back to all categories.
  if (Array.isArray(items) && items.length) {
    return items.filter((i) => i && i.category && i.on_home !== false).map((i) => i.category);
  }
  return config?.categories || [];
}
