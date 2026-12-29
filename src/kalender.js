/* Kalender for å velge dato og klokkeslett. Åpnes ved å trykke på datoen. */
const $ = id => document.getElementById(id), to = n => String(n).padStart(2, "0");
const mndF = new Intl.DateTimeFormat("nb-NO", { month: "long" }), dagF = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "long", year: "numeric" });
export function uke(d) { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - (d.getDay() + 6) % 7), j = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - j) / 864e5 - 3 + (j.getDay() + 6) % 7) / 7); }
/* Flytter måneder og døgn i lokal tid. 31. januar pluss én måned blir siste dag i februar */
export function flytt(ms, mnd, døgn) {
  const d = new Date(ms); if (mnd) { const dag = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + mnd); d.setDate(Math.min(dag, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  d.setDate(d.getDate() + døgn); return d.getTime();
}
export function kalender({ hentMs, settMs, min, maks }) {
  const k = $("kalender"), dato = $("dato"); let aar, mnd;
  const tegn = () => {
    const v = new Date(hentMs()), nå = new Date(), n = new Date(aar, mnd + 1, 0).getDate(), f = (new Date(aar, mnd, 1).getDay() + 6) % 7;
    $("kalMnd").textContent = mndF.format(new Date(aar, mnd, 1)); $("kalAar").value = aar;
    const lik = (d, x) => d.getFullYear() === aar && d.getMonth() === mnd && d.getDate() === x;
    let h = `<span>Uke</span>${["ma", "ti", "on", "to", "fr", "lø", "sø"].map(x => `<span>${x}</span>`).join("")}`;
    for (let c = 0; c < Math.ceil((f + n) / 7) * 7; c++) { const x = c - f + 1; if (c % 7 === 0) h += `<span>${uke(new Date(aar, mnd, x))}</span>`;
      h += x < 1 || x > n ? "<span></span>" : `<button data-d="${x}" class="${lik(nå, x) ? "idag" : ""}" ${lik(v, x) ? 'aria-current="date"' : ""} aria-label="${dagF.format(new Date(aar, mnd, x))}">${x}</button>`; }
    $("kalDager").innerHTML = h; $("kalKl").value = `${to(v.getHours())}:${to(v.getMinutes())}`;
  };
  const bla = (a, m) => { const d = new Date(aar + a, mnd + m, 1); if (d.getFullYear() < min || d.getFullYear() > maks) return; aar = d.getFullYear(); mnd = d.getMonth(); tegn(); };
  const lukk = fokus => { k.hidden = true; dato.setAttribute("aria-expanded", "false"); if (fokus) dato.focus(); };
  dato.onclick = () => { if (!k.hidden) return lukk(); const d = new Date(hentMs()); aar = d.getFullYear(); mnd = d.getMonth(); tegn(); k.hidden = false; dato.setAttribute("aria-expanded", "true"); };
  k.querySelectorAll("[data-bla]").forEach(b => b.onclick = () => bla(...b.dataset.bla.split(",").map(Number)));
  $("kalAar").onchange = e => { const a = Math.round(+e.target.value); if (a >= min && a <= maks) aar = a; tegn(); };
  $("kalDager").onclick = e => { const b = e.target.closest("button"); if (!b) return; const v = new Date(hentMs()); settMs(new Date(aar, mnd, +b.dataset.d, v.getHours(), v.getMinutes()).getTime()); tegn(); };
  $("kalKl").onchange = e => { const [t, m] = e.target.value.split(":").map(Number), v = new Date(hentMs()); if (Number.isFinite(t) && Number.isFinite(m)) settMs(v.setHours(t, m, 0, 0)); };
  $("kalLukk").onclick = () => lukk(true);
  k.onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") lukk(true); };
  addEventListener("pointerdown", e => { if (!k.hidden && !e.target.closest("#kalender,#dato")) lukk(); });
}
