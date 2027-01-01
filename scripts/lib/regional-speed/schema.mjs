// What the baked speed files must look like. Shared by scripts/bake-regional-speed.mjs (before it writes) and tests/regional-speed.mjs.
import { decodeSpeed, encodeSpeed, CELL, SIDE, TILE, HEADINGS } from '../../../public/traffic-ext/speed-survey/codec.js';
import { LIMITS } from './parse.mjs';
import { SIDO } from '../power-plants-province.mjs';

const fail = (what, why) => { throw Error(`${what}: ${why}`); };

// Returns the samples of a tile in world metres (the middle of each sample's metre).
export function validateTile(id, bytes) {
  if (!/^-?\d+_-?\d+$/.test(id)) fail(id, 'not a tile name');
  const [gx, gz] = id.split('_').map(Number), t = decodeSpeed(bytes), out = [];
  if (!t.n) fail(id, 'an empty tile is not written');
  for (let c = 0; c < SIDE * SIDE; c++) for (let i = t.start[c]; i < t.start[c + 1]; i++) {
    const lx = t.data[i * 3], lz = t.data[i * 3 + 1], h = t.data[i * 3 + 2] >> 4, kmh = (t.data[i * 3 + 2] & 15) * 10;
    if (lx >= CELL || lz >= CELL) fail(id, 'a sample outside its cell');
    if (h >= HEADINGS) fail(id, 'heading step ' + h);
    if (!LIMITS.includes(kmh)) fail(id, kmh + ' km/h is not a limit a sign carries');
    out.push({ x: gx * TILE + (c % SIDE) * CELL + lx + .5, z: gz * TILE + Math.floor(c / SIDE) * CELL + lz + .5, h, kmh });
  }
  // one way to write a tile: the stored bytes are the encoder's own
  if (Buffer.compare(Buffer.from(encodeSpeed(id, out)), Buffer.from(bytes))) fail(id, 'not in the encoder\'s order');
  return out;
}

export function validateIndex(j, files) {
  if (j.size !== TILE) fail('index', 'tile size');
  if (j.license !== 'ODbL-1.0' || !/OpenStreetMap/.test(j.source || '')) fail('index', 'source and licence');
  if (!/^\d{4}-\d\d-\d\dT[\d:]+Z$/.test(j.osmBase || '')) fail('index', 'OSM base time');
  if (!Array.isArray(j.tiles) || !j.tiles.length) fail('index', 'tiles');
  const want = j.tiles.map(t => t + '.bin').sort(), have = files.filter(f => f.endsWith('.bin')).sort();
  if (want.join() !== have.join()) fail('index', 'the list and the files differ');
  if (new Set(j.tiles).size !== j.tiles.length) fail('index', 'a tile listed twice');
}

export function validateCoverage(j) {
  const rows = [...Object.entries(j.provinces || {}), ['total', j.total]];
  if (Object.keys(j.provinces || {}).join() !== SIDO.join()) fail('coverage', 'the 17 provinces in order');
  for (const [name, r] of rows) {
    for (const k of ['mainKm', 'mainPostedKm', 'backKm', 'backPostedKm', 'osmKm', 'osmUsedKm', 'mainShare', 'matchRate']) if (!(Number.isFinite(r?.[k]) && r[k] >= 0)) fail('coverage ' + name, k);
    if (r.mainPostedKm > r.mainKm || r.backPostedKm > r.backKm || r.osmUsedKm > r.osmKm || r.mainShare > 1 || r.matchRate > 1) fail('coverage ' + name, 'a part larger than its whole');
  }
  if (!(j.samples > 0) || !(j.tiles > 0) || !(j.bytes > 0) || !(j.largest > 0)) fail('coverage', 'counts');
}
