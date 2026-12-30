/* Varsler: skydekke fra MET (api.met.no) og Kp fra NOAA SWPC. Svarene lagres i nettleseren til de går ut på dato. */
import { magnetiskBredde } from "./magnetfelt.js";
const TIME = 3600000;
async function hent(nøkkel, url, minst, tolk) {
  const k = "solsystemet.varsel." + nøkkel; let g = null;
  try { g = JSON.parse(localStorage.getItem(k)); } catch { /* uten lager */ }
  if (g && g.url === url && Date.now() < g.ut) return { data: g.data, hentet: g.hentet };
  try {
    const a = new AbortController(), t = setTimeout(() => a.abort(), 12000), r = await fetch(url, { signal: a.signal }).finally(() => clearTimeout(t));
    if (!r.ok) throw new Error(r.status);
    const data = tolk(await r.json()); if (!data.length) throw new Error("tomt");
    const n = { url, data, hentet: Date.now(), ut: Math.max(Date.parse(r.headers.get("expires")) || 0, Date.now() + minst) };
    try { localStorage.setItem(k, JSON.stringify(n)); } catch { /* fullt */ } return { data, hentet: n.hentet };
  } catch (e) { if (g && g.url === url && Date.now() - g.hentet < 12 * TIME) return { data: g.data, hentet: g.hentet, gammel: true }; throw e; }
}
export const tolkSky = j => j.properties.timeseries.map(t => [Date.parse(t.time), t.data.instant.details.cloud_area_fraction]).filter(x => Number.isFinite(x[1]));
/* NOAA har brukt både liste av objekter og liste av lister. Tidene er UTC, og hver verdi gjelder i tre timer */
export function tolkKp(j) {
  const h = Array.isArray(j[0]) ? j[0] : null;
  return j.slice(h ? 1 : 0).map(r => { const o = h ? Object.fromEntries(h.map((n, i) => [n, r[i]])) : r; return [Date.parse(o.time_tag.replace(" ", "T") + "Z"), +o.kp]; }).filter(x => Number.isFinite(x[0]) && Number.isFinite(x[1]));
}
const des = x => Math.trunc(x * 1e4) / 1e4;
export const hentSkyer = s => hent("sky", `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${des(s.lat)}&lon=${des(s.lon)}`, TIME / 2, tolkSky);
export const hentKp = () => hent("kp", "https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json", TIME / 2, tolkKp);

/* Skydekke i prosent på et tidspunkt, eller null utenfor varselet */
export function skyVed(d, ms) {
  if (!d || !d.length || ms < d[0][0] - TIME || ms > d.at(-1)[0]) return null; let i = 0; while (i < d.length - 1 && d[i + 1][0] <= ms) i++;
  const a = d[i], b = d[i + 1]; if (!b || ms <= a[0]) return a[1]; return a[1] + (b[1] - a[1]) * (ms - a[0]) / (b[0] - a[0]);
}
/* Den klareste timen mellom to tidspunkter */
export function klarest(d, fra, til) {
  let best = null; for (let t = Math.ceil(fra / TIME) * TIME; t + TIME <= til + 1; t += TIME) { const p = skyVed(d, t), q = skyVed(d, t + TIME); if (p === null || q === null) continue; const s = (p + q) / 2; if (!best || s < best.sky - .5) best = { ms: t, sky: s }; }
  return best;
}
/* Nordlys. NOAA: ovalens sørkant ligger på ca. 66° magnetisk bredde ved Kp 0 og flytter seg ca. 2° sørover per Kp.
   Lyset kan ses fra inntil ca. 1000 km (9°) lenger sør. «Lavt i nord» regnes her som innenfor 500 km (4,5°). */
export function kpKrav(sted) {
  const m = magnetiskBredde(sted); if (m === null) return null; const k = g => Math.max(0, (66 - m - g) / 2);
  return { over: k(0), lavt: k(4.5), såvidt: k(9) };
}
export function nordlys(kp, sted, mørkFra, mørkTil) {
  const krav = kpKrav(sted); if (!krav) return { grunn: "sted" };
  if (mørkFra === null) return { grunn: "lyst", krav };
  const bolker = (kp || []).filter(([t]) => t < mørkTil && t + 3 * TIME > mørkFra); if (!bolker.length) return { grunn: "utenfor", krav };
  const [ms, verdi] = bolker.reduce((a, b) => b[1] > a[1] ? b : a);
  return { krav, bolker, ms: Math.max(ms, mørkFra), til: Math.min(ms + 3 * TIME, mørkTil), kp: verdi, nivå: verdi >= krav.over ? 3 : verdi >= krav.lavt ? 2 : verdi >= krav.såvidt ? 1 : 0 };
}
