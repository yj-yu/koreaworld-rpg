import { viewRuns } from '../lib/view-runs.js';
import { instanceView, watchPark } from './park-view.js';

// 한강 호안: 물가를 따라 놓인 경사 블록, 계단, 자연형 둑과 물억새 (Vite 번들 밖 모듈, public/hanriver/han-water.js가 불러 같이 갱신한다)
// Data: public/data/han-bank.bin (scripts/build-han-bank.mjs): waterline every 5 m, width behind it, kind (0 sloped blocks, 1 steps, 2 natural).
//   The width, the kind of each stretch, the block and step sizes and the plants are estimates, not surveys of each bank.
// One strip is swept along the waterline within R of the viewer and draped on the running terrain, so it can never sink into the ground
//   or leave a gap when the terrain changes. Roads, paths and buildings were cut out of the width when the data was baked.
// Draw calls: strip 1, reeds 1, willows 1 (the last two only on natural banks). The rebuild runs in slices of about 2 ms and swaps at the end.
import { bareAt, foliageAt } from '../lib/tree-season.js';
const { hypot, sin, cos, PI, floor, min, max, abs } = Math;

export const WATER = 3.55, STEP = 5, R = 760, MOVE = 110, HALF = 200; // beyond HALF of where it was built the strip has a section every 5 m, as the data, and every 2.5 m within
export const SHORE = -1.2, TOE = -8; // the drawn waterline lies 0 to 2 m outside the baked contour, the foot of the strip below it
export const LEDGE = 3, LEVEL = WATER + .04; // a ledge behind the strip, just over the water, closes the gap to a path whose ground hardly rises. Under higher ground it is hidden
export const TREAD = 1, FIRST = -8, TREADS = 10; // one step of the 계단식 호안 (estimate: 1 m deep, about 25 cm high)
const REED_R = 190, REED_CAP = 1400, WILLOW_R = 520, WILLOW_CAP = 90;

export const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul(c | 0, 83492791); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };

export function decodeBanks(buf) {
  const v = new DataView(buf); if (buf.byteLength < 8 || v.getUint32(0, true) !== 0x4b4e4248) return [];
  const runs = []; let o = 8;
  for (let r = v.getUint32(4, true); r--;) {
    let X = v.getInt32(o, true), Z = v.getInt32(o + 4, true); const n = v.getUint16(o + 8, true); o += 10;
    const x = new Float32Array(n), z = new Float32Array(n), w = new Float32Array(n), kind = new Uint8Array(n), nx = new Float32Array(n), nz = new Float32Array(n);
    for (let i = 0; i < n; i++, o += 4) { X += v.getInt8(o); Z += v.getInt8(o + 1); x[i] = X / 10; z[i] = Z / 10; w[i] = v.getUint8(o + 2) / 10; kind[i] = v.getUint8(o + 3); }
    for (let i = 0; i < n; i++) { const a = max(0, i - 2), b = min(n - 1, i + 2), l = hypot(x[b] - x[a], z[b] - z[a]) || 1; nx[i] = (z[b] - z[a]) / l; nz[i] = -(x[b] - x[a]) / l; } // towards the land
    runs.push({ n, x, z, w, kind, nx, nz });
  }
  return runs;
}

// Fit of one stretch: at each station the grade that clears the ground and the height of the lawn behind, eased along the bank
// so courses and steps run level instead of following every bump. ground[i](d) is the terrain d metres behind the contour.
export function fit(W, ground) {
  const n = W.length, G = new Float32Array(n), T = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let g = .22; for (let d = -.5; d <= W[i]; d += .75) g = max(g, (ground[i](d) + .05 - WATER) / (d - SHORE));
    G[i] = min(g, .62); T[i] = max(ground[i](W[i]), ground[i](W[i] - .5)) + .06;
  }
  const ease = a => { // widest first, then the mean, so the result never falls below the input
    const m = a.map((_, i) => { let v = 0; for (let k = max(0, i - 4); k <= min(n - 1, i + 4); k++) v = max(v, a[k]); return v; });
    return m.map((_, i) => { let v = 0, c = 0; for (let k = max(0, i - 4); k <= min(n - 1, i + 4); k++) { v += m[k]; c++; } return v / c; });
  };
  return { G: ease(G), T: ease(T) };
}

