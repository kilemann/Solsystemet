/* Voyager 1 og 2. Tilstander (posisjon i AU, fart i AU/døgn, heliosentrisk ICRF) fra NASA JPL Horizons, 30. desember 2026.
   Mellom punktene følges en vanlig bane rundt Sola fra punktet før og punktet etter, og de to blandes jevnt.
   Ved planetpasseringene byttes strekning. Der trekkes banen inn til planeten i noen døgn, så sonden passerer på rett sted. */
import * as A from "../lib/astronomy.js";
const GM = 0.0002959122082855911, J2000 = 2451545, ut = s => (Date.parse(s) / 864e5) + 2440587.5;
export const TUR = {
  voyager1: { opp: ut("1977-09-05T12:56Z"), forbi: [["jupiter", ut("1979-03-05T12:05Z")], ["saturn", ut("1980-11-12T23:46Z")]], p: [
    [2443431.5, 1.0227124, 0.5234255, 0.2436530, -3.1905329e-3, 1.8980140e-2, 8.6038157e-3],
    [2443660.5, -0.9826396, 2.8969400, 1.3103315, -9.1196153e-3, 5.4306530e-3, 2.4143231e-3],
    [2443905.5, -2.9818587, 3.7476511, 1.6848856, -7.2784659e-3, 2.1788392e-3, 9.4025260e-4],
    [2443978.5, -3.7271928, 3.5828329, 1.6403156, -1.1922476e-2, -6.1792917e-3, -2.0404699e-3],
    [2444270.5, -6.8803049, 1.5963590, 0.9542757, -9.8293833e-3, -7.1881812e-3, -2.5508675e-3],
    [2444513.5, -9.1246895, -0.1709579, 0.3197163, -8.7408634e-3, -7.3066924e-3, -2.6465004e-3],
    [2444619.5, -9.7301964, -1.2211789, 0.3708076, -3.4792994e-3, -1.1585265e-2, 2.5707677e-3],
    [2446066.5, -12.9933109, -17.1727292, 3.8890050, -1.6592725e-3, -1.0528285e-2, 2.3199436e-3],
    [2447936.5, -15.7413217, -36.2695224, 8.0969814, -1.3612561e-3, -9.9990507e-3, 2.1995029e-3],
    [2456164.5, -26.0024138, -115.9909302, 25.6348421, -1.2104270e-3, -9.5362271e-3, 2.0996984e-3],
    [2461404.5, -32.2705902, -165.7645622, 36.5880854, -1.1948360e-3, -9.4711197e-3, 2.0823534e-3]] },
  voyager2: { opp: ut("1977-08-20T14:29Z"), forbi: [["jupiter", ut("1979-07-09T22:29Z")], ["saturn", ut("1981-08-26T03:24Z")], ["uranus", ut("1986-01-24T17:59Z")], ["neptun", ut("1989-08-25T03:56Z")]], p: [
    [2443431.5, 1.0157232, 0.5454048, 0.3356569, -3.6487842e-3, 1.7767694e-2, 9.0760775e-3],
    [2443721.5, -1.5485165, 2.9162889, 1.4415006, -8.4959303e-3, 3.0627365e-3, 1.1648137e-3],
    [2444025.5, -3.7036216, 3.2595680, 1.5081800, -5.7991158e-3, -1.0882773e-4, -3.9814037e-4],
    [2444117.5, -4.4648232, 2.9582302, 1.3930953, -9.2833046e-3, -6.1026417e-3, -2.0916993e-3],
    [2444452.5, -7.1111795, 0.7411977, 0.6004572, -6.7522504e-3, -6.8987235e-3, -2.5303454e-3],
    [2444800.5, -9.1684737, -1.6615192, -0.2932502, -5.2382676e-3, -6.8515275e-3, -2.5747900e-3],
    [2444892.5, -9.2852141, -2.4843224, -0.6451800, 2.2467416e-3, -1.0487423e-2, -4.7856081e-3],
    [2445700.5, -6.7052757, -10.4988178, -4.3444741, 3.8219246e-3, -9.3181227e-3, -4.3417159e-3],
    [2446370.5, -4.0189341, -16.4821612, -7.1439150, 4.1226662e-3, -8.6089661e-3, -4.0407525e-3],
    [2446521.5, -3.1795617, -17.7463632, -7.6907384, 7.3830813e-3, -8.0614640e-3, -3.0818152e-3],
    [2447161.5, 1.5551132, -22.7814705, -9.6096851, 7.3974030e-3, -7.7033774e-3, -2.9283700e-3],
    [2447708.5, 5.5937124, -26.9377584, -11.1873689, 7.3675248e-3, -7.5078348e-3, -2.8464189e-3],
    [2447831.5, 6.1814886, -27.5574016, -11.9404210, 2.6665345e-3, -3.0042479e-3, -8.7632823e-3],
    [2451544.5, 15.7906537, -37.5766374, -43.7385662, 2.5210863e-3, -2.5195977e-3, -8.4080733e-3],
    [2461404.5, 40.1087639, -61.2911798, -124.9852750, 2.4277723e-3, -2.3496642e-3, -8.1416898e-3]] },
};
const AST = { jorda: "Earth", jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptun: "Neptune" };
const planet = (id, jd) => { const v = A.HelioVector(AST[id], A.MakeTime(jd - J2000)); return [v.x, v.y, v.z]; };

