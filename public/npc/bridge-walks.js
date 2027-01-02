// Citizens over the footbridges of Seoul: up one stair, along the deck and down another. Each way is a walking chain like those of
// the pavements, with a height at every point (`wy`, as the walks on the city walls have it). The bridges and their stairs come
// from data/road-structures.bin (OpenStreetMap through Overture); how many people take a bridge is an estimate.
import { decodeRoadStructures } from '../lib/road-structures.js';
import { piece } from './crosswalk.js';
const { hypot, max, min, abs, floor } = Math;
const JOIN = 3, REACH = 34, LEVEL = 1.3, STEP = 4, SIDE = .45;          // metres: stair to deck, foot to pavement at most, foot to ground, points on a deck, body to rail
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
    on.sort((a, b) => a.at - b.at); const n = on.length;
    // a deck without stairs lies at street level (over the Cheonggyecheon): its two ends are the feet, if they meet the ground (`lies` below)
    if (!n) out.push({ P: between(deck.P, -1.5, long - JOIN + 1.5), w: deck.w });
    if (n < 2) continue;
    for (let i = 0; i < Math.ceil(n / 2); i++) { const a = on[i], b = n - 1 - i > i ? on[n - 1 - i] : on[0]; const P = [...[...a.s.P].reverse(), ...between(deck.P, a.at, b.at), ...b.s.P].filter((p, k, all) => !k || far(p, all[k - 1]) > .05); if (far(P[0], P.at(-1)) > 6) out.push({ P, w: min(a.s.w, b.s.w, deck.w) }); }
  }
  return out;
}
export async function load(url) { const r = await fetch(url); if (!r.ok) throw Error('road structures ' + r.status); return ways(read(decodeRoadStructures(await r.arrayBuffer()))); }

