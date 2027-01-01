// Rows of things that stand each for itself, shared by the pits and the training grounds: a thing has a kind, a place, a way it faces, a look and a few sizes.
//   After the middle (../format.js): kind, yaw in thousandths, look (0 to 15, for colours), then the sizes the kind asks for in decimetres, or as they are for whole numbers.
import { hash } from '../../nature/kit.js';

const TURN = 2 * Math.PI;

/**
 * kinds: { name: { sizes: names of its lengths, notes: names of its whole numbers, box: thing => [width along u, depth along v] of what it covers } }
 * The order of the kinds is part of the format: new ones go to the end
 */
export function codec(kinds) {
  const names = Object.keys(kinds);
  const all = names.map(name => ({ name, sizes: [], notes: [], ...kinds[name] }));
  return {
    names,
    boxOf: thing => kinds[thing.kind].box(thing),
    pack(thing) {
      const { sizes, notes } = all[names.indexOf(thing.kind)];
      return [names.indexOf(thing.kind), Math.round(((thing.yaw || 0) % TURN + TURN) % TURN * 1000), thing.look || 0, ...sizes.map(k => Math.round(thing[k] * 10)), ...notes.map(k => thing[k])];
    },
    unpack(row, x, z) {
      const { name, sizes, notes, box } = all[row[2]];
      const site = { kind: name, x, z, yaw: row[3] / 1000, look: row[4], seed: Math.floor(hash(Math.round(x * 10), Math.round(z * 10), 57) * 1e6) };
      sizes.forEach((k, i) => { site[k] = row[5 + i] / 10; });
      notes.forEach((k, i) => { site[k] = row[5 + sizes.length + i]; });
      const [w, d] = box(site);
      site.r = Math.hypot(w, d) / 2;
      site.k = `${name}${Math.round(x * 10)},${Math.round(z * 10)}`;
      site.piece = { shape: name, w, d }; // as public/countryside/works/ground.js asks for
      return site;
    },
  };
}

/** Validate the fixed layout of a codec row before its site is made on approach. */
export function rowCheck(kinds) {
  const lengths = Object.values(kinds).map(({ sizes = [], notes = [] }) => 5 + sizes.length + notes.length);
  return row => lengths[row[2]] === row.length;
}
