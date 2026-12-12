// [BLDG-B] Regional cyclists beyond the bank paths (out of the bundle; public/traffic-ext/regional.js cyclists() runs it next to cyclists.js):
// - River park paths: the cycle (k 0) and shared (k 2) paths of the riverside parks along the Taehwa, Geumho, Yeongsan and Gapcheon
//   (public/props/river-parks.json, scripts/bake-river-parks.mjs: OSM where mapped, else estimated), ridden on their surface (drawn 0.05 m
//   over the highest ground across them), keeping 0.6 m right of the line.
// - City streets in the cities known for cycling (public bike schemes and cycle lanes in Sejong, Daejeon and Changwon): riders on the
//   regional street graph near the player (classes 2 to 4, not expressways or trunk roads), at the right kerb of the road (half width
//   less 0.7 m), going on at each junction along the straightest street ahead. They do not stop at signals; cars do not see them (the
//   kerb line is outside the car lanes).
// How many: a pool of N (8, low spec 4) generic bikes and riders (the cyclists.js model, its own InstancedMesh, 1 draw call, hidden when
// nobody rides), by daytime (dayRide: none before 06:00, full 07:00 to 19:00, none after 21:00, times the regional pedestrian curve) and
// by place: up to PARK_SHARE of the pool within reach of a park path, and the city's street level (BIKE_CITIES) on its streets. All
// shares are ESTIMATED (no cycling counts in the repo). Riders appear and leave only out of view (ctx.unseen) or beyond 700 m.
import { bikeRiderGeometry } from './cyclists.js';
import { pedDensity } from '../npc/regional-crowd.js';

export const BIKE_CITIES = [
  // [name, lat, lon, full radius m, street level 0..1]
  ['Sejong', 36.4800, 127.2890, 6000, 1.0],
  ['Changwon', 35.2280, 128.6811, 7000, 0.8],
  ['Daejeon', 36.3504, 127.3845, 9000, 0.7],
];
export const CITY_FADE = 3000, PARK_SHARE = 0.75, NEAR = 900, FAR = 700, SPAWN_MIN = 160, SPAWN_MAX = 600;
const hs = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const cellKey = (i, j) => i * 100003 + j;
// daytime window (0..1): 06:00 none, 07:00 full, 19:00 full, 21:00 none
export function dayRide(h) {
  if (!Number.isFinite(h)) return 0;
  h = ((h % 24) + 24) % 24;
  return h < 6 || h >= 21 ? 0 : h < 7 ? h - 6 : h <= 19 ? 1 : 1 - (h - 19) / 2;
}
// street level at a point: the strongest cycling city in reach
export function cityLevel(x, z, O) {
  let best = 0, name = null;
  for (const [n, la, lo, r, lv] of BIKE_CITIES) {
    const d = Math.hypot((lo - O.lon) * O.kx - x, (O.lat - la) * O.kz - z), w = lv * (d <= r ? 1 : Math.max(0, 1 - (d - r) / CITY_FADE));
    if (w > best) { best = w; name = n; }
  }
  return { w: best, name };
}

