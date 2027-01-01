// Small monuments and old houses outside Seoul: which stop names count, that the ground is free and clear of known heritage, that the things on a ground keep to
// it and to themselves, sizes of the shapes, and that the bake gives the same file again
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as theme from '../public/countryside/relics/index.js';
import { piecesOf } from '../public/countryside/relics/plan.js';
import { sculpt } from '../public/nature/kit.js';
import { THEMES } from '../public/countryside/index.js';
import { outlines } from '../public/countryside/works/yards.js';
import { groups } from '../scripts/bake-country-relics.mjs';
import { isFree } from '../scripts/lib/country/town-ground.mjs';
import { inPoly } from '../scripts/lib/korea-cells.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';
import { REACH, SIZES, corner } from '../scripts/relics/choose.mjs';
import { APART, known } from '../scripts/relics/known.mjs';
import { relicOf } from '../scripts/relics/names.mjs';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';

// ---- names ----

const kinds = { '압시골 효자비': 'honour', 열녀각: 'honour', 비석거리입구: 'steles', '수산1리 비석거리[서]': 'steles', 성동리고인돌: 'dolmen', 고인돌공원주차장: 'dolmen', 지석묘군: 'dolmen',
  '오로봉.봉수대': 'beacon', '현충탑.펌프장': 'tower', 충혼탑건너: 'tower', '화현1리.사당앞': 'shrine', '용곡리.회인서당': 'school', '북산서당 건너': 'school', '창촌3리약수터': 'spring', 방동약수: 'spring', 난포고택앞: 'home' };
for (const [name, kind] of Object.entries(kinds)) assert.equal(relicOf(name)?.kind, kind, name);
for (const name of ['효자동', '효자', '열녀문사거리', '비석마을', '비석골삼거리', '비석거리 교차로', '고인돌체육관앞', '고인돌마을(후덕리)', '봉수초등학교', '봉수대로501번길', '심곡천봉수교', '사당골', '사당', '사당리', '서당',
  '서당골', '내산-서당터', '구암(서당방면)', '약수동', '약수', '약수터가든', '약수터주유소', '골말.약수사', '당산1리', '성황당', '서낭당', '대통령생가앞']) assert.equal(relicOf(name), null, name);

// ---- the list ----