// Cross section at one station: [d, y] from the river bed up to the lawn. The number of points depends on the kind only,
// so neighbouring stations always join.
export function section(kind, W, ground, grade, top) {
  const out = [];
  if (kind === 1) {
    let y = 0;
    for (let k = FIRST; k < TREADS; k++) {
      const a = min(k * TREAD, W), b = min((k + 1) * TREAD, W);
      y = max(y, min(WATER + .05 + grade * (k + 1 - SHORE - .5) * TREAD, top), ground(b) + .02); // the inner edge of a tread just clears the slope
      out.push([a, y], [b, y]);
    }
  } else {
    const N = 12;
    for (let k = 0; k <= N; k++) {
      const d = TOE + (W - TOE) * k / N, y = min(WATER + grade * (d - SHORE), top);
      out.push([d, kind === 2 ? max(min(y, ground(d) + .05), ground(d) + .02) : max(y, ground(d) + .03)]);
    }
  }
  return out;
}

const VERT = 'attribute vec4 bank;varying vec4 vBank;varying vec2 vRun;varying float vBankY;\n';
const COMMON = `
varying vec4 vBank;varying vec2 vRun;varying float vBankY;uniform float bankWet,bankSnow;
float bkH(vec2 p){p=fract(mod(p,512.)*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float bkN(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(bkH(i),bkH(i+vec2(1.,0.)),f.x),mix(bkH(i+vec2(0.,1.)),bkH(i+1.),f.x),f.y);}
// Coverage of a joint w wide at distance d from its centre, seen through a pixel f wide.
float bkJ(float d,float w,float f){return clamp((.5*w+.5*f-d)/f,0.,1.)*min(1.,w/f);}
float bkSoak=0.,bkRough=.9;vec3 bkTilt=vec3(0.);
`;
// vRun: metres along the bank and up the section. vBank: kind, side (1 riser), shade, width left to the lawn.
// Steps (kind 1) also carry how far a point lies behind the waterline, 1/40 per metre around 1.
const COLOR = `
{
  vec2 p=vRun,f=max(1.35*fwidth(vRun),vec2(.0004));
  float px=max(f.x,f.y),h=vBankY-3.55,kind=vBank.x,riser=vBank.y;
  float big=bkN(p*vec2(.11,.23)+7.),mid=bkN(p*vec2(.9,1.3)+3.),fine=mix(.5,bkN(p*9.),1.-smoothstep(.05,.2,px))*.6+mix(.5,bkN(p*41.),1.-smoothstep(.012,.05,px))*.4;
  vec3 c;
  float joint=0.,moss=0.;
  if(kind<.5){
    // 500 x 400 mm concrete revetment blocks in a stretcher bond.
    vec2 q=p/vec2(.5,.4);q.x+=.5*mod(floor(q.y),2.);
    vec2 id=floor(q),l=abs(fract(q)-.5);vec2 gap=(.5-l)*vec2(.5,.4);
    joint=max(bkJ(gap.x,.028,f.x),bkJ(gap.y,.028,f.y));
    float tone=bkH(id+11.),near=1.-smoothstep(.12,.5,px);
    c=vec3(.172,.171,.164)*(1.+(tone-.5)*.34*near);
    bkTilt=vec3(tone-.5,0.,bkH(id+31.)-.5)*.09*near;
    moss=.55*smoothstep(.5,.95,.6*bkN(p*vec2(.35,.6)+19.)+.4*bkN(p*2.7+4.)+.25*(tone-.5))*smoothstep(.5,1.6,h);
    // A concrete beam every 10 m and along the foot holds the blocks.
    float beam=bkJ(abs(fract(p.x/10.+.5)-.5)*10.,.34,f.x);
    c=mix(c,vec3(.205,.203,.194),beam);joint*=1.-beam;
  }else if(kind<1.5){
    // Cast steps in 2 m units with a worn, slightly paler nosing.
    float u=abs(fract(p.x*.5)-.5)*2.;
    joint=bkJ(1.-u,.02,f.x);
    float tone=bkH(vec2(floor(p.x*.5),floor(p.y*.8)));
    c=vec3(.215,.213,.204)*(.93+.14*tone)*(1.-.16*riser);
    c*=mix(1.,.84,smoothstep(.55,.85,bkN(vec2(p.x*1.7,p.y*.13)+5.))*riser);
    moss=.35*smoothstep(.62,.9,bkN(p*.5+9.))*smoothstep(.4,1.2,h);
  }else{
    // Silt, matted straw and a few stones.
    // Stones: nearest of jittered points, so they read as rounded cobbles instead of a grid.
    vec2 sq=p*vec2(1.9,2.5),si=floor(sq);float near=9.,sid=0.;
    for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=si+vec2(float(a),float(b));float r=bkH(o+3.);float d=length(o+vec2(.2+.6*bkH(o),.2+.6*bkH(o+17.))-sq)/(.32+.42*r);if(d<near){near=d;sid=r;}}
    float st=(1.-smoothstep(.72,1.,near))*(1.-smoothstep(.35,1.,h+.3*mid));
    float straw=smoothstep(.15,1.1,h+mid*.9-.3);
    c=mix(vec3(.092,.077,.055),vec3(.150,.121,.066)*(.5+1.*mix(.5,bkN(p*vec2(17.,5.)),1.-smoothstep(.03,.12,px))),straw);
c=mix(c,vec3(.185,.18,.165)*(.72+.5*sid)*(1.08-.35*near),st*.9);
    bkTilt=vec3(mid-.5,0.,bkN(p*2.3+40.)-.5)*.35;
    // The upper edge frays into the lawn.
    if(vBank.w<2.2*bkN(p*vec2(.35,.5)+60.)+1.7*bkN(p*vec2(3.1,2.7)+20.)+1.5*(bkN(p*vec2(23.,14.))-.3))discard;
  }
  c*=(.68+.5*big)*(.82+.32*mid)*(.8+.4*fine)*vBank.z;
  c=mix(c,c*vec3(.30,.29,.27),joint*(kind>1.5?0.:1.));
  c=mix(c,vec3(.088,.084,.048)*(.6+.8*fine),clamp(moss+joint*moss*2.,0.,.62)*(kind>1.5?0.:1.));
  if(kind<1.5){
    // Coping stone along the lawn.
    float cap=(1.-smoothstep(.34-px*.5,.34+px*.5,vBank.w))*smoothstep(.45,.75,h);
    c=mix(c,vec3(.27,.267,.255)*(.86+.2*fine)*(1.-.5*bkJ(.5-abs(fract(p.x)-.5),.012,f.x)),cap);
  }
  // Water stain: soaked at the line, algae above it, a pale silt mark at the usual high level.
  float wetAt=h;
  // Where steps rise only a hand's breadth each, height alone would leave every row green. Judge them by the row as well.
  if(kind>.5&&kind<1.5)wetAt=max(h,(kind-1.)*40.*.42);
  float tide=wetAt+.16*(bkN(p*vec2(.45,.3)+80.)-.5)+.07*(fine-.5);
  float soaked=1.-smoothstep(.17,.34,tide),algae=(1.-smoothstep(.34,.66,tide))*(kind>1.5?.35:1.);
  c=mix(c,c*vec3(.42,.47,.33)+vec3(.002,.006,.001),algae*.9);
  c*=1.-.5*soaked;bkSoak=soaked;
  c=mix(c,c*1.14+.012,smoothstep(.55,.72,tide)*(1.-smoothstep(.72,1.05,tide))*(kind>1.5?0.:1.));
  float rain=bankWet;
  c*=1.-.36*rain*(1.-soaked);
  bkRough=mix(mix(.93,.6,rain),.66,soaked); // glossier than this and the low sun draws a white line along the shore again
  float sn=bankSnow*(1.-riser)*(1.-soaked)*smoothstep(.1,.6,h+mid*.4);
  c=mix(c,vec3(.86),sn);
  diffuseColor.rgb=c;
}
`;

