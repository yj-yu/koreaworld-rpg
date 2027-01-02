// The streets that the redevelopment of Haengdang 7 (라체르보 푸르지오 써밋) laid or moved, which the map does not have yet -> public/chunks.
//   west:  the lane behind the brick houses, from Gosanja-ro 8ga-gil round to 6ga-gil, and its branch to 8-gil in the north
//   south: Gosanja-ro 2da-gil, which now runs wider and some 5 m further north and east, with the footways beside it
// Lines follow the places of the road view of Kakao Map (July 2026, no picture stored), widths are read by eye: ESTIMATES.
// The moved street and footways keep their numbers. Running it again changes nothing. Then: build-side-roads.mjs, sync-chunk-index.mjs --write
//   node scripts/haengdang-estate/roads.mjs [--check]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk } from '../../src/chunk-format.js';

export const STREETS = [
  { tile: '10,1', c: 4, w: 5.6, pts: [5081.7, 993.3, 5090, 987, 5098, 983, 5109, 983, 5113, 992, 5117.8, 1000] },
  { tile: '10,1', c: 4, w: 4.2, pts: [5109, 983, 5108, 974, 5115, 967, 5123, 961, 5131, 955, 5141, 951, 5147, 945, 5149.4, 936, 5150, 923] },
  { tile: '10,2', c: 4, w: 5.6, pts: [5117.8, 1000, 5124, 1009, 5130, 1017, 5136, 1025, 5142, 1033, 5143.4, 1043, 5143.4, 1053, 5142, 1063, 5140, 1072, 5132, 1078, 5123, 1082, 5113, 1085, 5104, 1086] },
];
// old line (to find it) and new line of Gosanja-ro 2da-gil between its two corners
const OLD = [5103.9, 1128.8, 5281, 1105], NEW = [5104, 1129, 5117, 1135, 5125, 1140, 5142, 1152, 5158, 1162.5, 5177, 1170, 5196, 1174.6, 5216, 1179, 5235, 1182, 5245, 1178, 5251, 1170, 5261, 1153, 5271, 1135, 5282, 1118.5, 5289, 1112.4, 5299, 1109.6, 5327, 1106], WIDE = 6.6;
const SIDE = [57, 75, 78, 80, 81, 82, 83, 84, 86], SIDES = '[footways of the old line]';
const at = p => new URL('../../public/' + p, import.meta.url), check = process.argv.includes('--check'), { hypot, max, min } = Math;
const text = readFileSync(at('chunks/manifest.json'), 'utf8'), manifest = JSON.parse(text), arch = JSON.parse(readFileSync(at('data/arch-map/index.json')));
const near = (L, x, z) => { let b = [Infinity], s = 0; for (let i = 0; i + 3 < L.length; i += 2) { const dx = L[i + 2] - L[i], dz = L[i + 3] - L[i + 1], l = hypot(dx, dz) || 1e-9, t = max(0, min(1, ((x - L[i]) * dx + (z - L[i + 1]) * dz) / l / l)), px = L[i] + dx * t, pz = L[i + 1] + dz * t, d = hypot(x - px, z - pz); if (d < b[0]) b = [d, s + t * l, Math.sign(dx * (z - pz) - dz * (x - px)) || 1]; s += l; } return [...b, s]; };
const along = (L, s, off) => { for (let i = 0; i + 3 < L.length; i += 2) { const dx = L[i + 2] - L[i], dz = L[i + 3] - L[i + 1], l = hypot(dx, dz); if (s <= l || i + 5 >= L.length) { const t = min(1, s / l); return [L[i] + dx * t - dz / l * off, L[i + 1] + dz * t + dx / l * off]; } s -= l; } };
let laid = 0;
for (const tile of ['10,1', '10,2']) {
  const meta = manifest.chunks[tile], file = 'chunks/' + meta.file, { tx, tz, buildings, roads } = decodeChunk(Uint8Array.from(readFileSync(at(file))).buffer); let changed = 0;
  const there = s => roads.some(r => r.c === s.c && r.pts.length === s.pts.length && s.pts.every((v, i) => Math.abs(v - r.pts[i]) < .1)), fresh = STREETS.filter(s => s.tile === tile && !there(s));
  for (const { c, w, pts } of fresh) { roads.push({ c, w, flags: 0, pts: Float32Array.from(pts) }); changed++; }
  // the street is found by its first point and by the corner in the east that only the old line has
  const k = tile === '10,2' ? roads.findIndex(r => r.c === 4 && hypot(r.pts[0] - OLD[0], r.pts[1] - OLD[1]) < 1 && r.pts.some((v, i) => i % 2 === 0 && hypot(v - OLD[2], r.pts[i + 1] - OLD[3]) < 1)) : -1;
  if (k >= 0) {
    const r = roads[k], P = [...r.pts], e = P.findIndex((v, i) => i % 2 === 0 && hypot(v - OLD[2], P[i + 1] - OLD[3]) < 1), line = P.slice(0, e + 2);
    for (const q of SIDE) { const f = roads[q]; if (f?.c !== 7 && f?.c !== 5) throw Error(SIDES);
      const pts = [...f.pts]; for (let i = 0; i < pts.length; i += 2) { const [d, s, o, l] = near(line, pts[i], pts[i + 1]); if (d > 9 || s > l - .5 && pts[i] > OLD[2] + 3) continue;
        // the same share of the way between the corners, the same side, a little further out because the street is wider
        const turn = near(line, 5243, 1186)[1], want = near(NEW, 5238, 1182)[1], end = near(NEW, 5289, 1112.4)[1], u = s < turn ? s / turn * want : want + (s - turn) / (l - turn) * (end - want); [pts[i], pts[i + 1]] = along(NEW, u, o * (d < .6 ? d : max(d, WIDE / 2 + 1.5))).map(v => +v.toFixed(1)); }
      roads[q] = { ...f, pts: Float32Array.from(pts) }; }
    const rest = P.slice(e + 2).filter((v, i, a) => a[i - i % 2] > 5328); roads[k] = { ...r, w: WIDE, pts: Float32Array.from([...NEW, ...rest]) }; changed++;
  }
  laid += changed; if (!changed || check) continue;
  const raw = Buffer.from(encodeChunk(tx, tz, buildings, roads)), sha = createHash('sha256').update(raw).digest(), inst = at(`data/arch-inst/${tx}_${tz}.bin`);
  writeFileSync(at(file), raw);
  if (existsSync(inst)) { const b = readFileSync(inst); sha.copy(b, 16, 0, 32); writeFileSync(inst, b); }
  if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = sha.toString('hex');
  manifest.stats.roads += fresh.length; manifest.stats.totalChunkBytes += raw.length - meta.bytes; meta.r = roads.length; meta.bytes = raw.length;
}
if (check) { console.log(`[haengdang-estate] ${laid} streets missing`); process.exit(laid ? 1 : 0); }
if (laid) { writeFileSync(at('chunks/manifest.json'), JSON.stringify(manifest)); writeFileSync(at('data/arch-map/index.json'), JSON.stringify(arch)); }
console.log(`[haengdang-estate] ${laid} streets laid or moved`);
