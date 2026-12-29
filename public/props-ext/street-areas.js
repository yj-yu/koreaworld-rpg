// Real walls of the shopping streets, one small file for each area (public/data/street-walls/<area>.json, written by scripts/streets/build.mjs).
//   data/building-colors.json comes whole to every player at the start. These files come only when a tile near the area is built.
import { STREETS } from './street-areas-list.js';
const load = async url => {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(url.pathname + ' ' + r.status);
  return r.json();
};
/** Areas whose box lies within pad metres of a point */
export const streetsNear = (x, z, pad, list = STREETS) => Object.keys(list).filter(k => { const b = list[k]; return x > b[0] - pad && x < b[1] + pad && z > b[2] - pad && z < b[3] + pad; });
const linear = s => [1, 3, 5].map(o => Math.pow(parseInt(s.slice(o, o + 2), 16) / 255, 2.2));
/** [x, z, wall, roof or 0, accent or 0, cladding * 100 + windows, flags] -> the 14 numbers the chunk worker reads, as toRow() in src/worker-init-data.js writes them */
export function wallRow([x, z, wall, roof, accent, code, flags]) {
  const w = linear(wall);
  return [x, z, 4, ...w, ...(roof ? linear(roof) : [-1, 0, 0]), ...(accent ? linear(accent) : w.map(v => v * .42)), code / 100, flags];
}
/** Walls of the areas round a place. want(x, z, pad) gives a promise while a file is on its way, else nothing. rows(x, z, pad) is what has come. */
export function streetWalls(map = wallRow, list = STREETS) {
  const have = new Map(), coming = new Map();
  const get = k => {
    const url = new URL(`../data/street-walls/${k}.json`, import.meta.url);
    // Node (tests, offline builders of the PC client) has the file at hand: no waiting, so a tile is still built in one go
    if (url.protocol === 'file:') { have.set(k, JSON.parse(process.getBuiltinModule('fs').readFileSync(url, 'utf8')).walls.map(map)); return; }
    if (!coming.has(k)) coming.set(k, load(url).then(j => { have.set(k, j.walls.map(map)); }, () => {}).then(() => { coming.delete(k); })); // a file that failed is asked for again by the next tile
    return coming.get(k);
  };
  return {
    want(x, z, pad) { const miss = streetsNear(x, z, pad, list).filter(k => !have.has(k)); const wait = miss.map(get).filter(Boolean); return wait.length ? Promise.all(wait) : undefined; },
    rows(x, z, pad) { return streetsNear(x, z, pad, list).flatMap(k => have.get(k) || []); },
  };
}
