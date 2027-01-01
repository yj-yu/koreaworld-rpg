import assert from 'node:assert/strict';
import { departure, advance, preview, ticket, resumeTour } from '../public/journey/troupe/circuit.js';
import { festivals, festivalById, roles } from '../public/journey/troupe/festival-stories.js';
import {
  rushes, critique, festivalTicket, openFestival, nextShots, cuttingGuide, stronger,
} from '../public/journey/troupe/festival-cut.js';
import { editFestival, festivalArchive, carryCut } from '../public/journey/troupe/festival-archive.js';
import { compareCuts, opportunities, rescueCut } from '../public/journey/troupe/festival-planner.js';
import { filmTimeline, stagePose } from '../public/journey/troupe/festival-film.js';
import { limits } from '../public/journey/troupe/rig.js';
import { performance } from '../public/journey/troupe/season.js';
import { exhibits } from '../public/journey/troupe/gallery-calls.js';
import { enterGallery, findWalk } from '../public/journey/troupe/exhibition.js';
import { galleryEntry } from '../public/journey/troupe/gallery-ticket.js';
import { commissions, itinerary } from '../public/journey/troupe/dispatch.js';
import { routes, follow } from '../public/journey/troupe/connections.js';
import { clothOrders } from '../public/journey/troupe/cloth-orders.js';
import { templateSolution } from '../public/journey/troupe/patchwork.js';
import { stitchCode } from '../public/journey/troupe/cloth-book.js';
import { weaveOrders } from '../public/journey/troupe/weave-orders.js';
import { traceWeave, shuttleStart } from '../public/journey/troupe/loom.js';
import { sampler } from '../public/journey/troupe/loom-register.js';
import { showTextile, orderAt } from '../public/journey/troupe/textile-tour.js';
import { parades } from '../public/journey/troupe/parade-calls.js';
import { assemble, shortMarch } from '../public/journey/troupe/procession.js';
import { marchSlip } from '../public/journey/troupe/parade-log.js';

const play = performance(0);
while (!play.report.complete) {
  if (!play.game) assert.ok(play.choose(0));
  for (const move of play.game.hint()) assert.ok(play.game.move(move));
  assert.ok(play.submit());
}
function localShow(town, flags) {
  const i = orderAt(town);
  const quilt = stitchCode(i, templateSolution(clothOrders[i].pattern).rows);
  const { spec } = weaveOrders[i];
  const strip = sampler(i, traceWeave(spec, shuttleStart(spec)).result.suffix);
  const { map } = parades[i];
  const slip = marchSlip(i, shortMarch(map, assemble(map)).best.code);
  return showTextile(flags ? 'parade' : 'market', strip, quilt, flags ? slip : null);
}

function visit(origin, ...actions) {
  let state = departure(origin, 5);
  for (let command of actions) {
    if (command === 'gallery') {
      const { plan } = exhibits.get(state.at);
      const path = findWalk(plan, enterGallery(plan)).winner.path;
      command = 'exhibit:' + galleryEntry(state.at, path);
    }
    if (command === 'craft' || command === 'flags') command = localShow(state.at, command === 'flags');
    if (command === 'play') command += ':' + play.code;
    if ((command.startsWith('play:') || command.startsWith('revue:'))) {
      while (preview(state, command).error === 'dark') state = advance(state, 'mend');
    }
    const next = advance(state, command);
    assert.ok(next, [origin, state.at, state.day, command, preview(state, command).error].join(' '));
    state = next;
  }
  assert.deepEqual(resumeTour(ticket(state)), state);
  return state;
}
const mail = commissions[0];
const post = itinerary(departure(mail.stops[0], 4), mail,
  { offer: 0, task: 0, transport: 'cheap' }, { routes, follow, advance });
