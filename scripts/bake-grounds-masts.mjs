#!/usr/bin/env node
// The mapped masts, tanks, silos, water towers and lookout towers outside Seoul that no building of the game stands for -> public/data/grounds/masts_*.bin
//   MEASURED: place and outline (OpenStreetMap through Overture, ODbL), heights where they are mapped. ESTIMATED: see lib/grounds/masts/decide.mjs.
//   node scripts/bake-grounds-masts.mjs [--check]     --check: only compare with what is written
import { pathToFileURL } from 'node:url';
import { packMast } from '../public/grounds/masts/format.js';
import { landAt } from './bake-salt-pans.mjs';
import { decide, shapeOf } from './lib/grounds/masts/decide.mjs';
import { createPlaces } from './lib/grounds/masts/places.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { readGrounds } from './lib/grounds/source.mjs';

const SQUARE = 2000;
const WATER = new Set([3, 10]); // land cover

export function plan() {
  const { items, source, release } = readGrounds('masts');
  const places = createPlaces();
  const lost = {};
  const lose = (kind, why) => {
    lost[why] ||= {};
    lost[why][kind] = (lost[why][kind] || 0) + 1;
  };
  const shapes = items.map(s => ({ ...s, shape: shapeOf(s.points) }));
  // square by square, the larger of two at the same place first
  const at = ({ shape }) => [shape.x, shape.z].map(v => Math.floor(v / SQUARE));
  shapes.sort((a, b) => at(a)[0] - at(b)[0] || at(a)[1] - at(b)[1] || b.shape.r - a.shape.r || (a.id < b.id ? -1 : 1));
  const masts = [];
  for (const s of shapes) {
    const { x, z } = s.shape;
    const before = places.taken(x, z);
    if (before) {
      lose(s.kind, before);
      continue;
    }
    const cover = landAt(x, z)?.cover;
    let mast = decide({ ...s, cover, houses: places.houses(x, z) });
    const why = mast.why || places.why(mast) || (WATER.has(cover) ? 'in water' : null);
    if (why) {
      lose(s.kind, why);
      continue;
    }
    if (mast.kind === 'guyed') {
      const yaw = places.guyed(mast);
      mast = yaw === null ? { ...mast, kind: 'lattice', r: 2 } : { ...mast, yaw };
    }
    places.keep(mast);
    masts.push(mast);
  }
  return { masts, lost, mapped: items.length, source, release };
}

export function bake({ check = false } = {}) {
  const { masts, lost, mapped, source, release } = plan();
  return { ...writeGroup('masts', masts.map(m => ({ x: m.x, z: m.z, row: packMast(m) })), { source, release }, { check }), masts, lost, mapped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  const { masts, lost, mapped, tiles, bytes, differ } = bake({ check });
  const tally = {};
  for (const m of masts) tally[m.kind] = (tally[m.kind] || 0) + 1;
  console.log(`masts: ${masts.length} kept of ${mapped}:`, JSON.stringify(tally));
  for (const [why, of] of Object.entries(lost)) console.log(`  left out, ${why}: ${Object.values(of).reduce((a, b) => a + b)}`, JSON.stringify(of));
  console.log(`${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
