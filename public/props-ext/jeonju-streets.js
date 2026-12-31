// Taejo-ro and Eunhaeng-ro in Jeonju Hanok Village: granite paving from side to side, the little stone channel along Eunhaeng-ro,
//   stone planters with clipped shrubs, benches and rails of hanbok in front of the rental shops.
//   Facts: the channel runs about 500 m along Eunhaeng-ro, about 50 cm wide, of granite, fed with pumped groundwater and dry in winter
//   (jjan.kr/article/20180816647225). Eunhaeng-ro is tagged as laid in setts in OpenStreetMap (contributors, ODbL); street lines from there too.
//   Estimates: Taejo-ro in the same stone (the map says asphalt), the pattern and size of the slabs, the side of the channel, the months it
//   is dry (December to February), every planter, bench and rail.
//   Drawing: one mesh (+1 draw call within SHOW metres, no shadow pass), after sharosu-gil.js. Out of the main bundle (loaded by
//   area-streets.js). Built once in steps of at most 4 ms, given back 45 s after the player has left.
import { hash, isBldg, pip } from './alley-life.js';
import { lin, newPart, shaper, smooth, solid, vert } from './red-road.js';
import { rows } from './sharosu-gil.js';
import { EUNHAENG, lineDist, TAEJO } from '../props/jeonju-lines.js';
import { nextTurn } from '../lib/build-turn.js';

export const TILES = [[30, 388], [31, 388], [30, 389], [31, 389]], MID = [15380, 194375], SHOW = 520;
const STEP = 3, COLS = 6, LIFT = .015, NOL = [0, 0, 0, 0], LIM = [4.6, 3.9], FARTHEST = 3.05; // half widths, and how far the channel is from the middle where the road is wide enough
export const dry = month => month === 12 || month < 3;

const GRANITE = lin(0xb3afa6), GRANITE2 = lin(0x98958d), WOOD = lin(0x7a5638), IRON = lin(0x33302c), LEAF = lin(0x3f5a31), LEAF2 = lin(0x51693a), SOIL = lin(0x43352a);
const CLOTHS = [0xc65a78, 0xf1d3da, 0x2e4274, 0xd5e6dd, 0x8c2f48, 0xdcd3ea, 0x6fae9d, 0xf3ecdf, 0x3f6fae, 0xe08a76].map(lin);

// a clipped shrub: a lumpy ball of 4 x 7 faces
function shrub(T, x, y, z, r, h, seed, col) {
  const at = (j, i) => { const t = Math.PI * j / 4, a = i % 7 / 7 * 6.28318, k = 1 + .16 * (hash(seed + j * 9, i % 7) - .5); return [x + Math.sin(t) * Math.sin(a) * r * k, y + h * (.5 + .5 * Math.cos(t)), z + Math.sin(t) * Math.cos(a) * r * k]; };
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const q = [at(j + 1, i), at(j + 1, i + 1), at(j, i + 1), at(j, i)], n = [0, 1, 2].map(k => q.reduce((s, p) => s + p[k], 0) / 4 - [x, y + h / 2, z][k]), l = Math.hypot(...n); T.quad(q, n.map(v => v / l), col.map(v => v * (.72 + .3 * hash(seed + i, j) + .25 * n[1] / l)), 5); }
}
export function planter(T, seed) { // a granite box 1.5 m long, three shrubs in it
  T.box(0, 0, 0, 1.56, .08, .66, GRANITE2); T.box(0, .08, 0, 1.5, .36, .6, GRANITE); T.box(0, .44, 0, 1.36, .02, .46, SOIL);
  for (let i = 0; i < 3; i++) shrub(T, -.46 + i * .46, .4, 0, .27 + .05 * hash(seed, i), .42 + .14 * hash(seed, i + 5), seed * 7 + i, i & 1 ? LEAF2 : LEAF);
}
export function bench(T) { // two stone feet and a plank of three boards
  for (const s of [-1, 1]) T.box(s * .6, 0, 0, .16, .38, .42, GRANITE2);
  for (const s of [-1, 0, 1]) T.box(0, .38, s * .15, 1.6, .05, .135, WOOD);
}
export function rail(T, seed) { // a clothes rail 1.7 m high with eight hanbok, jackets above skirts
  for (const s of [-1, 1]) { T.box(s * .95, 0, 0, .04, 1.72, .04, IRON); T.box(s * .95, 0, 0, .05, .05, .6, IRON); }
  T.box(0, 1.7, 0, 1.94, .035, .035, IRON);
  for (let i = 0; i < 8; i++) { const x = -.78 + i * .222, c = CLOTHS[Math.floor(hash(seed, i) * 5) * 2], j = CLOTHS[Math.floor(hash(seed, i + 9) * 5) * 2 + 1]; T.box(x, .36, 0, .1, .84, .5, c); T.box(x, 1.2, 0, .085, .4, .62, j); T.box(x, 1.6, 0, .015, .1, .015, IRON); }
}

