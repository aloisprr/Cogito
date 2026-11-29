/* Cogito, côté téléphone. Il affiche et il demande : le chrono officiel et les réponses sont gérés par le serveur. */
"use strict";
const PENALTY_MS = 30000;

const $ = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmt = ms => { ms = Math.max(0, ms); const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, t = Math.floor(ms / 100) % 10;
  return (m >= 60 ? Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(s).padStart(2, "0") + "." + t; };
const ord = n => n === 1 ? "1er" : n + "e";
const plural = (n, one, many) => n > 1 ? many : one;
const initial = n => (n || "?").trim().charAt(0).toUpperCase() || "?";
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const dots = d => { const s = el("span", "diff"); s.setAttribute("aria-label", `Difficulté ${d} sur 5`); for (let i = 1; i <= 5; i++) s.append(el("span", i <= d ? "on" : "")); return s; };
const buzz = ms => { try { navigator.vibrate?.(ms); } catch {} };

async function api(path, data) {
  const opt = data === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) };
  let res;
  try { res = await fetch("/api/" + path, { credentials: "same-origin", ...opt }); }
  catch { offline(true); throw new Error("Pas de connexion."); }
  offline(false);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(out.error || "Erreur " + res.status); e.status = res.status; throw e; }
  return out;
}
const offline = on => { $("soloNote").hidden = !on; };

/* ---------- État ---------- */
let me = null;            // { name, admin }
let home = null;          // réponse de /api/today
let entry = null;         // la vraie partie du jour
let test = null;          // partie de test (propriétaire)
let testView = false, testList = null;
let tab = "play", seg = "today", board = null, ticker = null, busy = false;
const testBest = ls.get("testBest") || {};
const cur = () => test || entry;
const curLabel = () => test ? `Pensée ${test.rid + 1} · test` : `Pensée n°${home?.n ?? ""}`;

/* Le chrono affiché part de la valeur donnée par le serveur, puis avance avec l'horloge du téléphone. */
const withClock = p => p && p.status === "playing" ? { ...p, t0: performance.now() - p.elapsed } : p;

$("dateTag").textContent = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Paris" }).format(new Date());

/* ---------- Affichage ---------- */
function show(id) { ["vWelcome", "vHome", "vGame", "vDone", "vBoard", "vTest"].forEach(v => $(v).hidden = v !== id); setPlaying(false); }
function setPlaying(on) { document.querySelector(".app").classList.toggle("playing", on); $("tabbar").hidden = on || !me; if (on) scrollTo(0, 0); }
function fitViewport() { const h = window.visualViewport?.height; if (h) document.documentElement.style.setProperty("--vvh", (h - parseFloat(getComputedStyle(document.documentElement).paddingTop || 0) - parseFloat(getComputedStyle(document.documentElement).paddingBottom || 0)) + "px"); }
window.visualViewport?.addEventListener("resize", () => { fitViewport(); if (document.querySelector(".app.playing")) scrollTo(0, 0); });
fitViewport();

function render() {
  $("chip").hidden = !me;
  $("chipAv").textContent = initial(me?.name); $("chipName").textContent = me?.name || "";
  [["tabPlay", "play"], ["tabBoard", "board"]].forEach(([b, t]) => tab === t ? $(b).setAttribute("aria-current", "page") : $(b).removeAttribute("aria-current"));
  $$("[data-testbar]").forEach(b => b.hidden = !test);
  $$("[data-opentest]").forEach(b => b.hidden = !me?.admin);
  if (!me) { clearInterval(ticker); return show("vWelcome"); }
  if (tab === "board") { show("vBoard"); renderBoard(); return; }
  if (testView && !test) { renderTest(); return show("vTest"); }
  const e = cur();
  if (!e) { renderHome(); return show("vHome"); }
  if (e.status === "solved") { renderDone(); return show("vDone"); }
  renderGame(); show("vGame"); setPlaying(true);
}

function renderHome() {
  if (!home) return;
  const h = $("homeNum"); h.textContent = `Pensée n°${home.n} · ${home.fam}`; h.append(dots(home.d));
  $("sSolved").textContent = home.solved;
  $("sSolvedL").textContent = plural(home.solved, "penseur l'a résolue", "penseurs l'ont résolue");
  $("sBest").textContent = home.best != null ? fmt(home.best).slice(0, 5) : "--:--";
}

