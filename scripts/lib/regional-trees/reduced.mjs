// The surveys as kept in the repository. Trees: the commonest species of every 10 m square with a surveyed street tree, delta coded and deflated.
// Contact numbers, remarks and pictures of the files are not kept.
import { deflateRawSync, inflateRawSync } from 'node:zlib';

export const SQUARE = 10;
const BASE = 100000; // squares, more than the country is wide
// trees { x, z, code } -> Map square -> code. A place listed twice counts once.
export function squares(trees) {
  const seen = new Set(), votes = new Map();
  for (const { x, z, code } of trees) {
    const once = Math.round(x) + ',' + Math.round(z);
    if (seen.has(once)) continue;
    seen.add(once);
    const k = (Math.floor(z / SQUARE) + BASE) * 2 * BASE + Math.floor(x / SQUARE) + BASE;
    const v = votes.get(k) || votes.set(k, [0, 0, 0, 0, 0, 0]).get(k);
    v[code]++;
  }
  return { trees: seen.size, squares: new Map([...votes].sort((a, b) => a[0] - b[0]).map(([k, v]) => [k, v.indexOf(Math.max(...v))])) };
}
export function packSquares(map) {
  const gaps = [], codes = [];
  let last = 0;
  for (const [k, code] of map) { let d = k - last; last = k; while (d > 127) { gaps.push(d % 128 + 128); d = Math.floor(d / 128); } gaps.push(d); codes.push(code); }
  const head = Buffer.alloc(8); head.writeUInt32LE(map.size, 0); head.writeUInt32LE(gaps.length, 4);
  return deflateRawSync(Buffer.concat([head, Buffer.from(gaps), Buffer.from(codes)]), { level: 9 });
}
// [{ x, z, code }] at the middle of each square
export function unpackSquares(bytes) {
  const b = inflateRawSync(bytes), n = b.readUInt32LE(0), codes = 8 + b.readUInt32LE(4), out = [];
  for (let i = 0, o = 8, k = 0; i < n; i++) {
    let scale = 1, v;
    do { v = b[o++]; k += (v & 127) * scale; scale *= 128; } while (v & 128);
    out.push({ x: (k % (2 * BASE) - BASE + .5) * SQUARE, z: (Math.floor(k / (2 * BASE)) - BASE + .5) * SQUARE, code: b[codes + i] });
  }
  return out;
}
