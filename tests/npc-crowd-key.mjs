// The citizen crowd is rebuilt (refreshActive) only when its key changes or the player moves: public/npc/npc.js update() and
// refreshActive() must build the key with the same function. When refreshActive's key gained the weekday (regional night life) and
// update's did not, the two never matched and the whole crowd was rebuilt every frame: about half the world step in Seoul and the
// regional cities (headless perf check 2026-12-12: world step 1.2 to 1.6 ms before, 0.6 to 0.7 ms after).
//  1. one crowdKey function, with the weather, the time slot, the sim generation, the weekday, the temperature factor (0.05 steps) and class time;
//  2. refreshActive stores it and update compares with it; no other copy of the key is built by hand;
//  3. the key itself: equal for equal inputs, different for another weekday or time slot.
//  4. a weather change keeps every walk; 5. the next time slot keeps the named citizens where they are.
// Run: node tests/npc-crowd-key.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');

// 1) one key function
const def = src.match(/const crowdKey = \(wKey, h\) => `([^`]*)`;/);
assert.ok(def, 'crowdKey defined once as an arrow over (wKey, h)');
assert.equal((src.match(/const crowdKey = /g) || []).length, 1);
console.log('[PASS] 1. one crowd key function');

// 2) both users go through it, and no hand-built copy is left
const body = name => { const i = src.indexOf(`function ${name}(`); assert.ok(i > 0, name); return src.slice(i, src.indexOf('\n  }\n', i)); };
const ra = body('refreshActive'), up = body('update');
assert.match(ra, /key = crowdKey\(wKey, h\)/); assert.match(ra, /lastKey = key/);
assert.match(up, /key = crowdKey\(wKey, h\)/); assert.match(up, /key !== lastKey[^\n]*refreshActive\(/);
// the far street crowd (ambKey, quarter hour + weekend + net count) is a separate cache with its own key, not a copy of crowdKey
assert.equal(src.split('\n').filter(l => /\$\{~~\(h \*/.test(l) && !/ambKey|wkEnd/.test(l)).length, 1, 'the time slot key is built in crowdKey only');
console.log('[PASS] 2. refreshActive stores and update compares the same key; no other copy');

// 3) the key itself, evaluated from the source
const mk = (gen, wd, tf = 1, cls = false, censusOn = false, kd = false) => new Function('sim', 'weekday', 'outF', 'inClass', 'kidsDay', `return (wKey, h) => \`${def[1]}\`;`)({ gen, censusOn }, () => wd, () => tf, () => cls, () => kd);
const k = mk(2, 5);
assert.equal(k('clear', 8.2), k('clear', 8.4), 'same half hour');
assert.notEqual(k('clear', 8.2), k('clear', 8.6), 'next half hour');
const census = mk(2, 5, 1, false, true);
assert.equal(census('clear', 8), census('clear', 8.24), 'same census quarter hour');
assert.notEqual(census('clear', 8.24), census('clear', 8.25), 'next census quarter hour');
assert.equal(census('clear', 8.25), census('clear', 8.49), 'stable until the next census slot');
assert.notEqual(k('clear', 22), mk(3, 5)('clear', 22), 'sim generation');
assert.notEqual(k('clear', 22), mk(2, 6)('clear', 22), 'weekday');
assert.notEqual(k('clear', 22), k('rain', 22), 'weather');
assert.equal(k('clear', 8.2), mk(2, 5)('clear', 8.2), 'stable for equal inputs');
assert.notEqual(k('clear', 13), mk(2, 5, .7)('clear', 13), 'temperature factor');
assert.equal(mk(2, 5, .7)('clear', 13), mk(2, 5, .71)('clear', 13), 'small temperature changes keep the crowd');
assert.notEqual(k('clear', 11), mk(2, 5, 1, true)('clear', 11), 'class time');
assert.notEqual(k('clear', 14), mk(2, 5, 1, false, false, true)('clear', 14), "Children's Day");
console.log('[PASS] 3. key equal for equal inputs, updates every 15 minutes with census, 30 otherwise');
// 4) A nearby weather refresh must not suppress an unrelated change.
const keep = src.match(/const weatherOnly = (\(before, after\) => \{[^}]*\});/);
assert.ok(keep);
const sameWindow = new Function('return '+keep[1])();
const a = k('rain', 13);
assert.ok(sameWindow(a, k('clear',13)));
assert.ok(sameWindow(a, mk(2,5,.7)('rain',13)));
for (const next of ['', k('rain',13.5), mk(3,5)('clear',13), mk(2,6)('clear',13),
  mk(2,5,1,true)('clear',13), mk(2,5,1,false,false,true)('clear',13)]) {
  assert.ok(!sameWindow(a,next) && !sameWindow(next,a), 'fresh roster for '+next);
}
assert.ok(!sameWindow(census('rain',8.24),census('clear',8.25)));
console.log('[PASS] 4. preserve a walk only in the current time window');
// 5) The next quarter hour in the same place keeps the named citizens where they are (they were set down at the start again and
// paced the same 22 m); only a jump in time or place clears them.
assert.match(ra, /if \(!keepWalk && !steady\) liveAct\.clear\(\);/);
assert.match(ra, /steady = !!camera && moved < 220 && min\(hourGap, 24 - hourGap\) <= \.5/);
assert.match(ra, /if \(sameStreet[^)]*\) \{[\s\S]{0,400}prev\.activity = r\.activity/, 'their errand follows the new hour');
console.log('[PASS] 5. named citizens walk on across a time slot');
console.log('=== NPC CROWD KEY TESTS PASSED ===');
