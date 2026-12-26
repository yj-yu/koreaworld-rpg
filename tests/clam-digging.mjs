// Clam digging on the tidal flats: rules (clam-core.js), card (clam-card.js), and how it joins the game (clam-dig.js, city-discovery.js)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLAMS, DIG_MS, MOST, SPACING, bed, createClams, kindsIn, sign } from '../public/journey/clam-core.js';
import { looking, page, result, tally } from '../public/journey/clam-card.js';
import { MOST as PITS, pits } from '../public/nature/dig-pits.js';

const mud = { mud: .95, up: .4, creek: 0, dry: 1 };
const sand = { mud: .1, up: .3, creek: 0, dry: 1 };
const names = g => kindsIn(g).map(([c]) => c.name);

// ---- where they live ----

assert(names(mud).includes('참꼬막') && !names(mud).includes('백합조개') && !names(mud).includes('맛조개'), names(mud).join());
assert(names(sand).includes('백합조개') && names(sand).includes('맛조개') && !names(sand).includes('참꼬막'), names(sand).join());
assert(names({ ...mud, mud: .5 }).includes('바지락'));
for (const c of CLAMS) assert(c.mm[0] < c.least && c.least < c.mm[1], c.name);

const share = [0, 0, 0];
for (let i = 0; i < 100; i++) for (let j = 0; j < 100; j++) {
  const b = bed(i * 1.7, j * 1.7, mud, 3);
  assert(b >= 0 && b <= 1);
  share[sign(b)]++;
}
assert(share.every(n => n > 1500), `none, a few and many holes all happen: ${share}`);
assert.equal(bed(10, 20, mud, 3), bed(10, 20, mud, 3));
assert.equal(bed(10, 20, { ...mud, dry: -.1 }), 0, 'not under water');
assert.equal(bed(10, 20, { ...mud, creek: .8 }), 0, 'not in a creek');
assert.equal(bed(10, 20, null), 0);
let turn = 0;
for (let i = 0; i < 200; i++) turn = Math.max(turn, Math.abs(bed(i * .1, 5, mud) - bed(i * .1 + .1, 5, mud)));
assert(turn < .15, 'patches have soft edges');

// ---- digging ----

let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const saved = {};
const clams = createClams(saved, rnd);
let many = 0;
let few = 0;
for (let k = 0; k < 400; k++) {
  const [x, z] = [(k % 20) * 2, Math.floor(k / 20) * 2];
  const got = clams.dig(x, z, mud, 0, 1000 + k);
  assert(got.found.length <= MOST);
  const s = sign(bed(x, z, mud, 0));
  if (s === 0) assert(got.found.length <= 1, 'no holes, next to nothing');
  if (s === 2) many = Math.max(many, got.found.length);
  if (s === 1) few = Math.max(few, got.found.length);
  for (const f of got.found) {
    const c = CLAMS.find(v => v.name === f.name);
    assert(f.mm >= c.mm[0] && f.mm <= c.mm[1] && f.small === f.mm < c.least);
  }
}
assert(many > few, `${many} against ${few}`);
assert.equal(clams.dig(.5, 0, mud, 0, 2000), null, 'dug already');
assert(clams.dug(SPACING - .1, 0, 2000) && !clams.dug(1000, 0, 2000));
assert(!clams.dug(0, 0, 1000 + 5e7), 'the next tide has filled it');
assert.equal(saved.clams.digs, 400);
assert(clams.met.length >= 2 && clams.met.length < CLAMS.length);
const spoilt = { clams: { log: [1], digs: 'x' } };
createClams(spoilt);
assert.deepEqual(spoilt.clams, { log: {}, digs: 0 });

// ---- words ----

const found = [{ name: '바지락', mm: 25, small: true }, { name: '동죽', mm: 40, small: false }, { name: '바지락', mm: 41, small: false }];
assert.deepEqual(tally(found), [['바지락', 2, 41], ['동죽', 1, 40]]);
assert(result({ found }).includes('어린 조개 1개') && result({ found: [] }).includes('빈 구덩이'));
assert(looking(2, 'Shift+F', false).includes('data-fish="dig"') && !looking(2, 'Shift+F', true).includes('data-fish'));
const book = page(clams, 'Shift+F');
assert(!book.got && book.title.includes(`${clams.met.length}/${CLAMS.length}`) && book.desc.includes('어촌계'));

// ---- in the game ----

const timers = [];
globalThis.setTimeout = (f, ms) => timers.push([f, ms]);
const { createClamDig } = await import('../public/journey/clam-dig.js');
const st = { mode: 'walk', yaw: 0, pos: { x: 0, y: 0, z: 0 } };
const holes = [];
const moves = [];
const paid = [];
const game = { st, mudflat: { at: () => mud, pit: (x, z) => holes.push([x, z]) }, hands: { react: name => moves.push(name) } };
const glue = createClamDig({ saved: {}, game: () => game, key: { label: 'Shift+F' }, reward: x => paid.push(x) });
assert(glue.check(0, 0) && glue.html().includes('조개 캐기'));
// go where there are many
for (let x = 0; x < 200 && !glue.html().includes('많아요'); x++) glue.check(st.pos.x = x, 0);
assert(glue.press() && glue.busy && glue.html().includes('호미'));
assert(glue.press() && timers.length === 1 && timers[0][1] === DIG_MS, 'one hole at a time');
timers[0][0]();
assert.equal(holes.length, 1);
assert(Math.abs(holes[0][1] - .5) < 1e-9, 'in front of the player');
assert.deepEqual(moves, ['pick_up']);
assert(paid.length >= 1 && glue.html().includes('묻'), glue.html());
assert(glue.press() && timers.length === 1, 'nothing more in the same hole');
glue.check(st.pos.x += 3, 0);
assert(!glue.html().includes('빈 구덩이') && glue.html().includes('숨구멍'), 'the last result goes away with a few steps');
assert(!glue.check(0, 0, Date.now(), true) && glue.html() === '', 'not with messages off');
st.mode = 'car';
assert(!glue.check(0, 0) && !glue.press());
st.mode = 'walk';
game.mudflat.at = () => null;
assert(!glue.press() && glue.html() === '', 'over water the key is for the rod');

const P = pits();
for (let k = 0; k < PITS + 5; k++) P.add(k, 0, 0, 100);
assert.equal(P.list.length, PITS);
assert(P.wash(x => x < 20, 200) && P.list.every(p => p[0] >= 20), 'washed by the tide');

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
assert(read('public/quests/quests.js').includes('cd.clamCard()'));
const words = JSON.parse(read('public/i18n/en.json'));
for (const c of CLAMS) assert(words[c.name] && !/[가-힣]/.test(words[c.name]), c.name);
console.log('[OK] clam digging', share.join('/'), clams.met.join(' '));
