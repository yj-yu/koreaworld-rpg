// The rules of the Dongdaemun malls: opening hours past midnight, racks, haggling, the style of the day, the beat of the dance.
import assert from 'node:assert/strict';
import { MALLS, GOODS, THEMES, mallOf, isOpen, signs, racks, haggle, dressed, themeOf, judge, showOn, beatAt, press, danceScore, BEAT, LEAD, CALLS, DANCE } from '../public/sites/dongdaemun-malls-rules.js';
import { TOPS, LEGS, FEET, accessory, readProfile } from '../public/people/wardrobe.js';

const mig = mallOf('migliore'), apm = mallOf('apm'), doota = mallOf('doota');
assert.ok(!isOpen(mig, 15, 1) && isOpen(mig, 15, 2), 'Migliore stays shut on Mondays');
assert.ok(isOpen(mig, 1, 1), 'the night of Sunday goes on into Monday'); assert.ok(!isOpen(mig, 1, 2), 'the night of Monday is shut'); assert.ok(!isOpen(mig, 3, 4));
assert.ok(isOpen(apm, 4, 5) && !isOpen(apm, 4.5, 5) && !isOpen(apm, 12, 2)); assert.ok(isOpen(doota, 23.9, 1) && !isOpen(doota, 0, 1) && !isOpen(doota, 9, 1));
for (let wd = 0; wd < 7; wd++) assert.ok(MALLS.some(m => isOpen(m, 23, wd)), 'some mall is open every evening');
assert.equal(signs(2), 1); assert.equal(signs(20), 1); assert.ok(signs(7) < .2);

for (const m of MALLS) for (const [, kind] of m.floors) if (kind !== 'food') for (const day of [1, 20000, 20445]) {
  const list = racks(m, kind, day); assert.equal(list.length, 4); assert.deepEqual(list, racks(m, kind, day)); assert.equal(new Set(list.map(q => q.key)).size, 4);
  for (const q of list) { const n = haggle(q.won, m.id + q.key, 14), late = haggle(q.won, m.id + q.key, 1); assert.ok(n <= q.won && n >= q.won * .6 && late <= n && n % 500 === 0, q.key + n); }
}
// every piece exists in the wardrobe for both bodies and is really worn afterwards
for (const [, name, , w] of GOODS) for (const body of ['m', 'f']) {
  const p = dressed({ body, colors: {}, acc: {} }, { wear: w, hex: '#c0392b' }), r = readProfile(p);
  if (w.acc) { assert.ok(accessory(...w.acc), name); assert.deepEqual(p.acc[w.acc[0]], [w.acc[1], '#c0392b']); }
  else { const t = { top: TOPS, legs: LEGS, feet: FEET }[w.slot]; assert.ok(t[w[body]], name); assert.equal(r[w.slot], `${w[body]}-${w.slot}`); assert.equal(r.colors[{ top: 'top', legs: 'bottom', feet: 'shoes' }[w.slot]], '#c0392b'); }
}

const best = [
  { top: '#1b1c20', bottom: '#f2f2ef', shoes: '#1b1c20', acc: [['hat', 'beanie', '#8a8d92']] },
  { top: '#1b1c20', bottom: '#8a8d92', shoes: '#f2f2ef', acc: [['scarf', 'wrap', '#c0392b']] },
  { top: '#f7c6d9', bottom: '#f7e6ec', shoes: '#f7c6d9', acc: [['hat', 'beret', '#d9c8f0']] },
  { top: '#22304a', bottom: '#6f93b8', shoes: '#22304a', acc: [['back', 'cross', '#1a5fb4']] },
  { top: '#1b1c20', bottom: '#8a8d92', shoes: '#1b1c20', acc: [['hat', 'beanie', '#c0392b'], ['scarf', 'wrap', '#8a8d92']] },
  { top: '#ff6a1f', bottom: '#1b1c20', shoes: '#f2f2ef', acc: [['hat', 'bucket', '#1b1c20']] },
  { top: '#2f7d5b', bottom: '#a9d8c2', shoes: '#1f5a41', acc: [['scarf', 'wrap', '#1b1c20']] },
];
THEMES.forEach((t, i) => { const v = judge(best[i], t); assert.ok(v.grade >= 2, t.name + ' can be passed: ' + v.score); assert.ok(v.score <= 100 && v.say.length === 3); });
const loud = { top: '#c0392b', bottom: '#2f7d5b', shoes: '#f0c52e', acc: [] }; assert.equal(judge(loud, THEMES[0]).grade, 0);
assert.equal(new Set([0, 1, 2, 3, 4, 5, 6].map(d => themeOf(20000 + d).name)).size, 7, 'a week has seven themes');

assert.ok(showOn(20, false) && !showOn(20, true) && !showOn(12, false)); assert.equal(beatAt(0), -LEAD);
const at = (i, off = 0) => (LEAD + i * 4 + 3) * BEAT + off;
assert.deepEqual(press(at(0)), { i: 0, good: 2 }); assert.equal(press(at(3, .2)).good, 1); assert.equal(press(at(3, .35)).good, 0); assert.equal(press(at(3, .9)), null); assert.equal(press(at(CALLS)), null); assert.ok(at(CALLS - 1) < DANCE);
assert.equal(danceScore(Array(CALLS).fill(2)), 100); assert.equal(danceScore([]), 0);
console.log('dongdaemun-malls ok');
