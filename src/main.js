import { KROPPER, PAA_ID, PLANETER, AU_KM, LYS_KM_S } from "./data.js";
import { posisjoner, bane, akser, fakta, hendelser, avstandMellom, ytterpunkt, MIN_AAR, MAKS_AAR } from "./astro.js";
import { radius, avstandLov, plasser, ENHET } from "./skala.js";
import { oppskutt, sportider } from "./sonder.js";
import { lagKamera, retning } from "./kamera.js";
import { lagScene } from "./scene.js";
import { kveldvindu } from "./kveldvindu.js";
import { skinvelger } from "./skins.js";
import { kalender, flytt } from "./kalender.js";

const $ = id => document.getElementById(id), DAG = 86400000;
const huske = { les: k => { try { return localStorage.getItem("solsystemet." + k); } catch { return null; } }, lagre: (k, v) => { try { localStorage.setItem("solsystemet." + k, v); } catch { /* uten lagring */ } } };
const tall = (x, d = 0) => x.toLocaleString("nb-NO", { minimumFractionDigits: d, maximumFractionDigits: d });
const klem = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- Tilstand ---------- */
const TAKT = [["1 time/s", 3600], ["1 døgn/s", 86400], ["1 uke/s", 604800], ["1 måned/s", 2629800], ["1 år/s", 31557600]];
let maal = null;                                                       // { a, b } når avstand måles
let ms = Date.now(), live = true, spiller = 0, takt = 2;               // spiller: 1 frem, -1 baklengs, 0 stopp
let s = 0, sMål = 0, valgt = null, alle = true, tegnPåNytt = true;
let B = innerWidth, H = innerHeight, oppe = 0, nede = 0;
const verden = {}, aksene = {}, skjult = {};
let pos, scene;
const kam = lagKamera();
try { scene = lagScene($("c"), () => { tegnPåNytt = true; }); }
catch (e) {
  /* Uten 3D virker fortsatt «I kveld» */
  $("feil").innerHTML = `<div><p>Solsystemet trenger WebGL for å tegne i 3D. Slå på maskinvareakselerasjon i nettleseren, eller prøv en annen nettleser.</p><button id="feilKveld">Åpne himmelen i kveld</button></div>`; $("feil").hidden = false;
  kveldvindu({ hentMs: () => Date.now(), åpne: id => { $(id).hidden = false; } }); $("feilKveld").onclick = () => $("kveldknapp").click();
  $("kveld").onclick = x => { if (x.target === $("kveld") || x.target.closest("[data-lukk]")) $("kveld").hidden = true; };
  document.body.classList.add("uten3d"); throw e;
}

const grenseMs = [new Date(MIN_AAR, 0, 1).getTime(), new Date(MAKS_AAR + 1, 0, 1).getTime() - 1000];
const settTid = (t, erLive = false) => { ms = klem(t, ...grenseMs); live = erLive; tegnPåNytt = true; };

/* ---------- Verden ---------- */
const banetid = {};
function oppdaterVerden(dtDag) {
  pos = posisjoner(ms);
  for (const k of KROPPER) {
    const w = verden[k.id] || (verden[k.id] = {}), p = plasser(pos[k.id], avstandLov(k, s));
    w.r = radius(k, s); w.p = k.mor ? p.map((c, i) => c + verden[k.mor].p[i]) : p;
    w.skjul = !!k.mor && dtDag / k.omlop > .12;                      // ville bare flimret
    if (k.sonde) w.skjul = ms < oppskutt(k.id);
    if (k.jm) { const L = Math.hypot(...pos[k.id]); aksene[k.id] = { nord: aksene.jupiter.nord, null: pos[k.id].map(c => -c / L) }; }
    else if (!aksene[k.id] || k.sonde || dtDag / k.dogn < .08) aksene[k.id] = akser(k, ms);
  }
  for (const k of KROPPER) {
    if (!k.omlop) continue;
    const P = k.omlop * DAG, gyldig = k.mor ? (k.jm ? 40 * DAG : P / 4) : Math.max(P / 3, 20 * 365 * DAG);
    if (k.mor && w_px(k.mor) < 5 && banetid[k.id]) continue;
    if (banetid[k.id] === undefined || Math.abs(ms - banetid[k.id]) > gyldig) { scene.settBane(k.id, bane(k, ms, k.mor ? 160 : 1024)); banetid[k.id] = ms; }
  }
}
const w_px = id => verden[id].d ? verden[id].r / verden[id].d * H * 1.2 : 0;
const trapp = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SONDER = KROPPER.filter(k => k.sonde), DØGN0 = Date.UTC(1977, 0, 1);
function lagSpor() {
  for (const k of SONDER) { const t = sportider(k.id, grenseMs[1]), p = new Float32Array(t.length * 3); t.forEach((x, i) => p.set(posisjoner(x)[k.id], i * 3)); scene.settSpor(k.id, p, new Float32Array(t.map(x => (x - DØGN0) / DAG))); }
}
function oppdaterBaner() {
  for (const k of SONDER) {
    const x = scene.spor[k.id]; if (!x) continue; const l = avstandLov(k, s), w = verden[k.id];
    x.u.uA.value = l.A; x.u.uQ.value = l.q; x.u.uFase.value = (ms - DØGN0) / DAG; x.l.visible = !w.skjul;
    x.u.uAlfa.value = 1 - s + s * trapp(1e3, 1e5, Math.hypot(...w.p.map((c, i) => c - kam.pos[i])) / w.r);
  }
  for (const k of KROPPER) {
    const b = scene.baner[k.id]; if (!b) continue;
    const l = avstandLov(k, s), w = verden[k.id];
    b.u.uA.value = l.A; b.u.uQ.value = l.q; b.u.uMidt.value.set(...(k.mor ? verden[k.mor].p : [0, 0, 0]));
    b.u.uFase.value = (ms - banetid[k.id]) / (k.omlop * DAG) + .5;
    const d = Math.hypot(...w.p.map((c, i) => c - kam.pos[i])) / w.r;
    let a = .62 * (1 - s + s * trapp(10, 80, d));
    if (k.mor) a = w.skjul ? 0 : .42 * trapp(5, 14, w_px(k.mor));
    b.u.uAlfa.value = a; b.l.visible = a > .01;
  }
}

