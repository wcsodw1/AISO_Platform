// node --test questionnaire-worker/worker.test.mjs   (all secrets and passwords are generated at run time, none are stored)
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import worker from "./worker.js";

const rnd = () => randomBytes(18).toString("base64url");
function kv() {
  const m = new Map();
  return { get: async k => (m.has(k) ? m.get(k) : null), put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); },
    list: async ({ prefix }) => ({ keys: [...m.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })) }) };
}
const env = { QZ: kv(), SESSION_SECRET: rnd(), ADMIN_TOKEN: rnd() };
const call = (method, path, { body, headers } = {}) => worker.fetch(new Request("https://x.test" + path, { method, headers: { "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined }), env);
const admin = { "X-Admin-Token": env.ADMIN_TOKEN };
const pwA = rnd(), pwB = rnd();

test("admin creates two companies; each signs in only with its own password", async () => {
  assert.equal((await call("POST", "/api/admin/company", { body: { slug: "alpha", name: "Alpha", password: pwA }, headers: admin })).status, 200);
  assert.equal((await call("POST", "/api/admin/company", { body: { slug: "beta", name: "Beta", password: pwB }, headers: admin })).status, 200);
  assert.equal((await call("POST", "/api/login", { body: { company: "alpha", password: pwB } })).status, 401);
  assert.equal((await call("POST", "/api/login", { body: { company: "nobody", password: pwA } })).status, 401);
  assert.equal((await call("POST", "/api/login", { body: { company: "alpha", password: pwA } })).status, 200);
});

test("answers are stored per company and never cross over", async () => {
  const tok = async (c, p) => (await (await call("POST", "/api/login", { body: { company: c, password: p } })).json()).token;
  const ta = await tok("alpha", pwA), tb = await tok("beta", pwB);
  assert.equal((await call("PUT", "/api/answers", { body: { answers: { 8: { c: ["500"], t: "" } } }, headers: { Authorization: "Bearer " + ta } })).status, 200);
  const a = await (await call("GET", "/api/answers", { headers: { Authorization: "Bearer " + ta } })).json();
  const b = await (await call("GET", "/api/answers", { headers: { Authorization: "Bearer " + tb } })).json();
  assert.deepEqual(a.answers["8"].c, ["500"]);
  assert.deepEqual(b.answers, {});
});

test("no token, a forged token or an expired-looking token is refused", async () => {
  assert.equal((await call("GET", "/api/answers")).status, 401);
  assert.equal((await call("GET", "/api/answers", { headers: { Authorization: "Bearer abc.def" } })).status, 401);
  const forged = Buffer.from(JSON.stringify({ c: "alpha", e: Date.now() + 1e9 })).toString("base64url") + "." + rnd();
  assert.equal((await call("GET", "/api/answers", { headers: { Authorization: "Bearer " + forged } })).status, 401);
});

test("admin endpoints need the admin token; weak passwords and bad ids are refused", async () => {
  assert.equal((await call("GET", "/api/admin/companies")).status, 403);
  assert.equal((await call("GET", "/api/admin/companies", { headers: { "X-Admin-Token": rnd() } })).status, 403);
  const list = await (await call("GET", "/api/admin/companies", { headers: admin })).json();
  assert.deepEqual(list.companies.map(c => c.slug).sort(), ["alpha", "beta"]);
  assert.equal((await call("POST", "/api/admin/company", { body: { slug: "gamma", password: "short" }, headers: admin })).status, 400);
  assert.equal((await call("POST", "/api/admin/company", { body: { slug: "../x", password: pwA }, headers: admin })).status, 400);
  const got = await (await call("GET", "/api/admin/answers?company=alpha", { headers: admin })).json();
  assert.deepEqual(got.answers["8"].c, ["500"]);
});

test("too many wrong passwords lock the company for a while", async () => {
  for (let i = 0; i < 8; i++) await call("POST", "/api/login", { body: { company: "beta", password: rnd() } });
  assert.equal((await call("POST", "/api/login", { body: { company: "beta", password: pwB } })).status, 429);
  await call("POST", "/api/admin/company", { body: { slug: "beta", name: "Beta", password: pwB }, headers: admin });   // reset clears the lock
  assert.equal((await call("POST", "/api/login", { body: { company: "beta", password: pwB } })).status, 200);
});

test("not configured -> 503", async () => {
  const r = await worker.fetch(new Request("https://x.test/api/login", { method: "POST", body: "{}" }), { QZ: kv() });
  assert.equal(r.status, 503);
});
