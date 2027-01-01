// Samil-daero, Donhwamun-ro 11-gil and Insadong 5-gil run under Nakwon Arcade (Samil-daero 428, Jongno-gu).
// The chunk had one 59.5 m block on the outline of the whole building and both roads stopped at its walls.
// The block goes (the model of scripts/gen-nakwon-arcade.mjs takes its place) and the roads are joined again.
// Centre lines: lane links of public/data/hd/0_-1.bin (National Geographic Information Institute, KOGL Type 1)
// for Samil-daero, Overture Maps 2026-11-18.0 (OpenStreetMap contributors, ODbL) for the two side streets.
// The last 60 m of Donhwamun-ro 11-gil are drawn in by up to 5 m to the opening that a 2026 photograph shows.
// Usage: node scripts/fit-nakwon-street.mjs [--write]   then node scripts/link-map-road-gaps.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk, RFLAG_ONEWAY } from '../src/chunk-format.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { hideParcels } from './lib/slab-site.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const WRITE = process.argv.includes('--write'), file = p => 'public/' + p;
const hash = b => createHash('sha256').update(b).digest('hex');
export const TILE = '1_-2', BLOCK = 603;

// Between the two ends that the map already had. South to north, north to south, then the side streets.
export const NORTHBOUND = [857, -588, 859.6, -603.3, 861.1, -615.5, 865.2, -642.5, 869.3, -675.5, 871.6, -692.8, 874.1, -714.2, 876.5, -735.5, 874.8, -741.5, 860, -775.8, 858.7, -784.4];
export const SOUTHBOUND = [849.3, -778.6, 853.3, -772.6, 867.9, -739.2, 869.3, -734.8, 864.7, -696.9, 862.4, -678.4, 857.9, -641.7, 854.1, -608.9];
export const EAST = [928.3, -670.8, 918, -675.6, 897, -680.6, 880, -685.2, 870.6, -685.6];
export const WEST = [794.8, -676.4, 812, -676.4, 844.4, -678.5, 852, -683.6, 858.6, -684.4];
// The mapped southbound carriageway also broke off south of the building, 76 m before Tapgol Park.
export const TAPGOL = [854.1, -608.9, 851.7, -594.3, 848, -574, 846, -560, 845.4, -542, 846.8, -518.4];
const rows = [[1, 7, RFLAG_ONEWAY, NORTHBOUND], [1, 7, RFLAG_ONEWAY, SOUTHBOUND], [6, 5.2, 0, WEST]];

