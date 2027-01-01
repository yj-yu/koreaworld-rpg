import assert from 'node:assert/strict';
import { encode, decode, crc32, validate, merge, applyInPlace, importDraft, MAX_ENTRIES, MAX_STR } from '../public/journey/save-code.js';
import { CITY_DATA } from '../public/journey/city-data.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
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

// A traveller switches devices after visiting many districts. Preparing
// the atomic storage write should not serialize superseded live maps.
{
  const stamps = ids => Object.fromEntries(ids.map((id, i) => [id, now + i]));
  const local = {
    ...journeyActivities(now),
    cities: stamps(CITY_DATA.cities.map(c => c.id)),
    spots: stamps(CITY_DATA.cities.flatMap(c => c.spots.map(([name]) => c.id + '/' + name))),
    rail: stamps(RAIL_DATA.stations.map(([name]) => name)),
    shelf: { local: { at: now } },
    future: { local: [1, 2] },
  };
  const original = structuredClone(local);
  const incoming = (await decode(await encode({
    cities: { 부산: now - 1 }, spots: {}, rail: { 진영: now - 1 },
  }))).data;
  for (const snapshot of [incoming, merge(local, incoming)]) {
    const expected = applyInPlace(structuredClone(original), structuredClone(snapshot));
    let copies = 0;
    for (const key of ['cities', 'spots', 'rail']) {
      Object.defineProperty(local[key], 'toJSON', {
        configurable: true,
        value() { copies++; return this; },
      });
    }
    const draft = importDraft(local, snapshot);
    assert.equal(copies, 0);
    assert.deepEqual(draft, expected);
    draft.cities.부산 = 0;
    draft.shelf.local.at = 0;
    draft.future.local.push(3);
    draft.skips.throws++;
    assert.deepEqual(local, original, 'a failed commit must leave the current game untouched');
  }
}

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

