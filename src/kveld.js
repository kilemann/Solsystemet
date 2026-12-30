/* Himmelen i kveld: hva som kan ses fra et sted på jorda natta rundt et tidspunkt.
   Høyder er med vanlig lysbrytning. Grensene for hvor mørkt det må være er appens egne tommelfingerregler. */
import * as A from "../lib/astronomy.js";
import { KROPPER, PAA_ID } from "./data.js";

export const KRISTIANSAND = { navn: "Kristiansand", lat: 58.1467, lon: 7.9956 };
const STEG = 5 * 60000, MIDDAG = 12 * 3600000;
export const HIMMEL = ["maanen", "merkur", "venus", "mars", "jupiter", "saturn", "uranus", "neptun"];
const RETN = ["nord", "nordøst", "øst", "sørøst", "sør", "sørvest", "vest", "nordvest"];
export const himmelretning = az => RETN[Math.round(az / 45) % 8];
const obs = s => new A.Observer(s.lat, s.lon, 0);

export function horisont(id, ms, sted) {               // { hoyde, az } i grader, az fra nord mot øst
  const t = A.MakeTime(new Date(ms)), o = obs(sted), e = A.Equator(A.Body[PAA_ID[id].ast], t, o, true, true), h = A.Horizon(t, o, e.ra, e.dec, "normal");
  return { hoyde: h.altitude, az: h.azimuth };
}
/* Hvor lavt sola må stå, og hvor høyt kloden må stå, ut fra lysstyrken */
export function krav(id, mag) {
  if (id === "maanen") return { sol: -.83, min: 3 };
  if (mag > 4.5) return { sol: -13, min: 10 };
  return { sol: mag < -2 ? -4 : mag < 0 ? -6 : mag < 1.5 ? -8 : -10, min: 5 };
}
export const hjelpemiddel = mag => mag < 4.5 ? "Uten kikkert" : mag < 6.5 ? "Med kikkert" : "Med teleskop";

/* Midnatt i natta som gjelder: er det mørkt før kl. 12, er det natta som pågår, ellers kommende kveld */
export function midnatt(ms, sted) {
  const d = new Date(ms), pågår = d.getHours() < 12 && horisont("sola", ms, sted).hoyde < -.83;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (pågår ? 0 : 1)).getTime();
}
export function kveldshimmel(ms, sted) {
  const m = midnatt(ms, sted), tider = [], sol = [];
  for (let t = m - MIDDAG; t <= m + MIDDAG; t += STEG) { tider.push(t); sol.push(horisont("sola", t, sted).hoyde); }
  const nede = sol.map((h, i) => h < -.83 ? i : -1).filter(i => i >= 0), lavest = Math.min(...sol);
  const mørk = sol.map((h, i) => h < -10 ? i : -1).filter(i => i >= 0);
  const ut = { mørkFra: mørk.length ? tider[mørk[0]] : null, mørkTil: mørk.length ? tider[mørk.at(-1)] : null, midnatt: m, fra: nede.length ? tider[nede[0]] : null, til: nede.length ? tider[nede.at(-1)] : null, lavest, kloder: [] };
  for (const id of HIMMEL) {
    const lys = A.Illumination(A.Body[PAA_ID[id].ast], A.MakeTime(new Date(m))), k = krav(id, lys.mag);
    let beste = null, høyest = -90, vindu = [], nå = null;
    tider.forEach((t, i) => {
      if (sol[i] >= k.sol) { nå = null; return; }
      const h = horisont(id, t, sted); høyest = Math.max(høyest, h.hoyde);
      if (h.hoyde < k.min) { nå = null; return; }
      if (!nå) vindu.push(nå = { fra: t, til: t }); nå.til = t;
      if (!beste || h.hoyde > beste.hoyde) beste = { ms: t, ...h };
    });
    vindu = vindu.filter(v => v.til - v.fra >= 2 * STEG);
    const r = { id, mag: lys.mag, belyst: lys.phase_fraction, vindu, beste: vindu.length ? beste : null };
    if (!vindu.length) r.hvorfor = lavest >= k.sol ? "Det blir ikke mørkt nok" : A.AngleFromSun(A.Body[PAA_ID[id].ast], A.MakeTime(new Date(m))) < 20 ? "For nær Sola" : høyest < 0 ? "Under horisonten når det er mørkt" : "For lavt når det er mørkt";
    ut.kloder.push(r);
  }
  return ut;
}
/* Stjerner: gir [az, høyde] for enhetsvektorer i ekvatorial J2000 */
export function stjernehimmel(ms, sted) {
  const r = A.Rotation_EQJ_HOR(A.MakeTime(new Date(ms)), obs(sted)).rot, G = 180 / Math.PI;
  return (x, y, z) => { const n = r[0][0] * x + r[1][0] * y + r[2][0] * z, v = r[0][1] * x + r[1][1] * y + r[2][1] * z, o = r[0][2] * x + r[1][2] * y + r[2][2] * z;
    return [(Math.atan2(-v, n) * G + 360) % 360, Math.asin(Math.max(-1, Math.min(1, o))) * G]; };
}
