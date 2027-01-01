// Busan KTX: node scripts/regional-landmarks/grade-busan-ktx.mjs --write
// A 10 m game-terrain fit for the west square, not surveyed elevations.
// Follow the north stair even on the fallback terrain. The five sliding
// doors share a sill. Ease out on the plaza side of the southern steps,
// stopping before the tile border at z=272000 and west of the tracks.
import { deepStrictEqual, ok } from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../../public/data/korea-atlas.json', import.meta.url);
const text = readFileSync(file, 'utf8'), atlas = JSON.parse(text);
const cell = (x,z) => (z - 270980) / 10 * 105 + (x - 181980) / 10;
const q = cell(182060,271920);
const cells = [
  [182060,271920, 0],
  [182040,271950,-2], [182050,271950,-2], [182060,271950,-2],
  [182040,271960,-2], [182050,271960,-2], [182060,271960,-2],
  [182030,271970,-7], [182040,271970,-2], [182050,271970,-2],
  [182030,271980,-2], [182040,271980,-2], [182050,271980,-2],
  [182030,271990,-1], [182040,271990,-1], [182050,271990,-4]
].map(([x,z,dm]) => [cell(x,z)-q,dm]);
const pad = [182,271,q,cells,0,[],[],null], pads = atlas.cfg.pads;
const tile = pads.filter(([x,z])=>x===182 && z===271);
const old = tile.find(row=>row[2]===q);
if (!old && process.argv.includes('--write')) {
  const keys = new Set(cells.map(([d])=>q+d));
  for (const [,,anchor,rows] of tile)
    ok(!rows.some(([d])=>keys.has(anchor+d)), 'Another terrace shares the plaza');
  const tag = '"pads":[', i = text.indexOf(tag), at = i + tag.length;
  ok(i>=0 && text.indexOf(tag,at)<0);
  const next = text.slice(0,at) + JSON.stringify(pad) + (pads.length ? ',' : '') + text.slice(at);
  pads.unshift(pad);
  deepStrictEqual(JSON.parse(next),atlas);
  writeFileSync(file,next);
} else deepStrictEqual(old,pad,'Review the west square at Busan Station');
console.log('Busan KTX entrance terrain samples',cells.length);
