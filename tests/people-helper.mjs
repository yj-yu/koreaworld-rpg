// The worker that builds people leaves with a hidden page, comes back by itself and never loses a question.
import assert from 'node:assert/strict';
import { createHelper } from '../public/people/parts-helper.js';

const page = new EventTarget(), all = [], troubles = [], turn = () => new Promise(r => setTimeout(r));
const show = seen => { page.hidden = !seen; page.dispatchEvent(new Event('visibilitychange')); };
const worker = () => { const w = { got: [], stops: 0, postMessage(m) { assert.equal(this.stops, 0); this.got.push(m); }, terminate() { this.stops++; } }; all.push(w); return w; };
const answer = async (w, out = 'ok', error) => { const { id } = w.got.shift(); w.onmessage({ data: { id, out, error } }); await turn(); };
show(true);
const h = createHelper({ worker, start: { base: 'b' }, failed: e => troubles.push(e), page });

const first = h.start(); assert.equal(all[0].got[0].base, 'b'); await answer(all[0], 'rigs'); assert.equal(await first, 'rigs');
// at work when the page is hidden: the answers still arrive, then it goes
const a = h.ask({ level: 3 }), b = h.ask({ level: 2 }); await turn(); show(false); assert.equal(all[0].stops, 0);
await answer(all[0], 'a'); assert.equal(all[0].stops, 0, 'one answer is still missing');
await answer(all[0], 'b'); assert.deepEqual([await a, await b, all[0].stops, h.open], ['a', 'b', 1, false]);
// back: one new worker, and no question reaches it before its start is answered
show(true); assert.equal(all.length, 1);
const c = h.ask({ level: 1 }), d = h.ask({ level: 0 }); await turn();
assert.deepEqual([all.length, all[1].got.length, all[1].got[0].base], [2, 1, 'b']);
await answer(all[1]); assert.deepEqual(all[1].got.map(m => m.level), [1, 0]);
await answer(all[1], 'c'); await answer(all[1], 'd'); assert.deepEqual([await c, await d], ['c', 'd']);
// hidden during the start: the questions that wait for it are answered first
show(false); assert.equal(all[1].stops, 1); show(true);
const e = h.ask({ level: 3 }); await turn(); show(false); await answer(all[2]); assert.equal(all[2].stops, 0);
await answer(all[2], 'e'); assert.deepEqual([await e, all[2].stops], ['e', 1]);
// no network at the start: that question fails, the next one tries again
show(true); const f = assert.rejects(h.ask({}), /offline/); await turn(); await answer(all[3], null, 'offline'); await f; assert.equal(all[3].stops, 1);
const g = h.ask({ level: 3 }); await turn(); await answer(all[4]);
// a broken worker is told once and replaced
const lost = assert.rejects(g, /PackError worker broken/); all[4].onerror({ message: 'broken' }); await lost; assert.deepEqual([troubles.length, all[4].stops], [1, 1]);
const i = h.ask({}); await turn(); await answer(all[5]); await answer(all[5], 'i'); assert.equal(await i, 'i');
h.dispose(); assert.equal(all[5].stops, 1); await assert.rejects(h.ask({}), /closed/); show(false); assert.ok(all.every(w => w.stops === 1));
console.log('[PASS] the worker that builds people leaves with a hidden page and comes back');
