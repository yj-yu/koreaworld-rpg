// Rebuild after python3 scripts/blender/gen_hero_terminal_gangneung.py.
// node scripts/regional-landmarks/gangwon/grade-terminal.mjs --write
// Eight samples under the shared stair and the foot of the west ramp.
// Keep the nearest terrain node at the origin as a relative reference.
// The road and the other lots retain their original elevations.
import { deepStrictEqual, ok } from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const id = 'terminal-gangneung';
const read = file => readFileSync(file, 'utf8');
const data = name => new URL('../../../public/data/' + name + '.json', import.meta.url);
const catalog = JSON.parse(read(new URL('./r3-gangneung.json', import.meta.url)));
const { meta: selected } = catalog.landmarks.find(site => site.hero.id === id);
ok(selected.walkSlope && selected.plat.length && selected.coll.length);
const write = process.argv.includes('--write');

const atlasFile = data('korea-atlas'), source = read(atlasFile);
const atlas = JSON.parse(source), { pads } = atlas.cfg;
const cell = (x,z) => (z + 21020) / 10 * 105 + (x - 166980) / 10;
const anchor = cell(167770, -20860);
const cells = [167760,167770,167780,167790].flatMap(x =>
  [-20900,-20890].map(z => [cell(x,z)-anchor,-3]));
const pad = [167,-21,anchor,cells,0,[],[],null];
const old = pads.find(([x,z,a]) => x === 167 && z === -21 && a === anchor);
let next = source;
if (write && !old) {
  const used = new Set([anchor, ...cells.map(([i]) => i+anchor)]);
  for (const [x,z,a,list] of pads) if (x === 167 && z === -21) {
    ok(!list.some(([i]) => used.has(a+i)), 'Overlapping Gangneung terrain edits');
  }
  // Keep all other numbers and negative zeros byte for byte.
  const marker = '"pads":[', index = source.indexOf(marker);
  ok(index >= 0 && source.indexOf(marker, index+1) < 0);
  const p = index + marker.length;
  next = source.slice(0,p) + JSON.stringify(pad) + (pads.length ? ',' : '') + source.slice(p);
  pads.unshift(pad);
  deepStrictEqual(JSON.parse(next), atlas);
} else {
  deepStrictEqual(old, pad, 'Gangneung stair terrain');
}

// Only the generated fields come from this site. Preserve unrelated tuning.
const file = data('landmarks-meta'), raw = read(file);
const entries = JSON.parse(raw), row = entries.meta.find(e => e.id === id);
const fields = ['r','coll','plat','walkSlope','groundOffset','viewColl','viewWalls'];
const token = JSON.stringify(row);
ok(row && row.ry === selected.ry && row.glb === selected.glb);
for (const field of fields) {
  if (write) row[field] = selected[field];
  else deepStrictEqual(row[field], selected[field], id + ' ' + field);
}
if (write) {
  ok(raw.indexOf(token) >= 0 && raw.indexOf(token) === raw.lastIndexOf(token), 'Gangneung metadata token');
  const data = raw.replace(token, JSON.stringify(row));
  deepStrictEqual(JSON.parse(data), entries);
  if (data !== raw) writeFileSync(file, data);
  if (next !== source) writeFileSync(atlasFile, next);
}
console.log(id, cells.length, 'relative samples,', row.plat.length, 'walkable surfaces');
