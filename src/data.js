/* Faste data. Kilde for diameter, døgn, omløp og temperatur: NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet/).
   Avstander, fart og posisjoner regnes ut i sanntid (se astro.js). */
export const AU_KM = 149597870.7;
export const LYS_KM_S = 299792.458;

/* r: ekvatorradius i km, flat: flattrykning, omlop og dogn i døgn, tegn: farge i lister og baner */
export const KROPPER = [
  { id: "sola",    navn: "Sola",    ast: "Sun",     r: 695700, tegn: "#ffb84d", dogn: 25.38, temp: 5500, tekst: "Stjerna i midten. 99,8 % av all masse i solsystemet." },
  { id: "merkur",  navn: "Merkur",  ast: "Mercury", r: 2439.5, tegn: "#a9a29a", tex: "merkur",  omlop: 88.0,   dogn: 175.9, temp: 167 },
  { id: "venus",   navn: "Venus",   ast: "Venus",   r: 6052,   tegn: "#e8c07a", tex: "venus", lys: 1,  omlop: 224.7,  dogn: 116.75, temp: 464, atm: [1, .85, .55, .5] },
  { id: "jorda",   navn: "Jorda",   ast: "Earth",   r: 6378,   tegn: "#5aa9f0", tex: "jorda",   omlop: 365.26, dogn: 1, temp: 15, flat: .00335, atm: [.35, .62, 1, 1], natt: "jorda-natt" },
  { id: "mars",    navn: "Mars",    ast: "Mars",    r: 3396,   tegn: "#e0714a", tex: "mars",    omlop: 687.0,  dogn: 1.0275, temp: -65, flat: .0059, atm: [.9, .6, .45, .3] },
  { id: "jupiter", navn: "Jupiter", ast: "Jupiter", r: 71492,  tegn: "#d9a878", tex: "jupiter", lys: .85, omlop: 4331,   dogn: .4135, temp: -110, flat: .0649, atm: [.9, .8, .65, .25] },
  { id: "saturn",  navn: "Saturn",  ast: "Saturn",  r: 60268,  tegn: "#e6d29a", tex: "saturn", lys: .95, omlop: 10747,  dogn: .444, temp: -140, flat: .098, ring: true, atm: [.95, .85, .6, .2] },
  { id: "uranus",  navn: "Uranus",  ast: "Uranus",  r: 25559,  tegn: "#8fd3d8", tex: "uranus",  omlop: 30589,  dogn: .718, temp: -195, flat: .0229, atm: [.6, .9, .95, .4] },
  { id: "neptun",  navn: "Neptun",  ast: "Neptune", r: 24764,  tegn: "#6f8ff0", tex: "neptun",  omlop: 59800,  dogn: .671, temp: -200, flat: .0171, atm: [.45, .6, 1, .4] },
  { id: "pluto",   navn: "Pluto",   ast: "Pluto",   r: 1188,   tegn: "#cdb79c", tex: "pluto",   omlop: 90560,  dogn: 6.3875, temp: -225, dverg: true },
  /* Romsonder. r er halve lengden på instrumentbommene, ca. 6,5 m */
  { id: "voyager1", navn: "Voyager 1", sonde: true, r: .0065, tegn: "#ffd08a", stor: .4 },
  { id: "voyager2", navn: "Voyager 2", sonde: true, r: .0065, tegn: "#9fe3c4", stor: .4 },
  /* Måner. oA og oQ: avstand i oversikten = oA * d^oQ (d i AU) */
  { id: "maanen",    navn: "Månen",    ast: "Moon", mor: "jorda",   r: 1737.4, tegn: "#c9ccd1", tex: "maanen", lys: 1,    omlop: 27.32, dogn: 29.53, temp: -20, stor: .1, ytre: .76 },
  { id: "io",        navn: "Io",       jm: "io",       mor: "jupiter", r: 1821.5, tegn: "#e9d36b", tex: "io",        omlop: 1.769,  stor: .15, ytre: 2.6 },
  { id: "europa",    navn: "Europa",   jm: "europa",   mor: "jupiter", r: 1560.8, tegn: "#d8cdb8", tex: "europa",    omlop: 3.551,  stor: .13, ytre: 3.3 },
  { id: "ganymedes", navn: "Ganymedes",jm: "ganymede", mor: "jupiter", r: 2631.2, tegn: "#b5aa9c", tex: "ganymedes", omlop: 7.155,  stor: .2,  ytre: 4.2 },
  { id: "kallisto",  navn: "Kallisto", jm: "callisto", mor: "jupiter", r: 2410.3, tegn: "#95897b", tex: "kallisto",  omlop: 16.689, stor: .19, ytre: 5.4 },
];
export const PAA_ID = Object.fromEntries(KROPPER.map(k => [k.id, k]));
export const PLANETER = KROPPER.filter(k => !k.mor && !k.sonde && k.id !== "sola");
/* Midlere avstand for månene, brukt til oversikten */
export const MAANE_AU = { maanen: 384400 / AU_KM, io: 421800 / AU_KM, europa: 671100 / AU_KM, ganymedes: 1070400 / AU_KM, kallisto: 1882700 / AU_KM };
