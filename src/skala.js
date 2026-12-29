/* Skala. s = 0 er oversikt, s = 1 er ekte skala. Alt mellom er en glidende overgang.
   Én avstandsenhet i scenen: 1 AU = 10 enheter i begge moduser, så Jorda står stille når bryteren vris.
   Avstand:  R = A * d^q   (retningen er alltid den virkelige)
   Radius:   logaritmisk overgang mellom oppblåst og virkelig størrelse */
import { AU_KM, MAANE_AU, PAA_ID } from "./data.js";
export const ENHET = 10;
const bland = (a, b, s) => a + (b - a) * s;

export function oversiktRadius(k) {
  if (k.id === "sola") return 1.9;
  if (k.stor) return k.stor;
  return 0.5 * Math.pow(k.r / 6378, 0.45);
}
export const ekteRadius = k => k.r / AU_KM * ENHET;
export const radius = (k, s) => Math.exp(bland(Math.log(oversiktRadius(k)), Math.log(ekteRadius(k)), s));

/* gir { A, q } for avstanden til Sola, eller til moderplaneten for måner */
export function avstandLov(k, s) {
  if (!k.mor) return { A: ENHET, q: bland(0.5, 1, s) };
  const q0 = 0.35, A0 = k.ytre / Math.pow(MAANE_AU[k.id], q0);
  return { A: Math.exp(bland(Math.log(A0), Math.log(ENHET), s)), q: bland(q0, 1, s) };
}
/* v: vektor i AU -> scenevektor */
export function plasser(v, lov) {
  const d = Math.hypot(v[0], v[1], v[2]);
  if (!d) return [0, 0, 0];
  const f = lov.A * Math.pow(d, lov.q) / d;
  return [v[0] * f, v[1] * f, v[2] * f];
}
export const mor = k => k.mor ? PAA_ID[k.mor] : null;
