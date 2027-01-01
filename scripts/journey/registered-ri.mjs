// Only for the offline rural ride guide. A stop bearing a village name
// does not establish a location for the village or its administrative office.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { hamletName } from '../regional-services/hamlet-names.mjs';

const source = new URL('../../data/places/registered-ri.json.gz', import.meta.url);
const names = JSON.parse(gunzipSync(readFileSync(source), { maxOutputLength: 512000 }));

export function ruralLabel(raw, township) {
  const conventional = hamletName(raw);
  if (conventional) return conventional;
  // No suffix stripping or approximate matches. Even an exact name can
  // belong to many counties, so require the full SGIS township key.
  if (!Object.hasOwn(names, township)) return;
  if (names[township].includes(raw)) return raw;
}
