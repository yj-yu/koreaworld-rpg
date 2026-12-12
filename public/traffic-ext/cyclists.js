// [BLDG-B] Regional riverside cyclists: a few people riding bikes along the estimated bank paths of the Taehwa river (Ulsan), Geumho
// river (Daegu) and Gapcheon (Daejeon) (public/traffic-ext/bike-paths.json, scripts/bake-regional-bike-paths.mjs). There was no Han river
// cyclist code to reuse; the bike is the player's Ddareungi bike from public/phone/phone.js mkBike (same parts and sizes, this repo),
// merged into one vertex-coloured geometry with a seated rider (simple boxes and cylinders, made here), drawn as one InstancedMesh
// (1 draw call, hidden when nobody rides). How many ride follows the hour like regional pedestrians (public/npc/regional-crowd.js
// pedDensity: evening and lunch peaks, nobody in the small hours). Riders keep to the right of the path, 4 to 6.5 m/s, and are
// placed and taken away only out of view (ctx.unseen) or more than 700 m from the player.
import { pedDensity } from '../npc/regional-crowd.js';

const NEAR = 900, FAR = 700, SPAWN_MIN = 160, SPAWN_MAX = 600;
const hs = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// one geometry: bike (phone.js mkBike sizes, forward +z) and a rider seated on it
export function bikeRiderGeometry(THREE) {
  const parts = [], V = (a, b, c) => new THREE.Vector3(a, b, c);
  const add = (g, col, m) => { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(g); };
  const M = (p, q) => new THREE.Matrix4().compose(p, q || new THREE.Quaternion(), V(1, 1, 1));
  const seg = (a, b, col, r = 0.026) => { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); add(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6), col, M(a.clone().add(b).multiplyScalar(0.5), q)); };
  const box = (w, h, d, x, y, z, col) => add(new THREE.BoxGeometry(w, h, d), col, M(V(x, y, z)));
  // a generic bike: dark grey frame, no front basket (the green frame and white basket read as a city's public bike; gpu-a shots-1212-y 3)
  const gr = [0.26, 0.27, 0.3], bk = [0.12, 0.16, 0.22], skin = [0.86, 0.68, 0.55], shirt = [0.92, 0.92, 0.9], pants = [0.2, 0.22, 0.28];
  for (const z of [-0.52, 0.52]) add(new THREE.TorusGeometry(0.31, 0.035, 6, 16), bk, M(V(0, 0.34, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2)));
  seg(V(0, 0.34, -0.52), V(0, 0.3, 0), gr); seg(V(0, 0.3, 0), V(0, 0.84, -0.14), gr); seg(V(0, 0.34, -0.52), V(0, 0.8, -0.12), gr);
  seg(V(0, 0.3, 0), V(0, 0.76, 0.4), gr); seg(V(0, 0.34, 0.52), V(0, 0.98, 0.38), bk, 0.022); seg(V(-0.26, 0.98, 0.36), V(0.26, 0.98, 0.36), bk, 0.018);
  box(0.17, 0.06, 0.27, 0, 0.87, -0.15, bk);
  // rider: hips on the saddle, torso leaning to the bars, arms to the grips, legs to the pedals
  box(0.3, 0.16, 0.24, 0, 0.98, -0.14, pants);
  seg(V(0, 1.02, -0.16), V(0, 1.46, 0.02), shirt, 0.15);
  add(new THREE.SphereGeometry(0.11, 8, 6), skin, M(V(0, 1.62, 0.08)));
  for (const s of [-1, 1]) {
    seg(V(0.17 * s, 1.4, 0.0), V(0.24 * s, 0.99, 0.35), shirt, 0.04);
    seg(V(0.1 * s, 0.98, -0.1), V(0.11 * s, 0.62, 0.12), pants, 0.055); seg(V(0.11 * s, 0.62, 0.12), V(0.1 * s, 0.28, 0.02), pants, 0.045);
  }
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3));
  G.computeBoundingSphere();
  return G;
}

