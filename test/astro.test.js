/* Kontrollerer posisjonene mot NASA JPL DE421 (jpl-de421.json, ekvatorial J2000, AU), og at skala og hendelser er riktige. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as A from "../lib/astronomy.js";
import { posisjoner, tilScene, akser, hendelser, bane, raDek, avstandMellom, ytterpunkt } from "../src/astro.js";
import { KROPPER, PAA_ID, PLANETER } from "../src/data.js";
import { avstandLov, plasser, radius, ekteRadius } from "../src/skala.js";

const fasit = JSON.parse(fs.readFileSync(new URL("jpl-de421.json", import.meta.url)));
const len = v => Math.hypot(...v), vinkel = (a, b) => Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / len(a) / len(b))) * 180 / Math.PI * 60;
const msFraTT = jd => A.AstroTime.FromTerrestrialTime(jd - 2451545).date.getTime();

test("Planetene står innenfor 1 bueminutt og 0,1 % i avstand fra NASA JPL DE421", () => {
  let verst = 0;
  for (const f of fasit) { const p = posisjoner(msFraTT(f.jdTT));
    for (const k of PLANETER) { const [x, y, z] = f[k.ast.toLowerCase()], j = tilScene({ x, y, z }), v = vinkel(p[k.id], j); verst = Math.max(verst, v);
      assert.ok(v < 1, `${k.navn} ${f.dato}: ${v}'`); assert.ok(Math.abs(len(p[k.id]) / len(j) - 1) < 1e-3, `${k.navn} ${f.dato}`); } }
  console.log("største avvik", verst.toFixed(3), "bueminutt");
});
test("Månen står innenfor 3 bueminutt", () => { for (const f of fasit) { const [x, y, z] = f.moonGeo; assert.ok(vinkel(posisjoner(msFraTT(f.jdTT)).maanen, tilScene({ x, y, z })) < 3); } });
test("Ekliptikken er flat: Jorda har nesten ingen høyde, og går mot klokka sett fra nord", () => {
  const a = posisjoner(Date.UTC(2026, 0, 1)).jorda, b = posisjoner(Date.UTC(2026, 1, 1)).jorda;
  assert.ok(Math.abs(a[1]) < 1e-3); assert.ok(a[2] * b[0] - a[0] * b[2] > 0);
});
test("Jordas rotasjon: Greenwich peker mot Sola kl. 12 UTC når tidsjevningen er null (15. april)", () => {
  const t = Date.UTC(2026, 3, 15, 12), x = akser(PAA_ID.jorda, t), sol = posisjoner(t).jorda.map(c => -c), n = x.nord;
  const d = sol[0] * n[0] + sol[1] * n[1] + sol[2] * n[2], flat = sol.map((c, i) => c - d * n[i]);
  assert.ok(vinkel(flat, x.null) / 60 < .1); assert.ok(vinkel(n, raDek(0, 90)) / 60 < .3);
});
test("Skala: retningen er alltid den samme, Jorda står omtrent stille, og ekte skala er riktig", () => {
  const p = posisjoner(Date.UTC(2026, 11, 29));
  for (const k of KROPPER) { if (k.id === "sola") continue; for (const s of [0, .5, 1]) assert.ok(vinkel(plasser(p[k.id], avstandLov(k, s)), p[k.id]) < .01);
    assert.ok(Math.abs(len(plasser(p[k.id], avstandLov(k, 1))) - len(p[k.id]) * 10) < 1e-9); assert.ok(Math.abs(radius(k, 1) / ekteRadius(k) - 1) < 1e-9); }
});
test("Oversikt: ingen kloder overlapper hverandre", () => {
  for (let i = 0; i < 400; i++) { const p = posisjoner(Date.UTC(1950, 0, 1) + i * 91.3 * 864e5), w = {};
    for (const k of KROPPER) { if (k.sonde) continue; const q = plasser(p[k.id], avstandLov(k, 0)); w[k.id] = { q: k.mor ? q.map((c, j) => c + w[k.mor].q[j]) : q, r: radius(k, 0) }; }
    const id = Object.keys(w); for (let a = 0; a < id.length; a++) for (let b = a + 1; b < id.length; b++) assert.ok(len(w[id[a]].q.map((c, j) => c - w[id[b]].q[j])) > w[id[a]].r + w[id[b]].r, `${id[a]} og ${id[b]}`); }
});
test("Banene går gjennom planeten", () => { const t = Date.UTC(2026, 5, 1); for (const k of PLANETER) { const b = bane(k, t, 64), p = posisjoner(t)[k.id]; assert.ok(len(p.map((c, i) => c - b[32 * 3 + i])) < 1e-6 * len(p)); } });
test("Hendelser i 2026: kjente datoer", () => {
  const h = hendelser(2026), dag = re => h.filter(x => re.test(x.tekst)).map(x => new Date(x.ms).toISOString().slice(0, 10));
  assert.deepEqual(dag(/Vårjevn/), ["2026-03-20"]); assert.deepEqual(dag(/Sommersol/), ["2026-06-21"]);
  assert.deepEqual(dag(/Total solform/), ["2026-08-12"]); assert.deepEqual(dag(/Jupiter i/), ["2026-01-10"]); assert.deepEqual(dag(/^Total måne/), ["2026-03-03"]);
  assert.deepEqual(dag(/Mars i/), []); assert.ok(h.every((x, i) => !i || x.ms >= h[i - 1].ms));
});
test("Avstand: Jorda og Mars nærmest rundt 20. februar 2027 på 0,678 AU, og måner regnes fra Sola", () => {
  const y = ytterpunkt("jorda", "mars", 2027); assert.ok(Math.abs(y.min.au - .678) < .001, String(y.min.au)); assert.match(new Date(y.min.ms).toISOString(), /^2027-02-(19|20)/);
  const p = posisjoner(Date.UTC(2026, 11, 30)); assert.ok(Math.abs(avstandMellom("jorda", "maanen", p) - len(p.maanen)) < 1e-12); assert.ok(Math.abs(avstandMellom("mars", "sola", p) - len(p.mars)) < 1e-12);
});
test("Pluto gir ingen hendelser, men har plass og bane", () => { assert.ok(hendelser(2026).every(h => h.fokus !== "pluto")); assert.ok(len(posisjoner(Date.UTC(2026, 11, 30)).pluto) > 35); });
