import assert from 'node:assert/strict';
import { encode, decode, validate, merge, applyInPlace, MAX_ENTRIES, MAX_STR } from '../public/journey/save-code.js';
import { createSkips } from '../public/journey/skip-core.js';
import { createFishing } from '../public/journey/fish-core.js';
import { createClams } from '../public/journey/clam-core.js';
import { createAlbum } from '../public/journey/scenic-core.js';
import { createHopper } from '../public/journey/hopper-core.js';
import { createHaggle, LOG_MAX } from '../public/journey/haggle-core.js';
import { createSnow, MAX_MEN } from '../public/journey/snow-core.js';
import { createStones, MAX_TOWERS } from '../public/journey/stone-core.js';
import { journeyActivities } from './helpers/journey-activities.mjs';

const now = Date.parse('2026-12-10T08:00:00Z');
const source = journeyActivities(now);
for (const compress of [false, true]) {
  const result = await decode(await encode(source, { compress }));
  assert.deepEqual(result.data, source);
  assert.deepEqual(result.dropped, []);
  assert.equal(result.version, 1);
}
assert.deepEqual(merge(source, source), source, 'imports do not add the same progress twice');
assert.deepEqual(merge({}, source), source);
assert.deepEqual(merge(source, {}), source);

// Playing a round after a restore needs the very same objects captured by
// the cores at construction. The next export must include the new results.
{
  const saved = {};
  const skips = createSkips(saved, () => 0.99);
  const fish = createFishing(saved, () => 0.25);
  const clams = createClams(saved, () => 0.5);
  const album = createAlbum(saved);
  const snow = createSnow(saved);
  const stones = createStones(saved);
  const trade = createHaggle(saved);
  const hopper = createHopper(saved, { stations: [{ name: '서울역' }, { name: '대전역' }] });
  applyInPlace(saved, (await decode(await encode(source))).data);
  assert.equal(skips.best('부산'), 9);
  assert.equal(skips.throws, 12);
  skips.press('부산', now);
  assert.ok(skips.press('부산', now + 600).rec);
  assert.deepEqual([clams.book.digs, clams.met], [3, ['바지락']]);
  assert.equal(fish.saved.casts, 5);
  const cast = fish.cast({ city: '부산', kind: 'sea', month: 12 }, now);
  const catchResult = fish.hook(cast.bite);
  assert.equal(catchResult.type, 'catch');
  assert.equal(album.count(), 1);
  album.add('beach', '해운대', '📮', now + 10);
  assert.equal(trade.haggle('구포시장', '2026-12-10').again, true);
  assert.equal(trade.log.length, 1);
  assert.equal(hopper.state(now).cities.length, 2);
  assert.equal(snow.near(123, -8, 1).length, 1);
  assert.equal(stones.near(30, -7, 1).length, 1);

  const after = (await decode(await encode(saved))).data;
  assert.equal(after.skips.throws, 13);
  assert.equal(after.skips.best.부산, 12);
  assert.equal(after.fish.casts, 6);
  assert.equal(after.fish.log[catchResult.name].city, '부산');
  assert.equal(after.album.beach.n, 3);
  assert.deepEqual(createSkips(after).places(), skips.places());
  // A code from before these fields existed must not disable a live game.
  applyInPlace(saved, { cities: { 제주: now } });
  assert.equal(skips.throws, 13);
  assert.equal(fish.saved.casts, 6);
  assert.equal(stones.near(30, -7, 1).length, 1);
  applyInPlace(saved, { skips: { best: {}, throws: 0 } });
  assert.equal(skips.best('부산'), 0, 'an explicit empty record resets progress');
}

