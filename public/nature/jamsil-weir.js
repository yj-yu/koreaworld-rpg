// Jamsil weir, the low dam across the Han River under the west side of Jamsil Bridge (1986): water sliding over the long fixed crest, the white
//   apron and foam below it, lines of foam drifting on the river, five steel gates between six piers with hoist houses, and the old stepped fishway
//   in the middle of the river. One mesh, one draw call, no shadow pass, no picture: the water is drawn by the shader.
// Places and lengths are read off satellite pictures by eye: crest 630 m, piers 39.4 m apart. Fishway: slope 1 to 10 with steps, on the north end of the
//   crest (hangang.seoul.go.kr contents/821). ESTIMATES: heights of piers and houses, colours, and the drop. In life the river stands several metres
//   higher above the weir. The game has one water level, so the crest is a low sill of 0.95 m with a smooth back. The newer fishway in the south bank is not built.
import { tint } from './kit.js';
const { hypot, max, min } = Math;
const CREST = .95, PROFILE = [[-10, -.1], [-5, .5], [-1.4, .93], [-.3, CREST], [.5, .84], [1.8, .42], [3.2, .1], [4.4, .05], [9, .045], [17, .04]];
/** A builder on the line A to B: s metres along it, d metres downstream, y above the water. aWeir: kind (0 solid, 1 sheet over the crest, 2 drifting foam,
 *  3 fishway), metres along, metres down the stream or across. Shared with singok-weir.js. */
export function frame(A, B, WY, MID = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]) {
  const LEN = hypot(B[0] - A[0], B[1] - A[1]), U = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN], at = (s, d = 0) => [A[0] + U[0] * s - U[1] * d, A[1] + U[1] * s + U[0] * d]; let L = { P: [], N: [], C: [], K: [], I: [] };
  const put = (s, y, d, n, col, k) => { const [x, z] = at(s, d), { P, N, C, K } = L; P.push(x - MID[0], WY + y, z - MID[1]); N.push(U[0] * n[0] - U[1] * n[2], n[1], U[1] * n[0] + U[0] * n[2]); C.push(...col.map(v => v ** 2.2)); K.push(...k); return P.length / 3 - 1; };
  // faces are given in (s, y, d); s, y, d is left handed, so corners run clockwise seen from outside
  const face = (q, n, col, k = [0, 0, 0]) => { const b = q.map(p => put(p[0], p[1], p[2], n, col, k)); L.I.push(b[0], b[1], b[2], b[0], b[2], b[3]); };
  const box = (s0, s1, y0, y1, d0, d1, col, top = col, under = false) => {
    face([[s0, y0, d1], [s1, y0, d1], [s1, y1, d1], [s0, y1, d1]], [0, 0, 1], col); face([[s1, y0, d0], [s0, y0, d0], [s0, y1, d0], [s1, y1, d0]], [0, 0, -1], col);
    face([[s1, y0, d1], [s1, y0, d0], [s1, y1, d0], [s1, y1, d1]], [1, 0, 0], col); face([[s0, y0, d0], [s0, y0, d1], [s0, y1, d1], [s0, y1, d0]], [-1, 0, 0], col);
    face([[s0, y1, d1], [s1, y1, d1], [s1, y1, d0], [s0, y1, d0]], [0, 1, 0], top); if (under) face([[s0, y0, d0], [s1, y0, d0], [s1, y0, d1], [s0, y0, d1]], [0, -1, 0], col);
  };
  // the sheet of water: a strip of bays, ten corners across. rise(s) lifts it where the drawn water stands higher at a bank
  const sheet = (S, rise = () => 0) => {
    const bays = S.length - 1;
    const R = PROFILE.length, o = L.P.length / 3; for (let i = 0; i <= bays; i++) for (let j = 0; j < R; j++) { const s = S[i], a = PROFILE[max(0, j - 1)], b = PROFILE[min(R - 1, j + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); put(s, PROFILE[j][1] + rise(s), PROFILE[j][0], [0, (b[0] - a[0]) / l, (a[1] - b[1]) / l], [1, 1, 1], [1, s, PROFILE[j][0]]); }
    for (let i = 0; i < bays; i++) for (let j = 0; j + 1 < R; j++) { const a = o + i * R + j, b = a + R; L.I.push(a, a + 1, b, b, a + 1, b + 1); }
  };
  const solid = (s0, s1, d0, d1, top) => { const q = [at(s0, d0), at(s1, d0), at(s1, d1), at(s0, d1)], X = q.map(p => p[0]), Z = q.map(p => p[1]); return { pts: new Float32Array(q.flat()), x0: min(...X), z0: min(...Z), x1: max(...X), z1: max(...Z), top: WY + top }; };
  const F = { LEN, U, MID, at, put, face, box, sheet, solid, reset() { L = { P: [], N: [], C: [], K: [], I: [] }; }, get lists() { return L; }, into(o) { L = o.lists; return F; }, arrays: () => ({ p: new Float32Array(L.P), n: new Float32Array(L.N), c: new Float32Array(L.C), k: new Float32Array(L.K), i: new Uint16Array(L.I) }) };
  return F;
}
export const WY = 3.55, A = [9905, 4532], B = [10230, 5072], SEEN = 1400, LIMIT = 3000;
const F = frame(A, B, WY);
export const { LEN, U, MID, at } = F;
export const PIERS = Array.from({ length: 6 }, (_, i) => -22 - 39.4 * i), HALF = 2.2; // middles of the piers along the crest line, half thickness
const DRIFT = [[9884, 4552], [9879, 4580], [9886, 4606], [9912, 4634], [9942, 4682], [9954, 4722], [9984, 4764], [10008, 4802], [10044, 4832], [10043, 4884], [10045, 4940], [10043, 4982], [10030, 5008], [10062, 5042], [10112, 5066], [10128, 5090], [10120, 5128]];
const CONC = [.66, .65, .61], ROOF = [.80, .80, .77], WALL = [.72, .71, .67], GLASS = [.17, .21, .25], GATE = [.25, .36, .43], RAIL = [.50, .53, .54];

