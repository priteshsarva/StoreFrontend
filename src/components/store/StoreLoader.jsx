// Homepage loading screen: a port of the flshfrm.com intro, with the store's name
// where theirs says "Flashform". Timings and easings are theirs, read out of their
// GSAP timeline; the only addition is step 5 (they never wait for data, we do).
//
//   0.0s  centre word: letters rise one by one, bouncy
//   1.0s  the same word rises at the very top, then (1.1s) the very bottom
//   1.6s  that whole centre column slides to the left edge
//   2.6s  the other words rise in, filling the screen
//   3.6s  …words breathe in and out until the products have loaded, then:
//         every word but the exact-centre one fades, it zooms 100x and vanishes,
//         and the site fades in.
//
// Colours follow the store (see loaderColors). A failed load reloads the page,
// at most MAX_RELOADS times per tab, so a backend that is down can't loop forever.
import React, { useEffect, useRef, useState } from "react";
import { useStore, paletteMode, brandTextOn } from "../../context/StoreContext";
import { homeLoad } from "../../lib/storeApi";

const INTRO_MS = 3600;        // the choreography above always plays in full
const EXIT_MS = 1800;         // others fade .5s, then the centre word zooms 1.3s
const REVEAL_MS = 500;        // site fades in
const FADE_MS = 500;          // quick reveal when data is ready before the intro ends
const FAST_MIN_MS = 900;      // …but let the name form first so it doesn't flash past
const THEME_WAIT_MS = 3000;   // first-ever visit: hold the start until colours are known
const NO_PRODUCTS_MS = 800;   // config ready but nothing requested → nothing to wait for
const IMAGES_MS = 6000;       // products are in; wait at most this long for visible images
const STUCK_MS = 30000;       // no answer at all by now → treat as failed
const RETRY_MS = 1500;
const MAX_RELOADS = 2;
const ROWS = 5;

// The page's own background with the brand colour as text.
const PAPER = "#faf8f5", INK = "#1a1512"; // site-wide defaults, see index.css
// [background, text] of layouts with a built-in palette (used when the vendor picked
// "Layout default" colours). Anything not listed uses the site-wide pair.
const LAYOUT_COLORS = {
  velocity: [PAPER, "#0d0d0d"], // its lime / gold accents are unreadable on paper
  chrono: [PAPER, "#141414"],
  carry: ["#ffffff", "#1F1F1F"],
  drip: ["#ffffff", "#080808"],
  meridian: ["#ffffff", "#0a0a0a"],
  amber: ["#ffffff", "#94632f"],
};
function loaderColors(look) {
  const branded = look?.theme?.primary && paletteMode(look.theme) !== "default";
  const preset = new URLSearchParams(window.location.search).get("preset") || look?.preset;
  const [background, color] = branded
    ? [look.theme.background || PAPER, look.theme.primary]
    : LAYOUT_COLORS[preset] || [PAPER, INK];
  return { background, color: brandTextOn(color, background) };
}

// "aqua-watch" → "Aqua Watch". The slug is known before any request, so the screen
// shows one name from the first frame to the last.
const nameFromSlug = (slug) =>
  String(slug || "Welcome").replace(/[-_]+/g, " ").trim().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

// Width of the name in em, so the columns can be sized to never collide.
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
function widthInEm(text) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return text.length * 0.6;
  ctx.font = `100px ${FONT}`;
  return ctx.measureText(text).width / 100;
}

const reloadKey = (slug) => `spp_loader_reloads:${slug}`;
// → false when we may not reload (limit hit, or storage blocked so we couldn't count)
function tryReload(slug) {
  try {
    const n = Number(sessionStorage.getItem(reloadKey(slug)) || 0);
    if (n >= MAX_RELOADS) return false;
    sessionStorage.setItem(reloadKey(slug), String(n + 1));
  } catch { return false; }
  window.location.reload();
  return true;
}

// Images the visitor will see first. Lazy ones further down load on scroll.
const visibleImagesLoaded = () =>
  [...document.images].every((img) => img.complete || img.getBoundingClientRect().top > window.innerHeight);