const HEAD_V = 'attribute vec4 aG;varying vec4 vG;varying vec2 vS;varying vec3 vSW;\n';
const HEAD_F = `varying vec4 vG;varying vec2 vS;varying vec3 vSW;uniform vec3 uFill;uniform float uGlow,uDry,uT;
float sH(vec2 p){p=mod(p,997.);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1.,0.)),f.x),mix(sH(i+vec2(0.,1.)),sH(i+1.),f.x),f.y);}
vec3 slabs(vec2 p,vec2 z,float fw,vec3 a,vec3 b){ // running bond, z: slab size in metres
  vec2 q=p/z;float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 f=fract(q),e=min(f,1.-f)*z;
  float tone=sH(vec2(floor(q.x)+300.,row)),j=1.-smoothstep(.004,.009+fw*.7,min(e.x,e.y)),near=1.-smoothstep(.03,.16,fw);
  return mix(a,b,.25+.5*tone*mix(.6,1.,near))*(1.-.34*j*near);
}
vec3 paving(){
  if(vG.w<0.)discard;
  float s=vS.x,d=vS.y,fw=max(length(fwidth(vS)),.0005),near=1.-smoothstep(.015,.07,fw);
  float edge=min(d+vG.y,vG.z-d),mid=abs(d),big=sN(vS*.13),grit=sN(vS*52.)*.6+sN(vS*23.)*.4;
  vec3 c=slabs(vec2(d,s),vec2(.6,.3),fw,vec3(.225,.220,.208),vec3(.315,.308,.290));
  // small dark setts in two bands between the walk and the middle, and a cross band every 12 m
  float band=1.-smoothstep(.20,.20+fw,abs(mid-2.35)),cross=1.-smoothstep(.15,.15+fw,abs(mod(s,12.)-6.));
  c=mix(c,slabs(vec2(d,s),vec2(.1,.1),fw,vec3(.105,.103,.100),vec3(.165,.160,.152)),max(band,cross*step(mid,2.35)));
  c*=1.+.22*(grit-.5)*near;c*=.88+.2*big;
  c*=1.-smoothstep(.62,.85,sN(vS*vec2(.7,1.1)+51.))*.2;                      // worn and patched places
  return mix(c,vec3(.085,.08,.072),(1.-smoothstep(0.,.5,edge+.3*(grit-.5)))*.4);
}
vec3 stream(){
  float n=sN(vS*vec2(5.,8.)),p=sN(vS*vec2(26.,30.)),fw=max(length(fwidth(vS)),.0005);
  vec3 bed=mix(vec3(.15,.143,.13),vec3(.25,.238,.215),mix(.5,p,1.-smoothstep(.008,.04,fw))*.7+n*.3);
  float w=sN(vS*vec2(3.,8.)-vec2(uT*1.5,0.))+.5*sN(vS*vec2(8.,17.)-vec2(uT*2.6,3.));
  return mix(bed*vec3(.42,.52,.52)+vec3(.16,.19,.20)*smoothstep(.95,1.25,w),bed,uDry);
}
`;

export function createJeonju({ THREE }, scene) {
  const G = () => globalThis.__game;
  const uFill = { value: new THREE.Color(0) }, uGlow = { value: 0 }, uDry = { value: 0 }, uT = { value: 0 }, LINES = [TAEJO, EUNHAENG].map(l => rows(l, STEP)), REACH = SHOW + 320;
  let finish = null, mesh = null, job = null, built = null, listed = [], shown = false, dead = false, lamp = null, away = 0, wait = 0, maxMs = 0;

  function material() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, envMapIntensity: .25, polygonOffset: true, polygonOffsetFactor: -2.2, polygonOffsetUnits: -6 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uFill, uGlow, uDry, uT });
      s.vertexShader = HEAD_V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG*.001;vS=uv;vSW=position;');
      s.fragmentShader = HEAD_F + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float sK=floor(vG.x+.5);
