// Security lights (보안등) for the lanes that have no utility pole. src/street-poles.js puts poles on one side of a lane and leaves them out
//   where a house stands in the way, so whole villa lanes had none and were pitch dark at night.
//   Seoul hangs these lights on utility poles, on slim posts of their own and on buildings. Gangnam-gu counts 6,849, 5,100 and 262
//   of them, on roads under 12 m wide, for 3 to 5 lx (gangnam.go.kr/contents/light/1/view.do?mid=ID02_010907). The head hangs 4 to 5 m
//   up on a pole or post and 2 to 5 m up on a building (koreascience.kr/article/JAKO201030360544932.pdf, table 2).
//   Here a lane gets a post where there is room beside it, on either side, else a bracket on the house wall.
//   Estimates (추정): where each one stands, the spacing (no source found: one about every 32 m, which leaves darker stretches between
//   the pools) and the shapes. They are not surveyed.
//   Drawing: the shared street box pool, +0 draw calls, 24 to 72 triangles a lamp. The light goes to the street light map
//   (app-ext/street-glow.js) with the lights of the utility poles. Loaded by app-ext/road-models.js, out of the main bundle.
import { boxPool } from './box-pool.js';
import { isBldg, pip } from './alley-life.js';
import { onPlaza } from './red-road-line.js';
import { underArcade } from '../markets/namdaemun-line.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

export const HEIGHT = 4.6, DIM = .42; // of the lens over the ground, strength against a street lamp (estimate, as ALLEY_LAMP in props/streetlights.js)
export const GAP = 32, NEAR_POLE = 22, STREET = 18; // metres to the next light of this file, of a utility pole, of a street lamp
const STEP = 2, CELL = 20, HOUSE = 12, MAX = 300, FAR = 130, FAR_LOW = 90, DETAIL = 45;
const STEEL = [.36, .37, .375], HOOD = [.1, .105, .11], BOX = [.25, .27, .26], LENS = [.62, .64, .62];

const segD = (x, z, s) => { const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / (s.dx * s.dx + s.dz * s.dz))); return Math.hypot(x - s.ax - t * s.dx, z - s.az - t * s.dz); };
const grid = () => { const g = new Map(); return { add(x0, z0, x1, z1, v) { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i * 100003 + j, c = g.get(k); if (c) c.push(v); else g.set(k, [v]); } }, at: (x, z) => g.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)) || [] }; };

