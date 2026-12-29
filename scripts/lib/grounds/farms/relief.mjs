// The heights of a farm (data/grounds/farms-relief.json.gz, scripts/fetch-farms-relief.mjs), which are those of the running game
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { reliefOf } from '../pits/relief.mjs';

const FILE = new URL('../../../../data/grounds/farms-relief.json.gz', import.meta.url);
let all = null;
export const heightsOf = id => reliefOf(id, all ||= JSON.parse(gunzipSync(readFileSync(FILE))));
