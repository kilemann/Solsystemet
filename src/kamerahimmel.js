/* Kameramodus: pek telefonen mot himmelen og se hvor planetene står nå. Bygger på samme sensorløsning som Solblikk. */
import { rotationMatrix, cameraDirection, projectToScreen, smoothMatrix, effectiveHfov, calibrationOffset, normAz } from "./projeksjon.js";
import { horisont, himmelretning, stjernehimmel, HIMMEL } from "./kveld.js";
import { misvisning } from "./magnetfelt.js";
import { PAA_ID } from "./data.js";
const $ = id => document.getElementById(id), KL = "solsystemet.kamera", R2 = 180 / Math.PI;
const KOMPASS = { 0: "N", 45: "NØ", 90: "Ø", 135: "SØ", 180: "S", 225: "SV", 270: "V", 315: "NV" };
export function kameravindu({ hentSted, hentStjerner }) {
  const video = $("kamVideo"), c = $("kamLerret"), g = c.getContext("2d");
  let inn = { fov: 65, just: null }, R = null, sensor = "", på = false, økt = 0, raf = 0, strøm = null, tidtaker = 0, mål = null, dra = null, hånd = { a: 180, b: 110 }, kloder = [], sistRegnet = 0, låsSkjerm = null;
  try { inn = { ...inn, ...JSON.parse(localStorage.getItem(KL)) }; } catch { /* standard */ }
  const lagre = () => { try { localStorage.setItem(KL, JSON.stringify(inn)); } catch { /* huskes ikke */ } };
  const melding = t => { $("kamMeld").textContent = t; $("kamMeld").hidden = !t; };
  const abs = e => { if (e.alpha == null) return; if (sensor !== "kompass") { sensor = "kompass"; melding(""); } R = smoothMatrix(R, rotationMatrix(e.alpha, e.beta, e.gamma), .2); };
  const rel = e => { if (e.absolute) abs(e); };
  const just = () => sensor === "hånd" ? 0 : inn.just ?? misvisning(hentSted()) ?? 0;     // kompasset viser magnetisk nord
  const hfov = () => effectiveHfov(inn.fov, video.videoWidth, video.videoHeight, c.clientWidth, c.clientHeight);
  const M = () => sensor === "kompass" && R ? R : rotationMatrix(hånd.a, hånd.b, 0);

  function regn() { const t = Date.now(), s = hentSted(); kloder = ["sola", ...HIMMEL].map(id => ({ id, ...horisont(id, t, s) })); sistRegnet = t; }
  function knapper() {
    $("kamMaal").innerHTML = kloder.filter(k => k.hoyde > 0).map(k => `<button data-id="${k.id}" aria-pressed="${k.id === mål}"><i class="prikk" style="--f:${PAA_ID[k.id].tegn}"></i>${PAA_ID[k.id].navn}</button>`).join("") || "<span>Ingen planeter er over horisonten nå.</span>";
    $("kamJuster").textContent = mål ? `Krysset står på ${PAA_ID[mål].navn}` : "Velg en klode for å kalibrere"; $("kamJuster").disabled = !mål || sensor !== "kompass";
  }
  function tegn() {
    if (!på) return; raf = requestAnimationFrame(tegn);
    const px = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (!w) return;
    if (c.width !== Math.round(w * px) || c.height !== Math.round(h * px)) { c.width = Math.round(w * px); c.height = Math.round(h * px); }
    g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, w, h);
    const nå = Date.now(); if (nå - sistRegnet > 5000) regn();
    const m = M(), v = { width: w, height: h, hfov: hfov(), headingOffset: just(), screenAngle: sensor === "kompass" ? screen.orientation?.angle || 0 : 0 }, P = (az, hø) => projectToScreen(m, az, hø, v);
    const inne = p => p && p.x > -40 && p.x < w + 40 && p.y > -40 && p.y < h + 40, skrift = (t, x, y, f) => { g.lineWidth = 3.5; g.strokeStyle = "rgba(4,6,10,.85)"; g.strokeText(t, x, y); g.fillStyle = f; g.fillText(t, x, y); };
    const st = hentStjerner(); g.fillStyle = "#cfe0ff";
    if (st) { const f = stjernehimmel(nå, hentSted()); for (const s of st) { if (s[3] > 3.2) continue; const [az, hø] = f(s[0], s[1], s[2]); if (hø < 0) continue; const p = P(az, hø); if (!inne(p)) continue; g.globalAlpha = .75 - s[3] * .12; g.beginPath(); g.arc(p.x, p.y, Math.max(.9, 2.6 - s[3] * .45), 0, 7); g.fill(); } g.globalAlpha = 1; }
    g.strokeStyle = "rgba(232,237,243,.6)"; g.lineWidth = 1.2; g.beginPath(); let forrige = null;
    for (let az = 0; az <= 360; az += 2) { const p = P(az, 0); if (p && forrige && Math.hypot(p.x - forrige.x, p.y - forrige.y) < w) { g.moveTo(forrige.x, forrige.y); g.lineTo(p.x, p.y); } forrige = p; } g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 14px B612,system-ui,sans-serif";
    for (const az in KOMPASS) { const p = P(+az, 0); if (inne(p)) skrift(KOMPASS[az], p.x, p.y + 15, "#e8edf3"); }
    for (const k of kloder) { const p = P(k.az, k.hoyde); if (!inne(p)) continue; const d = PAA_ID[k.id], r = k.id === "sola" || k.id === "maanen" ? 11 : 6;
      g.globalAlpha = k.hoyde < 0 ? .4 : 1; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fillStyle = d.tegn; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "rgba(4,6,10,.8)"; g.stroke();
      if (k.id === mål) { g.beginPath(); g.arc(p.x, p.y, r + 9, 0, 7); g.lineWidth = 2; g.strokeStyle = "#ffb84d"; g.stroke(); }
      skrift(d.navn, p.x, p.y - r - 13, k.id === mål ? "#ffb84d" : "#fff"); g.globalAlpha = 1; }
    const x = w / 2, y = h / 2; g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 1.5; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * 9, y + b * 9); g.lineTo(x + a * 20, y + b * 20); } g.stroke();
    const ret = cameraDirection(m), kurs = normAz(ret.azimuth + just()), t = kloder.find(k => k.id === mål);
    /* Pil mot valgt klode når den er utenfor bildet */
    if (t) { const p = P(t.az, t.hoyde); if (!p || p.x < 20 || p.x > w - 20 || p.y < 90 || p.y > h - 170) { const da = calibrationOffset(t.az, kurs), v2 = Math.atan2(-(t.hoyde - ret.altitude), da * Math.cos(ret.altitude / R2)), r = Math.min(w, h) * .3;
      g.save(); g.translate(x + Math.cos(v2) * r, y + Math.sin(v2) * r); g.rotate(v2); g.fillStyle = "#ffb84d"; g.beginPath(); g.moveTo(20, 0); g.lineTo(-8, 12); g.lineTo(-2, 0); g.lineTo(-8, -12); g.fill(); g.restore(); } }
    $("kamLes").textContent = t ? `${PAA_ID[mål].navn}: ${himmelretning(t.az)}, ${Math.round(t.hoyde)}° høyt` : `${himmelretning(kurs)} ${Math.round(kurs)}°, ${Math.round(ret.altitude)}° høyt`;
  }
  async function kamera(min) {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      if (min !== økt || !på) return s.getTracks().forEach(t => t.stop()); strøm = s; video.srcObject = s; await video.play().catch(() => {}); }
    catch (e) { if (min === økt && på && sensor !== "hånd") melding(e.name === "NotAllowedError" ? "Uten kameratilgang vises himmelen på mørk bakgrunn. Retningene virker likevel." : "Kameraet kunne ikke startes. Himmelen vises på mørk bakgrunn."); }
  }
  function start() {
    if (på) return; på = true; økt++; sensor = ""; R = null; regn(); mål = null; $("kamera").hidden = false; $("kamFov").value = inn.fov; $("kamPanel").hidden = true; melding(""); knapper();
    addEventListener("deviceorientationabsolute", abs); addEventListener("deviceorientation", rel); clearTimeout(tidtaker);
    tidtaker = setTimeout(() => { if (sensor !== "kompass") { sensor = "hånd"; melding("Fant ikke noe kompass. Dra i bildet for å se deg rundt."); } knapper(); }, 1500);
    navigator.wakeLock?.request("screen").then(l => { if (på) låsSkjerm = l; else l.release(); }).catch(() => {}); kamera(økt); tegn(); $("kamLukk").focus();
  }
  function stopp() {
    if (!på) return; på = false; økt++; cancelAnimationFrame(raf); clearTimeout(tidtaker); removeEventListener("deviceorientationabsolute", abs); removeEventListener("deviceorientation", rel);
    strøm?.getTracks().forEach(t => t.stop()); strøm = null; video.srcObject = null; låsSkjerm?.release().catch(() => {}); låsSkjerm = null; $("kamera").hidden = true; $("kPek").focus();
  }
  c.onpointerdown = e => { if (sensor === "kompass") return; c.setPointerCapture(e.pointerId); dra = [e.clientX, e.clientY, hånd.a, hånd.b]; };
  c.onpointermove = e => { if (!dra) return; const k = hfov() / c.clientWidth; hånd = { a: normAz(dra[2] + (e.clientX - dra[0]) * k), b: Math.min(178, Math.max(60, dra[3] + (e.clientY - dra[1]) * k)) }; };
  c.onpointerup = c.onpointercancel = () => { dra = null; };
  $("kPek").onclick = start; $("kamLukk").onclick = stopp; $("kamInnst").onclick = () => { $("kamPanel").hidden = !$("kamPanel").hidden; knapper(); };
  $("kamMaal").onclick = e => { const b = e.target.closest("button"); if (!b) return; mål = mål === b.dataset.id ? null : b.dataset.id; knapper(); };
  $("kamJuster").onclick = () => { const t = kloder.find(k => k.id === mål); if (!t) return; regn(); inn.just = calibrationOffset(kloder.find(k => k.id === mål).az, cameraDirection(M()).azimuth); lagre(); $("kamPanel").hidden = true; melding("Kompasset er kalibrert."); setTimeout(() => melding(""), 2500); };
  $("kamNull").onclick = () => { inn.just = null; inn.fov = 65; $("kamFov").value = 65; lagre(); }; $("kamFov").oninput = e => { inn.fov = +e.target.value; lagre(); };
  addEventListener("keydown", e => { if (på && e.key === "Escape") { e.stopImmediatePropagation(); stopp(); } }, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopp(); });
}