// data: bike-paths.json; ctx: { THREE, scene, heightAt(x, z), unseen(x, z, px, pz), lowSpec }
export function createCyclists(data, ctx) {
  const { THREE } = ctx, N = ctx.lowSpec ? 4 : 8;
  const paths = [];
  for (const r of data?.rivers || []) for (const p of r.paths) {
    const cum = [0]; for (let i = 2; i < p.length; i += 2) cum.push(cum.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    paths.push({ river: r.id, p, cum, L: cum.at(-1), box: [x0, x1, z0, z1] });
  }
  let mesh = null;
  const riders = Array.from({ length: N }, (_, i) => ({ i, on: false, path: null, s: 0, dir: 1, v: 5 }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), S0 = new THREE.Vector3(0, 0, 0), UP = new THREE.Vector3(0, 1, 0);
  const stats = { riding: 0, near: 0, spawns: 0 };
  const at = (pa, s) => { const c = pa.cum; let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; } const t = (s - c[lo]) / ((c[hi] - c[lo]) || 1), p = pa.p, a = lo * 2, b = hi * 2; return [p[a] + (p[b] - p[a]) * t, p[a + 1] + (p[b + 1] - p[a + 1]) * t, p[b] - p[a], p[b + 1] - p[a + 1]]; };
  const near = (pa, px, pz, r) => px > pa.box[0] - r && px < pa.box[1] + r && pz > pa.box[2] - r && pz < pa.box[3] + r;
  function ensureMesh() {
    if (mesh) return mesh;
    mesh = new THREE.InstancedMesh(bikeRiderGeometry(THREE), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 }), N);
    mesh.name = 'regional-cyclists'; mesh.castShadow = true; mesh.frustumCulled = false; mesh.count = N;
    for (let i = 0; i < N; i++) { M.compose(P.set(0, -9999, 0), Q.identity(), S0); mesh.setMatrixAt(i, M); const t = 0.72 + hs(i, 3) * 0.28; mesh.setColorAt(i, new THREE.Color(t, 0.75 + hs(i, 5) * 0.25, 0.7 + hs(i, 7) * 0.3)); }
    ctx.scene?.add(mesh);
    return mesh;
  }
  function spawn(r, px, pz, now) {
    const cand = paths.filter(pa => near(pa, px, pz, SPAWN_MAX));
    // a place spread over the candidate paths by length (the bank paths are split where the river fills the bank; picking a path
    // first would crowd riders onto the short pieces)
    const tot = cand.reduce((t, pa) => t + pa.L, 0);
    for (let k = 0; k < 6 && cand.length; k++) {
      let u = hs(r.i + now, k) * tot, pa = cand[0];
      for (const c of cand) { pa = c; if (u < c.L) break; u -= c.L; }
      const s = Math.min(pa.L, u), [x, z] = at(pa, s), d = Math.hypot(x - px, z - pz);
      if (d < SPAWN_MIN || d > SPAWN_MAX || !ctx.unseen(x, z, px, pz)) continue;
      Object.assign(r, { on: true, path: pa, s, dir: hs(r.i, now + k) < 0.5 ? 1 : -1, v: 4 + hs(r.i * 7, now) * 2.5 }); stats.spawns++; return true;
    }
    return false;
  }
  function update(dt, px, pz, hour, now) {
    const nearPaths = paths.some(pa => near(pa, px, pz, NEAR));
    stats.near = nearPaths ? 1 : 0;
    if (!nearPaths && !riders.some(r => r.on)) { if (mesh) mesh.visible = false; stats.riding = 0; return; }
    ensureMesh(); mesh.visible = true;
    const want = Math.round(N * Math.min(1, pedDensity(hour)));
    let riding = 0;
    for (const r of riders) {
      if (r.on) {
        r.s += r.dir * r.v * dt;
        const [x, z] = at(r.path, Math.max(0, Math.min(r.path.L, r.s))), d = Math.hypot(x - px, z - pz);
        const end = r.s < 0 || r.s > r.path.L;
        if (end || d > FAR || r.i >= want && ctx.unseen(x, z, px, pz) && d > SPAWN_MIN) r.on = false;
      }
      if (!r.on && r.i < want && nearPaths) spawn(r, px, pz, Math.floor(now));
      if (r.on) {
        // keep right: 0.9 m to the right of the travel direction
        const [x, z, dx, dz] = at(r.path, r.s), l = Math.hypot(dx, dz) || 1, fx = dx / l * r.dir, fz = dz / l * r.dir, ox = x - fz * 0.9, oz = z + fx * 0.9;
        M.compose(P.set(ox, ctx.heightAt(ox, oz), oz), Q.setFromAxisAngle(UP, Math.atan2(fx, fz)), S1); riding++;
      } else M.compose(P.set(0, -9999, 0), Q.identity(), S0);
      mesh.setMatrixAt(r.i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
    stats.riding = riding;
  }
  function dispose() { if (mesh) { ctx.scene?.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } }
  return { update, dispose, stats, riders, paths };
}
