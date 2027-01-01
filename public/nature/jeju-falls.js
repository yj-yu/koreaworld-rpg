// Running water for Cheonjiyeon, Jeongbang and Cheonjeyeon falls in Seogwipo: a sheet that breaks into threads as it speeds up, foam on the pool, spray at the foot.
//   It hangs before the still water of the three models (scripts/gen-waterfall-seogwipo-*.mjs) and takes its shape from them: one draw call at a place,
//   under 700 triangles, no shadow, only within 420 m and while the model stands. Speed: free fall. ESTIMATED: how the threads part, spray and foam.
import { cropDay } from '../lib/jeju-calendar.js';
import { hash } from './kit.js';
const { hypot, sqrt, max, min, sin, cos, PI } = Math, SEEN = 420;
const jit = (i, j) => hash(i + 200, j + 200, 9) - .5;
/** id: the model; at(u, t): place on the sheet, u -1..1 across, t 0..1 down; h: metres of fall; w: half width; foot: middle of the foam [x, y, z, radius x, radius z];
 *  cols: columns of the sheet, mist: size of the spray and of the unevenness against that of these two (public/waterfalls has smaller ones) */
export const FALLS = [
  { id: 'waterfall-seogwipo-cheonjiyeon', x: -37357, z: 479277, h: 17.6, w: 6, at: (u, t) => { const x = u * 6; return [x * (1 - .05 * t), 17.75 - 17.6 * t, -1.5 - sqrt(max(1, 121 - x * x)) - .05 + sqrt(t) * 1.75]; }, foot: [0, .16, -8.6, 9, 6.4] },
  { id: 'waterfall-seogwipo-jeongbang', x: -35867, z: 479491, h: 22.7, w: 4.6, at: (u, t) => { const x = u * 4.6; return [1 + x * (1 + .1 * t), 23.9 - 22.75 * t, 10.25 + sqrt(t) * 3.35]; }, foot: [1, 1.14, 15.6, 8, 5] },
  {
    // Second fall, Jungmun stream. Match the curved lip and apron of sheet() in
    // scripts/gen-waterfall-seogwipo-cheonjeyeon.mjs, including its terrain fit.
    id: 'waterfall-seogwipo-cheonjeyeon', x: -49574, z: 478888,
    h: 18.1, w: 2.6, cols: 10, mist: .68, foot: [0, .18, -6.6, 4.7, 3.9],
    at(u, t) {
      const x = u * 2.6;
      const z = -1.5 - sqrt(121 - x * x);
      const reach = 1.1 * sqrt(t) + 4 * (1 - (1 - t) ** .8) + .35 * sin(t * 19) * t;
      return [x * (.75 + .5 * t), 18.25 - 18.1 * t, z + reach];
    },
  },
];

// KMA, Jeongbang-dong 1991 to 2020, monthly precipitation in mm.
// https://en.wikipedia.org/wiki/Seogwipo#Climate
// ESTIMATED: use the same station for Jungmun. The perennial stream supplies
// the minimum sheet. Rain changes the density of threads, spray and foam.
const NORMAL = [60.7, 77.9, 130.3, 187, 223.6, 267.6, 275.8, 315.7, 208.8, 100.4, 86.2, 55.6];
export function seasonalFlow(day) {
  const month = (day / 30.44 + 11.5) % 12;
  const i = Math.floor(month);
  const mm = NORMAL[i] + (NORMAL[(i + 1) % 12] - NORMAL[i]) * (month - i);
  return .64 + .36 * sqrt(mm / 315.7);
}

