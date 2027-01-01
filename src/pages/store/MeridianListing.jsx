// Meridian's shop / category / search page: search box + Filter button, scrollable
// category and brand chips, card grid that loads more as you scroll, and a filter
// sheet. All data and URL handling stays in StoreCategoryPage; this only draws it.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { withStore } from "../../lib/tenant";
import { MeridianCard, keyOf } from "../../components/store/MeridianParts";

const Chip = ({ on, ...p }) => (p.to ? <Link {...p} className={`m-chip${on ? " on" : ""}`} /> : <button type="button" aria-pressed={!!on} {...p} className={`m-chip${on ? " on" : ""}`} />);

// Loads the next page as the end comes near. Re-armed by each new page of products,
// so a failed request shows the button instead of retrying forever.
export function useLoadOnScroll({ products, hasMore, loading, loadMore }) {
  const end = useRef(null);
  const now = useRef({});
  now.current = { loading, loadMore };
  useEffect(() => {
    if (!hasMore || !end.current) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || now.current.loading) return;
      io.disconnect();
      now.current.loadMore();
    }, { rootMargin: "500px" });
    io.observe(end.current);
    return () => io.disconnect();
  }, [products, hasMore]);
  return end;
}

// The API has no total, but sub-category counts add up to one when nothing else is
// filtered. 0 = unknown.
export function listTotal({ q, activeCount, subcat, subs, products }) {
  if (q || activeCount !== (subcat ? 1 : 0)) return 0;
  const n = subs.reduce((sum, s) => sum + (!subcat || s.name === subcat ? s.count : 0), 0);
  return n >= products.length ? n : 0;
}

export function FilterSheet({ ref, children }) {
  return (
    <dialog ref={ref} className="m-sheet" aria-label="Filters" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className="m-sheet-in" data-lenis-prevent>
        <div className="m-sheet-head">FILTER <button type="button" aria-label="Close filters" onClick={() => ref.current.close()}><X size={22} /></button></div>
        <div className="m-sheet-body">{children}</div>
        <div className="m-sheet-foot"><button type="button" className="m-btn w-full" onClick={() => ref.current.close()}>Show results</button></div>
      </div>
    </dialog>
  );
}

export default function MeridianListing({
  title, q, isAll, categories, facets, subcat, brandsSel, toggleBrand, patch, products, hasMore, loading, loadMore,
  activeCount, clearAll, sort, sorts, filters,
}) {
  const [term, setTerm] = useState(q);
  useEffect(() => setTerm(q), [q]);
  const sheet = useRef(null);
  const end = useLoadOnScroll({ products, hasMore, loading, loadMore });

  const subs = facets?.subcategories || [];
  const brands = [...(facets?.brands || [])].sort((a, b) => b.count - a.count);
  const topBrands = [...new Set([...brandsSel, ...brands.slice(0, 12).map((b) => b.name)])];
  const total = listTotal({ q, activeCount, subcat, subs, products });
  const openSheet = () => sheet.current?.showModal();

  return (
    <div className="m-wrap m-list">
      <nav className="m-crumbs" aria-label="Breadcrumb"><Link to={withStore("/")}>Home</Link> <i>/</i> <h1>{title}</h1></nav>

      <div className="m-tools">
        <form className="m-search" role="search" onSubmit={(e) => { e.preventDefault(); patch({ q: term.trim() }); }}>
          <Search size={18} />
          <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search products, brands…" aria-label="Search products" />
        </form>
        <button type="button" className="m-filter" onClick={openSheet}>Filter <SlidersHorizontal size={16} />{activeCount > 0 && <b>{activeCount}</b>}</button>
      </div>

      {isAll ? categories.length > 1 && (
        <div className="m-chips">
          <Chip on to={withStore("/c/all")}>All</Chip>
          {categories.map((c) => <Chip key={c.category} to={withStore(`/c/${encodeURIComponent(c.category)}`)}>{c.label}</Chip>)}
        </div>
      ) : subs.length > 0 && (
        <div className="m-chips">
          <Chip on={!subcat} onClick={() => patch({ cat: null, brand: null, sub_brand: null })}>All</Chip>
          {subs.map((s) => <Chip key={s.name} on={subcat === s.name} onClick={() => patch({ cat: subcat === s.name ? null : s.name, brand: null, sub_brand: null })}>{s.name}</Chip>)}
        </div>
      )}
      {brands.length > 0 && (
        <div className="m-chips">
          <Chip on={!brandsSel.length} onClick={() => patch({ brand: null, sub_brand: null })}>All</Chip>
          {topBrands.map((b) => <Chip key={b} on={brandsSel.includes(b)} onClick={() => toggleBrand(b)}>{b}</Chip>)}
          {brands.length > 12 && <Chip onClick={openSheet}>More ›</Chip>}
        </div>
      )}
      <div className="m-meta" aria-live="polite">
        {products.length > 0 && <span>{total ? total.toLocaleString("en-IN") : `${products.length}${hasMore ? "+" : ""}`} products</span>}
        {activeCount > 0 && <button type="button" onClick={clearAll}>Clear all</button>}
      </div>

      {products.length > 0 ? <div className="m-grid">{products.map((p) => <MeridianCard key={keyOf(p)} product={p} />)}</div>
        : !loading && (
          <div className="text-center py-20">
            <p className="text-lg text-ink mb-5">Nothing matches these filters</p>
            <button type="button" onClick={clearAll} className="m-btn">Clear filters</button>
          </div>
        )}
      <div ref={end} className="m-end">
        {loading ? <span className="m-spin" role="status" aria-label="Loading products" /> : hasMore && <button type="button" onClick={loadMore} className="btn btn-outline">Load more</button>}
      </div>

      <FilterSheet ref={sheet}>
        <h4>Sort by</h4>
        <div className="flex flex-wrap gap-2 mb-3">{sorts.map(([v, l]) => <Chip key={v} on={sort === v} onClick={() => patch({ sort: v })}>{l}</Chip>)}</div>
        {filters}
      </FilterSheet>
    </div>
  );
}
