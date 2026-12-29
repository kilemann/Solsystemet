/* Kamera med to moduser: bane rundt en klode, og fri flyging.
   Alt regnes i dobbel presisjon med scenens enheter. Kameraet har bare retning (yaw, pitch), aldri rulling, så horisonten er stabil. */
const KLEM = 1.55, klem = (x, a, b) => Math.min(b, Math.max(a, x));
const myk = x => x * x * (3 - 2 * x);
export const retning = (y, p) => [-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];
const vinkler = d => { const l = Math.hypot(...d); return [Math.atan2(-d[0], -d[2]), Math.asin(klem(d[1] / l, -1, 1))]; };
const nærmestVinkel = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function lagKamera() {
  const k = { modus: "bane", mål: "sola", yaw: .5, pitch: -.75, avst: 100, pos: [0, 0, 0], anker: "sola", gass: .45, styr: [0, 0], opp: 0, sving: 0, fart: 0, reise: null, lås: null, rører: false };
  const forrige = {}, f4 = [0, 0, 0, 0];
  let blikk = [0, 0], dra = [0, 0, 1];

  /* Flytur til en klode: retningen dreies og avstanden endres logaritmisk, så turen er jevn fra AU til kilometer */
  k.reisTil = (id, verden, { avst, yaw, pitch, tid = 1.9 }) => {
    const m = verden[id].p, o = k.pos.map((c, i) => c - m[i]);
    k.mål = id; k.modus = "bane";
    k.reise = { t: 0, tid, o, L: Math.max(Math.hypot(...o), 1e-9), y0: k.yaw, p0: k.pitch, yaw, pitch: klem(pitch, -KLEM, KLEM), avst };
  };
  k.dreiing = (dx, dy) => { if (k.reise) return; if (k.lås) { dra[0] += dx; dra[1] += dy; return; } k.yaw -= dx; k.pitch = klem(k.pitch - dy, -KLEM, KLEM); };
  k.zoom = f => { if (k.lås) dra[2] *= f; else if (!k.reise) k.avst *= f; };
  k.tilFly = verden => { k.modus = "fly"; k.reise = null; k.anker = k.mål; forrige.p = verden[k.anker].p.slice(); forrige.id = k.anker; };

  k.settLås = (id, verden) => {
    if (id) { const [y, p] = vinkler(verden[id].p.map((c, i) => c - k.pos[i])); blikk = [Math.atan2(Math.sin(k.yaw - y), Math.cos(k.yaw - y)), k.pitch - p]; k.anker = id; k.festAnker(verden); }
    dra = [0, 0, 1]; k.lås = id;
  };
  k.stans = () => { k.styr = [0, 0]; k.opp = k.sving = 0; f4.fill(0); k.rører = false; k.lås = null; };
  k.festAnker = verden => { forrige.id = k.anker; forrige.p = verden[k.anker].p.slice(); };
  k.fullfør = () => { const r = k.reise; if (r) { k.yaw = r.yaw; k.pitch = r.pitch; k.avst = r.avst; k.reise = null; } };

  k.steg = (dt, verden, grenser) => {
    if (k.reise) {
      const r = k.reise; r.t = Math.min(1, r.t + dt / r.tid);
      const e = myk(r.t), m = verden[k.mål].p, u0 = r.o.map(c => c / r.L), u1 = retning(r.yaw, r.pitch).map(c => -c);
      const dot = klem(u0[0] * u1[0] + u0[1] * u1[1] + u0[2] * u1[2], -1, 1), v = Math.acos(dot);
      let u;
      if (v < 1e-4) u = u1;
      else if (v > 3.1) { u = u0.map((c, i) => c * (1 - e) + u1[i] * e + (i === 1 ? Math.sin(e * Math.PI) : 0)); const l = Math.hypot(...u); u = u.map(c => c / l); }
      else { const a = Math.sin((1 - e) * v) / Math.sin(v), b = Math.sin(e * v) / Math.sin(v); u = u0.map((c, i) => c * a + u1[i] * b); }
      const L = Math.exp(Math.log(r.L) * (1 - e) + Math.log(r.avst) * e);
      k.pos = m.map((c, i) => c + u[i] * L);
      const [y, p] = vinkler(u.map(c => -c)), s = myk(Math.min(1, r.t * 2.2));
      k.yaw = r.y0 + (nærmestVinkel(r.y0, y) - r.y0) * s; k.pitch = r.p0 + (p - r.p0) * s;
      if (r.t >= 1) { k.reise = null; k.yaw = r.yaw; k.pitch = r.pitch; k.avst = r.avst; }
      return;
    }
    if (k.modus === "bane") {
      k.avst = klem(k.avst, grenser.min, grenser.maks);
      const f = retning(k.yaw, k.pitch), m = verden[k.mål].p;
      k.pos = m.map((c, i) => c - f[i] * k.avst); k.fart = 0;
      return;
    }
    /* Spakene går gjennom et filter, så farten bygges opp og bremses mykt */
    const mål = [k.styr[0], k.styr[1], k.opp, k.sving], g = 1 - Math.exp(-dt / .16);
    mål.forEach((m, i) => { f4[i] += (m - f4[i]) * g; if (!m && Math.abs(f4[i]) < .004) f4[i] = 0; });
    const [side, frem, opp, sving] = f4;
    k.rører = f4.some(x => x);

    if (k.lås) {
      /* Låst: høyre spak flyr rundt kloden, venstre går nærmere eller lenger unna. Retning og avstand leses fra posisjonen hver gang. */
      const w = verden[k.lås], før = forrige.id === k.lås && forrige.p ? forrige.p : w.p, d0 = k.pos.map((c, i) => c - før[i]);
      let L = Math.hypot(...d0), [y, p] = vinkler(d0.map(c => -c)); const takt = .4 + 1.3 * k.gass;
      y += side * takt * dt - dra[0]; p = klem(p - opp * takt * dt - dra[1], -KLEM, KLEM);
      L = w.r + Math.max(L - w.r, w.r * .03) * Math.exp(-frem * 1.4 * takt * dt) * dra[2];
      L = klem(L, w.r * 1.06, Math.max(grenser.maks, w.r * 2)); dra = [0, 0, 1];
      const o = retning(y, p).map(c => -c * L);
      k.fart = dt ? Math.hypot(...o.map((c, i) => c - d0[i])) / dt : 0;
      k.pos = w.p.map((c, i) => c + o[i]);
      const b = 1 - Math.exp(-dt / .22);                 // blikket glir inn mot kloden, eller litt til siden med venstre spak
      blikk[0] += (-sving * .6 - blikk[0]) * b; blikk[1] += -blikk[1] * b;
      if (Math.abs(blikk[0]) + Math.abs(blikk[1]) > .002) k.rører = true; else if (!sving) blikk = [0, 0];
      k.yaw = y + blikk[0]; k.pitch = klem(p + blikk[1], -KLEM, KLEM);
      k.anker = k.nær = forrige.id = k.lås; forrige.p = w.p.slice();
    } else {
      /* Fri flyging. Følger med den nærmeste kloden når tida går. Farten følger avstanden til nærmeste overflate,
         så du kan krysse solsystemet på sekunder og likevel lande mykt. */
      k.yaw -= sving * 1.1 * dt;
      let nær = null, best = Infinity, flate = Infinity;
      for (const id in verden) { const w = verden[id], d = Math.hypot(k.pos[0] - w.p[0], k.pos[1] - w.p[1], k.pos[2] - w.p[2]); if (!w.skjul && d - w.r < flate) { flate = d - w.r; best = d / w.r; nær = id; } }
      const anker = best < 60 ? nær : "sola", ap = verden[anker].p;
      if (forrige.id === anker && forrige.p) k.pos = k.pos.map((c, i) => c + ap[i] - forrige.p[i]);
      forrige.id = k.anker = anker; forrige.p = ap.slice(); k.nær = nær;
      const maks = Math.max(flate, verden[nær].r * .02) * .06 * Math.pow(40, k.gass);
      const f = retning(k.yaw, k.pitch), h = [Math.cos(k.yaw), 0, -Math.sin(k.yaw)];
      const v = [0, 1, 2].map(i => (f[i] * frem + h[i] * side + (i === 1 ? opp : 0)) * maks);
      k.fart = Math.hypot(...v);
      k.pos = k.pos.map((c, i) => c + v[i] * dt);
    }
    for (const id in verden) {                          // aldri inn i en klode
      const w = verden[id], d = k.pos.map((c, i) => c - w.p[i]), L = Math.hypot(...d), m = w.r * 1.03;
      if (L < m) k.pos = w.p.map((c, i) => c + (L ? d[i] / L : i === 1) * m);
    }
  };
  return k;
}
