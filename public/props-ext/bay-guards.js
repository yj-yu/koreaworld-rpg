// Yellow and black foam guards on the front pillars of villas that stand on pillars over their parking (필로티 기둥 모서리 보호대).
//   The wall shader paints the hall behind the opening, with guards on the columns inside. The pillars at the street, where the cars turn
//   in, are real walls and had bare corners. Each corner beside an opening gets a guard from the ground to 1.2 m, as in the painted hall.
//   Where: the openings that facade-relief.js finds in the wall mesh. The openings themselves are estimates of the chunk worker (추정), and
//   so are the guards and their size.
//   Drawing: the shared street box pool, +0 draw calls, one box (12 triangles) a corner, at most MAX, nearest first. Nothing here is solid.
import { boxPool } from './box-pool.js';
import { BAY } from './facade-relief.js';

const MAX = 160, R = 65, R_LOW = 40, KEY = 'bay-guards';
export const GUARD = [.1, 1.2, .1007], PROUD = .014; // the depth is the mark box-surface.js draws the stripes on; metres that a guard stands off both faces
const YELLOW = [.72, .47, .02];

/** Guards [x, ground, z, yaw] beside the openings in B (BAY numbers each) */
export function bayGuards(B) {
  const out = [];
  for (let o = 0; o + BAY <= B.length; o += BAY) {
    const [x0, z0, x1, z1, g0, g1, nx, nz, back] = B.subarray(o, o + BAY), L = Math.hypot(x1 - x0, z1 - z0);
    if (L < 2) continue; // too narrow for a car
    const ux = (x1 - x0) / L, uz = (z1 - z0) / L, yaw = Math.atan2(nx, nz), out1 = back + PROUD - GUARD[2] / 2, along = GUARD[0] / 2 - PROUD;
    for (const [x, z, g, s] of [[x0, z0, g0, -1], [x1, z1, g1, 1]]) out.push([x + ux * along * s + nx * out1, g, z + uz * along * s + nz * out1, yaw]);
  }
  return out;
}

export function createBayGuards({ THREE }, scene, relief) {
  const G = () => globalThis.__game, PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3), M = new THREE.Matrix4(), S = new THREE.Vector3();
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1', tiles = new Map();
  const stats = scene.userData.bayGuards = { guards: 0, ms: 0 };
  let pool = null, key = '';
  const timer = setInterval(() => {
    const P = G()?.st?.pos;
    if (!P) return;
    const r = low || G().mobile?.lowSpecActive ? R_LOW : R, seen = new Set();
    const next = Math.round(P.x / 6) + ',' + Math.round(P.z / 6);
    let fresh = false;
    for (let tx = Math.floor((P.x - r) / 500); tx <= Math.floor((P.x + r) / 500); tx++) for (let tz = Math.floor((P.z - r) / 500); tz <= Math.floor((P.z + r) / 500); tz++) {
      const k = tx + ',' + tz, F = relief.faces(k);
      if (!F?.bays) continue;
      seen.add(k);
      if (tiles.get(k)?.F !== F) { tiles.set(k, { F, list: bayGuards(F.bays) }); fresh = true; }
    }
    for (const k of tiles.keys()) if (!seen.has(k)) { tiles.delete(k); fresh = true; }
    if (!fresh && next === key) return;
    key = next;
    const t0 = performance.now(), near = [];
    for (const t of tiles.values()) for (const q of t.list) { const d = Math.hypot(q[0] - P.x, q[2] - P.z); if (d < r) near.push([d, q]); }
    near.sort((a, b) => a[0] - b[0]);
    const n = Math.min(near.length, MAX);
    for (let i = 0; i < n; i++) {
      const [x, y, z, yaw] = near[i][1];
      M.makeRotationY(yaw).scale(S.set(...GUARD)).setPosition(x, y + GUARD[1] / 2, z).toArray(PM, i * 16);
      PC.set(YELLOW, i * 3);
    }
    if (n || pool) (pool ||= boxPool(THREE, scene)).set(KEY, PM, PC, n);
    stats.guards = n; stats.ms = Math.max(stats.ms, performance.now() - t0);
  }, 700);
  return {
    dispose() {
      clearInterval(timer); tiles.clear();
      if (pool) { pool.clear(KEY); pool.release(); pool = null; }
      delete scene.userData.bayGuards;
    },
  };
}
