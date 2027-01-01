// National flags along main roads (가로기) on the days Korea flies them.
//   When: a national day (3.1, 7.17, 8.15, 10.3, 10.9) from the day before to the day itself, and Armed Forces Day (10.1) on the day,
//   as article 9 of the flag regulation of the Prime Minister says (국기의 게양, 관리 및 선양에 관한 규정). Its article 7 keeps street flags down on
//   days of mourning, so there are none on Memorial Day (6.6).
//   Where: the street lights of first class roads (lamp.c 1) in South Korea. Each carries a V shaped holder with two flags.
//   The regulation gives the V an inner angle of 90 degrees at most. The 70 degrees, the flag size (no. 7, 135 x 90 cm), the height of the
//   holder and a flag on every light are estimates: districts choose their own roads. The cloth does not move.
//   Drawing: five boxes a light in the shared street box pool (box-pool.js), whose surface draws the flag. No draw call of its own.
import { boxPool } from './box-pool.js';
import { every } from './season-tick.js';
import { kstMD } from './winter-festa.js';
import { FLAG } from './civic-fronts.js';

export const NATIONAL = ['0301', '0717', '0815', '1003', '1009'], ON_DAY = ['1001'];
export const flagsOut = t => { const md = kstMD(t); return NATIONAL.includes(md) || ON_DAY.includes(md) || NATIONAL.includes(kstMD(t + 864e5)); };

export const W = 1.35, H = .9, ROD = 1.8, LEAN = 35 * Math.PI / 180, FOOT = 4.75, FAR = 260, FAR_LOW = 150, PER = 5;
const MAX = 700, WHITE = [.86, .86, .84], STEEL = [.42, .43, .44];
// Boxes of one light: [x, y, z, yaw, roll, sx, sy, sz, colour]. The arm of the light points along yaw, over the road.
export function lightFlags(l) {
  const s = Math.sin(LEAN), c = Math.cos(LEAN), up = ROD - .03 - H / 2, out = [[l.x, l.y + FOOT, l.z, l.yaw, 0, .3, .12, .1, STEEL]];
  for (const yaw of [l.yaw, l.yaw + Math.PI]) {
    const at = (a, y) => [l.x + Math.cos(yaw) * a, l.y + FOOT + y, l.z - Math.sin(yaw) * a, yaw, -LEAN];
    out.push([...at(.1 + s * ROD / 2, c * ROD / 2), .028, ROD, .028, STEEL]);
    // the cloth hangs square to its rod, the hoist against it
    const w = .02 + W / 2;
    out.push([...at(.1 + s * up + c * w, c * up - s * w), W, H, FLAG, WHITE]);
  }
  return out;
}

export function createStreetFlags({ THREE }, scene) {
  const G = () => globalThis.__game, forced = new URLSearchParams(globalThis.location?.search).get('streetflags');
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), S = new THREE.Vector3();
  let pool = null, PM = null, PC = null, key = '';
  const clear = () => { if (pool) { pool.clear('street-flags'); pool.release(); pool = PM = PC = null; } key = ''; };
  function tick() {
    const g = G(), P = g?.camera?.position, L = g?.streetlights;
    if (!P || !L) return;
    if (!(forced != null ? forced !== '0' : flagsOut(g.news?.now?.() ?? Date.now()))) { if (pool) clear(); return; }
    const R = g.mobile?.lowSpecActive ? FAR_LOW : FAR, next = [L.version, R, Math.round(P.x / 20), Math.round(P.z / 20)].join();
    if (next === key) return;
    key = next;
    PM ||= new Float32Array(MAX * 16); PC ||= new Float32Array(MAX * 3);
    const north = g.streamer?.korea?.north, near = [];
    for (const l of L.lamps) {
      const d = Math.hypot(l.x - P.x, l.z - P.z);
      if (l.c === 1 && !l.tee && d < R && !north?.has?.(l.x, l.z)) near.push([d, l]);
    }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [, l] of near.slice(0, MAX / PER)) for (const [x, y, z, yaw, roll, sx, sy, sz, col] of lightFlags(l)) {
      M.makeRotationY(yaw).multiply(T.makeRotationZ(roll)).setPosition(x, y, z).scale(S.set(sx, sy, sz)).toArray(PM, n * 16);
      PC.set(col, n++ * 3);
    }
    if (n || pool) (pool ||= boxPool(THREE, scene)).set('street-flags', PM, PC, n);
  }
  const stop = every(1000, tick);
  return { dispose() { stop(); clear(); } };
}