// Maxima are independent of the first achievement. Zero is an unearned
// achievement, not a timestamp earlier than all the others.
{
  const other = journeyActivities(now + 10);
  other.skips.best = { 부산: 6, 인천: 8 };
  other.skips.throws = 20;
  other.plane.cities.부산 = { t: 0, d: 40 };
  other.fish.log.붕어 = { n: 4, best: 20, first: now - 3, city: '울산' };
  other.wx.인천 = { snow: now - 1, done: now, kind: 'snow' };
  other.album.beach = { t: now - 5, l: now - 1, n: 10, p: '해운대', k: '🖼️' };
  other.hag.구포시장 = { d: '2026-12-12', n: 4 };
  other.hop = { day: '2026-12-11', cities: ['부산'], legs: [], best: 1 };
  other.trivia.인천 = 2;
  other.hero.부산 = 3;
  const a = structuredClone(source), b = structuredClone(other);
  const result = merge(source, other);
  assert.deepEqual(result.skips, { best: { 부산: 9, 인천: 8 }, throws: 20 });
  assert.deepEqual(result.plane.cities.부산, { t: now, d: 40 });
  assert.deepEqual(merge(other, source).plane, result.plane);
  assert.deepEqual(result.fish.log.붕어, { n: 4, best: 25, first: now - 3, city: '울산' });
  assert.deepEqual(result.wx.인천, { rain: now, snow: now - 1, done: now, kind: 'snow' });
  assert.deepEqual(result.album.beach, { ...other.album.beach, l: now + 1 });
  assert.deepEqual(result.hag.구포시장, other.hag.구포시장);
  assert.deepEqual(result.hop, { ...other.hop, days: 2, best: 5, badge: now });
  assert.equal(result.hero.부산, 3);
  assert.equal(result.trivia.인천, 1);
  assert.equal(result.mail.at, now + 10);
  assert.deepEqual(merge(result, other), result);
  result.stones.towers[0].s[0][0] = 9;
  result.hagLog[0].m = 'changed';
  result.album.beach.n++;
  assert.deepEqual(source, a);
  assert.deepEqual(other, b);
  const copy = validate(source).data;
  copy.hop.legs[0][0] = 'changed';
  assert.deepEqual(source, a);
}

// Merge capped lists in the order used by the game, keeping their newest
// records. Test overlapping backups as well as disjoint histories.
{
  const batch = start => {
    const deals = Array.from({ length: LOG_MAX }, (_, i) => ({
      ...source.hagLog[0], d: '2026-12-' + (20 + start - i),
    }));
    const placed = (item, n) => Array.from({ length: n }, (_, i) => ({ ...item, t: now + start + i }));
    return {
      hagLog: deals,
      stones: { ...source.stones, towers: placed(source.stones.towers[0], MAX_TOWERS) },
      snow: { ...source.snow, men: placed(source.snow.men[0], MAX_MEN) },
    };
  };
  const before = batch(0), after = batch(3);
  assert.deepEqual(merge(before, after), after);
  assert.deepEqual(merge(after, before), after);
}

const invalid = [
  { railKm: { km: -1, n: 1 } },
  { hero: { 대구: 4 } },
  { busFare: { 서울: 1.5 } },
  { skips: { best: [], throws: 1 } },
  { cats: { coats: {}, cities: { 서울: '1' } } },
  { fish: { casts: 2, log: { 붕어: { first: 1, n: 2, best: 5 } } } },
  { hop: { legs: [['서울역', '대전역', -5]] } },
  { hagLog: Array(LOG_MAX + 1).fill(source.hagLog[0]) },
  { wx: { 인천: { kind: 'sun' } } },
  { mail: { ...source.mail, msg: '<b>text</b>' } },
  { album: { beach: { ...source.album.beach, p: 'x'.repeat(MAX_STR + 1) } } },
  { stones: { ...source.stones, towers: [{ ...source.stones.towers[0], s: [[1, 2, 3, 4]] }] } },
  { snow: { ...source.snow, men: [{ ...source.snow.men[0], r1: 1000 }] } },
  { boat: { boats: 1, cities: { 제주: { d: Infinity, t: 0 } } } },
  { picnic: { ...source.picnic, days: { day: [5] } } },
  { skips: { ...source.skips, newerField: true } },
  JSON.parse('{"fish":{"casts":1,"log":{"__proto__":{}}}}'),
  { stars: 'yes' },
  { cine: Object.fromEntries(Array.from({ length: MAX_ENTRIES + 1 }, (_, i) => ['c' + i, i])) },
];
for (const sample of invalid) {
  await assert.rejects(encode(sample), { code: 'schema' });
  assert.throws(() => merge(source, sample), { code: 'schema' });
}
console.log('[PASS] SWJ1 activity records, playing after import, overlapping histories, bounded objects and invalid fields');