// Adds the ways of a tile to its chains. At the foot of every stair in the tile the pavement opens, so that people come by there; where it lies
// farther off, a path over open ground joins the two. A way whose other foot lies in the next tile gets its path from that tile.
// It hands the slice back before every stair, as the search takes a few tenths of a ms. chs: chains of the tile. walk(x, z): height of the pavement or below -1e8. ground(x, z): height of the terrain. free(x, z, y): true where somebody can walk, false, or the free place [x, z] just beside.
export function* addBridges(chs, list, tx, tz, size, walk, ground, free = () => true) {
  const inTile = (x, z, r) => x > tx * size - r && x < (tx + 1) * size + r && z > tz * size - r && z < (tz + 1) * size + r;
  const lies = p => abs(p[2] - ground(p[0], p[1])) < LEVEL, plain = chs.filter(c => !c.wy && !c.trail), feet = [];
  for (const w of list) {
    const a = w.P[0], b = w.P.at(-1); if (!inTile(a[0], a[1], 250) && !inTile(b[0], b[1], 250) || !lies(a) || !lies(b)) continue;
    let zn = 'residential';
    for (const [f, up] of [[a, w.P[1]], [b, w.P.at(-2)]]) if (inTile(f[0], f[1], 0) && !feet.some(q => far(q, f) < .5)) { feet.push(f); yield; const c = join(chs, plain, f, up, walk, ground, free); if (c) { zn = c.zn; if (c.path) add(c.path, zn, 1); } }
    const m = w.P[w.P.length >> 1]; if (floor(m[0] / size) === tx && floor(m[1] / size) === tz) add(w.P, zn, max(.2, w.w / 2 - SIDE));
  }
  function add(P, zn, half) {
    const p = [], wy = [], u = [0]; let l = 0; P.forEach((q, i) => { p.push(q[0], q[1]); wy.push(q[2]); if (i) u.push(l += far(q, P[i - 1])); });
    const m = u.findIndex(s => s >= l / 2); chs.push({ tx, tz, p, wy, u, l, y0: ground(p[0], p[1]), y1: ground(p.at(-2), p.at(-1)), x: p[2 * m], z: p[2 * m + 1], c: 6, w: .2, v: DRAW, zn, bridge: half, n0: [], n1: [] });
  }
}
// Opens the nearest pavement that somebody can walk to from a foot, unless one of its ends is there already. -> { zn, path } or null
function join(chs, plain, f, up, walk, ground, free) {
  const near = []; for (const c of plain) {
    if (abs(c.x - f[0]) > c.l + REACH || abs(c.z - f[1]) > c.l + REACH) continue; const p = c.p; let d = REACH, s = 0;
    for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((f[0] - p[i]) * dx + (f[1] - p[i + 1]) * dz) / L2)), e = hypot(p[i] + dx * t - f[0], p[i + 1] + dz * t - f[1]); if (e < d) { d = e; s = c.u[i >> 1] + (c.u[(i >> 1) + 1] - c.u[i >> 1]) * t; } }
    if (d < REACH) near.push({ c, d, s });
  }
  near.sort((a, b) => a.d - b.d);
  for (const { c, s: arc } of near.slice(0, 8)) {
    const s = arc < 4 ? 0 : c.l - arc < 4 ? c.l : arc, [x, z] = s ? piece(c, 0, s).p.slice(-2) : c.p, path = around(f, up, x, z, ground, free); if (!path) continue;
    if (s > 0 && s < c.l) {
      const rest = { ...c, ...piece(c, s, c.l), n0: [], n1: [] }, y = walk(x, z); rest.y0 = y > -1e8 ? y : c.y0 + (c.y1 - c.y0) * s / c.l; delete rest.cut0;
      Object.assign(c, piece(c, 0, s)); c.y1 = rest.y0; delete c.cut1; chs.push(rest); plain.push(rest);
    }
    return { zn: c.zn, path: hypot(x - f[0], z - f[1]) > 1 ? path : null };
  }
  return null;
}
// Straight there, or first a few steps ahead from the stair and round its side: the rails and what stands beside a stair are in the way of whoever turns back at once.
function around(f, up, x, z, ground, free) {
  const straight = across(f, x, z, ground, free); if (straight) return straight;
  const l = far(f, up) || 1, ox = (f[0] - up[0]) / l, oz = (f[1] - up[1]) / l;
  for (const [ahead, side] of [[1.5, 0], [1.5, 2.2], [1.5, -2.2], [3, 0], [3, 3], [3, -3]]) {
    let path = across(f, f[0] + ox * ahead, f[1] + oz * ahead, ground, free); if (!path) continue; const end = path.at(-1); if (free(end[0], end[1], end[2]) !== true) continue;
    if (side) { const next = across(end, end[0] - oz * side, end[1] + ox * side, ground, free), stop = next?.at(-1); if (!next || free(stop[0], stop[1], stop[2]) !== true) continue; path = path.concat(next.slice(1)); }
    const last = across(path.at(-1), x, z, ground, free); if (last) return path.concat(last.slice(1));
  }
  return null;
}
// The straight path from a foot to a point: points with their height, or null where a wall, a lane, water or a drop is in the way
function across(f, x, z, ground, free) {
  const L = hypot(x - f[0], z - f[1]), n = Math.ceil(L / .5) || 1, out = [[...f]]; let y = ground(f[0], f[1]); if (abs(y - f[2]) > LEVEL) return null;
  for (let i = 1; i <= n; i++) {
    const px = f[0] + (x - f[0]) * i / n, pz = f[1] + (z - f[1]) * i / n, h = ground(px, pz); if (abs(h - y) > .3) return null;
    y = h; let at = i < n ? free(px, pz, h) : true; if (!at) return null;
    if (at !== true) { // a post or the end of a fence beside the line: a little way round it. What lies across the line stops them.
      const sx = at[0] - px, sz = at[1] - pz, s = hypot(sx, sz); if (s > .7 || abs(sx * (x - f[0]) + sz * (z - f[1])) > .6 * s * L) return null; out.push([...at, ground(...at)]);
    } else if (i === n || i % 4 === 0) out.push([px, pz, h]);
  }
  return out;
}
// Does a way lead on at both ends? A stair with no pavement on the far side would send everybody back.
export function through(c) { return leads(c.n0, c, 4) && leads(c.n1, c, 4); }
const leads = (links, from, deep) => deep > 0 && links.some(l => l[0] !== from && (!l[0].bridge || leads(l[1] ? l[0].n0 : l[0].n1, l[0], deep - 1)));
// Is a point still between the rails?
export function onBridge(c, x, z) { const p = c.p; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = max(0, min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (hypot(p[i] + dx * t - x, p[i + 1] + dz * t - z) < c.bridge) return true; } return false; }
// Who comes by the foot of a stair: most walk on along the pavement, nobody with a pram or a trolley goes up.
// Who has started on a way goes on over it.
export const goesUp = (a, c) => !!a.ch?.bridge || through(c) && !a.strl && !a.trl && ((a.hs0 >>> 3) + (a._st || 0)) % SHARE === 0;
// Share of the usual pace on a stair: about .55 m/s of ground going up and .69 going down for somebody who walks 1.25 m/s (Fruin 1971, stairs of 27 to 32 degrees).
export function stairPace(a) {
  const { p, wy } = a.ch, i = a.vi, j = i - a.d; if (a.pts !== p || !(j >= 0 && j < wy.length) || !(i >= 0 && i < wy.length)) return 1;
  const rise = (wy[i] - wy[j]) / (hypot(p[2 * i] - p[2 * j], p[2 * i + 1] - p[2 * j + 1]) || 1); return rise > .2 ? .44 : rise < -.2 ? .55 : 1;
}
// Who takes the hand rail of a stair: most of the oldest, few of the young, children for their short legs; somebody with a full right hand has none for it
// (people/habits.js). Shares are estimates.
export function takesRail(a) { const age = +a.npc?.age || 40, share = age >= 75 ? 90 : age >= 65 ? 70 : age >= 50 ? 32 : age < 13 ? 45 : 12; return ((a.hs0 >>> 9) + 7) % 100 < share; }
// How far to the right of the middle somebody goes over a bridge, so that people who meet pass each other: close to the rail with a hand on it, else anywhere
// on the right half. Whoever leads others stays in the middle, as those walk beside them.
export const keepRight = (a, share, leads) => leads ? 0 : takesRail(a) ? a.ch.bridge : max(0, a.ch.bridge - .12) * (.95 - .75 * share);
