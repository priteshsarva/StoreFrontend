// "Meridian" home: full-bleed hero slider → shop by brand → categories → campaign
// banner → best sellers → new arrivals → happy customers. Everything comes from the
// vendor's own settings and products; no product repeats down the page.
import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { withStore, homeCategories, homeTiles, mixGroups } from "../../lib/tenant";
import { videoEmbed } from "../../lib/videoEmbed";
import { useCategoryFilter } from "../../lib/useCategoryFilter";
import { useHomeFeed, useHomeBrands, homeSubcats, useSlides } from "../../lib/homeFeed";
import CategoryTabs from "../../components/store/CategoryTabs";
import { LineTitle, Scroller, MeridianCard, HappyCustomers, keyOf, pdp } from "../../components/store/MeridianParts";

function Hero({ hero, slides, shopAll }) {
  const n = slides.length;
  const { cur, go, pause } = useSlides(n);
  return (
    <section className="m-hero" aria-label="Featured" {...pause}>
      {slides.map((s, i) => (
        <div key={s.key} className={`m-slide${i === cur ? " on" : ""}`} inert={i !== cur}>
          {s.product ? (
            <>
              <img src={s.product.thumbnail} alt="" className="m-slide-blur" />
              <img src={s.product.thumbnail} alt={s.product.productName} className="m-slide-shot" />
            </>
          ) : (
            <>
              {s.image && <img src={s.image} alt="" className="m-slide-cover" referrerPolicy="no-referrer" />}
              {s.video?.kind === "file" && <video autoPlay loop muted playsInline poster={s.image || undefined} className="m-slide-cover"><source src={s.video.src} /></video>}
              {s.video?.kind === "embed" && <iframe src={s.video.src} title="" aria-hidden="true" tabIndex={-1} allow="autoplay; encrypted-media" className="m-slide-embed" />}
            </>
          )}
          <div className="m-slide-text">
            {s.title && (i === 0 ? <h1>{s.title}</h1> : <h2>{s.title}</h2>)}
            {s.sub && <p>{s.sub}</p>}
            <Link to={s.to || shopAll} className="m-btn"><ShoppingBag size={16} /> {(!s.product && hero.cta_text) || "Shop now"}</Link>
          </div>
        </div>
      ))}
      {n > 1 && (
        <>
          <button type="button" className="m-hero-arr" style={{ left: 8 }} aria-label="Previous slide" onClick={() => go(cur - 1)}><ChevronLeft size={34} /></button>
          <button type="button" className="m-hero-arr" style={{ right: 8 }} aria-label="Next slide" onClick={() => go(cur + 1)}><ChevronRight size={34} /></button>
          <div className="m-dots">{slides.map((s, i) => <button key={s.key} type="button" aria-label={`Slide ${i + 1}`} aria-current={i === cur} onClick={() => go(i)} />)}</div>
        </>
      )}
    </section>
  );
}

