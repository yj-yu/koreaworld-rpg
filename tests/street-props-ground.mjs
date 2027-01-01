// Lamps, tables and planters of the Seoul street models stand on the ground the game draws (scripts/resnap-street-props.mjs).
import assert from 'node:assert/strict';
import { STREETS, streetProps } from '../scripts/resnap-street-props.mjs';

const SEEN = .4; // later road and terrain work may shift the ground a little without a new run
let n = 0;
for (const id of STREETS) {
  const off = [...(await streetProps(id)).all.values()].filter(p => Math.abs(p.gap) > SEEN);
  assert.equal(off.length, 0, `${id}: ${off.length} props off the ground, first ${JSON.stringify(off[0])}. Run node scripts/resnap-street-props.mjs`);
  n++;
}
console.log(`street-props-ground ok: ${n} streets`);
process.exit(0);
