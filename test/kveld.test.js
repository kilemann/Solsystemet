/* Himmelen i kveld. Fasit for høyde og retning: Astropy (uten lysbrytning), Kristiansand. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { horisont, kveldshimmel, midnatt, himmelretning, stjernehimmel, KRISTIANSAND as K } from "../src/kveld.js";
process.env.TZ = "Europe/Oslo";
test("Høyde og retning stemmer med Astropy innenfor 0,2°", () => {
  let n = 0; for (const [t, id, h, az] of JSON.parse(fs.readFileSync(new URL("astropy-horisont.json", import.meta.url)))) {
    if (h < 3) continue; const p = horisont(id, Date.parse(t), K), bryt = 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * Math.PI / 180) / 60; n++;
    assert.ok(Math.abs(p.hoyde - h - bryt) < .2, `${t} ${id} ${p.hoyde} ${h}`); assert.ok(Math.abs(p.az - az) * Math.cos(h * Math.PI / 180) < .2, `${t} ${id} ${p.az} ${az}`); }
  assert.ok(n >= 8);
});
test("Polarstjerna står rett i nord, like høyt som breddegraden", () => {
  const R = Math.PI / 180, a = 37.95 * R, d = 89.264 * R, [az, h] = stjernehimmel(Date.UTC(2026, 11, 29, 20), K)(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d));
  assert.ok(Math.abs(h - K.lat) < 1); assert.ok(Math.min(az, 360 - az) < 2);
});
test("Riktig natt: ettermiddag gir kommende natt, kl. 03 gir natta som pågår", () => {
  const m = new Date(2026, 11, 30).getTime(); assert.equal(midnatt(new Date(2026, 11, 29, 17).getTime(), K), m); assert.equal(midnatt(new Date(2026, 11, 30, 3).getTime(), K), m);
});
test("Vinduene ligger når det er mørkt og kloden er oppe", () => {
  for (const d of [new Date(2026, 11, 29, 17), new Date(2026, 5, 21, 17), new Date(2027, 1, 20, 17)]) for (const k of kveldshimmel(d.getTime(), K).kloder) {
    if (!k.beste) { assert.ok(k.hvorfor); continue; } for (const v of k.vindu) for (const t of [v.fra, v.til]) { assert.ok(horisont("sola", t, K).hoyde < 0); assert.ok(horisont(k.id, t, K).hoyde > 2.9); } }
});
test("Midnattssol i Tromsø gir ingen natt og ingen feil", () => { const h = kveldshimmel(new Date(2026, 5, 21, 17).getTime(), { lat: 69.65, lon: 18.96 }); assert.equal(h.fra, null); assert.ok(h.kloder.every(k => !k.beste)); });
test("Himmelretninger", () => { assert.equal(himmelretning(0), "nord"); assert.equal(himmelretning(350), "nord"); assert.equal(himmelretning(135), "sørøst"); assert.equal(himmelretning(260), "vest"); });
