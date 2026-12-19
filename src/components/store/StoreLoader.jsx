// Branded, choreographed intro loader (inspired by flshfrm.com). Shown on the
// homepage over the whole initial load, then reveals the page.
//
// It is ONE grid (3 columns × 5 rows, spread edge-to-edge) revealed in stages, so
// every word sits in its final grid position the whole time — no re-layout:
//   1. LETTERS — only the centre cell shows, its letters rising bottom→top bouncy.
//   2. TRIPLE  — the same word appears at the very top and very bottom of the
//                screen (the centre column's top & bottom cells), same size.
//   3. GRID    — the rest of the grid fades in around them and flashes while the
//                store loads.
//   4. EXIT    — everything clears but the centre word, which scales up and fades;
//                then the loader reveals the site.
//
// Colours are driven by the store's theme: background = --store-primary, text =
// --store-on-primary (auto-contrast). Falls back to the reference's olive/lime.
// The name is the store slug, known on the first frame (no network, no flash).
//
// Failure handling: a failed config fetch (or not-ready within a hard timeout)
// reloads the page, bounded by a sessionStorage counter so a down backend can't
// trap the visitor in a loop.
import React, { useEffect, useRef, useState } from "react";
import { useStore } from "../../context/StoreContext";

const LETTERS_MS = 4000;
const TRIPLE_MS = 9000;
const MIN_MS = 2600;      // never exit before this (lets the intro play)
const CAP_MS = 2600;      // after "ready", wait at most this long for images
const FAIL_MS = 12000;    // not ready by now → treat as a failed load → reload
const MAX_RELOADS = 2;    // transient-failure retries before giving up

const prettySlug = (s) => (s ? String(s).replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim() : "");

