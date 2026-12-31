// Opens the two streets of Yongmun Market (용문시장, Yongsan-gu) in the city tile and puts the missing houses back.
//   The mapped middle of the open street ran five metres too far east, along the very fronts of the shops, so every house of its east side had been left out, and the
//   covered street ran on beside it to the south end. Here the open street moves to its middle, the covered street ends where it meets the open one, the
//   eleven houses of the east side come back at the end of the list (no house changes its number), and the long house on the west side gets its three floors, the old houses behind it their low roofs.
//   Lines and corners read by eye off satellite pictures (0.25 m a pixel, about 1 m sure), storeys off road view of July 2026: estimates (추정).
//   node scripts/markets/yongmun-lots.mjs [--check]     then scripts/pave-market-lanes.mjs. May run again over a newer tile
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk } from '../../src/chunk-format.js';
import { OPEN } from '../../public/markets/yongmun-line.js';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const TILE = '-4_6', { hypot, abs, round } = Math, near = (a, b, c, d, m = .15) => hypot(a - c, b - d) < m;
/** Corners of the streets as the map had them, and where they lie now */
const NODES = [[[-1602.9, 3267.5], OPEN[0]], [[-1585.8, 3297.9], [-1592.9, 3297.9]], [[-1571.9, 3328.9], [-1577.8, 3329]], [[-1558.6, 3356.9], [-1564, 3357.4]], [[-1544.6, 3385.8], [-1548.3, 3386]], [[-1537.8, 3399.7], [-1537.2, 3401.2]]];
/** The covered street: its first corners, and where it ends now */
const COVERED = { from: [-1537.8, 3399.7], end: [-1561.2, 3366.4], keep: [-1572.5, 3360.7] };
/** The side alley between two houses of the east side: it went through the corner of the southern one */
const ALLEY = [-1544.9, 3380.6, -1541.5, 3378.6, -1533.2, 3380.6, -1489.6, 3360.9];
/** Houses of the east side: metres along the open street, metres from its middle, height, use */
const EAST = [[4, 11, 5.2, 12.8, 14.2, 2], [11.3, 19, 5, 11.6, 7.2, 2], [19.3, 33.4, 5, 11.4, 6.8, 2], [26, 33.4, 11.8, 19.4, 4.2, 2], [41, 52, 5, 15.8, 7.4, 2], [52.3, 65.4, 5, 14.6, 7.2, 2],
  [73.6, 84, 5, 13.4, 7, 2], [84.3, 96.4, 5, 14.8, 7.6, 2], [102.2, 115.6, 5, 12.4, 10.2, 2], [116, 127.6, 5.2, 9, 4.4, 2], [134.4, 141.4, 5, 8.4, 4.2, 2]];
const HIGH = [[683, [-1568.8, 3372.5], 3.5, 10.4], [150, [-1576.1, 3393], 12, 5]]; // the second: low old houses under blue sheets
const L = [0]; for (let i = 1; i < OPEN.length; i++) L.push(L[i - 1] + hypot(OPEN[i][0] - OPEN[i - 1][0], OPEN[i][1] - OPEN[i - 1][1]));
const at = (s, d) => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const [ax, az] = OPEN[i - 1], [bx, bz] = OPEN[i], l = L[i] - L[i - 1], t = (s - L[i - 1]) / l, ux = (bx - ax) / l, uz = (bz - az) / l; return [ax + (bx - ax) * t + uz * d, az + (bz - az) * t - ux * d].map(v => round(v * 10) / 10); };
// straight houses: the front from corner to corner, the back parallel to it
const lot = ([a, b, d0, d1]) => { const p = at(a, d0), q = at(b, d0), l = hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l * (d1 - d0), nz = -(q[0] - p[0]) / l * (d1 - d0); return [...p, ...q, q[0] + nx, q[1] + nz, p[0] + nx, p[1] + nz].map(v => round(v * 10) / 10); };

