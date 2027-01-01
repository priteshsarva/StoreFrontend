// Vendor-toggleable product-page blocks, driven by config.product_page:
//   whatsapp_cta → "Chat & order" button + quick-question chips (prefilled)
//   shipping     → trust badges (Fast dispatch / 7-day returns / Quality-checked)
//   accordions   → Product Description / Box Policy / Return Policy (collapsible)
//   how_it_works → 01→04 steps + a WhatsApp "chat & order" button
// The prepaid banner is rendered inline near the price (see StoreProductPage).
// Every block is optional; nothing shows unless the vendor enabled it.
import React, { useState } from "react";
import { Truck, RotateCcw, ShieldCheck, ChevronDown, MessageCircle, Monitor, Phone, Video, Package } from "lucide-react";

function Trust({ Icon, title, sub }) {
  return (
    <div className="flex flex-col items-center text-center gap-1.5">
      <Icon size={20} strokeWidth={1.6} style={{ color: "var(--store-primary, #1a1512)" }} />
      <div className="text-[12px] font-semibold text-ink leading-none">{title}</div>
      <div className="text-[11px] text-muted leading-none">{sub}</div>
    </div>
  );
}

function Accordion({ title, body }) {
  const [open, setOpen] = useState(false);
  if (!body || !body.trim()) return null;
  return (
    <div className="px-acc border-b border-line">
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
  { n: "01", Icon: Monitor, t: "Order now", d: "Choose your product and place the order." },
  { n: "02", Icon: Phone, t: "We call you", d: "Our team calls to confirm your order and details." },
  { n: "03", Icon: Video, t: "Video call on request", d: "Want to see it live? Ask on the call and we'll show you on video." },
  { n: "04", Icon: Package, t: "Delivery", d: "Delivered to your doorstep." },
];

const wa = (num, text) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;

export default function ProductExtras({ config, product }) {
  const pp = config?.product_page || {};
  const num = String(config?.whatsapp || "").replace(/[^\d]/g, "");
  const acc = pp.accordions || {};
  const hasAccordions = acc.enabled && (acc.description || acc.box_policy || acc.return_policy);
  const hasHow = pp.how_it_works?.enabled;
  const hasWaCta = pp.whatsapp_cta?.enabled && num;
  if (!hasWaCta && !pp.shipping?.enabled && !hasAccordions && !hasHow) return null;

  const name = product?.productName || "this product";
  const url = typeof window !== "undefined" ? window.location.href : "";
  const chips = [
    { label: "Is this available?", msg: `Hi! Is ${name} available in stock? ${url}` },
    { label: "📹 Prefer a video call?", msg: `Hi! Can I get a video call to see ${name} before ordering? ${url}` },
    { label: "COD available?", msg: `Hi! Is COD available for ${name}? ${url}` },
  ];

  return (
    <div className="mt-8">
      {/* WhatsApp chat & order CTA + quick-question chips */}
      {hasWaCta && (
        <div className="mb-8">
          <a href={wa(num, `Hi! I'm interested in this product: ${name} ${url}`)}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 rounded-full py-3.5 px-5 text-sm font-bold text-white"
            style={{ background: "#25D366" }}>
            <span className="flex items-center gap-2.5"><MessageCircle size={20} /> Chat &amp; order instantly</span>
            <span aria-hidden>→</span>
          </a>
          <div className="flex flex-wrap gap-2 mt-3">
            {chips.map((c) => (
              <a key={c.label} href={wa(num, c.msg)} target="_blank" rel="noopener noreferrer"
                className="text-[12.5px] font-medium rounded-full border border-line px-3.5 py-1.5 text-ink-soft hover:border-ink transition-colors">
                {c.label}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* trust badges (+ optional shipping-days line) */}
      {pp.shipping?.enabled && (
        <div className="px-trust border-y border-line py-5 mb-8">
          {pp.shipping.days && (
            <p className="font-semibold text-[13px] mb-4 uppercase tracking-wide text-ink">
              Shipping days: <span className="font-normal text-ink-soft">{pp.shipping.days}</span>
            </p>
          )}
          <div className="grid grid-cols-3 gap-2">
            <Trust Icon={Truck} title="Fast dispatch" sub="3–5 days, pan-India" />
            <Trust Icon={RotateCcw} title="7-day returns" sub="On unused items" />
            <Trust Icon={ShieldCheck} title="Quality-checked" sub="Every piece" />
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
        <div className="px-how mb-6">
          <div className="flex items-center gap-3 mb-5">
            <span className="text-[13px] font-bold uppercase tracking-[0.16em] text-ink-soft">How it works</span>
            <span className="flex-1 h-px bg-line" />
          </div>
          <div className="px-steps grid grid-cols-2 gap-3">
            {STEPS.map((s) => (
              <div key={s.n} className="px-step relative border border-line rounded-xl p-4 bg-panel">
                <span className="px-ic" aria-hidden="true"><s.Icon size={19} /></span>
                <span className="absolute top-3 right-3 text-[11px] font-bold text-muted">{s.n}</span>
                <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-ink mt-1 mb-1.5 leading-tight">{s.t}</p>
                <p className="text-[12px] text-muted leading-snug m-0">{s.d}</p>
              </div>
            ))}
          </div>
          {num && (
            <a href={wa(num, "Hi! I'd like to place an order and know more about your process.")}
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
