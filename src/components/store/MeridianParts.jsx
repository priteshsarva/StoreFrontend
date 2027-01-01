// Shared pieces of the "Meridian" layout. Unlike the other layouts (homepage only),
// Meridian restyles the WHOLE store: App puts class "mrd" + meridianVars() on the
// shell, so every shared page (cart, checkout, account, policies…) inherits its
// palette and font, and the header / footer / cards / listing / product page each
// have a Meridian version (see storeLayouts.js). Styles: meridian.css.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Menu, Search, ShoppingBag, Truck, Recycle, ShieldCheck, Mail, Phone, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useStore, paletteMode } from "../../context/StoreContext";
import { useWishlist } from "../../context/WishlistContext";
import { inr } from "../../lib/money";
import { withStore } from "../../lib/tenant";
import WhatsAppPromoBar from "./WhatsAppPromoBar";
import { observeImpression } from "../../lib/track";
import "./meridian.css";

export const keyOf = (p) => `${p.dbName}-${p.productId}`;
export const pdp = (p) => withStore(`/p/${p.dbName}/${p.productId}`);

// The layout's own black / white / light-grey palette, replaced slot by slot by the
// vendor's colours when they chose "My brand palette" (StoreContext put those on :root).
export function meridianVars(theme) {
  const brand = !!theme?.primary && paletteMode(theme) !== "default";
  return {
    ...(!(brand && theme.background) && {
      "--color-paper": "#ffffff", "--color-ink": "#111111", "--color-ink-soft": "#4a4a4a", "--color-muted": "#757575",
      "--color-panel": "#f1f1f1", "--color-line": "#e6e6e6", "--color-line-strong": "#d5d5d5",
      "--store-bg": "#ffffff", "--store-on-bg": "#111111", "--m-soft": "#fbfaf8",
    }),
    ...(!brand && { "--store-primary": "#0a0a0a", "--store-on-primary": "#ffffff", "--m-slate": "#3b4252", "--m-on-slate": "#f6f3ee" }),
  };
}

export const customerPhotos = (config) =>
  (Array.isArray(config?.reviews) ? config.reviews : []).map((s) => String(s || "").trim()).filter(Boolean);

// Scrolling ticker. Use "|" in the announcement for several messages; offers that
// are really switched on at checkout are added automatically — nothing is invented.
export function offerMessages(config) {
  const co = config?.checkout || {};
  return [
    ...String(config?.announcement || "").split("|").map((s) => s.trim()),
    co.prepaid_discount > 0 && `Prepaid orders: flat ${inr(co.prepaid_discount)} off`,
    co.methods?.includes("cod") && "Cash on delivery available",
  ].filter(Boolean);
}

export function MeridianTicker() {
  const { config } = useStore();
  const msgs = offerMessages(config);
  if (!msgs.length) return null;
  const half = Array.from({ length: Math.ceil(10 / msgs.length) }, () => msgs).flat(); // wide enough for any screen
  return (
    <div className="m-ticker" role="note" aria-label={msgs.join(". ")}>
      <div className="m-ticker-track" aria-hidden="true" style={{ animationDuration: `${half.length * 5}s` }}>
        {[...half, ...half].map((t, i) => <span key={i}>{t}</span>)}
      </div>
    </div>
  );
}

export function MeridianHeader({ logo, navLinks, customer, count, total, onMenu, onSearch }) {
  const { config } = useStore();
  return (
    <>
      <MeridianTicker />
      <header className="m-header">
        <div className="m-wrap m-header-main">
          <div className="m-header-side">
            <button type="button" className="md:hidden" onClick={onMenu} aria-label="Open menu"><Menu size={24} /></button>
            <button type="button" onClick={onSearch} aria-label="Search"><Search size={19} /></button>
          </div>
          <Link to={withStore("/")} aria-label={`${config?.store_name || "Store"} home`}>{logo}</Link>
          <div className="m-header-side justify-end">
            <Link to={withStore("/account")} className="m-login hidden md:block">{customer ? (customer.name || "My account") : "Login / Register"}</Link>
            <Link to={withStore("/cart")} className="m-cart" aria-label={`Cart, ${count} items`}>
              <span className="hidden md:inline">Cart / {inr(total)}</span><ShoppingBag size={16} />
              {count > 0 && <b>{count}</b>}
            </Link>
          </div>
        </div>
        <nav className="m-wrap m-nav" aria-label="Main">{navLinks}</nav>
      </header>
      <WhatsAppPromoBar preferCommunity />
    </>
  );
}

