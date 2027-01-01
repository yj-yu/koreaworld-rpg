import { inspect } from './lib/forum-hall.mjs';
import * as site0 from '../public/places/ueco.js';
import { build } from '../public/places/ueco-inside.js';
await inspect(
  'ueco',
  site0.create,
  site0.venue,
  build,
  [4, 4, 1],
  1440,
  Array.from({ length: 4 }, () => [36, 54, 12]),
);