export function bankMaterial(THREE) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const U = m.userData.uniforms = { bankWet: { value: 0 }, bankSnow: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBank=bank;vRun=uv;vBankY=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=bkRough;')
      // The level course at the waterline lies flat to the low sun and would shine as a pale stripe.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=1.-.92*bkSoak;reflectedLight.indirectSpecular*=1.-.7*bkSoak;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(bkTilt,0.)).xyz);');
  };
  m.customProgramCacheKey = () => 'han-bank-3';
  return m;
}

// A clump of 물억새: thin arched leaves and a few plumed stems. Two metres tall at scale 1 (estimate).
export function reedClump() {
  const p = [], n = [], c = [], idx = [];
  const blade = (a, r, h, lean, w, k, plume) => {
    const X = cos(a) * r, Z = sin(a) * r, dx = cos(a), dz = sin(a), S = 3, o = p.length / 3, sx = -dz, sz = dx;
    for (let i = 0; i <= S; i++) {
      const t = i / S, b = lean * t * t, y = h * (t - .18 * lean * t * t), half = plume ? w * .5 : w * (1 - t) * (.5 + t) + .002;
      const f = .42 + .6 * t, col = [.36 * f * k, .275 * f * k, .14 * f * k];
      for (const s of [-1, 1]) { p.push(X + dx * b + sx * half * s, y, Z + dz * b + sz * half * s); n.push(dx * .35, .9, dz * .35); c.push(...col); }
      if (i) { const q = o + i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); }
    }
  };
  for (let i = 0; i < 20; i++) blade(hash(i, 1) * 2 * PI, .05 + .42 * hash(i, 2), .9 + .9 * hash(i, 3), .2 + .65 * hash(i, 4), .012 + .010 * hash(i, 5), .75 + .5 * hash(i, 6), 0);
  for (let i = 0; i < 7; i++) {
    const a = hash(i, 11) * 2 * PI, r = .05 + .32 * hash(i, 12), h = 1.55 + .5 * hash(i, 13), lean = .08 + .2 * hash(i, 14), X = cos(a) * (r + lean), Z = sin(a) * (r + lean), top = h * (1 - .18 * lean);
    blade(a, r, h, lean, .007, .8, 1);
    for (let k = 0; k < 5; k++) { // plume: short filaments that droop to one side
      const b = a + (hash(i, k, 15) - .5) * 1.5, l = .16 + .14 * hash(i, k, 16), o = p.length / 3, wx = -sin(b) * .007, wz = cos(b) * .007, y0 = top - .02 - .035 * k, f = .8 + .35 * hash(i, k, 17);
      for (const [q, up, w] of [[0, 0, .5], [.45, .10, 1], [1, .015, .15]]) for (const s of [-1, 1]) { p.push(X + cos(b) * l * q + wx * w * s, y0 + up, Z + sin(b) * l * q + wz * w * s); n.push(cos(b) * .4, .85, sin(b) * .4); c.push(.36 * f, .30 * f, .225 * f); }
      for (let q = 0; q < 2; q++) { const v = o + q * 2; idx.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); }
    }
  }
  return { p, n, c, idx };
}