export function LineTitle({ children, sub, strong }) {
  return (
    <div className="m-head">
      <h2 className={strong ? "m-title m-title--strong" : "m-title"}><i /><span>{children}</span><i /></h2>
      {sub && <p className="m-sub">{sub}</p>}
    </div>
  );
}

// Swipeable row with prev / next buttons (buttons are desktop only, like the reference).
export function Scroller({ children, className = "", label }) {
  const ref = useRef(null);
  const [more, setMore] = useState([false, false]); // something left to see: before, after
  const sync = () => {
    const e = ref.current;
    if (e) setMore([e.scrollLeft > 4, e.scrollLeft + e.clientWidth < e.scrollWidth - 4]);
  };
  useEffect(() => {
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [children]);
  const go = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="m-scroller">
      <button type="button" className="m-arr m-arr--prev" hidden={!more[0]} aria-label={`Previous ${label}`} onClick={() => go(-1)}><ChevronLeft size={20} /></button>
      <div ref={ref} onScroll={sync} className={`m-track ${className}`}>{children}</div>
      <button type="button" className="m-arr m-arr--next" hidden={!more[1]} aria-label={`Next ${label}`} onClick={() => go(1)}><ChevronRight size={20} /></button>
    </div>
  );
}

export function MeridianCard({ product: p }) {
  const wl = useWishlist();
  const ref = useRef(null);
  useEffect(
    () => observeImpression(ref.current, { product_id: p.productId, db_name: p.dbName, name: p.productName }),
    [p.productId, p.dbName] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const saved = wl?.has(p.dbName, p.productId);
  const sizes = p.dbName === "shoes" && Array.isArray(p.sizes) ? p.sizes : [];
  return (
    <Link ref={ref} to={pdp(p)} target="_blank" rel="noopener noreferrer" className={`m-card${p.inStock ? "" : " m-card--out"}`} data-track={`product:${p.productName || p.productId}`}>
      <div className="m-card-img">
        {p.thumbnail && <img src={p.thumbnail} alt={p.productName} loading="lazy" />}
        {!p.inStock && <span className="m-card-sold">Sold out</span>}
        {wl && (
          <button type="button" className={`m-heart${saved ? " on" : ""}`} aria-pressed={!!saved} aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); wl.toggle(p); }}>
            <Heart size={17} />
          </button>
        )}
      </div>
      <div className="m-card-text">
        <h3>{p.productName}</h3>
        <div className="m-price">{p.mrp > p.price && <del>{inr(p.mrp)}</del>}<b>{inr(p.price)}</b></div>
        {sizes.length > 0 && <div className="m-sizes">Sizes {sizes.slice(0, 8).join(", ")}</div>}
      </div>
    </Link>
  );
}

// The vendor's own customer screenshots (portal → Homepage content → reviews).
// Renders nothing when there are none. grid = the full /happy-customers page.
export function HappyCustomers({ grid, title = "Happy Customers" }) {
  const { config } = useStore();
  const all = customerPhotos(config);
  const [open, setOpen] = useState(null);
  const dlg = useRef(null);
  useEffect(() => { if (open !== null) dlg.current?.showModal?.(); }, [open]);
  if (!all.length) return null;
  const tiles = (grid ? all : all.slice(0, 15)).map((src, i) => (
    <button key={src + i} type="button" className="m-shot" aria-label={`Open customer photo ${i + 1}`} onClick={() => setOpen(i)}>
      <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" />
    </button>
  ));
  const step = (d) => setOpen((i) => (i + d + all.length) % all.length);
  return (
    <section className="m-happy">
      <div className="m-happy-in">
        <div className="m-happy-head">{grid ? <h1>{title}</h1> : <h2>{title}</h2>}<p>Photos and chats from our customers</p></div>
        {grid ? <div className="m-shots-grid">{tiles}</div> : <Scroller className="m-track--shots" label="customer photos">{tiles}</Scroller>}
        {!grid && <div className="text-center mt-3"><Link to={withStore("/happy-customers")} className="m-pill m-pill--slate">See all happy customers</Link></div>}
      </div>
      {open !== null && (
        <dialog ref={dlg} className="m-lightbox" aria-label="Customer photo" onClose={() => setOpen(null)}
          onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
          <img src={all[open]} alt={`Customer photo ${open + 1} of ${all.length}`} referrerPolicy="no-referrer" />
          <button type="button" style={{ top: 14, right: 14 }} aria-label="Close" onClick={() => dlg.current.close()}><X size={22} /></button>
          {all.length > 1 && <>
            <button type="button" style={{ left: 10, top: "50%" }} aria-label="Previous photo" onClick={() => step(-1)}><ChevronLeft size={24} /></button>
            <button type="button" style={{ right: 10, top: "50%" }} aria-label="Next photo" onClick={() => step(1)}><ChevronRight size={24} /></button>
          </>}
        </dialog>
      )}
    </section>
  );
}