// roads [{ c, w, bridge, pts }], houses [{ x0, z0, x1, z1, top, pts }], poles and lamps: lit points [x, z]. have: lights already placed.
// Returns have with the new ones [{ x, y, z, dx, dz (towards the lane), wall, h, hx, hz, dim }]. A generator, so that it can take a few frames.
export function* placeSteps({ roads, houses, poles = [], lamps = [], have = [], heightAt, skip = () => false, cx = 0, cz = 0, R = Infinity }) {
  const G = grid(), S = grid(), out = [];
  let n = 0, passed = 0;
  for (const b of houses) { G.add(b.x0, b.z0, b.x1, b.z1, b); if (++n % 200 === 0) yield; }
  for (const r of roads) {
    if (r.c > 7 || !(r.pts?.length > 1)) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], hw = r.w / 2;
      if (Math.hypot(bx - ax, bz - az) < .01) continue;
      S.add(Math.min(ax, bx) - hw - 1, Math.min(az, bz) - hw - 1, Math.max(ax, bx) + hw + 1, Math.max(az, bz) + hw + 1, { ax, az, dx: bx - ax, dz: bz - az, hw, r });
    }
    if (++n % 200 === 0) yield;
  }
  const hit = (x, z) => G.at(x, z).find(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(x, z, b.pts));
  // a light counts when it is close and no house stands between
  const seen = (x, z, X, Z) => { const d = Math.hypot(X - x, Z - z); for (let t = 3; t < d - 1; t += 2) if (hit(x + (X - x) * t / d, z + (Z - z) * t / d)) return false; return true; };
  // Every two metres we ask which light can reach the lane. Keep only
  // nearby sources in the scan, including lights added during this pass.
  const lights = new Map();
  function add(x, z, radius) {
    const key = Math.floor(x / GAP) * 100003 + Math.floor(z / GAP);
    let group = lights.get(key);
    if (!group) lights.set(key, group = []);
    group.push(x, z, radius);
  }
  function lit(x, z) {
    const a = Math.floor(x / GAP), b = Math.floor(z / GAP);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) {
      const group = lights.get(i * 100003 + j);
      if (!group) continue;
      for (let k = 0; k < group.length; k += 3) {
        const X = group[k], Z = group[k + 1], D = group[k + 2], dx = X - x, dz = Z - z;
        if (Math.abs(dx) > D || Math.abs(dz) > D) continue;
        const d = Math.hypot(dx, dz);
        if (d < D && (d < 8 || seen(x, z, X, Z))) return true;
      }
    }
    return false;
  }
  for (const p of poles) add(p.hx ?? p[0], p.hz ?? p[1], NEAR_POLE);
  for (const p of lamps) add(p.hx ?? p[0], p.hz ?? p[1], STREET);
  // Lights from the previous pass can predate their street or utility
  // pole. Retest the lane point, not the bracket jutting out from a wall.
  // Do this before adding neighbours so a row cannot evict itself.
  for (const p of have) { if (!lit(p.qx ?? p.hx, p.qz ?? p.hz)) out.push(p); if (++n % 6 === 0) yield; }
  for (const p of out) add(p.hx, p.hz, GAP);
  for (const r of roads) {
    if (r.c < 4 || r.c > 6 || r.bridge || !(r.pts?.length > 1)) continue;
    const hw = r.w / 2, first = (Math.round(r.pts[0][0] * 7) + Math.round(r.pts[0][1] * 11)) & 1 ? 1 : -1;
    let a = 4;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
      if (L < .01) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      for (; a < L; a += STEP) {
        const qx = ax + ux * a, qz = az + uz * a;
        // The lanes of a whole district out of reach are many points too.
        if (Math.hypot(qx - cx, qz - cz) > R || out.length >= MAX) { if (++passed % 500 === 0) yield; continue; }
        if (++n % 6 === 0) yield;
        if (lit(qx, qz)) continue;
        // how far the first house stands on each side
        const side = [first, -first].map(k => { const nx = -uz * k, nz = ux * k; for (let t = .2; t < HOUSE; t += .2) { const b = hit(qx + nx * t, qz + nz * t); if (b) return { nx, nz, t, b }; } return { nx, nz, t: HOUSE }; });
        if (!side.some(s => s.b)) continue; // a path in a park or a field
        let lamp = null;
        for (const { nx, nz, t } of side) { // a post at the edge of the lane, close to the wall if there is one
          const e = t < hw + 1.4 ? t - .2 : hw + .3, x = qx + nx * e, z = qz + nz * e;
          if (e < hw + .1 || [[.15, 0], [-.15, 0], [0, .15], [0, -.15]].some(([u, v]) => hit(x + u, z + v)) || S.at(x, z).some(s => segD(x, z, s) < s.hw + .05)) continue;
          lamp = { x, z, dx: -nx, dz: -nz, wall: false, out: .95 }; break;
        }
        for (const { nx, nz, t, b } of lamp ? [] : side) { // no room: on the house itself
          if (!b || t < 1 || t > hw + 1.4) continue;
          lamp = { x: qx + nx * t, z: qz + nz * t, dx: -nx, dz: -nz, wall: true, out: .75, top: b.top }; break;
        }
        if (!lamp || skip(lamp.x, lamp.z)) continue;
        lamp.y = heightAt(lamp.x, lamp.z); lamp.hx = lamp.x + lamp.dx * lamp.out; lamp.hz = lamp.z + lamp.dz * lamp.out;
        lamp.h = lamp.wall ? Math.min(HEIGHT, lamp.top - lamp.y - .35) : HEIGHT; lamp.dim = DIM;
        if (!(lamp.h > 2.4)) continue;
        lamp.qx = qx; lamp.qz = qz;
        add(lamp.hx, lamp.hz, GAP);
        out.push(lamp);
      }
      a -= L;
    }
  }
  return out;
}
export const place = o => { const g = placeSteps(o); let r; while (!(r = g.next()).done); return r.value; };

// Boxes [along the lane, up, towards the lane, sx, sy, sz, colour, near only] of one lamp. The first two are all that is seen from afar.
//   A lens brighter than 4 shines by itself (box-surface.js).
export function lampBoxes({ wall, h, out }, glow = 0) {
  const lens = glow > .02 ? [4 + glow * 4, 0, 0] : LENS, head = [0, h + .045, out, .2, .075, .5, HOOD], face = [0, h + .002, out, .16, .014, .42, lens];
  return wall ? [head, face, [0, h + .1, out / 2 - .12, .045, .045, out - .14, STEEL], [0, h + .06, .012, .12, .24, .05, BOX, 1], [0, h - .5, .02, .022, .9, .022, STEEL, 1]]
    : [[0, (h + .1) / 2 - .1, 0, .1, h + .3, .1, STEEL], head, [0, h + .1, out / 2 - .1, .05, .05, out - .1, STEEL], face, [0, 1.5, .08, .13, .3, .1, BOX, 1], [0, .015, 0, .26, .03, .26, STEEL, 1]];
}

