// Places that have their own model instead of a shared one from a catalog.
import fs from 'node:fs';
import path from 'node:path';

export const BESPOKE_DIR = path.resolve(import.meta.dirname, '../regional-landmarks/bespoke');
export const bespokeSites = () => fs.readdirSync(BESPOKE_DIR).filter(f => f.endsWith('.json')).sort()
  .map(f => ({ file: f, ...JSON.parse(fs.readFileSync(path.join(BESPOKE_DIR, f), 'utf8'), (_k, v) => v === 0 ? 0 : v) })); // a generator's -0 becomes 0
const ids = new Set(fs.readdirSync(BESPOKE_DIR).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)));
// The buildings of a district stand where they really stand, wall to wall if need be (tests/daejeon-districts.mjs looks for overlaps).
// The distance kept between places that share a model is not meant for them.
const REUSABLE_DIR = path.resolve(import.meta.dirname, '../regional-landmarks/reusable');
for (const f of ['daejeon-districts.json']) for (const e of JSON.parse(fs.readFileSync(path.join(REUSABLE_DIR, f), 'utf8')).landmarks) ids.add(e.hero.id);
export const sharedOnly = landmarks => landmarks.filter(e => !ids.has(e.hero.id));