// Shops on record inside the walls. The street carries no fronts for them any more.
export const OUTLINE = [893.1, -732.2, 925.8, -687.4, 924.6, -672.5, 893.4, -679.7, 893.3, -673.6, 878.2, -667.6, 871.8, -612.8, 841.1, -616.4, 847.6, -668.4, 855.4, -735.8, 841.8, -768.4, 868.9, -780.6, 883.5, -748.2];
const inside = (x, z) => { let c = false; for (let i = 0, j = OUTLINE.length - 2; i < OUTLINE.length; j = i, i += 2) { const [xi, zi, xj, zj] = [OUTLINE[i], OUTLINE[i + 1], OUTLINE[j], OUTLINE[j + 1]]; if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };

const path = file('chunks/c_' + TILE + '.bin');
if (import.meta.main ?? process.argv[1] === fileURLToPath(import.meta.url)) {
  const old = decodeChunk(Uint8Array.from(readFileSync(path)).buffer);
  if (!isHiddenFootprint(old.buildings[BLOCK].pts)) hideParcels(TILE, [{ index: BLOCK, key: '322f48788f0fa0e6e05d2e9dab6f54d1069bdff23fc2965440a198d2aa0758da' }], false);
  {
    const list = file('chunks/s_' + TILE + '.json'), rows = JSON.parse(readFileSync(list, 'utf8')), kept = rows.filter(([x, z]) => !inside(x, z));
    if (kept.length < rows.length) {
      assert.ok(WRITE, 'drop the signs inside with --write');
      const manifest = JSON.parse(readFileSync(file('chunks/manifest.json'), 'utf8'));
      assert.equal(manifest.chunks['1,-2'].s, rows.length);
      manifest.chunks['1,-2'].s = kept.length; manifest.stats.signs += kept.length - rows.length;
      writeFileSync(list, JSON.stringify(kept)); writeFileSync(file('chunks/manifest.json'), JSON.stringify(manifest));
      console.log('signs inside the walls dropped:', rows.length - kept.length);
    }
  }
  const src = readFileSync(path), { tx, tz, buildings, roads } = decodeChunk(Uint8Array.from(src).buffer);
  const encode = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
  assert.ok(src.equals(encode()), 'lossy tile update');
  const before = roads.length, same = (r, p) => r.pts.length === p.length && p.every((v, i) => Math.abs(r.pts[i] - v) < .06);
  for (const [c, w, flags, pts] of rows) if (!roads.some(r => same(r, pts))) roads.push({ ...roads[0], c, w, flags, pts: Float32Array.from(pts) });
  // Donhwamun-ro 11-gil keeps its record and its east end.
  const lane = roads.find(r => r.c === 3 && Math.hypot(r.pts[0] - 928.3, r.pts[1] + 670.8) < .1);
  assert.ok(lane, 'Donhwamun-ro 11-gil');
  lane.pts = Float32Array.from(EAST); lane.w = 8;
  const south = roads.find(r => r.c === 1 && r.w === 11 && Math.hypot(r.pts[0] - 854.1, r.pts[1] + 608.9) < .1);
  assert.ok(south, 'southbound to Tapgol Park');
  south.pts = Float32Array.from(TAPGOL);
  const out = encode();
  if (!out.equals(src)) {
    assert.ok(WRITE, 'join the roads with --write');
    const text = readFileSync(file('chunks/manifest.json'), 'utf8'), manifest = JSON.parse(text), row = manifest.chunks['1,-2'];
    assert.equal(JSON.stringify(manifest), text, 'manifest serialization changed');
    assert.equal(row.bytes, src.length);
    row.bytes = out.length; row.r = roads.length;
    manifest.stats.totalChunkBytes += out.length - src.length;
    manifest.stats.roads += roads.length - before;
    const from = hash(src), to = hash(out), index = file('data/arch-map/index.json'), inst = file('data/arch-inst/' + TILE + '.bin');
    const table = readFileSync(index, 'utf8'), bytes = readFileSync(inst);
    assert.equal(table.split(from).length, 2);
    assert.equal(bytes.toString('hex', 16, 48), from);
    bytes.write(to, 16, 'hex');
    for (const [f, v] of [[path, out], [file('chunks/manifest.json'), JSON.stringify(manifest)], [inst, bytes], [index, table.replace(from, to)]]) writeFileSync(f, v);
  }
  // No street tree grows under the building.
  const trees = JSON.parse(readFileSync(file('data/landmark-tree-clear.json'), 'utf8')), label = '낙원악기상가 아래', set = t => JSON.stringify(t.circles.map(String).sort()), had = set(trees);
  trees.circles = [...[[858, -632, 23], [866, -676, 26], [882, -702, 24], [906, -692, 24], [864, -748, 25], [868, -724, 20]].map(([x, z, r]) => [+(37.5665 - z / 110950).toFixed(7), +(126.978 + x / 88237.38064104556).toFixed(7), r, label]), ...trees.circles.filter(c => c[3] !== label)];
  // Other scripts add their own circles in front, so the order does not count
  if (set(trees) !== had) { assert.ok(WRITE, 'clear the trees with --write'); writeFileSync(file('data/landmark-tree-clear.json'), JSON.stringify(trees, null, 2) + '\n'); }
  console.log('Nakwon Arcade streets', out.equals(src) ? 'current' : 'joined', roads.length, 'roads', out.length, 'bytes');
}
