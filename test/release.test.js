/* Versjonen skal være lik overalt, og alt som lagres for bruk uten nett må finnes. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const les = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), V = JSON.parse(les("package.json")).version;
test("Samme versjon i overskrift, info-vindu, README og sw.js", () => {
  const h = les("index.html"); assert.ok(h.includes(`<span class="ver">v${V}</span>`));
  assert.equal(/<div class="vlog">\s*<b>v([\d.]+)<\/b>/.exec(h)[1], V); assert.equal(/^# Solsystemet v([\d.]+)/.exec(les("README.md"))[1], V);
  assert.equal(/## Versjoner\s+- ([\d.]+)/.exec(les("README.md"))[1], V); assert.ok(les("sw.js").includes(`VERSJON = "${V}"`));
});
test("Alle filer i sw.js finnes", () => {
  const s = les("sw.js"), liste = new Function(s.match(/const KODE[\s\S]*?\];\nconst FAST[\s\S]*?\];/)[0] + "return [...KODE,...FAST]")();
  for (const f of liste) if (f !== "./") assert.ok(fs.existsSync(new URL("../" + f, import.meta.url)), f);
  for (const f of fs.readdirSync(new URL("../src", import.meta.url))) assert.ok(liste.includes("src/" + f), f);
});