function renderGame() {
  const e = cur(), r = e.riddle;
  $("gameNum").textContent = curLabel();
  const v = $("vis"); v.hidden = !r.vis; v.innerHTML = r.vis || "";
  const q = $("riddle"); q.textContent = r.q; if (r.small) q.append(el("small", null, r.small));
  const w = e.wrong || 0;
  $("doubts").textContent = w + " " + plural(w, "doute", "doutes");
  $("doubts").classList.toggle("on", w > 0);
  clearInterval(ticker);
  const tick = () => { $("clock").textContent = fmt(performance.now() - e.t0 + w * PENALTY_MS); };
  tick(); ticker = setInterval(tick, 100);
}

function fillList(ol, rows, max) {
  ol.textContent = "";
  rows.slice(0, max).forEach((r, k) => {
    const li = el("li"); if (r.me) li.classList.add("mine"); if (k === 0) li.classList.add("first");
    const n = el("span", "n", r.name || "Anonyme"); if (r.me) n.append(el("span", "you", "toi"));
    const t = el("span", "t", fmt(r.score)); if (r.wrong) t.append(el("small", null, r.wrong + " " + plural(r.wrong, "doute", "doutes")));
    li.append(el("span", "p", String(k + 1)), n, t); ol.append(li);
  });
}

function renderDone() {
  clearInterval(ticker);
  const e = cur(), sol = e.solution || {};
  $("doneNum").textContent = curLabel() + " · résolue";
  const rows = (!test && board?.which === "today") ? board.rows : [];
  const i = rows.findIndex(x => x.me);
  const w = $("winLine"); w.textContent = "";
  if (!test && i >= 0) { w.append("Cogito. Tu penses, donc tu es… "); w.append(el("em", null, ord(i + 1))); w.append(rows.length > 1 ? ` sur ${rows.length}.` : "."); }
  else w.textContent = "Cogito. Tu penses, donc tu es.";
  $("finalTime").textContent = fmt(e.score);
  const d = e.wrong || 0;
  $("finalDetail").textContent = d ? `Dont ${d * 30} s de doute méthodique (${d} ${plural(d, "erreur", "erreurs")}).` : "Aucun doute. Rien que de la certitude.";
  $("answerShow").textContent = sol.answer || "";
  const sv = $("sVis"); sv.hidden = !sol.vis; sv.innerHTML = sol.vis || "";
  $("sQ").textContent = e.riddle.q;
  const parts = sol.steps || [];
  const ol = $("steps"); ol.textContent = ""; ol.classList.toggle("single", parts.length < 2);
  parts.forEach(t => ol.append(el("li", null, t)));
  const tr = $("tries"); const tries = e.tries || []; tr.hidden = !tries.length; tr.textContent = "";
  if (tries.length) { tr.append(plural(tries.length, "Ton doute : ", "Tes doutes : ")); tries.forEach((t, k) => { if (k) tr.append(", "); tr.append(el("span", null, t)); }); }
  fillList($("miniList"), rows, 5);
  if (i >= 5) { $("miniList").lastElementChild?.remove(); const m = rows[i]; const li = el("li", "mine"); const n = el("span", "n", m.name); n.append(el("span", "you", "toi")); li.append(el("span", "p", String(i + 1)), n, el("span", "t", fmt(m.score))); $("miniList").append(li); }
  $("miniWrap").hidden = !!test || !rows.length;
  $("nextWrap").hidden = !!test;
  $("shareBtn").hidden = !!test;
  $("toBoard").textContent = test ? "Choisir une autre pensée" : "Voir tout le Cercle";
}

function renderBoard() {
  const b = board && board.which === seg ? board : null;
  $("boardNum").textContent = b?.n ? `Pensée n°${b.n} · ${b.fam}` : "";
  const rows = b ? b.rows : [];
  fillList($("list"), rows, 1000);
  const empty = $("boardEmpty"); empty.hidden = !b || rows.length > 0; empty.textContent = "";
  if (b && !rows.length) empty.append(el("b", null, seg === "today" ? "Personne n'a encore résolu la pensée du jour" : b.before ? "Cogito n'existait pas encore hier" : "Personne n'a joué hier"), seg === "today" ? "Le premier à trouver prend la tête du Cercle." : "");
  $("boardNote").textContent = !b ? "Chargement du Cercle…" : seg === "today"
    ? (b.thinking ? `${b.thinking} ${plural(b.thinking, "penseur réfléchit", "penseurs réfléchissent")} en ce moment.` : "")
    : (b.answer ? "La réponse d'hier : " + b.answer : "");
}

