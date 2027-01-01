// Cross-feature saves must replay without a studio, DOM or local storage.
// In particular a user can change their best work after touring with it.
import assert from 'node:assert/strict';
import {
  advance, departure, preview, ticket, resumeTour, distinctions,
} from '../public/journey/troupe/circuit.js';
import { connections, days, houses, weather } from '../public/journey/troupe/venues.js';
import { galleryEntry } from '../public/journey/troupe/gallery-ticket.js';
import { exhibits } from '../public/journey/troupe/gallery-calls.js';
import { findWalk, enterGallery } from '../public/journey/troupe/exhibition.js';
import { shortMarch, assemble } from '../public/journey/troupe/procession.js';
import { parades } from '../public/journey/troupe/parade-calls.js';
import { marchSlip, paradeLog } from '../public/journey/troupe/parade-log.js';
import { textileBook, stitchCode } from '../public/journey/troupe/cloth-book.js';
import { clothOrders } from '../public/journey/troupe/cloth-orders.js';
import { templateSolution } from '../public/journey/troupe/patchwork.js';
import { stitchSearch } from '../public/journey/troupe/seam-search.js';
import { weaveOrders } from '../public/journey/troupe/weave-orders.js';
import { loomRegister, sampler } from '../public/journey/troupe/loom-register.js';
import { traceWeave, shuttleStart } from '../public/journey/troupe/loom.js';
import { orderAt, showTextile } from '../public/journey/troupe/textile-tour.js';
import { festivalArchive } from '../public/journey/troupe/festival-archive.js';
import { festivalTicket, openFestival, cuttingGuide, rushes } from '../public/journey/troupe/festival-cut.js';
import { festivalById } from '../public/journey/troupe/festival-stories.js';
import { label } from '../public/journey/troupe/ledger.js';

function memory() {
  const items = new Map();
  return {
    getItem: name => items.get(name) ?? null,
    setItem: (name, value) => items.set(name, String(value)),
    removeItem: name => items.delete(name),
    size: () => items.size,
    reset: () => items.clear(),
  };
}

function workshop(store) {
  const looms = loomRegister(store);
  const quilts = textileBook(store);
  const marches = paradeLog(store);
  const commands = new Map();
  for (const house of houses) {
    const i = orderAt(house.id);
    const { pattern } = clothOrders[i];
    const { spec } = weaveOrders[i];
    const { map } = parades[i];
    const { plan } = exhibits.get(house.id);
    const woven = traceWeave(spec, shuttleStart(spec)).result.suffix;
    const best = shortMarch(map, assemble(map)).best;
    const sewn = templateSolution(pattern);
    const walk = findWalk(plan, enterGallery(plan)).winner;
    assert.ok(looms.remember(sampler(i, woven)));
    assert.ok(quilts.save(stitchCode(i, sewn.rows)));
    assert.ok(marches.accept(marchSlip(i, best.code)));
    const a = looms.finished(i), b = quilts.completed(i), c = marches.best(i);
    commands.set(house.id, {
      exhibit: 'exhibit:' + galleryEntry(house.id, walk.path),
      lesson: showTextile('lesson', a, null),
      market: showTextile('market', a, b),
      parade: showTextile('parade', a, b, c),
    });
  }
  return commands;
}

const storage = memory();
const actions = workshop(storage);
assert.equal(storage.size(), 3);
const prior = new Map(actions);
const book = festivalArchive(storage);
const records = [];
const skies = new Set();
const types = new Set();
let events = 0;

function apply(state, action) {
  const plan = preview(state, action);
  assert.ok(!plan.error, action + ' / ' + plan.error);
  const old = ticket(state);
  const result = advance(state, action);
  assert.ok(result);
  assert.equal(ticket(state), old);
  assert.equal(result.coins, state.coins + plan.income);
  assert.equal(result.fame, state.fame + plan.fame);
  assert.equal(result.guests, state.guests + plan.guests);
  assert.equal(result.wear, state.wear + plan.wear);
  assert.equal(result.day, state.day + plan.days);
  assert.deepEqual(resumeTour(old), state);
  const last = result.log.at(-1);
  for (const en of [false,true]) {
    const name = label((a,b) => en ? b : a, last);
    assert.equal(typeof name, 'string');
    assert.ok(name.length);
    if (en) assert.ok(!/[가-힣]/.test(name));
  }
  events++;
  return result;
}