export default function StoreLoader() {
  const { status, slug } = useStore();
  const name = prettySlug(slug) || "Welcome";

  const [phase, setPhase] = useState("letters"); // letters -> triple -> grid -> exit
  const [leaving, setLeaving] = useState(false);
  const [hidden, setHidden] = useState(false);

  const startRef = useRef(Date.now());
  const readyAtRef = useRef(null);
  const loadedRef = useRef(typeof document !== "undefined" && document.readyState === "complete");

  // window 'load' = images/fonts done — lets the loader cover product images too.
  useEffect(() => {
    if (loadedRef.current) return undefined;
    const onLoad = () => { loadedRef.current = true; };
    window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
  }, []);

  // intro choreography: letters → triple → grid
  useEffect(() => {
    const t1 = setTimeout(() => setPhase((p) => (p === "letters" ? "triple" : p)), LETTERS_MS);
    const t2 = setTimeout(() => setPhase((p) => (p === "letters" || p === "triple" ? "grid" : p)), TRIPLE_MS);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    if (hidden) return undefined;

    const reload = () => {
      let n = 0;
      try { n = Number(sessionStorage.getItem("spp_loader_reloads") || 0); } catch { /* ignore */ }
      if (n >= MAX_RELOADS) { setLeaving(true); setTimeout(() => setHidden(true), 500); return; }
      try { sessionStorage.setItem("spp_loader_reloads", String(n + 1)); } catch { /* ignore */ }
      window.location.reload();
    };

    const id = setInterval(() => {
      const now = Date.now();
      const elapsed = now - startRef.current;

      if (status === "not-found") { clearInterval(id); setLeaving(true); setTimeout(() => setHidden(true), 400); return; }
      if (status === "error") { clearInterval(id); reload(); return; }
      if (status !== "ready" && elapsed > FAIL_MS) { clearInterval(id); reload(); return; }

      if (status === "ready" && readyAtRef.current == null) {
        readyAtRef.current = now;
        try { sessionStorage.removeItem("spp_loader_reloads"); } catch { /* ignore */ }
      }
      const sinceReady = readyAtRef.current ? now - readyAtRef.current : 0;
      const canExit = status === "ready" && elapsed >= MIN_MS && (loadedRef.current || sinceReady >= CAP_MS);
      if (canExit) {
        clearInterval(id);
        setPhase("exit");                                 // keep centre word, scale it up + fade
        setTimeout(() => setLeaving(true), 850);          // then fade the whole loader → reveal site
        setTimeout(() => setHidden(true), 1350);
      }
    }, 90);

    return () => clearInterval(id);
  }, [status, hidden]);

  if (hidden) return null;

  const letters = Array.from(name);
  const COLS = 3, ROWS = 5;
  const MID_COL = 1, MID_ROW = 2;
  const cols = [];
  for (let c = 0; c < COLS; c++) {
    const items = [];
    for (let r = 0; r < ROWS; r++) {
      const isCenter = c === MID_COL && r === MID_ROW;
      const isEnd = c === MID_COL && (r === 0 || r === ROWS - 1);
      const role = isCenter ? "center" : isEnd ? "end" : "rest";
      const step = (c + r) % 7; // diagonal stagger so the flash ripples across
      items.push(
        <div key={r} className="spp-l__item" data-role={role} style={{ animationDelay: `${(step * 0.16).toFixed(2)}s` }}>
          {isCenter
            ? <>{letters.map((ch, i) => <span key={i} className="spp-l__ch" style={{ "--i": i }}>{ch === " " ? " " : ch}</span>)}<sup>®</sup></>
            : <>{name}<sup>®</sup></>}
        </div>
      );
    }
    cols.push(<div key={c} className="spp-l__col">{items}</div>);
  }

  return (
    <div className={`spp-l${leaving ? " is-leaving" : ""}`} data-phase={phase} role="status" aria-live="polite" aria-label="Loading store">
      <div className="spp-l__spin" aria-hidden="true"><span /></div>
      <div className="spp-l__grid" aria-hidden="true">{cols}</div>

      <style>{`
        .spp-l {
          position: fixed; inset: 0; z-index: 99999; overflow: hidden;
          background: var(--store-primary, #111606); color: var(--store-on-primary, #b1dd40);
          font-family: "Recife", Georgia, "Times New Roman", "Helvetica Neue", Arial, serif;
          opacity: 1; transition: opacity .5s ease;
        }
        .spp-l.is-leaving { opacity: 0; visibility: hidden; pointer-events: none; }
        .spp-l sup { font-size: 0.42em; vertical-align: super; margin-left: 0.08em; }

        /* one full-screen grid; cells hold their position the whole time */
        .spp-l__grid {
          position: absolute; inset: 0; display: flex; justify-content: space-between; gap: 2vw;
          padding: clamp(22px, 6vh, 70px) clamp(16px, 4vw, 48px); pointer-events: none;
        }
        .spp-l__col { display: flex; flex-direction: column; justify-content: space-between; height: 100%; }
        /* every word the SAME uniform size */
        .spp-l__item {
          font-size: clamp(16px, 3.2vw, 50px); font-weight: 350; line-height: 1; white-space: nowrap;
          opacity: 0; transition: opacity .5s ease;
        }
        .spp-l__item[data-role="center"] {
          display: inline-flex; align-items: flex-start; opacity: 1;
          transition: opacity .5s ease, transform .85s cubic-bezier(.76,0,.24,1); transform-origin: center;
        }
        .spp-l__ch {
          display: inline-block; transform: translateY(115%); opacity: 0;
          animation: spp-rise .6s cubic-bezier(.34,1.56,.64,1) forwards;
          animation-delay: calc(var(--i) * 0.055s);
        }
        @keyframes spp-rise { to { transform: translateY(0); opacity: 1; } }
        @keyframes spp-flash { 0%, 100% { opacity: 0.16; } 45%, 55% { opacity: 1; } }

        /* TRIPLE — reveal the centre column's top & bottom words */
        .spp-l[data-phase="triple"] .spp-l__item[data-role="end"] { opacity: 1; }

        /* GRID — every cell visible + flashing (incl. the centre) */
        .spp-l[data-phase="grid"] .spp-l__item { opacity: 0.16; animation: spp-flash 2.6s ease-in-out infinite; }

        /* EXIT — clear all but the centre word; grow + fade it, then reveal site */
        .spp-l[data-phase="exit"] .spp-l__item { opacity: 0; animation: none; }
        .spp-l[data-phase="exit"] .spp-l__item[data-role="center"] { opacity: 0; transform: scale(1.8); }

        /* small white spinner dot, top-centre */
        .spp-l__spin {
          position: absolute; top: clamp(18px, 3vh, 30px); left: 50%; transform: translateX(-50%);
          width: clamp(30px, 3vw, 46px); height: clamp(30px, 3vw, 46px); border-radius: 50%;
          background: var(--store-on-primary, #ffffff); display: flex; align-items: center; justify-content: center;
          z-index: 3; opacity: 0.92; transition: opacity .3s ease;
        }
        .spp-l__spin span {
          width: 42%; height: 42%; border-radius: 50%;
          border: 2px solid var(--store-primary, #111606); border-top-color: transparent;
          animation: spp-spin .8s linear infinite;
        }
        @keyframes spp-spin { to { transform: rotate(360deg); } }
        .spp-l[data-phase="exit"] .spp-l__spin { opacity: 0; }

        @media (prefers-reduced-motion: reduce) {
          .spp-l__ch, .spp-l__item { animation: none !important; opacity: 1 !important; transform: none !important; }
          .spp-l__spin span { animation: none; }
        }
      `}</style>
    </div>
  );
}
