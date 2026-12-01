/* AISO questionnaire backend (Cloudflare Worker + KV).
 *
 * One company = one id (slug) + one password. Each company's answers are stored under its own key, so companies never see each other's data.
 *   POST /api/login            {company, password}            -> {token}            (customer)
 *   GET  /api/answers          Authorization: Bearer <token>  -> {answers, updated} (customer, own company only)
 *   PUT  /api/answers          Authorization: Bearer <token>  {answers}             (customer, own company only)
 *   POST /api/admin/company    X-Admin-Token: <secret>        {slug, name, password}  create a company or reset its password (TPI)
 *   GET  /api/admin/companies  X-Admin-Token: <secret>                              list company ids and names (TPI)
 *   GET  /api/admin/answers?company=<slug>  X-Admin-Token: <secret>                 read one company's answers (TPI)
 *
 * Secrets (never in Git): SESSION_SECRET, ADMIN_TOKEN (wrangler secret put). KV binding: QZ. Passwords are stored only as salted PBKDF2 hashes.
 * Answers are never written to logs. */

const enc = new TextEncoder();
const SLUG = /^[a-z0-9][a-z0-9-]{1,39}$/;
const TOKEN_HOURS = 12, MAX_FAILS = 8, FAIL_WINDOW_S = 900, MAX_BODY = 200 * 1024, ITER = 100000;

const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64u = bytes => b64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => unb64(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - s.length % 4) % 4));

function same(a, b) {            // constant-time compare of two byte arrays / strings
  const x = typeof a === "string" ? enc.encode(a) : a, y = typeof b === "string" ? enc.encode(b) : b;
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}
async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITER }, key, 256));
}
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}
async function makeToken(env, slug) {
  const body = b64u(enc.encode(JSON.stringify({ c: slug, e: Date.now() + TOKEN_HOURS * 3600e3 })));
  return body + "." + b64u(await hmac(env.SESSION_SECRET, body));
}
async function readToken(env, req) {
  const m = /^Bearer (.+)$/.exec(req.headers.get("Authorization") || ""); if (!m) return null;
  const [body, sig] = m[1].split("."); if (!body || !sig) return null;
  if (!same(b64u(await hmac(env.SESSION_SECRET, body)), sig)) return null;
  try { const t = JSON.parse(new TextDecoder().decode(unb64u(body))); return t.e > Date.now() && SLUG.test(t.c) ? t.c : null; } catch { return null; }
}
function cors(env, req) {
  const origin = env.ALLOW_ORIGIN || "https://wcsodw1.github.io", o = req.headers.get("Origin");
  return { "Access-Control-Allow-Origin": o === origin ? origin : origin, "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Admin-Token", "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS", "Vary": "Origin" };
}
const json = (env, req, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(env, req) } });
const adminOk = (env, req) => !!env.ADMIN_TOKEN && same(req.headers.get("X-Admin-Token") || "", env.ADMIN_TOKEN);
async function body(req) {
  const text = await req.text(); if (text.length > MAX_BODY) throw new Error("too large");
  return JSON.parse(text || "{}");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname;
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env, req) });
    if (!env.SESSION_SECRET || !env.ADMIN_TOKEN) return json(env, req, { error: "not configured" }, 503);
    try {
      if (path === "/api/login" && req.method === "POST") {
        const { company, password } = await body(req), slug = String(company || "").trim().toLowerCase();
        if (!SLUG.test(slug) || typeof password !== "string" || !password) return json(env, req, { error: "Wrong company or password" }, 401);
        const failKey = "fail:" + slug, fails = Number(await env.QZ.get(failKey)) || 0;
        if (fails >= MAX_FAILS) return json(env, req, { error: "Too many attempts. Try again later." }, 429);
        const rec = JSON.parse((await env.QZ.get("co:" + slug)) || "null");
        const salt = rec ? unb64(rec.salt) : new Uint8Array(16), got = await hashPassword(password, salt);   // same work whether or not the company exists
        if (!rec || !same(got, unb64(rec.hash))) { await env.QZ.put(failKey, String(fails + 1), { expirationTtl: FAIL_WINDOW_S }); return json(env, req, { error: "Wrong company or password" }, 401); }
        await env.QZ.delete(failKey);
        return json(env, req, { token: await makeToken(env, slug), name: rec.name, hours: TOKEN_HOURS });
      }
      if (path === "/api/answers") {
        const slug = await readToken(env, req); if (!slug) return json(env, req, { error: "Please sign in again" }, 401);
        if (req.method === "GET") return json(env, req, JSON.parse((await env.QZ.get("ans:" + slug)) || '{"answers":{},"updated":null}'));
        if (req.method === "PUT") {
          const { answers } = await body(req);
          if (!answers || typeof answers !== "object" || Array.isArray(answers)) return json(env, req, { error: "Bad answers" }, 400);
          const rec = { answers, updated: new Date().toISOString() };
          await env.QZ.put("ans:" + slug, JSON.stringify(rec));
          return json(env, req, { ok: true, updated: rec.updated });
        }
      }
      if (path.startsWith("/api/admin/")) {
        if (!adminOk(env, req)) return json(env, req, { error: "Forbidden" }, 403);
        if (path === "/api/admin/company" && req.method === "POST") {
          const { slug, name, password } = await body(req);
          if (!SLUG.test(String(slug || ""))) return json(env, req, { error: "slug: 2-40 chars, a-z 0-9 and -" }, 400);
          if (typeof password !== "string" || password.length < 12) return json(env, req, { error: "password: at least 12 characters" }, 400);
          const salt = crypto.getRandomValues(new Uint8Array(16));
          await env.QZ.put("co:" + slug, JSON.stringify({ name: String(name || slug).slice(0, 80), salt: b64(salt), hash: b64(await hashPassword(password, salt)), created: new Date().toISOString() }));
          await env.QZ.delete("fail:" + slug);
          return json(env, req, { ok: true, slug });
        }
        if (path === "/api/admin/companies" && req.method === "GET") {
          const list = await env.QZ.list({ prefix: "co:" }), out = [];
          for (const k of list.keys) { const r = JSON.parse((await env.QZ.get(k.name)) || "{}"); out.push({ slug: k.name.slice(3), name: r.name, created: r.created }); }
          return json(env, req, { companies: out });
        }
        if (path === "/api/admin/answers" && req.method === "GET") {
          const slug = String(url.searchParams.get("company") || "");
          if (!SLUG.test(slug)) return json(env, req, { error: "Bad company" }, 400);
          return json(env, req, JSON.parse((await env.QZ.get("ans:" + slug)) || '{"answers":{},"updated":null}'));
        }
      }
      return json(env, req, { error: "Not found" }, 404);
    } catch (e) { return json(env, req, { error: "Bad request" }, 400); }
  }
};
