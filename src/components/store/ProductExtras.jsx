// Vendor-toggleable product-page blocks, driven by config.product_page:
//   shipping   → "SHIPPING DAYS: …" + Free Delivery / Returnable / COD icons
//   accordions → Product Description / Box Policy / Return Policy (collapsible)
//   how_it_works → 01→04 steps + a WhatsApp "chat & order" button
// The prepaid banner is rendered inline near the price (see StoreProductPage).
// Every block is optional; nothing shows unless the vendor enabled it.
import React, { useState } from "react";
import { Truck, RotateCcw, ShieldCheck, ChevronDown } from "lucide-react";

function Trust({ Icon, label }) {
  return (
    <div className="flex flex-col items-center text-center gap-2 flex-1">
      <Icon size={34} strokeWidth={1.6} style={{ color: "var(--store-primary, #1a1512)" }} />
      <p className="text-[13px] font-medium text-ink-soft leading-tight m-0">{label}</p>
    </div>
  );
}

function Accordion({ title, body }) {
  const [open, setOpen] = useState(false);
  if (!body || !body.trim()) return null;
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 py-4 text-left" aria-expanded={open}>
        <span className="text-[13px] font-semibold uppercase tracking-[0.1em] text-ink">{title}</span>
        <ChevronDown size={18} className="text-muted transition-transform shrink-0" style={{ transform: open ? "rotate(180deg)" : "none" }} />
      </button>
      {open && (
        <div className="pb-5 -mt-1 text-[15px] text-ink-soft leading-relaxed whitespace-pre-line" style={{ textWrap: "pretty" }}>
          {body.trim()}
        </div>
      )}
    </div>
  );
}

const STEPS = [
  { n: "01", t: "Order now", d: "Choose your product and place the order." },
  { n: "02", t: "We call you", d: "Our team calls to confirm your order and details." },
  { n: "03", t: "Video call on request", d: "Want to see it live? Ask on the call and we'll show you on video." },
  { n: "04", t: "Delivery", d: "Delivered to your doorstep." },
];

export default function ProductExtras({ config }) {
  const pp = config?.product_page || {};
  const wa = String(config?.whatsapp || "").replace(/[^\d]/g, "");
  const acc = pp.accordions || {};
  const hasAccordions = acc.enabled && (acc.description || acc.box_policy || acc.return_policy);
  const hasHow = pp.how_it_works?.enabled;
  if (!pp.shipping?.enabled && !hasAccordions && !hasHow) return null;

  return (
    <div className="max-w-screen-md mx-auto mt-12">
      {/* shipping days + trust badges */}
      {pp.shipping?.enabled && (
        <div className="border-y border-line py-6 mb-8">
          {pp.shipping.days && (
            <p className="font-semibold text-sm mb-6 uppercase tracking-wide text-ink">
              Shipping days: <span className="font-normal">{pp.shipping.days}</span>
            </p>
          )}
          <div className="flex justify-between gap-4">
            <Trust Icon={Truck} label="Free Delivery" />
            <Trust Icon={RotateCcw} label="48 Hours Returnable" />
            <Trust Icon={ShieldCheck} label="Cash On Delivery" />
          </div>
        </div>
      )}

      {/* collapsible info accordions */}
      {hasAccordions && (
        <div className="mb-10 border-t border-line">
          <Accordion title="Product Description" body={acc.description} />
          <Accordion title="Box Policy" body={acc.box_policy} />
          <Accordion title="Return Policy" body={acc.return_policy} />
        </div>
      )}

      {/* how it works */}
      {hasHow && (
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-5">
            <span className="text-[13px] font-bold uppercase tracking-[0.16em] text-ink-soft">How it works</span>
            <span className="flex-1 h-px bg-line" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {STEPS.map((s) => (
              <div key={s.n} className="relative border border-line rounded-xl p-4 bg-panel">
                <span className="absolute top-3 right-3 text-[11px] font-bold text-muted">{s.n}</span>
                <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-ink mt-1 mb-1.5 leading-tight">{s.t}</p>
                <p className="text-[12px] text-muted leading-snug m-0">{s.d}</p>
              </div>
            ))}
          </div>
          {wa && (
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent("Hi! I'd like to place an order and know more about your process.")}`}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 mt-4 rounded-full py-3.5 px-4 text-sm font-semibold text-white"
              style={{ background: "#25D366" }}>
              Chat &amp; order on WhatsApp
            </a>
          )}
        </div>
      )}
    </div>
  );
}