export function shape() {
  const { face, box } = F; F.reset(); const { P, N, C, K, I } = F.lists; F.sheet(Array.from({ length: 33 }, (_, i) => LEN * i / 32));
  // foam that drifts below, a flat ribbon 18 m wide
  let run = 0; const base = P.length / 3;
  DRIFT.forEach(([x, z], i) => {
    const a = DRIFT[max(0, i - 1)], b = DRIFT[min(DRIFT.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); if (i) run += hypot(x - DRIFT[i - 1][0], z - DRIFT[i - 1][1]);
    for (const e of [-1, 1]) { P.push(x - (b[1] - a[1]) / l * 9 * e - MID[0], WY + .03, z + (b[0] - a[0]) / l * 9 * e - MID[1]); N.push(0, 1, 0); C.push(1, 1, 1); K.push(2, run, e); }
  });
  for (let i = 0; i + 1 < DRIFT.length; i++) { const a = base + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  // old fishway: eight steps down the stream between two walls
  const F0 = -17.6, F1 = -2.2, STEPS = 8;
  for (let i = 0; i < STEPS; i++) { const y = CREST + .25 - i * .15, d = -1 + i * 2.1; face([[F0, y, d + 2.1], [F1, y, d + 2.1], [F1, y, d], [F0, y, d]], [0, 1, 0], [1, 1, 1], [3, 1, i]); face([[F0, y - .15, d + 2.1], [F1, y - .15, d + 2.1], [F1, y, d + 2.1], [F0, y, d + 2.1]], [0, 0, 1], [1, 1, 1], [3, 1, i + .5]); }
  box(F0, F1, -.6, CREST + .24, -1.4, -1, CONC); box(F0 - .4, F0, -.6, 1.5, -1.4, 16.4, CONC, tint(CONC, 1.08)); box(F1, F1 + 1.6, -.6, 1.7, -4, 17, CONC, tint(CONC, 1.08));
  // piers, hoist houses, gates and the footbridge between the piers
  PIERS.forEach((s, i) => {
    box(s - HALF, s + HALF, -.8, 4.6, -8, 9, CONC, tint(CONC, 1.05)); for (const d of [-4.2, 2.6]) box(s - 1.5, s + 1.5, 4.6, 12.4, d, d + 1.6, CONC);
    box(s - 4, s + 4, 12.4, 16, -5.2, 5.2, WALL, ROOF, true); box(s - 4.5, s + 4.5, 16, 16.4, -5.7, 5.7, ROOF, ROOF, true);
    for (const e of [-1, 1]) for (const u of [-2.4, 0, 2.4]) { const d = e * 5.23, q = [[s + u - .7, 13.7, d], [s + u + .7, 13.7, d], [s + u + .7, 15, d], [s + u - .7, 15, d]]; face(e > 0 ? q : [q[1], q[0], q[3], q[2]], [0, 0, e], GLASS); }
    if (i === PIERS.length - 1) return;
    const a = PIERS[i + 1] + HALF, b = s - HALF, m = (a + b) / 2;
    box(a, b, -.6, 1.7, -.5, 0, GATE, tint(GATE, 1.15)); for (const y of [.25, .95]) box(a, b, y, y + .16, 0, .42, tint(GATE, .85)); for (let k = -4; k <= 4; k++) box(m + k * 3.8 - .1, m + k * 3.8 + .1, -.6, 1.7, 0, .36, tint(GATE, .92));
    box(a, b, 4.1, 4.6, -6.6, -5.1, RAIL, tint(CONC, .9), true); for (const d of [-6.55, -5.2]) box(a, b, 5.6, 5.68, d, d + .06, RAIL, RAIL, true); for (let k = 0; k <= 9; k++) { const t = a + (b - a) * k / 9; for (const d of [-6.55, -5.2]) box(t - .04, t + .04, 4.6, 5.62, d, d + .06, RAIL); }
  });
  // the last pier meets the north bank, the crest ends in a block at the south
  const n = PIERS.at(-1) - HALF; box(n - 12, n, -.8, 2.6, -2, 1.5, CONC, tint(CONC, 1.05)); box(LEN - .4, LEN + 4, -.8, 2.1, -6, 7, CONC, tint(CONC, 1.05));
  return F.arrays();
}
/** Boxes that stop swimmers and boats: the piers and the gates, as footprints with their top */
export const solids = () => [...PIERS.map(s => [s - HALF, s + HALF, -8, 9, 4.6]), [PIERS.at(-1), PIERS[0], -.5, .4, 1.7], [-17.6, -.6, -1.4, -1, 1.2]].map(q => F.solid(...q));

const HEAD = `uniform float uWeirT; uniform vec3 uWeirFill;
varying vec3 vWeir, vWeirP;
float wh(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
float wn(vec2 p) { vec2 i = floor(p), f = p - i, w = fwidth(p); f = f * f * (3. - 2. * f); float v = mix(mix(wh(i), wh(i + vec2(1., 0.)), f.x), mix(wh(i + vec2(0., 1.)), wh(i + 1.), f.x), f.y); return mix(v, .5, smoothstep(.35, 1.1, max(w.x, w.y))); } // plain grey where a pixel holds more than one cell
`;
const COLOUR = WY => `#include <color_fragment>
if (vWeir.x > .5) {
  float t = uWeirT, s = vWeir.y, d = vWeir.z; vec3 white = vec3(.80, .85, .85); float a = 1.;
  if (vWeir.x < 1.5) {
    float thread = .6 * wn(vec2(s * 1.7, d * .55 - t * 1.7)) + .4 * wn(vec2(s * 5.3, d * 1.3 - t * 3.1)), boil = .55 * wn(vec2(s * .9, d * .9 - t * .6)) + .45 * wn(vec2(s * 2.7 + t * .3, d * 2.3 - t * 1.1));
    float fall = smoothstep(-.5, 1.3, d + (thread - .5) * 2.2), reach = 4. + 4. * wn(vec2(s * .21, t * .11)) + 4. * wn(vec2(s * .9, t * .3 + 7.)), lace = .6 * wn(vec2(s * 7.1 + d * 2., d * 5.7 - t * .7)) + .4 * wn(vec2(s * 17. - d * 5., d * 15. - t));
    vec3 view = normalize(cameraPosition - vWeirP); vec3 deep = mix(vec3(.016, .030, .034), vec3(.075, .105, .13), .06 + .7 * pow(1. - clamp(view.y, 0., 1.), 4.));
    float body = mix(thread, .5 * boil + .5 * lace, smoothstep(1.5, 4., d)); vec3 foam = mix(vec3(.17, .25, .26), white, smoothstep(.12, .72, body));
    diffuseColor.rgb = mix(deep, foam, fall); a = d < 3.4 ? smoothstep(-10., -7., d) : smoothstep(.05, .75, (reach - d) / 7. + .3 + (boil - .5) * .9 + (lace - .5) * 1.5);
  } else if (vWeir.x < 2.5) {
    float big = wn(vec2(s * .045 + t * .01, d * 1.6)), mid = wn(vec2(s * .21, d * 3.4 + t * .05)), fine = .5 * wn(vec2(s * .9, d * 12.)) + .5 * wn(vec2(s * 2.3 + t * .1, d * 29.));
    float line = 1. - abs(d + (mid - .5) * 1.3 + (big - .5) * .8) * 2.2; a = smoothstep(.3, .95, line * .7 + (fine - .5) * 1.5 + (mid - .5) * .8) * smoothstep(.38, .62, big) * .42 * smoothstep(1.4, .3, max(fwidth(d) * 6., fwidth(s) * .5)); diffuseColor.rgb = white * .8;
  } else {
    vec2 p = vWeirP.xz; float f = .5 * wn(p * 2.1 + vec2(t * 1.1, -t * .6)) + .5 * wn(p * 5.3 + vec2(t * 2., -t * 1.2)); diffuseColor.rgb = mix(vec3(.13, .20, .19), white, smoothstep(.36, .86, f + (fract(d) > .4 ? .2 : 0.)));
  }
  diffuseColor.a = a; if (a < .012) discard;
} else {
  float y = vWeirP.y - ${WY.toFixed(2)}, k = wn(vec2(vWeirP.x + vWeirP.z, vWeirP.y * .25) * 1.3); diffuseColor.rgb *= (.84 + .3 * k) * mix(.42, 1., smoothstep(.15, 1.1, y + (k - .5) * .7)); // wet foot, run-off streaks
}`;
export const createWeir = (env, scene) => createDam(env, scene, { name: 'jamsil-weir', WY, MID, shape, solids, seen: SEEN });
export function createDam(env, scene, { name, WY, MID, shape, solids, seen }) {
  const { THREE } = env, BA = THREE.BufferAttribute, uni = { uWeirT: { value: 0 }, uWeirFill: { value: new THREE.Color(0) } }; let mesh = null, coll = null;
  const free = () => {
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; }
    const ex = globalThis.__game?.streamer?.collider?.extra; if (coll && ex) for (const c of coll) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); } coll = null;
  };
  function make() {
    const M = shape(), g = new THREE.BufferGeometry(); for (const [n, a] of [['position', M.p], ['normal', M.n], ['color', M.c], ['aWeir', M.k]]) g.setAttribute(n, new BA(a, 3)); g.setIndex(new BA(M.i, 1)); g.computeBoundingSphere();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni); s.vertexShader = 'attribute vec3 aWeir;\nvarying vec3 vWeir, vWeirP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWeir = aWeir; vWeirP = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = HEAD + s.fragmentShader.replace('#include <color_fragment>', COLOUR(WY)).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uWeirFill;');
    };
    mat.customProgramCacheKey = () => 'dam-' + WY; mesh = new THREE.Mesh(g, mat); mesh.name = name; mesh.position.set(MID[0], 0, MID[1]); mesh.receiveShadow = true; mesh.renderOrder = 2; // after the river, so thin foam lies on water and not on a hole in it
   
    mesh.onBeforeRender = () => { uni.uWeirT.value = performance.now() / 1000 % 1000; }; scene.add(mesh); const ex = globalThis.__game?.streamer?.collider?.extra; if (ex) ex.push(...(coll = solids()));
  }
  return {
    get mesh() { return mesh; },
    /** called twice a second with the player's place; lamp: the light that lies on roads at night */
    tick(x, z, lamp) { const d = hypot(x - MID[0], z - MID[1]); if (d > seen + 200) { free(); return; } if (!mesh && d < seen) make(); if (mesh) { mesh.visible = d < seen; if (lamp) uni.uWeirFill.value.copy(lamp).multiplyScalar(.12); } },
    dispose: free,
  };
}
