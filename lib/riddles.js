/* Les pensées vivent uniquement côté serveur : le téléphone ne reçoit jamais les réponses
   avant d'avoir résolu la pensée. Pour ajouter ou modifier une pensée, édite data/pensees.json. */
import PENSEES from "../data/pensees.json";
import { VIS } from "./visuals.js";

export const PENALTY_MS = 30000;

export const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[−–—]/g, "-")
  .replace(/[×x](?=\d)/g, "*").replace(/[’']/g, " ")
  .replace(/(\d),(\d)/g, "$1.$2").replace(/[^a-z0-9+\-=*:. ]/g, " ").replace(/\.(?!\d)/g, " ")
  .replace(/([a-z])-([a-z])/g, "$1 $2").replace(/\s+/g, " ").trim()
  .replace(/^(le|la|les|l|un|une|des|du|de la|de|c est|cest|il est|elle est)\s+/, "").replace(/\s+/g, "");

export const RIDDLES = PENSEES.map((x, i) => ({
  id: i,
  fam: x.famille,
  d: x.difficulte,
  q: x.enonce,
  small: x.precision || "",
  vis: x.visuel || null,
  sv: x.visuel_solution || null,
  answer: x.reponse_affichee,
  accepted: new Set([...(x.reponses || []), x.reponse_affichee].filter(Boolean).map(norm)),
  steps: Array.isArray(x.etapes) ? x.etapes : String(x.etapes || "").split("\n").filter(Boolean),
}));

const svg = name => (name && VIS[name]) ? VIS[name]() : null;

/* Ce que le joueur voit pendant qu'il réfléchit. */
export const publicRiddle = r => ({ id: r.id, fam: r.fam, d: r.d, q: r.q, small: r.small, vis: svg(r.vis) });
/* Ce que le joueur voit une fois la pensée résolue. */
export const solution = r => ({ answer: r.answer, steps: r.steps, vis: svg(r.sv || r.vis) });
export const isCorrect = (r, raw) => { const v = norm(raw); return !!v && r.accepted.has(v); };

/* Calendrier : une pensée par jour, heure de Paris, en boucle. */
export const parisDate = d => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);
export const dayIndex = (iso, start) => Math.round((Date.parse(iso + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 864e5);
export const ridFor = (iso, start) => { const n = RIDDLES.length; return ((dayIndex(iso, start) % n) + n) % n; };
export const prevDay = iso => new Date(Date.parse(iso + "T12:00:00Z") - 864e5).toISOString().slice(0, 10);