// 버드나무: a leaning trunk, a few limbs and long hanging twigs, about 9 m tall at scale 1 (estimate).
export function willow() {
  const p = [], n = [], c = [], idx = [];
  const tube = (a, b, r0, r1, col, sides = 5) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, u = d.map(v => v / l), e = abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    let s = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]]; const sl = hypot(...s); s = s.map(v => v / sl);
    const t = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], o = p.length / 3;
    for (let i = 0; i < sides; i++) { const g = i / sides * 2 * PI, q = [0, 1, 2].map(k => s[k] * cos(g) + t[k] * sin(g)); for (const [e, r] of [[a, r0], [b, r1]]) { p.push(e[0] + q[0] * r, e[1] + q[1] * r, e[2] + q[2] * r); n.push(...q); c.push(...col, 0); } }
    for (let i = 0; i < sides; i++) { const a = o + i * 2, b = o + (i + 1) % sides * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  };
  const bark = [.085, .066, .05], crown = [.35, 3.1, .1];
  tube([0, -.4, 0], [.12, 1.4, .05], .36, .27, bark, 7); tube([.12, 1.4, .05], crown, .27, .22, bark, 7);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 2 * PI + hash(i, 21), r = 1.7 + 1.9 * hash(i, 22), y = 5.6 + 2.6 * hash(i, 23), m = [crown[0] + cos(a) * r * .45, 3.1 + (y - 3.1) * .62, crown[2] + sin(a) * r * .45], e = [crown[0] + cos(a) * r, y, crown[2] + sin(a) * r];
    tube(crown, m, .13, .075, bark); tube(m, e, .075, .03, bark, 4);
    for (let k = 0; k < 26; k++) {
      const t = hash(i, k, 1), b = a + (hash(i, k, 2) - .5) * 1.9, sx = m[0] + (e[0] - m[0]) * t, sy = m[1] + (e[1] - m[1]) * t, sz = m[2] + (e[2] - m[2]) * t, out = .5 + 1.5 * hash(i, k, 3), len = 2.4 + 2.6 * hash(i, k, 4), f = .75 + .5 * hash(i, k, 5), o = p.length / 3, w = .022 + .016 * hash(i, k, 6), face = hash(i, k, 7) * PI, wx = cos(face) * w, wz = sin(face) * w;
      for (let j = 0; j <= 3; j++) {
        const q = j / 3, g = out * (1 - (1 - q) ** 2.4), y = max(.5, sy + .55 * sin(PI * min(1, q * 1.7)) * (1 - q) - len * q ** 1.7);
        for (const s of [-1, 1]) { p.push(sx + cos(b) * g + wx * s * (1.15 - q), y, sz + sin(b) * g + wz * s * (1.15 - q)); n.push(cos(b) * .6, .6, sin(b) * .6); c.push(.185 * f, .135 * f, .055 * f, 1); }
        if (j) { const v = o + j * 2; idx.push(v - 2, v - 1, v, v, v - 1, v + 1); }
      }
    }
  }
  return { p, n, c, idx };
}

