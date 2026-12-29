// The file public/data/country/irrigation.json, shared by the bake (scripts/bake-country-irrigation.mjs) and the game.
//   canals: { 'gx_gz': [x, z, turn, size, ...] } for tiles of TILE metres: the middle in half metres from the north west corner, the direction in tenths of a
//     degree, and twice the length in metres, plus one for a flume on legs. +x runs along the canal and the farm road lies on its side of -z.
//   banks: [[kind, x, z, name], ...] a dry place beside the water, name: 0 where the place has none of its own
export const TILE = 8000;
export const KINDS = ['drain', 'lift', 'sluice'];
const PER = 4;

const round = Math.round;
const DEGREE = Math.PI / 1800;

export function encode({ canals, banks }) {
  const tiles = {};
  for (const c of canals) {
    const gx = Math.floor(c.x / TILE);
    const gz = Math.floor(c.z / TILE);
    const turn = (round(c.yaw / DEGREE) % 3600 + 3600) % 3600;
    (tiles[gx + '_' + gz] ||= []).push(round((c.x - gx * TILE) * 2), round((c.z - gz * TILE) * 2), turn, c.length * 2 + (c.raised ? 1 : 0));
  }
  return { canals: tiles, banks: banks.map(b => [KINDS.indexOf(b.kind), round(b.x), round(b.z), b.name || 0]) };
}

/** The canals of one tile */
export function canalsOf(key, list) {
  const [gx, gz] = key.split('_').map(Number);
  const out = [];
  for (let i = 0; i < list.length; i += PER) {
    const x = gx * TILE + list[i] / 2;
    const z = gz * TILE + list[i + 1] / 2;
    out.push({ x, z, yaw: list[i + 2] * DEGREE, length: list[i + 3] >> 1, raised: (list[i + 3] & 1) === 1 });
  }
  return out;
}

export const bankOf = ([kind, x, z, name]) => ({ kind: KINDS[kind], x, z, name: name || '' });
