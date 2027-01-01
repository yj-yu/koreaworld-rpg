#!/usr/bin/env node
// Piers, breakwaters, quays and marinas outside Seoul for the game: data/grounds/piers.json.gz and marinas.json.gz to public/data/grounds/shore_*.bin, a row for each
// stretch of at most 56 m and for each light, boat and gangway (format in public/grounds/shore/format.js).
//   MEASURED: outlines and lines (OpenStreetMap man_made=pier, breakwater, quay, leisure=marina through Overture, ODbL), which piers float. The ground and water beside them
//   are those of the running game (data/grounds/shore.json.gz). ESTIMATED: heights, structure, armour, parapets, lights, gangways and boats.
//   lib/grounds/shore/: triangles.mjs, axis.mjs middle lines and widths    water.mjs, ground.mjs the game round them    open.mjs how open the water is
//   kinds.mjs what is built how    plan.mjs which parts stand    levels.mjs heights, cut into sites    heads.mjs lights    berths.mjs pontoons    others.mjs what is there already
// Baked last of the groups. Run: node --max-old-space-size=3000 scripts/bake-grounds-shore.mjs [--check]     --check: only compare with what is written
import { readFileSync } from 'node:fs';
import { FACES, NOTE, packRun, packThing } from '../public/grounds/shore/format.js';
import { writeGroup } from './lib/grounds/pack.mjs';
import { boatsOf, gangwaysOf } from './lib/grounds/shore/berths.mjs';
import { lightsOf } from './lib/grounds/shore/heads.mjs';
import { cut } from './lib/grounds/shore/levels.mjs';
import { createOthers } from './lib/grounds/shore/others.mjs';
import { plan } from './lib/grounds/shore/plan.mjs';
import { readShore } from './lib/grounds/shore/water.mjs';
import { xz } from './lib/korea-cells.mjs';
import { readGrounds } from './lib/grounds/source.mjs';

const DATA = new URL('../public/data/', import.meta.url);
const LIGHTHOUSE = 90; // metres round a lighthouse of the game in which no second light stands

/** near(x, z, r): a boat of public/hanriver/port-boats.js lies there */
export function moored() {
  const b = readFileSync(new URL('port-boats.bin', DATA));
  const all = Array.from({ length: b.readUInt32LE(8) }, (_, i) => [b.readInt32LE(12 + i * 10) / 10, b.readInt32LE(16 + i * 10) / 10]);
  return (x, z, r) => all.some(p => Math.abs(p[0] - x) < r && Math.hypot(p[0] - x, p[1] - z) < r);
}

function lighthouses() {
  const all = JSON.parse(readFileSync(new URL('world-static.json', DATA))).heroLandmarks.filter(h => /light/.test(h.id)).map(h => [...xz(h.lon, h.lat), (h.exclusionRadius || 20) + LIGHTHOUSE]);
  return (x, z) => all.some(([a, b, r]) => Math.hypot(a - x, b - z) < r);
}

/** items: only these of the map, for the test */
export function make(items = readGrounds('piers').items) {
  const [terrain, others, boats, count] = [readShore(), createOthers(), moored(), {}];
  const { runs, placed } = plan(items, { terrain, others, boats, marinas: readGrounds('marinas').items.map(m => m.points), count });
  const sites = runs.flatMap(r => cut({
    kind: r.form, look: r.look, faces: r.faces, water: r.water, notes: r.notes | (r.parapet[0] ? NOTE.left : 0) | (r.parapet[1] ? NOTE.right : 0),
  }, r.stations, r.marks, r.bare, r.ends));
  const lights = lightsOf(runs, lighthouses());
  const things = [...lights, ...gangwaysOf(runs, { terrain, placed, others }), ...boatsOf(runs, { terrain, placed, moored: boats })];
  return { runs, sites, things, count };
}

export function bake({ check = false } = {}) {
  const { source, release } = readGrounds('piers');
  const made = make();
  const rows = [...made.sites.map(packRun), ...made.things.map(packThing)];
  return { ...writeGroup('shore', rows, { source, release }, { check }), ...made };
}

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const { runs, sites, things, count, tiles, bytes, differ } = bake({ check });
  const kinds = {};
  for (const r of runs) {
    const k = kinds[r.form] ||= { runs: 0, km: 0, sites: 0, 'in fresh water': 0, 'armour units': 0 };
    k.runs++;
    k.km += r.long / 1000;
    k['in fresh water'] += r.river ? 1 : 0;
    k['armour units'] += r.faces.includes(FACES[3]) ? 1 : 0;
  }
  for (const s of sites) kinds[s.kind].sites++;
  for (const k of Object.values(kinds)) k.km = +k.km.toFixed(1);
  console.table(kinds);
  console.log('left out, outlines wider than 45 m and metres of the others:', count);
  console.log(['light', 'gangway', 'boat'].map(k => `${k} ${things.filter(t => t.kind === k).length}`).join(', '));
  console.log(`${sites.length + things.length} sites in ${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
