// What the tests of masts and standing things share: rows of a group as they are written, ground to build on, and a site built with its solid parts
import { readFileSync } from 'node:fs';
import { TILE, decodeTile, tileName } from '../../public/grounds/format.js';
import { createStore } from '../../public/grounds/store.js';
import { DIR } from '../../scripts/lib/grounds/pack.mjs';

const read = name => readFileSync(DIR + '/' + name);

/** Everything of a group, decoded, square by square, so that the ground round it is read once */
export function written(group, decode) {
  const list = JSON.parse(read('index.json')).groups[group];
  const all = [];
  for (let i = 0; i < list.length; i += 2) {
    const [gx, gz] = [list[i], list[i + 1]];
    for (const row of decodeTile(read(tileName(group, gx, gz)))) all.push(decode(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10));
  }
  const square = s => [s.x, s.z].map(v => Math.floor(v / 2000));
  return all.map(s => ({ s, q: square(s) })).sort((a, b) => a.q[0] - b.q[0] || a.q[1] - b.q[1]).map(o => o.s);
}

/** Level, sloping and rough ground */
export const LANDS = {
  level: () => 20,
  slope: (x, z) => 60 + .14 * (x % 1000) - .1 * (z % 1000),
  rough: (x, z) => 20 + .7 * Math.sin(x / 9) * Math.cos(z / 11),
};

/** The theme with a place for solid outlines, which the plain stand-in of tests/lib/countryside.mjs does not have. colls: those of the last build */
export function withSolids(theme) {
  const own = { ...theme, colls: [], build(site, env, out) {
    own.colls = out.coll = [];
    return theme.build(site, env, out);
  } };
  return own;
}

/** A store that reads the written tiles. asked: the names it asked for */
export function fileStore(group, decode) {
  const asked = [];
  const store = createStore(group, decode, { get: async name => {
    asked.push(name);
    return name.endsWith('.json') ? JSON.parse(read(name)) : new Uint8Array(read(name));
  } });
  return { store, asked };
}
