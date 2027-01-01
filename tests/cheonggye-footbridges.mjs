// The footbridges over the Cheonggyecheon: level with the street at both ends, open railings on the way in, headroom for the walkway below,
// and citizens cross them (scripts/lower-cheonggye-footbridges.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { read, ways } from '../public/npc/bridge-walks.js';
import { beside, FOOTBRIDGES } from '../scripts/lib/cheonggye-decks.mjs';
import { setCheonggyeData, cgcFloorAt } from '../src/cheonggyecheon.js';

const load = f => fs.readFileSync(new URL('../public/data/' + f, import.meta.url)), D = JSON.parse(load('cheonggyecheon.json')), T = JSON.parse(load('cheonggye-track.json'));
setCheonggyeData(D);
const items = read(Uint8Array.from(load('road-structures.bin')).buffer), walks = ways(items), at = p => beside(D.s, D.step, p[0], p[1]);
const over = items.filter(it => { if (it.t) return false; const a = at(it.P[0]), b = at(it.P.at(-1)); return a.e < 30 && b.e < 30 && a.o * b.o < 0 && a.s > 90 && a.s < 5440; });
assert.equal(over.length, FOOTBRIDGES.length, 'every footbridge has one deck');
for (const { P } of over) {
  const s = Math.round(at(P[0]).s);
  for (const p of [P[0], P.at(-1)]) {
    const q = at(p), k = q.o > 0 ? 0 : 1, street = D.s[q.i][4] + D.edge[q.i][k * 4] / 100;
    assert.ok(Math.abs(p[2] - street) < 1, `the bridge at ${s} ends ${(p[2] - street).toFixed(2)} m off the street`);
    assert.ok(Math.abs(Math.abs(q.o) - q.hw) < .7, `the bridge at ${s} does not end on the coping`);
    assert.ok(T.open[k].some(([a, b]) => q.s > a && q.s < b), `the railing shuts the bridge at ${s}`);
  }
  // under the deck, a metre thick, a grown person walks
  for (const p of P.slice(1, -1)) { const y = cgcFloorAt(p[0], p[1], true); if (y !== null) assert.ok(p[2] - 1 - y > 2.4, `${(p[2] - 1 - y).toFixed(1)} m under the bridge at ${s}`); }
  assert.ok(walks.some(w => Math.hypot(w.P[0][0] - P[0][0], w.P[0][1] - P[0][1]) < 3), `nobody crosses the bridge at ${s}`);
  assert.ok(!items.some(it => it.t && [P[0], P.at(-1)].some(p => Math.hypot(it.P[0][0] - p[0], it.P[0][1] - p[1]) < 2)), `a stair stands at the bridge at ${s}`);
}
console.log(`cheonggye-footbridges: PASS (${over.length} decks at street level)`);