export function createLaneLamps({ THREE }, scene) {
  const G = () => globalThis.__game, PM = new Float32Array(MAX * 6 * 16), PC = new Float32Array(MAX * 6 * 3), stats = { lamps: 0, walls: 0, boxes: 0, ms: 0, list: [] };
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1', tiles = new Map();
  let pool = null, dead = false, raf = 0, job = null, list = [], polesNow = null, polesDone = null, streetVersion = -1, at = null, drawn = '', told = null, sent = null;
  scene.userData.laneLamps = stats;

  function start(P) {
    const g = G(), st = g.streamer, coll = st.collider?.byChunk, R = low || g.mobile?.lowSpecActive ? 150 : 220, items = g.streetPoles?.items;
    if (!coll || !items || !g.streetlights) return;
    if (items !== polesNow) { polesNow = items; return; } // the poles are still being placed
    const T = [];
    for (let i = Math.floor((P.x - R) / 500); i <= Math.floor((P.x + R) / 500); i++) for (let j = Math.floor((P.z - R) / 500); j <= Math.floor((P.z + R) / 500); j++) T.push(i + ',' + j);
    // a tile that came back with other houses: start again
    const changed = T.some(k => tiles.has(k) && tiles.get(k) !== coll.get(k)), fresh = T.some(k => !tiles.has(k) && coll.get(k));
    if (changed) { tiles.clear(); list = []; }
    if (!changed && !fresh && polesDone === items && streetVersion === g.streetlights.version && at && Math.hypot(P.x - at.x, P.z - at.z) < 40) return;
    for (const k of tiles.keys()) if (!T.includes(k)) tiles.delete(k);
    for (const k of T) if (coll.get(k)) tiles.set(k, coll.get(k));
    polesDone = items; streetVersion = g.streetlights.version; at = { x: P.x, z: P.z };
    const within = p => Math.hypot(p.x - P.x, p.z - P.z) < R + 60, zones = (g.manifest?.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
    const poles = items.filter(within).map(p => [p.x - Math.cos(p.yaw) * 1.6, p.z + Math.sin(p.yaw) * 1.6]);
    const north = st.korea?.north, houses = [];
    for (const k of T) for (const b of coll.get(k) || []) if (isBldg(b) && b.x1 > P.x - R - 60 && b.x0 < P.x + R + 60 && b.z1 > P.z - R - 60 && b.z0 < P.z + R + 60) houses.push(b);
    job = placeSteps({
      roads: [...st.roadWaysAround(P.x, P.z, R)], houses, poles, lamps: g.streetlights.lamps.map(p => [p.hx, p.hz]), heightAt: g.heightAt, cx: P.x, cz: P.z, R,
      have: list.filter(p => Math.hypot(p.x - P.x, p.z - P.z) < R + 30 && !poles.some(q => Math.hypot(q[0] - p.hx, q[1] - p.hz) < 10)),
      skip: (x, z) => onPlaza(x, z) || underArcade(x, z) || zones.some(p => pip(x, z, p)) || st.rail?.blocked(x, z, g.heightAt(x, z)) || north?.filterProps?.([{ x, z }])?.length === 0,
    });
  }

  function draw(P) {
    const g = G(), glow = Math.round((g.streetlights?.glow || 0) * 10) / 10, k = Math.round(P.x / 10) + ',' + Math.round(P.z / 10) + ',' + glow;
    if (told !== g.streetlights || sent !== list) { told = g.streetlights; sent = list; told?.laneLamps?.(list); drawn = ''; }
    if (k === drawn) return;
    drawn = k;
    const F = low || g.mobile?.lowSpecActive ? FAR_LOW : FAR;
    let n = 0;
    for (const p of list) {
      const d = Math.hypot(p.x - P.x, p.z - P.z);
      if (d > F) continue;
      const B = lampBoxes(p, glow), { dx, dz } = p; // local z is (dx, dz), local x is (dz, -dx)
      for (let i = 0; i < B.length; i++) {
        const [x, y, z, sx, sy, sz, c, close] = B[i];
        if (d > DETAIL && (close || i > 1)) continue;
        PM.set([dz * sx, 0, -dx * sx, 0, 0, sy, 0, 0, dx * sz, 0, dz * sz, 0, p.x + dz * x + dx * z, p.y + y, p.z - dx * x + dz * z, 1], n * 16);
        PC.set(c, n * 3); n++;
      }
    }
    Object.assign(stats, { lamps: list.length, walls: list.filter(p => p.wall).length, boxes: n, list });
    if (n || pool) (pool ||= boxPool(THREE, scene)).set('lane-lamps', PM, PC, n);
  }

  function pump() {
    raf = 0;
    const g = G(), P = g?.st?.pos;
    if (dead || !P || !g.streamer || !g.heightAt) return;
    const t0 = performance.now();
    if (!job && !globalThis.__koopRush) start(P); // in fast flight the lanes are gone before their lamps are placed
    while (job) {
      const r = job.next();
      if (r.done) { job = null; list = r.value; }
      if (performance.now() - t0 > 2) break;
    }
    stats.ms = Math.max(stats.ms, performance.now() - t0);
    if (job) raf = nextTurn(pump); else draw(P);
  }
  const timer = setInterval(() => { if (!raf && !dead && G()?.st) raf = nextTurn(pump); }, 500);
  return { stats, dispose() {
    dead = true; clearInterval(timer); if (raf) dropTurn(raf); told?.laneLamps?.([]);
    if (pool) { pool.clear('lane-lamps'); pool.release(); pool = null; }
    delete scene.userData.laneLamps;
  } };
}
