// Shared pieces of "Amber", a whole-store luxury layout (see storeLayouts.js):
// engraved serif headings, cream cards the product rises out of, bronze accents and
// a header that floats over the hero. Styles: amber.css.
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Search, UserRound, ShoppingBag, Menu, Heart, ChevronDown, MessageCircle } from "lucide-react";
import { useStore, paletteMode, brandTextOn, contrastText, luminance } from "../../context/StoreContext";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { inr } from "../../lib/money";
import { withStore, homeCategories } from "../../lib/tenant";
import { observeImpression } from "../../lib/track";
import { useSlides } from "../../lib/homeFeed";
import { pdp, offerMessages, customerPhotos } from "./MeridianParts";
import "./amber.css";

// Black, cream and bronze by default; the vendor's colours when they chose theirs.
export function amberVars(theme) {
  const brand = !!theme?.primary && paletteMode(theme) !== "default";
  const bg = (brand && theme.background) || "#ffffff";
  const dark = contrastText(bg) === "#ffffff";
  return {
    ...(!(brand && theme.background) && {
      "--color-paper": "#ffffff", "--color-ink": "#12100e", "--color-ink-soft": "#4b453f", "--color-muted": "#736b62",
      "--color-panel": "#fdf7ee", "--color-line": "#e9e2d8", "--color-line-strong": "#cfc5b7",
      "--store-bg": "#ffffff", "--store-on-bg": "#12100e",
    }),
    ...(brand
      ? { "--store-on-primary": luminance(theme.primary) > 0.3 ? "#12100e" : "#ffffff", "--a-footer": "color-mix(in srgb, var(--store-primary) 52%, #0d0907)", "--a-accent": "var(--store-primary)", "--a-on-accent": "var(--store-on-primary)", "--a-accent-text": brandTextOn(theme.primary, bg), "--a-deep": "color-mix(in srgb, var(--store-primary) 28%, #0d0907)" }
      : { "--store-primary": "#0b0b0b", "--store-on-primary": "#ffffff", "--a-accent": "#9a6a38", "--a-on-accent": "#ffffff", "--a-accent-text": "#94632f", "--a-deep": "#2a1509" }),
    // white photo backgrounds melt into the cream; on a dark store that would hide the product
    "--a-blend": dark ? "normal" : "multiply",
    "--a-green": dark ? "#7fd491" : "#1c7a2c",
  };
}

export const catLabel = (config, c) =>
  (config?.nav?.items || []).find((i) => i?.category === c)?.label || String(c || "").replace(/^./, (x) => x.toUpperCase());

function Notice() {
  const { config } = useStore();
  const msgs = offerMessages(config);
  const { cur, pause } = useSlides(msgs.length, 4000);
  if (!msgs.length) return null;
  return <div className="a-notice" {...pause}>{msgs.map((m, i) => <span key={m + i} className={i === cur ? "on" : ""} aria-hidden={i !== cur}>{m}</span>)}</div>;
}