// Exercise the exact checkpoint, plan, bookmark and stamp shapes written by the regional pass.
{
  const { readFileSync } = await import('node:fs');
  const { routes: ferries } = await import('../public/journey/regional-pass/ferry.js');
  const { unpack, provinces } = await import('../public/journey/regional-pass/outings-data.js');
  const { createPass } = await import('../public/journey/regional-pass/progress.js');
  const { bookmarks } = await import('../public/journey/regional-pass/planner.js');
  const { planStore } = await import('../public/journey/regional-pass/circuit.js');
  const outings = provinces.flatMap(({ id }) => {
    const pack = new URL('../public/journey/regional-pass/outings/' + id + '.json', import.meta.url);
    return unpack(id, JSON.parse(readFileSync(pack, 'utf8'))).routes;
  });
  const [a, b, c] = ferries, [walk] = outings;
  const context = saved => ({
    saved, save() {}, map: () => null, english: () => false,
    toXZ: (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950],
  });
  const saved = {}, ctx = context(saved), pass = createPass(ctx);
  const visit = (game, stop) => assert.equal(game.step(...ctx.toXZ(stop[2], stop[3])), true);
  for (const [category, route] of [['ferry', a], ['outings', walk]]) {
    assert(pass.start(category, route));
    for (const stop of route.stops) visit(pass, stop);
  }
  const book = bookmarks(ctx);
  assert(book.toggle(walk.id));
  assert(book.toggle(b.id));
  planStore(ctx).replace('ferry', [c.id, b.id]);
  assert(pass.start('ferry', c));
  visit(pass, c.stops[0]);
  const trip = { category: 'ferry', id: c.id, index: 1 };
  assert.deepEqual(saved, {
    passStamps: [a.id], passOutings: [walk.id], passFavorites: [walk.id, b.id],
    passPlan: { category: 'ferry', ids: [c.id, b.id] }, passTrip: trip,
  });
  for (const compress of [true, false]) {
    const code = await encode(saved, { compress });
    assert.match(code, /^SWJ1[jz]\./);
    const { data, dropped } = await decode(code);
    assert.deepEqual(dropped, []);
    assert.deepEqual(data, saved);
    const restored = {};
    applyInPlace(restored, merge({}, data));
    const live = context(restored), resumed = createPass(live), plan = planStore(live);
    assert.deepEqual([...bookmarks(live).favorites], [walk.id, b.id]);
    assert.deepEqual([...resumed.done], [a.id, walk.id]);
    assert.deepEqual(plan.ids, [c.id, b.id]);
    assert(resumed.start(restored.passTrip.category, c, restored.passTrip.index, true));
    for (const stop of c.stops.slice(1)) visit(resumed, stop);
    plan.finish('ferry', c.id);
    assert.deepEqual(restored.passStamps, [a.id, c.id]);
    assert.deepEqual(restored.passOutings, [walk.id]);
    assert.deepEqual(plan.ids, [b.id]);
    assert(!Object.hasOwn(restored, 'passTrip'));
  }
  const later = { ...trip, index: 2 };
  for (const [local, incoming] of [[trip, later], [later, trip]]) {
    assert.deepEqual(merge({ passTrip: local }, { passTrip: incoming }).passTrip, later);
  }
  for (const other of [{ ...later, id: b.id }, { ...later, category: 'bus' }]) {
    assert.deepEqual(merge(saved, { passTrip: other }).passTrip, trip);
  }
  const remote = { passPlan: { category: 'ferry', ids: [b.id, a.id] } };
  assert.deepEqual(merge(saved, remote).passPlan, saved.passPlan);
  assert.deepEqual(merge(remote, saved).passPlan, remote.passPlan);
  assert.deepEqual(merge(saved, saved), saved);

  const limits = { passStamps: 500, passOutings: 500, passMail: 1200, passFavorites: 100 };
  const full = {}, incoming = {}, expected = {};
  const bad = [];
  for (const [key, limit] of Object.entries(limits)) {
    const ids = Array.from({ length: limit + 1 }, (_, i) => 'gw-route-' + i);
    full[key] = ids.slice(0, limit - 1);
    incoming[key] = [ids[1], ids[0], ids[limit], ids[limit - 1]];
    expected[key] = [...full[key], ids[limit]];
    for (const value of [ids, [ids[0], ids[0]], [''], [12], ['a'.repeat(97)], ['../route'], null]) {
      bad.push({ [key]: value });
    }
  }
  assert.deepEqual(merge(full, incoming), expected);
  assert.deepEqual(merge(expected, incoming), expected);
  assert.deepEqual((await decode(await encode(expected))).data, expected);
  const { routes: buses } = await import('../public/journey/regional-pass/bus.js');
  const five = buses.slice(0, 5).map(route => route.id);
  for (const ids of [[buses[0].id], five]) {
    const input = { passPlan: { category: 'bus', ids } };
    assert.deepEqual(validate(input).data, input);
  }
  // A stale delivery past the drop-off must not displace a valid pickup.
  const { routes: deliveries } = await import('../public/journey/regional-pass/delivery.js');
  const { indexMarkets, asJourney } = await import('../public/journey/regional-pass/market-records.js');
  const catalogue = new URL('../public/data/regional-pass/market-circuits.json', import.meta.url);
  const extra = indexMarkets(JSON.parse(readFileSync(catalogue, 'utf8'))).rows.map(asJourney);
  for (const route of [...deliveries, ...extra]) {
    assert.ok(route.id.startsWith('cargo-'));
    assert.equal(route.stops.length, 2);
    const checkpoint = index => ({ passTrip: { category: 'delivery', id: route.id, index } });
    const picked = checkpoint(1);
    assert.deepEqual(merge(checkpoint(0), picked), picked);
    assert.deepEqual(merge(picked, checkpoint(0)), picked);
    assert.throws(() => merge(picked, checkpoint(2)), { code: 'schema' }, route.id);
    assert.deepEqual(picked, checkpoint(1));
    const resumed = createPass(context(picked));
    assert.ok(resumed.start('delivery', route, picked.passTrip.index, true));
    visit(resumed, route.stops[1]);
    assert.deepEqual(picked, { passStamps: [route.id] });
  }
  for (const [category, id] of [['delivery', 'future-freight'], ['relay', 'cargo-cheongsong']]) {
    const future = { passTrip: { category, id, index: 2 } };
    assert.deepEqual(validate(future).data, future);
  }

  // Older SWJ1 encoders accepted an index past the last stop. Such a
  // checkpoint previously won the merge, then failed when navigation resumed.
  const stamps = outings.map(route => route.id);
  assert.ok(stamps.length >= 492);
  const stamped = { passOutings: stamps };
  assert.deepEqual((await decode(await encode(stamped))).data, stamped);
  for (const route of outings) {
    const { id, stops, theme } = route;
    assert.ok(id.endsWith('-' + theme), id);
    const checkpoint = index => ({ passTrip: { category: 'outings', id, index } });
    const local = { ...checkpoint(1), passOutings: [walk.id] };
    for (let i = 0; i < stops.length; i++) {
      const incoming = (await decode(await encode(checkpoint(i), { compress: false }))).data;
      assert.deepEqual(incoming, checkpoint(i));
      const merged = merge(local, incoming);
      assert.equal(merged.passTrip.index, Math.max(1, i));
      const resumed = createPass(context(merged));
      assert.ok(resumed.start('outings', route, merged.passTrip.index, true));
      assert.equal(resumed.active.stop, stops[Math.max(1, i)]);
      assert.deepEqual(merged.passOutings, local.passOutings);
    }
    const pastEnd = checkpoint(stops.length);
    const raw = Buffer.from(JSON.stringify(pastEnd));
    const legacy = 'SWJ1j.' + raw.toString('base64url') + '.' + crc32(raw).toString(16).padStart(8, '0');
    await assert.rejects(decode(legacy), { code: 'schema' }, id);
    assert.throws(() => merge(local, pastEnd), { code: 'schema' }, id);
    assert.deepEqual(local, { ...checkpoint(1), passOutings: [walk.id] });
  }
  // Other catalogues and unrecognised future themes are checked on resume.
  for (const [category, id] of [['outings', 'gw-next-future'], ['bus', walk.id]]) {
    const state = { passTrip: { category, id, index: 4 } };
    assert.deepEqual(validate(state).data, state);
  }
  bad.push({ passPlan: { category: 'outings', ids: [walk.id] } });
  for (const index of [-1, 1.5, '1', Number.MAX_SAFE_INTEGER + 1]) {
    bad.push({ passTrip: { ...trip, index } });
  }
  for (const ids of [[], [...five, buses[5].id], [a.id, a.id], [null], ['a/b'], 'route']) {
    bad.push({ passPlan: { category: 'ferry', ids } });
  }
  bad.push(
    { passTrip: { ...trip, id: '<bad>' } },
    { passTrip: { ...trip, category: 'unknown' } },
    { passTrip: { ...trip, x: 1 } },
    { passPlan: { category: 'unknown', ids: [a.id] } },
    { passPlan: { ...saved.passPlan, stops: a.stops } },
  );
  for (const sample of bad) {
    assert.throws(() => validate(sample), { code: 'schema' }, JSON.stringify(sample));
    await assert.rejects(encode(sample), { code: 'schema' });
    assert.throws(() => merge(saved, sample), { code: 'schema' });
  }
  console.log('[PASS] SWJ1 regional pass, independent stamp limits, plan order and restored ferry checkpoint');
}
