// "Amber" home: cinematic hero → best sellers with category tabs → categories →
// product videos → brand campaign → brands → brand edit → styles → new arrivals →
// service row → customer photos → brand names → the store's story. Every section is
// built from the vendor's own settings and products, and hides itself without data.
import React, { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Truck, RefreshCw, ShieldCheck } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { withStore, homeCategories, homeTiles, mixGroups, isHiddenCategory } from "../../lib/tenant";
import { videoEmbed } from "../../lib/videoEmbed";
import { useCategoryFilter } from "../../lib/useCategoryFilter";
import { useHomeFeed, useHomeBrands, homeSubcats, useSlides } from "../../lib/homeFeed";
import { inr } from "../../lib/money";
import { AmberCard, Stage, catLabel } from "../../components/store/AmberParts";
import { Scroller, HappyCustomers, keyOf, pdp } from "../../components/store/MeridianParts";

function Hero({ slides }) {
  const { cur, go, pause } = useSlides(slides.length, 6500);
  return (
    <section className="a-hero" aria-label="Featured" {...pause}>
      {slides.map((s, i) => (
        <div key={s.key} className={`a-slide${i === cur ? " on" : ""}`} inert={i !== cur}>
          <Stage img={s.shot}>
            {s.image && <img src={s.image} alt="" className="a-cover" referrerPolicy="no-referrer" />}
            {s.video?.kind === "file" && <video autoPlay loop muted playsInline poster={s.image || undefined} className="a-cover"><source src={s.video.src} /></video>}
            {s.video?.kind === "embed" && <iframe src={s.video.src} title="" aria-hidden="true" tabIndex={-1} allow="autoplay; encrypted-media" className="m-slide-embed" />}
          </Stage>
          <div className="a-wrap a-hero-text">
            {s.eyebrow && <span>{s.eyebrow}</span>}
            {s.title && (i === 0 ? <h1>{s.title}</h1> : <h2>{s.title}</h2>)}
            {s.sub && <p>{s.sub}</p>}
            <Link to={s.to} className="a-cta">{s.cta}</Link>
          </div>
        </div>
      ))}
      {slides.length > 1 && (
        <>
          <button type="button" className="a-arrow" style={{ left: "6.5%" }} aria-label="Previous slide" onClick={() => go(cur - 1)}><ChevronLeft size={22} /></button>
          <button type="button" className="a-arrow" style={{ right: "6.5%" }} aria-label="Next slide" onClick={() => go(cur + 1)}><ChevronRight size={22} /></button>
          <div className="a-dots">{slides.map((s, i) => <button key={s.key} type="button" aria-label={`Slide ${i + 1}`} aria-current={i === cur} onClick={() => go(i)} />)}</div>
        </>
      )}
    </section>
  );
}

// A product's own video, playing only while it is on screen.
function Reel({ p }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.6 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <Link to={pdp(p)} target="_blank" rel="noopener noreferrer" className="a-reel">
      <video ref={ref} src={p.videoUrl} poster={p.thumbnail} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
      <span className="a-reel-chip"><img src={p.thumbnail} alt="" loading="lazy" /><span><b>{p.productName}</b>{inr(p.price)}</span></span>
    </Link>
  );
}

const Rail = ({ title, more, items, head }) => items.length > 0 && (
  <section className="a-sec">
    <div className="a-wrap"><div className="a-head"><h2>{title}</h2>{more && <Link to={more} className="a-more">View more</Link>}</div>{head}</div>
    <Scroller className="a-rail" label={title}>{items.map((p) => <AmberCard key={keyOf(p)} product={p} />)}</Scroller>
  </section>
);

