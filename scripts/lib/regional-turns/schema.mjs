// What the baked turn files must look like. Shared by scripts/bake-regional-turns.mjs (before it writes) and tests/regional-turns.mjs.
import { decodeTurns, encodeTurns, TILE } from '../../../public/traffic-ext/turn-rules/codec.js';
import { SIDO, TURNS } from './coverage.mjs';

const fail = (what, why) => { throw Error(`${what}: ${why}`); };

// Returns the rules of a tile.
export function validateTile(id, bytes) {
  if (!/^-?\d+_-?\d+$/.test(id)) fail(id, 'not a tile name');
  const rules = decodeTurns(id, bytes);
  if (!rules.length) fail(id, 'an empty tile is not written');
  if (Buffer.compare(Buffer.from(encodeTurns(id, rules)), Buffer.from(bytes))) fail(id, 'not in the encoder\'s order');
  return rules;
}
export function validateIndex(j, files) {
  if (j.size !== TILE) fail('index', 'tile size');
  if (j.license !== 'ODbL-1.0' || !/OpenStreetMap/.test(j.source || '')) fail('index', 'source and licence');
  if (!/^\d{4}-\d\d-\d\dT[\d:]+Z$/.test(j.osmBase || '')) fail('index', 'OSM base time');
  const want = (j.tiles || []).map(t => t + '.bin').sort(), have = files.filter(f => f.endsWith('.bin')).sort();
  if (!want.length || want.join() !== have.join() || new Set(want).size !== want.length) fail('index', 'the list and the files differ');
}
export function validateCoverage(j) {
  if (Object.keys(j.provinces || {}).join() !== SIDO.join()) fail('coverage', 'the 17 provinces in order');
  const rows = Object.values(j.provinces);
  for (const [name, r] of [...Object.entries(j.provinces), ['total', j.total]]) {
    if (r.matched + r.closed < r.kept || r.kept + r.closed !== r.matched || r.matched > r.movements) fail('coverage ' + name, 'counts do not add up');
    if (TURNS.reduce((n, k) => n + r[k], 0) !== r.kept) fail('coverage ' + name, 'kinds of turn do not add up');
  }
  for (const k of ['movements', 'matched', 'closed', 'kept']) if (rows.reduce((n, r) => n + r[k], 0) !== j.total[k]) fail('coverage', k + ' total');
}
