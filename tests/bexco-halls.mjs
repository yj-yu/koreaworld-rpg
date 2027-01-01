import { inspect } from './lib/forum-hall.mjs';
import * as site1 from '../public/places/bexco-2.js';
import * as site0 from '../public/places/bexco.js';
import { build } from '../public/places/bexco-inside.js';
await inspect(
  'bexco',
  site0.create,
  site0.venue,
  build,
  [5, 1],
  4002,
  [81, 40.5, 40.5, 40.5, 40.5].map((w) => [w, 108, 12.5]),
);
await inspect(
  'bexco-2',
  site1.create,
  site1.venue,
  build,
  [6, 5],
  0,
  [33, 38, 31, 38, 31, 36].map((w) => [w, 48, 12]),
);