/* Keplerbane fra en tilstand, dt døgn frem eller tilbake (universelle variabler) */
export function kepler(s, dt) {
  const r = s.slice(1, 4), v = s.slice(4), r0 = Math.hypot(...r), rv = r[0] * v[0] + r[1] * v[1] + r[2] * v[2], k = Math.sqrt(GM), al = 2 / r0 - (v[0] ** 2 + v[1] ** 2 + v[2] ** 2) / GM;
  let x = dt * k / r0, C, S, z, rr = r0, lav = -60, høy = 60;
  for (let i = 0; i < 200; i++) {
    z = al * x * x;
    if (z > 1e-3) { const q = Math.sqrt(z); C = (1 - Math.cos(q)) / z; S = (q - Math.sin(q)) / q ** 3; } else if (z < -1e-3) { const q = Math.sqrt(-z); C = (Math.cosh(q) - 1) / -z; S = (Math.sinh(q) - q) / q ** 3; } else { C = .5 - z / 24 + z * z / 720; S = 1 / 6 - z / 120 + z * z / 5040; }
    const F = r0 * x * (1 - z * S) + rv / k * x * x * C + x ** 3 * S - k * dt; rr = x * x * C + rv / k * x * (1 - z * S) + r0 * (1 - z * C);
    if (!Number.isFinite(F) || !Number.isFinite(rr)) { if (x > 0) høy = Math.min(høy, x); else lav = Math.max(lav, x); x = (lav + høy) / 2; continue; }
    if (F > 0) høy = Math.min(høy, x); else lav = Math.max(lav, x);
    let n = x - F / rr; if (!(n > lav && n < høy)) n = (lav + høy) / 2;
    if (Math.abs(n - x) < 1e-12 * (1 + Math.abs(x))) { x = n; break; } x = n;
  }
  const f = 1 - x * x / r0 * C, g = dt - x ** 3 / k * S; return [0, 1, 2].map(i => f * r[i] + g * v[i]);
}
/* Strekningene mellom oppskyting og passeringer, med avviket som må fordeles i hver ende */
const strekk = {};
function deler(id) {
  if (strekk[id]) return strekk[id];
  const T = TUR[id], g = [["jorda", T.opp], ...T.forbi];
  return strekk[id] = g.map(([pl, t0], i) => {
    const slutt = g[i + 1], t1 = slutt ? slutt[1] : Infinity, p = T.p.filter(s => s[0] > t0 && s[0] < t1), d = { t0, t1, p };
    d.a = planet(pl, t0).map((c, j) => c - rå(d, t0)[j]); d.b = slutt ? planet(slutt[0], t1).map((c, j) => c - rå(d, t1)[j]) : [0, 0, 0]; return d;
  });
}
function rå({ p }, jd) {
  let i = 0; while (i < p.length - 1 && p[i + 1][0] <= jd) i++;
  const a = kepler(p[i], jd - p[i][0]); if (jd < p[i][0] || i === p.length - 1) return a;
  const u = (jd - p[i][0]) / (p[i + 1][0] - p[i][0]), w = u * u * (3 - 2 * u), b = kepler(p[i + 1], jd - p[i + 1][0]); return a.map((c, j) => c * (1 - w) + b[j] * w);
}
/* Ekvatorial J2000 i AU fra Sola, eller null før oppskyting */
export function sondePos(id, ms) {
  const jd = A.MakeTime(new Date(ms)).tt + J2000; if (jd < TUR[id].opp) return null;
  const d = deler(id).find(x => jd < x.t1), v = rå(d, jd), ea = Math.exp(-(jd - d.t0) / 8), eb = Number.isFinite(d.t1) ? Math.exp(-(d.t1 - jd) / 8) : 0;
  return { x: v[0] + d.a[0] * ea + d.b[0] * eb, y: v[1] + d.a[1] * ea + d.b[1] * eb, z: v[2] + d.a[2] * ea + d.b[2] * eb };
}
export const oppskutt = id => (TUR[id].opp - 2440587.5) * 864e5;
export const passeringer = id => TUR[id].forbi.map(([pl, t]) => [pl, (t - 2440587.5) * 864e5]);
/* Tidspunkter langs sporet: tettest ved passeringene og i begynnelsen */
export function sportider(id, slutt) {
  const t = new Set(), o = oppskutt(id); for (let d = 0; d < 12.5 * 365; d += 12) t.add(o + d * 864e5); for (let m = o + 12.5 * 365 * 864e5; m < slutt; m += 180 * 864e5) t.add(m);
  for (const [, p] of passeringer(id)) for (const d of [-9, -6, -4, -2, -1, 0, 1, 2, 4, 6, 9]) t.add(p + d * 864e5);
  return [...t, slutt].sort((a, b) => a - b);
}