export default function MeridianHome() {
  const { config } = useStore();
  const { selected, setSelected, cats, multi } = useCategoryFilter(config);
  const feed = useHomeFeed(cats);
  const { groups } = feed;
  const allBrands = useHomeBrands(config, feed, selected);

  const hero = config?.hero || {};
  const shopAll = withStore(hero.cta_link || "/c/all");
  // full rows on desktop and phone, unless the vendor picked the brands
  const brands = config?.nav?.brands?.length || allBrands.length < 6 ? allBrands : allBrands.slice(0, allBrands.length - (allBrands.length % 6));

  const { slides, tiles, banner, best, fresh } = useMemo(() => {
    const gs = groups || [], flat = mixGroups(gs), used = new Set();
    const take = (n, photo) => {
      const out = [];
      for (const p of flat) {
        if (out.length >= n) break;
        if (used.has(keyOf(p)) || (photo && !p.thumbnail)) continue;
        used.add(keyOf(p)); out.push(p);
      }
      return out;
    };
    const video = videoEmbed(hero.video_url);
    const own = video || hero.image_url ? [{ key: "own", video, image: hero.image_url, title: hero.title, sub: hero.subtitle }] : [];
    const shots = take(3 - own.length, true).map((p, i) => ({
      key: keyOf(p), product: p, to: pdp(p),
      title: !own.length && i === 0 && hero.title ? hero.title : p.productName,
      sub: !own.length && i === 0 && hero.title ? hero.subtitle : p.productBrand,
    }));

    const photoOf = (items) => { const p = items.find((x) => x.thumbnail && !used.has(keyOf(x))); if (p) used.add(keyOf(p)); return p?.thumbnail; };
    let t = homeTiles(config, gs.map((g) => ({ cat: g.cat, img: photoOf(g.items) })).filter((x) => x.img), 6);
    // Few top-level categories → fill up with sub-categories (Men's Watch, Ladies Watch…)
    if (t.length < 3) {
      const extra = homeSubcats(gs).map((x) => ({ key: x.key, label: x.label, img: photoOf(x.items), to: x.to }))
        .filter((x) => x.img);
      t = (extra.length >= 3 ? extra : [...t, ...extra]).slice(0, 3);
    }
    return { slides: [...own, ...shots], tiles: t, banner: take(1, true)[0], best: take(12), fresh: take(16) };
  }, [groups, config]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!groups) return <div className="min-h-[80vh]" />;

  return (
    <div>
      {slides.length > 0 && <Hero hero={hero} slides={slides} shopAll={shopAll} />}

      {multi && (
        <div className="m-wrap pt-7" style={{ "--cat-fg": "var(--color-ink)", "--cat-line": "var(--color-ink)", "--cat-active-bg": "var(--store-primary)", "--cat-active-fg": "var(--store-on-primary)" }}>
          <CategoryTabs categories={homeCategories(config)} selected={selected} onSelect={setSelected} />
        </div>
      )}

      {brands.length >= 3 && (
        <section className="m-wrap m-brands">
          <LineTitle strong sub="Tap a brand to see everything from it">Shop by brand</LineTitle>
          <div className="m-brand-grid" style={{ "--n": Math.min(brands.length, 6) }}>
            {brands.map((b) => (
              <Link key={b.to} to={b.to} className="m-brand">
                <span className="m-brand-pic"><img src={b.img} alt="" loading="lazy" /></span>
                <span className="m-brand-name">{b.label}</span>
                {b.count > 0 && <span className="m-brand-count">{b.count.toLocaleString("en-IN")} products</span>}
              </Link>
            ))}
          </div>
          <div className="text-center mt-6"><Link to={shopAll} className="m-pill">View all products</Link></div>
        </section>
      )}

      {tiles.length > 0 && (
        <section className="m-wrap m-cats">
          <LineTitle>Browse our categories</LineTitle>
          <div className="m-cat-grid" style={{ "--n": Math.min(tiles.length, 3) }}>
            {tiles.map((t) => <Link key={t.key} to={t.to} className="m-cat"><img src={t.img} alt="" loading="lazy" /><span>{t.label}</span></Link>)}
          </div>
        </section>
      )}

      {banner && (
        <Link to={pdp(banner)} target="_blank" rel="noopener noreferrer" className="m-banner">
          <span className="m-banner-text">
            <strong>{banner.productBrand || config?.store_name}</strong>
            <em>{banner.productName}</em>
            <span className="m-banner-cta">Shop now</span>
          </span>
          <img src={banner.thumbnail} alt="" loading="lazy" />
        </Link>
      )}

      {best.length > 0 && (
        <section className="m-sec">
          <div className="m-wrap"><LineTitle>Our best sellers</LineTitle></div>
          <Scroller className="m-track--cards" label="best sellers">{best.map((p) => <MeridianCard key={keyOf(p)} product={p} />)}</Scroller>
          <div className="text-center mt-5"><Link to={shopAll} className="m-btn m-btn--wide">View all best sellers</Link></div>
        </section>
      )}

      {fresh.length > 0 && (
        <section className="m-wrap m-sec">
          <LineTitle>New arrivals</LineTitle>
          <div className="m-grid">{fresh.map((p) => <MeridianCard key={keyOf(p)} product={p} />)}</div>
          <div className="text-center mt-6"><Link to={withStore("/c/all?sort=newest")} className="m-btn m-btn--wide">View all products</Link></div>
        </section>
      )}

      <HappyCustomers />
    </div>
  );
}
