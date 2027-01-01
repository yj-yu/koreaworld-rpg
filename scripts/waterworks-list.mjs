// Writes what follows from public/data/waterworks: the rows of public/waterworks/list.js, and the circles of public/data/landmark-tree-clear.json that keep the
// trees of the map off the bodies of the dams and the chutes beside them. Run it after a change of the data. --check: only says whether it is up to date.
import fs from 'node:fs';
import { createAxis } from '../public/waterworks/axis.js';
import { lonLatXZ, wakeOf } from './lib/waterworks.mjs';

const CHECK = process.argv.includes('--check');
const LIST = 'public/waterworks/list.js';
const TREES = 'public/data/landmark-tree-clear.json';
const NOTE = '댐 몸체';
const { xz, latLon } = lonLatXZ;
const works = f => JSON.parse(fs.readFileSync(`public/data/waterworks/${f}.json`, 'utf8')).works;

function save(file, text) {
  if (fs.readFileSync(file, 'utf8') === text) return;
  if (CHECK) { console.error(`${file} is out of date: node scripts/waterworks-list.mjs`); process.exitCode = 1; } else fs.writeFileSync(file, text);
}

let list = fs.readFileSync(LIST, 'utf8');
for (const file of ['dams', 'weirs', 'barrages']) {
  const rows = works(file).map(w => `    ['${w.id}', ${w.at[0]}, ${w.at[1]}, ${wakeOf(w)}],`).join('\n');
  list = list.replace(new RegExp(`(\\n  ${file}: \\[)[^]*?\\n  \\],`), `$1\n${rows}\n  ],`);
}
save(LIST, list);

const raw = fs.readFileSync(TREES, 'utf8');
const trees = JSON.parse(raw);
const circles = [];
for (const w of works('dams')) {
  if (w.body) continue; // the model has its own
  const axis = createAxis(w, xz);
  const slope = w.type === 'cfrd' ? 1.4 : w.type === 'gravity' || w.type === 'arch' ? .8 : 1.9;
  const reach = Math.min(110, w.high * slope); // the foot of the downstream face
  const r = Math.max(24, Math.min(46, reach / 2 + 8));
  for (let s = 0; s <= axis.L + 1; s += axis.L / Math.ceil(axis.L / (r * 1.4))) {
    for (let d = 8; d < reach; d += r * 1.4) {
      const near = Math.min(s, axis.L - s) / axis.L; // the valley is a V: less body near its ends
      if (d > 20 && d > reach * (.25 + near * 2.4)) continue;
      const [lat, lon] = latLon(...axis.world(s, d));
      circles.push([+lat.toFixed(6), +lon.toFixed(6), Math.round(r), NOTE]);
    }
  }
}
const first = trees.circles.findIndex(c => c[3] === NOTE);
const others = trees.circles.filter(c => c[3] !== NOTE);
others.splice(first < 0 ? others.length >> 1 : first, 0, ...circles);
save(TREES, JSON.stringify({ ...trees, circles: others }, null, 2) + raw.slice(raw.trimEnd().length)); // the end of the file stays as it was
console.log(`${circles.length} circles without trees`);
