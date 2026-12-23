import React from "react";
import { isHiddenCategory } from "../../lib/tenant";

// Top-level category switcher shared by every home layout. "All" (value null)
// shows every category mixed; a tab narrows the page to one top-level category.
// Renders nothing for a single-category store (nothing to switch between).
//
// Themed via CSS custom properties so it inherits each layout's palette — a
// layout can set --cat-fg / --cat-line / --cat-active-bg / --cat-active-fg on
// the element it renders this into; the fallbacks below suit the default/white
// layouts.
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

export default function CategoryTabs({ categories = [], selected = null, onSelect, className = "" }) {
  // Never surface hidden/catch-all categories (e.g. "jd") as a tab.
  categories = (categories || []).filter((c) => !isHiddenCategory(c));
  if (categories.length < 2) return null;

  const Tab = ({ value, label }) => {
    const active = value === selected || (value === null && !selected);
    return (
      <button
        type="button"
        onClick={() => onSelect?.(value)}
        aria-pressed={active}
        className="text-[11px] md:text-[12px] uppercase tracking-[0.14em] px-4 py-2 border rounded-full whitespace-nowrap transition-colors"
        style={active
          ? { background: "var(--cat-active-bg, var(--store-primary, #1a1512))", color: "var(--cat-active-fg, var(--store-on-primary, #fff))", borderColor: "var(--cat-active-bg, var(--store-primary, #1a1512))" }
          : { background: "transparent", color: "var(--cat-fg, var(--color-ink, #1a1512))", borderColor: "var(--cat-line, var(--color-line, #e5e5e5))" }}
      >
        {label}
      </button>
    );
  };

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 md:gap-2.5 ${className}`}>
      <Tab value={null} label="All" />
      {categories.map((c) => <Tab key={c} value={c} label={cap(c)} />)}
    </div>
  );
}
