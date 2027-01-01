// Replace only the survey blocks at ride, ticket and food court sites.
// Keep the indices, neighbouring houses, service buildings and Palgakdang.
// After changing the chunk, refresh its dependants in this order:
// node scripts/bake-real-shops.mjs && node scripts/gen-worker-tables.mjs
// node scripts/build-playgrounds.mjs
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT = resolve(import.meta.dirname, '..'),
  dir = join(ROOT, 'public/chunks');
const manTxt = readFileSync(join(dir, 'manifest.json'), 'utf8'),
  manifest = JSON.parse(manTxt);
const ck = '18,3',
  meta = manifest.chunks[ck],
  buf = readFileSync(join(dir, meta.file));
const dec = decodeChunk(new Uint8Array(buf).buffer),
  targets = [];
for (const [bi, x, z] of [
  [6, 9337, 1718],
  [24, 9374, 1698],
  [31, 9298, 1666],
  [36, 9354, 1729],
  [38, 9311, 1697],
  [39, 9268, 1694],
  [43, 9390, 1695],
  [56, 9349, 1685],
  [126, 9339, 1604],
  [191, 9322, 1630],
  [192, 9390, 1625],
  [193, 9358, 1627],
  [201, 9281, 1737],
  [207, 9289, 1773],
  [208, 9308, 1727],
  [209, 9379, 1723],
  [210, 9363, 1734],
  [211, 9330, 1683],
  [212, 9382, 1603],
]) {
  const { pts: P, h } = dec.buildings[bi];
  const mid = (arr) => (Math.max(...arr) + Math.min(...arr)) / 2;
  const cx = mid(P.filter((_, i) => !(i % 2))),
    cz = mid(P.filter((_, i) => i % 2));
  assert(Math.hypot(cx - x, cz - z) < 1, 'check surveyed footprint ' + bi);
  if (!isHiddenFootprint(P)) targets.push({ ck, bi, h, P, cx, cz });
}
if (targets.length)
  hideBuildings({
    ROOT,
    manifest,
    manTxt,
    chunks: new Map([[ck, { ck, meta, buf, dec }]]),
    targets,
    tag: 'neungdong-rides',
    keepSigns: true,
  });

const file = join(ROOT, 'public/data/landmark-tree-clear.json'),
  table = JSON.parse(readFileSync(file));
const label = '서울어린이대공원 놀이시설';
table.circles = table.circles.filter((c) => c[3] !== label);
// Keep the park together. bake-gardens owns the block just before the last row.
let at = table.circles.findIndex((c) => c[3] === '어린이대공원 음악분수');
assert(at >= 0, 'check fountain clearing');
for (const [x, z, r] of [
  [9268, 1767, 11],
  [9281, 1767, 11],
  [9293, 1767, 11],
  [9318, 1750, 14],
  [9295, 1655, 15],
  [9313, 1648, 15],
  [9329, 1659, 12],
  [9309, 1623, 17],
  [9353, 1651, 12],
  [9297, 1599, 14],
  [9340, 1588, 16],
  [9274, 1666, 12],
  [9275, 1687, 14],
  [9280, 1702, 12],
  [9402, 1662, 14],
  [9400, 1643, 12],
  [9400, 1607, 11],
  [9394, 1684, 10],
]) {
  table.circles.splice(at++, 0, [+(37.5665 - z / 110950).toFixed(7), +(126.978 + x / 88237.380641).toFixed(7), r, label]);
}
writeFileSync(file, JSON.stringify(table, null, 2) + '\n');
