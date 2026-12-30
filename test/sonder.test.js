/* Voyager mot NASA JPL Horizons, på datoer som ikke er brukt i src/sonder.js */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { sondePos, oppskutt, passeringer, sportider } from "../src/sonder.js";
import { posisjoner, tilScene, hendelser } from "../src/astro.js";
const F = JSON.parse(fs.readFileSync(new URL("voyager-horizons.json", import.meta.url))), av = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
test("Avvik under 0,02 AU eller 0,03 % av avstanden på elleve kontrolldatoer", () => { let m = 0; for (const id in F) for (const [d, ...p] of F[id]) { const v = sondePos(id, Date.parse(d + "T00:00Z")), a = av([v.x, v.y, v.z], p); m = Math.max(m, a); assert.ok(a < Math.max(.02, Math.hypot(...p) * 3e-4), `${id} ${d} ${a}`); } });
test("Sondene starter ved Jorda og er ved planeten når de passerer, uten hopp i banen", () => {
  for (const id in F) { const o = oppskutt(id); assert.equal(sondePos(id, o - 864e5), null); assert.ok(av(tilScene(sondePos(id, o + 6e4)), posisjoner(o + 6e4).jorda) < .01);
    for (const [pl, t] of passeringer(id)) assert.ok(av(tilScene(sondePos(id, t)), posisjoner(t)[pl]) < .01, `${id} ${pl}`);
    for (let t = o + 864e5; t < Date.UTC(1995, 0, 1); t += 864e5) { const a = sondePos(id, t), b = sondePos(id, t + 864e5), s = av([a.x, a.y, a.z], [b.x, b.y, b.z]); assert.ok(s > .004 && s < .05, `${id} ${new Date(t).toISOString()} ${s}`); } }
});
test("Hendelser: Voyager 2 ved Neptun i 1989", () => assert.ok(hendelser(1989).some(h => /Voyager 2 passerer Neptun/.test(h.tekst))));
test("Sporet er sortert", () => { const t = sportider("voyager2", Date.UTC(2101, 0, 1)); assert.ok(t.length < 1024 && t.every((x, i) => !i || x >= t[i - 1])); });
