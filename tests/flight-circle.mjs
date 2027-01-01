// A phone holds a smaller circle, one step lighter than its own, of the city in fast flight, where its memory is highest, and the full one as soon as it slows down.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a > 0 && b > a, from); return src.slice(a, b + to.length); };
const make = cut('  let rushT = 0;', '\n  };'), step = cut('    if (SMALL && lodCfg === UI.lods.low) {', '\n    }\n');
const set = /setQuality: lv => \{ (rushT = 0; lodCfg = [^;]*;)/.exec(src)?.[1];
assert.ok(set, 'choosing a quality starts from the full circle');
const world = (SMALL, lean = 0) => {
  const UI = { lods: { low: { nearR: 500, midR: 1000, evictR: 1500, cap: 50 }, high: { nearR: 900, midR: 2400, evictR: 2900, cap: 90 } } }, g = { __koopLean: lean };
  return Object.assign(new Function('SMALL', 'UI', 'globalThis', 'performance', `const Mn = Math.min; let lodCfg = UI.lods.low;\n${make}\nleanCfg();
    return { step() {\n${step}\n}, pick(lv) { ${set} }, get cfg() { return lodCfg; } };`)(SMALL, UI, g, { now: () => g.t }), { UI, g });
};
const fly = (w, t, rush) => { w.g.t = t; w.g.__koopRush = rush; w.step(); return w.UI.lods.low.midR; };

const w = world(true);
assert.equal(fly(w, 1000, false), 1000);
assert.equal(fly(w, 2000, true), 1000);
assert.equal(fly(w, 4000, true), 1000, 'not at once');
assert.equal(fly(w, 4500, false), 1000);
assert.equal(fly(w, 5000, true), 1000);
assert.equal(fly(w, 7500, true), 1000, 'a short slow moment starts the wait again');
assert.equal(fly(w, 8100, true), 800);
assert.equal(fly(w, 60000, true), 800);
assert.equal(fly(w, 60100, false), 1000, 'the full circle with the first slow step');
assert.deepEqual(w.UI.lods.low, { nearR: 500, midR: 1000, evictR: 1500, cap: 50 });

fly(w, 70000, true); assert.equal(fly(w, 74000, true), 800);
w.pick('high'); assert.equal(w.cfg, w.UI.lods.high, 'a quality chosen in flight counts');
assert.equal(w.UI.lods.low.midR, 1000);

const pc = world(false); fly(pc, 0, true); fly(pc, 1, true); assert.equal(fly(pc, 9e4, true), 1000, 'computers keep theirs');
const lean = world(true, 1); assert.equal(fly(lean, 1, false), 800); fly(lean, 2, true); assert.equal(fly(lean, 9e3, true), 620);
assert.equal(fly(lean, 9001, false), 800, 'back to the lighter circle this phone was given');
const last = world(true, 2); fly(last, 1, true); assert.equal(fly(last, 9e3, true), 620, 'there is no third step');
console.log('[PASS] flight-circle');
