#!/usr/bin/env node
// Public service points outside Seoul -> public/data/civic-kr/index.json and t_{gx}_{gz}.json (16 km tiles, the grid of public/korea).
//   Input: data/gov/overture-korea-services.json, rows [kind, lat, lon] written by scripts/fetch-overture-korea-services.py from
//   Overture Maps places (CDLA-Permissive-2.0, OpenStreetMap-derived parts ODbL-1.0). Nothing is fetched here.
//   Kept: points south of the armistice line that are not in a Seoul chunk (Seoul has its own data), one point per facility
//   (a second point of the same kind within 30 m is dropped).
//   Supplement gaps with non-Seoul KOIES schools and classified public libraries inside SGIS districts (docs/REGIONAL-AREAS.md).
//   Read by public/lib/civic-kr.js, only for the tiles around the player.
// Use: node scripts/bake-civic-kr.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { KINDS, TILE, GROUPS } from '../public/lib/civic-kr-core.js';
import { points, tiles, sidoCounts, tileText, DEDUP_M } from './lib/civic-kr-tiles.mjs';
import { tileProblems, indexProblems, tileCount } from './lib/civic-kr-schema.mjs';
import { schoolGaps, SCHOOL_GAP_M, SCHOOL_INFILL_M } from './lib/civic-kr-schools.mjs';
import { libraryGaps, LIBRARY_GAP_M } from './lib/civic-kr-libraries.mjs';
import { schoolPlaces } from './regional-services/schools.mjs';
import { loadAreas } from './regional-services/areas.mjs';
import { korea } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/civic-kr'), SRC = 'data/gov/overture-korea-services.json';
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const src = read(SRC), manifest = read('public/chunks/manifest.json'), O = manifest.origin;

const outsideSeoul = (x, z) => !manifest.chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)];
const pts = points(src.rows, O, (x, z, lat, lon) => korea(lon, lat) && outsideSeoul(x, z));
const snapshot = read('data/places/koies-schools.json');
const { source, url, license, date, fields, rows } = snapshot;
if (url !== 'https://www.data.go.kr/data/15159184/fileData.do' ||
    license !== '이용허락범위 제한 없음' ||
    fields?.join(',') !== 'name,lat,lon' || !rows?.length) {
  throw new Error('Unexpected KOIES school snapshot or license');
}
// The rough armistice-line filter would discard some western island schools.
// Require an actual district match for KOIES instead, preserving legacy points.
const areas = loadAreas();
const keep = (x, z) => outsideSeoul(x, z) && areas.at(x, z);
const campuses = Array.from(schoolPlaces(rows));
const supplement = schoolGaps(pts, campuses, keep);
pts.push(...supplement);
// Keep the original point order and treat already supplemented campuses
// like Overture schools when matching the remaining KOIES coordinates.
const infill = schoolGaps(pts, campuses, keep, SCHOOL_INFILL_M);
pts.push(...infill);
const libraries = libraryGaps(pts, areas, outsideSeoul);
pts.push(...libraries);
const flags = read('data/places/public-libraries.json');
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
  librarySupplement: { url: flags.url, license: flags.license, minimumDate: flags.minimumDate,
    classification: flags.classification, gapMetres: LIBRARY_GAP_M, added: libraries.length },
  schoolSupplement: { source, url, license, date, gapMetres: SCHOOL_GAP_M, added: supplement.length,
    infill: { gapMetres: SCHOOL_INFILL_M, added: infill.length } },
  note: 'scripts/bake-civic-kr.mjs. Partial coverage outside Seoul chunks. Overture kinds inferred from Korean name endings. KOIES first fills gaps in Overture, then smaller gaps in the combined set.',
  estimated: [
    'school level is not encoded: a school point may be an elementary, middle or high school',
    `one facility per ${DEDUP_M} m: a second point of the same kind closer than that is treated as the same facility`,
    'points are Overture place box centres or school and public library coordinates, not verified entrances',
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
  for (const [f, s] of want) {
    const file = path.join(OUT, f), data = Buffer.from(s);
    if (!have.includes(f) || !fs.readFileSync(file).equals(data)) fs.writeFileSync(file, data);
    bytes += data.length;
  }
  console.log(`[civic-kr] ${pts.length} points, ${T.size} tiles, ${bytes} B -> public/data/civic-kr`);
}
