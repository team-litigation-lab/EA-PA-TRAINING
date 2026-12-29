/**
 * LSH EA/PA Upskill Program — Cloudflare Worker (secured)
 *
 * Secrets (set once with `wrangler secret put <NAME>`):
 *   GEMINI_API_KEY, and any numbered one (GEMINI_API_KEY1, GEMINI_API_KEY14, …) — the Gemini key
 *                        pool behind every AI feature (see geminiPool). Set as many as you have, one per Google Cloud
 *                        project. Each request starts on the next key in turn; a key that hits its
 *                        limit is rested and the next key takes over. At least one is required.
 *   GEMINI_MODEL       — optional: first model for grading and trainer tools (default gemini-3.8-flash).
 *                        Live chat always starts on gemini-3.5-flash-lite (the free tier's daily limit
 *                        is ~500 requests there, 20 on the Flash models); see geminiModels.
 *   PORTAL_SSO_SECRET  — optional; the secret the LSH Training Portal signs its launch tickets with (the same value is set
 *                        on the Portal). Setting it makes the Main Portal the only way in: /api/auth/trainee then refuses a name +
 *                        batch typed on this site (except to renew a signed-in trainee's session), and /api/auth/portal signs a
 *                        trainee or an administrator in from the Portal's ticket. Not set = the old name + batch sign-in.
 *   MASTER_ADMIN_PASSWORD — admin sign-in (the LSH Training Portal's master admin password: one password on every platform). Setting this switches the portal
 *                        into SECURE MODE: every storage and AI request must carry
 *                        a signed session token.
 *   SESSION_SECRET     — optional; signs session tokens (defaults to MASTER_ADMIN_PASSWORD)
 *
 * Without MASTER_ADMIN_PASSWORD the Worker runs in the old open mode so nothing breaks
 * before you've configured it (the Admin screen shows a warning).
 */
const JSON_HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store" };
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: JSON_HEADERS });
const enc = new TextEncoder();