export default function StoreLoader() {
  const { config, cached, status, slug } = useStore();
  const [stage, setStage] = useState(() => (cached ? "play" : "wait")); // wait → play → exit → reveal → done
  const root = useRef(null);
  const live = useRef({});
  live.current = { status };

  // Start only once the store's colours are known, so it never opens in one colour
  // and jumps to another. Returning visitors have them cached: starts at once.
  const known = !!(config || cached) || status === "error";
  useEffect(() => {
    if (stage !== "wait") return undefined;
    if (known) { setStage("play"); return undefined; }
    const t = setTimeout(() => setStage("play"), THEME_WAIT_MS);
    return () => clearTimeout(t);
  }, [stage, known]);

  // Play, then leave when everything is in (or reload when something failed).
  useEffect(() => {
    if (stage !== "play") return undefined;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const started = Date.now();
    let readyAt = 0, productsAt = 0, gaveUp = false;
    const id = setInterval(() => {
      const now = Date.now();
      const { status: s } = live.current;
      const busy = homeLoad.pending > 0;
      const failed = s === "error" || (s === "ready" && !busy && homeLoad.failed > 0) || now - started > STUCK_MS;
      if (failed) {
        if (now - started < RETRY_MS) return; // give a blip a moment before retrying
        if (!gaveUp && tryReload(slug)) { clearInterval(id); return; }
        gaveUp = true; // out of retries → finish the intro, then show whatever we have
        if (!calm && now - started < INTRO_MS) return;
        setStage("exit");
        clearInterval(id);
        return;
      }
      if (s !== "ready") return;
      readyAt = readyAt || now;
      if (busy || (!homeLoad.done && now - readyAt < NO_PRODUCTS_MS)) { productsAt = 0; return; }
      productsAt = productsAt || now;
      if (now - productsAt < 150) return; // let React put the products on the page
      if (!visibleImagesLoaded() && now - productsAt < IMAGES_MS) return;
      try { sessionStorage.removeItem(reloadKey(slug)); } catch { /* storage blocked */ }
      // Data's in. Now that config/menu/facets are cached it usually arrives before
      // the full choreography ends — so cut the intro short with a quick fade rather
      // than hold for the whole animation + zoom. A small floor lets the store name
      // form first. Slow loads (past INTRO_MS) still get the full zoom reveal below.
      if (!calm && now - started < FAST_MIN_MS) return;
      if (!calm && now - started < INTRO_MS) { setStage("fade"); clearInterval(id); return; }
      setStage("exit");
      clearInterval(id);
    }, 60);
    return () => clearInterval(id);
  }, [stage, slug]);

  useEffect(() => {
    if (stage === "exit") {
      // the centre word may be mid-fade: bring it back to full before it zooms
      const el = root.current?.querySelector(".spp-l__item--hero .spp-l__pulse");
      if (el?.animate) {
        el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 1 }], { duration: 500, fill: "forwards" });
      }
      const t = setTimeout(() => setStage("reveal"), EXIT_MS);
      return () => clearTimeout(t);
    }
    if (stage === "reveal") {
      const t = setTimeout(() => setStage("done"), REVEAL_MS);
      return () => clearTimeout(t);
    }
    if (stage === "fade") {
      const t = setTimeout(() => setStage("done"), FADE_MS);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [stage]);

  // no scrolling the page behind the screen; released while it is still covered
  const locked = stage === "wait" || stage === "play" || stage === "exit";
  useEffect(() => {
    if (!locked) return undefined;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { html.style.overflow = before; };
  }, [locked]);

  if (stage === "done") return null;

  const name = nameFromSlug(slug);
  // Five columns like the original; three for long names so they stay readable.
  // Always odd: the word that stays and zooms must sit in the exact centre.
  const cols = name.length > 12 ? 3 : 5;
  const size = Math.min(3.6458, 93 / cols / widthInEm(name)); // vw
  const mid = (cols - 1) / 2, midRow = (ROWS - 1) / 2;

  const item = (c, r) => {
    const first = c === 0;
    const letters = first && r === midRow;
    const delay = first && r === 0 ? 1 : first && r === ROWS - 1 ? 1.1 : 2.6 + 0.02 * (c * ROWS + r);
    const cls = ["spp-l__item", first && "spp-l__item--slide", c === mid && r === midRow && "spp-l__item--hero"];
    return (
      <div key={r} className={cls.filter(Boolean).join(" ")} style={{ "--r": r }}>
        <div className="spp-l__pulse" style={{ "--p": `${4 + ((c * 2 + r * 3) % 5) * 0.3}s` }}>
          {letters
            ? <span className="spp-l__word">
                {[...name].map((ch, i) => (
                  <span key={i} className="spp-l__char" style={{ "--d": `${i * Math.min(0.07, 0.8 / name.length)}s` }}>{ch}</span>
                ))}
              </span>
            : <span className="spp-l__mask">
                <span className="spp-l__line" style={{ "--d": `${delay}s`, "--t": first && r % 4 === 0 ? "1s" : ".9s" }}>{name}</span>
              </span>}
        </div>
      </div>
    );
  };

  return (
    <div ref={root} className="spp-l" data-stage={stage} data-lenis-prevent role="status" aria-label={`Loading ${name}`}
      style={stage === "wait" ? undefined : loaderColors(config || cached)}>
      {stage !== "wait" && (
        <div className="spp-l__cols" aria-hidden="true" style={{ fontSize: `${size.toFixed(3)}vw` }}>
          {Array.from({ length: cols }, (_, c) => (
            <div key={c} className="spp-l__col">{Array.from({ length: ROWS }, (_, r) => item(c, r))}</div>
          ))}
        </div>
      )}
      <style>{`
        .spp-l {
          position: fixed; inset: 0; z-index: 99999; overflow: hidden;
          background: var(--color-paper, #fff);
          font-family: ${FONT}; font-weight: 400;
          -webkit-font-smoothing: antialiased;
        }
        .spp-l[data-stage="reveal"] { opacity: 0; pointer-events: none; transition: opacity ${REVEAL_MS}ms cubic-bezier(.5,1,.89,1); }
        .spp-l[data-stage="fade"] { opacity: 0; pointer-events: none; transition: opacity ${FADE_MS}ms cubic-bezier(.5,1,.89,1); }
        .spp-l__cols { display: flex; justify-content: space-between; height: 100%; line-height: 1.15; box-sizing: border-box; padding: clamp(16px, 3vh, 32px) 0; }
        .spp-l__col { display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start; height: 100%; }
        .spp-l__item { white-space: pre; }
        .spp-l__mask { display: block; overflow: hidden; }
        .spp-l__line { display: block; animation: spp-up var(--t) cubic-bezier(.22,1,.36,1) var(--d) both, spp-in calc(var(--t) * 1.2) cubic-bezier(.22,1,.36,1) var(--d) both; }
        .spp-l__char { display: inline-block; animation: spp-char .5s cubic-bezier(.3333,1.6667,.6667,1) var(--d) both, spp-in .55s cubic-bezier(.3333,1.6667,.6667,1) var(--d) both; }
        .spp-l__item--slide { animation: spp-slide 1s cubic-bezier(.65,0,.35,1) calc(1.6s + var(--r) * .01s) both; }
        .spp-l__pulse { animation: spp-pulse 2.4s ease-in-out var(--p) infinite; }
        @keyframes spp-up { from { transform: translateY(100%); } }
        @keyframes spp-in { from { opacity: 0; } }
        @keyframes spp-char { from { transform: translateY(100%) scaleY(1.5); } }
        @keyframes spp-slide { from { transform: translateX(calc(50vw - 50%)); } }
        @keyframes spp-pulse { 50% { opacity: .12; } }
        @keyframes spp-zoom { to { transform: scale(100); opacity: 0; } }

        .spp-l[data-stage="exit"] .spp-l__item:not(.spp-l__item--hero),
        .spp-l[data-stage="reveal"] .spp-l__item:not(.spp-l__item--hero) { opacity: 0; transition: opacity .5s cubic-bezier(.5,1,.89,1); }
        .spp-l[data-stage="exit"] .spp-l__item--hero,
        .spp-l[data-stage="reveal"] .spp-l__item--hero { animation: spp-zoom 1.3s cubic-bezier(.76,0,.24,1) .5s both; }

        @media (prefers-reduced-motion: reduce) {
          .spp-l *, .spp-l[data-stage] .spp-l__item--hero { animation: none !important; }
          .spp-l__item:not(.spp-l__item--hero) { visibility: hidden; }
        }
      `}</style>
    </div>
  );
}
