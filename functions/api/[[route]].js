/* API de Cogito (Cloudflare Pages Functions + D1).
   Tout ce qui compte est décidé ici : l'heure de départ, la vérification des réponses, le temps final. */
import { RIDDLES, PENALTY_MS, publicRiddle, solution, isCorrect, parisDate, dayIndex, ridFor, prevDay } from "../../lib/riddles.js";

const DEFAULT_START_DAY = "2026-11-30";
const COOKIE = "cg_s";
const SESSION_DAYS = 400;
const MAX_FAILS = 8, LOCK_MS = 15 * 60e3;

/* ---------- Base de données : les tables se créent toutes seules au premier appel ---------- */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE,
     pass_hash TEXT NOT NULL, salt TEXT NOT NULL, created_at INTEGER NOT NULL, fails INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS plays (user_id INTEGER NOT NULL, day TEXT NOT NULL, rid INTEGER NOT NULL, started_at INTEGER NOT NULL,
     wrong INTEGER NOT NULL DEFAULT 0, tries TEXT NOT NULL DEFAULT '[]', solved_at INTEGER, score INTEGER, PRIMARY KEY (user_id, day))`,
  `CREATE INDEX IF NOT EXISTS plays_day ON plays (day, score)`,
  `CREATE TABLE IF NOT EXISTS test_plays (user_id INTEGER NOT NULL, rid INTEGER NOT NULL, started_at INTEGER NOT NULL,
     wrong INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, rid))`,
];
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  schemaReady = true;
}

/* ---------- Petits outils ---------- */
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
const fail = (status, error) => json({ error }, status);
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const randomHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async s => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function hashPass(pass, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256));
}
const safeEqual = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const nameKey = n => n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const cleanName = n => String(n || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
const getCookie = (req, k) => (req.headers.get("cookie") || "").split(/;\s*/).map(c => c.split("=")).find(([a]) => a === k)?.[1] || null;
const sessionCookie = (token, maxAge) => `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
async function body(req) { try { return await req.json(); } catch { return {}; } }

function calendar(env, now = Date.now()) {
  const start = env.START_DAY || DEFAULT_START_DAY;
  const today = parisDate(new Date(now));
  const yday = prevDay(today);
  return { start, today, yday, n: dayIndex(today, start) + 1, rid: ridFor(today, start), ydayRid: ridFor(yday, start), ydayN: dayIndex(yday, start) + 1 };
}
const isAdmin = (env, user) => !!user && !!env.ADMIN_NAME && env.ADMIN_NAME.split(",").map(nameKey).includes(user.name_key);

async function currentUser(env, req) {
  const token = getCookie(req, COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return env.DB.prepare("SELECT u.id, u.name, u.name_key FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?")
    .bind(await sha256(token)).first();
}
async function openSession(env, userId) {
  const token = randomHex(32);
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?, ?, ?)").bind(await sha256(token), userId, Date.now()).run();
  return sessionCookie(token, SESSION_DAYS * 86400);
}

/* L'état d'une partie, tel que le téléphone a le droit de le voir. */
function playView(p, now) {
  if (!p) return null;
  const r = RIDDLES[p.rid];
  const v = { rid: p.rid, wrong: p.wrong, tries: JSON.parse(p.tries || "[]"), riddle: publicRiddle(r) };
  if (p.solved_at) return { ...v, status: "solved", score: p.score, ms: p.solved_at - p.started_at, solution: solution(r) };
  return { ...v, status: "playing", elapsed: now - p.started_at };
}

