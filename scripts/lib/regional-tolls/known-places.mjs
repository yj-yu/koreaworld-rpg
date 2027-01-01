// What the game already knows about a plaza: the booth clusters of data/korea-highway.json and names on stops and signs near by.
import { readFileSync, readdirSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

const { abs, hypot, cos, sin } = Math;
const SAME = 150, NAMED = 1200;
const VAGUE = new Set(['공단', '읍내', '중앙']); // districts of many cities, no name for a junction

// The mapped cluster a surveyed plaza replaces: the nearest one on the same road. -1 without one.
export function mapped(plaza, tolls) {
  let best = -1, bd = SAME;
  tolls.forEach(([, x, z, a], i) => {
    const d = hypot(x - plaza.f.x, z - plaza.f.z);
    if (d < bd && abs(sin(a) * plaza.f.ux + cos(a) * plaza.f.uz) > .8) { bd = d; best = i; }
  });
  return best;
}

const BY_ROAD = /([가-힣]{2,})\s*(톨게이트|요금소|TG|IC|나들목)/;

// Shop signs of the national building tiles, in the layout src/korea-stream.js reads: buildings first, then the signs of the slot.
export function* tileSigns(dir) {
  for (const f of readdirSync(dir).filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
    const [, gx, gz] = f.match(/^m_(-?\d+)_(-?\d+)/).map(Number), m = inflateRawSync(readFileSync(`${dir}/${f}`));
    for (let sl = 0; sl < 1024; sl++) {
      const o0 = m.readUInt32LE(4 + sl * 4), o1 = m.readUInt32LE(8 + sl * 4); if (o1 <= o0 + 2) continue;
      const x = (gx * 32 + (sl & 31)) * 500 - 250, z = (gz * 32 + (sl >> 5)) * 500 - 250;
      let o = o0 + 2; for (let k = m.readUInt16LE(o0); k > 0; k--) { const n = m.readUInt16LE(o) & 15; o += 4 + (n ? n * 4 : 6); }
      for (let k = o < o1 ? m[o++] : 0; k > 0 && o + 6 <= o1; k--) { const l = m[o + 5]; yield [m.toString('utf8', o + 6, o + 6 + l), x + m.readUInt16LE(o) / 64, z + m.readUInt16LE(o + 2) / 64]; o += 6 + l; }
    }
  }
}
function* stopNames(dir) {
  for (const f of readdirSync(dir).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f)).sort()) for (const s of JSON.parse(readFileSync(`${dir}/${f}`))) if (s[4]) yield [s[4], s[0] / 10, s[1] / 10];
}
// [[name, x, z, kind]] of what is named after a toll plaza (kind 0) or a junction (kind 1). A shop puts its own name first, so only
// the longest ending that is the name of a town or district counts: "...정읍IC점" is Jeongeup.
export function namedPoints(dir, towns) {
  const out = [];
  for (const src of [stopNames(dir), tileSigns(dir)]) for (const [text, x, z] of src) {
    const m = BY_ROAD.exec(text); if (!m) continue;
    for (let i = 0; i + 2 <= m[1].length; i++) if (towns.has(m[1].slice(i))) { out.push([m[1].slice(i), x, z, m[2] === 'IC' || m[2] === '나들목' ? 1 : 0]); break; }
  }
  return out;
}
// Towns and districts with their short forms: 정읍시 also as 정읍, 북대전 by its city.
export function townNames(...lists) {
  const out = new Set();
  for (const n of lists.flat()) { const s = n.replace(/\d.*$/, '').replace(/(특별자치시|특별자치도|광역시|시|군|구|읍|면|동|리)$/, ''); for (const q of [n, s]) if (q.length > 1) { out.add(q); for (const d of '동서남북') out.add(d + q); } }
  return out;
}
// The name the stops near a plaza agree on, '' when there is none or two are as good.
export function nameNear(points, x, z) {
  const votes = new Map();
  for (const [nm, px, pz, k] of points) { const d = hypot(px - x, pz - z); if (d < NAMED) votes.set(nm, (votes.get(nm) || 0) + (k ? 1 : 2) * (1 - d / NAMED)); }
  const [a, b] = [...votes].sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1));
  return a && !VAGUE.has(a[0]) && (!b || a[1] > 1.5 * b[1]) ? a[0] : '';
}
