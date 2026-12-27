// Loads the tiles of surveyed rest areas around a chunk. At most KEEP stay in memory (about 15 KB each before decoding). Where a tile cannot be read the caller gets null and
// keeps the estimated layout, and it is asked for again after RETRY ms.
import { decodeRests, TILE } from './codec.js';

const KEEP = 10, RETRY = 30000, AROUND = 1500, CHUNK = 500, { floor } = Math;
export function createRestStore({ base = new URL('./tiles/', import.meta.url), fetcher = (...a) => fetch(...a), now = () => performance.now() } = {}) {
  const files = new Map(); let index = null, asked = -Infinity;
  const get = async name => { const r = await fetcher(new URL(name, base).href); if (!r.ok) throw Error('Missing ' + name); return r; };
  function names() {
    if (!index && now() - asked > RETRY) { asked = now(); get('index.json').then(r => r.json()).then(j => { if (j.size === TILE) index = new Set(j.tiles); }).catch(() => { asked = now(); failed = true; }); failed = false; }
    return index;
  }
  let failed = false;
  function tile(k) {
    let f = files.get(k);
    if (!f || f.bad && now() - f.at > RETRY) {
      f = { at: now(), sites: null, bad: false };
      get(k + '.bin').then(r => r.arrayBuffer()).then(b => { f.sites = decodeRests(b); }).catch(() => { f.bad = true; f.at = now(); });
    }
    files.delete(k); files.set(k, f);
    // Never the ones on their way: chunks of two places at once would start them over and over.
    if (files.size > KEEP) for (const [q, v] of files) if (files.size > KEEP && q !== k && (v.sites || v.bad)) files.delete(q);
    return f;
  }
  // Sites whose place lies within AROUND of a chunk: a list, undefined while still on the way, null when it cannot be had.
  const at = (tx, tz) => {
    const has = names(); if (!has) return failed ? null : undefined;
    const x = tx * CHUNK, z = tz * CHUNK, out = []; let wait = false, bad = false;
    for (let i = floor((x - AROUND) / TILE); i <= floor((x + CHUNK + AROUND) / TILE); i++) for (let j = floor((z - AROUND) / TILE); j <= floor((z + CHUNK + AROUND) / TILE); j++) if (has.has(i + '_' + j)) {
      const f = tile(i + '_' + j);
      if (f.sites) { for (const s of f.sites) if (s.x > x - AROUND && s.x < x + CHUNK + AROUND && s.z > z - AROUND && s.z < z + CHUNK + AROUND) out.push(s); } else if (f.bad) bad = true; else wait = true;
    }
    return bad ? null : wait ? undefined : out;
  };
  // Settled one way or the other.
  at.ready = async (tx, tz) => { while (at(tx, tz) === undefined) await new Promise(r => setTimeout(r, 30)); };
  return at;
}
// The one store the page uses: the drawn rest areas and the trees that must keep off them.
let shared = null;
export const restStore = () => shared ??= createRestStore();
