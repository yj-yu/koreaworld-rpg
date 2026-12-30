// Run on the ungraded 1 m file described in docs/places/nodeul-island.md.
// The lawn level, floor plans and paths are documented there.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { setHanRiverData } from '../src/hanriver.js';
import { editBank } from './lib/han-meter.mjs';
import { fillApproach, targets } from './lib/nodeul-plan.mjs';
import { makeLattice } from './lib/nodeul-lattice.mjs';
import { grade, trim } from './lib/nodeul-slopes.mjs';

const data = new URL('../public/', import.meta.url);
const file = new URL('chunks/height_-2_5.bin', data);
const [action, source] = process.argv.slice(2);
if (!source || !['--check', '--write'].includes(action)) {
  throw Error('Pass --check or --write followed by the ungraded Nodeul survey file');
}

setHanRiverData(JSON.parse(readFileSync(new URL('data/han-river.json', data))));
const chunks = ['-4_10', '-3_10'].map(key => decodeChunk(readFileSync(new URL('chunks/c_' + key + '.bin', data)), true));
const input = readFileSync(source);
const { tile, original, encode } = editBank(input);
assert.equal(tile.tx, -2);
assert.equal(tile.tz, 5);
assert.equal(tile.fine.size, 115);
fillApproach(tile);
const lattice = makeLattice(tile);
targets(lattice.points, original);
grade(lattice, chunks);
lattice.commit();
trim(lattice);
const output = Buffer.from(encode());
const saved = readFileSync(file);
if (action === '--write') {
  assert(saved.equals(input) || saved.equals(output), 'The Nodeul tile contains other changes');
  if (!saved.equals(output)) writeFileSync(file, output);
} else assert(saved.equals(output), 'Nodeul bank differs from the fitted surface');
console.log('Nodeul lawn, apron and riverside paths', tile.fine.size, 'grids,', output.length, 'bytes');