const examples = {
  ford: visit('bridge', 'street', 'go:mill', 'street'),
  mend: visit('mill', 'street', 'mend', 'go:bridge', 'flags'),
  exchange: visit('loom', 'craft', 'go:tiles', 'gallery'),
  coast: visit('cliff', 'street', 'go:island', 'street', 'mend'),
  return: visit('bridge', 'street', 'go:loom', 'craft', 'go:bridge', 'mend', 'play'),
  weavers: visit('bridge', 'craft', 'go:paper', 'craft', 'go:sun', 'flags'),
  ensemble: visit('arch', 'crew:join.sol', 'crew:join.byeol', 'revue:alley.sol.byeol',
    'go:willow', 'mend', 'revue:soda.byeol.sol'),
  atlas: visit('bridge', 'kit:case', 'street', 'go:mill', 'play', 'go:ridge', 'gallery'),
  mail: visit(mail.stops[0], ...post.end.log.flatMap((row, i) => i === 1 ?
    [row.action, 'gallery'] : [row.action])),
  lanterns: visit('bridge', 'street', 'go:paper', 'gallery', 'go:sun', 'flags'),
};
let raw = null;
const storage = {
  getItem() { return raw; },
  setItem(k, next) { assert.equal(k, 'koop.shadow.festival-cuts.v1'); raw = next; },
};
const shelf = festivalArchive(storage);
const kinds = new Set();
let frames = 0;
assert.equal(festivalById.size, festivals.length);
for (const call of festivals) {
  assert.equal(call.endings.length, 3);
  for (const part of call.parts.concat(call.bonus)) assert.ok(roles[part]);
  const state = examples[call.id];
  const clips = rushes(state);
  const found = cuttingGuide(call, clips);
  assert.ok(!found.limited);
  assert.ok(found.best, call.id + ' ' + JSON.stringify(clips.map(c => [...c.tags])));
  const selected = found.best.rows.map(shot => shot.index);
  const doc = editFestival(state, call);
  for (const index of selected) {
    assert.ok(nextShots(call, clips, doc.chosen).some(clip => clip.index === index));
    assert.ok(doc.insert(index));
    assert.ok(!doc.insert(index));
  }
  assert.deepEqual(doc.report, found.best);
  assert.ok(doc.trim(0));
  assert.equal(doc.chosen.length, 0);
  assert.ok(doc.undo());
  assert.deepEqual(doc.chosen, selected);
  assert.ok(doc.redo());
  assert.ok(doc.set(selected));
  assert.ok(!doc.canRedo);
  assert.ok(!doc.replace(-1, 0));
  const code = festivalTicket(state, call.id, selected);
  const film = openFestival(code);
  assert.ok(film);
  assert.deepEqual(film.review, doc.report);
  assert.equal(film.state.log.length, selected.at(-1) + 1);
  assert.ok(!openFestival(code + '|mend'));
  assert.ok(!openFestival(code.replace('STP1:', 'STP2:')));
  assert.ok(shelf.collect(state, call.id, selected));
  assert.equal(shelf.collect(state, call.id, selected), false);
  assert.equal(shelf.read(call.id), code);
  const timeline = filmTimeline(film);
  assert.equal(timeline.shots.length, selected.length + 2);
  assert.equal(timeline.sample(-1).tick, 0);
  assert.equal(timeline.sample(NaN).tick, 0);
  assert.equal(timeline.sample(1e8).tick, timeline.duration);
  assert.equal(timeline.sample(timeline.duration).fade, 1);
  for (const [i, shot] of timeline.shots.entries()) {
    kinds.add(shot.type);
    assert.equal(timeline.sample(shot.start).index, i);
    assert.equal(timeline.sample(shot.start + shot.length - .5).index, i);
    for (let n = 0; n < 24; n++) {
      const frame = timeline.sample(shot.start + shot.length * n / 24);
      assert.ok(frame.u >= 0 && frame.u < 1);
      assert.ok(frame.fade >= 0 && frame.fade <= 1);
      if (frame.type === 'stage' || frame.type === 'quiet') {
        for (const side of [false, true]) {
          for (const [key, value] of Object.entries(stagePose(frame, side))) {
            assert.ok(value >= limits[key][0] && value <= limits[key][1]);
          }
        }
      }
      frames++;
    }
  }
}
assert.equal(shelf.count, festivals.length);
assert.equal(festivalArchive(storage).count, shelf.count);
for (const kind of ['title','travel','quiet','stage','gallery','march','mail','end']) assert.ok(kinds.has(kind), kind);
const first = festivals[0], short = examples.ford;
const wrong = [null, {}, 'STP1:ford:012:bad', 'STP1:ford:002:' + ticket(short),
  'STP1:ford:210:' + ticket(short), 'STP1:ford:012:' + ticket(short).replace('mill','island'),
  'STP1:bad:012:' + ticket(short), 'a'.repeat(38101)];
