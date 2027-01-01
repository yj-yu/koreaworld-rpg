// Run node scripts/regional-landmarks/grade-gimcheon-gumi.mjs --write
// The entrance and the station origin are on one terrain tile. Follow
// the nearest 10 m sample at the origin, including before the DEM loads.
// Offsets east of the automatic doors ease back to the unchanged plaza.
// This is a fit to the game mesh, not a survey of the station forecourt.
import { readFileSync, writeFileSync } from 'node:fs';
import { deepStrictEqual, ok } from 'node:assert/strict';

const file = new URL('../../public/data/korea-atlas.json', import.meta.url);
const text = readFileSync(file, 'utf8'), atlas = JSON.parse(text);
const cell = (x, z) => (z - 160980) / 10 * 105 + (x - 105980) / 10;
const anchor = cell(106150, 161210);
const nodes = [
  [106150,161210,0],
  [106150,161180,0], [106160,161180,0], [106150,161190,0], [106160,161190,0],
  [106140,161180,0], [106140,161190,0], [106150,161170,0],
  [106160,161170,1], [106170,161180,2], [106170,161190,4],
];
const cells = nodes.map(([x,z,dm]) => [cell(x,z) - anchor, dm]);
const pad = [106,161,anchor,cells,0,[],[],null];
const pads = atlas.cfg.pads;
const old = pads.find(([x,z,q,rows]) => x===106 && z===161 && q===anchor && rows.length);
if (!old && process.argv.includes('--write')) {
  const keys = new Set(cells.map(([d]) => anchor + d));
  for (const [x,z,q,rows] of pads) if (x===106 && z===161) {
    ok(!rows.some(([d]) => keys.has(q+d)), 'Another terrace shares this entrance');
  }
  // Preserve the rest of the atlas byte for byte, including negative zero.
  const start = text.indexOf('"pads":[');
  ok(start >= 0 && text.indexOf('"pads":[', start+1) < 0);
  const at = start + '"pads":['.length;
  const next = text.slice(0,at) + JSON.stringify(pad) + (pads.length ? ',' : '') + text.slice(at);
  pads.unshift(pad);
  deepStrictEqual(JSON.parse(next), atlas);
  writeFileSync(file, next);
} else {
  deepStrictEqual(old, pad, 'Check the relative pad at Gimcheon (Gumi) Station');
}
console.log('Gimcheon (Gumi) entrance terrain samples', cells.length);
