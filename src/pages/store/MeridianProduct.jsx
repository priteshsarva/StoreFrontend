// Meridian's product page. Data, cart and checkout logic stay in StoreProductPage;
// this only draws it. Optional blocks follow the vendor's product-page switches.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Check } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useWishlist } from "../../context/WishlistContext";
import { inr } from "../../lib/money";
import { withStore } from "../../lib/tenant";
import ProductExtras from "../../components/store/ProductExtras";
import { MeridianCard, HappyCustomers, Scroller, keyOf } from "../../components/store/MeridianParts";

// Last products this shopper opened in this store (kept in their browser only).
export function RecentlyViewed({ product, Card = MeridianCard, head = <h2 className="m-left-title">Recently viewed</h2>, className = "m-track--four" }) {
  const { slug } = useStore();
  const [items, setItems] = useState([]);
  useEffect(() => {
    const k = `spp_recent:${slug}`;
    let old = [];
    try { old = JSON.parse(localStorage.getItem(k)) || []; } catch { /* blocked or corrupt → start empty */ }
    old = old.filter((p) => p && keyOf(p) !== keyOf(product));
    setItems(old);
    const { dbName, productId, productName, thumbnail, price, mrp, inStock } = product;
    try { localStorage.setItem(k, JSON.stringify([{ dbName, productId, productName, thumbnail, price, mrp, inStock }, ...old].slice(0, 12))); } catch { /* storage blocked */ }
  }, [slug, product.dbName, product.productId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!items.length) return null;
  return <section className="m-sec">{head}<Scroller className={className} label="recently viewed">{items.map((p) => <Card key={keyOf(p)} product={p} />)}</Scroller></section>;
}

export default function MeridianProduct({
  product, images, similar, parentCat, parentLabel, subCat, activeImg, setActiveImg, size, setSize, qty, setQty,
  isSized, needsSize, canOrder, added, boxPicker, unitPrice, onAdd, onBuy, onRequestSize,
}) {
  const { config } = useStore();
  const wl = useWishlist();
  const saved = wl?.has(product.dbName, product.productId);
  const prepaid = config?.product_page?.prepaid;
  const addLabel = !product.inStock ? "Out of stock" : added ? <><Check size={16} /> Added</> : "Add to cart";

  return (
    <div className="m-wrap m-product">
      <div className="m-product-top">
        <div className="m-gallery">
          <div className="m-gallery-main">
            {images[activeImg] && <img src={images[activeImg]} alt={product.productName} referrerPolicy="no-referrer" />}
            {wl && <button type="button" className={`m-heart m-heart--lg${saved ? " on" : ""}`} aria-pressed={!!saved} aria-label={saved ? "Remove from wishlist" : "Add to wishlist"} onClick={() => wl.toggle(product)}><Heart size={20} /></button>}
          </div>
          {images.length > 1 && (
            <div className="m-thumbs">
              {images.map((src, i) => <button key={src + i} type="button" aria-label={`Photo ${i + 1}`} aria-current={i === activeImg} onClick={() => setActiveImg(i)}><img src={src} alt="" referrerPolicy="no-referrer" /></button>)}
            </div>
          )}
        </div>

        <div className="m-info">
          <nav className="m-crumbs m-crumbs--sm" aria-label="Breadcrumb">
            <Link to={withStore("/")}>Home</Link>
            {parentCat && <> <i>/</i> <Link to={withStore(`/c/${encodeURIComponent(parentCat)}`)}>{parentLabel}</Link></>}
            {parentCat && subCat && <> <i>/</i> <Link to={withStore(`/c/${encodeURIComponent(parentCat)}?cat=${encodeURIComponent(subCat)}`)}>{subCat}</Link></>}
          </nav>
          <h1>{product.productName}</h1>
          <i className="m-rule" />
          <div className="m-price m-price--lg">{product.mrp > product.price && <del>{inr(product.mrp)}</del>}<b>{inr(product.price)}</b></div>

          {prepaid?.enabled && <div className="m-prepaid"><span>₹</span><p><b>Flat {inr(Number(prepaid.amount) || 0)} OFF</b> on prepaid orders</p></div>}

          {isSized && product.sizes?.length > 0 && (
            <div className="my-4">
              <div className="text-[13px] font-bold mb-2">Size {needsSize && !size && <span className="font-normal text-muted">— please select</span>}</div>
              <div className="flex flex-wrap gap-2">{product.sizes.map((s) => <button key={s} type="button" aria-pressed={size === s} className={`m-size${size === s ? " on" : ""}`} onClick={() => setSize(s)}>{s}</button>)}</div>
            </div>
          )}
          {config?.whatsapp && isSized && <button type="button" onClick={onRequestSize} className="text-[13px] underline text-ink-soft mb-3 block">Can't find your size? Request it on WhatsApp</button>}

          {boxPicker}

          <div className="m-buy">
            <div className="m-qty">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty((n) => Math.max(1, n - 1))}>−</button>
              <span aria-live="polite">{qty}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQty((n) => n + 1)}>+</button>
            </div>
            <button type="button" className="m-btn" disabled={!canOrder} onClick={onAdd}>{addLabel}</button>
          </div>
          <button type="button" className="m-btn m-buynow" disabled={!canOrder} onClick={onBuy}>Buy now</button>

          {product.productShortDescription?.trim() && (
            <details className="m-details"><summary>Product details</summary><p>{product.productShortDescription.trim()}</p></details>
          )}
          <ProductExtras config={config} product={product} />
        </div>
      </div>

      <HappyCustomers />

      {similar?.length > 0 && (
        <section className="m-sec">
          <h2 className="m-left-title">{product.inStock ? "Related products" : "In-stock alternatives"}</h2>
          <Scroller className="m-track--four" label="related products">{similar.map((p) => <MeridianCard key={keyOf(p)} product={p} />)}</Scroller>
        </section>
      )}
      <RecentlyViewed product={product} />

      {/* phone: always-visible add to cart, above the tab bar */}
      <div className="m-sticky">
        <div className="min-w-0"><div className="truncate text-[13px] text-ink-soft">{needsSize && !size ? "Select a size" : product.productName}</div><div className="m-price">{product.mrp > unitPrice && <del>{inr(product.mrp)}</del>}<b>{inr(unitPrice)}</b></div></div>
        <button type="button" className="m-pill" disabled={!canOrder} onClick={onAdd}>{addLabel}</button>
      </div>
    </div>
  );
}
