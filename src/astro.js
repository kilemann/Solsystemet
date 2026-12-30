/* Astronomi. Posisjonene kommer fra Astronomy Engine (Don Cross, MIT), kontrollert mot NASA JPL DE421 i test/astro.test.js.
   Scenens akser: x = vårjevndøgn, y = opp fra ekliptikken (nord), z = -y i ekliptikken. */
import * as A from "../lib/astronomy.js";
import { sondePos, oppskutt, passeringer } from "./sonder.js";
import { AU_KM, LYS_KM_S, KROPPER, PLANETER, PAA_ID } from "./data.js";

const EKL = A.Rotation_EQJ_ECL();
const DAG = 86400000;
export const MIN_AAR = 1900, MAKS_AAR = 2100;

export function tilScene(v) {                         // ekvatorial J2000 -> scene
  const r = EKL.rot, x = v.x, y = v.y, z = v.z;
  const ex = r[0][0] * x + r[1][0] * y + r[2][0] * z, ey = r[0][1] * x + r[1][1] * y + r[2][1] * z, ez = r[0][2] * x + r[1][2] * y + r[2][2] * z;
  return [ex, ez, -ey];
}
export const raDek = (ra, dek) => {                   // grader -> enhetsvektor i scenen
  const a = ra * Math.PI / 180, d = dek * Math.PI / 180;
  return tilScene({ x: Math.cos(d) * Math.cos(a), y: Math.cos(d) * Math.sin(a), z: Math.sin(d) });
};
const tid = ms => A.MakeTime(new Date(ms));

/* Planeter: vektor fra Sola. Måner: vektor fra moderplaneten. Alt i AU. */
export function posisjoner(ms) {
  const t = tid(ms), ut = { sola: [0, 0, 0] };
  for (const p of PLANETER) ut[p.id] = tilScene(A.HelioVector(A.Body[p.ast], t));
  for (const k of KROPPER) if (k.sonde) { const v = sondePos(k.id, ms); ut[k.id] = v ? tilScene(v) : ut.jorda.slice(); }
  ut.maanen = tilScene(A.GeoMoon(t));
  const j = A.JupiterMoons(t);
  for (const k of KROPPER) if (k.jm) ut[k.id] = tilScene(j[k.jm]);
  return ut;
}
/* n punkter langs banen, jevnt fordelt i tid gjennom ett omløp rundt ms */
export function bane(k, ms, n) {
  const ut = new Float32Array(n * 3), P = k.omlop * DAG;
  for (let i = 0; i < n; i++) {
    const t = tid(ms + (i / n - 0.5) * P);
    const v = k.jm ? A.JupiterMoons(t)[k.jm] : k.id === "maanen" ? A.GeoMoon(t) : A.HelioVector(A.Body[k.ast], t);
    ut.set(tilScene(v), i * 3);
  }
  return ut;
}
/* Akseretning og rotasjon etter IAU: { nord, null } der null peker ut gjennom nullmeridianen */
export function akser(k, ms) {
  if (k.jm) return null;
  if (k.sonde) {                                      // antennen peker mot Jorda
    const p = sondePos(k.id, ms); if (!p) return { nord: [0, 1, 0], null: [1, 0, 0] };
    const j = tilScene(A.HelioVector(A.Body.Earth, tid(ms))), v = tilScene(p), d = j.map((c, i) => c - v[i]), L = Math.hypot(...d) || 1, n = d.map(c => c / L), h = Math.hypot(n[2], n[0]) || 1;
    return { nord: n, null: [n[2] / h, 0, -n[0] / h] };
  }
  if (k.id === "jorda") {                             // nøyaktigere enn IAU-vinkelen: stjernetid i Greenwich, dreid til J2000
    const t = tid(ms), g = A.SiderealTime(t) * Math.PI / 12, r = A.Rotation_EQD_EQJ(t), v = (x, y, z) => tilScene(A.RotateVector(r, new A.Vector(x, y, z, t)));
    return { nord: v(0, 0, 1), null: v(Math.cos(g), Math.sin(g), 0) };
  }
  const a = A.RotationAxis(A.Body[k.ast], tid(ms)), n = a.north, L = Math.hypot(-n.y, n.x);
  const q = { x: -n.y / L, y: n.x / L, z: 0 };
  const m = { x: n.y * q.z - n.z * q.y, y: n.z * q.x - n.x * q.z, z: n.x * q.y - n.y * q.x };
  const w = a.spin * Math.PI / 180, c = Math.cos(w), s = Math.sin(w);
  return { nord: tilScene(n), null: tilScene({ x: q.x * c + m.x * s, y: q.y * c + m.y * s, z: q.z * c + m.z * s }) };
}
export function fakta(k, ms, pos) {
  const len = v => Math.hypot(...v), f = {};
  const hel = k.mor ? pos[k.mor].map((c, i) => c + pos[k.id][i]) : pos[k.id];
  f.sol = len(hel); f.jord = len(hel.map((c, i) => c - pos.jorda[i])); f.mor = k.mor ? len(pos[k.id]) : null;
  f.lysMin = f.jord * AU_KM / LYS_KM_S / 60;
  if (k.sonde) { const a = sondePos(k.id, ms - DAG / 2), b = sondePos(k.id, ms + DAG / 2); f.fart = a && b ? Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) * AU_KM / 86400 : null; }
  else if (!k.mor && k.id !== "sola") { const v = A.HelioState(A.Body[k.ast], tid(ms)); f.fart = Math.hypot(v.vx, v.vy, v.vz) * AU_KM / 86400; }
  return f;
}

