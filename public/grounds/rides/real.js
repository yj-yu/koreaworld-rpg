// The tiles of the rides, read once for both site modules (theme.js, skyline.js), and the sites of the things in them
import { versionOf } from '../motion/claims.js';
import { createStore } from '../store.js';
import { TALL, unpack } from './format.js';
import { stateOf } from './season.js';

export const store = createStore('rides', unpack);
export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};

const parts = { wheel: ['frame', 'cabins'] }; // too much for one site

/** The sites of a thing, made once so that they stay the same objects */
const sitesOf = s => (parts[s.kind] ? parts[s.kind].map(part => ({ ...s, part, k: s.k + part })) : [s]);

/** Those of one module, with the state of the season and hour as their version */
export function listed(x, z, r, env, tall) {
  const out = [];
  for (const thing of store.near(x, z, r)) {
    if (TALL.has(thing.kind) !== tall) continue;
    for (const s of thing.sites ||= sitesOf(thing)) {
      s.state = stateOf(s, env);
      s.version = versionOf(s, s.state);
      out.push(s);
    }
  }
  return out;
}