if(sK<.5)diffuseColor.rgb=paving();
else if(sK>5.5)diffuseColor.rgb=stream();
else if(sK>4.5)diffuseColor.rgb*=.55+.9*sN(vec2(vSW.x+vSW.z,vSW.y+vSW.z*.7)*38.);
else diffuseColor.rgb*=.86+.24*sN(vSW.xz*31.+vSW.y*43.);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(sK<.5){float side=exp(-(vS.y+vG.y)*.45)+exp(-(vG.z-vS.y)*.45);
  totalEmissiveRadiance+=uFill*min(diffuseColor.rgb/.17,vec3(1.3))+uGlow*diffuseColor.rgb*(vec3(.30,.25,.19)+vec3(.60,.42,.22)*side*(.45+.8*sN(vS*vec2(.16,.1)+3.)));
}else totalEmissiveRadiance+=diffuseColor.rgb*uGlow*vec3(.34,.27,.18);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(sK>5.5)roughnessFactor=mix(.12,.95,uDry);');
    };
    m.customProgramCacheKey = () => 'jeonju-streets-1';
    return m;
  }

  function* build() {
    const g = G(), st = g.streamer, coll = st.collider, B = [], main = [], side = [], o = newPart(), solids = [];
    for (const [tx, tz] of TILES) {
      if (!st.isChunkLoaded?.(tx, tz) || !coll.hasRoad?.(tx, tz)) return null;
      for (const b of coll.byChunk?.get(tx + ',' + tz) || []) if (isBldg(b)) B.push(b);
      for (const w of st.roadsOfChunk(tx, tz, true) || []) if (w.pts) for (let k = 1; k < w.pts.length; k++) (w.c < 4 ? main : side).push([...w.pts[k - 1], ...w.pts[k], w.w / 2]);
      yield;
    }
    if (coll.warmAt) for (const R of LINES) for (let i = 0; i < R.length; i += 14) { if (coll.warmAt(R[i][0], R[i][1], 1) === false) return null; yield; }
    const dist = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
    const drive = (x, z) => { let m = 9; for (const w of main) if (Math.abs(w[0] - x) < 260) m = Math.min(m, dist(x, z, w) - w[4] - 3.2); return m; };
    const inB = (x, z) => B.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts));
    const top = (x, z) => { const h = g.heightAt(x, z), t = coll.roadAt(x, z, h + .6); return Math.max(h, t > h - .2 ? t : h); };
    const stats = { paved: 0, channel: 0, at: 0, planters: 0, benches: 0, rails: 0 };
    // is a lane coming in on this side (sd) of the row?
    const mouth = (r, sd, d) => { const x = r[0] - r[3] * d * sd, z = r[1] + r[2] * d * sd; return side.some(w => { if (dist(x, z, w) > w[4] + .7) return false; const l = Math.hypot(w[2] - w[0], w[3] - w[1]) || 1; return Math.abs((w[2] - w[0]) * r[2] + (w[3] - w[1]) * r[3]) / l < .8; }); };
    for (const [li, R] of LINES.entries()) {
      const lim = LIM[li], E = [[], []], n = R.length, w = COLS + 1;
      for (let i = 0; i < n; i++) {
        const [x, z, ux, uz] = R[i];
        for (const s of [0, 1]) { const sd = s ? 1 : -1; let e = lim; for (let d = .6; d < lim; d += .4) if (inB(x - uz * d * sd, z + ux * d * sd)) { e = Math.max(0, d - .5); break; }
          const Y = []; for (let d = 2.4; d < e + .15; d += .15) { Y.push(top(x - uz * d * sd, z + ux * d * sd)); if (Math.max(...Y.slice(-4)) - Y.at(-1) > .07) { e = d - .2; break; } }
          E[s].push(e); }
        yield;
      }
      const L = smooth(E[0], 1), Rr = smooth(E[1], 1), P = new Float32Array(n * w * 2), D = new Float32Array(n * w), id = new Int32Array(n * w), kerb = [2.4, 2.4];
      for (let i = 0; i < n; i++) {
        const [x, z, ux, uz, s] = R[i], e = [L[i], Rr[i]], ds = [-e[0], 0, 0, 0, 0, 0, e[1]];
        for (const q of [0, 1]) {
          const sd = q ? 1 : -1, y = d => top(x - uz * d * sd, z + ux * d * sd); let y0 = y(1.2);
          for (let d = 1.35; d < e[q]; d += .15) { const y1 = y(d); if (y1 - y0 > .06) { kerb[q] = d - .07; break; } y0 = y1; }
          const k = Math.min(kerb[q], e[q] - .2); ds[q ? 4 : 2] = sd * Math.max(0, k - .15); ds[q ? 5 : 1] = sd * Math.max(0, k + .09);
        }
        // Eunhaeng-ro stops where Taejo-ro's stone begins
        const own = (px, pz) => li ? lineDist(TAEJO, px, pz) - LIM[0] + .25 : 9;
        ds.forEach((d, k) => { const j = i * w + k, px = x - uz * d, pz = z + ux * d; P[j * 2] = px; P[j * 2 + 1] = pz; D[j] = Math.min(9, drive(px, pz), own(px, pz)); id[j] = vert(o, px, top(px, pz) + LIFT, pz, 0, 1, 0, [1, 1, 1], s, d, [0, e[0], e[1], D[j]], NOL); });
        yield;
      }
      // corners of a cell go up where the drawn ground still comes through, 12 cm at most
      const up = new Float32Array(n * w);
      for (let i = 0; i + 1 < n; i++) {
        for (let k = 0; k < COLS; k++) {
          const q = [i * w + k, i * w + k + 1, (i + 1) * w + k, (i + 1) * w + k + 1], Y = q.map(j => o.P[id[j] * 3 + 1]);
          for (const [u, v] of [[.5, 0], [.5, .5], [0, .5], [.25, .5], [.75, .5]]) {
            const f = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], at = c => q.reduce((m, j, e) => m + P[j * 2 + c] * f[e], 0), low = top(at(0), at(1)) + .018 - q.reduce((m, _, e) => m + Y[e] * f[e], 0);
            if (low > 0) q.forEach((j, e) => { if (f[e]) up[j] = Math.max(up[j], Math.min(.12, low)); });
          }
        }
        yield;
      }
      for (let j = 0; j < n * w; j++) o.P[id[j] * 3 + 1] += up[j];
      for (let i = 0; i + 1 < n; i++) { if (L[i] + Rr[i] < 1.2) continue; for (let k = 0; k < COLS; k++) { const c = [i * w + k, i * w + k + 1, (i + 1) * w + k, (i + 1) * w + k + 1]; if (Math.max(...c.map(j => D[j])) > 0) { const [a, b, e, f] = c.map(j => id[j]); o.I.push(a, b, f, a, f, e); } } stats.paved += STEP; }
      yield;
      // the channel on the west side of Eunhaeng-ro: two granite kerbs 12 cm high with the water between them, open where a lane comes in
      if (li) {
        // one straight line at the distance that leaves it whole for longest: inside the edge of the drawn road, clear of lamps and trees
        const F = shaper(o, 0, 0, 0, 0), open = []; let ok = [], CH = 0, best = -1;
        for (const r of R) { open.push(!mouth(r, 1, 2.7)); yield; }
        for (let c = FARTHEST; c > 2; c -= .19) {
          const t = R.map((r, i) => open[i] && Rr[i] > c + .42 && D[i * w + 5] > .8 && !coll.hits?.({ x: r[0] - r[3] * c, z: r[1] + r[2] * c }, .3)), m = t.reduce((a, v, i) => a + (v && t[i + 1] ? 1 : 0), 0);
          if (m > best) { best = m; ok = t; CH = c; } yield;
        }
        const at = (i, d) => { const [x, z, ux, uz] = R[i], px = x - uz * d, pz = z + ux * d; return [px, pz]; };
        stats.at = +CH.toFixed(2);
        for (let i = 0; i < n; i++) if (ok[i]) { let e = i; while (ok[e + 1]) e++; if (e - i < 4) ok.fill(false, i, e + 1); i = e; } // no loose bits shorter than 12 m
        for (let i = 0; i + 1 < n; i++) {
          if (!ok[i] || !ok[i + 1]) continue;
          const ya = top(...at(i, CH)) + LIFT, yb = top(...at(i + 1, CH)) + LIFT, [, , ux, uz, s] = R[i], q = (d, h) => { const [a, b] = [at(i, d), at(i + 1, d)]; return [[a[0], ya + h, a[1]], [b[0], yb + h, b[1]]]; };
          const wall = (d0, h0, d1, h1, nn, kind = 1, col = GRANITE) => { const [a, b] = q(d0, h0), [c, e] = q(d1, h1); F.quad([a, c, e, b], nn, col, kind, kind > 5 ? [[s, 0], [s, .5], [s + STEP, .5], [s + STEP, 0]] : undefined); }, out = [-uz, 0, ux], back = [uz, 0, -ux], T = .12;
          for (const [a, b] of [[CH - .4, CH - .25], [CH + .25, CH + .4]]) { wall(a, -.12, a, T, back); wall(a, T, b, T, [0, 1, 0]); wall(b, T, b, -.12, out); }
          wall(CH - .25, .03, CH + .25, .03, [0, 1, 0], 6);
          stats.channel += STEP; if (!(i % 8)) yield;
        }
      }
      // things along the sides, never in a lane's mouth nor against a door: [row, side, kind]
      for (let i = 4; i < n - 4; i += 4) for (const sd of li ? [-1] : [-1, 1]) {
        const q = hash(i * 3 + li, sd + 5); if (q > .4) continue; yield;
        const e = sd > 0 ? Rr[i] : L[i], d = e - .45; if (d < 2.9) continue;
        const [x, z, ux, uz] = R[i], px = x - uz * d * sd, pz = z + ux * d * sd;
        if (drive(px, pz) < 2 || mouth(R[i], sd, d) || coll.hits?.({ x: px, z: pz }, .95) || LINES[1 - li].some(r => Math.hypot(r[0] - px, r[1] - pz) < 7)) continue;
        const kind = q < .2 ? 'planters' : q < .32 ? 'benches' : stats.rails < 7 ? 'rails' : 'planters'; stats[kind]++;
        const y = Math.min(top(px - ux * .7, pz - uz * .7), top(px + ux * .7, pz + uz * .7)), yaw = Math.atan2(-uz, ux), T = shaper(o, px, y, pz, yaw), h = { planters: .9, benches: .43, rails: 1.72 }[kind], hw = kind === 'rails' ? 1 : .8;
        if (kind === 'planters') planter(T, i); else if (kind === 'benches') bench(T); else rail(T, i);
        solids.push(solid([[-hw, -.32], [hw, -.32], [hw, .32], [-hw, .32]].map(([u, v]) => T.W(u, v)), y + h));
        yield;
      }
    }
    const geo = new THREE.BufferGeometry(), nv = o.P.length / 3, set = (k, A, a, c, norm) => geo.setAttribute(k, new THREE.BufferAttribute(new A(a), c, norm));
    const N8 = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) N8[i * 4 + k] = Math.round(o.N[i * 3 + k] * 127);
    set('position', Float32Array, o.P, 3); yield; set('normal', Int8Array, N8, 4, true); yield; set('uv', Float32Array, o.U, 2); yield;
    set('color', Uint16Array, o.C.map(v => Math.round(Math.max(0, Math.min(1, v)) * 65535)), 3, true); yield; set('aG', Int16Array, o.G.map(v => Math.round(Math.max(-9, Math.min(9, v)) * 1000)), 4); yield;
    geo.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(o.I) : new Uint32Array(o.I), 1)); yield; geo.computeBoundingSphere();
    return { geo, solids, stats: { ...stats, tris: o.I.length / 3, verts: nv } };
  }

  const unlist = () => { const ex = G()?.streamer?.collider?.extra; if (ex) for (const c of listed) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); } listed = []; };
  function show(on) {
    if (on === shown || on && !built) return;
    shown = on; unlist();
    if (!on) { mesh.removeFromParent(); return; }
    if (!mesh) { mesh = new THREE.Mesh(built.geo, finish ||= material()); mesh.name = 'jeonju-streets'; mesh.receiveShadow = true; mesh.onBeforeRender = () => { uT.value = performance.now() / 1000 % 600; }; } else mesh.geometry = built.geo;
    scene.add(mesh); G().streamer.collider.extra.push(...listed = built.solids.slice());
  }
  function release() {
    job = null;
    show(false);
    // dispose() releases GPU state. Drop the mesh as well so its vertex
    // arrays can go away, keeping the shader for a return visit.
    built?.geo.dispose();
    built = mesh = lamp = null;
  }
  function pump() {
    if (dead || !job) return;
    const t0 = performance.now(); let r;
    do r = job.next(); while (!r.done && performance.now() - t0 < 4);
    maxMs = Math.max(maxMs, performance.now() - t0);
    if (!r.done) { nextTurn(pump); return; }
    job = null; built = r.value || null;
    if (built) scene.userData.jeonjuStreets = { ...built.stats, maxMs }; else wait = performance.now() + 1500;
  }
  const tick = setInterval(() => {
    const g = G(), p = g?.st?.pos, sr = g?.streamer;
    if (dead || !p || !sr?.collider?.roadAt || !sr.roadsOfChunk || !g.heightAt) return;
    if (Math.hypot(p.x - MID[0], p.z - MID[1]) > REACH) { show(false); if ((built || job) && ++away > 45) release(); return; }
    away = 0;
    if (!built && !job && performance.now() > wait) { job = build(); nextTurn(pump); }
    show(!!built);
    uDry.value = dry(new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1) ? 1 : 0;
    if (sr.mats?.road?.emissive) uFill.value.copy(sr.mats.road.emissive);
    lamp ||= scene.getObjectByName?.('streetlight-pools') || null; uGlow.value = lamp?.material?.uniforms?.uGlow?.value || 0;
  }, 1000);
  return { get mesh() { return mesh; }, build, dispose() { dead = true; clearInterval(tick); release(); finish?.dispose(); finish = null; } };
}
