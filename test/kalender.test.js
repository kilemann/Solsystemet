import test from "node:test";
import assert from "node:assert/strict";
import { flytt, uke } from "../src/kalender.js";
process.env.TZ = "Europe/Oslo";
const d = (...a) => new Date(...a).getTime();
test("Månedshopp treffer siste dag når måneden er kortere", () => { assert.equal(flytt(d(2026, 0, 31, 12), 1, 0), d(2026, 1, 28, 12)); assert.equal(flytt(d(2026, 2, 31, 12), -1, 0), d(2026, 1, 28, 12)); assert.equal(flytt(d(2026, 11, 29, 12), 1, 0), d(2027, 0, 29, 12)); });
test("Døgnhopp beholder klokkeslettet over sommertid", () => assert.equal(flytt(d(2026, 2, 28, 18, 5), 0, 1), d(2026, 2, 29, 18, 5)));
test("Ukenummer (ISO)", () => { assert.equal(uke(new Date(2026, 11, 29)), 53); assert.equal(uke(new Date(2027, 0, 4)), 1); assert.equal(uke(new Date(2026, 5, 15)), 25); });
