// Amber's category / search page: serif category tabs, a dark title band, style
// thumbnails, filters down the side (bottom sheet on phones) and cards that keep
// loading on scroll. Data and URL handling stay in StoreCategoryPage.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SlidersHorizontal, ArrowDownUp } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { withStore } from "../../lib/tenant";
import { AmberCard, Stage } from "../../components/store/AmberParts";
import { keyOf } from "../../components/store/MeridianParts";
import { FilterSheet, useLoadOnScroll, listTotal } from "./MeridianListing";

export default function AmberListing({
  title, q, isAll, category, categories, facets, subcat, patch, products, hasMore, loading, loadMore, activeCount, clearAll, sort, sorts, filters,
}) {
  const sheet = useRef(null);
  const end = useLoadOnScroll({ products, hasMore, loading, loadMore });
  const { api } = useStore();
  const subs = facets?.subcategories || [];
  const [faces, setFaces] = useState({}); // one product photo per style
  const styles = isAll ? "" : subs.slice(0, 12).map((s) => s.name).join("|");
  useEffect(() => {
    let alive = true;
    if (styles.includes("|")) styles.split("|").forEach((cat) => api.products({ category, cat, limit: 1 })
      .then((r) => alive && r.results?.[0]?.thumbnail && setFaces((f) => ({ ...f, [cat]: r.results[0].thumbnail })))
      .catch(() => {}));
    return () => { alive = false; };
  }, [category, styles]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = useRef(""); // "View all" keeps the first photo seen while filters change
  if (!all.current) all.current = products.find((p) => p.thumbnail)?.thumbnail || "";
  const total = listTotal({ q, activeCount, subcat, subs, products });
  const SortBy = <select value={sort} onChange={(e) => patch({ sort: e.target.value })} aria-label="Sort by">{sorts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;

  return (
    <div className="a-list">
      {categories.length > 1 && (
        <nav className="a-cats" aria-label="Categories">
          <Link to={withStore("/c/all")} aria-current={isAll && !q ? "page" : undefined}>All</Link>
          {categories.map((c) => <Link key={c.category} to={withStore(`/c/${encodeURIComponent(c.category)}`)} aria-current={!isAll && c.category === category ? "page" : undefined}>{c.label}</Link>)}
        </nav>
      )}
      <div className="a-band"><Stage img={products.find((p) => p.thumbnail)?.thumbnail} /><div className="a-wrap"><h1>{title}</h1></div></div>

      <div className="a-wrap">
        {!isAll && subs.length > 1 && (
          <div className="a-styles">
            <h2>Shop by style</h2>
            <div>
              {[{ name: null }, ...subs.slice(0, 12)].map((s) => (
                <button key={s.name || "all"} type="button" aria-pressed={subcat ? subcat === s.name : !s.name} onClick={() => patch({ cat: s.name, brand: null, sub_brand: null })}>
                  <span>{(s.name ? faces[s.name] : all.current) ? <img src={s.name ? faces[s.name] : all.current} alt="" /> : (s.name || "All")[0]}</span>{s.name || "View all"}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="a-cols">
          <aside className="a-side">{filters}</aside>
          <div className="min-w-0">
            <div className="a-meta" aria-live="polite">
              <span>{products.length > 0 && `Showing ${products.length}${total ? ` out of ${total.toLocaleString("en-IN")}` : hasMore ? "+" : ""} products`}</span>
              {SortBy}
            </div>
            {products.length > 0 ? <div className="a-grid">{products.map((p) => <AmberCard key={keyOf(p)} product={p} />)}</div>
              : !loading && <div className="text-center py-24"><p className="a-empty">Nothing matches your selection</p><button type="button" onClick={clearAll} className="amb-btn">Clear filters</button></div>}
            <div ref={end} className="m-end">{loading ? <span className="m-spin" role="status" aria-label="Loading products" /> : hasMore && <button type="button" onClick={loadMore} className="amb-btn amb-btn--line">Load more</button>}</div>
          </div>
        </div>
      </div>

      <div className="a-fbar">
        <button type="button" onClick={() => sheet.current?.showModal()}><SlidersHorizontal size={16} strokeWidth={1.5} /> Filters{activeCount > 0 ? ` (${activeCount})` : ""}</button>
        <label><ArrowDownUp size={16} strokeWidth={1.5} /> Sort by{SortBy}</label>
      </div>
      <FilterSheet ref={sheet}>{filters}</FilterSheet>
    </div>
  );
}
