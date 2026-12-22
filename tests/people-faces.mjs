// Faces and hands of the realistic people: the same person always looks the same, no two look alike, all numbers stay in range.
import assert from 'node:assert/strict';
import { BROWS, MOODS, PRESETS, faceFor, molesOf, skinTone } from '../public/people/faces.js';
import { HAND_POSES } from '../public/people/hands.js';

const numbers = o => typeof o === 'number' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(numbers) : [];
const crowd = []; for (let age = 6; age <= 85; age++) for (const sex of ['f', 'm']) for (let i = 0; i < 5; i++) crowd.push([age, sex, faceFor(`${sex}${age}-${i}`, { sex, age, weight: (i - 2) / 2 })]);

for (const [age, sex, f] of crowd) {
  assert(numbers(f).every(Number.isFinite), `${sex} ${age}: a number is missing`);
  for (const [k, v] of Object.entries(f.face)) assert(Math.abs(v) <= .95, `${k} ${v}`);
  for (const [k, v] of Object.entries(f.form)) assert(v >= 0 && v <= 1, `${k} ${v}`);
  assert(f.skin.every(c => c > .3 && c < 2.2), `skin ${f.skin}`); assert(BROWS.includes(f.brows.style));
  assert(f.stubble >= 0 && f.stubble <= 1 && f.cheek.blush >= 0 && f.cheek.blush <= 1 && f.cheek.freckles >= 0 && f.cheek.freckles <= 1);
  if (age < 16 || sex === 'f') assert.equal(f.stubble, 0);
  if (age < 18) assert(!f.shape.old && f.skinAge === 0); if (age > 65) assert(f.shape.old > .5 && f.skinAge > .6 && !f.shape.child);
  if (age < 12) assert(f.shape.child > .5);
}
assert.deepEqual(faceFor('same', { sex: 'f', age: 30 }), faceFor('same', { sex: 'f', age: 30 }));

// how far apart are the two most similar grown-ups of one sex?
for (const sex of ['f', 'm']) {
  const all = crowd.filter(c => c[1] === sex && c[0] > 20 && c[0] < 45).map(c => c[2]), keys = Object.keys(all[0].face); let least = Infinity;
  all.forEach((a, i) => all.slice(0, i).forEach(b => { least = Math.min(least, Math.hypot(...keys.map(k => a.face[k] - b.face[k]))); }));
  assert(least > .8, `two ${sex} faces are too alike: ${least}`); assert(PRESETS[sex].length >= 10 && PRESETS[sex].every(p => p.sex === sex && p.form[`fair-${sex}`] === 1));
}
assert(skinTone(66, 11, 18)[0] > skinTone(58, 11, 18)[0]);
assert.deepEqual(molesOf({}), []); assert.equal(molesOf({ cheek: { mole: 1 } }).length, 1); assert.equal(molesOf({ moles: [[.8, .5, .001, .6]], cheek: { mole: 0 } }).length, 0); assert.equal(molesOf({ moles: [[.8, .5, .001, .6]] }).length, 1);
assert.deepEqual(MOODS, ['smile', 'open', 'round', 'frown', 'sad', 'brows', 'blink', 'talk']);
for (const p of ['rest', 'loose', 'flat', 'palm', 'point', 'fist', 'shaft', 'bag']) assert(HAND_POSES.includes(p), p);
console.log(`people faces: ${crowd.length} people ok`);