/** aFall: metres across, metres fallen, kind (0 water, 1 spray, 2 foam), edge 0..1 */
export function shape(f) {
  const P = [], N = [], F = [], I = [], put = (p, n, a) => { P.push(...p); N.push(...n); F.push(...a); return P.length / 3 - 1; }, K = f.cols || 14, J = 14, fine = f.mist || 1;
  for (let j = 0; j <= J; j++) for (let i = 0; i <= K; i++) { const u = i / K * 2 - 1, t = (j / J) ** 1.3, p = f.at(u, t); p[2] += (jit(i, 1) * .3 + (j ? jit(i, j) * .18 : 0)) * fine; put(p, [jit(i, 3) * .8, .45, .8], [u * f.w, t * f.h, 0, 1 - Math.abs(u)]); }
  for (let j = 0; j < J; j++) for (let i = 0; i < K; i++) { const a = j * (K + 1) + i, b = a + 1, c = a + K + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const [x, y, z, rx, rz] = f.foot, m = put([x, y, z], [0, 1, 0], [0, 0, 2, 1]); for (let r = 1; r <= 2; r++) for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI, k = r / 2 * (.9 + .2 * hash(i, r, 5)); put([x + sin(a) * rx * k, y, z + cos(a) * rz * k], [0, 1, 0], [sin(a) * rx * k, cos(a) * rz * k, 2, 1 - r / 2]); }
  for (let i = 0; i < 28; i++) { const q = (i + 1) % 28, a = m + 1 + i, b = m + 1 + q; I.push(m, a, b, a, a + 28, b, b, a + 28, b + 28); }
  for (let i = 0; i < 9; i++) { const u = (i / 8 * 2 - 1) * .95, e = f.at(u, 1), s = (1.7 + 1.6 * hash(i, 4, 5)) * fine, h = (2.6 + 3 * hash(i, 5, 5)) * fine, zz = e[2] + .5 + hash(i, 6, 5) * 1.6, o = put([e[0] - s, y - .2, zz], [0, .9, .4], [-1, 0, 1, i / 9]); put([e[0] + s, y - .2, zz], [0, .9, .4], [1, 0, 1, i / 9]); put([e[0] + s, y + h, zz + .5], [0, .9, .4], [1, 1, 1, i / 9]); put([e[0] - s, y + h, zz + .5], [0, .9, .4], [-1, 1, 1, i / 9]); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  return { P, N, F, I };
}
/** The look of falling water, spray and foam. U: uFalT seconds, uFalFill light of the street lamps, uFalFlow how full it runs (1: as in the pictures) */
export function fallMaterial(THREE, U) {
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec4 aFall;\nvarying vec4 vFal;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFal = aFall;');
    s.fragmentShader = `uniform float uFalT;
uniform vec3 uFalFill;
uniform float uFalFlow;
varying vec4 vFal;
float falH(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.3); }
float falN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(falH(i), falH(i + vec2(1., 0.)), f.x), mix(falH(i + vec2(0., 1.)), falH(i + 1.), f.x), f.y); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ float a, l; vec2 q = vFal.xy;
  if (vFal.z < .5) { // water: what left the lip at one moment stays together and is drawn out as it falls
    float drop = sqrt(.204 * max(q.y, 0.) + .02), v = (drop - uFalT) * 5., wob = .22 * sin(q.x * 3. + v) * drop;
    float body = falN(vec2((q.x + wob) * .85 + 3., v * .22)), thread = falN(vec2((q.x + wob) * 3.6, v * .7 + body * 2.)), fine = falN(vec2(q.x * 13., v * 1.7));
    float d = .5 * body + .32 * thread + .18 * fine + (uFalFlow - 1.) * .34, thick = smoothstep(-.03, .07, vFal.w);
    a = smoothstep(.27 + .05 * drop, .56 + .06 * drop, d) * thick * (.95 - .08 * drop); l = .62 + .5 * (.45 * thread + .55 * fine) + .1 * drop;
  } else if (vFal.z < 1.5) { // spray
    float r = length(vec2(q.x, q.y * 1.7 - .62)), n = falN(vec2(q.x * 1.5 + vFal.w * 40., q.y * 2.2 - uFalT * .7)) * .6 + falN(vec2(q.x * 4. - uFalT * .4, q.y * 6. - uFalT * 1.6 + vFal.w * 90.)) * .4;
    a = smoothstep(1., .1, r) * smoothstep(.2, .85, n) * .42 * uFalFlow; l = .95;
  } else { // foam that drifts away from the fall
    float r = 1. - vFal.w, k = r * 7. - uFalT * 1.1, n = falN(q * 1.3 + vec2(0., -uFalT * .55)) * .5 + falN(q * 4.1 + vec2(sin(k) * .3, -uFalT * .9)) * .5;
    a = smoothstep(.38 + .3 * r, .72 + .25 * r, n) * smoothstep(1., .55, r) * .85 * min(1., uFalFlow * 1.4); l = .85;
  }
  diffuseColor = vec4(vec3(.74, .80, .82) * l, a); }`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFalFill;');
  };
  m.customProgramCacheKey = () => 'jeju-falls-2'; return m;
}
export function createJejuFalls(env, scene) {
  const { THREE } = env, U = { uFalT: { value: 0 }, uFalFill: { value: new THREE.Color(0) }, uFalFlow: { value: 1 } }, live = new Map(); let mat = null;
  // The three visibility circles do not intersect. Remember only an index,
  // never a landmark or its scene, and check it after streaming reorders entries.
  let index = -1;
  function build(f) {
    const s = shape(f), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(s.N, 3)); g.setAttribute('aFall', new THREE.Float32BufferAttribute(s.F, 4)); g.setIndex(s.I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat ||= fallMaterial(THREE, U)); m.name = f.id + '-water'; m.matrixAutoUpdate = false; m.renderOrder = 2; m.onBeforeRender = () => { U.uFalT.value = performance.now() / 1000 % 3600; }; scene.add(m); return m;
  }
  return {
    live,
    tick(px, pz, ready, lamp) {
      if (pz < 43e4 && !live.size) return;
      for (const f of FALLS) {
        const dx = f.x - px, dz = f.z - pz;
        let v = live.get(f.id);
        if (dx * dx + dz * dz > (SEEN + 250) ** 2) {
          // Keep the mesh for short turns at the visibility boundary only.
          if (v) {
            v.removeFromParent();
            v.geometry.dispose();
            live.delete(f.id);
          }
          continue;
        }
        const entries = globalThis.__game?.landmarks?.entries;
        if (entries?.[index]?.id !== f.id) index = entries?.findIndex(q => q.id === f.id) ?? -1;
        const e = entries?.[index];
        const o = e?.nearObj;
        const on = !!o?.children.length && o.visible && hypot(e.x - px, e.z - pz) < SEEN;
        if (on && !v) live.set(f.id, v = build(f));
        if (!v) continue;
        v.visible = on;
        if (!on) continue;
        o.updateWorldMatrix(true, false);
        v.matrix.copy(o.matrixWorld);
        v.matrixWorldNeedsUpdate = true;
        const rain = globalThis.__game?.weather?.rain || 0;
        U.uFalFlow.value = seasonalFlow(cropDay()) + .2 * min(1, max(0, rain));
      }
      if (lamp) U.uFalFill.value.copy(lamp).multiplyScalar(.5);
    },
    dispose() { for (const m of live.values()) { m.removeFromParent(); m.geometry.dispose(); } live.clear(); mat?.dispose(); },
  };
}
