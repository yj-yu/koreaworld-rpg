// Citizens over the footbridges of Seoul: up one stair, along the deck and down another. Each way is a walking chain like those of
// the pavements, with a height at every point (`wy`, as the walks on the city walls have it). The bridges and their stairs come
// from data/road-structures.bin (OpenStreetMap through Overture); how many people take a bridge is an estimate.
import { decodeRoadStructures } from '../lib/road-structures.js';
import { piece } from './crosswalk.js';
const { hypot, max, min, abs, floor } = Math;
const JOIN = 3, REACH = 9, LEVEL = 1.3, STEP = 4, SIDE = .45;          // metres: stair to deck, foot to pavement, foot to ground, points on a deck, body to rail
export const DRAW = .35, SHARE = 4;                                     // demand beside a pavement; one in SHARE goes up where the pavement goes on (estimates)

// Records of kind 0 (deck) and 1 (stair) of the file, see public/structs/road-structs.js
export function read(buffer) {
  const v = new DataView(buffer), out = []; for (let k = 0, n = v.getUint32(4, true), o = 8; k < n; k++) {
    const t = v.getUint8(o), w = v.getUint8(o + 1) / 10, m = v.getUint16(o + 2, true); o += 4;
    if (t < 2 && m > 1) out.push({ t, w, P: Array.from({ length: m }, (_, i) => [v.getInt32(o + i * 10, true) / 10, v.getInt32(o + i * 10 + 4, true) / 10, v.getInt16(o + i * 10 + 8, true) / 10]) });
    o += m * 10;
  }
  return out;
}
const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
// where on a line a point lies: [distance, metres from the start]
function along(P, x, z) {
  let best = 1e9, at = 0, s = 0; for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, L = hypot(dx, dz), t = L ? max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))) : 0, d = hypot(ax + dx * t - x, az + dz * t - z);
    if (d < best) { best = d; at = s + L * t; } s += L;
  }
  return [best, at];
}
function between(P, a, b) { // the part of a line from a to b metres, either way, with a point every STEP metres at most
  const corners = [0]; for (let i = 1; i < P.length; i++) corners.push(corners[i - 1] + far(P[i - 1], P[i]));
  const lo = min(a, b), hi = max(a, b), marks = [lo, ...corners.filter(s => s > lo + .05 && s < hi - .05), hi], out = [];
  const at = s => { let i = 1; while (i < P.length - 1 && corners[i] < s) i++; const f = (s - corners[i - 1]) / (corners[i] - corners[i - 1] || 1); return P[i - 1].map((c, k) => c + (P[i][k] - c) * f); };
  marks.forEach((s, i) => { if (i) { const from = marks[i - 1], n = Math.ceil((s - from) / STEP); for (let k = 1; k < n; k++) out.push(at(from + (s - from) * k / n)); } out.push(at(s)); });
  return a <= b ? out : out.reverse();
}
// The ways over each bridge, foot to foot: { P: [[x, z, y]...], w }. The first stair along the deck goes with the last one, the second with the last but one.
export function ways(items) {
  const stairs = items.filter(o => o.t === 1).map(o => { const P = o.P[0][2] >= o.P.at(-1)[2] ? o.P : [...o.P].reverse(); return { w: o.w, P }; }), out = [];          // from the top down
  for (const deck of items) {
    if (deck.t) continue; const on = [], [x, z] = deck.P[0], long = deck.P.reduce((l, p, i) => l + (i && far(p, deck.P[i - 1])), JOIN);
    for (const s of stairs) { if (abs(s.P[0][0] - x) > long || abs(s.P[0][1] - z) > long) continue; const [d, at] = along(deck.P, s.P[0][0], s.P[0][1]); if (d < JOIN && abs(s.P[0][2] - deck.P[0][2]) < 1.5) on.push({ s, at }); }
    on.sort((a, b) => a.at - b.at); const n = on.length; if (n < 2) continue;
    for (let i = 0; i < Math.ceil(n / 2); i++) { const a = on[i], b = n - 1 - i > i ? on[n - 1 - i] : on[0]; const P = [...[...a.s.P].reverse(), ...between(deck.P, a.at, b.at), ...b.s.P].filter((p, k, all) => !k || far(p, all[k - 1]) > .05); if (far(P[0], P.at(-1)) > 6) out.push({ P, w: min(a.s.w, b.s.w, deck.w) }); }
  }
  return out;
}
export async function load(url) { const r = await fetch(url); if (!r.ok) throw Error('road structures ' + r.status); return ways(read(decodeRoadStructures(await r.arrayBuffer()))); }

