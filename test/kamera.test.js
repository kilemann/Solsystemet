/* Lås på planet i fri flyging */
import test from "node:test";
import assert from "node:assert/strict";
import { lagKamera, retning } from "../src/kamera.js";
const G = { min: 0, maks: 1e4 }, avst = (a, b) => Math.hypot(...a.map((c, i) => c - b[i]));
function oppsett() { const v = { sola: { p: [0, 0, 0], r: 1 }, mars: { p: [50, 0, 0], r: .5 } }, k = lagKamera(); k.pos = [50, 1, 6]; k.mål = "mars"; k.tilFly(v); k.settLås("mars", v); return { v, k }; }
const peker = (k, p) => { const f = retning(k.yaw, k.pitch), L = avst(p, k.pos); return f.reduce((s, c, i) => s + c * (p[i] - k.pos[i]) / L, 0); };
test("Høyre spak flyr en hel runde med fast avstand og planeten midt i bildet", () => {
  const { v, k } = oppsett(), L = avst(k.pos, v.mars.p); let maks = 0; k.styr = [1, 0];
  for (let i = 0; i < 900; i++) { k.steg(1 / 60, v, G); assert.ok(Math.abs(avst(k.pos, v.mars.p) - L) < 1e-6); if (i > 200) assert.ok(peker(k, v.mars.p) > .9999); maks = Math.max(maks, 50 - k.pos[0], k.pos[0] - 50, 0 - k.pos[2]); }
  assert.ok(maks > L * .95);
});
test("Låsen følger planeten når tida går", () => { const { v, k } = oppsett(), o = k.pos.map((c, i) => c - v.mars.p[i]); for (let i = 0; i < 100; i++) { v.mars.p = [50 + i, 0, i * 2]; k.steg(1 / 60, v, G); } assert.ok(avst(k.pos.map((c, i) => c - v.mars.p[i]), o) < 1e-6); });
test("Venstre spak går nærmere, men aldri inn i planeten", () => { const { v, k } = oppsett(); k.styr = [0, 1]; for (let i = 0; i < 3000; i++) k.steg(1 / 60, v, G); const L = avst(k.pos, v.mars.p); assert.ok(L >= .5 * 1.059 && L < .56, String(L)); });
test("Når låsen slippes, står kamera og retning i ro", () => { const { v, k } = oppsett(); for (let i = 0; i < 300; i++) k.steg(1 / 60, v, G); const p = k.pos.slice(), y = k.yaw; k.settLås(null, v); k.steg(1 / 60, v, G); assert.ok(avst(p, k.pos) < 1e-9); assert.equal(k.yaw, y); });
test("Farten bremses mykt og stopper helt", () => { const { v, k } = oppsett(); k.settLås(null, v); k.styr = [0, -1]; for (let i = 0; i < 60; i++) k.steg(1 / 60, v, G); k.styr = [0, 0]; k.steg(1 / 60, v, G); assert.ok(k.fart > 0); for (let i = 0; i < 120; i++) k.steg(1 / 60, v, G); assert.equal(k.fart, 0); assert.equal(k.rører, false); });
