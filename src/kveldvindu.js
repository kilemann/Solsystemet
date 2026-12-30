/* Vinduet «Himmelen i kveld»: panorama mot sør og liste over hva som er synlig */
import { PAA_ID } from "./data.js";
import { KRISTIANSAND, kveldshimmel, horisont, himmelretning, hjelpemiddel, stjernehimmel } from "./kveld.js";

import { hentSkyer, hentKp, skyVed, klarest, nordlys } from "./varsel.js";
import { kameravindu } from "./kamerahimmel.js";

const $ = id => document.getElementById(id), kl = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit" }), dato = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "long" });
const AZ0 = 30, AZ1 = 330, TOPP = 66;                   // utsnittet dekker alle retninger planetene kan stå i herfra
let sky = null, skyStatus = "", kp = null, kpStatus = "", visNr = 0;
let sted = KRISTIANSAND, himmel = null, tid = 0, stjerner = null;
try { const s = JSON.parse(localStorage.getItem("solsystemet.sted")); if (s && Math.abs(s.lat) <= 90 && Math.abs(s.lon) <= 180) sted = { navn: "Min posisjon", lat: +s.lat, lon: +s.lon }; } catch { /* standardsted */ }

const blandFarge = (a, b, t) => a.map((c, i) => Math.round(c + (b[i] - c) * t));
const HIM = [[-18, [5, 8, 18], [9, 14, 30]], [-12, [8, 13, 32], [22, 32, 62]], [-6, [20, 34, 74], [98, 88, 104]], [0, [62, 104, 160], [226, 158, 104]], [8, [92, 150, 208], [172, 206, 232]]];
function himmelfarge(h) {
  if (h <= HIM[0][0]) return HIM[0].slice(1); if (h >= HIM.at(-1)[0]) return HIM.at(-1).slice(1);
  const i = HIM.findIndex(x => x[0] > h), a = HIM[i - 1], b = HIM[i], t = (h - a[0]) / (b[0] - a[0]); return [blandFarge(a[1], b[1], t), blandFarge(a[2], b[2], t)];
}
function tegn() {
  const c = $("panorama"), B = c.clientWidth, H = c.clientHeight, px = Math.min(devicePixelRatio || 1, 2); if (!B) return;
  c.width = B * px; c.height = H * px; const g = c.getContext("2d"); g.scale(px, px);
  const bunn = H - 24, X = az => (az - AZ0) / (AZ1 - AZ0) * B, Y = h => bunn - h / TOPP * (bunn - 8), sol = horisont("sola", tid, sted).hoyde;
  const [øvre, nedre] = himmelfarge(sol), gr = g.createLinearGradient(0, 0, 0, bunn); gr.addColorStop(0, `rgb(${øvre})`); gr.addColorStop(1, `rgb(${nedre})`);
  g.fillStyle = gr; g.fillRect(0, 0, B, bunn);
  const synlig = Math.min(1, Math.max(0, (-sol - 6) / 8));
  if (stjerner && synlig) { const f = stjernehimmel(tid, sted); g.fillStyle = "#fff";
    for (const s of stjerner) { const [az, h] = f(s[0], s[1], s[2]); if (h < 0 || h > TOPP || az < AZ0 || az > AZ1) continue; g.globalAlpha = synlig * Math.min(1, 1.05 - s[3] * .17); g.beginPath(); g.arc(X(az), Y(h), Math.max(.5, 1.75 - s[3] * .28), 0, 7); g.fill(); } g.globalAlpha = 1; }
  g.font = "10.5px B612,system-ui,sans-serif"; g.textBaseline = "middle";
  for (const h of [20, 40, 60]) { g.strokeStyle = "rgba(255,255,255,.13)"; g.beginPath(); g.moveTo(0, Y(h)); g.lineTo(B, Y(h)); g.stroke(); g.fillStyle = "rgba(255,255,255,.6)"; g.textAlign = "left"; g.fillText(h + "°", 4, Y(h) - 7); }
  g.fillStyle = "#0a0f14"; g.fillRect(0, bunn, B, 24);
  g.textAlign = "center"; for (const [n, az] of [["NØ", 45], ["Ø", 90], ["SØ", 135], ["S", 180], ["SV", 225], ["V", 270], ["NV", 315]]) { g.fillStyle = n.length === 1 ? "#e4eaf0" : "#93a1b0"; g.fillText(n, X(az), bunn + 13); }
  const tatt = [];
  g.font = "12px B612,system-ui,sans-serif";
  for (const k of himmel.kloder) {
    const h = horisont(k.id, tid, sted); if (h.hoyde < 0 || h.az < AZ0 || h.az > AZ1) continue;
    const kan = k.vindu.some(v => tid >= v.fra - 1 && tid <= v.til + 1), x = X(h.az), y = Y(h.hoyde), r = k.id === "maanen" ? 6 : Math.max(2.4, 4.4 - k.mag * .35);
    g.globalAlpha = kan ? 1 : .38; g.fillStyle = PAA_ID[k.id].tegn; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    const navn = PAA_ID[k.id].navn, b = g.measureText(navn).width; let ly = y - r - 9; if (ly < 9) ly = y + r + 10; while (tatt.some(q => Math.abs(q[0] - x) < (q[2] + b) / 2 + 4 && Math.abs(q[1] - ly) < 13)) ly += 13;
    tatt.push([x, ly, b]); const lx = Math.min(B - b / 2 - 3, Math.max(b / 2 + 3, x)); g.shadowColor = "#000"; g.shadowBlur = 4; g.fillStyle = "#fff"; g.fillText(navn, lx, ly); g.shadowBlur = 0; g.globalAlpha = 1;
  }
  const sk = skyVed(sky, tid); $("kveldKl").textContent = kl.format(tid) + (sk === null ? "" : `, ${Math.round(sk)} % skyer`); $("kveldTid").setAttribute("aria-valuetext", kl.format(tid));
}
function rad(k) {
  const p = PAA_ID[k.id], b = k.beste;
  if (!b) return `<li class="ikke"><i class="prikk" style="--f:${p.tegn}"></i><b>${p.navn}</b><span>${k.hvorfor}</span></li>`;
  const sk = skyVed(sky, b.ms), skT = sk === null ? "" : `, ${Math.round(sk)} % skyer`;
  const ekstra = k.id === "maanen" ? `${Math.round(k.belyst * 100)} % belyst` : hjelpemiddel(k.mag);
  return `<li><button data-ms="${b.ms}"><i class="prikk" style="--f:${p.tegn}"></i><b>${p.navn}</b><span class="kn">${k.vindu.map(v => `${kl.format(v.fra)}–${kl.format(v.til)}`).join(" og ")}</span><small>${ekstra}${skT}</small><small class="kn">Best ${kl.format(b.ms)} i ${himmelretning(b.az)}, ${Math.round(b.hoyde)}° høyt</small></button></li>`;
}
/* Skydekke time for time under panoramaet: lys søyle er skyer, mørk er klart */
function tegnSky() {
  const fra = +$("kveldTid").min, til = +$("kveldTid").max, n = 48, v = Array.from({ length: n }, (_, i) => skyVed(sky, fra + (i + .5) / n * (til - fra))), har = v.some(x => x !== null);
  $("skystripe").hidden = !har; if (har) $("skystripe").style.background = `linear-gradient(90deg,${v.map((x, i) => `${x === null ? "transparent" : `rgba(196,208,222,${(.06 + x / 100 * .9).toFixed(2)})`} ${((i + .5) / n * 100).toFixed(1)}%`).join(",")})`;
  const a = himmel.mørkFra ?? fra, b = himmel.mørkTil ?? til, best = sky && klarest(sky, Math.max(a, Date.now() - 1800000), b), T = $("skyTekst");
  if (best) { const s = Math.round(best.sky); T.textContent = `${s <= 25 ? "Klar himmel ventes" : s <= 60 ? "Delvis klart" : s <= 85 ? "Mye skyer" : "Overskyet"}. ${s <= 85 ? `Klarest ${kl.format(best.ms)}–${kl.format(best.ms + 3600000)}, med ${s} % skyer.` : `Minst skyer ${kl.format(best.ms)}–${kl.format(best.ms + 3600000)} (${s} %).`}`; }
  else T.textContent = skyStatus || "Skyvarselet dekker ikke denne natta. Det går ni til ti døgn frem.";
}
const NIVÅ = ["Lite sannsynlig", "Liten sjanse, helt nede ved horisonten i nord", "Kan ses lavt i nord", "Kan stå høyt på himmelen"], tk = x => x.toLocaleString("nb-NO", { maximumFractionDigits: 1 });
function tegnNordlys() {
  const n = nordlys(kp, sted, himmel.mørkFra, himmel.mørkTil), T = $("nlTekst"), S = $("nlStolper"); S.innerHTML = ""; $("nordlys").dataset.niva = n.nivå ?? 0;
  if (n.grunn === "sted") { T.textContent = "Nordlysdelen dekker bare steder mellom 40° og 80° nord."; $("nlKrav").textContent = ""; return; }
  const k = n.krav, st = sted === KRISTIANSAND ? "Fra Kristiansand" : "Der du er";
  $("nlKrav").textContent = k.over < .5 ? `${st} er du rett under nordlysovalen, så det kan ses også når Kp er lav.` : `${st} trengs omtrent Kp ${tk(Math.ceil(k.lavt * 3) / 3)} for å se det lavt i nord, og Kp ${tk(Math.ceil(k.over * 3) / 3)} for å få det høyt på himmelen.`;
  if (n.grunn === "lyst") { T.textContent = "Det blir ikke mørkt nok til å se nordlys denne natta."; return; }
  if (n.grunn === "utenfor") { T.textContent = kpStatus || "Nordlysvarselet dekker bare de neste to til tre døgnene."; return; }
  const sk = skyVed(sky, (n.ms + n.til) / 2);
  T.innerHTML = `<b>${NIVÅ[n.nivå]}.</b> Høyest Kp ${tk(n.kp)} mellom ${kl.format(n.ms)} og ${kl.format(n.til)}${sk === null ? "" : `, med ${Math.round(sk)} % skyer`}.`;
  S.innerHTML = n.bolker.map(([t, v]) => `<div class="${v >= k.over ? "n3" : v >= k.lavt ? "n2" : v >= k.såvidt ? "n1" : ""}"><b>${tk(v)}</b><i style="height:${Math.max(3, v / 9 * 46).toFixed(0)}px"></i><span>${kl.format(t).slice(0, 2)}–${kl.format(t + 10800000).slice(0, 2)}</span></div>`).join("");
}
function tegnVarsel() { $("kveldListe").innerHTML = liste(); tegnSky(); tegnNordlys(); tegn(); }
const liste = () => { const k = himmel.kloder; return [...k.filter(x => x.beste), ...k.filter(x => !x.beste)].map(rad).join(""); };
function hentVarsler() {
  const nr = ++visNr; sky = null; skyStatus = "Henter skyvarsel …"; if (!kp) kpStatus = "Henter nordlysvarsel …";
  hentSkyer(sted).then(r => { if (nr !== visNr) return; sky = r.data; skyStatus = ""; }, () => { if (nr === visNr) skyStatus = "Fikk ikke hentet skyvarselet. Sjekk at du har nett."; }).then(() => { if (nr === visNr) tegnVarsel(); });
  hentKp().then(r => { kp = r.data; kpStatus = ""; }, () => { if (!kp) kpStatus = "Fikk ikke hentet nordlysvarselet. Sjekk at du har nett."; }).then(() => { if (nr === visNr) tegnVarsel(); });
}
function vis(ms) {
  himmel = kveldshimmel(ms, sted);
  const m = himmel.midnatt, iKveld = Math.abs(Date.now() - ms) < 60000, d = new Date(m - 3600000);
  $("kTittel").textContent = iKveld ? "Himmelen i kveld" : `Himmelen ${dato.format(d)} ${d.getFullYear()}`;
  $("kSted").textContent = sted.navn; $("kGps").textContent = sted === KRISTIANSAND ? "Bruk min posisjon" : "Bruk Kristiansand"; $("kGps").hidden = sted === KRISTIANSAND && !navigator.geolocation;
  const kan = himmel.kloder.filter(k => k.beste);
  const øye = kan.filter(k => k.id !== "maanen" && k.mag < 4.5).length;
  $("kSum").textContent = himmel.fra === null ? "Sola går ikke ned denne natta." : `${himmel.til - himmel.fra > 23.9 * 3600000 ? "Sola er nede hele døgnet." : `Sola er nede ${kl.format(himmel.fra)}–${kl.format(himmel.til)}.`} ${øye ? `${øye} ${øye === 1 ? "planet" : "planeter"} kan ses uten kikkert i klarvær.` : "Ingen planeter kan ses uten kikkert."}`;
  const fra = himmel.fra ?? m - 6 * 3600000, til = himmel.til ?? m + 6 * 3600000, s = $("kveldTid"); s.min = fra; s.max = til; s.step = 60000;
  $("kFra").textContent = kl.format(fra); $("kTil").textContent = kl.format(til);
  tid = ms > fra && ms < til ? ms : (kan.find(k => k.id !== "maanen") || kan[0])?.beste.ms ?? m; s.value = tid; hentVarsler(); tegnVarsel();
}
export function kveldvindu({ hentMs, åpne }) {
  let sist = 0;
  kameravindu({ hentSted: () => sted, hentStjerner: () => stjerner });
  const start = () => { sist = hentMs(); åpne("kveld"); vis(sist); if (!stjerner) fetch("lib/stjerner.json").then(r => r.json()).then(d => { stjerner = []; const R = Math.PI / 180;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2] < 4.7) { const a = d[i] * R, e = d[i + 1] * R; stjerner.push([Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e), d[i + 2]]); } tegn(); }).catch(() => {}); };
  $("kveldknapp").onclick = start;
  $("kveldTid").oninput = e => { tid = +e.target.value; tegn(); };
  $("kveldListe").onclick = e => { const b = e.target.closest("button"); if (!b) return; tid = +b.dataset.ms; $("kveldTid").value = tid; tegn(); $("panorama").scrollIntoView({ block: "nearest", behavior: "smooth" }); };
  $("kGps").onclick = () => {
    const lagre = v => { try { v ? localStorage.setItem("solsystemet.sted", JSON.stringify(v)) : localStorage.removeItem("solsystemet.sted"); } catch { /* huskes ikke */ } };
    if (sted !== KRISTIANSAND) { sted = KRISTIANSAND; lagre(null); vis(sist); return; }
    $("kGps").textContent = "Henter posisjon …";
    navigator.geolocation.getCurrentPosition(p => { sted = { navn: "Min posisjon", lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }; lagre(sted); vis(sist); },
      () => { $("kGps").textContent = "Fikk ikke posisjon. Prøv igjen"; }, { timeout: 10000, maximumAge: 600000 });
  };
  addEventListener("resize", () => { if (!$("kveld").hidden) tegn(); });
}
