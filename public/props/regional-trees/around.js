// The surveyed street trees around the player: the tiles within RANGE, none elsewhere. The index comes with the first of them.
import { TILE, decodeTrees } from './codec.js';

const RANGE = 1400;   // m: the furthest street trees drawn as trees, and the way until the next look
const LEAVE = 600;    // m further before a tile is let go, so a walk along its edge does not fetch it twice
const LOOK = 200;     // m between two looks
const RETRY = 20;     // s before a file that failed is asked for again

const get = f => fetch(new URL('../../data/regional-street-trees/' + f, import.meta.url)).then(r => {
  if (!r.ok) throw Error(f + ' ' + r.status);
  return f.endsWith('.json') ? r.json() : r.arrayBuffer();
});

// changed(): surveyed ground came in, so the streets around should be planted again
export function createSurvey({ changed = () => {}, read = get } = {}) {
  const tiles = new Map();
  let index = null, lastX = Infinity, lastZ = Infinity, wait = 0, dead = false;
  const list = () => index ||= read('index.json').then(j => new Set(j.tiles)).catch(e => { index = null; throw e; });
  const load = async id => {
    const entry = { code: null };
    tiles.set(id, entry);
    try {
      if (!(await list()).has(id)) return;
      const code = decodeTrees(await read(id + '.bin'));
      if (dead || tiles.get(id) !== entry || !code) return; // left before it came, or written by another build
      entry.code = code;
      changed();
    } catch {
      if (tiles.get(id) === entry) { tiles.delete(id); wait = RETRY; }
    }
  };
  // seek false: only lets go of what is out of range, for a player in Seoul
  const follow = (x, z, dt = 0, seek = true) => {
    const due = wait > 0 && (wait -= dt) <= 0;
    if (dead || !due && Math.hypot(x - lastX, z - lastZ) < LOOK) return;
    lastX = x; lastZ = z;
    const away = (id, v = id.split('_').map(n => n * TILE)) => Math.max(v[0] - x, x - v[0] - TILE, v[1] - z, z - v[1] - TILE);
    for (const id of tiles.keys()) if (away(id) > RANGE + LEAVE) tiles.delete(id);
    if (!seek || wait > 0) return;
    const cell = v => Math.floor(v / TILE);
    for (let i = cell(x - RANGE); i <= cell(x + RANGE); i++) for (let j = cell(z - RANGE); j <= cell(z + RANGE); j++) if (!tiles.has(i + '_' + j)) load(i + '_' + j);
  };
  return {
    follow,
    // 1 to 5 a surveyed species, 0 surveyed and bare, -1 not surveyed or not here yet
    at: (x, z) => tiles.get(Math.floor(x / TILE) + '_' + Math.floor(z / TILE))?.code?.(x, z) ?? -1,
    held: () => [...tiles].filter(([, t]) => t.code).map(([id]) => id),
    dispose() { dead = true; tiles.clear(); },
  };
}
