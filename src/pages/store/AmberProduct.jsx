// Amber's product page. Data, cart and checkout logic stay in StoreProductPage.
import React from "react";
import { Link } from "react-router-dom";
import { Heart, Play } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useWishlist } from "../../context/WishlistContext";
import { inr } from "../../lib/money";
import { withStore } from "../../lib/tenant";
import ProductExtras from "../../components/store/ProductExtras";
import { AmberCard } from "../../components/store/AmberParts";
import { MeridianTicker, HappyCustomers, Scroller, keyOf } from "../../components/store/MeridianParts";
import { RecentlyViewed } from "./MeridianProduct";

export default function AmberProduct({
  product, images, similar, parentCat, parentLabel, subCat, activeImg, setActiveImg, size, setSize, qty, setQty,
  isSized, needsSize, added, boxPicker, onAdd, onBuy, onRequestSize,
}) {
  const { config } = useStore();
  const wl = useWishlist();
  const saved = wl?.has(product.dbName, product.productId);
  const pp = config?.product_page?.prepaid, co = config?.checkout || {};
  const prepaid = pp?.enabled ? Number(pp.amount) || 0 : Number(co.prepaid_discount) || 0;
  const offers = [
    prepaid > 0 && { t: `Flat ${inr(prepaid)} off`, d: "On prepaid orders", c: "Applied at checkout" },
    co.methods?.includes("cod") && { t: "Cash on delivery", d: "Pay when it arrives", c: "Choose at checkout" },
  ].filter(Boolean);
  const media = [...images.map((src) => ({ src })), ...(product.videoUrl ? [{ src: product.videoUrl, video: true }] : [])];
  const cur = media[activeImg] || media[0];
  const specs = [["Brand", product.productBrand], ["Collection", product.subBrand], ["Category", product.catName || parentLabel], ["Availability", product.inStock ? "In stock" : "Out of stock"]].filter(([, x]) => x);
  // no size picked yet → the buttons lead to the sizes instead of being dead
  const pick = (fn) => () => (needsSize && !size ? document.querySelector(".a-sizes").scrollIntoView({ behavior: "smooth", block: "center" }) : fn());
  const addLabel = !product.inStock ? "Out of stock" : added ? "Added to cart" : "Add to cart";

  return (
    <div className="a-product">
      <div className="a-product-top">
        <div className="a-gallery">
          <div className="a-gallery-main">
            {cur && (cur.video ? <video key={cur.src} src={cur.src} poster={product.thumbnail} controls autoPlay muted loop playsInline /> : <img src={cur.src} alt={product.productName} referrerPolicy="no-referrer" />)}
            {wl && <button type="button" className={`a-heart a-heart--lg${saved ? " on" : ""}`} aria-pressed={!!saved} aria-label={saved ? "Remove from wishlist" : "Add to wishlist"} onClick={() => wl.toggle(product)}><Heart size={21} strokeWidth={1.4} /></button>}
          </div>
          {media.length > 1 && (
            <div className="a-thumbs">
              {media.map((m, i) => <button key={m.src + i} type="button" aria-label={m.video ? "Play video" : `Photo ${i + 1}`} aria-current={i === activeImg} onClick={() => setActiveImg(i)}><img src={m.video ? product.thumbnail : m.src} alt="" referrerPolicy="no-referrer" />{m.video && <Play size={22} fill="currentColor" />}</button>)}
            </div>
          )}
        </div>

        <div className="a-info">
          <nav className="a-pills" aria-label="Breadcrumb">
            {parentCat && <Link to={withStore(`/c/${encodeURIComponent(parentCat)}`)}>{parentLabel}</Link>}
            {parentCat && subCat && <Link to={withStore(`/c/${encodeURIComponent(parentCat)}?cat=${encodeURIComponent(subCat)}`)}>{subCat}</Link>}
          </nav>
          <h1>{product.productName}</h1>
          {product.productBrand && <div className="a-info-brand">{product.productBrand}</div>}
          <div className="a-price a-price--lg"><b>{inr(product.price)}</b>{product.mrp > product.price && <><del>{inr(product.mrp)}</del><em>Save {inr(product.mrp - product.price)}</em></>}</div>

          {isSized && product.sizes?.length > 0 && (
            <div className="a-sizes">
              <span>Size{needsSize && !size ? " — please select" : ""}</span>
              <div>{product.sizes.map((s) => <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)}>{s}</button>)}</div>
              {config?.whatsapp && <button type="button" className="a-link" onClick={onRequestSize}>Can't find your size? Ask us on WhatsApp</button>}
            </div>
          )}

          {boxPicker}

          <div className="a-buy">
            <div className="a-qty">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty((n) => Math.max(1, n - 1))}>−</button>
              <span aria-live="polite">{qty}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQty((n) => n + 1)}>+</button>
            </div>
            <button type="button" className="amb-btn" disabled={!product.inStock} onClick={pick(onAdd)}>{addLabel}</button>
            <button type="button" className="amb-btn amb-btn--gold" disabled={!product.inStock} onClick={pick(onBuy)}>Buy now</button>
          </div>

          {offers.length > 0 && <div className="a-tickets">{offers.map((o) => <div key={o.t}><b>{o.t}</b><span>{o.d}</span><small>{o.c}</small></div>)}</div>}

          <ProductExtras config={config} product={product} />
          <details className="a-details" open>
            <summary>Details</summary>
            <dl>{specs.map(([k, x]) => <React.Fragment key={k}><dt>{k}</dt><dd>{x}</dd></React.Fragment>)}</dl>
            {product.productShortDescription?.trim() && <p>{product.productShortDescription.trim()}</p>}
          </details>
        </div>
      </div>

      <MeridianTicker />
      {similar?.length > 0 && (
        <section className="a-sec">
          <div className="a-wrap a-head"><h2>{product.inStock ? "Similar products" : "In-stock alternatives"}</h2></div>
          <Scroller className="a-rail" label="similar products">{similar.map((p) => <AmberCard key={keyOf(p)} product={p} />)}</Scroller>
        </section>
      )}
      <HappyCustomers title="From our loved ones" />
      <RecentlyViewed product={product} Card={AmberCard} head={<div className="a-wrap a-head"><h2>Recently viewed</h2></div>} className="a-rail" />

      <div className="a-sticky">
        {prepaid > 0 && <p>Save {inr(prepaid)} on prepaid orders</p>}
        <div>
          <button type="button" className="amb-btn amb-btn--gold" disabled={!product.inStock} onClick={pick(onAdd)}>{needsSize && !size ? "Select a size" : addLabel}</button>
          <button type="button" className="amb-btn" disabled={!product.inStock} onClick={pick(onBuy)}>Buy now</button>
        </div>
      </div>
    </div>
  );
}
