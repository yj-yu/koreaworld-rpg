// More Geoje and Tongyeong landmarks, each with a standard version and close-up detail.
// Usage: node scripts/gen-south-coast-details.mjs [id ...]
import { exportLeveled } from './lib/leveled-kit.mjs';
import { powPark } from './lib/south-coast/pow-park.mjs';

import { okpo } from './lib/south-coast/okpo.mjs';

import { nojasan } from './lib/south-coast/nojasan.mjs';
import { jisimdo } from './lib/south-coast/jisimdo.mjs';
import { parkkyongni } from './lib/south-coast/parkkyongni.mjs';
import { marina } from './lib/south-coast/marina.mjs';
const BUILD = {
  'memorial-geoje-pow-park': powPark,
  'ancient-geoje-okpo-victory': okpo,
  'obs-geoje-panorama': nojasan,
  'geoje-jisimdo-lighthouse': jisimdo,
  'lit-tongyeong-parkkyongni': parkkyongni,
  'marina-tongyeong-donam': marina,
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(BUILD)) {
  if (!BUILD[id]) throw Error(`unknown id ${id}`);
  console.log(JSON.stringify(await exportLeveled(BUILD[id](), id)));
}
