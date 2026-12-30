import test from "node:test";
import assert from "node:assert/strict";
import { tolkSky, tolkKp, skyVed, klarest, kpKrav, nordlys } from "../src/varsel.js";
import { misvisning, magnetiskBredde } from "../src/magnetfelt.js";
import { KRISTIANSAND as K } from "../src/kveld.js";
const T = Date.UTC(2026, 11, 30, 18), t = 3600000, TROMSO = { lat: 69.65, lon: 18.96 };
test("MET: skydekke leses og interpoleres", () => {
  const d = tolkSky({ properties: { timeseries: [[0, 60], [1, 40], [2, 80], [8, 20]].map(([h, c]) => ({ time: new Date(T + h * t).toISOString(), data: { instant: { details: { cloud_area_fraction: c } } } })) } });
  assert.equal(skyVed(d, T + t / 2), 50); assert.equal(skyVed(d, T + 5 * t), 50); assert.equal(skyVed(d, T + 9 * t), null); assert.equal(klarest(d, T, T + 3 * t).ms, T);
});
test("NOAA: begge formatene gir samme svar, og tidene er UTC", () => {
  const a = tolkKp([{ time_tag: "2027-01-01T21:00:00", kp: 2.33, observed: "predicted", noaa_scale: null }]), b = tolkKp([["time_tag", "kp", "observed", "noaa_scale"], ["2027-01-01 21:00:00", "2.33", "predicted", null]]);
  assert.deepEqual(a, b); assert.equal(a[0][0], Date.UTC(2027, 0, 1, 21));
});
test("Magnetfelt: kjente verdier", () => { assert.ok(Math.abs(magnetiskBredde(K) - 55.24) < .3); assert.ok(Math.abs(magnetiskBredde(TROMSO) - 67.22) < .4); assert.ok(Math.abs(misvisning(K) - 3.96) < .3); assert.equal(magnetiskBredde({ lat: 10, lon: 0 }), null); });
test("Nordlys: Tromsø ligger under ovalen, Kristiansand trenger Kp ca. 3 og 5,4", () => {
  assert.equal(kpKrav(TROMSO).over, 0); const k = kpKrav(K); assert.ok(Math.abs(k.lavt - 3.1) < .3 && Math.abs(k.over - 5.4) < .3);
  const n = v => nordlys([[T, 1], [T + 3 * t, v]], K, T + t, T + 5 * t); assert.equal(n(6).nivå, 3); assert.equal(n(4).nivå, 2); assert.equal(n(2).nivå, 1); assert.equal(n(4).til, T + 5 * t);
  assert.equal(nordlys([], K, null, null).grunn, "lyst"); assert.equal(nordlys([[T, 5]], K, T + 90 * t, T + 99 * t).grunn, "utenfor");
});