/* ---------- Kamera ---------- */
const TAN = Math.tan(Math.PI / 8);
const synsfelt = () => TAN * Math.min(B / H, Math.max(.25, (H - oppe - nede) / H)) * .84;
const systemAvst = (au, skala = s) => ENHET * Math.pow(au, .5 + .5 * skala) / synsfelt();
const hjem = au => ({ avst: systemAvst(au || Math.max(30.3, Math.hypot(...pos.pluto) * 1.03)), yaw: .45, pitch: -.82 });
const grenser = () => ({ min: verden[kam.mål].r * 1.25, maks: systemAvst(200) * 1.2 });

function velg(id, valg = {}) {
  if (kam.modus === "fly") settModus("bane", false);
  if (PAA_ID[id]?.sonde && ms < oppskutt(id)) { alle = false; valgt = id; tegnKort(); tegnValg(); layout(); return; }   // ikke skutt opp ennå: vis bare kortet
  alle = id === "alle"; valgt = alle ? null : id;
  const mål = alle ? "sola" : id;
  let til;
  if (alle) til = hjem(valg.au);
  else {
    const k = PAA_ID[id], w = verden[id], bredde = k.ring ? 2.27 : k.sonde ? 1.1 : 1;
    let yaw = kam.yaw;
    if (id !== "sola") { const p = w.p; yaw = Math.atan2(-p[0], -p[2]) + .75; }   // litt på siden av Sola, så dagsiden vises
    til = { avst: valg.avst ?? w.r * bredde * 1.75 / synsfelt(), yaw, pitch: k.ring ? -.38 : -.16 };
  }
  kam.reisTil(mål, verden, til); tegnKort(); tegnValg(); layout(); tegnPåNytt = true;
}

