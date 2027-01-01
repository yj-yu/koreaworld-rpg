import assert from 'node:assert/strict';
import {
  galleryPlan, barrier, compass, enterGallery, guide, retrace, galleryAdvice, findWalk, stranded,
} from '../public/journey/troupe/exhibition.js';
import { invitations, exhibits } from '../public/journey/troupe/gallery-calls.js';
import {
  galleryEntry, checkEntry, admission, galleryNotebook, galleryAwards,
} from '../public/journey/troupe/gallery-ticket.js';
import { advance, departure, ticket, resumeTour, preview } from '../public/journey/troupe/circuit.js';
import { houses } from '../public/journey/troupe/venues.js';
import { beadPlays } from '../public/journey/troupe/bead-plays.js';
import { search } from '../public/journey/troupe/deductions.js';
import { paperHint } from '../public/journey/troupe/paper-search.js';
import { paperDesk } from '../public/journey/troupe/stencils.js';

for (const rows of [
  null, [], ['@!'], ['@@', '.!'], ['@.', '!!'], ['#.', '..'], ['@.', '2!'],
  ['@1', '1!'], ['@.', 'A!'], ['@..', '..'], ['@.', 'K!'],
]) assert.equal(galleryPlan(rows), null);
const gate = galleryPlan(['@A.', 'a.!']);
assert.equal(barrier(gate, enterGallery(gate), 'E'), 'door');
assert.equal(barrier(gate, enterGallery(gate), 'N'), 'wall');
assert.equal(barrier(gate, enterGallery(gate), 'invalid'), 'wall');
assert.equal(retrace(gate, 'SN'), null);
assert.equal(retrace(gate, 'SEE'), null);
assert.equal(retrace(gate, 'SENES').complete, true);
assert.equal(retrace(gate, 'SENESN'), null);
assert.equal(retrace(gate, 'Sx'), null);
assert.equal(galleryAdvice(gate, retrace(gate, 'SENES')).type, 'done');
const flip = galleryPlan(['@aa', '!.A']);
assert.equal(retrace(flip, 'EE').a, false);
assert.equal(retrace(flip, 'EES'), null);
const arrow = galleryPlan(['@>.', '1.!']);
assert.equal(barrier(arrow, retrace(arrow, 'E'), 'S'), 'arrow');
const ordered = galleryPlan(['@2.', '1.!']);
assert.equal(barrier(ordered, enterGallery(ordered), 'E'), 'order');
const split = galleryPlan(['@#.', '.#!']);
assert(stranded(split, enterGallery(split)));
assert.equal(galleryAdvice(split, enterGallery(split)).type, 'back');
assert.equal(findWalk(gate, enterGallery(gate), 1).exhausted, false);
assert.equal(findWalk(gate, enterGallery(gate), 0), null);

// Independent depth-first enumeration on small maps, without the
// connectivity or degree pruning used by the interactive guide.
function slow(plan, walk) {
  if (walk.complete) return walk.turns;
  let best = Infinity;
  for (const dir of compass) {
    const next = guide(plan, walk, dir);
    if (next) best = Math.min(best, slow(plan, next));
  }
  return best;
}

let raw = null;
const storage = { getItem() { return raw; }, setItem(_, value) { raw = value; } };
const book = galleryNotebook(storage);
const stale = galleryNotebook(storage);
let turns = 0, steps = 0;
assert.equal(exhibits.size, houses.length);
for (const venue of houses) {
  const call = exhibits.get(venue.id);
  const { plan, bead, screen, house, par } = call;
  const start = enterGallery(plan);
  const result = findWalk(plan, start, 20000, true);
  assert(result.exhausted);
  assert(result.winner.complete);
  assert.equal(result.winner.turns, par, house);
  if (plan.tiles.length <= 20) assert.equal(slow(plan, start), par);
  turns += par;
  let current = start;
  while (!current.complete) {
    const tip = galleryAdvice(plan, current);
    assert.equal(tip.type, 'step');
    current = guide(plan, current, tip.direction);
    steps++;
  }
  assert.equal(current.visited.size, plan.tiles.length);
  const path = result.winner.path;
  assert(book.save(house, path));
  assert.equal(galleryNotebook(storage).open(house).path, path);
  const sculpture = search(beadPlays[bead].box).answers[0];
  const desk = paperDesk(screen);
  for (const step of paperHint(desk.plan, desk.state).steps) assert(desk.play(step));
  const full = galleryEntry(house, path, sculpture, desk.code);
  assert.equal(checkEntry(full).stars, 3);
  assert.equal(checkEntry(full + '~'), null);
  assert.equal(checkEntry(galleryEntry(house, path.slice(1), sculpture, desk.code)), null);
  assert.equal(checkEntry(galleryEntry(house, path, sculpture.slice(1), desk.code)), null);
  assert.equal(checkEntry(galleryEntry(house, path, sculpture, 'STF1.0')), null);
  assert.equal(checkEntry(galleryEntry(house, path, null, desk.code)).stars, 2);
  const simple = galleryEntry(house, path);
  const origin = departure(house, 1);
  const basic = admission(origin, simple);
  const show = admission(origin, full);
  assert(show.guests > basic.guests);
  assert(show.guests <= venue.seats);
  assert.equal(show.gallery.pieces, 2);
  const action = 'exhibit:' + full;
  const state = advance(origin, action);
  assert.equal(state.day, 2);
  assert.equal(state.coins, 55 + show.income);
  assert.equal(state.wear, 2);
  assert.equal(state.guests, show.guests);
  assert.equal(state.fame, 3);
  assert.deepEqual(resumeTour(ticket(state)), state);
  assert.equal(preview(state, action).error, 'exhibited');
  assert.equal(advance(state, action), null);
  assert.equal(resumeTour(ticket(state) + '|' + action), null);
  assert.equal(advance(departure(house === 'pine' ? 'bridge' : 'pine', 1), action), null);
  assert.equal(advance({ ...origin, wear: 8 }, action), null);
  assert.equal(advance({ ...origin, day: 25 }, action), null);
  assert.deepEqual(galleryAwards(state).map(row => row.value), [1, 1, 3]);
}
assert.equal(invitations.length, 16);
assert(!book.save('missing', ''));
assert(!book.save('bridge', 'QQQ'));
stale.save('bridge', '');
assert(stale.locked);
assert(!book.locked);
raw += '|bridge~';
assert(galleryNotebook(storage).locked);
assert(galleryNotebook(null).locked);
console.log('Gallery walks', invitations.length, 'cities,', steps, 'guided moves,', turns, 'optimal turns');
