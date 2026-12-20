// C++ produced the sample inputs and outcomes. Ask the staged web module
// for the same shots without reading the cooked table or copying its rules.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { throwStone } = await import(pathToFileURL(resolve('../simulation/tools/pc/stone.mjs')));
const { metadata: { shore } } = JSON.parse(readFileSync('World.json'));
const data = readFileSync(process.argv[2]);
let pos = 0, cases = 0;
const integer = () => data.readInt32LE((pos += 4) - 4);
const value = () => data.readDoubleLE((pos += 8) - 8);
const covered = new Set();
while (pos < data.length) {
  const ms = integer(), draw = integer(), rough = integer(), prev = integer();
  const outcome = throwStone(shore, ms, draw, prev, cases, rough);
  for (const expected of [outcome.n, outcome.best, outcome.throws]) assert.equal(integer(), expected);
  assert.equal(value(), outcome.pw);
  assert.equal(value(), outcome.gravity);
  for (const point of outcome.points) for (const x of point) assert.equal(value(), x);
  covered.add(ms * 2 + rough);
  cases++;
}
assert.equal(covered.size, (shore.limit*1000+1)*2);
console.log('[PASS] C++ vs web rules:', cases, 'shots, records and contacts');