export default function AmberHome() {
  const { config } = useStore();
  const { selected, setSelected, cats, multi } = useCategoryFilter(config);
  const feed = useHomeFeed(cats);
  const { groups, counts } = feed;
  const brands = useHomeBrands(config, feed, selected);
  const hero = config?.hero || {};
  const shopAll = withStore(hero.cta_link || "/c/all");

  const v = useMemo(() => {
    const gs = groups || [], flat = mixGroups(gs), used = new Set(), shown = new Set();
    const take = (n, ok = () => true) => {
      const out = [];
      for (const p of flat) { if (out.length >= n) break; if (!used.has(keyOf(p)) && ok(p)) { used.add(keyOf(p)); out.push(p); } }
      return out;
    };
    // decorative photos (hero, tiles, campaign) never repeat each other
    const photo = (items) => { const p = items.find((x) => x.thumbnail && !shown.has(x.thumbnail)); if (p) shown.add(p.thumbnail); return p; };
    // only brand names the catalogue recognises — scraped product titles stay out
    const known = (p) => !!counts[p.dbName]?.[String(p.productBrand || "").trim().toLowerCase()];
    const names = (items) => [...new Set(items.filter(known).map((p) => p.productBrand))].slice(0, 3).join(", ");

    const video = videoEmbed(hero.video_url);
    const slides = video || hero.image_url ? [{ key: "own", video, image: hero.image_url, title: hero.title, sub: hero.subtitle, to: shopAll, cta: hero.cta_text || "Shop now" }] : [];
    for (const g of gs.filter((g) => !isHiddenCategory(g.cat))) {
      const p = slides.length < 3 && photo(g.items);
      if (p) slides.push({ key: g.cat, shot: p.thumbnail, eyebrow: "The world of", title: catLabel(config, g.cat), sub: names(g.items), to: withStore(`/c/${encodeURIComponent(g.cat)}`), cta: "Shop now" });
    }
    if (slides.length && !slides[0].image && !slides[0].video && hero.title) Object.assign(slides[0], { eyebrow: "", title: hero.title, sub: hero.subtitle || slides[0].sub });
    for (const p of flat) { // one-category stores: fill the slider with brands
      if (slides.length >= 3) break;
      if (!known(p) || !p.thumbnail || shown.has(p.thumbnail) || slides.some((s) => s.title === p.productBrand)) continue;
      shown.add(p.thumbnail);
      slides.push({ key: keyOf(p), shot: p.thumbnail, eyebrow: "Discover", title: p.productBrand, sub: p.productName, to: pdp(p), cta: "Shop now" });
    }

    const subs = homeSubcats(gs);
    const tile = (s) => { const p = photo(s.items); return p && { key: s.key, label: s.label, to: s.to, img: p.thumbnail }; };
    let tiles = homeTiles(config, gs.map((g) => ({ cat: g.cat, img: photo(g.items)?.thumbnail })).filter((t) => t.img), 4);
    let styles = subs.slice(0, 8).map(tile).filter(Boolean);
    if (tiles.length < 2) { tiles = styles.slice(0, 4); styles = []; } // one category → lead with its sub-categories

    const best = take(10);
    // the brand with the most unseen products gets its own campaign + rail
    const byBrand = new Map();
    for (const p of flat) if (known(p) && !used.has(keyOf(p))) byBrand.set(p.productBrand, [...(byBrand.get(p.productBrand) || []), p]);
    const [brand, own = []] = [...byBrand].sort((a, b) => b[1].length - a[1].length)[0] || [];
    const campaign = own.length >= 4 ? { brand, img: photo(own)?.thumbnail, to: withStore(`/c/${encodeURIComponent(own[0].dbName)}?brand=${encodeURIComponent(brand)}`) } : null;
    const edit = campaign ? take(10, (p) => p.productBrand === brand) : [];
    const reels = flat.filter((p) => p.videoUrl && p.thumbnail).slice(-10);
    return { slides, tiles, styles, best, campaign, edit, reels, fresh: take(12) };
  }, [groups, counts, config]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!groups) return <div className="a-hero" />; // same dark stage, so the header does not flip colours
  const tabs = multi && (
    <div className="a-tabs" role="group" aria-label="Filter by category">
      {[null, ...homeCategories(config)].map((c) => <button key={c || "all"} type="button" aria-pressed={selected === c} onClick={() => setSelected(c)}>{c ? catLabel(config, c) : "All"}</button>)}
    </div>
  );

  return (
    <div>
      {v.slides.length > 0 && <Hero slides={v.slides} />}
      <Rail title="Our bestsellers" more={shopAll} items={v.best} head={tabs} />

      {v.tiles.length > 1 && (
        <section className="a-wrap a-sec">
          <h2 className="sr-only">Shop by category</h2>
          <div className="a-tiles" style={{ "--n": v.tiles.length }}>
            {v.tiles.map((t) => <Link key={t.key} to={t.to} className="a-tile"><span><img src={t.img} alt="" loading="lazy" /></span>{t.label}</Link>)}
          </div>
        </section>
      )}

      {v.reels.length >= 4 && (
        <section className="a-sec">
          <div className="a-wrap a-head"><h2>See them in motion</h2></div>
          <Scroller className="a-rail a-rail--reels" label="product videos">{v.reels.map((p) => <Reel key={keyOf(p)} p={p} />)}</Scroller>
        </section>
      )}

      {v.campaign && (
        <Link to={v.campaign.to} className="a-campaign">
          <Stage img={v.campaign.img} />
          <span className="a-wrap a-campaign-text"><span>Discover</span><strong>{v.campaign.brand}</strong><em>The signature selection</em><span className="a-campaign-cta">Shop now</span></span>
        </Link>
      )}

      {brands.length >= 4 && (
        <section className="a-wrap a-sec">
          <div className="a-head"><h2>Shop by brand</h2></div>
          <Scroller className="a-four" label="brands">
            {brands.map((b) => <Link key={b.to} to={b.to} className="a-brand"><span><img src={b.img} alt="" loading="lazy" /></span><b>{b.label}</b>{b.count > 0 && <small>{b.count.toLocaleString("en-IN")} products</small>}</Link>)}
          </Scroller>
        </section>
      )}

      {v.campaign && <Rail title={`The ${v.campaign.brand} edit`} more={v.campaign.to} items={v.edit} />}

      {v.styles.length >= 3 && (
        <section className="a-wrap a-sec">
          <div className="a-head"><h2>Shop by style</h2></div>
          <Scroller className="a-four" label="styles">
            {v.styles.map((t) => <Link key={t.key} to={t.to} className="a-brand a-brand--photo"><span><img src={t.img} alt="" loading="lazy" /></span><b>{t.label}</b></Link>)}
          </Scroller>
        </section>
      )}

      <Rail title="New arrivals" more={withStore("/c/all?sort=newest")} items={v.fresh} />

      <div className="a-wrap a-usp">
        <Link to={withStore("/policy/shipping")}><Truck strokeWidth={0.9} />Shipping &amp; delivery</Link>
        <Link to={withStore("/policy/returns")}><RefreshCw strokeWidth={0.9} />Returns &amp; exchange</Link>
        <Link to={withStore("/policy/privacy")}><ShieldCheck strokeWidth={0.9} />Secure checkout</Link>
      </div>

      <HappyCustomers title="From our loved ones" />

      {brands.length >= 5 && (
        <section className="a-sec">
          <div className="a-wrap a-head"><h2>Brands in our collection</h2></div>
          <div className="amb-marquee" aria-hidden="true"><div style={{ animationDuration: `${brands.length * 4}s` }}>{[...brands, ...brands].map((b, i) => <span key={i}>{b.label}</span>)}</div></div>
        </section>
      )}

      {config?.about && <section className="a-wrap a-sec a-story"><h2>Our story</h2><p>{config.about}</p></section>}
    </div>
  );
}