// Plants of one natural station: pure, so the test can check them. Yields [type, d, along, turn, size].
export function plantsAt(run, i, W) {
  const out = [];
  const thick = .25 + .75 * hash(run, floor(i / 7), 40);
  for (let k = 0; k < 9; k++) { if (hash(run, i, k + 50) > thick) continue; const d = -1.8 + (min(W, 6.2) + .4) * hash(run, i, k + 60) ** 1.35; out.push([0, d, hash(run, i, k + 70) * STEP, hash(run, i, k + 80) * 6.283, .7 + .55 * hash(run, i, k + 90)]); }
  if (W > 5 && hash(run, i, 7) < .2) out.push([1, 3 + (W - 4) * hash(run, i, 8), 0, hash(run, i, 9) * 6.283, .75 + .5 * hash(run, i, 10)]);
  return out;
}

export function createHanBanks({ THREE, scene, assetUrl }) {
  const request = new AbortController();
  const views = [];
  let unwatch, failed = false;
  const G = () => globalThis.__game, stats = { triangles: 0, stations: 0, reeds: 0, willows: 0, builds: 0 };
  let runs = null, disposed = false, job = null, cx = NaN, cz = NaN, retry = 0, grid = null, reed = null, tree = null, soil = null;
  const mat = bankMaterial(THREE), sway = { value: 0 }, green = { value: 0 };
  const strip = new THREE.Mesh(new THREE.BufferGeometry(), mat); strip.name = 'han-bank'; strip.visible = false; strip.receiveShadow = true; strip.raycast = () => {}; scene.add(strip);
  fetch(assetUrl('data/han-bank.bin'), { signal: request.signal }).then(r => {
    if (!r.ok) throw Error('bank data ' + r.status);
    return r.arrayBuffer();
  }).then(b => {
    if (disposed || !b) return; runs = decodeBanks(b); grid = new Map();
    runs.forEach((r, ri) => { for (let i = 0; i + 1 < r.n; i++) { const k = floor(r.x[i] / 200) + ',' + floor(r.z[i] / 200); (grid.get(k) || grid.set(k, []).get(k)).push([ri, i]); } });
  }).catch(e => {
    if (!disposed) { failed = true; console.warn('[han-bank]', e); }
  });

  const plantMesh = (g, cap, name, tall) => {
    const geo = new THREE.BufferGeometry(), four = g.c.length / 4 === g.p.length / 3;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3));
    const col = [], leaf = []; for (let i = 0; i < g.p.length / 3; i++) { const o = i * (four ? 4 : 3); col.push(g.c[o], g.c[o + 1], g.c[o + 2]); leaf.push(four ? g.c[o + 3] : 1); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('leaf', new THREE.Float32BufferAttribute(leaf, 1)); geo.setIndex(g.idx);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .95, metalness: 0 }), far = tall ? WILLOW_R : REED_R;
    m.onBeforeCompile = s => {
      s.uniforms.bkT = sway; s.uniforms.bkG = green;
      s.vertexShader = 'uniform float bkT;attribute float leaf;varying float vLeaf;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vLeaf=leaf;vec3 bkO=instanceMatrix[3].xyz;float bkD=distance(cameraPosition,bkO);
        // Widen thin leaves with distance so they keep their coverage, and let the last ones sink instead of popping.
        transformed.xz*=1.+leaf*${tall ? '.0004' : '.0022'}*bkD;
        transformed.y*=1.-smoothstep(${(far * .8).toFixed(1)},${far.toFixed(1)},bkD);
        float bkB=leaf*${tall ? '.06*smoothstep(7.,1.,position.y)' : '.05*position.y*position.y'};
        transformed.x+=bkB*(sin(bkT*1.3+bkO.x*.21+bkO.z*.13+position.y*.4)+.4*sin(bkT*3.1+bkO.x*1.7));`);
      s.fragmentShader = 'uniform float bkG;varying float vLeaf;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.17,.045)*(.35+1.6*diffuseColor.g),bkG*vLeaf);')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal*=faceDirection;');
    };
    m.customProgramCacheKey = () => 'han-plant-' + tall;
    const mesh = new THREE.InstancedMesh(geo, m, cap); mesh.name = name; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.castShadow = !!tall; mesh.receiveShadow = true; mesh.raycast = () => {}; mesh.userData.tris = g.idx.length / 3;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh); return mesh;
  };

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  // Each strip owns its attributes and index. Plants and the strip currently
  // being drawn must survive a build that takes several frames.
  let staging = null;
  function retireStrip(g) {
    globalThis.__koopRest?.discard?.(g);
    g.dispose();
  }

  function* build(px, pz, H, has) {
    const spans = [], near = [];
    for (let a = floor((px - R) / 200); a <= floor((px + R) / 200); a++) for (let b = floor((pz - R) / 200); b <= floor((pz + R) / 200); b++) for (const s of grid.get(a + ',' + b) || []) if (hypot(runs[s[0]].x[s[1]] - px, runs[s[0]].z[s[1]] - pz) < R) near.push(s);
    near.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let missing = 0;
    for (const [ri, i] of near) { // join consecutive stations of one kind
      const r = runs[ri], W = min(r.w[i], r.w[i + 1]); if (!W) continue;
      if (!has(r.x[i], r.z[i]) || !has(r.x[i + 1], r.z[i + 1]) || !has(r.x[i] + r.nx[i] * 12, r.z[i] + r.nz[i] * 12)) { missing++; continue; }
      const l = spans.at(-1); if (l && l.ri === ri && l.to === i && l.kind === r.kind[i]) l.to = i + 1; else spans.push({ ri, from: i, to: i + 1, kind: r.kind[i] });
    }
    const cuts = [], box = new THREE.Box3();
    const pos = [], nor = [], uv = [], bank = [], idx = [], plants = [[], []]; let stations = 0;
    for (const { ri, from, to, kind } of spans) {
      const r = runs[ri], st = []; let prev = null, first = idx.length, edge = pos.length;
      for (let s = from * 2; s <= to * 2; s++) {
        const i = min(s >> 1, r.n - 2), t = s / 2 - i, L = a => a[i] + (a[i + 1] - a[i]) * t;
        const x = L(r.x), z = L(r.z), l = hypot(L(r.nx), L(r.nz)) || 1, nx = L(r.nx) / l, nz = L(r.nz) / l, memo = new Map(), far = hypot(x - px, z - pz) > HALF, e = far ? 2.6 : 1.3;
        const ground = d => { const k = Math.round(d * 20); let y = memo.get(k); if (y === undefined) memo.set(k, y = max(H(x + nx * d, z + nz * d), H(x + nx * d - nz * e, z + nz * d + nx * e), H(x + nx * d + nz * e, z + nz * d - nx * e))); return y; };
        st.push({ s, i, x, z, nx, nz, W: kind === 2 ? min(L(r.w), 4) : L(r.w), room: L(r.w), ground, skip: far && s & 1 });
      }
      const { G: grade, T: top } = fit(st.map(a => a.W), st.map(a => a.ground));
      yield;
      for (const [q, { s, i, x, z, nx, nz, W, room, ground, skip }] of st.entries()) {
        if (skip) continue;
        const u = s * STEP / 2, S = section(kind, W, ground, grade[q], top[q]), end = S.at(-1); S.push([W, max(end[1] - .35, LEVEL)], [W + LEDGE, LEVEL]); // skirt at the lawn, then the ledge
        // Two vertices per face keep the arrises sharp on steps; a slope shares its normals through the small face angles.
        const base = pos.length / 3, shore = S.find(v => v[1] > WATER)?.[0] ?? 0; let run = 0;
        for (let k = 1; k < S.length; k++) {
          const [d0, y0] = S[k - 1], [d1, y1] = S[k], len = hypot(d1 - d0, y1 - y0) || 1e-3, skirt = k === S.length - 2, riser = kind === 1 && k % 2 === 0 && k < S.length - 1 || skirt ? 1 : 0;
          const up = riser ? 0 : (d1 - d0) / len, back = riser ? -1 : -(y1 - y0) / len;
          for (const e of [0, 1]) {
            const d = e ? d1 : d0, y = e ? y1 : y0;
            pos.push(x + nx * d, y, z + nz * d); nor.push(skirt ? nx : nx * back, skirt ? 0 : max(up, riser ? 0 : .1), skirt ? nz : nz * back);
            uv.push(u, run + (e ? len : 0)); bank.push(kind === 1 ? 1 + max(-.4, min(.4, (d - shore) / 40)) : kind, riser && !skirt ? 1 : 0, kind === 1 ? (riser ? (e ? .95 : .62) : (e ? .72 : 1.06)) : 1, W - d);
          }
          run += len;
        }
        const now = [base, pos.length / 3 - base];
        if (prev) for (let k = 0; k < now[1]; k += 2) { const a = prev[0] + k, b = now[0] + k; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        // Keep a 40 m stretch together. Adjacent stretches share their end
        // section, including the foot under water and the skirt at the lawn.
        if (q && (!(q & 15) || q === st.length - 1)) {
          box.makeEmpty();
          for (let j = edge; j < pos.length; j += 3) box.expandByPoint(V.fromArray(pos, j));
          cuts.push(box.min.x, box.min.y, box.min.z, first, box.max.x, box.max.y, box.max.z, idx.length - first);
          first = idx.length;
          edge = base * 3;
        }
        prev = now; stations++;
        if (kind === 2 && !(s & 1) && s < to * 2) for (const [type, d, along, turn, size] of plantsAt(ri, i, room)) {
          const X = x + nx * d - nz * along, Z = z + nz * d + nx * along, D = hypot(X - px, Z - pz); // along the bank: tangent = (-nz, nx)
          if (D < (type ? WILLOW_R : REED_R) + MOVE) plants[type].push([D, X, max(H(X, Z), type ? 0 : WATER - .35), Z, turn, size]);
        }
        if (!(stations & 7)) yield;
      }
    }
    yield;
    const g = staging = new THREE.BufferGeometry();
    if (idx.length) {
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('bank', new THREE.BufferAttribute(new Float32Array(bank), 4));
      yield; g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeBoundingSphere();
    }
    yield;
    for (const type of [0, 1]) {
      const a = plants[type]; let mesh = type ? tree : reed;
      if (a.length && !mesh) { mesh = type ? (tree = plantMesh(willow(), WILLOW_CAP, 'han-willows', 1)) : (reed = plantMesh(reedClump(), REED_CAP, 'han-reeds', 0)); yield; }
      if (!mesh) continue; a.sort((p, q) => p[0] - q[0]);
      const n = mesh.count = min(a.length, type ? WILLOW_CAP : REED_CAP);
      for (let i = 0; i < n; i++) { const [, x, y, z, turn, s] = a[i]; mesh.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, turn), Sc.set(s, s, s))); }
      if (!views[type]) views[type] = instanceView([mesh], type ? 14 : 5, type ? WILLOW_R : REED_R);
      views[type].reset(n);
      if (!unwatch) unwatch = watchPark(THREE, scene, views);
      mesh.instanceMatrix.needsUpdate = true; mesh.visible = n > 0; stats[type ? 'willows' : 'reeds'] = n;
    }
    const previous = strip.geometry;
    strip.geometry = g; strip.visible = idx.length > 0;
    staging = null;
    retireStrip(previous);
    // Retiring the old geometry restores the hooks on this same mesh.
    const renderer = G()?.renderer;
    if (cuts.length && !renderer?.isWebGPURenderer) {
      const multi = !!(renderer?.isWebGLRenderer && renderer.extensions?.has?.('WEBGL_multi_draw'));
      viewRuns(THREE, strip, new Float32Array(cuts), multi);
    }
    stats.triangles = idx.length / 3; stats.stations = stations; stats.builds++;
    if (!soil) scene.traverse(o => { if (!soil && o.isMesh && o.material?.userData?.ro === 1 && o.material.customProgramCacheKey?.().includes('seoul-natural-terrain')) soil = o.material; }); retry = missing ? 2 : 0;
  }

  const api = {
    stats, strip, get busy() { return !!job; }, get failed() { return failed; },
    update(dt, P) {
      const g = G(); if (!runs || !g?.heightAt || !g.streamer?.hasTerrainAt) return;
      const eye = g.camera?.position || P, now = Date.now(), lat = 37.5665;
      sway.value = (sway.value + dt) % 1000; green.value = bareAt(now, lat) ? 0 : 1 - .8 * foliageAt(now, lat);
      const U = mat.userData.uniforms; U.bankWet.value = g.weather?.wet || 0; U.bankSnow.value = g.weather?.snowCover || 0;
      if (soil) mat.emissive.copy(soil.emissive); // the same night fill as the lawn beside it
      if (!job) {
        const moved = !(hypot(eye.x - cx, eye.z - cz) < (globalThis.__koopRush ? MOVE * 3 : MOVE)); // fast flight: the 760 m strip still reaches 430 m ahead
        if (moved || retry && (retry -= dt) <= 0) { retry = 0; cx = eye.x; cz = eye.z; job = build(cx, cz, g.heightAt, g.streamer.hasTerrainAt); }
      }
      if (job) for (const t = performance.now(); performance.now() - t < 2;) if (job.next().done) { job = null; break; }
    },
    dispose() {
      if (disposed) return;
      disposed = true; request.abort(); job = runs = grid = soil = null;
      unwatch?.(); unwatch = null; views.length = 0;
      if (G()?.hanBanks === api) delete G().hanBanks;
      if (staging) { retireStrip(staging); staging = null; }
      scene.remove(strip);
      retireStrip(strip.geometry);
      strip.material.dispose();
      for (const m of [reed, tree]) if (m) {
        scene.remove(m); m.dispose?.(); m.geometry.dispose(); m.material.dispose();
      }
      reed = tree = null;
    },
  };
  if (G()) G().hanBanks = api;
  return api;
}
