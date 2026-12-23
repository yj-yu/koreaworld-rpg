#!/usr/bin/env node
// Spots for the birds of public/nature/water-birds.js -> public/data/nature/water-birds.json
// Source: the terrain tiles as the game decodes them (dryHanBank: cover 3 = water) and the terminals of public/data/hangang-water.json.
//   Stretches: the sites of the winter bird census of Seoul (Hankook Ilbo 2008-02-18, Kyunghyang 2022-03-17: Bamseom, Jungnangcheon with Yongbi bridge,
//   Tancheon, Anyangcheon, Gangseo wetland, Amsa), plus some river parks. The spot of every party inside a stretch is an estimate.
// Output: [place, kind, x, z, bx, bz]: metres, (bx, bz) points from the bank to open water in hundredths.
//   kinds: r raft, d dabbling party, w waders at the edge, c cormorants on driftwood, g birds on the lawn
// Usage: node scripts/nature/water-birds.mjs
import fs from 'node:fs';
import { decodeTerrainTile } from '../../src/chunk-format.js';
import { setHanRiverData } from '../../src/hanriver.js';
import { dryHanBank } from '../../src/streamer.js';
import { hash } from '../../public/nature/kit.js';

const P = new URL('../../public/', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, P))), O = J('chunks/manifest.json').origin, { round, floor, hypot } = Math;
setHanRiverData(J('data/han-river.json'));
const tiles = new Map(), tile = (a, b) => { const k = a + '_' + b; if (!tiles.has(k)) { const f = new URL(`chunks/height_${k}.bin`, P); let t = null; if (fs.existsSync(f)) { const u = fs.readFileSync(f); t = dryHanBank(decodeTerrainTile(u.buffer.slice(u.byteOffset, u.byteOffset + u.length), 1)); } tiles.set(k, t); } return tiles.get(k); };
const cell = (x, z) => { const t = tile(floor(x / 1000), floor(z / 1000)); if (!t) return null; const q = round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell); return { wet: t.cover[q] === 3, h: t.heights[q], cover: t.cover[q] }; };
// distance to the other side of the waterline and the way from the bank to the water (10 m cells)
function edge(x, z, R) {
  const me = cell(x, z); if (!me) return null; let d = 1e9, sx = 0, sz = 0;
  for (let j = -R; j <= R; j += 10) for (let i = -R; i <= R; i += 10) { const c = cell(x + i, z + j), l = hypot(i, j); if (!c || !l) continue; if (c.wet !== me.wet) { d = Math.min(d, l); const w = 1 / l ** 3; sx += i * w; sz += j * w; } }
  const l = hypot(sx, sz) || 1, k = me.wet ? -1 : 1; return { ...me, d, bx: k * sx / l, bz: k * sz / l };
}
// place, lat, lon, reach, kinds: share of tries a kind gets
const PLACES = [
  ['bamseom', 37.5392, 126.9262, 620, 'cwrdcwg'], ['yeouido', 37.534, 126.921, 420, 'dg'], ['jungnang', 37.5465, 127.0375, 700, 'rdrdw'], ['jungnang', 37.5535, 127.052, 500, 'rdw'],
  ['tancheon', 37.516, 127.069, 430, 'rdwd'], ['tancheon', 37.507, 127.0705, 520, 'dw'], ['anyang', 37.549, 126.879, 520, 'rdwc'], ['anyang', 37.541, 126.8815, 600, 'rdw'],
  ['gangseo', 37.5895, 126.8125, 900, 'rdwcgr'], ['amsa', 37.558, 127.122, 800, 'rdwcg'], ['seongnae', 37.5265, 127.1035, 420, 'rdw'], ['ttukseom', 37.5295, 127.07, 420, 'rg'], ['banpo', 37.5115, 126.9965, 420, 'rwg'], ['ichon', 37.5165, 126.975, 500, 'dwg'],
];
const WANT = { r: [30, 60], d: [14, 26], w: [8, 15], c: [12, 21], g: [12, 32] }, CAP = { r: 3, d: 3, w: 3, c: 2, g: 3 }, out = [];
for (const [id, la, lo, R, kinds] of PLACES) {
  const cx = round((lo - O.lon) * O.kx / 10) * 10, cz = round(-(la - O.lat) * O.kz / 10) * 10, n = {}, C = [];
  for (let z = cz - R; z <= cz + R; z += 10) for (let x = cx - R; x <= cx + R; x += 10) C.push([hash(x, z, 77), x, z]);
  C.sort((a, b) => a[0] - b[0]);
  for (const k of new Set(kinds)) for (const [, x, z] of C) {
    if ((n[k] || 0) >= CAP[k]) break; const near = out.some(o => hypot(o[2] - x, o[3] - z) < (k === 'r' && o[1] === 'r' ? 330 : o[1] === k ? 200 : (k + o[1] === 'dr' ? 170 : 115))); if (near) continue;
    const c = cell(x, z); if (!c || c.wet !== (k !== 'g') || k === 'g' && (c.h < 3.7 || c.h > 9 || c.cover === 1)) continue;
    const e = edge(x, z, 60), [a, b] = WANT[k], small = k === 'r' && c.h > 5.8; if (!e || e.d < (small ? 20 : a) || e.d > b) continue;
    if (k === 'g' && Math.max(...[[8, 0], [-8, 0], [0, 8], [0, -8]].map(([i, j]) => Math.abs((cell(x + i, z + j)?.h ?? 99) - c.h))) > 1.2) continue;
    out.push([id, k, x, z, round(e.bx * 100), round(e.bz * 100)]); n[k] = (n[k] || 0) + 1;
  }
  console.log(id, JSON.stringify(n));
}
fs.writeFileSync(new URL('data/nature/water-birds.json', P), '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n'); console.log(out.length, 'parties');