// parks: river-parks.json; ctx: { THREE, scene, heightAt, unseen, lowSpec, graph: { edges, nodes, edgeBuckets }, origin }
export function createCityCyclists(parks, ctx) {
  const { THREE } = ctx, N = ctx.lowSpec ? 4 : 8;
  const paths = [];
  for (const r of parks?.rivers || []) for (const q of r.paths) {
    if (q.k === 1) continue;
    const p = q.pts, cum = [0]; for (let i = 2; i < p.length; i += 2) cum.push(cum.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
    if (cum.at(-1) < 60) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    paths.push({ river: r.id, p, cum, L: cum.at(-1), hw: (q.w || 3) / 2, box: [x0, x1, z0, z1] });
  }
  let mesh = null;
  const riders = Array.from({ length: N }, (_, i) => ({ i, on: false, kind: '', path: null, e: null, s: 0, dir: 1, v: 5 }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), S0 = new THREE.Vector3(0, 0, 0), UP = new THREE.Vector3(0, 1, 0);
  const stats = { riding: 0, park: 0, street: 0, spawns: 0, city: null, want: 0 };
  // point [x, z, dx, dz] at s on a flat [x, z, ...] line with cumulative lengths
  const at = (p, cum, s) => { let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } const t = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1), a = lo * 2, b = hi * 2; return [p[a] + (p[b] - p[a]) * t, p[a + 1] + (p[b + 1] - p[a + 1]) * t, p[b] - p[a], p[b + 1] - p[a + 1]]; };
  const nearBox = (pa, px, pz, r) => px > pa.box[0] - r && px < pa.box[1] + r && pz > pa.box[2] - r && pz < pa.box[3] + r;
  const okEdge = e => e && e.kr && !e.dead && e.c >= 2 && e.c <= 4 && e.L > 8;
  const G = () => ctx.graph;
  // street edges with a middle 160 to 600 m from the player
  function streetEdges(px, pz) {
    const g = G(); if (!g?.edgeBuckets) return [];
    const out = [], B = 250, i0 = Math.floor(px / B), j0 = Math.floor(pz / B);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (const id of g.edgeBuckets.get(cellKey(i0 + a, j0 + b)) || []) { const e = g.edges[id]; if (okEdge(e)) { const d = Math.hypot(e.mx - px, e.mz - pz); if (d > SPAWN_MIN && d < SPAWN_MAX) out.push(e); } }
    return out;
  }
  function ensureMesh() {
    if (mesh) return mesh;
    mesh = new THREE.InstancedMesh(bikeRiderGeometry(THREE), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 }), N);
    mesh.name = 'regional-cyclists-city'; mesh.castShadow = true; mesh.frustumCulled = false; mesh.count = N;
    for (let i = 0; i < N; i++) { M.compose(P.set(0, -9999, 0), Q.identity(), S0); mesh.setMatrixAt(i, M); mesh.setColorAt(i, new THREE.Color(0.7 + hs(i, 4) * 0.3, 0.7 + hs(i, 6) * 0.3, 0.72 + hs(i, 8) * 0.28)); }
    ctx.scene?.add(mesh);
    return mesh;
  }
  // world pose of a rider: [x, y, z, yaw]
  function pose(r) {
    if (r.kind === 'park') {
      const pa = r.path, [x, z, dx, dz] = at(pa.p, pa.cum, Math.max(0, Math.min(pa.L, r.s))), l = Math.hypot(dx, dz) || 1, fx = dx / l * r.dir, fz = dz / l * r.dir;
      const off = Math.min(0.6, pa.hw * 0.5), ox = x - fz * off, oz = z + fx * off;
      // the path top: 0.05 m over the highest ground across it (river-parks.js), so the wheels sit on it, not in it
      const y = Math.max(ctx.heightAt(x, z), ctx.heightAt(ox, oz), ctx.heightAt(x + fz * pa.hw, z - fx * pa.hw)) + 0.05;
      return [ox, y, oz, Math.atan2(fx, fz)];
    }
    const e = r.e, [x, z, dx, dz] = at(e.pts, e.cumLen, Math.max(0, Math.min(e.L, r.s))), l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l;
    const off = Math.max(1, (e.w || 6) / 2 - 0.7), ox = x - fz * off, oz = z + fx * off;
    return [ox, ctx.heightAt(ox, oz), oz, Math.atan2(fx, fz)];
  }
  function spawnPark(r, px, pz, now) {
    const cand = paths.filter(pa => nearBox(pa, px, pz, SPAWN_MAX));
    for (let k = 0; k < 6 && cand.length; k++) {
      const pa = cand[Math.floor(hs(r.i + now, k) * cand.length)], s = hs(now * 1.3 + r.i, k + 9) * pa.L, [x, z] = at(pa.p, pa.cum, s), d = Math.hypot(x - px, z - pz);
      if (d < SPAWN_MIN || d > SPAWN_MAX || !ctx.unseen(x, z, px, pz)) continue;
      Object.assign(r, { on: true, kind: 'park', path: pa, e: null, s, dir: hs(r.i, now + k) < 0.5 ? 1 : -1, v: 4 + hs(r.i * 7, now) * 2.5 }); stats.spawns++; return true;
    }
    return false;
  }
  function spawnStreet(r, px, pz, now, cand) {
    for (let k = 0; k < 6 && cand.length; k++) {
      const e = cand[Math.floor(hs(r.i * 3 + now, k + 2) * cand.length)], s = hs(now * 0.7 + r.i, k + 5) * e.L, [x, z] = at(e.pts, e.cumLen, s);
      if (!ctx.unseen(x, z, px, pz)) continue;
      Object.assign(r, { on: true, kind: 'street', path: null, e, s, dir: 1, v: 3.8 + hs(r.i * 5, now) * 1.8 }); stats.spawns++; return true;
    }
    return false;
  }
  // on along the straightest street out of the edge's end node (a U-turn only when there is no other way)
  function nextEdge(e) {
    const g = G(), out = (g?.nodes?.[e.v]?.[3] || []).map(id => g.edges[id]).filter(okEdge);
    let best = null, bd = -2, back = null;
    for (const n of out) { if (n.v === e.u) { back = n; continue; } const c = e.dx1 * n.dx0 + e.dz1 * n.dz0; if (c > bd) { bd = c; best = n; } }
    return best || back;
  }
  function update(dt, px, pz, hour, now) {
    const nearPark = paths.some(pa => nearBox(pa, px, pz, NEAR)), C = ctx.origin ? cityLevel(px, pz, ctx.origin) : { w: 0, name: null };
    const day = dayRide(hour) * Math.min(1, pedDensity(hour));
    const share = Math.min(1, (nearPark ? PARK_SHARE : 0) + C.w * 0.75), want = Math.round(N * day * share);
    stats.city = C.name; stats.want = want;
    if (!want && !riders.some(r => r.on)) { if (mesh) mesh.visible = false; stats.riding = stats.park = stats.street = 0; return; }
    ensureMesh(); mesh.visible = true;
    // street riders take the city's part of the pool, the rest goes to the parks
    const streetN = C.w > 0 ? Math.round(want * (C.w * 0.75) / share) : 0;
    let cand = null, riding = 0, park = 0, street = 0;
    for (const r of riders) {
      if (r.on) {
        if (r.kind === 'park') { r.s += r.dir * r.v * dt; if (r.s < 0 || r.s > r.path.L) r.on = false; }
        else { r.s += r.v * dt; while (r.on && r.s > r.e.L) { const n = nextEdge(r.e); if (!n) r.on = false; else { r.s -= r.e.L; r.e = n; } } if (r.on && (r.e.dead || !r.e.kr)) r.on = false; }
        if (r.on) { const [x, , z] = pose(r), d = Math.hypot(x - px, z - pz); if (d > FAR || r.i >= want && ctx.unseen(x, z, px, pz) && d > SPAWN_MIN) r.on = false; }
      }
      if (!r.on && r.i < want) {
        const streetsNow = riders.filter(q => q.on && q.kind === 'street').length;
        if (streetsNow < streetN && (cand ||= streetEdges(px, pz)).length) spawnStreet(r, px, pz, Math.floor(now), cand);
        else if (nearPark) spawnPark(r, px, pz, Math.floor(now));
      }
      if (r.on) { const [x, y, z, yaw] = pose(r); M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S1); riding++; r.kind === 'park' ? park++ : street++; }
      else M.compose(P.set(0, -9999, 0), Q.identity(), S0);
      mesh.setMatrixAt(r.i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
    Object.assign(stats, { riding, park, street });
  }
  function dispose() { if (mesh) { ctx.scene?.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } }
  return { update, dispose, stats, riders, paths, pose };
}