// Use each house as both a home and a destination. The same objects
// should produce different projected earnings with and without a
// gallery audience. Weather should never change replay of an old tour.
for (const origin of houses) {
  for (const month of [1,4,7,10]) {
    const start = departure(origin.id, month);
    const works = actions.get(origin.id);
    const exhibition = apply(start, works.exhibit);
    const busy = apply(exhibition, works.parade);
    const report = busy.log.at(-1);
    assert.ok(report.textile.reunion);
    assert.equal(report.factors.local, 6);
    assert.equal(report.factors.flags, 9);
    assert.equal(report.factors.double, 5);
    assert.equal(report.guests, Math.min(origin.seats,
      Object.values(report.factors).reduce((sum, n) => sum + n, 0)));
    assert.equal(preview(start, works.parade).factors.local, 0);
    skies.add(weather(origin, month, 2));
    assert.equal(advance(busy, works.lesson), null);
    assert.equal(advance(busy, works.market), null);
    assert.equal(advance(busy, works.exhibit), null);
    assert.equal(advance({ ...start, day: days + 1 }, works.parade), null);
    assert.equal(advance({ ...start, wear: 9 }, works.parade), null);
    assert.ok(advance({ ...start, wear: 9 }, works.lesson));

    for (const edge of connections(origin.id)) {
      const clean = apply(busy, 'mend');
      const travelled = apply(clean, 'go:' + edge.to);
      types.add(edge.mode);
      assert.equal(travelled.at, edge.to);
      assert.equal(advance(travelled, works.parade), null);
      const guest = apply(travelled, actions.get(edge.to).market);
      const at = guest.log.at(-1);
      assert.ok(at.textile.mix);
      assert.equal(at.factors.variety, 4);
      assert.ok(!at.textile.reunion);
      const call = festivalById.get('exchange');
      const match = cuttingGuide(call, rushes(guest));
      assert.ok(match.best);
      const chosen = match.best.rows.map(clip => clip.index);
      const code = festivalTicket(guest, call.id, chosen);
      assert.ok(code);
      book.collect(guest, call.id, chosen);
      records.push({ guest, code, proof: ticket(guest), badges: distinctions(guest) });
    }
  }
}
assert.equal(skies.size, 5);
assert.equal(types.size, 3);
assert.equal(storage.size(), 4);
assert.equal(book.count, 1);
const saved = book.read('exchange');
assert.ok(openFestival(saved));

const quiltBook = textileBook(storage);
const loomBook = loomRegister(storage);
let changed = 0;
for (const [i, { pattern }] of clothOrders.entries()) {
  const original = quiltBook.completed(i);
  const solutions = stitchSearch(pattern, [], 1500, 4).solutions;
  for (const next of solutions) {
    const updated = stitchCode(i, next.rows);
    if (updated === original) continue;
    assert.ok(quiltBook.save(updated));
    assert.notEqual(quiltBook.completed(i), original);
    changed++;
    break;
  }
  loomBook.remember(sampler(i, ''));
  quiltBook.save(stitchCode(i, []));
}
assert.ok(changed);
assert.equal(festivalArchive(storage).read('exchange'), saved);
assert.deepEqual(actions, prior);
storage.reset();
assert.equal(festivalArchive(storage).count, 0);
assert.equal(textileBook(storage).count, 0);
assert.equal(loomRegister(storage).total, 0);
assert.equal(paradeLog(storage).count, 0);
for (const { guest, proof, code, badges } of records) {
  const replay = resumeTour(proof);
  const visit = openFestival(code);
  assert.deepEqual(replay, guest);
  assert.deepEqual(visit.state, guest);
  assert.deepEqual(distinctions(visit.state), badges);
  assert.equal(visit.review.rows.length, 3);
  assert.equal(visit.review.places.size, 2);
  assert.ok(visit.review.award);
  assert.ok(visit.review.complete);
  assert.equal(storage.size(), 0);
  const tampered = code.replace('STW1.', 'STW0.');
  assert.equal(openFestival(tampered), null);
  assert.equal(resumeTour(proof.replace('STM1.', 'STM0.')), null);
}
assert.equal(storage.size(), 0);
console.log('Tour preservation', events, 'events and', records.length, 'guest films after replacing and clearing studio records passed');