// Adds the ways of a tile to its chains, and opens the pavement at the foot of every stair in reach, so that people come by there.
// chs: chains of the tile. walk(x, z): height of the pavement or below -1e8. ground(x, z): height of the terrain.
export function addBridges(chs, list, tx, tz, size, walk, ground) {
  const inTile = (x, z, r) => x > tx * size - r && x < (tx + 1) * size + r && z > tz * size - r && z < (tz + 1) * size + r;
  const lies = p => abs(p[2] - ground(p[0], p[1])) < LEVEL;
  for (const w of list) {
    const a = w.P[0], b = w.P.at(-1); if (!inTile(a[0], a[1], 250) && !inTile(b[0], b[1], 250) || !lies(a) || !lies(b)) continue;
    let zn = null, lost = false;
    for (const f of [a, b]) if (inTile(f[0], f[1], 0)) { const k = open(chs, f, walk); if (k) zn = k; else lost = true; }          // a stair away from any pavement: nobody could go on from there
    const p = [], wy = [], u = [0]; let l = 0; w.P.forEach((q, i) => { p.push(q[0], q[1]); wy.push(q[2]); if (i) u.push(l += far(q, w.P[i - 1])); });
    const m = u.findIndex(s => s >= l / 2), x = p[2 * m], z = p[2 * m + 1]; if (lost || floor(x / size) !== tx || floor(z / size) !== tz) continue;
    chs.push({ tx, tz, p, wy, u, l, y0: ground(a[0], a[1]), y1: ground(b[0], b[1]), x, z, c: 6, w: .2, v: DRAW, zn: zn || 'residential', bridge: max(.2, w.w / 2 - SIDE), n0: [], n1: [] });
  }
}
// Cuts the nearest pavement in two beside a foot, unless one of its ends is there already.
function open(chs, f, walk) {
  let c = null, d = REACH, s = 0; for (const o of chs) {
    if (o.wy || o.trail || abs(o.x - f[0]) > o.l + REACH || abs(o.z - f[1]) > o.l + REACH) continue; const p = o.p;
    for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((f[0] - p[i]) * dx + (f[1] - p[i + 1]) * dz) / L2)), e = hypot(p[i] + dx * t - f[0], p[i + 1] + dz * t - f[1]); if (e < d) { d = e; c = o; s = o.u[i >> 1] + (o.u[(i >> 1) + 1] - o.u[i >> 1]) * t; } }
  }
  if (!c) return null; if (s < 4 || c.l - s < 4) return c.zn;
  const rest = { ...c, ...piece(c, s, c.l), n0: [], n1: [] }, y = walk(rest.p[0], rest.p[1]); rest.y0 = y > -1e8 ? y : c.y0 + (c.y1 - c.y0) * s / c.l; delete rest.cut0;
  Object.assign(c, piece(c, 0, s)); c.y1 = rest.y0; delete c.cut1; chs.push(rest); return c.zn;
}
// Is a point still between the rails?
export function onBridge(c, x, z) { const p = c.p; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = max(0, min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (hypot(p[i] + dx * t - x, p[i + 1] + dz * t - z) < c.bridge) return true; } return false; }
// Who comes by the foot of a stair: most walk on along the pavement, nobody with a pram or a trolley goes up.
export const goesUp = a => !a.strl && !a.trl && ((a.hs0 >>> 3) + (a._st || 0)) % SHARE === 0;
// Share of the usual pace on a stair: about .55 m/s of ground going up and .69 going down for somebody who walks 1.25 m/s (Fruin 1971, stairs of 27 to 32 degrees).
export function stairPace(a) {
  const { p, wy } = a.ch, i = a.vi, j = i - a.d; if (a.pts !== p || !(j >= 0 && j < wy.length) || !(i >= 0 && i < wy.length)) return 1;
  const rise = (wy[i] - wy[j]) / (hypot(p[2 * i] - p[2 * j], p[2 * i + 1] - p[2 * j + 1]) || 1); return rise > .2 ? .44 : rise < -.2 ? .55 : 1;
}