function settSkala(ny) {
  if (ny === sMål) return;
  kam.fullfør(); sMål = ny; huske.lagre("skala", ny);
  document.querySelectorAll("[data-skala]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.skala === ny)));
}
/* Bevarer utsnittet mens skalaen glir: nær en klode holdes avstanden i kloderadier, ellers holdes det synlige området */
function glidSkala(dt) {
  if (s === sMål) return;
  const før = s, q0 = .5 + .5 * før, r0 = Object.fromEntries(KROPPER.map(k => [k.id, verden[k.id].r])), p0 = verden[kam.anker].p.slice();
  s = sMål > s ? Math.min(sMål, s + dt / 1.8) : Math.max(sMål, s - dt / 1.8);
  oppdaterVerden(0);
  const q1 = .5 + .5 * s, f = synsfelt();
  if (kam.modus === "bane") {
    if (kam.mål === "sola" && kam.avst > r0.sola * 6) kam.avst = ENHET * Math.pow(kam.avst * f / ENHET, q1 / q0) / f;
    else kam.avst *= verden[kam.mål].r / r0[kam.mål];
  } else {
    const a = kam.anker;
    if (a === "sola") { const L = Math.hypot(...kam.pos), N = ENHET * Math.pow(L / ENHET, q1 / q0); kam.pos = kam.pos.map(c => c * N / L); }
    else { const g = verden[a].r / r0[a]; kam.pos = kam.pos.map((c, i) => verden[a].p[i] + (c - p0[i]) * g); }
    kam.festAnker(verden);
  }
  tegnPåNytt = true;
}
function settModus(m, flytt = true) {
  if (m === kam.modus) return;
  if (m === "fly") { kam.fullfør(); kam.tilFly(verden); }
  else { kam.modus = "bane"; kam.stans(); }
  visLås();
  document.body.classList.toggle("fly", m === "fly"); $("flyhud").hidden = m !== "fly";
  document.querySelectorAll("[data-modus]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.modus === m)));
  if (m === "fly") { alle = false; valgt = null; tegnKort(); tegnValg(); }
  layout();
  if (m === "bane" && flytt) velg(kam.anker === "sola" ? "alle" : kam.anker);
  tegnPåNytt = true;
}

/* Faste vinkler: samme mål og avstand, ny retning */
document.querySelectorAll("[data-vinkel]").forEach(b => b.onclick = () => {
  if (kam.modus !== "bane") return; kam.fullfør();
  const [yaw, pitch] = { ovenfra: [0, -1.55], side: [kam.yaw, 0], skraa: [.45, -.82] }[b.dataset.vinkel];
  kam.reisTil(kam.mål, verden, { avst: kam.avst, yaw, pitch, tid: 1.1 }); tegnPåNytt = true;
});

/* Ren skjerm og bilde */
let ren = false, renTid = 0;
function visRenlinje() { $("renlinje").classList.remove("borte"); clearTimeout(renTid); renTid = setTimeout(() => $("renlinje").classList.add("borte"), 3500); }
function settRen(på) { ren = på; document.body.classList.toggle("ren", på); $("renlinje").hidden = !på; if (på) visRenlinje(); layout(); if (alle && !kam.reise && kam.modus === "bane") kam.avst = hjem().avst; }
$("skjul").onclick = () => settRen(true); $("visIgjen").onclick = () => settRen(false);
$("taBilde").onclick = async () => {
  visRenlinje(); scene.tegn(kam, verden, aksene);                      // tegnes på nytt rett før kopiering, ellers kan bildet bli tomt
  const c = $("c"), k = document.createElement("canvas"); k.width = c.width; k.height = c.height; const g = k.getContext("2d"), u = c.width / B; g.drawImage(c, 0, 0);
  const d = new Date(ms), to = n => String(n).padStart(2, "0"); g.font = `${12 * u}px B612,sans-serif`; g.fillStyle = "rgba(232,237,243,.75)"; g.fillText($("dato").textContent, 14 * u, k.height - 16 * u);
  const blob = await new Promise(r => k.toBlob(r, "image/png")); if (!blob) return;
  const navn = `Solsystemet_${d.getFullYear()}-${to(d.getMonth() + 1)}-${to(d.getDate())}_${to(d.getHours())}${to(d.getMinutes())}.png`, fil = new File([blob], navn, { type: "image/png" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [fil] })) { try { await navigator.share({ files: [fil] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = navn; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
};

/* ---------- Merkelapper ---------- */
const lab = {}, mndLab = [];
const nyLab = (tekst, farge, kl = "") => { const e = document.createElement("div"); e.className = "lab " + kl; e.style.setProperty("--f", farge); e.innerHTML = "<i></i><span></span>"; e.lastChild.textContent = tekst; $("merker").append(e); return e; };
for (const k of KROPPER) lab[k.id] = nyLab(k.navn, k.tegn);
const MND = ["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"];
for (const m of MND) mndLab.push(nyLab(m, "#7fa8cf", "mnd"));
let mndPos = [], mndAar = null;

function skygget(p, id) {                                              // står en annen klode foran?
  const d = p.map((c, i) => c - kam.pos[i]), L = Math.hypot(...d);
  for (const o in verden) { if (o === id || verden[o].skjul) continue; const w = verden[o], e = w.p.map((c, i) => c - kam.pos[i]), t = (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / L;
    if (t > 0 && t < L && Math.hypot(...e.map((c, i) => c - d[i] / L * t)) < w.r) return true; }
  return false;
}
function tegnLapper() {
  const tatt = [], rekke = [...KROPPER].sort((a, b) => (b.id === kam.mål) - (a.id === kam.mål) || !!a.mor - !!b.mor || !!a.sonde - !!b.sonde);
  const ledig = (x, y, b) => { if (tatt.some(r => Math.abs(r[0] - x) < (r[2] + b) / 2 && Math.abs(r[1] - y) < 14)) return false; tatt.push([x, y, b]); return true; };
  for (const k of rekke) {
    const e = lab[k.id], w = verden[k.id], q = scene.skjerm(w, kam);
    const vis = q && !w.skjul && (!k.mor || w_px(k.mor) > 9) && q.r < H * .33 && !skygget(w.p, k.id) && q.x > -50 && q.x < B + 50;
    e.hidden = !vis; if (!vis) continue;
    e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
    const y = q.r + 5; e.lastChild.style.top = y.toFixed(0) + "px"; e.lastChild.hidden = !ledig(q.x, q.y + y, k.navn.length * 7.4 + 4);
    e.firstChild.hidden = q.r > 3.5; e.classList.toggle("valgt", k.id === valgt);
  }
  let mq = null;
  if (maal) { const p = verden[maal.a].p.map((c, i) => (c + verden[maal.b].p[i]) / 2); mq = scene.skjerm({ p, r: 0 }, kam); }
  mLab.hidden = !mq; if (mq) { const au = avstandMellom(maal.a, maal.b, pos); mLab.lastChild.textContent = au < .02 ? tall(au * AU_KM) + " km" : tall(au, 2) + " AU"; mLab.style.transform = `translate(${mq.x.toFixed(1)}px,${(mq.y - 20).toFixed(1)}px)`; }
  const aar = new Date(ms).getFullYear(), sp = scene.skjerm(verden.sola, kam), px = sp ? sp.r / verden.sola.r * ENHET : 0;
  if (aar !== mndAar) { mndAar = aar; mndPos = MND.map((_, i) => posisjoner(new Date(aar, i, 1, 12).getTime()).jorda); }
  const vis = px > 95 && px < 3000, l = avstandLov(PAA_ID.jorda, s);
  mndLab.forEach((e, i) => {
    const p = vis && plasser(mndPos[i], l), q = p && scene.skjerm({ p, r: 0 }, kam);
    e.hidden = !q || skygget(p, null); if (e.hidden) return;
    e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; e.lastChild.style.top = "4px"; e.lastChild.hidden = !ledig(q.x, q.y + 4, 26);
  });
}

/* ---------- Informasjonskort ---------- */
const avstTekst = au => au < .02 ? tall(au * AU_KM) + " km" : tall(au, au < 10 ? 3 : 2) + " AU";
const tidTekst = min => min < 1 ? tall(min * 60, 1) + " s" : min < 60 ? tall(min, 1) + " min" : `${Math.floor(min / 60)} t ${tall(Math.floor(min % 60))} min`;
const døgnTekst = d => d < 3 ? tall(d * 24, 1) + " t" : tall(d, d < 100 ? 1 : 0) + " døgn";
const omløpTekst = d => d < 700 ? tall(d, d < 100 ? 1 : 0) + " døgn" : tall(d / 365.25, 1) + " år";
function tegnKort() {
  $("kort").hidden = !valgt || !!maal; if (!valgt || maal) return;
  const k = PAA_ID[valgt], f = fakta(k, ms, pos), v = [];
  $("kort").style.setProperty("--f", k.tegn); $("kNavn").textContent = k.navn;
  $("kUnder").textContent = k.dverg ? `Dvergplanet, ${tall(k.r * 2)} km` : `${tall(k.r * 2)} km i diameter`;
  if (k.sonde) {
    const o = oppskutt(k.id), d = new Date(o).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" }); $("kUnder").textContent = "Romsonde";
    if (ms < o) { $("kUnder").textContent = "Ikke skutt opp ennå"; v.push(["Skytes opp", d]); }
    else v.push(["Til Sola", avstTekst(f.sol)], ["Til Jorda", avstTekst(f.jord)], ["Lystid", tidTekst(f.lysMin)], ["Fart", f.fart ? tall(f.fart, 1) + " km/s" : "–"], ["Skutt opp", d], ["Reisetid", tall((ms - o) / DAG / 365.25, 1) + " år"]);
  }
  else if (k.id === "sola") v.push(["Til Jorda", avstTekst(f.jord)], ["Lystid", tidTekst(f.lysMin)], ["Overflate", "ca. " + tall(k.temp) + " °C"]);
  else if (k.mor) v.push([`Til ${PAA_ID[k.mor].navn}`, avstTekst(f.mor)], ["Omløp", omløpTekst(k.omlop)], k.id === "maanen" ? ["Lystid", tidTekst(f.lysMin)] : ["Til Jorda", avstTekst(f.jord)]);
  else { v.push(["Til Sola", avstTekst(f.sol)], k.id === "jorda" ? ["Lys fra Sola", tidTekst(f.sol * AU_KM / LYS_KM_S / 60)] : ["Til Jorda", avstTekst(f.jord)], k.id === "jorda" ? ["Middeltemp.", k.temp + " °C"] : ["Lystid", tidTekst(f.lysMin)]);
    v.push(["Banefart", tall(f.fart, 1) + " km/s"], ["Omløp", omløpTekst(k.omlop)], ["Døgn", døgnTekst(k.dogn)]); }
  $("kVerdier").innerHTML = v.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
}
$("kortTopp").onclick = e => { const b = e.currentTarget, å = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", å); huske.lagre("kort", å ? 1 : 0); layout(); };
if (huske.les("kort") === "0") $("kortTopp").setAttribute("aria-expanded", "false");

/* ---------- Klodevalg ---------- */
$("planeter").innerHTML = [`<button data-id="alle"><i class="prikk alle"></i>Alle</button>`, ...["sola", "merkur", "venus", "jorda", "maanen", "mars", "jupiter", "saturn", "uranus", "neptun", "pluto", "voyager1", "voyager2"].map(id => `<button data-id="${id}"><i class="prikk" style="--f:${PAA_ID[id].tegn}"></i>${PAA_ID[id].navn}</button>`), `<button data-id="maal"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12M4.5 5L2 8l2.500 3M11.500 5L14 8l-2.500 3"/></svg>Avstand</button>`].join("");
$("planeter").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.id === "maal") settMaal(maal ? null : { a: valgt || "jorda", b: (valgt || "jorda") === "jorda" ? "mars" : "jorda" }); else velg(b.dataset.id); };
function tegnValg() { const v = alle ? "alle" : valgt && (document.querySelector(`#planeter [data-id="${valgt}"]`) ? valgt : PAA_ID[valgt].mor); document.querySelectorAll("#planeter button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === (b.dataset.id === "maal" ? maal && "maal" : v)))); }
document.querySelectorAll("[data-skala]").forEach(b => b.onclick = () => settSkala(+b.dataset.skala));
document.querySelectorAll("[data-modus]").forEach(b => b.onclick = () => settModus(b.dataset.modus));

/* ---------- Avstand mellom to kloder ---------- */
for (const id of ["mA", "mB"]) {
  $(id).innerHTML = KROPPER.map(k => `<option value="${k.id}">${k.navn}</option>`).join("");
  $(id).onchange = () => { let a = $("mA").value, b = $("mB").value; if (a === b) { if (id === "mA") b = maal.a; else a = maal.b; } settMaal({ a, b }); };
}
$("mBytt").onclick = () => settMaal({ a: maal.b, b: maal.a }, false); $("mLukk").onclick = () => settMaal(null);
function settMaal(m, vis = true) {
  maal = m; scene.settLinje(m?.a, m?.b); $("maalkort").hidden = !m; tegnPåNytt = true;
  if (m) { $("mA").value = m.a; $("mB").value = m.b; tegnMaal(); }
  tegnKort(); tegnValg(); layout();
  if (!m || !vis || kam.modus !== "bane") return;
  /* Vis begge klodene: samme planetsystem ses fra planeten, ellers hele veien ut til den ytterste */
  const rot = id => PAA_ID[id].mor || id, ra = rot(m.a), rb = rot(m.b);
  if (ra === rb) velg(ra, { avst: Math.max(...[m.a, m.b].map(id => Math.hypot(...verden[id].p.map((c, i) => c - verden[ra].p[i])))) * 1.25 / synsfelt() });
  else velg("alle", { au: Math.max(.5, ...[ra, rb].map(id => Math.hypot(...pos[id]))) * 1.12 });
}
const ytre = {};
function tegnMaal() {
  if (!maal) return; const { a, b } = maal, au = avstandMellom(a, b, pos), km = au * AU_KM, aar = new Date(ms).getFullYear();
  const v = [["Avstand", tall(au, au < .1 ? 5 : 3) + " AU"], ["I km", km < 1e7 ? tall(km) : tall(km / 1e6, 1) + " mill."], ["Lystid", tidTekst(km / LYS_KM_S / 60)]];
  if (!PAA_ID[a].jm && !PAA_ID[b].jm) {
    const nk = [a, b].sort().join() + aar, y = ytre[nk] || (ytre[nk] = ytterpunkt(a, b, aar)), u = x => tall(x.au, x.au < .1 ? 5 : 2) + " AU";
    v.push([`Nærmest i ${aar}`, u(y.min), y.min.ms], [`Lengst i ${aar}`, u(y.maks), y.maks.ms]);
  }
  $("mVerdier").innerHTML = v.map(([t, x, d]) => `<div class="${d ? "halv" : ""}"><dt>${t}</dt><dd>${x}${d ? ` <button data-ms="${d}">${kortDato.format(d)}</button>` : ""}</dd></div>`).join("");
}
$("mVerdier").onclick = e => { const b = e.target.closest("button"); if (b) { stopp(); settTid(+b.dataset.ms); } };
const mLab = nyLab("", "transparent", "maal");

/* ---------- Tid ---------- */
const datoF = new Intl.DateTimeFormat("nb-NO", { weekday: "short", day: "numeric", month: "short", year: "numeric" }), klokkeF = new Intl.DateTimeFormat("nb-NO", { hour: "2-digit", minute: "2-digit" });
const aarStart = a => new Date(a, 0, 1).getTime();
let vistAar = null, drar = false;
function tegnTid() {
  const d = new Date(ms), a = d.getFullYear();
  $("dato").textContent = `${datoF.format(d)}  ${klokkeF.format(d)}`;
  const a0 = aarStart(a), dager = (aarStart(a + 1) - a0) / DAG;
  if (a !== vistAar) {
    vistAar = a; $("dag").max = dager - .001;
    $("mnd").innerHTML = MND.map((m, i) => `<span style="left:${(new Date(a, i, 15).getTime() - a0) / DAG / dager * 100}%">${B < 420 ? m[0].toUpperCase() : m}</span>`).join("");
    $("hak").innerHTML = ""; planleggHendelser(a);
  }
  if (!drar) $("dag").value = (ms - a0) / DAG;
  $("dag").setAttribute("aria-valuetext", datoF.format(d));
  $("naa").classList.toggle("på", live);
}
$("dag").oninput = e => { drar = true; stopp(); settTid(aarStart(vistAar) + e.target.value * DAG); };
$("dag").onchange = () => { drar = false; };
document.querySelectorAll("[data-flytt]").forEach(b => b.onclick = () => { stopp(); settTid(flytt(ms, ...b.dataset.flytt.split(",").map(Number))); });
kalender({ hentMs: () => ms, settMs: t => { stopp(); settTid(t); }, min: MIN_AAR, maks: MAKS_AAR });
$("naa").onclick = () => { stopp(); settTid(Date.now(), true); };
const SPILL = { 1: "M7 4l13 8-13 8z", "-1": "M17 4L4 12l13 8z", 0: "M6 4h4v16H6zM14 4h4v16h-4z" }; let sisteRett = 1;
function tegnSpill() {
  document.querySelectorAll(".sp").forEach(b => { const r = +b.dataset.rett, på = spiller === r; b.setAttribute("aria-pressed", String(på)); b.setAttribute("aria-label", på ? "Stopp" : r > 0 ? "Spill fremover" : "Spill baklengs"); b.querySelector("path").setAttribute("d", SPILL[på ? 0 : r]); });
  $("takt").textContent = TAKT[takt][0]; $("tregere").disabled = takt === 0; $("raskere").disabled = takt === TAKT.length - 1;
}
function spill(r) { spiller = spiller === r ? 0 : r; sisteRett = r; live = false; tegnSpill(); }
function stopp() { if (spiller) { spiller = 0; tegnSpill(); } }
document.querySelectorAll(".sp").forEach(b => b.onclick = () => spill(+b.dataset.rett));
$("tregere").onclick = () => { takt = Math.max(0, takt - 1); tegnSpill(); }; $("raskere").onclick = () => { takt = Math.min(TAKT.length - 1, takt + 1); tegnSpill(); };

/* ---------- Hendelser ---------- */
const lager = {}; let planTid = 0;
const hentHend = a => lager[a] || (lager[a] = hendelser(a));
function planleggHendelser(a) { clearTimeout(planTid); planTid = setTimeout(() => { const a0 = aarStart(a), L = aarStart(a + 1) - a0; $("hak").innerHTML = hentHend(a).map(h => `<i class="${h.type}" style="left:${klem((h.ms - a0) / L * 100, 0, 100)}%"></i>`).join(""); }, spiller ? 700 : 150); }
const kortDato = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short" });
$("hendknapp").onclick = () => {
  stopp(); const l = hentHend(vistAar), neste = l.findIndex(h => h.ms > ms);
  $("hTittel").textContent = `Hendelser i ${vistAar}`;
  $("hListe").innerHTML = l.map((h, i) => `<li class="${i === neste ? "neste" : ""}"><button data-i="${i}"><time>${kortDato.format(h.ms)}</time><span>${h.tekst}</span></button></li>`).join("");
  åpne("hendelser");
};
$("hListe").onclick = e => {
  const b = e.target.closest("button"); if (!b) return; const h = hentHend(vistAar)[b.dataset.i]; lukk();
  settTid(h.ms); oppdaterVerden(0);
  if (h.fokus === "maanen") velg("jorda"); else velg("alle", { au: Math.max(1.3, Math.hypot(...pos[h.fokus]) * 1.12) });
};
let førFokus = null;
function åpne(id) { førFokus = document.activeElement; $(id).hidden = false; $(id).querySelector("[data-lukk]").focus(); }
function lukk() { document.querySelectorAll(".vindu").forEach(v => { v.hidden = true; }); førFokus?.focus(); }
document.querySelectorAll(".vindu").forEach(v => v.onclick = e => { if (e.target === v || e.target.closest("[data-lukk]")) lukk(); });
$("infoknapp").onclick = () => åpne("info");
kveldvindu({ hentMs: () => { stopp(); return ms; }, åpne });

/* ---------- Berøring og mus ---------- */
const c = $("c"), pek = new Map(); let flyttet = 0, knip = 0;
c.addEventListener("pointerdown", e => { c.setPointerCapture(e.pointerId); pek.set(e.pointerId, [e.clientX, e.clientY]); if (pek.size === 1) flyttet = 0; else flyttet = 99; knip = 0; });
c.addEventListener("pointermove", e => {
  const p = pek.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; flyttet += Math.abs(dx) + Math.abs(dy);
  if (pek.size === 1) { if (flyttet > 6) { const f = kam.modus === "fly" && !kam.lås ? .0032 : .006; kam.dreiing(dx * f, dy * f); } }
  else if (pek.size === 2) { const [a, b] = [...pek.values()], L = Math.hypot(a[0] - b[0], a[1] - b[1]); if (knip && (kam.modus === "bane" || kam.lås)) kam.zoom(knip / L); knip = L; }
  tegnPåNytt = true;
});
const slipp = e => { if (!pek.delete(e.pointerId)) return; knip = 0; if (ren) { if (flyttet <= 6) visRenlinje(); return; } if (e.type === "pointerup" && flyttet <= 6 && kam.modus === "bane") pekPå(e.clientX, e.clientY); };
c.addEventListener("pointerup", slipp); c.addEventListener("pointercancel", slipp);
c.addEventListener("wheel", e => { e.preventDefault(); if (kam.modus === "bane" || kam.lås) kam.zoom(Math.exp(klem(e.deltaY, -120, 120) * .0016)); else { $("gass").value = +$("gass").value - Math.sign(e.deltaY) * 4; settGass(); } tegnPåNytt = true; }, { passive: false });
function pekPå(x, y) {
  let best = null, bs = 1;
  for (const k of KROPPER) { if (lab[k.id].hidden && scene.skjerm(verden[k.id], kam)?.r < 4) continue; const w = verden[k.id], q = scene.skjerm(w, kam); if (!q || w.skjul || skygget(w.p, k.id)) continue; const v = Math.hypot(q.x - x, q.y - y) / Math.max(q.r, 26); if (v < bs) { bs = v; best = k.id; } }
  if (best) velg(best);
}
/* Lås på planet: gjelder kloden nærmest siktet */
let siktet = null;
function finnSikte() {
  const cx = B / 2, cy = H / 2 - (nede - oppe) / 2; let best = null, bs = 95;
  for (const k of KROPPER) { const w = verden[k.id]; if (w.skjul || (k.mor && w_px(k.mor) <= 9) || skygget(w.p, k.id)) continue; const q = scene.skjerm(w, kam); if (!q) continue;
    const v = Math.hypot(q.x - cx, q.y - cy) - q.r; if (v < bs) { bs = v; best = k.id; } }
  return best;
}
function visLås() {
  const id = kam.lås || siktet, b = $("las"), t = kam.lås ? `Slipp ${PAA_ID[id].navn}` : id ? `Lås på ${PAA_ID[id].navn}` : "Sikt på en klode";
  if (b.textContent !== t) b.textContent = t; b.disabled = !id; b.setAttribute("aria-pressed", String(!!kam.lås)); $("sikte").toggleAttribute("hidden", !!kam.lås);
  $("tekstV").textContent = kam.lås ? "Nær/fjern · se" : "Frem · sving"; $("tekstH").textContent = kam.lås ? "Fly rundt" : "Opp/ned · sideveis"; $("fNærT").textContent = kam.lås ? "Låst på" : "Nærmest";
}
function byttLås() { if (kam.modus !== "fly") return; const id = kam.lås ? null : siktet; if (kam.lås || id) { kam.settLås(id, verden); visLås(); tegnPåNytt = true; } }
$("las").onclick = byttLås;
const settGass = () => { kam.gass = $("gass").value / 100; }; $("gass").oninput = settGass;

/* To spaker og tastatur kan brukes samtidig. Venstre: frem/tilbake og sving. Høyre: opp/ned og sideveis. */
const spakV = [0, 0], spakH = [0, 0], taster = new Set();
function samleStyring() {
  const h = k => +taster.has(k), en = x => klem(x, -1, 1);
  kam.styr = [en(spakH[0] + h("KeyD") - h("KeyA")), en(spakV[1] + h("KeyW") - h("KeyS"))];
  kam.opp = en(spakH[1] + h("KeyE") - h("KeyQ")); kam.sving = spakV[0];
}
function koblSpak(el, ut) {
  let id = null; const knott = el.firstElementChild, død = v => Math.abs(v) < .08 ? 0 : v;
  const flytt = e => {
    const r = el.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .72), y = (e.clientY - r.top - R) / (R * .72);
    const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
    knott.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; const fin = v => Math.sign(v) * Math.abs(død(v)) ** 1.6; ut[0] = fin(x); ut[1] = fin(-y); samleStyring();                    // små utslag gir finstyring
  };
  const slipp = e => { if (e.pointerId !== id) return; id = null; ut[0] = ut[1] = 0; knott.style.transform = ""; samleStyring(); };
  el.addEventListener("pointerdown", e => { if (id !== null) return; id = e.pointerId; el.setPointerCapture(id); flytt(e); });
  el.addEventListener("pointermove", e => { if (e.pointerId === id) flytt(e); });
  el.addEventListener("pointerup", slipp); el.addEventListener("pointercancel", slipp);
}
koblSpak($("stikkeV"), spakV); koblSpak($("stikkeH"), spakH);
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector(".vindu:not([hidden])")) { if (e.key === "Escape") lukk(); return; }
  if (e.code === "Space" && e.target.tagName !== "BUTTON") { e.preventDefault(); spill(spiller || sisteRett); }
  if (e.code === "KeyL") byttLås();
  if (e.code === "KeyH") settRen(!ren);
  if (e.key === "Escape" && ren) settRen(false);
  if (/^Key[WASDEQ]$/.test(e.code)) { if (kam.modus !== "fly") settModus("fly"); taster.add(e.code); samleStyring(); }
});
addEventListener("keyup", e => { if (taster.delete(e.code)) samleStyring(); });
addEventListener("blur", () => { taster.clear(); samleStyring(); });

/* ---------- Oppsett og løkke ---------- */
function layout() {
  B = innerWidth; H = innerHeight;
  const smal = B < 760 && H > 500, t = $("topp").getBoundingClientRect(), b = $("bunn").getBoundingClientRect();
  oppe = smal ? t.bottom : 56; nede = H - b.top;
  const fly = kam.modus === "fly", bunnen = nede;
  document.body.style.setProperty("--nede", bunnen + "px"); document.body.style.setProperty("--verk", (smal ? t.bottom : 56) + "px"); document.body.style.setProperty("--oppe", $("topp").getBoundingClientRect().bottom + "px");
  if (fly) { oppe = $("lesning").getBoundingClientRect().bottom; const topp = id => H - $(id).getBoundingClientRect().top; nede = H <= 500 ? topp("gassboks") : B < 760 ? topp("stikkeV") : topp("las"); }   // planeten midt mellom avlesning og knapp
  document.body.style.setProperty("--sikt", H / 2 - (nede - oppe) / 2 + "px");
  if (ren) oppe = nede = 0;
  scene.størrelse(B, H, oppe, nede); tegnPåNytt = true;
}
addEventListener("resize", () => { vistAar = null; layout(); if (alle && !kam.reise) kam.avst = hjem().avst; });

let sist = performance.now(), sistTegnet = 0, sistKort = 0;
function løkke(n) {
  requestAnimationFrame(løkke);
  const dt = Math.min(.1, (n - sist) / 1000); sist = n;
  if (spiller) { const f = ms + spiller * dt * TAKT[takt][1] * 1000; settTid(f); if (f >= grenseMs[1] || f <= grenseMs[0]) stopp(); }
  else if (live) ms = Date.now();
  const aktiv = spiller || kam.reise || s !== sMål || drar || (kam.modus === "fly" && (kam.rører || kam.styr[0] || kam.styr[1] || kam.opp || kam.sving));
  if (!aktiv && !tegnPåNytt && n - sistTegnet < 500) return;           // sparer batteri når ingenting skjer
  tegnPåNytt = false; sistTegnet = n;
  oppdaterVerden(spiller ? dt * TAKT[takt][1] / 86400 : 0);
  glidSkala(dt); kam.steg(dt, verden, grenser()); oppdaterBaner();
  scene.tegn(kam, verden, aksene); tegnLapper(); tegnTid();
  if (kam.modus === "fly") {
    const au = kam.fart / ENHET;
    $("fFart").textContent = s < 1 ? tall(kam.gass * 100) + " %" : kam.fart ? tall(au * AU_KM / LYS_KM_S, au * AU_KM / LYS_KM_S < 10 ? 2 : 0) + " × lyset" : "0";
    if (!kam.lås) siktet = finnSikte();
    visLås();
    $("fNær").textContent = kam.nær ? PAA_ID[kam.nær].navn : "";
  } else if ((valgt || maal) && n - sistKort > 200) { sistKort = n; tegnKort(); tegnMaal(); }
}
tegnSpill(); tegnValg();
if (huske.les("skala") === "1") { settSkala(1); s = 1; }
oppdaterVerden(0); layout(); tegnTid(); layout(); setTimeout(() => { lagSpor(); tegnPåNytt = true; }, 60);
Object.assign(kam, hjem()); kam.pos = retning(kam.yaw, kam.pitch).map(x => -x * kam.avst);
requestAnimationFrame(løkke);
document.fonts?.ready.then(layout);
skinvelger(s => { scene.settRom(s.rom); tegnPåNytt = true; layout(); });
window.__sol = { kam, verden, velg, settTid, settSkala, settModus, tilstand: () => ({ ms, s, spiller, valgt, alle }) };
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
