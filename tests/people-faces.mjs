// Faces and hands of the realistic people: the same person always looks the same, no two look alike, all numbers stay in range.
import assert from 'node:assert/strict';
import { BROWS, MOODS, PRESETS, faceCode, faceFor, molesOf, readFaceCode, skinTone, writeFaceCode } from '../public/people/faces.js';
import { HAND_POSES } from '../public/people/hands.js';
import { lowerFace } from '../public/people/props.js';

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
  const all = crowd.filter(c => c[1] === sex && c[0] > 20 && c[0] < 45).map(c => c[2]), of = f => ({ ...f.form, ...f.face }), keys = [...new Set(all.flatMap(f => Object.keys(of(f))))]; let least = Infinity;
  all.forEach((a, i) => all.slice(0, i).forEach(b => { least = Math.min(least, Math.hypot(...keys.map(k => (of(a)[k] || 0) - (of(b)[k] || 0)))); }));
  assert(least > .2, `two ${sex} faces are too alike: ${least}`); assert(PRESETS[sex].length >= 10 && PRESETS[sex].every(p => p.sex === sex && p.form[`fair-${sex}`] === 1));
}
// the face code: saved with a person, so what an old code means must never change
for (const sex of ['f', 'm']) for (let i = 0; i < 300; i++) { const c = faceCode('p' + i, sex); assert.equal(c, faceCode('p' + i, sex)); assert.equal(writeFaceCode(readFaceCode(c)), c); assert.deepEqual(faceFor(c, { sex, age: 33 }), faceFor('p' + i, { sex, age: 33 })); assert.equal(faceFor(c.replaceAll('-', '')).code, c); }
assert(new Set(Array.from({ length: 2000 }, (_, i) => faceCode(i, 'f'))).size > 1990);
for (const bad of ['', null, 'kim', '2faa0-4444-44-44-4444-44', '1fza0-4444-44-44-4444-44', '1faa5-4444-44-44-4444-44', '1faa0-4944-44-44-4444-44']) assert.equal(readFaceCode(bad), null);
assert.deepEqual(faceFor('1fbd3-5444-35-44-3345-55').form, { 'fair-f': 1, w2: .64, w5: .36 }); assert.equal(faceFor('1fbd3-5444-35-44-3345-55').face.noseBridge, .11);
// version 2 is version 1 with more behind it: the part in front keeps its meaning, and only known letters and lenses are used
for (const sex of ['f', 'm']) for (let i = 0; i < 300; i++) { const c = readFaceCode(faceCode('p' + i, sex)); assert.equal(c.more.length, 8); if (sex === 'm') assert(!c.style && !c.lens); }
{ const one = faceFor('1fbd3-5444-35-44-3345-55', { sex: 'f', age: 25 }), two = faceFor('2fbd3-5444-35-44-3345-55-44444444-a40', { sex: 'f', age: 25 }), red = faceFor('2fbd3-5444-35-44-3345-55-44444444-f41', { sex: 'f', age: 25 });
  assert.deepEqual({ ...two, code: one.code }, one); assert.notDeepEqual(red.lips, one.lips); assert.notDeepEqual(red.iris, one.iris); assert.deepEqual(red.face, one.face); }
assert(new Set(Array.from({ length: 2000 }, (_, i) => readFaceCode(faceCode(i, 'f')).style)).size === 9, 'a way of making up is never seen');
assert(skinTone(66, 11, 18)[0] > skinTone(58, 11, 18)[0]);
assert.deepEqual(molesOf({}), []); assert.equal(molesOf({ cheek: { mole: 1 } }).length, 1); assert.equal(molesOf({ moles: [[.8, .5, .001, .6]], cheek: { mole: 0 } }).length, 0); assert.equal(molesOf({ moles: [[.8, .5, .001, .6]] }).length, 1);
assert.deepEqual(MOODS, ['smile', 'open', 'round', 'frown', 'sad', 'brows', 'blink', 'talk']);
for (const p of ['rest', 'loose', 'flat', 'palm', 'point', 'fist', 'shaft', 'bag']) assert(HAND_POSES.includes(p), p);
// a beard sits on the jaw, however long the lower face is: an outline that turns back to the throat under the chin
for (const jaw of [.055, .071, .085]) {
  const p = []; for (let y = .02; y > -.15; y -= .001) p.push(0, y, y < -jaw ? .036 : y < -.012 ? .105 : .122); const f = lowerFace({ layers: { skin: [{ p }] }, spot: () => [0, 0, .122], k: 1 });
  assert(Math.abs(f.end + jaw) < .008, `jaw at ${-jaw} found at ${f.end}`); assert(f.chin[1] > -jaw && f.chin[2] > .1, 'the chin is on the throat'); assert(f.mouth[1] < -.02 && f.mouth[1] > f.chin[1] + .015, 'the mouth is not above the chin');
}
console.log(`people faces: ${crowd.length} people ok`);
