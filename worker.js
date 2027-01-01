// Storefront edge Worker. Serves the static SPA for everyone; for SOCIAL CRAWLERS
// (WhatsApp, Facebook, Twitter, …) it rewrites the <head> so a shared store link
// previews with THAT store's name + logo instead of the generic default. Real
// visitors get the static asset unchanged — no extra latency, no backend load.
const CRAWLER = /facebookexternalhit|facebot|whatsapp|twitterbot|linkedinbot|slackbot|telegrambot|discordbot|embedly|pinterest|redditbot|googlebot|bingbot|skypeuripreview|vkshare|applebot|google-inspectiontool/i;

const esc = (s) =>
  String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ua = request.headers.get("user-agent") || "";
    // Visitor location for first-party analytics (the portal's visitor map). Cloudflare
    // already knows the city for every request — hand it to the page so the tracker
    // can attach it to events. City-level only; the IP address is never exposed/stored.
    if (url.pathname === "/__geo") {
      const cf = request.cf || {};
      const n = (v) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
      return Response.json(
        { country: cf.country || null, region: cf.region || null, city: cf.city || null, lat: n(cf.latitude), lon: n(cf.longitude) },
        { headers: { "cache-control": "private, no-store" } }
      );
    }

    const isDoc = url.pathname === "/" || (request.headers.get("accept") || "").includes("text/html");

    // Fast path: everything that isn't a crawler fetching an HTML page.
    if (!isDoc || !CRAWLER.test(ua)) return env.ASSETS.fetch(request);

    // Look up this store's share-preview data by hostname (slug = first label).
    const host = url.hostname;
    const slug = host.split(".")[0];
    let og = null;
    try {
      const r = await fetch(`${env.API_BASE}/store/${slug}/og`, {
        headers: { "X-Store-Host": host },
        cf: { cacheTtl: 300, cacheEverything: true },
      });
      if (r.ok) og = await r.json();
    } catch { /* backend down/cold → fall through to the default head */ }

    const res = await env.ASSETS.fetch(request);
    if (!og || !og.title || !(res.headers.get("content-type") || "").includes("text/html")) return res;

    const title = esc(og.title);
    const desc = esc(og.description || "");
    const img = og.image ? esc(og.image) : "";
    const origin = esc(url.origin + "/");

    return new HTMLRewriter()
      .on("title", { element(e) { e.setInnerContent(title); } })
      .on('meta[property="og:title"]', { element(e) { e.setAttribute("content", title); } })
      .on('meta[property="og:description"]', { element(e) { e.setAttribute("content", desc); } })
      .on('meta[name="description"]', { element(e) { e.setAttribute("content", desc); } })
      // og:image / og:url / twitter image aren't in the static head — append them.
      .on("head", {
        element(e) {
          e.append(`<meta property="og:url" content="${origin}">`, { html: true });
          e.append(`<meta property="og:site_name" content="${title}">`, { html: true });
          e.append(`<meta name="twitter:title" content="${title}">`, { html: true });
          e.append(`<meta name="twitter:description" content="${desc}">`, { html: true });
          if (img) {
            e.append(`<meta property="og:image" content="${img}">`, { html: true });
            e.append(`<meta property="og:image:secure_url" content="${img}">`, { html: true });
            e.append(`<meta name="twitter:image" content="${img}">`, { html: true });
          }
        },
      })
      .transform(res);
  },
};