export function AmberHeader({ logo, navLinks, customer, count, onMenu, onSearch }) {
  const { config } = useStore();
  const phone = String(config?.whatsapp || "").replace(/[^\d]/g, "");
  const paying = /^\/(checkout|pay)\b/.test(useLocation().pathname); // never cover the form with the chat button
  const [solid, setSolid] = useState(false); // see-through only at the top of a page with a hero (amber.css)
  useEffect(() => {
    const f = () => setSolid(window.scrollY > 40);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <>
      <Notice />
      <header className={`a-header${solid ? " solid" : ""}`}>
        <div className="a-wrap a-header-in">
          <button type="button" className="a-burger" onClick={onMenu} aria-label="Open menu"><Menu size={24} strokeWidth={1.4} /></button>
          <Link to={withStore("/")} className="a-logo" aria-label={`${config?.store_name || "Store"} home`}>{logo}</Link>
          <button type="button" className="a-searchpill" onClick={onSearch}><span>Search for products or brands</span><Search size={18} strokeWidth={1.6} /></button>
          <div className="a-icons">
            <Link to={withStore("/account")} aria-label={customer ? "My account" : "Login or sign up"}><UserRound size={20} strokeWidth={1.4} /></Link>
            <Link to={withStore("/cart")} aria-label={`Cart, ${count} items`}><ShoppingBag size={20} strokeWidth={1.4} />{count > 0 && <b>{count}</b>}</Link>
          </div>
          <nav className="a-nav" aria-label="Main">{navLinks}</nav>
        </div>
      </header>
      {phone && !paying && <a className="a-chat" href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp"><MessageCircle size={24} strokeWidth={1.5} /></a>}
    </>
  );
}

export const Price = ({ p, className = "" }) => (
  <div className={`a-price ${className}`}>
    <b>{inr(p.price)}</b>
    {p.mrp > p.price && <><del>{inr(p.mrp)}</del><em>{Math.round((1 - p.price / p.mrp) * 100)}% Off</em></>}
  </div>
);

export function AmberCard({ product: p }) {
  const wl = useWishlist();
  const { add } = useCart();
  const ref = useRef(null);
  const [added, setAdded] = useState(false);
  useEffect(
    () => observeImpression(ref.current, { product_id: p.productId, db_name: p.dbName, name: p.productName }),
    [p.productId, p.dbName] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const saved = wl?.has(p.dbName, p.productId);
  const needsSize = p.dbName === "shoes" && p.sizes?.length > 0;
  const second = (p.images || []).find((x) => x && x !== p.thumbnail);
  const stop = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
  return (
    <Link ref={ref} to={pdp(p)} target="_blank" rel="noopener noreferrer" className={`a-card${p.inStock ? "" : " a-card--out"}`} data-track={`product:${p.productName || p.productId}`}>
      <div className="a-card-img">
        {p.thumbnail && <img src={p.thumbnail} alt={p.productName} loading="lazy" />}
        {second && <img src={second} alt="" loading="lazy" className="a-card-2nd" />}
      </div>
      {!p.inStock && <span className="a-badge">Sold out</span>}
      {wl && <button type="button" className={`a-heart${saved ? " on" : ""}`} aria-pressed={!!saved} aria-label={saved ? "Remove from wishlist" : "Add to wishlist"} onClick={stop(() => wl.toggle(p))}><Heart size={18} strokeWidth={1.4} /></button>}
      <div className="a-card-text">
        <span className="a-note">{p.productBrand || p.catName || " "}</span>
        <h3>{p.productName}</h3>
        <Price p={p} />
        {needsSize || !p.inStock
          ? <span className="a-add">{p.inStock ? "Select size" : "View product"}</span>
          : <button type="button" className="a-add" onClick={stop(() => { add(p); setAdded(true); setTimeout(() => setAdded(false), 1600); })}>{added ? "Added to cart" : "Add to cart"}</button>}
      </div>
    </Link>
  );
}

// A dark, cinematic stage made from one product photo: the photo itself, blurred, is
// the backdrop, and the sharp one melts into it — so any vendor photo looks composed.
export const Stage = ({ img, children }) => (
  <>
    {img && <><img src={img} alt="" className="a-stage-bg" /><img src={img} alt="" className="a-stage-shot" /></>}
    <div className="a-stage-shade" />
    {children}
  </>
);

function FooterCol({ title, children }) {
  const [open, setOpen] = useState(false); // accordion on phones; always open on desktop
  return (
    <div className={`a-fcol${open ? " open" : ""}`}>
      <h4><button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{title}<ChevronDown size={18} strokeWidth={1.4} /></button></h4>
      <div>{children}</div>
    </div>
  );
}

export function AmberFooter() {
  const { config } = useStore();
  if (!config) return null;
  const a = config.address || {}, s = config.social_urls || {};
  const address = [a.line1, a.city, a.state, a.pincode].filter(Boolean).join(", ");
  const socials = ["instagram", "facebook", "youtube", "twitter", "community"].filter((k) => s[k]);
  const L = ({ to, children }) => <Link to={withStore(to)}>{children}</Link>;
  return (
    <footer className="a-footer">
      <div className="a-wrap">
        <div className="a-fcols">
          <FooterCol title="Shop by category">
            {homeCategories(config).slice(0, 8).map((c) => <L key={c} to={`/c/${encodeURIComponent(c)}`}>{catLabel(config, c)}</L>)}
            <L to="/c/all?sort=newest">New arrivals</L>
          </FooterCol>
          <FooterCol title="Customer service">
            <L to="/account">My orders</L><L to="/policy/shipping">Shipping &amp; delivery</L><L to="/policy/returns">Return &amp; refund policy</L><L to="/faq">FAQ</L>
            {customerPhotos(config).length > 0 && <L to="/happy-customers">Happy customers</L>}
          </FooterCol>
          <FooterCol title="Legal &amp; policies"><L to="/policy/privacy">Privacy policy</L><L to="/policy/terms">Terms &amp; conditions</L></FooterCol>
          {(config.email || config.phone) && (
            <FooterCol title="Contact us">
              {config.email && <a href={`mailto:${config.email}`}>Email: {config.email}</a>}
              {config.phone && <a href={`tel:${config.phone.replace(/\s+/g, "")}`}>Call: {config.phone}</a>}
            </FooterCol>
          )}
        </div>
        <div className="a-fbase">
          <div>
            {config.logo_url ? <img src={config.logo_url} alt={config.store_name} /> : <div className="a-fname">{config.store_name}</div>}
            {socials.length > 0 && <div className="a-social">{socials.map((k) => <a key={k} href={s[k]} target="_blank" rel="noreferrer">{k}</a>)}</div>}
          </div>
          {address && <address>{address}</address>}
        </div>
        <div className="a-copy">
          <span>© {new Date().getFullYear()}, {config.store_name}</span>
          {config.powered_by !== false && <a href="https://authnic.co.in" target="_blank" rel="noopener noreferrer">Powered by Authnic</a>}
        </div>
      </div>
    </footer>
  );
}
