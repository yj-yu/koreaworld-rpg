// node tests/fresh-sheet.mjs
// A sheet that changes during play: cells of one step go up together, a cell drawn while the sheet is on its way brings one more
// round, the old texture stays until the new one is whole, and nothing stays behind.
import assert from 'node:assert/strict';
import { freshSheet } from '../public/lib/fresh-sheet.js';

const live = new Set(), sent = [], shown = [];
let n = 0;
const texture = () => { const t = { id: n++, dispose() { assert.ok(live.delete(this), 'freed twice'); } }; live.add(t); return t; };
const send = t => new Promise(ok => sent.push([t, ok]));
const settle = async () => { for (let i = 0; i < 9; i++) await null; };

const sheet = freshSheet(texture(), texture, t => shown.push(t.id), send);
sheet.changed(); sheet.changed(); sheet.changed();
assert.equal(sent.length, 0, 'not before the step has ended');
await settle();
assert.equal(sent.length, 1, 'three cells, one texture');
assert.deepEqual([...live].map(t => t.id), [0, 1]);
assert.deepEqual(shown, [], 'the old one is shown while the new one is on its way');

sheet.changed(); sheet.changed(); // drawn after the first bands went up
sent[0][1](true); await settle();
assert.deepEqual(shown, [1]); assert.equal(sent.length, 2, 'one more round for the later cells');
sent[1][1](false); await settle(); // not in bands: shown all the same, three sends it whole
assert.deepEqual(shown, [1, 2]); assert.equal(sent.length, 2);
assert.deepEqual([...live].map(t => t.id), [2]);

sheet.changed(); await settle(); assert.equal(sent.length, 3);
sheet.dispose(); sent[2][1](true); await settle();
assert.equal(live.size, 0); assert.deepEqual(shown, [1, 2]);

// left before anything was sent
const other = freshSheet(texture(), texture, () => assert.fail('shown after the end'), send);
other.changed(); other.dispose(); await settle();
assert.equal(live.size, 0); assert.equal(sent.length, 3);
console.log('[PASS] a changing sheet goes up as a whole, once a step, and leaves nothing behind');
