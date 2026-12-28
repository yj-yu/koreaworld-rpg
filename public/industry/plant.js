// One industrial complex while the player is near: its pieces from public/data/industry/<id>.json, their ground, what is solid, and which of them are shown how finely.
import { KINDS, OPEN, LIGHT, AFLOAT } from './shapes.js';
import { MOVERS } from './motion.js';
import { hash } from '../nature/kit.js';
const { hypot, sin, cos, max, min, abs, round, floor } = Math;
export const SEEN = 9000,
  MID = 750,
  FINE = 230,
  SOLID = 380;
/** Pieces of a file: rows [kind, x, z, heading in degrees, sizes ...] */
export const read = rows =>
  rows.map(([kind, x, z, turn, ...a], i) => {
    const [, high, plan] = KINDS[kind],
      [w, l] = plan(a);
    return { kind, x, z, yaw: (turn * Math.PI) / 180, a, h: high(a), w, l, seed: floor(hash(round(x), round(z), i) * 1e6), y: 0, off: false, known: false };
  });
/** Foot of a piece: the drawn water for ships afloat, the highest ground under a dock and the hull in it, else the lowest under the piece */
export function footOf(p, H) {
  if (AFLOAT.has(p.kind) || (p.kind === 'ship' && p.a[4] === 4)) {
    const h = H(p.x, p.z);
    return Number.isFinite(h) ? h : 0;
  }
  const s = sin(p.yaw),
    c = cos(p.yaw),
    up = p.kind === 'dock' || p.kind === 'ship';
  let y = up ? -1e9 : 1e9;
  for (const [u, v] of [
    [0, 0],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
    [0, 1],
    [0, -1],
  ]) {
    const a = u * min(p.w, 120) * 0.45,
      b = v * min(p.l, 300) * 0.45,
      h = H(p.x + c * a + s * b, p.z - s * a + c * b);
    if (Number.isFinite(h)) y = up ? max(y, h) : min(y, h);
  }
  return abs(y) < 1e8 ? y : 0;
}
/** Solid outlines of a piece as the collider takes them */
export function solids(p) {
  const box = (u, v, w, l, top) => {
    const s = sin(p.yaw),
      c = cos(p.yaw),
      P = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => {
        const a = u + (i * w) / 2,
          b = v + (j * l) / 2;
        return [p.x + c * a + s * b, p.z - s * a + c * b];
      });
    return {
      pts: new Float32Array(P.flat()),
      x0: min(...P.map(q => q[0])),
      z0: min(...P.map(q => q[1])),
      x1: max(...P.map(q => q[0])),
      z1: max(...P.map(q => q[1])),
      top,
    };
  };
  if (p.kind === 'goliath') return [-1, 1].map(s => box(s * (p.a[0] / 2 + 2.5), 0, 4, p.l, p.y + 5));
  if (p.kind === 'jib') return [box(0, 0, 11, 11, p.y + p.a[0] * 0.3)];
  return OPEN.has(p.kind) ? [] : [box(0, 0, p.kind === 'ship' ? p.w * 0.94 : p.w, p.kind === 'ship' ? p.l * 0.9 : p.l, p.y + p.h)];
}
/** Which pieces are drawn, and how: nearest first until the triangles are used up; everything keeps its outline as long as it is large enough to see. size(piece, level) -> triangles */
export function choose(pieces, px, pz, cap, size) {
  const L = [];
  let n = 0;
  for (const p of pieces) {
    if (p.off) continue;
    const d = max(1, hypot(p.x - px, p.z - pz) - max(p.w, p.l) * 0.4),
      big = (p.h * 1.6 + min(p.w, p.l)) / d;
    if (d < SEEN && big > 0.012) L.push({ p, d, big, lod: 0, n: size(p, 0) });
  }
  L.sort((a, b) => b.big - a.big);
  let k = 0;
  for (; k < L.length && n + L[k].n <= cap * 0.5; k++) n += L[k].n;
  L.length = k;
  L.sort((a, b) => a.d - b.d);
  for (const [lod, far] of [
    [1, 260],
    [1, MID],
    [2, FINE],
  ])
    for (const e of L) {
      if (e.d > far + min(300, e.p.h) * (lod > 1 ? 0.4 : 1.6)) continue;
      if (e.lod >= lod) continue;
      const m = size(e.p, lod);
      if (n - e.n + m > (far === MID ? cap * 0.8 : cap)) continue;
      n += m - e.n;
      e.n = m;
      e.lod = lod;
    }
  return { list: L, tris: n };
}
/** A light piece is left out where the running game has a building or a road that the plan did not know */
export function clash(p, taken) {
  if (!LIGHT.has(p.kind)) return false;
  const s = sin(p.yaw),
    c = cos(p.yaw);
  for (const u of [-0.4, 0, 0.4])
    for (const v of [-0.45, -0.2, 0, 0.2, 0.45]) {
      const a = u * p.w,
        b = v * p.l;
      if (taken(p.x + c * a + s * b, p.z - s * a + c * b)) return true;
    }
  return false;
}
export const movers = p => MOVERS[p.kind] || 0;