const relics = await theme.load(await testEnv());
const found = groups();
const count = {};
for (const r of relics) count[r.kind] = (count[r.kind] || 0) + 1;
assert(relics.length > 60 && relics.length <= found.length);
assert.deepEqual(Object.keys(count).sort(), Object.keys(SIZES).sort(), 'every kind stands somewhere');
const WORDS = /^((효자|열녀|효부|정려)(비|각|문)|비석거리|고인돌|지석묘군?|봉수대|충혼탑|현충탑|사당|서당|생가|고택|약수터)$/;
const WET = new Set([10, 13, 255]);
for (const r of relics) {
  const label = `${r.kind} at ${r.x}, ${r.z}`;
  assert.match(r.sign, WORDS, `${label}: a plain word, no name`);
  assert(SIZES[r.kind].some(([w, d]) => w === r.w && d === r.d), label);
  assert(Math.min(...found.filter(g => g.kind === r.kind).flatMap(g => g.stops.map(s => Math.hypot(s.x - r.x, s.z - r.z)))) <= REACH[r.kind], `${label} is by its stop`);
  for (const [x, z] of known()) assert(Math.hypot(x - r.x, z - r.z) >= APART - .1, `${label}: beside something the game has`);
  for (let i = -1; i <= 1; i += .25) {
    for (let j = -1; j <= 1; j += .25) {
      const [x, z] = corner(r, i, j);
      assert(isFree(x, z, .5), `${label}: taken ground at ${x}, ${z}`);
      assert(!WET.has(groundAt(x, z)[0]), `${label}: water`);
    }
  }
  assert(outlines([r]).some(P => inPoly(r.x, r.z, P)), 'kept free of car parks');
}
relics.forEach((a, i) => { for (const b of relics.slice(i + 1)) assert(Math.hypot(a.x - b.x, a.z - b.z) > (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2, `${a.sign} in ${b.sign}`); });
assert.match(fs.readFileSync('public/countryside/works/yards.js', 'utf8'), /relics\.json/);
assert(THEMES.some(t => /relics\/index\.js/.test(t)), 'the theme is registered');

// ---- the layout ----

const boxed = p => {
  const [s, c] = [Math.abs(Math.sin(p.turn || 0)), Math.abs(Math.cos(p.turn || 0))];
  const [a, b] = [(p.w * c + p.d * s) / 2, (p.w * s + p.d * c) / 2];
  return [p.u - a, p.u + a, p.v - b, p.v + b];
};
for (const r of relics) {
  const P = piecesOf(r);
  P.forEach((p, i) => {
    const [a, b, c, e] = boxed(p);
    assert(a > -r.w / 2 - .01 && b < r.w / 2 + .01 && c > -r.d / 2 - .01 && e < r.d / 2 + .01, `${r.kind} ${r.w}: ${p.shape} outside the ground`);
    for (const q of P.slice(i + 1)) {
      const [a2, b2, c2, e2] = boxed(q);
      assert(Math.min(b, b2) - Math.max(a, a2) < .02 || Math.min(e, e2) - Math.max(c, c2) < .02, `${r.kind} ${r.w}: ${p.shape} in ${q.shape}`);
    }
  });
}

// ---- the shapes ----

const env = await testEnv();
const SHARED = new Set(['honour', 'steles', 'turtle', 'dolmen', 'beacon']);
/** Counted from the site as the game does: thin bars are lost in the rounding of world metres */
function local(s) {
  const out = { far: sculpt(), near: sculpt(), solid() {}, text() {} };
  for (const _ of theme.build(s, env, out)) { /* in steps */ }
  return [out.far.done(s.x, s.z), out.near.done(s.x, s.z)];
}
const seen = new Set();
const most = {};
let heaviest = 0;
for (const r of relics) {
  let total = 0;
  let sign = false;
  for (const s of theme.sites([r], r.x, r.z, 100)) {
    const { shape } = s.piece;
    const a = checkSite(theme, s, env, { far: 2200, near: 2200, high: 17, deep: 1.6 });
    assert(a.tris[0] > 0, `${r.sign}: ${shape} is drawn`);
    // the shapes shared with the registered heritage have their own tests
    if (!SHARED.has(shape)) for (const g of local(s)) assert(outward(g) > .99, `${shape}: faces look inwards ${outward(g)}`);
    seen.add(shape);
    most[shape] = [0, 1].map(i => Math.max(most[shape]?.[i] || 0, a.tris[i]));
    total += a.tris[0] + a.tris[1];
    sign ||= a.texts.some(t => t[0] === r.sign);
  }
  assert(sign, `${r.sign} has its notice`);
  heaviest = Math.max(heaviest, total);
}
assert.deepEqual([...seen].sort(), Object.keys(theme.SHAPES).sort(), 'every shape is used somewhere');
assert(heaviest <= 10000, `${heaviest} triangles on one ground: more than the shared mesh holds`);

// ---- what the running game has there comes first ----

const [first] = theme.sites([relics[0]], relics[0].x, relics[0].z, 100);
const drawn = e => checkSite(theme, first, e, { far: 2200, near: 2200, high: 17 }).tris[0];
assert.equal(drawn(Object.create(env, { free: { value: () => false } })), 0, 'nothing on ground that is taken');
assert.equal(drawn(Object.create(env, { H: { value: x => x } })), 0, 'nothing on a steep slope');
assert.equal(theme.sites([relics[0]], relics[0].x + 2000, relics[0].z, theme.R).length, 0);

execFileSync('node', ['scripts/bake-country-relics.mjs', '--check'], { stdio: 'pipe' });
assert(fs.statSync('public/data/country/relics.json').size < 20000);
console.log(`[PASS] relics of the country: ${relics.length} places ${JSON.stringify(count)} of ${found.length} named, at most ${heaviest} triangles on one ground`);
if (process.argv.includes('--most')) // nothing else that the game draws lies on these grounds: pitches, playgrounds, landmarks, substations, works
{
  const { createTaken: createDrawn } = await import('../scripts/lib/grounds/pits/taken.mjs');
  const { pointsOf } = await import('../scripts/lib/country-stops/clear.mjs');
  const { readFileSync: readList } = await import('node:fs');
  const drawn = createDrawn();
  for (const p of JSON.parse(readList('public/data/country/relics.json', 'utf8')).relics) {
    if (pointsOf(p).some(q => drawn(...q))) throw new Error(`${p.kind} ${p.sign} at ${p.x}, ${p.z} stands on something drawn`);
  }
}
console.log(JSON.stringify(most));