export function MeridianFooter() {
  const { config } = useStore();
  if (!config) return null;
  const a = config.address || {}, s = config.social_urls || {};
  const address = [a.line1, a.city, a.state, a.pincode].filter(Boolean).join(", ");
  const tel = config.phone && `tel:${config.phone.replace(/\s+/g, "")}`;
  const methods = config.checkout?.methods || [];
  const online = methods.some((m) => m !== "cod");
  const gateway = config.payment?.flow === "gateway";
  const pays = [online && config.payment?.flow !== "whatsapp" && "UPI", online && gateway && "Cards", online && gateway && "Net banking", methods.includes("cod") && "Cash on delivery"].filter(Boolean);
  const socials = ["instagram", "facebook", "youtube", "twitter", "community"].filter((k) => s[k]);
  const col = (title, links) => (
    <div>
      <h4>{title}</h4>
      <ul>{links.map(([to, label]) => <li key={to}><Link to={withStore(to)}>{label}</Link></li>)}</ul>
    </div>
  );
  return (
    <footer className="m-footer">
      <div className="m-service">
        <Link to={withStore("/policy/shipping")}><Truck size={52} strokeWidth={1.7} />Shipping &amp; delivery</Link>
        <Link to={withStore("/policy/returns")}><Recycle size={52} strokeWidth={1.7} />Returns &amp; exchange</Link>
        <Link to={withStore("/policy/privacy")}><ShieldCheck size={52} strokeWidth={1.7} />Secure checkout</Link>
      </div>
      <div className="m-foot-cols">
        <div>
          {config.logo_url ? <img src={config.logo_url} alt={config.store_name} className="m-foot-logo" /> : <div className="m-foot-name">{config.store_name}</div>}
          <p><b>Trade Name: {config.store_name}</b></p>
          {config.phone && <p><b>Phone Number: <a href={tel}>{config.phone}</a></b></p>}
          {config.email && <p><b>Email: <a href={`mailto:${config.email}`}>{config.email}</a></b></p>}
          {address && <p>{address}</p>}
          <div className="m-foot-btns">
            {config.email && <a href={`mailto:${config.email}`}><Mail size={14} /> E-mail</a>}
            {tel && <a href={tel}><Phone size={14} /> Call us</a>}
          </div>
        </div>
        {col("Customer service", [["/policy/shipping", "Shipping Policy"], ["/policy/returns", "Refund and Returns Policy"], ["/faq", "FAQ"], ...(customerPhotos(config).length ? [["/happy-customers", "Happy Customers"]] : [])])}
        {col("Legal", [["/policy/privacy", "Privacy Policy"], ["/policy/terms", "Terms of Service"]])}
      </div>
      <div className="m-bar">
        {pays.length > 0 && <div className="m-pays">{pays.map((p) => <span key={p}>{p}</span>)}</div>}
        {socials.length > 0 && <div className="m-socials">{socials.map((k) => <a key={k} href={s[k]} target="_blank" rel="noreferrer">{k}</a>)}</div>}
        <div>Copyright {new Date().getFullYear()} © <b>{config.store_name}</b></div>
        {config.powered_by !== false && <a href="https://authnic.co.in" target="_blank" rel="noopener noreferrer" className="m-credit">Powered by Authnic</a>}
      </div>
    </footer>
  );
}