/* ---------- tokens: "<role>.<subject>.<expiry>.<hmac>" ---------- */
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
// The admin password: MASTER_ADMIN_PASSWORD, the LSH Training Portal's master admin password (one password signs an admin in on the Portal and on every platform).
function adminPass(env) { return env.MASTER_ADMIN_PASSWORD || ""; }
function secretOf(env) { return env.SESSION_SECRET || adminPass(env); }   // as stored (trimming it would sign everyone out)
// The password an admin may type: the Portal's MASTER_ADMIN_PASSWORD. Both the stored and
// the typed password are compared as a person types them: without spaces or line breaks around them, quotes pasted around the whole
// password, invisible characters (zero-width spaces, soft hyphens) or curly quotes and long dashes. A secret pasted into Cloudflare
// with any of these signs in from a saved (autofilled) password but could never be typed.
const ADMIN_PASS_VARS = ["MASTER_ADMIN_PASSWORD"];
const PASS_INVISIBLE = /[\u00AD\u180E\u200B-\u200F\u2028-\u202F\u205F-\u206F\uFEFF]/g;
const PASS_CURLY = /[\u2018\u2019\u201A\u201B\u2032\u201C\u201D\u201E\u201F\u2033\u2010-\u2015\u2212]/;
function cleanPass(v) {   // without invisible characters, curly quotes or long dashes, or spaces around it
  return String(v || "").normalize("NFKC").replace(PASS_INVISIBLE, "")
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'").replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"').replace(/[\u2010-\u2015\u2212]/g, "-").trim();
}
const PASS_QUOTED = /^(["'`])([\s\S]*)\1$/;
function normPass(v) { const t = cleanPass(v), q = t.match(PASS_QUOTED); return q ? q[2].trim() : t; }
function adminPasswords(env) { return ADMIN_PASS_VARS.map((n) => normPass(env[n])).filter(Boolean); }
// What /version says about each stored password (never the password itself): what is ignored, and anything still hard to type.
function passNotes(v) {
  const raw = String(v), ignored = [];
  if (raw !== raw.trim()) ignored.push("spaces or a line break around it");
  if (new RegExp(PASS_INVISIBLE.source).test(raw)) ignored.push("invisible characters");
  if (PASS_CURLY.test(raw)) ignored.push("curly quotes or long dashes");
  if (PASS_QUOTED.test(cleanPass(raw))) ignored.push("quotes around it");
  const odd = /[^\x20-\x7E]/.test(normPass(raw)) ? ["a character that isn't on a standard keyboard (an accented or look-alike letter): it must be typed exactly"] : [];
  return { ignored, odd };
}
function adminPassStatus(env) {
  const set = ADMIN_PASS_VARS.filter((n) => normPass(env[n]));
  // set in Cloudflare but holding no password (only quotes, spaces or invisible characters, e.g. ""): never accepted
  const blank = ADMIN_PASS_VARS.filter((n) => env[n] != null && String(env[n]) !== "" && !normPass(env[n]));
  const blankNote = blank.length ? ` (${blank.join(" and ")} ${blank.length > 1 ? "are" : "is"} set but holds no password, only quotes, spaces or invisible characters: not accepted)` : "";
  if (!set.length) return "not set (open mode)" + blankNote;
  const notes = set.map((n) => {
    const { ignored, odd } = passNotes(env[n]);
    return [ignored.length ? `${n} had ${ignored.join(", ")}: ignored` : "", ...odd.map((o) => `${n} has ${o}`)].filter(Boolean).join("; ");
  }).filter(Boolean);
  return set.join(" or ") + (notes.length ? ` (${notes.join("; ")})` : "") + blankNote
    + (env.ADMIN_PASSPHRASE ? " (ADMIN_PASSPHRASE is still set in Cloudflare but no longer used: it can be deleted)" : "");
}
// 🔓 A trainee is never signed out for being idle (the LSH Training Portal's rule): their session token runs 30 days
// (TRAINEE_SESSION_HOURS) and a page of the course that is open and in view renews it every 10 minutes (/api/auth/refresh,
// js/lsh-session.js), so a trainee who uses the course stays signed in. A trainer's sign-in lasts until 8 hours with no
// activity (SESSION_IDLE_HOURS, renewed the same way): it opens every trainee's record. Closing the tab or the browser signs
// no one out; Log out and a revoked trainee end the session at once.
const SESSION_IDLE_HOURS = 8;
const TRAINEE_SESSION_HOURS = 30 * 24;
const sessionHours = (role) => (role === "t" ? TRAINEE_SESSION_HOURS : SESSION_IDLE_HOURS);
/* ---------- 🧑‍💼 the staff edition: the same course, self-paced, for LSH staff ----------
   Staff open it from the course's Staff card on the LSH Training Portal, whose ticket names STAFF_TOPIC. Their records are kept
   apart from the trainees' under STAFF_PREFIX, and so are the admin's lists when an admin opens that card: the whole request runs
   on a storage that reads and writes there. A staff session's token is signed with its own key and its signature starts "staff-",
   so a trainee's token never opens a staff record nor the other way round. The page takes out what a trainer runs
   (js/lsh-staff.js). A request that is neither goes through exactly as before. */
const STAFF_PREFIX = "eapastaff:", STAFF_TOPIC = "STAFF EA  PA TRAINING-OUTSOURCED MANP", STAFF_SIG = "staff-";
const SHARED_KEYS = ["settings:tools", "settings:cms", "settings:certificate", "settings:feedback-style"];   // the course's own links and certificate: one set for both
function staffStore(kv) {
  if (!kv) return kv;
  const own = "", at = (k) => (SHARED_KEYS.includes(String(k).slice(own.length)) ? String(k) : String(k).startsWith(own) ? STAFF_PREFIX + String(k).slice(own.length) : STAFF_PREFIX + "other:" + k);
  // no trainer opens days or videos here: they read as open
  const OPEN = JSON.stringify({ all: Array.from({ length: 31 }, (_, i) => i), batches: {} }), open = [own + "settings:openvideos", own + "settings:opendays"];
  return { get: async (k, o) => (open.includes(k) ? OPEN : kv.get(at(k), o)), put: (k, v, o) => kv.put(at(k), v, o), delete: (k) => kv.delete(at(k)),
    list: async (o = {}) => { const l = await kv.list(Object.assign({}, o, { prefix: at(o.prefix || own) }));
      return Object.assign({}, l, { keys: l.keys.map((x) => Object.assign({}, x, { name: own + x.name.slice(STAFF_PREFIX.length) })) }); } };
}
async function editionEnv(request, env) {
  const asStaff = () => Object.assign({}, env, { LSH_STAFF: true, LSH_KV: staffStore(env.LSH_KV) });
  const parts = (request.headers.get("Authorization") || "").replace(/^Bearer /, "").split(".");
  if (parts.length === 4) return parts[3].startsWith(STAFF_SIG) ? asStaff() : env;
  if (request.method === "POST" && new URL(request.url).pathname === "/api/auth/portal") {
    // only which edition the ticket asks for: readPortalTicket checks its signature
    try { const { ticket } = await request.clone().json();
      const t = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(ticket).split(".")[0].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
      if (t && t.p === STAFF_TOPIC) return asStaff(); } catch (e) {}
  }
  return env;
}
async function signToken(env, body) { return env.LSH_STAFF ? STAFF_SIG + await hmac("staff:" + secretOf(env), body) : hmac(secretOf(env), body); }
async function makeToken(env, role, subject, hours = sessionHours(role)) {
  const exp = Date.now() + hours * 3600 * 1000;
  const body = `${role}.${encodeURIComponent(subject)}.${exp}`;
  return `${body}.${await signToken(env, body)}`;
}
async function readToken(env, request) {
  const h = request.headers.get("Authorization") || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  const parts = t.split(".");
  if (parts.length !== 4) return null;
  const [role, subj, exp, sig] = parts;
  if (Date.now() > Number(exp)) return null;
  const good = await signToken(env, `${role}.${subj}.${exp}`);
  if (!safeEqual(good, sig)) return null;
  return { role, id: decodeURIComponent(subj) };
}
function safeEqual(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/* ---------- trainee IDs (must match the portal's generateTraineeId) ---------- */
function slugPart(t) {
  return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
/* A Batch ID is B + the date the batch started, as MMDDYY: B100926 for 9 October 2026. The same rule on every
   LSH platform (canonicalBatch in the CMS's functions/_utils.js). Whatever is typed — any capitals, spaces or
   dashes, the B left off, a four-digit year, or the older long forms B09102026 and B09102026-LSHTRAINEE-001 —
   reads as that one form, so B100926, "b 10-09-26" and B10092026 are the same batch. A Batch ID given out
   before as B + DDMMYY reads the same as before. "" when it isn't a real date. */
const batchRealDay = (mm, dd, yy) => { const d = new Date(Date.UTC(2000 + yy, mm - 1, dd)); return mm >= 1 && mm <= 12 && dd >= 1 && d.getUTCMonth() === mm - 1; };
function canonicalBatch(raw) {
  const v = String(raw || "").toUpperCase().replace(/[\s\-]/g, "");
  const m = /^B?(\d{2})(\d{2})(\d{4}|\d{2})(?:LSH[A-Z]*\d+)?$/.exec(v);
  if (!m) return "";
  const yy = m[3].slice(-2);
  if (!batchRealDay(+m[1], +m[2], +yy) && !batchRealDay(+m[2], +m[1], +yy)) return "";
  return `B${m[1]}${m[2]}${yy}`;
}
// The same Batch ID whatever its form. An older code that isn't a date (B1, a guest account's) compares as
// typed, so a trainee registered under one still matches their own records.
const batchKey = (s) => slugPart(canonicalBatch(s) || s);
// A trainee's record id. newId uses the Batch ID in its one form, so the same batch typed differently is the
// same record; rawId is the id a record made before this rule got from the batch exactly as it was typed, and
// legacyId the older name-only id. traineeSession tries all three, so nobody's records are left behind.
function candidateIds(name, batch) {
  let slug = slugPart(name).slice(0, 40);
  if (!slug) { let h = 0; for (const c of String(name || "")) h = (h * 31 + c.codePointAt(0)) >>> 0; slug = "trainee-" + h.toString(36); }
  const b = slugPart(canonicalBatch(batch) || batch).slice(0, 20), raw = slugPart(batch).slice(0, 20);
  return { newId: b ? `${slug}--${b}` : slug, rawId: raw ? `${slug}--${raw}` : slug, legacyId: slugPart(name).slice(0, 40) || "trainee" };
}


/* ---------- a trainee keeps their record when the Portal's batch differs ----------
   Trainee ids are name + batch. The Portal signs trainees in with its own batch codes (e.g. B091826), so a trainee
   registered here under another batch got a new, empty record and their progress stayed on the old one. On a Portal
   sign-in whose record is missing or has no progress, the trainee's other record with the same name (any batch) that has
   progress is used instead (the most recently active, if there are several), from then on: trainee-alias:<new id> points
   to it, its batch becomes the Portal's, and the empty duplicate is removed (its progress copy kept in backup:progress).
   Checked once per record (linkChecked), so it costs one KV list on a trainee's first Portal sign-in only. */
function hasProgress(r) {
  return !!r && (Object.values(r.dayProgress || {}).some((p) => p && (p.done || p.score)) || (r.submissions || []).length > 0 || Object.keys(r.practiceProgress || {}).length > 0);
}
async function linkSameName(env, who) {
  const { newId, legacyId } = candidateIds(who.name, who.batch);
  const alias = await env.LSH_KV.get(`trainee-alias:${newId}`);
  // (a link is to the same Portal account only, never to a namesake: data-safety review 2026-11-19)
  if (alias) { let ar = null; try { ar = JSON.parse((await env.LSH_KV.get(`trainee:${alias}`)) || "null"); } catch (e) { ar = null; }
    if (ar && (!ar.portalUid || !who.u || String(ar.portalUid) === String(who.u))) return alias; }
  const curRaw = await env.LSH_KV.get(`trainee:${newId}`), cur = curRaw ? JSON.parse(curRaw) : null;
  if (cur && (hasProgress(cur) || cur.linkChecked)) return "";
  if (!cur) {   // the old name-only record, when its batch matches, is already found by traineeSession
    const l = await env.LSH_KV.get(`trainee:${legacyId}`), lr = l ? JSON.parse(l) : null;
    if (lr && (!lr.batch || slugPart(lr.batch) === slugPart(who.batch))) return "";
  }
  const slug = newId.includes("--") ? newId.slice(0, newId.indexOf("--")) : legacyId;
  const ids = [];
  let cursor;
  do { const r = await env.LSH_KV.list({ prefix: `trainee:${slug}--`, cursor }); r.keys.forEach((k) => ids.push(k.name.slice(8))); cursor = r.list_complete ? null : r.cursor; } while (cursor);
  if (!ids.includes(legacyId)) ids.push(legacyId);
  let best = null;
  for (const id of ids) {
    if (id === newId) continue;
    const raw = await env.LSH_KV.get(`trainee:${id}`), r = raw ? JSON.parse(raw) : null;
    if (!r || r.rejected || r.approved !== true || !hasProgress(r) || !who.u || String(r.portalUid || "") !== String(who.u)) continue;
    if (!best || new Date(r.lastActive || 0) > new Date(best.lastActive || 0)) best = r;
  }
  if (!best) {
    if (cur) { cur.linkChecked = true; await env.LSH_KV.put(`trainee:${newId}`, JSON.stringify(cur)); }
    return "";
  }
  await env.LSH_KV.put(`trainee-alias:${newId}`, best.id);
  if (cur) {
    const p = await dataGet(env, `progress:${newId}`);
    if (p) await env.LSH_KV.put(`backup:progress:${newId}`, p);
    await dataDelete(env, `progress:${newId}`);
    await env.LSH_KV.delete(`trainee:${newId}`);
  }
  const rec = Object.assign({}, best, { batch: who.batch, approved: best.approved === true || !best.rejected, linkedFrom: newId, linkChecked: true });
  await env.LSH_KV.put(`trainee:${best.id}`, JSON.stringify(rec));
  return best.id;
}

/* ---------- Main Portal sign-in: the LSH Training Portal signs a trainee or an admin in, this site trusts its ticket ----------
   ticket = "<base64url JSON {first, last, b, exp}>.<HMAC-SHA256 of that text, keyed with PORTAL_SSO_SECRET>"
   (an administrator's ticket is {r: "a", exp}: they were signed in on the Portal with the master admin password).
   exp is epoch milliseconds; a ticket is good for a few minutes, so a copied link is no use later. */
const PORTAL_TICKET_MAX_MS = 10 * 60 * 1000;
// The Portal secret, without any space or line break pasted around it (the Portal does the same).
function portalSecret(env) { return String(env.PORTAL_SSO_SECRET || "").trim(); }
/* Single sign-on: the LSH Training Portal is the only way a trainee gets in, on every LSH platform. The same
   rule as the CMS (portalOnly in its functions/_portal.js): on as soon as this program has an admin password,
   whether or not the Portal secret is set yet. A name + batch typed at /api/auth/trainee is refused — the
   sign-in screen hasn't offered that form since js/portal-gate.js took it over — and only a trainee already
   signed in on this device can renew their session that way.
   PORTAL_SSO_SECRET (the same value as the Portal's) is what lets a Portal ticket be checked, so until it is
   set here no trainee can be signed in at all: /api/auth/portal says so plainly (portal-secret-missing) and
   /api/auth/status reports portalSecret false, which the sign-in screen shows an administrator.
   PORTAL_ONLY=off is the way back to the old name + batch sign-in; leave it unset in production. */
function portalOnly(env) { return !!(adminPass(env) && String(env.PORTAL_ONLY || "").trim().toLowerCase() !== "off"); }
// why (optional) gets why a ticket was refused: "format", "signature" (the Portal and this program don't share the same secret) or "expired".
// An administrator's Portal ticket signs in once: its signature is remembered for 10 minutes (longer than the ticket
// lives), and a second use is refused.
/* ⏱ One Portal sign-in reads the trainee's alias and record in linkSameName and again in traineeSession: a KV store for the
   one request that reads each key once (a read in flight is shared) and forgets a key it writes or deletes, so a write is
   read back from KV as before. list goes straight through. */
function requestKV(kv) {
  const seen = new Map();
  return {
    get: (k, o) => {
      if (o !== undefined) return kv.get(k, o);
      if (!seen.has(k)) seen.set(k, kv.get(k).catch((e) => { seen.delete(k); throw e; }));
      return seen.get(k);
    },
    put: (k, v, o) => { seen.delete(k); return kv.put(k, v, o); },
    delete: (k) => { seen.delete(k); return kv.delete(k); },
    list: (o) => kv.list(o)
  };
}
async function useTicketOnce(kv, ticket) {
  if (!kv) return true;
  const key = "sso-used:" + String(ticket || "").split(".").pop().slice(0, 43);
  if (await kv.get(key)) return false;
  await kv.put(key, "1", { expirationTtl: 600 });
  return true;
}
/* 🔒 Admin password lockout: the 400 ms wait alone let anyone try ~150 passwords a minute for ever. Failed admin
   sign-ins are counted per client address (CF-Connecting-IP) in admin-fail:<ip> = {n, at}, kept ADMIN_LOCK_MIN minutes
   from the last failure; at ADMIN_LOCK_AFTER failures that address is refused (429) until the record runs out. Only a
   failure writes (and a success after failures clears it), and a refused try writes nothing, so a lockout costs no KV
   writes. (Trainees never reach this: they come in with a Portal ticket.) */
const ADMIN_LOCK_AFTER = 10, ADMIN_LOCK_MIN = 15;
const adminFailKey = (request) => "admin-fail:" + String(request.headers.get("CF-Connecting-IP") || "unknown").slice(0, 64);
async function adminFails(kv, key) {
  if (!kv) return null;
  try { const v = JSON.parse((await kv.get(key)) || "null"); return v && typeof v.n === "number" ? v : null; } catch (e) { return null; }
}
function adminLockedFor(f, now) {   // minutes left on a lockout, 0 if none
  if (!f || f.n < ADMIN_LOCK_AFTER) return 0;
  const left = ADMIN_LOCK_MIN * 60000 - (now - (f.at || 0));
  return left > 0 ? Math.ceil(left / 60000) : 0;
}
/* 🎯 A Portal ticket names the program it was made for (p: the topic key, functions/api/launch.js makeTicket). This
   program refuses a ticket whose p is another program, a tool, or a course's tool link (p "tool"): why.r "audience", so
   Program Access on the Portal stays the one gate. A ticket with no p is still taken, so nobody is locked out whichever
   side deploys first: tickets are signed by the Portal and the courses only and live 5 minutes, and once the Portal and
   the courses' tool tickets carry p, no ticket without one is made any more. */
const PORTAL_TOPIC = "EA  PA TRAINING-OUTSOURCED MANP";
// SSO_REQUIRE_AUDIENCE=1 refuses a ticket with no p too: set it on every program once the Portal and every program (whose
// tool tickets now carry p) are deployed, so no ticket without an audience is taken any more.
function ticketAudienceOk(env, t) {
  if (t && t.p != null) return String(t.p) === (env && env.LSH_STAFF ? STAFF_TOPIC : PORTAL_TOPIC);
  return String((env && env.SSO_REQUIRE_AUDIENCE) || "").trim() !== "1";
}
async function readPortalTicket(env, ticket, why = {}) {
  if (!portalSecret(env)) { why.r = "format"; return null; }
  const parts = String(ticket || "").split(".");
  if (parts.length !== 2) { why.r = "format"; return null; }
  const good = await hmac("portal-sso:" + portalSecret(env), parts[0]);
  if (!safeEqual(good, parts[1])) { why.r = "signature"; return null; }
  let t; try { t = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(parts[0].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))); } catch (e) { why.r = "format"; return null; }
  const exp = Number(t && t.exp);
  if (!exp || Date.now() > exp || exp - Date.now() > PORTAL_TICKET_MAX_MS) { why.r = "expired"; return null; }
  if (!ticketAudienceOk(env, t)) { why.r = "audience"; return null; }
  if (t.r === "s") return { system: true };   // the Portal's own server-side tools (sign-in check, registration import): never given to a person
  if (t.r === "a") return { admin: true, name: String(t.n || "").trim().slice(0, 60) };   // an administrator signed in on the Portal (their own admin account)
  const first = String(t.first || "").trim(), last = String(t.last || "").trim(), batch = String(t.b || "").trim();
  if (!first || !last || !batch) return null;
  // full: the whole name as registered on the Portal (a middle initial, a suffix), shown as the trainee's fullName; the
  // ID stays first + last name + batch, so a trainee never gets a second account from it
  const full = String(t.full || "").replace(/\s+/g, " ").trim().slice(0, 120);
  // u: the trainee's Portal account id, kept on the record (portalUid): a Batch ID move follows it, never a name alone
  const u = String(t.u == null ? "" : t.u).trim().slice(0, 80);
  return { name: `${first} ${last}`, first, last, batch, full, u };
}
// Like readToken, for a trainee's renewal by name + batch (and with PREVIOUS_SESSION_SECRET, below). A token that has
// run out isn't renewed: that is 30 days without opening the course (TRAINEE_SESSION_HOURS), and the trainee comes back in from the
// Portal. (It was kept 60 days after it ran out, so a trainee was never signed out.)
const TOKEN_GRACE_MS = 0;
async function readTraineeTokenGrace(env, request) {
  const h = request.headers.get("Authorization") || "";
  const parts = (h.startsWith("Bearer ") ? h.slice(7) : "").split(".");
  if (parts.length !== 4 || parts[0] !== "t") return null;
  const [role, subj, exp, sig] = parts;
  if (Date.now() > Number(exp) + TOKEN_GRACE_MS) return null;
  const msg = `${role}.${subj}.${exp}`;
  // A trainee session signed before the signing secret changed (e.g. the admin password, when SESSION_SECRET isn't set)
  // still renews with PREVIOUS_SESSION_SECRET, the old value: renewal only, trainee sessions only (never admin), so a
  // changed password doesn't sign every trainee out. Remove it from Cloudflare once everyone has been back.
  if (safeEqual(await signToken(env, msg), sig)) return { role, id: decodeURIComponent(subj) };
  // the value as stored, and without spaces, a line break or quotes pasted around it (either may be how it signed before)
  const raw = String(env.PREVIOUS_SESSION_SECRET || "");
  const prevs = [...new Set([raw, raw.trim(), normPass(raw)])].filter((p) => p && p !== secretOf(env));
  let ok = false;
  for (const p of prevs) if (safeEqual(await hmac(p, msg), sig)) { ok = true; break; }
  if (!ok) return null;
  return { role, id: decodeURIComponent(subj) };
}

/* ---------- trainees' saved progress lives in R2 ----------
   Free Workers KV allows 1,000 writes a day for the whole account, and this namespace is shared with the
   other LSH courses (ft:, cm:, pd:, md:). A trainee's progress (progress:<id>, the copy of their work the
   portal saves a few seconds after each change) is by far the most-written record, so with the R2 binding
   (DOCUMENTS, bucket lshtraining) it's kept in R2 under eapa/ (about a million writes a month free).
   - KV still gets a copy at most once a day per trainee (R2_KV_COPY_MS), so the nightly backup
     (.github/scripts/backup.mjs, which exports KV) has everyone's progress from the last day.
   - A record saved before the move, or one not yet copied over, is read from KV.
   - Everything else stays in KV: the LSH Training Portal reads trainee:, feedback:, tfeedback: and
     checkin: from the namespace directly (its program progress and attendance pages).
   Without the R2 binding everything stays in KV, as before. */
const R2_ROOT = "eapa/";
const r2Root = (env) => (env.LSH_STAFF ? "eapastaff/" : R2_ROOT);   // 🧑‍💼 the staff edition's own folder
const R2_KV_COPY_MS = 20 * 3600 * 1000;
const inR2 = (env, key) => !!env.DOCUMENTS && key.startsWith("progress:");
async function dataGet(env, key) {
  if (inR2(env, key)) {
    const obj = await env.DOCUMENTS.get(r2Root(env) + key);
    if (obj) return obj.text();
  }
  return env.LSH_KV.get(key);
}
async function dataPut(env, key, value) {
  if (!inR2(env, key)) return env.LSH_KV.put(key, value);
  const prev = await env.DOCUMENTS.head(r2Root(env) + key);
  let kvAt = Number((prev && prev.customMetadata && prev.customMetadata.kvAt) || 0);
  if (Date.now() - kvAt >= R2_KV_COPY_MS) {
    try { await env.LSH_KV.put(key, value); kvAt = Date.now(); } catch (e) { /* KV's writes ran out for the day: the save still goes to R2, and the next one copies it */ }
  }
  await env.DOCUMENTS.put(r2Root(env) + key, value, { httpMetadata: { contentType: "application/json" }, customMetadata: { kvAt: String(kvAt) } });
}
async function dataDelete(env, key) {
  if (inR2(env, key)) await env.DOCUMENTS.delete(r2Root(env) + key);
  await env.LSH_KV.delete(key);   // and the copy (or the record from before the move), or it would be read back
}

/* ---------- a trainee's progress never shrinks in their own save ----------
   A device that signed in without its progress (a fresh browser, a failed restore) would otherwise write an empty
   day list over the real one. Trainees can't un-finish a day (Retake only redoes the quiz), so a trainee's save keeps
   every day, practice tool and saved submission already on record; a trainer (admin) can still change anything. */
function daysDone(dp) { return Object.values(dp || {}).filter((p) => p && p.done).length; }
function keepProgress(existing, merged) {
  for (const f of ["dayProgress", "practiceProgress"]) {
    const had = existing[f] && typeof existing[f] === "object" ? existing[f] : null;
    if (!had) continue;
    const now = merged[f] && typeof merged[f] === "object" ? merged[f] : {};
    for (const [k, v] of Object.entries(had)) {
      if (!(k in now) || !now[k]) now[k] = v;
      else if (v && v.done && !now[k].done) now[k] = Object.assign({}, now[k], { done: true, score: Math.max(Number(v.score) || 0, Number(now[k].score) || 0) || v.score });
    }
    merged[f] = now;
  }
  for (const f of ["submissions", "roleplayHistory"]) {
    if (Array.isArray(existing[f]) && (!Array.isArray(merged[f]) || merged[f].length < existing[f].length)) merged[f] = existing[f];
  }
}

/* ---------- what a trainee may touch ---------- */
const PUBLIC_READ = [/^blueprint:meta$/, /^settings:(feedback|certificate|openvideos)$/, /^surprise-task-day\d+$/, /^extralessons:day\d+$/, /^lessonx:day\d+$/, /^extraquiz:day\d+$/, /^handouts:links$/];
const OWN = (id) => [`trainee:${id}`, `progress:${id}`, `feedback:${id}`, `focus:${id}`];
// (name, firstName, lastName, batch, fullName, portalUid, batchFrom: who the record is, set from the Portal's ticket and by a trainer:
// a trainee who could change them could pass for someone else. Security review 2026-11-19.)
const FIRST_WRITE_FIELDS = ["name", "firstName", "lastName", "batch"];
const PROTECTED_TRAINEE_FIELDS = ["name", "firstName", "lastName", "batch", "fullName", "portalUid", "batchFrom", "batchMovedAt", "approved", "rejected", "archived", "labAttemptsResetAt", "certTrainer", "aiReview", "flaggedInvalidInput", "assignedRoleplay", "registeredAt", "unlockedDays", "unlockedDaysAt", "labResetActions"];

function canRead(tok, key) {
  if (tok.role === "a") return true;
  // callsim:<id>: their graded calls from the Call Sim (☎ LSH Voice), kept by the Training Portal (read only: traineeWrite refuses it)
  // simresults:<id>: their Portal simulator grades (the Executive Week calendar, the Backup Drive), kept by the Portal (read only too)
  // (scfb:<id>: a trainer's 💬 feedback on each graded piece of their Scorecard, js/lsh-scorecard.js: theirs to read, a trainer's to write)
  return OWN(tok.id).includes(key) || key === `scfb:${tok.id}` || key === `progress-restore:${tok.id}` || key === `callsim:${tok.id}` || key === `simresults:${tok.id}` || PUBLIC_READ.some((re) => re.test(key));
}
async function traineeWrite(env, tok, key, value) {
  const id = tok.id;
  let incoming; try { incoming = JSON.parse(value); } catch (e) { return "Invalid JSON"; }
  if (key === `progress:${id}`) {   // their own copy, saved as is
    // A save with fewer finished days than the copy it replaces (a device that signed in without its progress) first
    // keeps that copy in backup:progress:<id>, so Admin → ♻ Restore progress can bring it back. Rare, so KV writes stay low.
    try {
      const prevRaw = await dataGet(env, key), prev = prevRaw ? JSON.parse(prevRaw) : null;
      const had = daysDone(prev && prev.data && prev.data["day-progress"]), now = daysDone(incoming && incoming.data && incoming.data["day-progress"]);
      if (had > now) {
        const bRaw = await env.LSH_KV.get(`backup:progress:${id}`), b = bRaw ? JSON.parse(bRaw) : null;
        if (!b || daysDone(b.data && b.data["day-progress"]) <= had) await env.LSH_KV.put(`backup:progress:${id}`, prevRaw);
      }
    } catch (e) { /* never block a save over its backup */ }
    await dataPut(env, key, value); return null;
  }
  const existingRaw = await env.LSH_KV.get(key);
  const existing = existingRaw ? JSON.parse(existingRaw) : null;
  if (key === `trainee:${id}`) {
    // Trainees keep their own record current, but can never change approval, attempts resets, etc.
    const merged = Object.assign({}, incoming);
    // (a brand-new record's own name and batch are taken from its first write; after that they are the Worker's)
    PROTECTED_TRAINEE_FIELDS.forEach((f) => { if (existing && f in existing) merged[f] = existing[f]; else if (existing || !FIRST_WRITE_FIELDS.includes(f)) delete merged[f]; });
    if (!existing) { merged.approved = false; merged.registeredAt = new Date().toISOString(); }
    if (existing) keepProgress(existing, merged);
    merged.id = id;
    await env.LSH_KV.put(key, JSON.stringify(merged)); return null;
  }
  if (key === `feedback:${id}`) {
    // Trainees (auto-review) may add days and mark reviews read — never rewrite a trainer's review.
    const out = existing && existing.days ? JSON.parse(JSON.stringify(existing)) : { days: {} };
    const inDays = (incoming && incoming.days) || {};
    for (const [d, v] of Object.entries(inDays)) {
      const cur = out.days[d];
      const trainerOwned = cur && (cur.editedByTrainer || (cur.status === "sent" && !cur.auto));
      if (trainerOwned) { if (v && v.readAt && !cur.readAt) cur.readAt = v.readAt; continue; }
      if (v && typeof v === "object") { delete v.editedByTrainer; out.days[d] = v; }
    }
    await env.LSH_KV.put(key, JSON.stringify(out)); return null;
  }
  if (key === `focus:${id}`) {
    // Trainees may only mark trainer focus items as seen/done.
    const out = existing && Array.isArray(existing.items) ? existing : { items: [] };
    const byId = Object.fromEntries(((incoming && incoming.items) || []).map((x) => [x.id, x]));
    out.items.forEach((x) => { const u = byId[x.id]; if (u) { x.seenAt = u.seenAt || x.seenAt || null; x.doneAt = u.doneAt || null; } });
    await env.LSH_KV.put(key, JSON.stringify(out)); return null;
  }
  if (/^tfeedback:[a-z0-9]+$/.test(key) || /^cert:LSH-EAPA-\d{4}-[A-Z0-9]{6}$/.test(key)) {
    if (existing && /^tfeedback:/.test(key)) return "Already submitted";
    // a certificate record is the trainee's own: a new one, or one already issued to them (never someone else's)
    if (/^cert:/.test(key) && ((existing && existing.traineeId !== id) || (incoming && incoming.traineeId !== id))) return "Not allowed";
    await env.LSH_KV.put(key, value); return null;
  }
  return "Not allowed";
}

/* ---------- Google Gemini (free tier): the fallback after Claude (see callAI) ----------
   The portal sends a simple {messages, system, max_tokens} request; this translates it to Gemini's
   generateContent and the reply back. Models: see geminiModels (chat starts on Flash-Lite),
   each falling back to the next model, then the next key, if busy or unavailable. */
// Every AI feature (chat, grading, tracker notes review, trainer tools) shares one pool of keys.
// Free-tier limits are per Google Cloud project, so each key should come from its own project.
// Every Gemini key set on this Worker is in the pool: GEMINI_API_KEY and any numbered one
// (GEMINI_API_KEY1, GEMINI_API_KEY14, …), read from the environment, so a key added in Cloudflare
// joins the rotation with no code change. Same rule as the CMS site's pool (functions/_ai.js).
// Numbered keys come in number order (…KEY9 before KEY10), the plain one first.
const geminiPool = (env) => Object.keys(env || {})
  .filter((n) => /^GEMINI_API_KEY\d*$/.test(n) && String(env[n] || "").trim())
  .sort((a, b) => (Number(a.slice(14)) || 0) - (Number(b.slice(14)) || 0));
const geminiKeyNames = (env) => geminiPool(env).filter((n, i, a) => a.findIndex((m) => env[m] === env[n]) === i);
const hasGemini = (env) => geminiKeyNames(env).length > 0;
// Per Worker instance: which key the next request starts on, and keys resting after a limit.
// A per-minute limit rests the key for a minute; a daily limit for an hour; a rejected key for 10 minutes.
let geminiTurn = Math.floor(Math.random() * 1000);
const geminiRest = new Map();   // "<key name>|<model>" or "<key name>|*" → rest until (ms)
const resting = (name, model) => Math.max(geminiRest.get(name + "|*") || 0, geminiRest.get(name + "|" + model) || 0) > Date.now();
function geminiKeyOrder(env) {
  const names = geminiKeyNames(env);
  const start = names.length ? geminiTurn++ % names.length : 0;
  return [...names.slice(start), ...names.slice(0, start)];
}
const GEMINI_FLASH = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash"], GEMINI_LITE = "gemini-3.5-flash-lite";
const geminiModels = (env, feature) => (feature === "chat" || feature === "tracker" || !feature   // high-volume features start on Flash-Lite
  ? [GEMINI_LITE, ...GEMINI_FLASH]
  : [env.GEMINI_MODEL, ...GEMINI_FLASH, GEMINI_LITE]).filter((v, i, a) => v && a.indexOf(v) === i);

/* Gemini refuses some regions ("User location is not supported for the API use"). The Worker is placed in
   the US (wrangler.json), but placement is best-effort: a request can still run near the trainee. A refused
   call is sent again from GeminiRelay, a Durable Object pinned to western North America, and that Worker
   instance keeps using the relay from then on. */
let geminiViaRelay = false;
async function geminiFetch(env, url, init) {
  const viaRelay = () => {
    const ns = env.GEMINI_RELAY, id = ns.idFromName("gemini-relay-" + Math.floor(Math.random() * 4));
    return ns.get(id, { locationHint: "wnam" }).fetch("https://relay/", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, headers: init.headers, body: init.body })
    });
  };
  if (geminiViaRelay && env.GEMINI_RELAY) return viaRelay();
  const r = await fetch(url, init);
  if (r.status !== 400 || !env.GEMINI_RELAY) return r;
  const text = await r.text();
  if (!/location is not supported/i.test(text)) return new Response(text, { status: r.status, headers: { "Content-Type": "application/json" } });
  geminiViaRelay = true;
  return viaRelay();
}
export class GeminiRelay {
  constructor(state, env) {}
  async fetch(request) {
    const { url, headers, body } = await request.json();
    if (!/^https:\/\/generativelanguage\.googleapis\.com\//.test(String(url))) return new Response("Not allowed", { status: 403 });
    const r = await fetch(url, { method: "POST", headers, body });
    return new Response(await r.text(), { status: r.status, headers: { "Content-Type": "application/json" } });
  }
}

// The shared AI gateway (the Main Portal's /api/ai-gateway): when AI_GATEWAY_SECRET is set on this Worker, every AI call goes there
// and draws from the Portal's one master key pool and one shared budget (module "ea-pa") with the other programs, the CMS and the
// Portal's simulators. Without the secret this Worker still uses its own GEMINI_API_KEY pool, as before.
const gatewayOn = (env) => !!String((env && env.AI_GATEWAY_SECRET) || "").trim();
async function viaGateway(env, req, user) {
  const toText = (c) => typeof c === "string" ? c : (Array.isArray(c) ? c.map((p) => p && p.text ? p.text : "").join("\n") : "");
  const messages = (req.messages || []).map((m) => ({ role: m.role === "assistant" ? "model" : "user", text: toText(m.content) }));
  let r, data = null;
  try {
    r = await fetch(String(env.PORTAL_URL || "https://cm-training-activity.pages.dev").replace(/\/+$/, "") + "/api/ai-gateway", {
      method: "POST", headers: { "Content-Type": "application/json", "X-Gateway-Key": String(env.AI_GATEWAY_SECRET).trim() },
      body: JSON.stringify({ module: "ea-pa", user: String(user || "worker").slice(0, 80), system: toText(req.system), messages, maxTokens: Math.min(Math.max(Number(req.max_tokens) || 1024, 128), 4096) })
    });
    data = await r.json().catch(() => null);
  } catch (e) { return json({ error: { message: "The shared AI gateway is unreachable: " + (e && e.message || e) } }, 502); }
  if (data && data.success) return json({ content: [{ type: "text", text: data.text }], model: data.model, stop_reason: "end_turn", provider: "gemini-gateway" });
  const status = r.status === 429 ? 429 : (r.status === 401 || r.status === 501) ? 502 : (r.status || 502);
  return json({ error: { message: (status === 429 ? "rate limit (shared AI budget): " : "") + ((data && data.error) || "AI gateway error " + r.status) } }, status);
}

/* ---------- Anthropic Claude: the main AI ----------
   With ANTHROPIC_API_KEY set (a Secret in Cloudflare), every AI feature goes to Claude first: live chat and tracker reviews on
   Haiku (fast, high volume), grading and trainer tools on Sonnet (CLAUDE_MODEL, if set, is their first choice). If Claude is
   busy, limited or its key is refused, the request falls back to the Gemini pool (or the shared gateway) as before. */
// the key's name: ANTHROPIC_API_KEY, or another name it was saved under in Cloudflare
const CLAUDE_KEY_NAMES = ["ANTHROPIC_API_KEY", "ANTHROPIC_KEY", "CLAUDE_API_KEY", "CLAUDE_KEY", "ANTHROPIC_API_KEY1"];
const claudeKeyName = (env) => CLAUDE_KEY_NAMES.find((n) => String((env && env[n]) || "").trim()) || "";
const hasClaude = (env) => !!claudeKeyName(env);
const claudeModels = (env, feature) => (feature === "chat" || feature === "tracker" || !feature
  ? ["claude-haiku-5-5", "claude-sonnet-5-5"]
  : [env.CLAUDE_MODEL, "claude-sonnet-5-5", "claude-haiku-5-5"]).filter((v, i, a) => v && a.indexOf(v) === i);
async function callClaude(env, req) {
  const toText = (c) => typeof c === "string" ? c : (Array.isArray(c) ? c.map((p) => p && p.text ? p.text : "").join("\n") : "");
  // Claude needs turns that alternate and start with the user: merge neighbours with the same role
  const messages = [];
  for (const m of req.messages || []) {
    const role = m.role === "assistant" ? "assistant" : "user", text = toText(m.content);
    if (!text) continue;
    if (messages.length && messages[messages.length - 1].role === role) messages[messages.length - 1].content += "\n\n" + text;
    else messages.push({ role, content: text });
  }
  if (messages.length && messages[0].role !== "user") messages.unshift({ role: "user", content: "(conversation start)" });
  if (!messages.length) return { fail: { status: 400, msg: "Empty request" } };
  let system = toText(req.system);
  if (req.json) system = (system ? system + "\n\n" : "") + "Reply with valid JSON only: no prose and no code fences.";
  let last = null;
  for (const model of claudeModels(env, req.feature)) {
    const body = { model, max_tokens: Math.min(Math.max(Number(req.max_tokens) || 1024, 256), 16000), messages };
    if (system) body.system = system;
    let r, data;
    try {
      r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": String(env[claudeKeyName(env)]).trim(), "anthropic-version": "2026-10-21" },
        body: JSON.stringify(body)
      });
      data = await r.json().catch(() => ({}));
    } catch (e) { last = { status: 502, msg: "Claude unreachable: " + (e && e.message || e) }; continue; }
    if (r.ok) {
      const text = (data.content || []).filter((b) => b && b.type === "text").map((b) => b.text || "").join("");
      if (data.stop_reason === "refusal" || !text) { last = { status: 502, msg: `Claude returned no text (${data.stop_reason || "empty"})` }; continue; }
      return { ok: json({ content: [{ type: "text", text }], model: data.model || model, stop_reason: data.stop_reason === "max_tokens" ? "max_tokens" : "end_turn", provider: "anthropic" }) };
    }
    const msg = (data.error && data.error.message) || `Claude error ${r.status}`;
    last = { status: r.status, msg };
    if (r.status === 401 || r.status === 403) return { fail: { status: 502, msg: "Claude key rejected (ANTHROPIC_API_KEY): " + msg } };   // a bad AI key is not the trainee's sign-in
    if (r.status === 404 || r.status === 429 || r.status >= 500) continue;   // model unavailable, limited or busy: next model
    return { fail: last };                                                      // a bad request won't improve on another model
  }
  return { fail: last || { status: 502, msg: "Claude unavailable" } };
}
// The AI route: Claude first (when its key is set), then the Gemini pool or the shared gateway.
async function callAI(env, rawBody, user) {
  let req; try { req = JSON.parse(rawBody); } catch (e) { return json({ error: "Invalid request" }, 400); }
  let claudeFail = null;
  if (hasClaude(env)) {
    const c = await callClaude(env, req);
    if (c.ok) return c.ok;
    claudeFail = c.fail;
    if (claudeFail.status === 400) return json({ error: { message: claudeFail.msg } }, 400);
  }
  if (hasGemini(env) || gatewayOn(env)) return await callGemini(env, rawBody, user);
  if (claudeFail) return json({ error: { message: claudeFail.msg } }, claudeFail.status === 429 ? 429 : 502);
  return json({ error: "No AI key is configured on this Worker. Add ANTHROPIC_API_KEY as a Secret in Cloudflare." }, 500);
}

