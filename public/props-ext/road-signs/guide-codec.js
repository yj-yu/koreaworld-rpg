// Tiles of the direction signs before large junctions outside Seoul (public/data/guide-boards/{gx}_{gz}.json, written by
// scripts/bake-guide-boards.mjs). 16 km squares, the grid of codec.js.
//   n: names [Korean, English]    r: route numbers (n3 national road, p1005 provincial road)
//   b: signs [x, z, heading, half road width, near, far, left, right, route ahead, route left, route right, signed]
// x, z, heading and width as in codec.js. A name or route is its place in the list plus 1, 0 none. near is read at the left
// above the arrow, far at the right. signed: bits 1 ahead, 2 left, 4 right: the names are OpenStreetMap destination tags.
// All other names are estimated in choice. Shared by the bake, the tests and the game. No DOM, no three.
import { TILE, ROUTE } from './codec.js';

const RAD = Math.PI / 180, SPAN = TILE * 10, COLS = 12;

export function encodeGuides(id, signs) {
  const [gx, gz] = id.split('_').map(Number), n = [], r = [], at = new Map();
  const name = p => { if (!p) return 0; const k = p[0] + '|' + p[1]; if (!at.has(k)) at.set(k, n.push(p)); return at.get(k); };
  const route = s => { if (!s) return 0; if (!r.includes(s)) r.push(s); return r.indexOf(s) + 1; };
  const sorted = [...signs].sort((a, b) => a.x - b.x || a.z - b.z || a.ux - b.ux);
  const b = sorted.map(s => [
    Math.round((s.x - gx * TILE) * 10), Math.round((s.z - gz * TILE) * 10), (Math.round(Math.atan2(s.uz, s.ux) / RAD) + 360) % 360, Math.round(s.hw * 10),
    name(s.ahead[0]), name(s.ahead[1]), name(s.left), name(s.right), ...s.routes.map(route), s.signed,
  ]);
  return { n, r, b };
}

const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
// null when the tile is sound, else what is wrong with it
export function guideError(t) {
  if (!Array.isArray(t?.n) || !Array.isArray(t?.r) || !Array.isArray(t?.b)) return 'no rows';
  for (const p of t.n) if (!Array.isArray(p) || p.length !== 2 || !/^[가-힣A-Z0-9 ()]{1,12}$/.test(p[0]) || !/^[A-Z0-9][A-Za-z0-9 .()-]{0,31}$/.test(p[1])) return 'name ' + JSON.stringify(p);
  for (const r of t.r) if (!ROUTE.test(r)) return 'route ' + r;
  for (const b of t.b) {
    const N = t.n.length, R = t.r.length;
    if (!Array.isArray(b) || b.length !== COLS || !int(b[0], 0, SPAN) || !int(b[1], 0, SPAN) || !int(b[2], 0, 359) || !int(b[3], 10, 300) ||
      !b.slice(4, 8).every(v => int(v, 0, N)) || !b.slice(8, 11).every(v => int(v, 0, R)) || !int(b[11], 0, 7)) return 'sign ' + JSON.stringify(b);
    if (!b[6] && !b[7] || (b[5] && !b[4])) return 'sign without a side road ' + JSON.stringify(b);
  }
  return null;
}

// { x, z, ux, uz, hw, ahead: [[ko, en], ...], left, right, routes: [ahead, left, right], signed }
export function decodeGuides(id, t) {
  const bad = guideError(t);
  if (bad) throw Error('Bad guide board tile ' + id + ': ' + bad);
  const [gx, gz] = id.split('_').map(Number), name = i => i ? t.n[i - 1] : null, route = i => i ? t.r[i - 1] : '';
  return t.b.map(b => ({
    x: gx * TILE + b[0] / 10, z: gz * TILE + b[1] / 10, ux: Math.cos(b[2] * RAD), uz: Math.sin(b[2] * RAD), hw: b[3] / 10,
    ahead: [name(b[4]), name(b[5])].filter(Boolean), left: name(b[6]), right: name(b[7]), routes: b.slice(8, 11).map(route), signed: b[11],
  }));
}
