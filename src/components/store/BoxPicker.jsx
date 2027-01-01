// "Add a box" choice on the product page, shared by every layout. The server sends
// only the boxes that fit this product (see portal/productBoxes.js) and re-prices the
// chosen one at checkout; nothing is shown when the store offers none here.
import React from "react";
import { Check } from "lucide-react";
import { inr } from "../../lib/money";

const LINE = "1px solid color-mix(in srgb, currentColor 22%, transparent)";

export default function BoxPicker({ boxes, value, onChange, price }) {
  if (!boxes?.items?.length) return null;
  const picked = boxes.items.find((b) => b.id === value);
  const options = [{ id: "", title: "No extra box" }, ...boxes.items];

  return (
    <fieldset className="min-w-0 my-5 p-3.5" style={{ border: LINE, borderRadius: "var(--box-r, 0px)" }}>
      <legend className="sr-only">{boxes.heading} (optional)</legend>
      <div className="flex justify-between items-baseline gap-3 mb-3" aria-hidden="true">
        <span className="text-[15px]" style={{ fontWeight: 700 }}>{boxes.heading}</span>
        <span className="text-xs opacity-65">Optional</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {options.map((b) => {
          const on = (picked?.id || "") === b.id;
          return (
            <label key={b.id} className="relative flex flex-col p-2 text-center cursor-pointer focus-within:outline-2 focus-within:outline-offset-2"
              style={{ border: on ? "1px solid currentColor" : LINE, boxShadow: on ? "inset 0 0 0 1px currentColor" : "none", borderRadius: "calc(var(--box-r, 0px) * .7)" }}>
              <input type="radio" name="box" className="sr-only" checked={on} onChange={() => onChange(b.id)} />
              {b.image
                ? <img src={b.image} alt="" referrerPolicy="no-referrer" className="w-full aspect-square object-contain mb-2" />
                : <span className="w-full aspect-square mb-2 flex items-center justify-center text-3xl opacity-30" aria-hidden="true">{b.id ? "🎁" : "—"}</span>}
              <span className="text-[13px] leading-snug line-clamp-2" style={{ fontWeight: 600 }}>{b.title}</span>
              <span className="text-[13px] mt-auto pt-1 opacity-75">{b.price > 0 ? `+ ${inr(b.price)}` : b.id ? "Free" : "No extra cost"}</span>
              {on && <span className="absolute top-1.5 right-1.5" aria-hidden="true"><Check size={17} strokeWidth={2.6} /></span>}
            </label>
          );
        })}
      </div>
      <p className="text-[13px] mt-3" aria-live="polite" hidden={!picked}>
        {picked && <>Price with {picked.title}: <b>{inr(price + picked.price)}</b></>}
      </p>
    </fieldset>
  );
}