/* ---------- Routes ---------- */
const routes = {
  /* Entrer : connexion si le pseudo existe, sinon création du compte. */
  "POST enter": async ({ env, req }) => {
    const b = await body(req);
    const name = cleanName(b.name), pass = String(b.pass || "");
    if (name.length < 2) return fail(400, "Ton pseudo doit faire au moins 2 caractères.");
    if (pass.length < 4 || pass.length > 100) return fail(400, "Ton mot de passe doit faire au moins 4 caractères.");
    const key = nameKey(name), now = Date.now();
    const u = await env.DB.prepare("SELECT * FROM users WHERE name_key = ?").bind(key).first();
    if (!u) {
      if (b.mode === "login") return fail(404, "Aucun penseur ne porte ce pseudo. Vérifie l'orthographe ou crée ton compte.");
      const salt = randomHex(16);
      const res = await env.DB.prepare("INSERT INTO users (name, name_key, pass_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(name, key, await hashPass(pass, salt), salt, now).run();
      const id = res.meta.last_row_id;
      return json({ name, admin: isAdmin(env, { name_key: key }), created: true }, 200, { "set-cookie": await openSession(env, id) });
    }
    if (u.locked_until > now) return fail(429, "Trop d'essais. Réessaie dans un quart d'heure.");
    if (!safeEqual(await hashPass(pass, u.salt), u.pass_hash)) {
      const fails = u.fails + 1;
      await env.DB.prepare("UPDATE users SET fails = ?, locked_until = ? WHERE id = ?").bind(fails >= MAX_FAILS ? 0 : fails, fails >= MAX_FAILS ? now + LOCK_MS : 0, u.id).run();
      return fail(401, b.mode === "login" ? "Mot de passe incorrect." : "Ce pseudo est déjà pris. Si c'est le tien, le mot de passe est incorrect.");
    }
    if (u.fails) await env.DB.prepare("UPDATE users SET fails = 0 WHERE id = ?").bind(u.id).run();
    return json({ name: u.name, admin: isAdmin(env, u) }, 200, { "set-cookie": await openSession(env, u.id) });
  },

  "POST logout": async ({ env, req }) => {
    const token = getCookie(req, COOKIE);
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
    return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
  },

  /* Tout ce qu'il faut pour afficher l'accueil. */
  "GET today": async ({ env, user }) => {
    const c = calendar(env), now = Date.now(), r = RIDDLES[c.rid];
    const play = user ? await env.DB.prepare("SELECT * FROM plays WHERE user_id = ? AND day = ?").bind(user.id, c.today).first() : null;
    const stats = await env.DB.prepare("SELECT COUNT(*) AS solved, MIN(score) AS best FROM plays WHERE day = ? AND solved_at IS NOT NULL").bind(c.today).first();
    return json({
      me: user ? { name: user.name, admin: isAdmin(env, user) } : null,
      day: c.today, n: c.n, fam: r.fam, d: r.d, total: RIDDLES.length,
      solved: stats.solved, best: stats.best, play: playView(play, now), now,
    });
  },

  /* Le chrono démarre ici, à l'heure du serveur. Une seule partie par jour. */
  "POST start": async ({ env, user }) => {
    if (!user) return fail(401, "Connecte-toi d'abord.");
    const c = calendar(env), now = Date.now();
    await env.DB.prepare("INSERT OR IGNORE INTO plays (user_id, day, rid, started_at) VALUES (?, ?, ?, ?)").bind(user.id, c.today, c.rid, now).run();
    const p = await env.DB.prepare("SELECT * FROM plays WHERE user_id = ? AND day = ?").bind(user.id, c.today).first();
    return json({ n: c.n, play: playView(p, Date.now()) });
  },

  /* Le chrono s'arrête ici, si la réponse est juste. */
  "POST answer": async ({ env, req, user }) => {
    if (!user) return fail(401, "Connecte-toi d'abord.");
    const now = Date.now(), c = calendar(env, now);
    const raw = String((await body(req)).answer || "").slice(0, 80).trim();
    if (!raw) return fail(400, "Écris une réponse.");
    // La partie en cours peut dater d'hier si on a commencé avant minuit : on la retrouve quand même.
    const p = await env.DB.prepare("SELECT * FROM plays WHERE user_id = ? AND day IN (?, ?) AND solved_at IS NULL ORDER BY day DESC LIMIT 1")
      .bind(user.id, c.today, c.yday).first();
    if (!p) {
      const done = await env.DB.prepare("SELECT * FROM plays WHERE user_id = ? AND day = ?").bind(user.id, c.today).first();
      return done ? json({ ok: true, play: playView(done, now) }) : fail(409, "Commence la pensée d'abord.");
    }
    const r = RIDDLES[p.rid];
    if (isCorrect(r, raw)) {
      const score = now - p.started_at + p.wrong * PENALTY_MS;
      await env.DB.prepare("UPDATE plays SET solved_at = ?, score = ? WHERE user_id = ? AND day = ? AND solved_at IS NULL").bind(now, score, user.id, p.day).run();
      const fresh = await env.DB.prepare("SELECT * FROM plays WHERE user_id = ? AND day = ?").bind(user.id, p.day).first();
      return json({ ok: true, play: playView(fresh, now) });
    }
    const tries = [...JSON.parse(p.tries || "[]"), raw.slice(0, 40)].slice(-12);
    await env.DB.prepare("UPDATE plays SET wrong = wrong + 1, tries = ? WHERE user_id = ? AND day = ? AND solved_at IS NULL").bind(JSON.stringify(tries), user.id, p.day).run();
    return json({ ok: false, play: playView({ ...p, wrong: p.wrong + 1, tries: JSON.stringify(tries) }, now) });
  },

  /* Le Cercle : aujourd'hui ou hier. */
  "GET board": async ({ env, url, user }) => {
    const c = calendar(env), now = Date.now();
    const which = url.searchParams.get("day") === "yday" ? "yday" : "today";
    const day = which === "yday" ? c.yday : c.today, rid = which === "yday" ? c.ydayRid : c.rid;
    if (which === "yday" && c.ydayN < 1) return json({ day, n: null, fam: null, thinking: 0, rows: [], answer: null, before: true });
    const { results } = await env.DB.prepare(
      "SELECT u.id AS uid, u.name, p.score, p.wrong FROM plays p JOIN users u ON u.id = p.user_id WHERE p.day = ? AND p.solved_at IS NOT NULL ORDER BY p.score ASC LIMIT 500"
    ).bind(day).all();
    const thinking = which === "today"
      ? (await env.DB.prepare("SELECT COUNT(*) AS k FROM plays WHERE day = ? AND solved_at IS NULL AND started_at > ?").bind(day, now - 30 * 60e3).first()).k : 0;
    return json({
      day, n: which === "yday" ? c.ydayN : c.n, fam: RIDDLES[rid].fam, thinking,
      rows: results.map(x => ({ name: x.name, score: x.score, wrong: x.wrong, me: !!user && x.uid === user.id })),
      answer: which === "yday" ? RIDDLES[rid].answer : null,
    });
  },

  /* ---------- Mode test (réservé au propriétaire, ne compte jamais pour le Cercle) ---------- */
  "GET test/list": async ({ env, user }) => {
    if (!isAdmin(env, user)) return fail(403, "Réservé au propriétaire.");
    const c = calendar(env);
    return json({ todayRid: c.rid, riddles: RIDDLES.map(r => ({ id: r.id, fam: r.fam, d: r.d, visual: !!r.vis })) });
  },
  "POST test/start": async ({ env, req, user }) => {
    if (!isAdmin(env, user)) return fail(403, "Réservé au propriétaire.");
    const rid = Number((await body(req)).rid);
    if (!Number.isInteger(rid) || !RIDDLES[rid]) return fail(400, "Pensée inconnue.");
    const now = Date.now();
    await env.DB.prepare("INSERT OR REPLACE INTO test_plays (user_id, rid, started_at, wrong) VALUES (?, ?, ?, 0)").bind(user.id, rid, now).run();
    return json({ play: { rid, wrong: 0, tries: [], status: "playing", elapsed: 0, riddle: publicRiddle(RIDDLES[rid]) } });
  },
  "POST test/answer": async ({ env, req, user }) => {
    if (!isAdmin(env, user)) return fail(403, "Réservé au propriétaire.");
    const b = await body(req), rid = Number(b.rid), raw = String(b.answer || "").slice(0, 80).trim(), now = Date.now();
    const p = await env.DB.prepare("SELECT * FROM test_plays WHERE user_id = ? AND rid = ?").bind(user.id, rid).first();
    if (!p || !raw) return fail(400, "Partie de test introuvable.");
    const r = RIDDLES[rid];
    if (isCorrect(r, raw)) {
      await env.DB.prepare("DELETE FROM test_plays WHERE user_id = ? AND rid = ?").bind(user.id, rid).run();
      return json({ ok: true, play: { rid, wrong: p.wrong, tries: [], status: "solved", ms: now - p.started_at, score: now - p.started_at + p.wrong * PENALTY_MS, riddle: publicRiddle(r), solution: solution(r) } });
    }
    await env.DB.prepare("UPDATE test_plays SET wrong = wrong + 1 WHERE user_id = ? AND rid = ?").bind(user.id, rid).run();
    return json({ ok: false, play: { rid, wrong: p.wrong + 1, status: "playing", elapsed: now - p.started_at, riddle: publicRiddle(r) } });
  },
  /* Efface ton propre temps du jour, pour refaire le vrai parcours. */
  "POST test/reset-today": async ({ env, user }) => {
    if (!isAdmin(env, user)) return fail(403, "Réservé au propriétaire.");
    await env.DB.prepare("DELETE FROM plays WHERE user_id = ? AND day = ?").bind(user.id, calendar(env).today).run();
    return json({ ok: true });
  },
};

export async function onRequest({ request: req, env, params }) {
  if (!env.DB) return fail(500, "La base de données n'est pas branchée (liaison D1 « DB » manquante).");
  const path = [].concat(params.route || []).join("/");
  const handler = routes[`${req.method} ${path}`];
  if (!handler) return fail(404, "Route inconnue.");
  if (req.method === "POST") {
    // Protection simple contre les requêtes venues d'un autre site.
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== new URL(req.url).host) return fail(403, "Origine refusée.");
  }
  try {
    await ensureSchema(env.DB);
    const user = await currentUser(env, req);
    return await handler({ env, req, user, url: new URL(req.url) });
  } catch (e) {
    console.error(e);
    return fail(500, "Le serveur a trébuché. Réessaie dans un instant.");
  }
}
