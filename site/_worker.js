// The Cookie Bar: saves email sign-ups and contact messages to the D1 database bound as DB.
// Only /api/* reaches this file (see _routes.json). Everything else is served from the site's own files.
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
const clean = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY = 12000; // characters; a full contact message fits comfortably

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const signup = url.pathname === "/api/signup";
    const contact = url.pathname === "/api/contact";
    if (!signup && !contact) {
      if (url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
      return env.ASSETS.fetch(request);
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

    // Only accept submissions sent from this site's own pages.
    const origin = request.headers.get("Origin");
    if (origin) {
      let host = "";
      try {
        host = new URL(origin).host;
      } catch (e) {}
      if (host !== url.host) return json({ error: "Forbidden" }, 403);
    }

    if (!env.DB) return json({ error: "Storage is not connected yet" }, 503);

    let body;
    try {
      const raw = await request.text();
      if (raw.length > MAX_BODY) return json({ error: "Message is too long" }, 413);
      body = JSON.parse(raw);
    } catch (e) {
      return json({ error: "Bad request" }, 400);
    }
    if (!body || typeof body !== "object") return json({ error: "Bad request" }, 400);

    const email = clean(body.email, 254).toLowerCase();
    if (!EMAIL.test(email)) return json({ error: "Please enter a valid email address" }, 400);
    const now = new Date().toISOString();
    try {
      if (signup) {
        await env.DB.prepare("INSERT INTO signups (email, created_at) VALUES (?1, ?2) ON CONFLICT(email) DO NOTHING")
          .bind(email, now)
          .run();
      } else {
        const name = clean(body.name, 120);
        const phone = clean(body.phone, 40);
        const message = clean(body.message, 4000);
        if (!name || !phone || !message) return json({ error: "Please fill in every field" }, 400);
        await env.DB.prepare("INSERT INTO messages (name, email, phone, message, created_at) VALUES (?1, ?2, ?3, ?4, ?5)")
          .bind(name, email, phone, message, now)
          .run();
      }
    } catch (e) {
      return json({ error: "Could not save right now" }, 500);
    }
    return json({ ok: true });
  },
};
