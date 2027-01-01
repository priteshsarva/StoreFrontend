// Product feed shared by the whole-store layouts (Meridian, Amber).
import { useEffect, useMemo, useState } from "react";
import { useStore } from "../context/StoreContext";
import { withStore, isHiddenCategory } from "./tenant";
import { useAutoRefresh } from "./useAutoRefresh";

const lower = (s) => String(s || "").trim().toLowerCase();

// Products per category, plus { category: { brand (lowercase): count } }.
// groups is null until the products are in; the counts are optional extras.
export function useHomeFeed(cats) {
  const { api } = useStore();
  const refresh = useAutoRefresh();
  const [groups, setGroups] = useState(null);
  const [counts, setCounts] = useState({});
  const key = cats.slice(0, 6).join("|");
  useEffect(() => {
    let alive = true;
    const list = key ? key.split("|") : [];
    Promise.all(list.map((c) => api.products({ category: c, limit: 48 }).then((r) => ({ cat: c, items: r.results || [] })).catch(() => ({ cat: c, items: [] }))))
      .then((g) => alive && setGroups(g));
    list.filter((c) => !isHiddenCategory(c)).forEach((c) => api.facets({ category: c })
      .then((f) => alive && setCounts((prev) => ({ ...prev, [c]: Object.fromEntries((f.brands || []).map((b) => [lower(b.name), b.count])) })))
      .catch(() => {}));
    return () => { alive = false; };
  }, [key, refresh]); // eslint-disable-line react-hooks/exhaustive-deps
  return { groups, counts };
}

// Brands: the vendor's own picks; otherwise the biggest brands that have a photo.
// Only clean brand names appear in the facets, so scraped junk never shows.
export function useHomeBrands(config, { groups, counts }, selected) {
  return useMemo(() => {
    const to = (category, brand) => withStore(`/c/${encodeURIComponent(category)}?brand=${encodeURIComponent(brand)}`);
    const picked = (config?.nav?.brands || []).filter((b) => b && b.brand && b.thumbnail && b.on_home !== false && (!selected || b.category === selected))
      .map((b) => ({ label: b.label || b.brand, img: b.thumbnail, to: to(b.category, b.brand), count: counts[b.category]?.[lower(b.brand)] }));
    if (picked.length) return picked.slice(0, 18);
    const found = new Map();
    for (const g of groups || []) for (const p of g.items) {
      const count = counts[g.cat]?.[lower(p.productBrand)];
      const k = lower(p.productBrand);
      if (count && p.thumbnail && !(found.get(k)?.count >= count)) found.set(k, { label: p.productBrand, img: p.thumbnail, to: to(g.cat, p.productBrand), count });
    }
    return [...found.values()].sort((a, b) => b.count - a.count).slice(0, 18);
  }, [config, groups, counts, selected]);
}

// Sub-categories (Men's Watch, Women's Watch…) seen in the feed, biggest first.
export function homeSubcats(groups) {
  const subs = new Map();
  for (const g of groups || []) if (!isHiddenCategory(g.cat)) for (const p of g.items) {
    if (!p.catName || lower(p.catName) === lower(g.cat)) continue;
    const key = `${g.cat}|${p.catName}`;
    if (!subs.has(key)) subs.set(key, { key, label: p.catName, items: [], to: withStore(`/c/${encodeURIComponent(g.cat)}?cat=${encodeURIComponent(p.catName)}`) });
    subs.get(key).items.push(p);
  }
  return [...subs.values()].sort((a, b) => b.items.length - a.items.length);
}

// Auto-advancing slides: pauses on hover / focus and for reduced motion.
export function useSlides(n, ms = 6000) {
  const [at, setAt] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (n < 2 || hold || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setTimeout(() => setAt((i) => (i + 1) % n), ms);
    return () => clearTimeout(t);
  }, [at, n, hold, ms]);
  const pause = { onMouseEnter: () => setHold(true), onMouseLeave: () => setHold(false), onFocus: () => setHold(true), onBlur: () => setHold(false) };
  return { cur: n ? at % n : 0, go: (i) => setAt((i + n) % n), pause };
}