for (const code of wrong) assert.equal(openFestival(code), null);
assert.equal(festivalTicket(short, 'unknown', []), null);
assert.equal(festivalTicket(short, first.id, [0,1]), null);
assert.equal(critique(first, rushes(short), [0,0]).error, 'sequence');
assert.equal(critique(first, rushes(short), [1]).error, 'part');
assert.equal(critique(first, rushes(short), [0,5]).error, 'missing');
assert.equal(critique(first, rushes(short), [0,1,2,3]).error, 'length');

const long = visit('bridge','street','street','go:mill','street','mend','street','go:arch','street');
const original = [0,2,5];
const clips = rushes(long);
const review = critique(first, clips, original);
const swaps = compareCuts(first, clips, original);
assert.ok(swaps.length);
for (const swap of swaps) {
  const changed = critique(first, clips, swap.replacement);
  assert.equal(changed.stars - review.stars, swap.stars);
  assert.equal(changed.guests - review.guests, swap.guests);
  assert.equal(changed.span - review.span, swap.span);
}
assert.equal(cuttingGuide(first, clips, [], 1).limited, true);
assert.equal(cuttingGuide(first, clips, [], 0), null);
const rescue = rescueCut(first, clips, [7]);
assert.ok(rescue.best);
assert.equal(rescue.remove, 1);
assert.ok(stronger(rescue.best, review));
assert.ok(opportunities(clips)[0].ready);
assert.deepEqual(carryCut(short, advance(short,'mend'), [0,1,2]), [0,1,2]);
assert.deepEqual(carryCut(short, long, [0,1,2]), [0]);
assert.deepEqual(carryCut(short, examples.mend, [0,1,2]), []);
assert.deepEqual(carryCut(short, departure('bridge', 6), [0]), []);
raw = null;
const copy = festivalArchive(storage);
raw = '[]';
assert.ok(copy.collect(long, 'mend', [3,4,6,7]));
assert.ok(copy.locked && copy.conflict);
assert.equal(raw, '[]');
// Damage to any one screening must leave the other nine playable.
const volume = festivals.map(call => shelf.read(call.id));
for (const [index, missing] of festivals.entries()) {
  const damaged = volume.slice();
  damaged[index] = damaged[index].slice(0, -1) + '!';
  const originalVolume = JSON.stringify(damaged);
  raw = originalVolume;
  const restored = festivalArchive(storage);
  assert.ok(restored.conflict && restored.locked);
  assert.equal(restored.count, festivals.length - 1);
  assert.equal(restored.read(missing.id), undefined);
  for (const call of festivals) {
    if (call === missing) continue;
    const recovered = restored.read(call.id);
    assert.equal(recovered, shelf.read(call.id));
    assert.equal(openFestival(recovered).call.id, call.id);
  }
  const repair = openFestival(volume[index]);
  assert.ok(restored.collect(repair.state, missing.id, repair.chosen));
  assert.equal(restored.count, festivals.length);
  assert.equal(raw, originalVolume);
  assert.equal(festivalArchive(storage).read(missing.id), undefined);
}
// A third copy must not bring an ambiguous recording back. A healthy
// neighbour can still be watched, irrespective of array order.
const ford = shelf.read('ford'), mend = shelf.read('mend');
for (const mixed of [[ford, mend, ford, ford], [mend, ford, null, ford], [ford, ford, {}, mend]]) {
  raw = JSON.stringify(mixed);
  const recovered = festivalArchive(storage);
  assert.ok(recovered.conflict && recovered.locked);
  assert.equal(recovered.count, 1);
  assert.equal(recovered.read('mend'), mend);
  assert.equal(recovered.read('ford'), undefined);
  assert.equal(raw, JSON.stringify(mixed));
}
raw = JSON.stringify([...volume, null]);
const oversized = festivalArchive(storage);
assert.ok(oversized.locked);
assert.equal(oversized.count, 0);
raw = JSON.stringify(volume);
assert.equal(festivalArchive(storage).locked, false);
for (const bad of ['{','null','["bad"]','x'.repeat(390001),JSON.stringify([shelf.read('ford'),shelf.read('ford')])]) {
  raw = bad;
  const safe = festivalArchive(storage);
  assert.ok(safe.locked && safe.conflict);
  assert.equal(safe.count, 0);
  assert.ok(safe.collect(short, 'ford', [0,1,2]));
  assert.equal(raw, bad);
}
console.log('Festival', festivals.length, 'verified screenings,', frames, 'sampled frames and tour edits passed');
