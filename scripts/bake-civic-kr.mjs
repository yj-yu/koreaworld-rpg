#!/usr/bin/env node
// Public service points outside Seoul -> public/data/civic-kr/index.json and t_{gx}_{gz}.json (16 km tiles, the grid of public/korea).
//   Input: data/gov/overture-korea-services.json, rows [kind, lat, lon] written by scripts/fetch-overture-korea-services.py from
//   Overture Maps places (CDLA-Permissive-2.0, OpenStreetMap-derived parts ODbL-1.0). Nothing is fetched here.
//   Kept: points south of the armistice line that are not in a Seoul chunk (Seoul has its own data), one point per facility
//   (a second point of the same kind within 30 m is dropped).
//   The source has no names and no school level, and it lists only part of the real facilities (see the index note).
//   Read by public/lib/civic-kr.js, only for the tiles around the player.
// Use: node scripts/bake-civic-kr.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { KINDS, TILE, GROUPS } from '../public/lib/civic-kr-core.js';
import { points, tiles, sidoCounts, tileText, DEDUP_M } from './lib/civic-kr-tiles.mjs';
import { tileProblems, indexProblems, tileCount } from './lib/civic-kr-schema.mjs';
import { korea } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/civic-kr'), SRC = 'data/gov/overture-korea-services.json';
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const src = read(SRC), manifest = read('public/chunks/manifest.json'), O = manifest.origin;

const pts = points(src.rows, O, (x, z, lat, lon) => korea(lon, lat) && !manifest.chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)]);
const T = tiles(pts);
// Use canonical key order so JSON reformatting cannot swap tiles.
function squares(tiles) {
  const n = tiles.size, out = Buffer.alloc(4 + n * (2 + GROUPS.length * 2));
  out[0] = 67;
  out[1] = 1;
  out.writeUInt16LE(n, 2);
  const rows = [...tiles.keys()].map(key => [key, ...key.split('_').map(Number)]);
  rows.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  let i = 4;
  for (const [key, gx, gz] of rows) {
    out.writeUInt8(gx + 128, i);
    out.writeUInt8(gz + 128, n + i);
    let offset = i++ + 2 * n;
    const points = tiles.get(key);
    for (const group of GROUPS) {
      let bits = 0;
      for (const kind of group) {
        const a = points[kind];
        if (!a) continue;
        for (let i = 0; i < a.length; i += 2) {
          const col = Math.floor(a[i] * 4 / TILE), row = Math.floor(a[i + 1] * 4 / TILE);
          bits |= 1 << (row * 4 + col);
        }
      }
      out[offset] = bits & 255;
      out[offset + n] = bits >> 8;
      offset += 2 * n;
    }
  }
  return out;
}
const index = {
  source: `Overture Maps Foundation places (${SRC}, scripts/fetch-overture-korea-services.py)`,
  license: 'CDLA-Permissive-2.0, OpenStreetMap-derived parts ODbL-1.0',
  release: src.release, fetched: src.fetched,
  note: 'scripts/bake-civic-kr.mjs. Points outside the Seoul chunks. The kind was decided from the Korean name ending when the data was fetched. Only facilities that Overture lists are here, so the counts are below the real numbers.',
  estimated: [
    'school level is not in the source: a school point may be an elementary, middle or high school',
    `one facility per ${DEDUP_M} m: a second point of the same kind closer than that is treated as the same facility`,
    'the point is the centre of the Overture place box, not a surveyed entrance',
  ],
  tile: TILE, kinds: KINDS,
  tiles: Object.fromEntries([...T].map(([k, t]) => [k, tileCount(t)])),
  sido: sidoCounts(pts, read('public/data/korea-atlas.json').regions, O),
  sidoMethod: 'estimated: province of the nearest region centre in public/data/korea-atlas.json, counts per kind in the order of kinds',
};
const bad = [...indexProblems(index), ...[...T].flatMap(([k, t]) => tileProblems(k, t))];
if (bad.length) { console.error(bad.slice(0, 20).join('\n')); process.exit(1); }

const want = new Map([['index.json', JSON.stringify(index) + '\n'], ...[...T].map(([k, t]) => [`t_${k}.json`, tileText(t)])]);
want.set('coverage.bin', squares(T));
const have = fs.existsSync(OUT) ? fs.readdirSync(OUT) : [];
if (process.argv.includes('--check')) {
  const stale = [...want].filter(([f, s]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(Buffer.from(s))).map(([f]) => f);
  const extra = have.filter(f => !want.has(f));
  if (stale.length || extra.length) { console.error(`[civic-kr] stale ${stale.length}, extra ${extra.length}: ${[...stale, ...extra].slice(0, 5).join(' ')}`); process.exit(1); }
  console.log(`[civic-kr] ${pts.length} points, ${T.size} tiles: up to date`);
} else {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of have) if (!want.has(f)) fs.rmSync(path.join(OUT, f));
  let bytes = 0;
  for (const [f, s] of want) { fs.writeFileSync(path.join(OUT, f), s); bytes += s.length; }
  console.log(`[civic-kr] ${pts.length} points, ${T.size} tiles, ${bytes} B -> public/data/civic-kr`);
}
