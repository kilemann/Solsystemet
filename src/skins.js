/* Skins: de samme fem som i Himmelur. Fargene ligger i stil.css under data-skin. rom: fargen på verdensrommet */
const NØKKEL = "solsystemet.skin", $ = id => document.getElementById(id);
export const SKINS = [
  { id: "dark", navn: "Mørk", tekst: "Slik appen har sett ut til nå", rom: "#04060a", bg: "#0E1320", a: "#F0A23C", b: "#A9B7E0" },
  { id: "himmel", navn: "Himmel", tekst: "Blå himmel og lette skyer", rom: "#08203a", bg: "linear-gradient(#8ECBF6,#EEF7FD)", a: "#9E4A00", b: "#2F4FA3" },
  { id: "light", navn: "Lys", tekst: "Rolig og lys", rom: "#0a111d", bg: "#ECEFF4", a: "#A65A10", b: "#4F5F92" },
  { id: "solnedgang", navn: "Solnedgang", tekst: "Skumring i plomme og rosa", rom: "#150a29", bg: "linear-gradient(#140D2B,#6E2A50)", a: "#FFB04D", b: "#CDBBFF" },
  { id: "rainbow", navn: "Rainbow", tekst: "Tulletema: regnbue og Comic Sans", rom: "#1a0c3a", bg: "linear-gradient(135deg,#ffc2e2,#ffd6a8,#fff6b0,#c4ffd9,#bdeeff,#d6c8ff)", a: "#B04800", b: "#C4136F" },
];
export function skinvelger(vedBytte) {
  const knapp = $("skinknapp"), meny = $("skinmeny"); let valgt;
  const lagret = () => { try { const v = localStorage.getItem(NØKKEL); return SKINS.some(s => s.id === v) ? v : null; } catch { return null; } };
  const mørkt = matchMedia("(prefers-color-scheme: dark)"), system = () => mørkt.matches ? "dark" : "light";
  const bruk = id => {
    valgt = id; const s = SKINS.find(x => x.id === id); document.documentElement.dataset.skin = id; $("themecolor").content = s.rom;
    meny.innerHTML = SKINS.map(k => `<button role="menuitemradio" aria-checked="${k.id === valgt}" data-id="${k.id}"><span class="prove" style="background:${k.bg}"><i style="background:${k.a}"></i><i style="background:${k.b}"></i></span><span>${k.navn}<small>${k.tekst}</small></span></button>`).join("");
    vedBytte(s);
  };
  const lukk = fokus => { meny.hidden = true; knapp.setAttribute("aria-expanded", "false"); if (fokus) knapp.focus(); };
  knapp.onclick = () => { if (!meny.hidden) return lukk(true); meny.hidden = false; knapp.setAttribute("aria-expanded", "true"); meny.querySelector("[aria-checked=true]").focus(); };
  meny.onclick = e => { const b = e.target.closest("button"); if (!b) return; bruk(b.dataset.id); try { localStorage.setItem(NØKKEL, valgt); } catch { /* huskes ikke */ } lukk(true); };
  meny.onkeydown = e => {
    e.stopPropagation(); if (e.key === "Escape") return lukk(true); if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault(); const l = [...meny.children], i = l.indexOf(document.activeElement); l[(i + (e.key === "ArrowDown" ? 1 : l.length - 1)) % l.length].focus();
  };
  addEventListener("pointerdown", e => { if (!meny.hidden && !e.target.closest("#skinmeny,#skinknapp")) lukk(); });
  mørkt.addEventListener?.("change", () => { if (!lagret()) bruk(system()); });
  bruk(lagret() || system());
}