async function callGemini(env, rawBody, user) {
  let req; try { req = JSON.parse(rawBody); } catch (e) { return json({ error: "Invalid request" }, 400); }
  if (gatewayOn(env)) return await viaGateway(env, req, user);
  // Keys in turn (see geminiKeyOrder): when a key's free-tier limit is used up (429) or the key is
  // rejected, it rests and the next key takes the request.
  const keys = geminiKeyOrder(env);
  if (!keys.length) return json({ error: "No AI key is configured on this Worker. Add GEMINI_API_KEY as a Secret in Cloudflare." }, 500);
  const toText = (c) => typeof c === "string" ? c : (Array.isArray(c) ? c.map((p) => p && p.text ? p.text : "").join("\n") : "");
  const contents = (req.messages || []).map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: toText(m.content) }] }));
  const payload = {
    contents,
    // extra headroom: newer Gemini models may spend part of the budget "thinking" before answering
    generationConfig: { maxOutputTokens: Math.min(Math.max((Number(req.max_tokens) || 1024) * 2, 2048), 16384), temperature: typeof req.temperature === "number" ? Math.min(Math.max(req.temperature, 0), 1.5) : 0.7 }
  };
  if (req.json) payload.generationConfig.responseMimeType = "application/json";
  if (req.system) payload.systemInstruction = { parts: [{ text: toText(req.system) }] };
  // Google limits the 2.5 models to accounts that already used them; new projects use 3.8 Flash / 3.5 Flash-Lite.
  // Free tier: each model has its own quota. Flash-Lite allows about 500 requests a day and 15 a
  // minute; the Flash models only 20 a day and 5 a minute. So live chat (high volume) starts on
  // Flash-Lite, while grading and trainer tools (low volume) start on the Flash models for quality
  // and fall back to Flash-Lite when those run out. GEMINI_MODEL, if set, is the first choice for
  // grading and trainer tools only.
  const models = geminiModels(env, req.feature);
  let last = null, limit = null;
  // Each model is tried on every key before moving to the next model, so grading uses up the
  // Flash quota across all keys before falling back to Flash-Lite. Resting keys are skipped, so a
  // busy day costs one call per key, not a call to every key for every request.
  for (const model of models) {
    for (const name of keys.filter((n) => !resting(n, model))) {
      const apiKey = env[name];
      const p = JSON.parse(JSON.stringify(payload));
      if (/2\.5-flash/.test(model)) p.generationConfig.thinkingConfig = { thinkingBudget: 0 };   // 2.5: thinking off
      else p.generationConfig.thinkingConfig = { thinkingLevel: "low" };                         // 3.x: think briefly → much faster replies
      const send = (body) => geminiFetch(env, `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(body)
      });
      let r = await send(p);
      let data = await r.json().catch(() => ({}));
      if (r.status === 400 && /thinking/i.test((data.error && data.error.message) || "")) {   // model doesn't accept that setting → send without it
        delete p.generationConfig.thinkingConfig; r = await send(p); data = await r.json().catch(() => ({}));
      }
      if (r.ok) {
        const cand = (data.candidates || [])[0] || {};
        const text = ((cand.content && cand.content.parts) || []).filter((x) => !x.thought).map((x) => x.text || "").join("");
        if (!text) { last = { status: 502, msg: `Gemini returned no text (${cand.finishReason || "blocked"})` }; break; }   // same prompt on another key won't help: next model
        return json({ content: [{ type: "text", text }], model, stop_reason: cand.finishReason === "MAX_TOKENS" ? "max_tokens" : "end_turn", provider: "gemini" });
      }
      const msg = (data.error && data.error.message) || `Gemini error ${r.status}`;
      last = { status: r.status, msg };
      if (r.status === 429) {
        limit = last;
        geminiRest.set(name + "|" + model, Date.now() + (/per.?day|daily/i.test(msg) ? 3600000 : 60000));
        continue;                                                       // next key, same model
      }
      if ((r.status === 400 && /API key/i.test(msg)) || r.status === 401 || r.status === 403) {   // rejected key (or API not enabled in its project): rest it
        geminiRest.set(name + "|*", Date.now() + 600000);
        if (r.status !== 400) last = { status: 400, msg: "API key rejected: " + msg };
        continue;
      }
      if (r.status === 404) break;                                      // model not available: next model
      if ([500, 503].includes(r.status)) continue;                     // busy: next key
      return json({ error: { message: msg } }, r.status);               // anything else (e.g. a bad request) won't improve on another key
    }
  }
  if (limit) last = limit;   // report the limit, not a later model's 404
  if (!last) last = { status: 429, msg: "every Gemini key is resting after reaching its limit — try again in a minute" };
  const status = last.status === 400 && /API key/i.test(last.msg) ? 502 : last.status;   // 502, not 401: a bad AI key is not a portal sign-in problem
  return json({ error: { message: (status === 502 && /API key/i.test(last.msg) ? "invalid x-api-key (Gemini): " : status === 429 ? "rate limit (Gemini free tier): " : "") + last.msg } }, status);
}

async function listAll(env, prefix) {
  const keys = new Set(); let cursor;
  do { const r = await env.LSH_KV.list({ prefix, cursor }); r.keys.forEach((k) => keys.add(k.name)); cursor = r.list_complete ? null : r.cursor; } while (cursor);
  if (env.DOCUMENTS && ("progress:".startsWith(prefix) || prefix.startsWith("progress:"))) {   // and the progress kept in R2
    let c;
    do { const r = await env.DOCUMENTS.list({ prefix: r2Root(env) + prefix, cursor: c }); r.objects.forEach((o) => keys.add(o.key.slice(r2Root(env).length))); c = r.truncated ? r.cursor : null; } while (c);
  }
  return withoutBlocked(env, [...keys]);
}

/* ---------- 🚫 trainees whose access the LSH Training Portal closed ----------
   access:blocked = {ids: {"<trainee id>": {why: "offboarded", name, batch, at, by: "portal", reason, portalUser}}}, written by the
   Portal (its functions/_ft-block.js programBlock / programUnblock): a trainer revokes or suspends this program for a trainee on the
   Portal's Program Access, and it is taken off again when the access is granted or restored. The same list Standard Foundational
   Training keeps. A trainee on it leaves every list here: listAll drops every key of theirs, so every roster, Batch Sheet, ranking,
   Trainee Audit and scorecard leaves them out; a Portal ticket doesn't sign them in; and a session they already hold reads only their
   own record, shown not approved (rejected), so the page closes. The list is read at most once a minute per Worker instance.
   The same code is in every LSH course, and every new course keeps it: the contract is COURSE-PROGRAMS.md in the Training-Portal repo. */
const BLOCK_KEY = "access:blocked";
const BLOCK_MSG = "Your access to this program has been revoked. Contact your trainer if you believe this is a mistake.";
const BLOCKED_IN = { course: { at: 0, ids: {} }, staff: { at: 0, ids: {} } };
async function blockedIds(env, fresh) {
  const kv = env.LSH_KV, of = env.LSH_STAFF ? "staff" : "course";
  if (!kv) return {};
  if (fresh || Date.now() - BLOCKED_IN[of].at > 60000) {
    let v = null; try { v = JSON.parse((await kv.get(BLOCK_KEY)) || "null"); } catch (e) { v = null; }
    BLOCKED_IN[of] = { at: Date.now(), ids: (v && v.ids && typeof v.ids === "object") ? v.ids : {} };
  }
  return BLOCKED_IN[of].ids;
}
// the trainee id a key belongs to (trainee:<id>, progress:<id>, checkin:<day>:<id>…): its last part
const keyTrainee = (k) => String(k).slice(String(k).lastIndexOf(":") + 1);
// (listAll's keys, without any of a blocked trainee's)
async function withoutBlocked(env, keys) {
  const b = await blockedIds(env);
  return Object.keys(b).length ? keys.filter((k) => k === BLOCK_KEY || !b[keyTrainee(k)]) : keys;
}

/* ---------- 🕘 automatic Time In (read by the Training Portal /attendance.html) ----------
   A trainee's course calls /api/checkin on their first visit each day (Eastern time). The first call records
   checkin:<YYYY-MM-DD>:<id> = {timeIn, at, name, batch, training}, with the same in its KV metadata
   ({t, at, n, b, tr}) so the LSH Training Portal reads a whole day from one key list; kept 40 days. Each
   trainee has their own key, so a room signing in at once never overwrites one another. The attendance
   tab shows it until a trainer sets a Time In, and the Google Sheet gets it through the portal. */
function etNow(d) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const g = (t) => (p.find((x) => x.type === t) || {}).value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}
async function checkIn(kv, id, training) {
  const now = new Date(), et = etNow(now), key = `checkin:${et.date}:${id}`;
  const had = JSON.parse((await kv.get(key)) || "null");
  if (had) return { ok: true, date: et.date, timeIn: had.timeIn, already: true };
  const rec = JSON.parse((await kv.get(`trainee:${id}`)) || "null");
  if (!rec || rec.approved !== true || rec.archived) return { ok: false, error: "Not an approved trainee" };
  const v = { timeIn: et.time, at: now.toISOString(), name: String(rec.name || id).slice(0, 80), batch: String(rec.batch || "").slice(0, 24), training: String(training || "").slice(0, 160) };
  await kv.put(key, JSON.stringify(v), { expirationTtl: 40 * 86400, metadata: { t: v.timeIn, at: v.at, n: v.name, b: v.batch, tr: v.training } });
  return { ok: true, date: et.date, timeIn: v.timeIn };
}

export default {
  async fetch(request, env0) {
    const env = await editionEnv(request, env0);
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      const secure = !!adminPass(env);
      if (path === "/blueprint.pdf") {
        // The Platform Blueprint PDF, rebuilt automatically by the portal after each update (trainee-safe content).
        const raw = env.LSH_KV ? await env.LSH_KV.get("blueprint:pdf") : null;
        if (!raw) return new Response("The Platform Blueprint hasn't been generated yet — an admin opening the portal builds it automatically within a minute.", { status: 404, headers: { "Content-Type": "text/plain" } });
        const { b64, build } = JSON.parse(raw);
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        return new Response(bin, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="LSH_EA-PA_Platform_Blueprint_${build}.pdf"`, "Cache-Control": "no-cache" } });
      }
      if (path === "/version" || path === "/api/version") {
        // Diagnostic: shows which portal build is actually deployed.
        const page = await env.ASSETS.fetch(new Request(new URL("/", request.url)));
        const html = await page.text();
        const m = html.match(/APP_BUILD = "([^"]+)"/);
        const deployment = (env.CF_VERSION_METADATA && env.CF_VERSION_METADATA.id) || "unknown";
        // Signed out, only the build and the deployment (what open pages and the blueprint read): the rest names the secrets
        // and keys set on this Worker, so it is for a signed-in admin (🛡 Admin → ⚙ Settings & Reports → 🔧 Worker status,
        // which sends the admin's token). In open mode nothing is protected anyway, so everything is shown.
        const viewer = secure ? await readToken(env, request) : null;
        if (secure && !(viewer && viewer.role === "a")) {
          return new Response(`Portal build deployed: ${m ? m[1] : "unknown (old index.html — no build tag)"}\nDeployment: ${deployment}\nWorker: secure-mode worker.js\nDetails: for a signed-in admin, in Admin → Settings & Reports → Worker status.\n`, { headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
        }
        return new Response(`Portal build deployed: ${m ? m[1] : "unknown (old index.html — no build tag)"}\nDeployment: ${deployment}\nWorker: secure-mode worker.js\nSecure mode: ${adminPass(env) ? "ON" : "OFF"}\nAdmin password: ${adminPassStatus(env)}\nSessions signed with: ${env.SESSION_SECRET ? "SESSION_SECRET" : adminPass(env) ? "MASTER_ADMIN_PASSWORD (no SESSION_SECRET set: changing the password signs everyone out)" : "nothing (open mode)"}${env.PREVIOUS_SESSION_SECRET ? "; PREVIOUS_SESSION_SECRET renews trainee sessions signed before the change" : ""}\nAI provider: ${hasClaude(env) ? "Anthropic Claude, key " + claudeKeyName(env) + " (chat on " + claudeModels(env, "chat")[0] + ", grading on " + claudeModels(env, "grading")[0] + "), then " : ""}${hasGemini(env) ? "Google Gemini (chat starts on " + geminiModels(env, "chat")[0] + ", grading and trainer tools on " + geminiModels(env, "grading")[0] + ")" : "none — add GEMINI_API_KEY"}\nAI key pool: ${geminiPool(env).map((n) => `${n}${geminiKeyNames(env).includes(n) ? "" : " (same key as another)"}${resting(n, "*") ? " (resting)" : ""}`).join(", ") || "no keys set"}\n`, { headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
      }
      if (!path.startsWith("/api/")) {
        const res = await env.ASSETS.fetch(request);
        const type = res.headers.get("Content-Type") || "";
        if (!type.includes("text/html")) return res;
        // Never let browsers or the edge keep an old copy of the portal page.
        const h = new Headers(res.headers);
        h.set("Cache-Control", "no-cache, no-store, must-revalidate");
        return new Response(res.body, { status: res.status, headers: h });
      }
      if (request.method !== "POST") return json({ error: "POST only" }, 405);
      if (!env.LSH_KV && path.startsWith("/api/storage")) return json({ error: "LSH_KV namespace is not bound on this Worker." }, 500);

      /* ---------- auth ---------- */
      if (path === "/api/auth/status") return json({ secure, portalOnly: portalOnly(env), portalSecret: !!portalSecret(env) });
      if (path === "/api/auth/admin") {
        if (!secure) return json({ error: "not-configured" }, 501);
        const failKey = adminFailKey(request), fails = await adminFails(env.LSH_KV, failKey);
        const lockedMin = adminLockedFor(fails, Date.now());
        if (lockedMin) return new Response(JSON.stringify({ error: `Too many incorrect admin passwords from this connection. Admin sign-in is paused here for ${lockedMin} minute${lockedMin > 1 ? "s" : ""}; please try again then.`, code: "admin-locked", retryAfter: lockedMin * 60 }), { status: 429, headers: Object.assign({}, JSON_HEADERS, { "Retry-After": String(lockedMin * 60) }) });
        const { passphrase } = await request.json();
        await new Promise((r) => setTimeout(r, 400)); // slow down guessing
        const given = normPass(passphrase);
        if (!given || !adminPasswords(env).some((p) => safeEqual(given, p))) {
          // (a failure starts or adds to the count; a count whose 15 minutes ran out starts again at 1)
          const n = (fails && !(fails.n >= ADMIN_LOCK_AFTER) ? fails.n : 0) + 1;
          if (env.LSH_KV) await env.LSH_KV.put(failKey, JSON.stringify({ n, at: Date.now() }), { expirationTtl: ADMIN_LOCK_MIN * 60 });
          return json({ error: "Incorrect password" }, 401);
        }
        if (fails && env.LSH_KV) await env.LSH_KV.delete(failKey);
        return json({ token: await makeToken(env, "a", "admin", SESSION_IDLE_HOURS) });
      }
      // The trainee's session for a name + batch: their record id (new or legacy form) and token.
      const traineeSession = async (name, batch, id, linkedId, env1 = env) => {   // (env1: the Portal sign-in's requestKV)
        const { newId, rawId, legacyId } = candidateIds(name, batch);
        // the record this name + batch was linked to (linkSameName): the trainee's earlier record under another batch.
        // An alias written before Batch IDs were read in one form is under the id the batch got as it was typed.
        if (!linkedId && (!id || (id !== newId && id !== rawId && id !== legacyId))) {
          const al = (await env1.LSH_KV.get(`trainee-alias:${newId}`)) || (rawId !== newId ? await env1.LSH_KV.get(`trainee-alias:${rawId}`) : null);
          if (al && (!id || id === al)) linkedId = al;
        }
        if (linkedId) {
          // (the block list, read fresh, holds for a linked record too: platform QA 2026-11-19, EA / PA finding 5)
          if ((await blockedIds(env1, true))[linkedId]) return json({ error: BLOCK_MSG, code: "access-offboarded" }, 403);
          const ex = await env1.LSH_KV.get(`trainee:${linkedId}`);
          return json({ id: linkedId, token: await makeToken(env, "t", linkedId, sessionHours("t")), existing: ex ? JSON.parse(ex) : null });
        }
        let chosen = newId, existing = await env1.LSH_KV.get(`trainee:${newId}`);
        // a record made before Batch IDs were read in one form: keyed by the batch exactly as it was typed
        if (!existing && rawId !== newId) {
          const raw = await env1.LSH_KV.get(`trainee:${rawId}`);
          if (raw) { chosen = rawId; existing = raw; }
        }
        if (!existing) {
          const legacy = await env1.LSH_KV.get(`trainee:${legacyId}`);
          const lrec = legacy ? JSON.parse(legacy) : null;
          if (lrec && (!lrec.batch || batchKey(lrec.batch) === batchKey(batch))) { chosen = legacyId; existing = legacy; }
        }
        if (id && id !== chosen && id !== newId && id !== rawId && id !== legacyId) return json({ error: "Name/batch don't match this session" }, 403);
        if (id && (id === newId || id === rawId || id === legacyId)) chosen = id;
        if ((await blockedIds(env1, true))[chosen]) return json({ error: BLOCK_MSG, code: "access-offboarded" }, 403);
        return json({ id: chosen, token: await makeToken(env, "t", chosen, sessionHours("t")), existing: existing ? JSON.parse(existing) : null, batch: canonicalBatch(batch) || String(batch || "").trim() });
      };
      if (path === "/api/auth/trainee") {
        if (!secure) return json({ error: "not-configured" }, 501);
        const { name, batch, id } = await request.json();
        if (!name || !batch) return json({ error: "Name and batch are required" }, 400);
        const { newId, rawId, legacyId } = candidateIds(name, batch);
        if (portalOnly(env)) {
          // Trainees come in through the LSH Training Portal (/api/auth/portal). A name + batch typed here is
          // accepted only to renew the session of a trainee who is already signed in on this device.
          const own = await readTraineeTokenGrace(env, request);
          const alias = (await env.LSH_KV.get(`trainee-alias:${newId}`)) || (rawId !== newId ? await env.LSH_KV.get(`trainee-alias:${rawId}`) : null);
          if (!own || (own.id !== newId && own.id !== rawId && own.id !== legacyId && own.id !== alias)) return json({ error: "portal-required" }, 403);
        }
        // A new registration has to give the Batch ID in its one form: B + the date the batch started (MMDDYY).
        // Someone whose records are already here keeps signing in with the Batch ID they registered under.
        if (!canonicalBatch(batch)) {
          const known = (await Promise.all([newId, rawId, legacyId].map(k => env.LSH_KV.get(`trainee:${k}`)))).some(Boolean)
            || !!(await env.LSH_KV.get(`trainee-alias:${rawId}`)) || !!(await env.LSH_KV.get(`trainee-alias:${newId}`));
          if (!known) return json({ error: "batch-format" }, 400);
        }
        return traineeSession(name, batch, id);
      }
      if (path === "/api/auth/portal") {
        // The Main Portal's sign-in: a signed ticket says who the trainee is (their name and batch as registered there),
        // or that an administrator signed in on the Portal.
        if (!portalOnly(env)) return json({ error: "not-configured" }, 501);
        // Single sign-on is on, but this Worker has no PORTAL_SSO_SECRET, so no ticket can be checked and nobody
        // can be signed in. Say which setting is missing rather than letting it read as an expired link.
        if (!portalSecret(env)) return json({ error: "This program isn't connected to the LSH Training Portal yet. Please tell your administrator: PORTAL_SSO_SECRET needs to be set on this program's Worker, to the same value as the Portal's.", code: "portal-secret-missing" }, 503);
        const { ticket } = await request.json().catch(() => ({}));
        const why = {};
        const who = await readPortalTicket(env, ticket, why);
        // ⏱ A trainee's alias, record and the block list are read while the ticket is being taken (they don't depend on
        // it; a ticket already used is still refused below), and each is read once for the whole sign-in (requestKV).
        const kv1 = env.LSH_KV ? requestKV(env.LSH_KV) : null, env1 = kv1 ? Object.create(env, { LSH_KV: { value: kv1 } }) : env;
        if (who && kv1 && !who.system && !who.admin) {
          const { newId } = candidateIds(who.name, who.batch);
          [`trainee-alias:${newId}`, `trainee:${newId}`, BLOCK_KEY].forEach((k) => kv1.get(k).catch(() => {}));
        }
        if (!who) return json({ error: why.r === "signature"
          ? "The LSH Training Portal couldn't be verified (code: bad-signature). Please tell your administrator: the Portal and this program need the same sign-in secret."
          : why.r === "audience" ? "This sign-in link was made for another program or tool. Open this program from the LSH Training Portal's Training Directory."
          : "This sign-in link has expired. Open the program again from the LSH Training Portal.", code: why.r || "format" }, 401);
        // Every Portal ticket works once (a trainee's, a trainer's and the Sign-in check's), so a copy of the link (browser
        // history, a forwarded URL) can't sign anyone in again inside its 5 minutes.
        if (!(await useTicketOnce(env.LSH_KV, ticket))) return json({ error: "This sign-in link was already used. Open the program again from the LSH Training Portal.", code: "used" }, 401);
        if (who.system) return json({ admin: true, token: await makeToken(env, "a", "admin", SESSION_IDLE_HOURS) });
        if (who.admin) {
          // Single sign-on for trainers too: an administrator signed in on the Main Portal opens every program as a
          // trainer, with no second password here (the ticket was taken once, above).
          return json({ admin: true, name: who.name, token: await makeToken(env, "a", "admin", SESSION_IDLE_HOURS) });
        }
        const res = await traineeSession(who.name, who.batch, "", await linkSameName(env1, who), env1);
        if (res.status !== 200) return res;   // 🚫 (blocked: access-offboarded)
        const out = await res.json();
        // The Portal's approval is the only trainee approval: a trainee it signs in is approved here too
        // (unless an admin here rejected them), so this program never shows "Registration Pending Approval".
        const cur = out.existing;
        let save = false;
        if (!cur || (cur.approved !== true && !cur.rejected)) {
          // no trainee record under this id: an admin deleted it, or the Portal revoked the account. Progress left in R2 is theirs
          // (the Portal can't reach R2), so it must never come back to whoever registers under this name and batch next.
          // (platform QA 2026-11-19, EA / PA finding 3)
          // (data-safety review 2026-11-19: a KV read that missed a record written elsewhere a moment ago must not cost a trainee their
          // work, so the record is read a second time, and the progress is set aside for 30 days, where an admin can find it, rather
          // than deleted outright; it is never restored on its own)
          if (!cur && !(await env.LSH_KV.get(`trainee:${out.id}`))) {
            const left = await dataGet(env, `progress:${out.id}`);
            if (left) {
              await env.LSH_KV.put(`orphan:progress:${out.id}`, typeof left === "string" ? left : JSON.stringify(left), { expirationTtl: 30 * 24 * 3600 });
              await dataDelete(env, `progress:${out.id}`);
            }
          }
          const rec = Object.assign({}, cur || { id: out.id, linkChecked: true, name: who.name, firstName: who.first, lastName: who.last, batch: who.batch, registeredAt: new Date().toISOString() }, { approved: true });
          out.existing = rec; save = true;   // (saved once, below, with what the Portal adds)
        }
        // the full name as registered on the Portal (with a middle name or initial), kept beside the record's name
        // ... and the Portal account id (portalUid, set once) and the first and last name: who the record is, which the trainee
        // can't change here (PROTECTED_TRAINEE_FIELDS). Security and data-safety reviews 2026-11-19.
        if (out.existing) {
          const add = {};
          if (who.full && who.full !== who.name && out.existing.fullName !== who.full) add.fullName = who.full;
          if (who.u && !out.existing.portalUid) add.portalUid = who.u;
          if (!out.existing.firstName && !out.existing.lastName) { add.firstName = who.first; add.lastName = who.last; }
          if (Object.keys(add).length) { out.existing = Object.assign({}, out.existing, add); save = true; }
        }
        if (save) await env.LSH_KV.put(`trainee:${out.id}`, JSON.stringify(out.existing));
        return json(Object.assign(out, { name: who.name, first: who.first, last: who.last, batch: who.batch }, who.full ? { fullName: who.full } : {}));
      }

      if (path === "/api/ai-relay") {
        // The LSH Training Portal's simulators (Call Sim, Calendaring, Email Replies) run on
        // Cloudflare Pages, next to the trainee — and Gemini refuses some regions ("User location is
        // not supported", e.g. Hong Kong). The Portal sends those AI calls here instead, so they run
        // from this Worker's US placement with its key pool. Only with the shared AI_RELAY_SECRET.
        // (The Portal's server sends the relay key and no session token (its functions/_ai-gateway.js viaRelay), so this is
        // checked before the session: behind it every relayed call was refused 401 "Sign-in required" in secure mode.)
        const given = request.headers.get("X-Relay-Key") || "";
        if (!env.AI_RELAY_SECRET || !safeEqual(given, env.AI_RELAY_SECRET)) return json({ error: "Not allowed" }, 403);
        if (!hasClaude(env) && !hasGemini(env) && !gatewayOn(env)) return json({ error: "No AI key is configured on this Worker." }, 500);
        return await callAI(env, await request.text(), "portal-relay");
      }

      const tok = secure ? await readToken(env, request) : { role: "a", id: "open-mode" };
      if (!tok) return json({ error: "Sign-in required" }, 401);
      // 🚫 a trainee whose access the Portal closed: their own record only, shown not approved, so the page closes; nothing else
      if (tok.role === "t" && (await blockedIds(env))[tok.id]) {
        const b = await request.clone().json().catch(() => ({}));
        if (path === "/api/storage/get" && b.key === `trainee:${tok.id}`) {
          const rec = JSON.parse((await env.LSH_KV.get(b.key)) || "null");
          return json({ value: rec ? JSON.stringify(Object.assign({}, rec, { approved: false, rejected: true })) : null });
        }
        return json({ error: BLOCK_MSG, code: "access-offboarded" }, 403);
      }

      /* ---------- 🔓 a session in use is renewed (js/lsh-session.js): 30 days from now for a trainee, 8 hours for a trainer (sessionHours) ----------
         Only a token that is still good: one that has run out is never renewed,
         and a revoked trainee was turned away just above. */
      if (path === "/api/auth/refresh") {
        if (!secure) return json({ token: "" });
        return json({ token: await makeToken(env, tok.role, tok.id, sessionHours(tok.role)) });
      }

      /* ---------- 🕘 automatic Time In: a trainee's first visit today (see checkIn) ---------- */
      if (path === "/api/checkin") {
        if (env.LSH_STAFF) return json({ ok: false, error: "No attendance on the staff edition" });
        const b = await request.json().catch(() => ({}));
        const id = tok.role === "t" ? tok.id : (!secure && typeof b.id === "string" ? b.id.slice(0, 100) : "");
        if (!id) return json({ ok: false, error: "Trainees only" }, 403);
        return json(await checkIn(env.LSH_KV, id, b.training));
      }

      /* ---------- AI proxy (signed-in users only, so strangers can't spend your credits) ---------- */
      // (the path keeps its old name so pages already open in browsers keep working; /api/ai-relay is above, before the session)
      if (path === "/api/claude" || path === "/api/ai") {
        const body = await request.text();
        if (!hasClaude(env) && !hasGemini(env) && !gatewayOn(env)) return json({ error: "No AI key is configured on this Worker. Add ANTHROPIC_API_KEY as a Secret in Cloudflare." }, 500);
        return await callAI(env, body, tok && tok.id);
      }

      /* ---------- cohort ranking (first name + initial only) ---------- */
      if (path === "/api/ranking") {
        const me = tok.role === "t" ? JSON.parse((await env.LSH_KV.get(`trainee:${tok.id}`)) || "null") : null;
        // (the batch in its one form, batchKey: a batchmate whose record keeps an older spelling, B10092026 or "b 10-09-26", is
        // the same batch, as the trainer's Scorecard and Batch Folders group them)
        const batch = me ? batchKey(me.batch) : "";
        const out = [];
        for (const k of await listAll(env, "trainee:")) {
          const r = JSON.parse((await env.LSH_KV.get(k)) || "null");
          if (!r || r.approved !== true || r.archived) continue;
          if (batch && batchKey(r.batch) !== batch) continue;
          const parts = String(r.name || "Trainee").trim().split(/\s+/);
          const short = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
          const dp = {}; Object.entries(r.dayProgress || {}).forEach(([d, v]) => { if (v) dp[d] = { done: !!v.done, score: v.score, surpriseTaskScore: v.surpriseTaskScore }; });
          const pp = {}; Object.entries(r.practiceProgress || {}).forEach(([t, v]) => { if (v) pp[t] = { runs: v.runs || 0, bestScore: v.bestScore }; });
          out.push({ me: r.id === tok.id, id: r.id === tok.id ? tok.id : "", name: short, batch: r.batch || "", approved: true, dayProgress: dp, practiceProgress: pp });
        }
        return json({ batch: me ? me.batch : "", trainees: out });
      }

      /* ---------- storage ---------- */
      const body = await request.json().catch(() => ({}));
      const key = String(body.key || "");
      if (path === "/api/storage/get") {
        if (!key) return json({ error: "Missing key" }, 400);
        if (!canRead(tok, key)) return json({ error: "Not allowed" }, 403);
        return json({ value: await dataGet(env, key) });
      }
      if (path === "/api/storage/get-many") {
        // Several records in one request (the admin ledger, attendance, a trainee's tasks for every
        // day): every Worker request counts toward Cloudflare's daily limit for the whole account, so
        // lists aren't fetched one request per record. The same rule as /get for each key; a key
        // this user may not read is left out.
        const keys = Array.isArray(body.keys) ? body.keys.map((k) => String(k || "")) : [];
        if (!keys.length || keys.length > 100) return json({ error: "Send 1 to 100 keys" }, 400);
        const values = {};
        await Promise.all(keys.map(async (k) => { if (k && canRead(tok, k)) values[k] = await dataGet(env, k); }));
        return json({ values });
      }
      if (path === "/api/storage/set") {
        if (!key) return json({ error: "Missing key" }, 400);
        if (tok.role === "a") { await dataPut(env, key, body.value); return json({ ok: true }); }
        const err = await traineeWrite(env, tok, key, body.value);
        return err ? json({ error: err }, 403) : json({ ok: true });
      }
      if (path === "/api/admin/progress-copies") {
        // Admin → ♻ Restore progress: the older copies of a trainee's progress that /get can't reach (the daily KV copy
        // of the R2 record, and the backup kept when a save shrank it).
        if (tok.role !== "a") return json({ error: "Not allowed" }, 403);
        const id = String(body.id || "");
        if (!id) return json({ error: "Missing id" }, 400);
        const [current, daily, backup] = await Promise.all([dataGet(env, `progress:${id}`), env.LSH_KV.get(`progress:${id}`), env.LSH_KV.get(`backup:progress:${id}`)]);
        return json({ current, daily: daily !== current ? daily : null, backup });
      }
      if (path === "/api/storage/list") {
        if (tok.role !== "a") return json({ keys: [] });
        return json({ keys: await listAll(env, body.prefix || "") });
      }
      if (path === "/api/storage/delete") {
        if (tok.role !== "a") return json({ error: "Not allowed" }, 403);
        await dataDelete(env, key); return json({ ok: true });
      }
      return json({ error: "Unknown endpoint" }, 404);
    } catch (e) {
      return json({ error: "Unhandled Worker exception.", detail: String((e && e.stack) || e) }, 500);
    }
  }
};