const hash = b => createHash('sha256').update(b).digest('hex'), check = process.argv.includes('--check'), tile = `public/chunks/c_${TILE}.bin`, list = 'public/chunks/manifest.json', inst = `public/data/arch-inst/${TILE}.bin`, map = 'public/data/arch-map/index.json', table = 'public/data/arch-map/assignments.bin';
const src = readFileSync(tile), { tx, tz, buildings, roads } = decodeChunk(Uint8Array.from(src).buffer), encode = () => Buffer.from(encodeChunk(tx, tz, buildings, roads)); let did = 0;
assert.ok(src.equals(encode()), 'the tile would lose something');
for (const r of roads) {
  const p = [...r.pts], first = near(p[0], p[1], ...COVERED.from), k = p.findIndex((v, i) => !(i % 2) && near(v, p[i + 1], ...COVERED.keep));
  if (first && k > 0) { r.pts = Float32Array.from([...COVERED.end, ...p.slice(k)]); did++; continue; }
  if (p.length === 4 && NODES.some(([was]) => near(p[0], p[1], ...was)) && NODES.some(([was]) => near(p[2], p[3], ...was))) { // a piece of the open street: with the bends of its line
    const [a, b] = [0, 2].map(i => NODES.find(([was]) => near(p[i], p[i + 1], ...was))[1]), on = q => { let best = [9, 0]; for (let i = 1; i < OPEN.length; i++) { const [ax, az] = OPEN[i - 1], dx = OPEN[i][0] - ax, dz = OPEN[i][1] - az, l = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((q[0] - ax) * dx + (q[1] - az) * dz) / l)), d = hypot(ax + dx * t - q[0], az + dz * t - q[1]); if (d < best[0]) best = [d, L[i - 1] + Math.sqrt(l) * t]; } return best[1]; };
    const sa = on(a), sb = on(b), mid = OPEN.filter((_, i) => L[i] > Math.min(sa, sb) + .8 && L[i] < Math.max(sa, sb) - .8); r.pts = Float32Array.from([a, ...(sa < sb ? mid : mid.reverse()), b].flat()); did++; continue;
  }
  if (near(p.at(-2), p.at(-1), ...ALLEY.slice(-2)) && near(p[0], p[1], -1545, 3384, 5)) { if (p.length !== ALLEY.length) { r.pts = Float32Array.from(ALLEY); did++; } continue; }
  let hit = 0; for (let i = 0; i < p.length; i += 2) for (const [was, to] of NODES) if (near(p[i], p[i + 1], ...was)) { p[i] = to[0]; p[i + 1] = to[1]; hit = 1; }
  if (hit) { r.pts = Float32Array.from(p); did++; }
}
for (const [i, first, was, h] of HIGH) { const b = buildings[i]; assert.ok(near(b.pts[0], b.pts[1], ...first), `house ${i} is not where it was`); if (abs(b.h - h) < .06) continue; assert.ok(abs(b.h - was) < .06, `house ${i} is ${b.h} m high`); b.h = h; did++; }
let more = 0;
for (const q of EAST) { const pts = Float32Array.from(lot(q)); if (buildings.some(b => near(b.pts[0], b.pts[1], pts[0], pts[1], .4))) continue; const h = q[4], k = q[5]; buildings.push({ h, k, hEst: 1, flags: 8, pts }); more++; }
const out = encode(), text = readFileSync(list, 'utf8'), manifest = JSON.parse(text), row = manifest.chunks[TILE.replace('_', ',')], bytes = readFileSync(inst), index = JSON.parse(readFileSync(map, 'utf8')), name = `c_${TILE}.bin`, ref = index.chunks[name], to = hash(out);
assert.equal(JSON.stringify(manifest), text, 'manifest serialization');
const late = did || more || row.bytes !== out.length || bytes.toString('hex', 16, 48) !== to || ref.chunkSha256 !== to || ref.count !== buildings.length;
if (check) { assert.ok(!late, `${did} streets, ${more} houses behind: run without --check`); console.log('[yongmun-lots] in place'); } else if (late) {
  manifest.stats.totalChunkBytes += out.length - row.bytes; manifest.stats.buildings += more; row.bytes = out.length; row.b = buildings.length; row.maxH = Math.max(row.maxH || 0, ...EAST.map(q => round(q[4])));
  bytes.writeUInt16LE(buildings.length, 14); bytes.write(to, 16, 'hex'); ref.chunkSha256 = to;
  const n = buildings.length - ref.count; // houses the table of types does not know yet: a zero each, all later tiles move on
  if (n) { const old = readFileSync(table), parts = []; let off = 0; for (const [f, r] of Object.entries(index.chunks).sort(([, a], [, b]) => a.offset - b.offset || a.count - b.count)) { const z = f === name ? n : 0; parts.push(old.subarray(r.offset, r.offset + r.count), Buffer.alloc(z)); r.offset = off; r.count += z; off += r.count; } const t = Buffer.concat(parts); writeFileSync(table, t); index.total = t.length; index.unassigned = (index.unassigned || 0) + n; index.sha256 = hash(t); }
  for (const [f, v] of [[tile, out], [list, JSON.stringify(manifest)], [inst, bytes], [map, JSON.stringify(index)]]) writeFileSync(f, v);
  console.log(`[yongmun-lots] ${did} streets moved, ${more} houses back`);
} else console.log('[yongmun-lots] nothing to do');
