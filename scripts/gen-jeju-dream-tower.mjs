// Jeju Dream Tower. Source links and approximation limits in the asset notes
// and audit/regional-landmarks/jeju-city.md. Build from the repository root.
import { readFileSync, writeFileSync } from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';
import { registerFiles } from './watermark-assets.mjs';
import { id, collision } from './lib/jeju-city/nohyeong.mjs';
import { glazing } from './lib/jeju-city/dream-glass.mjs';
import { base } from './lib/jeju-city/dream-podium.mjs';
import { terrace } from './lib/jeju-city/dream-pool.mjs';
import { towers } from './lib/jeju-city/dream-towers.mjs';

// Keep the rebuild patch in sync with the live collision. Preserve numeric
// literals, whitespace and the order of every other landmark in both files.
function update(path, select, format, changes) {
  const original = readFileSync(path, 'utf8');
  const [record, duplicate] = select(JSON.parse(original));
  if (!record || duplicate) throw Error('Expected one ' + id + ' in ' + path);
  const before = format(record), after = format(changes(record));
  if (!original.includes(before) || original.indexOf(before) !== original.lastIndexOf(before))
    throw Error('Check landmark serialisation in ' + path);
  if (before !== after) writeFileSync(path, original.replace(before, () => after));
}

const L = glazing();
base(L);
towers(L);
terrace(L);
const stats = await exportLeveled({ ...L, everyDevice: true, fineMargin: 75 }, id, { finish: L.finish });
registerFiles(['public/models/heroes/' + id + '.glb']);
const details = { coll: collision, yOff: 0 };
const indent = obj => JSON.stringify(obj, null, 1).replaceAll('\n', '\n ')
  .replace(/\[\s*(-?[\d.]+(?:,\s+-?[\d.]+)*)\s*\]/g, (_, v) => '[' + v.replace(/\s+/g, ' ') + ']');
const why = 'Separate tower walls over the common pool deck, a recessed delivery loop and three fountain rims. ' +
  'See the Jeju city survey for source outlines and approximations.';
update('scripts/patches/honam-overrides.json', data => [data[id]], indent,
  entry => ({ ...entry, why, meta: { ...entry.meta, ...details } }));
update('public/data/landmarks-meta.json', data => data.meta.filter(m => m.id === id), JSON.stringify,
  entry => ({ ...entry, ...details }));
// Keep the same four skyline boxes. Centre the two upper masses on
// their respective wings so they stay apart at the streaming boundary.
const skyline = [
  ['b', -6, -4.25, 0, 119, 66.25, 115, 0, 0xc8ccd0],
  ['b', 37, -4.25, -67, 36, 66.25, 22, .05, 0x376478],
  ['b', 37, 62, -38.6, 41, 107, 79, .014, 0x36778a],
  ['b', 1, 62, 36.5, 77, 107, 35, .088, 0x447e90],
];
update('public/data/landmarks-meta.json', data => [data.farShapes[id]], JSON.stringify,
  () => skyline);
console.log(stats);