function renderTest() {
  const ol = $("tlist"); ol.textContent = "";
  if (!testList) { ol.append(el("li", null, "Chargement…")); return; }
  testList.riddles.forEach(r => {
    const i = r.id, li = el("li"); if (i === testList.todayRid) li.classList.add("today");
    const b = el("button"); b.type = "button";
    const f = el("span", "f", r.fam); f.append(dots(r.d)); f.append(el("small", null, i === testList.todayRid ? "Pensée du jour" : r.visual ? "Visuelle" : "Texte seul"));
    const best = testBest[i];
    b.append(el("span", "p", String(i + 1)), f, el("span", "r" + (best ? " ok" : ""), best ? fmt(best) : "à faire"));
    b.onclick = () => startGame(i);
    li.append(b); ol.append(li);
  });
  $("resetToday").hidden = !entry;
  $("resetNote").hidden = !entry;
}

function nextTick() {
  const p = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Paris" }));
  const left = 86400 - (p.getHours() * 3600 + p.getMinutes() * 60 + p.getSeconds());
  $("nextIn").textContent = `${Math.floor(left / 3600)} h ${String(Math.floor(left / 60) % 60).padStart(2, "0")} min ${String(left % 60).padStart(2, "0")} s`;
  if (left <= 1 && !cur()) setTimeout(() => refresh(), 3000); // nouvelle pensée à minuit
}
setInterval(nextTick, 1000); nextTick();

function toast(t) { const e = $("toast"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2400); }

function burst() {
  if (reduced) return;
  const cs = getComputedStyle(document.documentElement);
  const cols = [cs.getPropertyValue("--cobalt"), cs.getPropertyValue("--signal"), cs.getPropertyValue("--ink")].map(s => s.trim());
  const c = $("fx"), x = c.getContext("2d"); c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; x.scale(devicePixelRatio, devicePixelRatio);
  const ps = Array.from({ length: 70 }, () => ({ x: innerWidth / 2, y: innerHeight * .28, vx: (Math.random() - .5) * 11, vy: -Math.random() * 11 - 3, r: Math.random() * 4 + 3, c: cols[Math.floor(Math.random() * 3)], sq: Math.random() > .5 }));
  let f = 0; (function step() { x.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach(p => { p.vy += .32; p.x += p.vx; p.y += p.vy; x.fillStyle = p.c; if (p.sq) x.fillRect(p.x, p.y, p.r, p.r); else { x.beginPath(); x.arc(p.x, p.y, p.r / 1.6, 0, 7); x.fill(); } });
    if (++f < 100) requestAnimationFrame(step); else x.clearRect(0, 0, innerWidth, innerHeight); })();
}

/* ---------- Données ---------- */
async function refresh() {
  try {
    home = await api("today");
    me = home.me;
    entry = withClock(home.play);
    if (me?.admin) ls.set("wasAdmin", true);
  } catch (e) { console.warn(e); }
  render();
  loadBoard();
}
async function loadBoard(which = seg) {
  try { const b = await api("board?day=" + (which === "yday" ? "yday" : "today")); board = { ...b, which }; }
  catch (e) { console.warn(e); return; }
  if (tab === "board") renderBoard();
  else if (cur()?.status === "solved" && !test) renderDone();
}
setInterval(() => { if (document.visibilityState === "visible" && me && !(cur()?.status === "playing")) loadBoard(); }, 20000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && me && !(cur()?.status === "playing")) refresh(); });

/* ---------- Actions ---------- */
function startGame(rid) {
  const go = async () => {
    try {
      const out = rid === null ? await api("start", {}) : await api("test/start", { rid });
      if (rid === null) { entry = withClock(out.play); if (home) home.n = out.n; } else test = withClock(out.play);
    } catch (e) { $("count").hidden = true; return toast(e.message); }
    $("count").hidden = true; $("feedback").textContent = ""; $("answer").value = ""; render(); scrollTo(0, 0); $("answer").focus({ preventScroll: true });
  };
  if (reduced) return go();
  $("count").hidden = false; let n = 3;
  const step = () => { const b = $("countN"); b.textContent = n; b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; buzz(20); };
  step(); const t = setInterval(() => { n--; if (n === 0) { clearInterval(t); go(); } else step(); }, 700);
}

$("nameForm").addEventListener("submit", async ev => {
  ev.preventDefault();
  const name = $("nameInput").value.trim(), pass = $("passInput").value;
  if (!name || !pass) return;
  $("nameBtn").disabled = true; $("enterErr").textContent = "";
  try {
    const out = await api("enter", { name, pass });
    me = { name: out.name, admin: out.admin }; tab = "play"; $("passInput").value = "";
    scrollTo(0, 0);
    if (out.created) toast(`Bienvenue dans le Cercle, ${out.name}`);
    await refresh();
  } catch (e) { $("enterErr").textContent = e.message; }
  finally { $("nameBtn").disabled = false; }
});

