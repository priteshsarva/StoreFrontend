// Vendor-configurable "unlock your offer" lead-capture popup, shown once per
// browser (per store) after a short delay on every storefront layout. Driven by
// config.offer_popup; renders nothing unless the vendor enabled it. On submit it
// opens the store's WhatsApp with the shopper's number prefilled, so the vendor
// receives the lead where they already reply (no backend lead store needed).
import React, { useEffect, useState } from "react";
import { useStore } from "../../context/StoreContext";

const DEFAULTS = {
  eyebrow: "Login to unlock your",
  headline: "Exclusive Offer",
  button_text: "Get my code",
  fine_print: "We'll send your offer on WhatsApp. Reply STOP any time.",
  delay_seconds: 3,
  features: [
    { icon: "🚚", title: "FAST DELIVERY", sub: "Prepaid orders" },
    { icon: "💵", title: "FREE COD", sub: "Cash on delivery" },
    { icon: "✓", title: "100% GENUINE", sub: "Verified pieces" },
  ],
};

export default function OfferPopup() {
  const { slug, config } = useStore();
  const op = config?.offer_popup || {};
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const seenKey = `spp_offer_seen:${slug}`;
  const enabled = !!op.enabled;

  useEffect(() => {
    if (!enabled) return;
    try { if (localStorage.getItem(seenKey)) return; } catch { /* ignore */ }
    const t = setTimeout(() => setOpen(true), Math.max(0, (Number(op.delay_seconds) || DEFAULTS.delay_seconds) * 1000));
    return () => clearTimeout(t);
  }, [enabled, seenKey, op.delay_seconds]);

  if (!enabled || !open) return null;

  const feats = (Array.isArray(op.features) && op.features.length ? op.features : DEFAULTS.features).slice(0, 3);
  const store = String(config?.whatsapp || "").replace(/[^\d]/g, "");

  const close = () => { try { localStorage.setItem(seenKey, "1"); } catch { /**/ } setOpen(false); };

  const submit = () => {
    const num = phone.replace(/[^\d]/g, "");
    if (num.length < 8) { setErr("Enter a valid WhatsApp number"); return; }
    try { localStorage.setItem(seenKey, "1"); } catch { /**/ }
    if (store) {
      const msg = `Hi! I'd like to claim my offer on ${config?.store_name || "your store"}. My WhatsApp: ${num}`;
      window.open(`https://wa.me/${store}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    }
    setDone(true);
  };

  return (
    <div onClick={close}
      style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ position: "relative", width: "100%", maxWidth: 380, background: "var(--color-paper, #fff)", borderRadius: 16, padding: "30px 24px 24px", boxShadow: "0 20px 60px rgba(0,0,0,.3)" }}>
        <button onClick={close} aria-label="Close"
          style={{ position: "absolute", top: 10, right: 14, background: "none", border: 0, fontSize: 24, lineHeight: 1, color: "#9aa3b2", cursor: "pointer" }}>×</button>

        {config?.logo_url && (
          <img src={config.logo_url} alt={config.store_name || ""} style={{ display: "block", margin: "0 auto 14px", maxHeight: 44, maxWidth: 150, width: "auto", height: "auto", objectFit: "contain" }} />
        )}

        {!done ? (<>
          <div style={{ textAlign: "center", fontSize: 11, letterSpacing: ".22em", textTransform: "uppercase", color: "var(--store-primary, #a9843f)", marginBottom: 12 }}>
            {op.eyebrow || DEFAULTS.eyebrow}
          </div>
          <div style={{ textAlign: "center", fontFamily: 'Georgia,"Times New Roman",serif', fontSize: 26, lineHeight: 1.3, color: "var(--color-ink, #2b271d)", marginBottom: 20 }}>
            {op.headline || DEFAULTS.headline}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 18 }}>
            {feats.map((f, i) => (
              <div key={i} style={{ flex: 1, padding: "0 6px", borderRight: i < feats.length - 1 ? "1px solid var(--color-line, #e6e1d5)" : "0", textAlign: "center" }}>
                <div style={{ fontSize: 18, marginBottom: 6 }}>{f.icon}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--color-ink, #2b271d)" }}>{f.title}</div>
                <div style={{ fontSize: 9.5, color: "#8a8168", marginTop: 2 }}>{f.sub}</div>
              </div>
            ))}
          </div>
          <hr style={{ border: 0, borderTop: "1px solid var(--color-line, #e6e1d5)", margin: "0 0 18px" }} />

          <input value={phone} onChange={(e) => { setPhone(e.target.value); setErr(""); }}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            type="tel" inputMode="numeric" placeholder="WhatsApp number"
            style={{ width: "100%", padding: "12px 14px", borderRadius: 8, border: "1px solid var(--color-line, #d8cba8)", fontSize: 15, marginBottom: 10, boxSizing: "border-box" }} />
          <button onClick={submit}
            style={{ width: "100%", padding: "13px 16px", borderRadius: 8, border: 0, cursor: "pointer", fontSize: 15, fontWeight: 700, color: "#fff", background: "var(--store-primary, #1a170f)" }}>
            {op.button_text || DEFAULTS.button_text}
          </button>
          {err && <p style={{ color: "#c0392b", fontSize: 12.5, textAlign: "center", margin: "8px 0 0" }}>{err}</p>}
          <p style={{ fontSize: 11, color: "#8a8168", textAlign: "center", margin: "12px 0 0" }}>{op.fine_print || DEFAULTS.fine_print}</p>
        </>) : (
          <div style={{ textAlign: "center", padding: "10px 0 6px" }}>
            <div style={{ fontSize: 34, marginBottom: 10 }}>🎉</div>
            <div style={{ fontFamily: 'Georgia,serif', fontSize: 20, color: "var(--color-ink, #2b271d)", marginBottom: 6 }}>You're in!</div>
            <p style={{ fontSize: 13.5, color: "#6b6f7a", margin: "0 0 16px" }}>
              {store ? "We've opened WhatsApp — send the message and we'll reply with your offer." : "Thanks! We'll be in touch with your offer shortly."}
            </p>
            <button onClick={() => setOpen(false)}
              style={{ padding: "10px 22px", borderRadius: 8, border: "1px solid var(--color-line, #d8cba8)", background: "none", cursor: "pointer", fontSize: 14, fontWeight: 600 }}>
              Continue shopping
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
