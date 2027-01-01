import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspect } from './lib/forum-hall.mjs';
import * as site1 from '../public/places/dcc-2.js';
import * as site0 from '../public/places/dcc.js';
import { build } from '../public/places/dcc-inside.js';
await inspect(
  'dcc',
  site0.create,
  site0.venue,
  build,
  [4, 1],
  1500,
  Array.from({ length: 4 }, () => [16.56125, 36.66, 10.3]),
);
await inspect('dcc-2', site1.create, site1.venue, build, [4], 0, [
  [32.54, 75, 12],
  [32.68, 75, 12],
  [32.68, 75, 12],
  [32.54, 75, 17.5],
]);

// Door prompts, the solid plaza and its stairs must follow the raised GLB.
const meta = JSON.parse(readFileSync('public/data/landmarks-meta.json')).meta.find(m => m.id === site0.venue.id);
const source = JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/civic-daejeon-convention.json'));
assert.deepEqual(meta, source.meta);
assert.equal(meta.groundFill, true);
assert.equal(meta.plat[0].h, meta.yOff + 0.1);
assert.equal(meta.plat[1].slope[0], meta.plat[0].h);
for (const d of site0.venue.doors) assert.equal(d.y, meta.plat[0].h);