$("chip").onclick = async () => {
  if (cur()?.status === "playing") return toast("Finis ta pensée d'abord");
  const c = $("chip");
  if (c.dataset.armed !== "1") { c.dataset.armed = "1"; toast("Touche encore ton nom pour te déconnecter"); setTimeout(() => c.dataset.armed = "", 3000); return; }
  c.dataset.armed = "";
  try { await api("logout", {}); } catch {}
  me = null; entry = null; test = null; testView = false; home = null; $("nameInput").value = ""; render();
};
$("startBtn").onclick = () => { if (!entry && !busy) startGame(null); };

$("answerForm").addEventListener("submit", async ev => {
  ev.preventDefault();
  const e = cur(), raw = $("answer").value.trim();
  if (!raw || !e || e.status !== "playing" || busy) return;
  busy = true;
  let out;
  try { out = test ? await api("test/answer", { rid: test.rid, answer: raw }) : await api("answer", { answer: raw }); }
  catch (err) { busy = false; return toast(err.message); }
  busy = false;
  if (out.ok) {
    if (test) { test = out.play; if (!testBest[test.rid] || test.score < testBest[test.rid]) { testBest[test.rid] = test.score; ls.set("testBest", testBest); } }
    else { entry = out.play; if (home) home.solved++; }
    buzz([30, 40, 60]); render(); burst(); scrollTo(0, 0);
    if (!test) loadBoard("today");
  } else {
    const nx = { ...withClock(out.play), tries: [...(e.tries || []), raw.slice(0, 40)] };
    if (test) test = nx; else entry = nx;
    $("feedback").textContent = `« ${raw} » ? Doute méthodique : +30 s`;
    const f = $("answerForm"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
    const fl = el("div", "float", "+30 s"); document.body.append(fl); setTimeout(() => fl.remove(), 1000);
    buzz(120); $("answer").value = ""; $("answer").focus(); renderGame();
  }
});

$("shareBtn").onclick = async () => {
  const rows = board?.which === "today" ? board.rows : []; const i = rows.findIndex(x => x.me); const w = entry.wrong || 0;
  const text = `Cogito · Pensée n°${home.n}\nRésolue en ${fmt(entry.score)}${w ? ` (${w} ${plural(w, "doute", "doutes")})` : ", sans un doute"}${i >= 0 ? ` · ${ord(i + 1)} du Cercle` : ""}.\nTu penses plus vite ?\n${location.origin}`;
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast("Copié, colle-le à tes amis"); }
  catch { toast("Copie impossible sur cet appareil"); }
};
async function openTest() {
  testView = true; test = null; tab = "play"; render(); scrollTo(0, 0);
  try { testList = await api("test/list"); } catch (e) { toast(e.message); }
  if (testView && !test) renderTest();
}
$("toBoard").onclick = () => { if (test) { openTest(); } else { tab = "board"; render(); loadBoard(); } scrollTo(0, 0); };
$$("[data-opentest]").forEach(b => b.onclick = openTest);
$$("[data-quit]").forEach(b => b.onclick = () => { clearInterval(ticker); test = null; testView = false; tab = "play"; render(); scrollTo(0, 0); });
$("resetToday").onclick = async () => {
  const b = $("resetToday");
  if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "Confirmer : effacer mon temps du jour"; return; }
  b.dataset.armed = ""; b.textContent = "Rejouer la vraie pensée du jour";
  try { await api("test/reset-today", {}); } catch (e) { return toast(e.message); }
  entry = null; testView = false; await refresh(); toast("Ton temps du jour est effacé");
};
$("tabPlay").onclick = () => { if (!test) testView = false; tab = "play"; render(); scrollTo(0, 0); };
$("tabBoard").onclick = () => { tab = "board"; render(); loadBoard(); scrollTo(0, 0); };
const setSeg = s => { seg = s; $("segToday").setAttribute("aria-selected", String(s === "today")); $("segYday").setAttribute("aria-selected", String(s === "yday")); renderBoard(); loadBoard(s); };
$("segToday").onclick = () => setSeg("today");
$("segYday").onclick = () => setSeg("yday");

/* ---------- Installation sur l'écran d'accueil ---------- */
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
if (!standalone && !ls.get("installSeen")) {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const h = $("installHint");
  h.textContent = ios ? "Astuce : dans Safari, touche Partager puis « Sur l'écran d'accueil » pour avoir Cogito comme une app."
                      : "Astuce : dans le menu du navigateur, choisis « Installer l'application » ou « Ajouter à l'écran d'accueil ».";
  h.hidden = false; ls.set("installSeen", true);
}
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));

/* ---------- Démarrage ---------- */
render();
refresh().then(() => { if (location.hash === "#test" && me?.admin) openTest(); });
