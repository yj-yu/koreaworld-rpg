// The tall fan palms (Washingtonia) that line the roads of the Jungmun resort in Seogwipo and the forecourt of Jeju airport. One instanced mesh, one draw call,
//   no shadow, at most 80 palms of about 250 triangles, only while the player is within 1 km of one of the places.
// They stand along the game's own roads (class 3 and wider); regional-trees.js keeps the usual street trees out of the same places.
//   ESTIMATED: which stretch has palms today, spacing of 14 m, heights of 8 to 13 m.
import { cullToView } from '../props-ext/view-cull.js';
import { hash } from './kit.js';
import { PALMS, palmy } from './jeju-places.js';
const { hypot, sin, cos, PI, min, max, floor } = Math, MAXN = 80, STEP = 14, REACH = 420;
/** One palm 1 m high at the crown's foot is stretched in y only up to there: aPalm 1 marks the crown, which keeps its size */
export function shape() {
  const P = [], N = [], C = [], A = [], I = [], v = (p, n, c, a) => { P.push(...p); N.push(...n); C.push(...c.map(q => q ** 2.2)); A.push(a); return P.length / 3 - 1; };
  const S = 7, R = [[0, .34], [.04, .24], [.5, .17], [1, .15]]; for (const [y, r] of R) for (let i = 0; i <= S; i++) { const a = i / S * 2 * PI, k = y ? .43 + .06 * (i & 1) : .3; v([cos(a) * r, y, sin(a) * r], [cos(a), 0, sin(a)], [k, k * .88, k * .75], 0); }
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + S + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  // the skirt of dead leaves under the crown
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + .2, l = 1.3 + .9 * hash(i, 1, 3), k = .42 + .14 * hash(i, 2, 3), c = [k, k * .8, k * .55], n = [cos(a), .2, sin(a)], w = .34, X = -sin(a) * w, Z = cos(a) * w, o = v([cos(a) * .16, .1, sin(a) * .16], n, c, 1); v([cos(a) * .55 + X, -l * .7, sin(a) * .55 + Z], n, c, 1); v([cos(a) * .42, -l, sin(a) * .42], n, c.map(q => q * .8), 1); v([cos(a) * .55 - X, -l * .7, sin(a) * .55 - Z], n, c, 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  // fan leaves: a stalk, then blades that part from one point and droop at their tips
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, up = 1.15 - i / 17 * 1.75, L = 1 + .3 * hash(i, 3, 3), f = [cos(a) * cos(up), sin(up), sin(a) * cos(up)], s = [-sin(a), 0, cos(a)], u = [-cos(a) * sin(up), cos(up), -sin(a) * sin(up)], at = (d, e, h) => [f[0] * d + s[0] * e + u[0] * h, .15 + f[1] * d + h * u[1] + s[1] * e, f[2] * d + s[2] * e + u[2] * h], k = .8 + .35 * hash(i, 4, 3) - .012 * i, g = [.38 * k, .47 * k, .22 * k], n = [u[0] * .6, .8, u[2] * .6];
    const p = v(at(.1, 0, 0), n, g.map(q => q * .55), 1), q = v(at(L * .95, 0, .02), n, g.map(q => q * .7), 1); I.push(p, q, v(at(L * .9, .035, -.02), n, g, 1));
    for (let b = 0; b < 5; b++) { const t = (b - 2) * .52, r = L * (1.05 - .09 * (b - 2) ** 2), m = v(at(L * .95 + cos(t) * r * .62, sin(t - .2) * r * .66, -.03), n, g.map(q => q * 1.05), 1), o = v(at(L * .95 + cos(t) * r * .62, sin(t + .2) * r * .66, .05), n, g.map(q => q * .9), 1), e = at(L * .95 + cos(t) * r, sin(t) * r, 0); e[1] -= .28 * L + .12 * (i / 17); I.push(q, m, o, m, v(e, n, g.map(q => q * 1.25), 1), o); }
  }
  return { P, N, C, A, I };
}
/** Places along a way: every 14 m on both pavements */
export function along(w, out = []) { const o = w.w / 2 + 1.35; let left = STEP / 2; for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (; left < l; left += STEP) for (const e of [-1, 1]) out.push([a[0] + ux * left - uz * e * o, a[1] + uz * left + ux * e * o]); left -= l; } return out; }
export function createPalms(env, scene) {
  const { THREE } = env, U = { uPlmT: { value: 0 }, uPlmFill: { value: new THREE.Color(0) } }; let mesh = null, lx = 1e9, lz = 1e9, seen = 0, wait = 0;
  let view;
  function build() {
    const s = shape(), g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', s.P, 3], ['normal', s.N, 3], ['color', s.C, 3], ['aPalm', s.A, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(s.I);
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = q => {
      Object.assign(q.uniforms, U); q.vertexShader = 'uniform float uPlmT;\nattribute float aPalm;\n' + q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
{ float ph = uPlmT * 1.1 + instanceMatrix[3].x * .7 + instanceMatrix[3].z, tall = length(instanceMatrix[1].xyz); // the crown keeps its shape on a trunk of any height
  if (aPalm > .5) { transformed.y = 1. + transformed.y / tall; transformed.x += .05 * sin(ph * 2.3 + position.z * 2.) * length(position.xz); }
  transformed.x += .11 * sin(ph) * min(transformed.y, 1.) * min(transformed.y, 1.); }`);
      q.fragmentShader = 'uniform vec3 uPlmFill;\n' + q.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uPlmFill;');
    };
    m.customProgramCacheKey = () => 'jeju-palms-1';
    mesh = new THREE.InstancedMesh(g, m, MAXN); mesh.name = 'jeju-palms'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.count = 0; mesh.onBeforeRender = () => { U.uPlmT.value = performance.now() / 1000 % 3600; };
    // Bound the whole sway cycle. The crown keeps its height in metres,
    // while its horizontal reach scales with the trunk and the gust.
    let reach = 0, above = 0;
    for (let i = 0; i < s.A.length; i++) {
      reach = max(reach, hypot(s.P[3 * i], s.P[3 * i + 2]));
      if (s.A[i]) above = max(above, s.P[3 * i + 1]);
    }
    const radius = 1.25 * (1.05 * reach + .11) + .05;
    const rows = mesh.instanceMatrix.array;
    view = cullToView(scene, mesh, {
      count: () => mesh.count, few: 8, recheck: 4,
      boxOf(i, b) {
        const j = i * 16, x = rows[j + 12], y = rows[j + 13], z = rows[j + 14];
        b[0] = x - radius; b[1] = y - .05; b[2] = z - radius;
        b[3] = x + radius; b[4] = y + rows[j + 5] + above + .05; b[5] = z + radius;
      },
    });
  }
  function fill(px, pz) {
    const st = globalThis.__game.streamer, L = []; for (const w of st.roadWaysAround(px, pz, REACH)) if (w.c <= 3 && !w.bridge && w.pts.length > 1) for (const [x, z] of along(w)) { const d = hypot(x - px, z - pz); if (d < REACH && palmy(x, z)) L.push([d, x, z]); }
    L.sort((a, b) => a[0] - b[0]); const A = mesh.instanceMatrix.array; let n = 0; const G = new Set(), col = st.collider, at = { x: 0, z: 0 };
    for (const [, x, z] of L) { if (n >= MAXN) break; const k = floor(x / 9) + ',' + floor(z / 9); at.x = x; at.z = z; if (G.has(k) || env.cover(x, z) === 3 || col.kindAt(x, z) === 1 || col.hits(at, .5) || env.road(x, z, .5)) continue; // on the pavement, so env.free() would say no
      const y = env.H(x, z); if (!Number.isFinite(y)) continue; G.add(k); const q = j => hash(floor(x * 4), floor(z * 4), j), t = q(1) * 2 * PI, s = .95 + .3 * q(2), h = 8 + 5 * q(3) ** 1.3, o = n++ * 16; A.fill(0, o, o + 16); A[o] = cos(t) * s; A[o + 2] = -sin(t) * s; A[o + 5] = h; A[o + 8] = sin(t) * s; A[o + 10] = cos(t) * s; A[o + 12] = x; A[o + 13] = y - .1; A[o + 14] = z; A[o + 15] = 1; }
    view.changed();
    mesh.count = n; mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, max(16, n * 16)); mesh.instanceMatrix.needsUpdate = true; return n;
  }
  return {
    get mesh() { return mesh; },
    tick(px, pz, ready, lamp) {
      if (pz < 43e4 && !mesh) return; if (!PALMS.some(p => hypot(p[0] - px, p[1] - pz) < p[2] + REACH)) { mesh?.removeFromParent(); lx = 1e9; return; }
      if (lamp) U.uPlmFill.value.copy(lamp).multiplyScalar(.3);
      if (hypot(px - lx, pz - lz) < 45 && --wait > 0 || !ready({ x: px, z: pz, r: 60 })) return; // roads further out arrive later: look again now and then
      if (!mesh) build(); lx = px; lz = pz; seen = fill(px, pz); wait = seen ? 24 : 4; scene.add(mesh);
    },
    dispose() { if (mesh) { view.dispose(); mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); } },
  };
}
