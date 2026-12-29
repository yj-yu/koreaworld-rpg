// Start from the two input grids listed in docs/places/seonyudo.md.
// The bank extends into both files. Check both before replacing either.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setHanRiverData } from '../src/hanriver.js';
import { editBank } from './lib/han-meter.mjs';
import { gradeSeonyudo } from './lib/seonyudo-grade.mjs';

const data = new URL('../public/', import.meta.url);
const [action, source] = process.argv.slice(2);
if (!source || !['--check', '--write'].includes(action)) {
  throw Error('Pass --check or --write followed by a directory with the original two bank tiles');
}
setHanRiverData(JSON.parse(readFileSync(new URL('data/han-river.json', data))));
const banks = [-8, -7].map(tx => {
  const name = 'height_' + tx + '_2.bin';
  const input = readFileSync(join(source, name));
  const bank = editBank(input);
  assert.equal(bank.tile.tx, tx);
  assert.equal(bank.tile.tz, 2);
  return { ...bank, input, file: new URL('chunks/' + name, data) };
});
gradeSeonyudo(banks);
for (const bank of banks) {
  bank.output = Buffer.from(bank.encode());
  assert.equal(bank.output.length, bank.input.length);
  const saved = readFileSync(bank.file);
  bank.done = saved.equals(bank.output);
  if (action === '--check') assert(bank.done, 'Seonyudo survey differs ' + bank.file);
  else assert(bank.done || saved.equals(bank.input), 'Other changes in ' + bank.file);
}
if (action === '--write') for (const b of banks) if (!b.done) writeFileSync(b.file, b.output);
console.log('Seonyudo theatre and lower bridge entrance', banks.map(b => b.output.length));
