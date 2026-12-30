/* Tegning med Three.js. Kameraet står alltid i origo: alle posisjoner trekkes fra kameraets i dobbel presisjon,
   og hele scenen skaleres så nærmeste overflate er ca. 10 enheter unna. Slik unngås risting i ekte skala. */
import * as T from "../lib/three.js";
import { KROPPER } from "./data.js";
import { raDek } from "./astro.js";

const DYBDE_V = "#include <common>\n#include <logdepthbuf_pars_vertex>\n";
const DYBDE_F = "#include <common>\n#include <logdepthbuf_pars_fragment>\n";
const RING_GLSL = `
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
float st(float x){ float i=floor(x), f=fract(x); return mix(h1(i),h1(i+1.),f*f*(3.-2.*f)); }
/* Saturns ringer i planetradier: C 1.24-1.53, B 1.53-1.95, Cassini-delingen, A 2.03-2.27 med Encke-delingen */
float ringTett(float r){
  float n = .55*st(r*60.)+.3*st(r*170.)+.15*st(r*420.);
  float c = smoothstep(1.235,1.25,r)*(1.-smoothstep(1.52,1.53,r))*(.12+.16*n);
  float b = smoothstep(1.52,1.535,r)*(1.-smoothstep(1.945,1.952,r))*(.72+.28*n);
  float d = smoothstep(1.95,1.955,r)*(1.-smoothstep(2.022,2.028,r))*.07;
  float a = smoothstep(2.025,2.032,r)*(1.-smoothstep(2.262,2.27,r))*(.5+.2*n)*(1.-.9*smoothstep(.004,.002,abs(r-2.214)));
  return c+b+d+a;
}`;
const KULE_V = DYBDE_V + `uniform float uFlat; varying vec2 vUv; varying vec3 vN, vP, vK;
void main(){ vUv=uv; vec3 s=vec3(1.,1.-uFlat,1.);
  vec4 w = modelMatrix*vec4(position*s,1.); vK=-w.xyz;
  vN = normalize(mat3(modelMatrix)*(position/s)); vP = mat3(modelMatrix)*(position*s)/length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix*viewMatrix*w;
  #include <logdepthbuf_vertex>
}`;
const KULE_F = DYBDE_F + RING_GLSL + `
uniform sampler2D uKart, uNatt; uniform vec3 uSol, uNord, uGrunn; uniform vec4 uAtm; uniform float uHarKart, uHarNatt, uRing, uSkyer, uLys; varying vec2 vUv; varying vec3 vN, vP, vK;
float hs(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float ns(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  #include <logdepthbuf_fragment>
  vec3 N=normalize(vN), V=normalize(vK); float l=dot(N,uSol);
  vec3 c = mix(uGrunn, texture2D(uKart,vUv).rgb, uHarKart);
  float lys = smoothstep(-.06,.12,l)*max(l*.92+.08,0.);
  if(uSkyer>.5){
    float lon=(vUv.x-.5)*6.2831853, lat=(vUv.y-.5)*3.1415927; vec3 q=vec3(cos(lat)*cos(lon),sin(lat)*2.2,cos(lat)*sin(lon))*2.6;
    q += .7*vec3(ns(q*1.7),ns(q*1.7+9.),ns(q*1.7+21.));
    float s=.5*ns(q*1.6)+.27*ns(q*3.4)+.15*ns(q*7.)+.08*ns(q*15.);
    c = mix(c, vec3(.92), smoothstep(.52,.74,s)*.85);
    vec3 H=normalize(uSol+V); c += vec3(.5,.45,.35)*pow(max(dot(N,H),0.),70.)*step(c.r*1.25,c.b)*.3;
  }
  if(uRing>.5){ float t=-dot(vP,uNord)/dot(uSol,uNord); if(t>0.) lys*=1.-.75*ringTett(length(vP+t*uSol)); }
  float kant = pow(1.-max(dot(N,V),0.),3.);
  vec3 ut = c*(lys*uLys+.018) + uAtm.rgb*uAtm.a*kant*max(lys,0.)*.8;
  if(uHarNatt>.5) ut += vec3(1.,.72,.38)*texture2D(uNatt,vUv).r*(1.-smoothstep(-.14,.02,l))*1.4;
  gl_FragColor = vec4(ut,1.);
  #include <colorspace_fragment>
}`;
const SOL_F = DYBDE_F + `varying vec2 vUv; varying vec3 vN, vP, vK;
float hs(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float ns(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  #include <logdepthbuf_fragment>
  float m=max(dot(normalize(vN),normalize(vK)),0.), g=.6*ns(vP*22.)+.4*ns(vP*60.), f=ns(vP*3.);
  vec3 c = mix(vec3(1.,.42,.08),vec3(1.,.86,.56),pow(m,.55)) * (.82+.22*g+.12*f);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;
const SKALL_F = DYBDE_F + `uniform vec3 uSol; uniform vec4 uAtm; varying vec3 vN, vP, vK; varying vec2 vUv;
void main(){
  #include <logdepthbuf_fragment>
  vec3 V=normalize(vK); float b=length(cross(vP*1.12,V)); vec3 n=normalize(vP-dot(vP,V)*V);
  float a=exp(-max(b-1.,0.)/.022)*uAtm.a*smoothstep(-.15,.6,dot(n,uSol))*(1.-smoothstep(1.06,1.12,b));
  gl_FragColor=vec4(uAtm.rgb*a*.75,1.);
  #include <colorspace_fragment>
}`;
const RING_V = DYBDE_V + `varying vec3 vP, vK; void main(){ vec4 w=modelMatrix*vec4(position,1.); vK=-w.xyz; vP=mat3(modelMatrix)*position/length(modelMatrix[0].xyz); gl_Position=projectionMatrix*viewMatrix*w;
  #include <logdepthbuf_vertex>
}`;
const RING_F = DYBDE_F + RING_GLSL + `uniform vec3 uSol, uNord; varying vec3 vP, vK;
void main(){
  #include <logdepthbuf_fragment>
  float r=length(vP), a=ringTett(r); if(a<.01) discard;
  float t=dot(vP,uSol), b=length(vP-t*uSol), skygge = t<0. ? smoothstep(.93,.97,b) : 1.;
  float side = sign(dot(uSol,uNord))*sign(dot(vK,uNord))>0. ? 1. : .45;
  vec3 c=mix(vec3(.62,.54,.43),vec3(.93,.85,.68),clamp(a*1.1,0.,1.))*(.85+.2*st(r*230.));
  gl_FragColor=vec4(c*(skygge*side*.95+.02),a);
  #include <colorspace_fragment>
}`;
const BANE_V = DYBDE_V + `uniform vec3 uKam, uMidt; uniform float uS, uA, uQ, uN; attribute float nr; varying float vT;
void main(){ float d=length(position); vec3 w=uMidt+position*(uA*pow(d,uQ)/d); vT=nr/uN;
  gl_Position=projectionMatrix*viewMatrix*vec4((w-uKam)*uS,1.);
  #include <logdepthbuf_vertex>
}`;
const BANE_F = DYBDE_F + `uniform vec3 uFarge; uniform float uAlfa, uFase; varying float vT;
void main(){
  #include <logdepthbuf_fragment>
  float bak=fract(uFase-vT); gl_FragColor=vec4(uFarge,uAlfa*(.28+.72*pow(1.-bak,2.2)));
  #include <colorspace_fragment>
}`;
const SPOR_F = DYBDE_F + `uniform vec3 uFarge; uniform float uAlfa, uFase; varying float vT; void main(){
  #include <logdepthbuf_fragment>
  gl_FragColor=vec4(uFarge,uAlfa*(vT<=uFase?.8:.13));
  #include <colorspace_fragment>
}`;
const STJERNE_V = `attribute vec2 mb; uniform float uPx; varying vec3 vF; varying float vA;
void main(){ vec4 p=projectionMatrix*viewMatrix*vec4(position*100.,1.); gl_Position=p.xyww;
  float s=2.9*pow(10.,-.105*mb.x); gl_PointSize=max(1.3,s*1.15)*uPx; vA=clamp(1.15-.15*mb.x,.22,1.);
  float b=clamp(mb.y,-.3,1.8); vF = b<.4 ? mix(vec3(.65,.76,1.),vec3(1.),(b+.3)/.7) : mix(vec3(1.),vec3(1.,.72,.46),(b-.4)/1.4); }`;
const STJERNE_F = `varying vec3 vF; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=vA*smoothstep(1.,.25,d); gl_FragColor=vec4(vF*a,1.); }`;
const GLO_F = DYBDE_F + `varying vec2 vUv; uniform float uKraft; void main(){
  #include <logdepthbuf_fragment>
  float d=length(vUv-.5)*2.; float a=pow(max(1.-d,0.),3.)*.75+.35*exp(-d*14.); gl_FragColor=vec4(vec3(1.,.66,.28)*a*uKraft,1.);
  #include <colorspace_fragment>
}`;
const GLO_V = DYBDE_V + `varying vec2 vUv; void main(){ vUv=uv; vec4 m=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*m;
  #include <logdepthbuf_vertex>
}`;

/* Romsonde: enkel modell av Voyager. 1 enhet er ca. 6,5 m, og y peker mot Jorda */
const SONDE_V = DYBDE_V + `varying vec3 vN; void main(){ vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);
  #include <logdepthbuf_vertex>
}`;
const SONDE_F = DYBDE_F + `uniform vec3 uFarge, uSol; varying vec3 vN; void main(){
  #include <logdepthbuf_fragment>
  vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.); gl_FragColor=vec4(uFarge*(.2+.95*max(dot(n,uSol),0.)),1.);
  #include <colorspace_fragment>
}`;
function sondedeler(sol) {
  const ut = [], legg = (g, farge) => { const x = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uSol: sol, uFarge: { value: new T.Color(farge) } }, vertexShader: SONDE_V, fragmentShader: SONDE_F, side: T.DoubleSide })); x.scaleF = 1; ut.push(x); };
  const bom = (a, b, r, farge) => { const d = new T.Vector3(...b).sub(new T.Vector3(...a)), L = d.length(), g = new T.CylinderGeometry(r, r, L, 6); g.translate(0, L / 2, 0); const x = Math.acos(d.y / L), y = Math.atan2(d.x, d.z); g.rotateX(x); g.rotateY(y); g.translate(...a); legg(g, farge); };
  legg(new T.LatheGeometry(Array.from({ length: 13 }, (_, i) => new T.Vector2(i / 12 * .28, .06 + (i / 12) ** 2 * .09)), 40), "#e9e6df");
  legg(new T.CylinderGeometry(.14, .14, .075, 10), "#8d8574"); bom([0, .06, 0], [0, .24, 0], .008, "#b9b4a8"); bom([0, .225, 0], [0, .245, 0], .04, "#d8d4ca");
  bom([.13, 0, 0], [.5, .02, 0], .012, "#9a9484"); const plate = new T.BoxGeometry(.1, .13, .1); plate.translate(.53, .03, 0); legg(plate, "#c9b071");
  bom([-.13, 0, 0], [-.3, -.03, 0], .012, "#9a9484"); for (const x of [-.3, -.4, -.5]) bom([x, -.03, 0], [x - .085, -.045, 0], .032, "#4e4a45");
  bom([0, -.02, .13], [.35, -.35, 1.75], .005, "#cfcabd"); bom([0, -.03, -.13], [1, -.45, -1.05], .003, "#cfcabd"); bom([0, -.03, -.13], [-1, -.45, -1.05], .003, "#cfcabd");
  return ut;
}

export function lagScene(canvas, vedLastet) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: "high-performance" });
  gl.setClearColor(0x04060a, 1);
  const scene = new T.Scene(), kam = new T.PerspectiveCamera(45, 1, .02, 1e16); kam.rotation.order = "YXZ";
  const laster = new T.TextureLoader(), tom = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); tom.needsUpdate = true;
  const kule = new T.SphereGeometry(1, 96, 64), ting = {}, baner = {};
  const hent = (navn, cb) => laster.load(`tex/${navn}.webp`, t => { t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); cb(t); vedLastet(); });
  const mat = o => new T.ShaderMaterial(o);

  for (const k of KROPPER) {
    const u = { uSol: { value: new T.Vector3(1, 0, 0) }, uNord: { value: new T.Vector3(0, 1, 0) }, uFlat: { value: k.flat || 0 }, uAtm: { value: k.atm ? { x: k.atm[0], y: k.atm[1], z: k.atm[2], w: k.atm[3] } : { x: 0, y: 0, z: 0, w: 0 } },
      uKart: { value: tom }, uNatt: { value: tom }, uHarKart: { value: 0 }, uHarNatt: { value: 0 }, uGrunn: { value: new T.Color(k.tegn) }, uRing: { value: k.ring ? 1 : 0 }, uSkyer: { value: k.id === "jorda" ? 1 : 0 }, uLys: { value: k.lys || 1.3 } };
    const t = ting[k.id] = { k, u, m: new T.Mesh(kule, mat({ uniforms: u, vertexShader: KULE_V, fragmentShader: k.id === "sola" ? SOL_F : KULE_F })), deler: [] };
    if (k.sonde) { t.m.material.visible = false; t.deler.push(...sondedeler(u.uSol)); }
    t.m.matrixAutoUpdate = false; t.m.frustumCulled = false; scene.add(t.m);
    if (k.tex) hent(k.tex, x => { u.uKart.value = x; u.uHarKart.value = 1; });
    if (k.natt) hent(k.natt, x => { u.uNatt.value = x; u.uHarNatt.value = 1; });
    if (k.atm && k.atm[3] >= .4) { const s = new T.Mesh(kule, mat({ uniforms: u, vertexShader: KULE_V, fragmentShader: SKALL_F, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.scaleF = 1.12; t.deler.push(s); }
    if (k.ring) { const g = new T.RingGeometry(1.2, 2.3, 256, 1); g.rotateX(-Math.PI / 2); const s = new T.Mesh(g, mat({ uniforms: u, vertexShader: RING_V, fragmentShader: RING_F, side: T.DoubleSide, transparent: true, depthWrite: false })); s.scaleF = 1; t.deler.push(s); }
    if (k.id === "sola") { t.glo = new T.Mesh(new T.PlaneGeometry(2, 2), mat({ uniforms: { uKraft: { value: 1 } }, vertexShader: GLO_V, fragmentShader: GLO_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); t.glo.matrixAutoUpdate = false; t.glo.frustumCulled = false; scene.add(t.glo); }
    for (const d of t.deler) { d.matrixAutoUpdate = false; d.frustumCulled = false; scene.add(d); }
  }

  fetch("lib/stjerner.json").then(r => r.json()).then(d => {
    const n = d.length / 4, p = new Float32Array(n * 3), mb = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { p.set(raDek(d[i * 4], d[i * 4 + 1]), i * 3); mb[i * 2] = d[i * 4 + 2]; mb[i * 2 + 1] = d[i * 4 + 3]; }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("mb", new T.BufferAttribute(mb, 2));
    const s = new T.Points(g, mat({ uniforms: { uPx: { value: gl.getPixelRatio() } }, vertexShader: STJERNE_V, fragmentShader: STJERNE_F, depthTest: false, depthWrite: false, blending: T.AdditiveBlending }));
    s.frustumCulled = false; s.renderOrder = -10; scene.add(s); vedLastet();
  }).catch(() => {});

  function settBane(id, punkter) {
    let b = baner[id]; const n = punkter.length / 3;
    if (!b) {
      const g = new T.BufferGeometry(), nr = new Float32Array(n).map((_, i) => i); g.setAttribute("nr", new T.BufferAttribute(nr, 1));
      const u = { uKam: { value: new T.Vector3() }, uMidt: { value: new T.Vector3() }, uS: { value: 1 }, uA: { value: 1 }, uQ: { value: 1 }, uN: { value: n }, uFarge: { value: new T.Color(ting[id].k.tegn) }, uAlfa: { value: .6 }, uFase: { value: .5 } };
      b = baner[id] = { u, l: new T.LineLoop(g, mat({ uniforms: u, vertexShader: BANE_V, fragmentShader: BANE_F, transparent: true, depthWrite: false })) };
      b.l.frustumCulled = false; b.l.renderOrder = -1; scene.add(b.l);
    }
    b.l.geometry.setAttribute("position", new T.BufferAttribute(punkter, 3));
  }

  /* Sporet til en romsonde: det tilbakelagte er tydelig, resten er svakt. nr er tida i døgn */
  const spor = {};
  function settSpor(id, punkter, døgn) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(punkter, 3)); g.setAttribute("nr", new T.BufferAttribute(døgn, 1));
    const u = { uKam: { value: new T.Vector3() }, uMidt: { value: new T.Vector3() }, uS: { value: 1 }, uA: { value: 1 }, uQ: { value: 1 }, uN: { value: 1 }, uFarge: { value: new T.Color(ting[id].k.tegn) }, uAlfa: { value: .8 }, uFase: { value: 0 } };
    const l = new T.Line(g, mat({ uniforms: u, vertexShader: BANE_V, fragmentShader: SPOR_F, transparent: true, depthWrite: false })); l.frustumCulled = false; l.renderOrder = -1; scene.add(l); spor[id] = { u, l };
  }

  /* Målelinje mellom to kloder */
  const lg = new T.BufferGeometry(), lp = new T.BufferAttribute(new Float32Array(6), 3); lg.setAttribute("position", lp);
  const linje = new T.LineLoop(lg, mat({ vertexShader: DYBDE_V + "void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}", fragmentShader: DYBDE_F + "void main(){\n#include <logdepthbuf_fragment>\ngl_FragColor=vec4(1.,.72,.3,.95);\n#include <colorspace_fragment>\n}", transparent: true, depthWrite: false }));
  linje.frustumCulled = false; linje.visible = false; scene.add(linje);
  let ender = null;

  const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4(), v3 = new T.Vector3();
  let S = 1, B = 1, H = 1;
  return {
    baner, settBane, spor, settSpor, kam, settLinje(a, b) { ender = a && b ? [a, b] : null; }, settRom(farge) { gl.setClearColor(farge, 1); },
    størrelse(b, h, oppe, nede) {
      B = b; H = h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(b, h, false);
      kam.aspect = b / h; kam.setViewOffset(b, h, 0, (nede - oppe) / 2, b, h); kam.updateProjectionMatrix();
    },
    /* verden[id] = { p, r }, akser[id] = { nord, null } */
    tegn(k, verden, akser) {
      let nær = Infinity;
      for (const id in verden) { const w = verden[id]; nær = Math.min(nær, Math.hypot(w.p[0] - k.pos[0], w.p[1] - k.pos[1], w.p[2] - k.pos[2]) - w.r); }
      S = 10 / Math.max(nær, 1e-13);
      kam.rotation.set(k.pitch, k.yaw, 0); kam.updateMatrixWorld();
      for (const id in ting) {
        const t = ting[id], w = verden[id], p = w.p.map((c, i) => (c - k.pos[i]) * S), a = akser[id];
        w.d = Math.hypot(...p) / S; t.m.visible = !w.skjul; if (t.k.sonde) for (const d of t.deler) d.visible = !w.skjul && w.d < w.r * 3000;
        const L = Math.hypot(...w.p) || 1; t.u.uSol.value.set(-w.p[0] / L, -w.p[1] / L, -w.p[2] / L);
        Y.set(...a.nord); X.set(...a.null); Z.crossVectors(X, Y); t.u.uNord.value.copy(Y);
        const sett = (m, r) => { M.makeBasis(v3.copy(X).multiplyScalar(r).clone(), v3.copy(Y).multiplyScalar(r).clone(), v3.copy(Z).multiplyScalar(r).clone()); M.setPosition(p[0], p[1], p[2]); m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; };
        sett(t.m, w.r * S); for (const d of t.deler) sett(d, w.r * S * d.scaleF);
        if (t.glo) { sett(t.glo, Math.max(w.r * 3.4, w.d * .022) * S); }
      }
      for (const id in baner) { const { u } = baner[id]; u.uKam.value.set(...k.pos); u.uS.value = S; }
      for (const id in spor) { const { u } = spor[id]; u.uKam.value.set(...k.pos); u.uS.value = S; }
      linje.visible = !!ender;
      if (ender) { ender.forEach((id, i) => lp.setXYZ(i, ...verden[id].p.map((c, j) => (c - k.pos[j]) * S))); lp.needsUpdate = true; }
      gl.render(scene, kam);
    },
    /* skjermposisjon og radius i piksler */
    skjerm(w, k) {
      v3.set((w.p[0] - k.pos[0]) * S, (w.p[1] - k.pos[1]) * S, (w.p[2] - k.pos[2]) * S).applyMatrix4(kam.matrixWorldInverse);
      const dyp = -v3.z; if (dyp <= 0) return null;
      v3.applyMatrix4(kam.projectionMatrix);
      return { x: (v3.x + 1) / 2 * B, y: (1 - v3.y) / 2 * H, r: w.r * S / dyp * H / 2 / Math.tan(Math.PI / 8) };
    },
  };
}
