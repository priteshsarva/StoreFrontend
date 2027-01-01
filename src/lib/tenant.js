import { resolveSlug, isQueryTenantHost } from "./storeApi";

// Where the tenant lives in ?store=<slug> (local dev + shared preview hosts like
// *.netlify.app), a bare href like /p/watches/1 loses it — so a refresh, a
// "copy link address", or open-in-new-tab would land on "no store". Append the
// param to every link target on those hosts so the tenant always survives. On a
// real per-store domain the subdomain carries the tenant — return path untouched.
//
// An owner previewing a layout (?preset= / ?palette=) keeps that preview on every
// link too, because a layout can style more than the homepage.
export function withStore(path) {
  if (typeof window === "undefined") return path;
  const here = new URLSearchParams(window.location.search);
  const extra = new URLSearchParams();
  const slug = isQueryTenantHost() && resolveSlug();
  if (slug) extra.set("store", slug);
  for (const k of ["preset", "palette"]) if (here.get(k)) extra.set(k, here.get(k));
  const qs = extra.toString();
  return qs ? `${path}${path.includes("?") ? "&" : "?"}${qs}` : path;
}

// The layout in effect: ?preset= (preview, never saved) wins over the vendor's choice.
export const activePreset = (config) =>
  new URLSearchParams(window.location.search).get("preset") || config?.preset || null;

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

// Categories whose PRODUCTS feed the home page (rails, grids, the category tabs'
// "All"): everything except the ones the vendor switched "On home" OFF for. Hidden
// dbs (e.g. "jd") stay in the feed unless switched off too. If the vendor turned
// every category off, fall back to all so the home page is never product-less.
export function homeFeedCategories(config) {
  const all = config?.categories || [];
  const off = new Set((config?.nav?.items || []).filter((i) => i && i.on_home === false).map((i) => i.category));
  const on = all.filter((c) => !off.has(c));
  return on.length ? on : all;
}

// Home-page tiles, shared by every layout: the "On home" categories (vendor's menu
// label + thumbnail win over the auto ones) followed by the custom links the vendor
// put "On home" (those need a thumbnail — tiles are image-led). catTiles is the
// layout's own [{ cat, img }] list. Returns [{ key, label, img, to }].
export function homeTiles(config, catTiles, max = 6) {
  const items = config?.nav?.items || [];
  const home = homeCategories(config);
  const cats = (catTiles || []).filter((t) => home.includes(t.cat)).map((t) => {
    const it = items.find((i) => i && i.category === t.cat) || {};
    return { ...t, key: t.cat, label: it.label || t.cat.charAt(0).toUpperCase() + t.cat.slice(1), img: it.thumbnail || t.img, to: withStore(`/c/${encodeURIComponent(t.cat)}`) };
  });
  const links = (config?.nav?.links || []).filter((l) => l && l.label && l.url && l.on_home && l.thumbnail)
    .map((l, i) => ({ key: `link${i}`, label: l.label, img: l.thumbnail, to: /^https?:\/\//i.test(l.url) ? l.url : withStore(l.url) }));
  return [...cats, ...links].slice(0, max);
}
