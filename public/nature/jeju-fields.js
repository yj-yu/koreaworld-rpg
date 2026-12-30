// Farmland of Jeju: low walls of loose basalt round every small crooked field, and tangerine groves with ripe fruit from October to January.
//   Drawn only where the ground is farmland (land cover 11, ESA WorldCover) and no road, building or water is in the way. Two instanced meshes, two draw calls,
//   no shadow, at most 1,150 wall pieces (11,500 triangles) and 420 bushes or hedge rows (8,400 triangles), within 210 m of the player.
//   ESTIMATED: the field pattern itself (no open map of the walls), wall height of 0.9 to 1.5 m, which fields are groves (a quarter in the south, few elsewhere).
import { cropDay } from '../lib/jeju-calendar.js';
import { hash } from './kit.js';
import { stones } from '../props/jeju-walls.js';
const { hypot, sin, cos, atan2, PI, floor, ceil, min, max, abs } = Math, W = 1150, T = 420, R = 210, NEAR = 85, U0 = 47, V0 = 33;
const vn = (x, y, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
// field corners: a grid with every knot pushed aside, so walls bend and meet askew; brick order, so that crossings are mostly T shaped
export const knot = (i, j) => { const x = (i + (j & 1) * .5) * U0 + (hash(i, j, 21) - .5) * 17, z = j * V0 + (hash(i, j, 22) - .5) * 12; return [x + 34 * (vn(x / 210, z / 210, 23) - .5), z + 34 * (vn(x / 210, z / 210, 24) - .5)]; };
/** Wall lines round (x, z): [[ax, az, bx, bz], ...] */
export function* lines(x, z, r) { const j0 = floor((z - r - 30) / V0), j1 = ceil((z + r + 30) / V0), i0 = floor((x - r - 50) / U0), i1 = ceil((x + r + 50) / U0); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = knot(i, j), b = knot(i + 1, j), c = j & 1 ? knot(i, j + 1) : knot(i, j + 1); yield [...a, ...b, i, j]; if (hash(i, j, 25) > .22) yield [...a, ...c, i, j]; } }
/** Fruit on the bushes on day d of the year: 0 none, 1 ripe */
export const ripe = d => d > 285 || d < 28 ? 1 : 0;
export const grove = (i, j, south) => hash(i, j, 26) < (south ? .27 : .05);
/** Twelve corners, twenty faces: smooth normals are the corners themselves (the game's three.js build has no icosahedron) */
export function ico() { const t = (1 + Math.sqrt(5)) / 2, l = hypot(1, t); return { p: [-1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0, 0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1].map(v => v / l), i: [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1] }; }
export function createFields(env, scene) {
  const { THREE } = env, fill = { value: new THREE.Color(0) }, fruit = { value: 0 }; let walls = null, bush = null, job = null, lx = 1e9, lz = 1e9, age = 0, dead = 0, frame = null;
  const lit = s => { s.uniforms.uFldFill = fill; s.fragmentShader = 'uniform vec3 uFldFill;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFldFill;'); };
  function build() {
    const box = new THREE.BoxGeometry(1, 1, 1); box.setIndex([...box.index.array].filter((_, i) => i < 18 || i >= 24)); // no underside
    const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = s => { stones(s); lit(s); }; m.customProgramCacheKey = () => 'jeju-fields-wall-1'; walls = new THREE.InstancedMesh(box, m, W);
    const b = new THREE.MeshLambertMaterial(); b.onBeforeCompile = s => {
      lit(s); s.uniforms.uFldFruit = fruit; s.vertexShader = 'varying vec3 vFld, vFldN;\nvarying float vFldRow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vFld = position * sc + fract(instanceMatrix[3].xyz * .37) * 31.; vFldN = normal; vFldRow = step(3., sc.x); }');
      s.fragmentShader = `uniform float uFldFruit;
varying vec3 vFld, vFldN;
varying float vFldRow;
float fldH(vec3 p) { p = fract(p * vec3(.1031, .1130, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float fldN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(fldH(i), fldH(i + e.yxx), f.x), mix(fldH(i + e.xyx), fldH(i + e.yyx), f.x), f.y), mix(mix(fldH(i + e.xxy), fldH(i + e.yxy), f.x), mix(fldH(i + e.xyy), fldH(i + 1.), f.x), f.y), f.z); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ float fw = length(vViewPosition) * .0018, n = fldN(vFld * 2.6), leaf = mix(fldN(vFld * 13.), .5, smoothstep(.04, .14, fw)); vec3 c = mix(vec3(.018, .04, .012), vec3(.085, .15, .035), clamp(.25 + .5 * leaf + .6 * (n - .4) + .22 * vFldN.y, 0., 1.));
  float rim = abs(dot(normalize(vNormal), normalize(vViewPosition))); rim = mix(rim, .5 + .5 * rim, vFldRow); if (rim < .16 + .5 * (.55 * fldN(vFld * 6.) + .45 * fldN(vFld * 15.))) discard; c *= .35 + .75 * smoothstep(.2, .8, rim * .6 + .4 * n + .2 * vFldN.y); // no smooth outline: leaves and gaps at the rim
  vec3 q = vFld * 4.6, k = floor(q), o = vec3(fldH(k), fldH(k + 7.), fldH(k + 13.)) * .5 + .25; float d = length(q - k - o), on = step(.5, fldH(k + 3.)) * uFldFruit; // fruit 8 cm across, a warm haze far off
  c = mix(c, vec3(.78, .21, .012) * (1.15 - 1.4 * d), on * smoothstep(.27, .2, d) * (1. - smoothstep(.05, .12, fw))); c = mix(c, vec3(.62, .18, .015), uFldFruit * .06 * smoothstep(.05, .12, fw));
  diffuseColor.rgb *= c; }`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (length(vViewPosition) < 60.) normal = normalize(normal + 1.1 * (vec3(fldN(vFld * 7.), fldN(vFld * 7. + 9.), fldN(vFld * 7. + 21.)) - .5));'); };
    b.customProgramCacheKey = () => 'jeju-fields-bush-1'; const g = new THREE.BufferGeometry(), I = ico(); g.setAttribute('position', new THREE.Float32BufferAttribute(I.p.map((v, i) => v * (i % 3 === 1 ? 1.25 : 1.3)), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(I.p, 3)); g.setIndex(I.i);
    bush = new THREE.InstancedMesh(g, b, T); for (const [m, n, k] of [[walls, 'jeju-fields', W], [bush, 'jeju-groves', T]]) { m.name = n; m.frustumCulled = false; m.count = 0; m.receiveShadow = true; m.instanceColor = new m.instanceMatrix.constructor(new Float32Array(k * 3).fill(1), 3); scene.add(m); }
  }
  const farm = (x, z) => env.cover(x, z) === 11;
  // works on spare copies and hands them over whole: 1 ms at a time
  function* lay(px, pz) {
    const A = new Float32Array(W * 16), K = new Float32Array(W * 3), B = new Float32Array(T * 16), L = [], G = []; let n = 0, m = 0;
    for (const l of lines(px, pz, R)) { const d = hypot((l[0] + l[2]) / 2 - px, (l[1] + l[3]) / 2 - pz); if (d < R) L.push([d, l]); } L.sort((a, b) => a[0] - b[0]); yield;
    for (const [d, [ax, az, bx, bz, i, j]] of L) {
      const len = hypot(bx - ax, bz - az), step = d < NEAR ? 3.2 : 7, k = max(1, Math.round(len / step)), yaw = atan2(-(bz - az), bx - ax); let y0 = null;
      for (let e = 0; e < k && n < W; e++) {
        const t = (e + .5) / k, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (!farm(x, z) || hash(i * 31 + e, j, 27) < .03 || !env.free(x, z, .7)) continue;
        const s = len / k / 2, ux = (bx - ax) / len, uz = (bz - az) / len, ya = env.H(x - ux * s, z - uz * s), yb = env.H(x + ux * s, z + uz * s), h = 1.02 + .42 * hash(i, j, 28) + .16 * (hash(e, i + j * 9, 29) - .5), o = n * 16, c = cos(yaw), si = sin(yaw), q = 2 * s + .12, sl = (yb - ya) / (2 * s), th = .5 + .14 * hash(e, i, 30);
        A[o] = c * q; A[o + 1] = sl * q; A[o + 2] = -si * q; A[o + 5] = h + .5; A[o + 8] = si * th; A[o + 10] = c * th; A[o + 12] = x; A[o + 13] = (ya + yb) / 2 + (h - .5) / 2; A[o + 14] = z; A[o + 15] = 1; const v = .05 + .025 * hash(i + e, j, 31); K[n * 3] = v; K[n * 3 + 1] = v * .97; K[n * 3 + 2] = v * .95; n++;
      } yield;
    }
    // groves: single bushes near the player, whole rows further out
    const j0 = floor((pz - 150) / V0), j1 = ceil((pz + 150) / V0), i0 = floor((px - 150) / U0), i1 = ceil((px + 150) / U0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (grove(i, j, pz > 468e3)) { const a = knot(i, j), b = knot(i + 1, j), c = knot(i, j + 1), d = hypot((a[0] + b[0]) / 2 - px, (a[1] + c[1]) / 2 - pz); G.push([d, a, b, c, i, j]); } G.sort((a, b) => a[0] - b[0]);
    for (const [d, a, b, c, i, j] of G) { const near = d < 48; for (let r = 0; r < 8 && m < T; r++) for (let e = 0, E = near ? 13 : 1; e < E && m < T; e++) {
      const v = (r + .8) / 8.6, u = near ? (e + 1) / 14 : .5, x = a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, z = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v; if (!farm(x, z) || !env.free(x, z, near ? 1.4 : 2)) continue;
      const s = near ? 1.05 + .4 * hash(i * 13 + e, j * 7 + r, 32) : 1.25, yaw = near ? hash(e, r, 33) * 6 : atan2(-(b[1] - a[1]), b[0] - a[0]), l = near ? s : hypot(b[0] - a[0], b[1] - a[1]) * .47, o = m++ * 16, C = cos(yaw), S = sin(yaw), y = env.H(x, z), sl = near ? 0 : (env.H(x + C * l, z - S * l) - env.H(x - C * l, z + S * l)) / 2; B[o] = C * l; B[o + 1] = sl; B[o + 2] = -S * l; B[o + 5] = s * 1.05; B[o + 8] = S * s; B[o + 10] = C * s; B[o + 12] = x; B[o + 13] = y + s * .75; B[o + 14] = z; B[o + 15] = 1; } yield; }
    for (const [q, M, k] of [[walls, A, n], [bush, B, m]]) { q.instanceMatrix.array.set(M.subarray(0, k * 16)); q.count = k; q.visible = k > 0; q.instanceMatrix.clearUpdateRanges(); q.instanceMatrix.addUpdateRange(0, max(16, k * 16)); q.instanceMatrix.needsUpdate = true; } walls.instanceColor.array.set(K); walls.instanceColor.needsUpdate = true;
  }
  function cancelLayout() {
    if (frame !== null) cancelAnimationFrame(frame);
    job = frame = null;
    if (walls) walls.visible = bush.visible = false;
    lx = 1e9;
  }
  function step(layout) {
    if (layout !== job) return;
    const t0 = performance.now();
    let r;
    do r = layout.next(); while (!r.done && performance.now() - t0 < 1);
    if (r.done) job = frame = null;
    else frame = requestAnimationFrame(() => step(layout));
  }
  return {
    get meshes() { return [walls, bush]; },
    tick(px, pz, ready, lamp) {
      if (dead) return;
      if (pz < 43e4) { cancelLayout(); return; }
      if (lx !== 1e9 && hypot(px - lx, pz - lz) > R) cancelLayout();
      fruit.value = ripe(cropDay());
      if (lamp) fill.value.copy(lamp).multiplyScalar(.5);
      if (job || hypot(px - lx, pz - lz) < 28 && ++age < 40 || !ready({ x: px, z: pz, r: 90 })) return; // ground and roads further out arrive later: look again now and then
      if (!walls) { let any = 0; for (let a = 0; a < 12; a++) any |= farm(px + sin(a * .52) * 120, pz + cos(a * .52) * 120) || farm(px + sin(a * .52) * 50, pz + cos(a * .52) * 50); if (!any) { lx = px; lz = pz; age = 0; return; } build(); }
      lx = px; lz = pz; age = 0; const layout = job = lay(px, pz);
      frame = requestAnimationFrame(() => step(layout));
    },
    dispose() { dead = 1; cancelLayout(); for (const m of [walls, bush]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose(); } },
  };
}
