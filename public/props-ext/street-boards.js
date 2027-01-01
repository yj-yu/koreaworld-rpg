// Colours of the shop signs of a street as seen on the road view (public/data/street-boards/<area>.json, written by scripts/streets/build.mjs from
//   data/streets/<area>/boards.json). src/streamer.js waits for the files of a tile before it hangs the signs, src/signs.js asks for the colours by place.
import { BOARDS, STREETS } from './street-areas-list.js';
import { streetsNear } from './street-areas.js';
import * as real from './street-signs.js';
export { real };
const have = new Map(), coming = new Map(), REACH = 2.3, cell = v => Math.floor(v / 4), key = (a, b) => a * 65536 + b, near = Object.fromEntries(BOARDS.map(k => [k, STREETS[k]]));
export function add(k, { boards }) {
  const grid = new Map();
  for (const [x, z, face, board, letters, raised] of boards) {
    const f = face * Math.PI / 180, id = key(cell(x), cell(z)), row = { x, z, nx: Math.sin(f), nz: -Math.cos(f), look: [board, letters, raised] };
    if (grid.has(id)) grid.get(id).push(row); else grid.set(id, [row]);
  }
  have.set(k, grid);
}
/** A promise while files for a tile of 500 m are on their way, else nothing. A file that failed is asked for again by the next tile */
export function want(tx, tz) {
  const wait = streetsNear(tx * 500 + 250, tz * 500 + 250, 255, near).filter(k => !have.has(k)).map(k => {
    if (!coming.has(k)) coming.set(k, fetch(new URL(`../data/street-boards/${k}.json`, import.meta.url), { signal: AbortSignal.timeout(8000) }).then(r => { if (!r.ok) throw Error(k); return r.json(); })
      .then(j => add(k, j)).catch(() => {}).finally(() => coming.delete(k)));
    return coming.get(k);
  });
  const signs = real.want(tx, tz); if (signs) wait.push(signs);
  return wait.length ? Promise.all(wait) : undefined;
}
/** [board, letters, raised] of the shop front there that looks the same way */
export function paintAt(x, z, nx, nz) {
  let best, bd = REACH;
  for (const grid of have.values()) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const r of grid.get(key(cell(x) + a, cell(z) + b)) || []) {
    const d = Math.hypot(r.x - x, r.z - z);
    if (d < bd && r.nx * nx + r.nz * nz > .9) { bd = d; best = r.look; }
  }
  return best;
}