/* Avstand i AU mellom to kloder, og når de er nærmest og lengst fra hverandre i et år (hvert døgn kl. 12 UTC) */
const fraSola = (id, pos) => PAA_ID[id].mor ? pos[PAA_ID[id].mor].map((c, i) => c + pos[id][i]) : pos[id];
export function avstandMellom(a, b, pos) { const p = fraSola(a, pos), q = fraSola(b, pos); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
export function ytterpunkt(a, b, aar) {
  let min = { au: Infinity }, maks = { au: 0 };
  for (let t = Date.UTC(aar, 0, 1, 12), slutt = Date.UTC(aar + 1, 0, 1); t < slutt; t += DAG) { const au = avstandMellom(a, b, posisjoner(t)); if (au < min.au) min = { au, ms: t }; if (au > maks.au) maks = { au, ms: t }; }
  return { min, maks };
}

/* Hendelser i ett år, sortert på tid. fokus: planeten hendelsen gjelder */
export function hendelser(aar) {
  const fra = tid(Date.UTC(aar, 0, 1)), slutt = Date.UTC(aar + 1, 0, 1), ut = [];
  const legg = (t, tekst, type, fokus) => { const ms = t.date.getTime(); if (ms >= fra.date.getTime() && ms < slutt) ut.push({ ms, tekst, type, fokus }); };
  const s = A.Seasons(aar);
  legg(s.mar_equinox, "Vårjevndøgn", "sesong", "jorda"); legg(s.jun_solstice, "Sommersolverv", "sesong", "jorda");
  legg(s.sep_equinox, "Høstjevndøgn", "sesong", "jorda"); legg(s.dec_solstice, "Vintersolverv", "sesong", "jorda");
  for (let a = A.SearchPlanetApsis(A.Body.Earth, fra); a.time.date.getTime() < slutt; a = A.NextPlanetApsis(A.Body.Earth, a))
    legg(a.time, a.kind === 0 ? "Jorda nærmest Sola" : "Jorda lengst fra Sola", "bane", "jorda");
  for (const p of PLANETER) {
    if (p.id === "jorda" || p.dverg) continue;
    if (p.id === "merkur" || p.id === "venus") {
      for (let t = fra; ;) { const e = A.SearchMaxElongation(A.Body[p.ast], t); if (e.time.date.getTime() >= slutt) break;
        legg(e.time, `${p.navn} lengst fra Sola på ${e.visibility === "morning" ? "morgenhimmelen" : "kveldshimmelen"} (${Math.round(e.elongation)}°)`, "synlig", p.id); t = e.time.AddDays(10); }
    } else {
      for (let t = fra; ;) { const o = A.SearchRelativeLongitude(A.Body[p.ast], 0, t); if (o.date.getTime() >= slutt) break;
        legg(o, `${p.navn} i opposisjon (Jorda mellom Sola og ${p.navn})`, "synlig", p.id); t = o.AddDays(30); }
    }
  }
  for (const k of KROPPER) if (k.sonde) {
    const l = (ms, tekst, fokus) => { if (new Date(ms).getUTCFullYear() === aar) ut.push({ ms, tekst, type: "form", fokus }); };
    l(oppskutt(k.id), `${k.navn} skytes opp`, "jorda"); for (const [pl, t] of passeringer(k.id)) l(t, `${k.navn} passerer ${PAA_ID[pl].navn}`, pl);
  }
  const sol = { partial: "Delvis", annular: "Ringformet", total: "Total" }, mn = { penumbral: "Halvskygge-", partial: "Delvis ", total: "Total " };
  for (let e = A.SearchGlobalSolarEclipse(fra); e.peak.date.getTime() < slutt; e = A.NextGlobalSolarEclipse(e.peak)) legg(e.peak, `${sol[e.kind]} solformørkelse et sted på Jorda`, "form", "maanen");
  for (let e = A.SearchLunarEclipse(fra); e.peak.date.getTime() < slutt; e = A.NextLunarEclipse(e.peak)) legg(e.peak, `${mn[e.kind]}måneformørkelse`, "form", "maanen");
  return ut.sort((a, b) => a.ms - b.ms);
}
