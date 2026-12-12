// The citizen crowd is rebuilt (refreshActive) only when its key changes or the player moves: public/npc/npc.js update() and
// refreshActive() must build the key with the same function. When refreshActive's key gained the weekday (regional night life) and
// update's did not, the two never matched and the whole crowd was rebuilt every frame: about half the world step in Seoul and the
// regional cities (headless perf check 2026-12-12: world step 1.2 to 1.6 ms before, 0.6 to 0.7 ms after).
//  1. one crowdKey function, with the weather, the half hour, the sim generation, the weekday and the temperature factor (0.05 steps);
//  2. refreshActive stores it and update compares with it; no other copy of the key is built by hand;
//  3. the key itself: equal for equal inputs, different for another weekday or half hour.
// Run: node tests/npc-crowd-key.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');

// 1) one key function
const def = src.match(/const crowdKey = \(wKey, h\) => `([^`]*)`;/);
assert.ok(def, 'crowdKey defined once as an arrow over (wKey, h)');
assert.equal((src.match(/const crowdKey = /g) || []).length, 1);
assert.equal(def[1], '${wKey}:${~~(h * 2)}:${sim?.gen | 0}:${weekday()}:${Math.round(tempF(h) * 20)}', 'weather, half hour, sim generation, weekday, temperature crowd factor');
console.log('[PASS] 1. one crowd key function: weather, half hour, sim generation, weekday');

// 2) both users go through it, and no hand-built copy is left
const body = name => { const i = src.indexOf(`function ${name}(`); assert.ok(i > 0, name); return src.slice(i, src.indexOf('\n  }\n', i)); };
const ra = body('refreshActive'), up = body('update');
assert.match(ra, /key = crowdKey\(wKey, h\)/); assert.match(ra, /lastKey = key/);
assert.match(up, /key = crowdKey\(wKey, h\)/); assert.match(up, /key !== lastKey[^\n]*refreshActive\(/);
assert.equal((src.match(/\$\{~~\(h \* 2\)\}/g) || []).length, 1, 'the half-hour key is built in crowdKey only');
console.log('[PASS] 2. refreshActive stores and update compares the same key; no other copy');

// 3) the key itself, evaluated from the source
const mk = (gen, wd, tf = 1) => new Function('sim', 'weekday', 'tempF', `return (wKey, h) => \`${def[1]}\`;`)({ gen }, () => wd, () => tf);
const k = mk(2, 5);
assert.equal(k('clear', 8.2), k('clear', 8.4), 'same half hour');
assert.notEqual(k('clear', 8.2), k('clear', 8.6), 'next half hour');
assert.notEqual(k('clear', 22), mk(2, 6)('clear', 22), 'weekday');
assert.notEqual(k('clear', 22), k('rain', 22), 'weather');
assert.equal(k('clear', 8.2), mk(2, 5)('clear', 8.2), 'stable for equal inputs');
assert.notEqual(k('clear', 13), mk(2, 5, .7)('clear', 13), 'temperature factor');
assert.equal(mk(2, 5, .7)('clear', 13), mk(2, 5, .71)('clear', 13), 'small temperature changes keep the crowd');
console.log('[PASS] 3. key equal for equal inputs, changes with half hour, weekday and weather');
console.log('=== NPC CROWD KEY TESTS PASSED ===');
