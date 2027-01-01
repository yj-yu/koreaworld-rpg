// When craft halls are open, what the season lets their people do, and the round of a wood kiln.
import assert from 'node:assert/strict';
import { clock, dyeJars, hanging, inBrine, indigo, lidsOpen, mejuHangs, open, roundOfStill, sogokju, steaming, working } from '../public/workshops-kr/calendar.js';
import { KILNS, chamberHeat, firingAt, glow, lasts, shine } from '../public/workshops-kr/fire/firing.js';
import { blue } from '../public/workshops-kr/cloth/dye.js';

const at = (date, hour = 11, rain = false) => clock(hour, rain, Date.parse(date + 'T12:00:00+09:00'));
const hall = (more = {}) => ({ name: '', crafts: [], hours: null, winter: null, closed: null, ...more });

// opening hours
assert(open(hall(), at('2026-10-14')) && !open(hall(), at('2026-10-14', 8.9)) && !open(hall(), at('2026-10-14', 18)));
assert(!open(hall(), at('2026-10-12')), 'a Monday');
assert(open(hall(), at('2026-10-05')) && !open(hall(), at('2026-10-06')), 'a holiday on a Monday moves the day off');
const hansan = hall({ hours: [10, 18], winter: [10, 17], closed: ['feast'] });
assert(open(hansan, at('2026-10-12', 17.5)) && !open(hansan, at('2026-12-14', 17.5)), 'winter hours');
assert(!open(hansan, at('2027-02-07')) && !open(hansan, at('2027-09-15')) && open(hansan, at('2027-02-08')), 'Seollal and Chuseok');
assert(!open(hall({ closed: ['sun', 'holiday'] }), at('2026-10-11')) && !open(hall({ closed: ['sun', 'holiday'] }), at('2026-10-09')) && open(hall({ closed: ['none'] }), at('2026-10-11')));
assert(!working(hall(), at('2026-10-14', 12.5)) && !working(hall(), at('2026-10-14', 17.7)) && working(hall(), at('2026-10-14', 14)));

// a year of fibres and jars
const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
const months = rule => new Set(days.filter(rule).map(d => +d.slice(5, 7)));
const paper = hall({ crafts: ['paper'] });
const hemp = hall({ crafts: ['hemp'] });
assert.deepEqual([...months(d => steaming(paper, at(d)) === 'steam')], [1, 2, 12], 'mulberry is steamed in winter');
assert.deepEqual([...months(d => steaming(hemp, at(d)) === 'steam')], [6, 7], 'hemp at its harvest');
assert.deepEqual([...months(d => hanging(hall({ crafts: ['ramie'] }), at(d)))], [5, 6, 8, 9, 10, 11], 'three cuts of ramie');
assert.equal(hanging(paper, at('2027-01-13', 11, true)), '', 'nothing hangs in the rain');
assert.equal(steaming(paper, at(days.find(d => steaming(paper, at(d, 14.9))), 15.1)), 'peel', 'eight hours');
for (let i = 1; i < 215; i++) assert(indigo(i) >= indigo(i - 1), 'indigo grows until it is cut');
assert(indigo(215) >= .6 && indigo(215) <= .7 && indigo(217) < .2 && indigo(330) === 0, 'cut early in August at 60 to 70 cm');
assert.deepEqual(['2027-08-04', '2027-08-06', '2027-08-07', '2027-08-12', '2027-08-20'].map(d => dyeJars(at(d).day)), ['dye', 'steep', 'lime', 'froth', 'dye']);
const gochujang = hall({ ware: 'gochujang' });
assert(mejuHangs(gochujang, at('2027-09-10')) && !mejuHangs(hall(), at('2027-09-10')) && mejuHangs(hall(), at('2027-01-10')) && !mejuHangs(gochujang, at('2027-06-10')));
const brine = days.filter(d => inBrine(at(d))).length;
assert(brine >= 40 && brine <= 60, `${brine} days in the brine`);
assert(lidsOpen(at('2027-05-10', 12)) && !lidsOpen(at('2027-05-10', 12, true)) && !lidsOpen(at('2027-05-10', 20)));
const sealed = days.filter(d => sogokju(at(d)) === 'sealed').length;
assert(sealed >= 45 && sealed <= 110, `${sealed} sealed days in the calendar year`);
assert.equal(sogokju(at('2026-11-20')), 'brew', 'the tenth lunar month');
for (const [i, d] of days.entries()) if (i > 3 && roundOfStill(at(d)) === 'distil') assert.equal(roundOfStill(at(days[i - 3])), 'rice', 'two days of mash before the still');
const lightness = [0, 1, 4, 8, 15].map(n => blue(n).reduce((a, b) => a + b));
for (let i = 1; i < lightness.length; i++) assert(lightness[i] < lightness[i - 1], 'every dip is deeper');

// the round of a kiln
const HOUR = 36e5;
for (const kind of ['kiln', 'onggi']) {
  const k = KILNS[kind];
  const start = Date.parse('2027-01-01T00:00:00+09:00');
  let lit = start;
  while (!(firingAt(kind, 7, lit).phase === 'fire' && firingAt(kind, 7, lit - HOUR).phase !== 'fire')) lit += HOUR;
  assert.equal((lit + 9 * HOUR) / HOUR % 24, 10, 'lit at ten in the morning');
  const seen = [];
  let last = 0;
  for (let h = 0; h < k.cycle * 24; h++) {
    const f = firingAt(kind, 7, lit + h * HOUR);
    if (seen.at(-1) !== f.phase) seen.push(f.phase);
    assert(Math.abs(f.hours - h) < 1e-6);
    if (f.phase === 'fire') {
      assert(f.heat >= last, `${kind}: colder after ${h} hours`);
      last = f.heat;
      assert(f.chamber <= k.chambers && (h < k.front) === (f.chamber === 0));
      // the fire climbs: never hotter in a higher chamber
      for (let c = 2; c <= k.chambers; c++) assert(chamberHeat(kind, f, c) <= chamberHeat(kind, f, c - 1) + 1e-9);
    }
    if (f.phase === 'open') assert(f.heat < 60, 'cool enough for hands');
  }
  assert.deepEqual(seen, ['fire', 'cool', 'open', 'make', 'load'], kind);
  assert(last > k.top - 10 && last <= k.top, `${kind}: ${last} degrees in the last hour`);
}
assert.equal(lasts('kiln'), 40);
assert.equal(lasts('onggi'), 168);
assert.equal(firingAt('kiln', 7, Date.now()).phase, firingAt('kiln', 7, Date.now() + 28 * 24 * HOUR).phase);
const red = heat => glow(heat)[1] / glow(heat)[0];
assert(red(700) < red(1000) && red(1000) < red(1300) && shine(400) === 0 && shine(1300) === 1);
console.log('workshops-kr rules: hours, seasons, jars, the round of the kilns [OK]');

// A player's five pots share craft progress with existing work at these halls.
import { collect, fit, hallFor, halls, initial, limits, patterns, pieceAt, schedule, turn } from '../public/workshops-kr/studio/lesson.js';
import { readFileSync } from 'node:fs';
const places = JSON.parse(readFileSync(new URL('../public/data/country/crafts.json', import.meta.url))).places;
const wheels = places.filter(p => p.at.some(([role]) => role === 'wheel'));
const kept = {};
for (const hall of halls) {
  const place = wheels.find(p => p.name === hall.name);
  assert.equal(hallFor(place), hall);
  assert.equal(hallFor({ ...place, ware: null }), undefined);
  assert(!fit(hall, initial()).ready);
  assert(fit(hall, hall.shape).ready);
  for (const [i, n] of hall.shape.entries()) {
    assert(n >= limits[i][0] && n <= limits[i][1]);
    const high = hall.shape.with(i, n + 5);
    assert.deepEqual(fit(hall, high), { worst: i, high: true, ready: false });
    assert(fit(hall, hall.shape.with(i, n - 4)).ready);
  }
  const marks = schedule(hall);
  assert.equal(marks, KILNS[place.crafts[0]].steps);
  for (let i = 0; i < marks.length - 1; i++) {
    const { start, goal, options } = turn(hall, i);
    assert(options.every(n => n > 0));
    assert.equal(options.filter(n => start + n === goal).length, 1);
  }
  kept[hall.name] = { day: 37 };
  assert(!collect(kept, hall, initial(), 1, true));
  assert(!collect(kept, hall, hall.shape, patterns.length, true));
  assert.equal(pieceAt(kept, hall), null);
  const draft = [...hall.shape];
  assert(collect(kept, hall, draft, 1, true));
  draft[0] = 0;
  assert.deepEqual(pieceAt(kept, hall).shape, hall.shape);
  assert(collect(kept, hall, hall.shape, 2, false));
  assert.equal(kept[hall.name].day, 37);
  assert.deepEqual(pieceAt(JSON.parse(JSON.stringify(kept)), hall), { shape: hall.shape, pattern: 2, clean: true });
  assert.equal(pieceAt({ [hall.name]: { vessel: { shape: [null], pattern: -1 } } }, hall), null);
}
assert.equal(Object.keys(kept).length, 5);

// Weave each pattern on every available loom and reverse each pass.
import { studioFor, studios, swatch, pass, undo, keepCloth, clothAt, threadAt } from '../public/workshops-kr/studio/weave.js';
const looms = places.flatMap(p => p.at.filter(([role]) => role === 'loom').map(() => p));
for (const studio of studios) {
  const matching = looms.filter(p => studioFor(p) === studio);
  assert(matching.length > 0);
  for (const place of matching) {
    const save = { [place.name]: { day: 19 } };
    let work = swatch(studio);
    assert.equal(clothAt(save, studio), null);
    assert(!keepCloth(save, studio, work));
    assert(!keepCloth(save, studio, swatch(studio, '2'.repeat(studio.rows.length), true)));
    for (const [i, colour] of [...studio.rows].entries()) {
      assert.equal(work.right, i % 2 === 0);
      assert.equal(pass(studio, work, (+colour + 1) % 3), null);
      const next = pass(studio, work, +colour);
      assert.deepEqual(undo(studio, next), work);
      for (let x = 0; x < 16; x++) {
        assert.equal(threadAt(studio, next.rows, x, i), (x + i) % 2 ? colour : studio.warp[x % 8]);
      }
      work = next;
    }
    assert(work.done);
    assert.equal(pass(studio, work, 1), null);
    assert(keepCloth(save, studio, work));
    const custom = swatch(studio, '2'.repeat(studio.rows.length), true);
    assert(keepCloth(save, studio, custom));
    assert.equal(save[place.name].day, 19);
    assert.equal(clothAt(JSON.parse(JSON.stringify(save)), studio), custom.rows);
    for (const bad of [null, 4, {}, '9', studio.rows + '0', [studio.rows]]) {
      assert.equal(clothAt({ [place.name]: { cloth: bad } }, studio), null);
    }
  }
}

// One stop per hall. Opening hours come from the same calendar as the workers.
import { guideTo, tourStops } from '../public/workshops-kr/studio/tour.js';
import { patternsByPlace, patternFor, startFold, mark, foldedIndex, marked, maskOf, dipOrAir, matches, keepSample, sampleAt, traceSample, maxDips } from '../public/workshops-kr/studio/folds.js';
import { boxes, boxFor, bandsAt, shift, keepBands } from '../public/workshops-kr/studio/bands.js';
import { yards, yardFor, canStep, hintFor, walked, finishWalk } from '../public/workshops-kr/studio/paths.js';
import { brassHall, gongFor, gongProgress, gongCount, startRim, strike, finishRim } from '../public/workshops-kr/studio/rim.js';
import { galleries, galleryFor, deal, reveal, bestAt, recordPairs, complete as allFound } from '../public/workshops-kr/studio/pairs.js';
const startHall = wheels[0];
const tourAt = (hour, saved = {}) => tourStops(places, startHall, startHall, at('2026-10-14', hour), saved);
const dayStops = tourAt(11);
assert.equal(dayStops.length, halls.length + studios.length + patternsByPlace.length + boxes.length + yards.length + 1 + galleries.length);
assert.equal(new Set(dayStops.map(s => s.name)).size, dayStops.length);
assert(dayStops.every(s => s.open && !s.done));
assert(tourAt(23).every(s => !s.open));
assert(dayStops.at(-1).here);
assert(dayStops.slice(1, -1).every((s, i) => s.distance >= dayStops[i].distance));
assert.equal(tourAt(11, kept).filter(s => s.done).length, halls.length);
assert(places.every(p => !p.pieces));
const destinations = [];
let present = true;
const routeKit = { G: () => ({ phone: async () => ({ setNav: p => destinations.push(p) }) }), L: name => name };
assert(!await guideTo(routeKit, dayStops.at(-1), () => true));
const late = guideTo(routeKit, dayStops[0], () => present);
present = false;
assert(!await late);
assert.equal(destinations.length, 0);
const firstStop = dayStops[0];
assert(await guideTo(routeKit, firstStop, () => true));
assert.deepEqual(destinations, [{ name: firstStop.name, x: firstStop.x, z: firstStop.z, route: true }]);

// Every punched mark is repeated once in each quadrant.
const copies = Array(16).fill(0);
for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) copies[foldedIndex(x, y)]++;
assert.deepEqual(copies, Array(16).fill(4));
const archive = {};
for (const s of patternsByPlace) {
  const place = places.find(p => patternFor(p) === s);
  assert(place.at.some(([role]) => role === (s.kind === 'paper' ? 'sheets' : 'lines')));
  archive[s.name] = { day: 3, dips: 5 };
  let work = startFold();
  assert.equal(mark(work, -1), work);
  assert.equal(mark(work, 16), work);
  assert.equal(dipOrAir(work), work);
  assert(!keepSample(archive, s, work));
  for (const i of s.marks) {
    const next = mark(work, i);
    assert(marked(next.mask, i));
    assert.deepEqual(mark(next, i), work);
    work = next;
  }
  assert.equal(work.mask, maskOf(s.marks));
  for (let i = 0; i < (s.dips || 0); i++) {
    assert(!matches(s, work));
    work = dipOrAir(work);
    assert(work.wet);
    assert(!keepSample(archive, s, work));
    assert.equal(mark(work, 0), work);
    work = dipOrAir(work);
    assert.equal(work.dips, i + 1);
  }
  assert(matches(s, work));
  assert(keepSample(archive, s, work));
  const custom = { mask: 32768, dips: s.dips ? maxDips : 0 };
  assert(keepSample(archive, s, custom));
  assert(!keepSample(archive, s, { ...custom, mask: 65536 }));
  assert(!keepSample(archive, s, { ...custom, dips: maxDips + 1 }));
  assert.deepEqual(sampleAt(JSON.parse(JSON.stringify(archive)), s), custom);
  assert.equal(archive[s.name].day, 3);
  assert.equal(archive[s.name].dips, 5);
}
assert.equal(tourAt(11, archive).filter(s => s.done).length, patternsByPlace.length);

// A tracing must not copy dye history or unlock a lesson at a new hall.
const paperHall = patternsByPlace.find(s => s.kind === 'paper');
const dyeHall = patternsByPlace.find(s => s.kind === 'dye');
const onlyDye = { [dyeHall.name]: archive[dyeHall.name] };
assert.equal(traceSample(onlyDye, dyeHall, paperHall), null);
assert.equal(traceSample(onlyDye, paperHall, dyeHall), null);
const traced = traceSample(archive, dyeHall, paperHall);
assert.deepEqual(traced, { mask: 32768, wet: false, dips: 0 });
assert(keepSample(archive, paperHall, mark(traced, 0)));
const undyed = traceSample(archive, paperHall, dyeHall);
assert.equal(undyed.mask, 32769);
assert(!keepSample(archive, dyeHall, undyed));
assert.equal(sampleAt(archive, dyeHall).dips, maxDips);
assert(keepSample(archive, dyeHall, dipOrAir(dipOrAir(undyed))));
assert.deepEqual(sampleAt(archive, paperHall), { mask: 32769, dips: 0 });
assert.deepEqual(sampleAt(archive, dyeHall), { mask: 32769, dips: 1 });

// Compare the lazy phone destination to the actual stand transform, including
// rotated plots, a displaced model, and a second bench if the first is blocked.
import { createPlaces } from '../public/workshops-kr/places.js';
import { stand } from '../public/retreats/stand.js';
import { BENCHES } from '../public/workshops-kr/benches.js';
const survey = createPlaces({ places: structuredClone(places) });
const stopsFor = place => tourStops([place], startHall, startHall, at('2026-10-14', 11), archive);
const flat = { H: () => 0 };
const dummy = { at() {} };
let surveyed = 0;
for (const place of survey.all) {
  survey.near(place.x, place.z, 1);
  const benches = place.pieces.filter(p => BENCHES.has(p.role));
  if (!benches.length) continue;
  for (const p of benches) {
    const [anchor] = BENCHES.get(p.role);
    const [before] = stopsFor(place);
    const frame = stand(flat, { near: dummy, far: dummy }, p, { half: [1, 1], fall: 1 });
    const [x, z] = frame.point(anchor.u, anchor.v);
    assert(Math.hypot(before.x - x, before.z - z) < 1e-6);
    p.x += 7;
    stand(flat, { near: dummy, far: dummy }, p, { half: [1, 1], fall: 1 });
    const [moved] = stopsFor(place);
    assert(Math.hypot(moved.x - x - 7, moved.z - z) < 1e-6);
    p.nowhere = true;
    surveyed++;
  }
  const [blocked] = stopsFor(place);
  assert(blocked.blocked);
  assert.equal(blocked.done, !!patternFor(place));
  assert(!await guideTo(routeKit, blocked, () => true));
}
assert.equal(surveyed, 37);
assert.equal(destinations.length, 1);

// Solve each strip from the top. In the second puzzle the next strip moves
// in reverse, so later turns must never disturb a completed row above.
const baskets = {};
for (const box of boxes) {
  const place = places.find(p => boxFor(p) === box);
  assert(place.at.some(([role]) => role === 'weaver'));
  baskets[box.name] = { day: 27 };
  let code = box.start;
  assert(!keepBands(baskets, box, code));
  for (let row = 0; row < 5; row++) {
    const next = shift(code, row, 1, box.paired);
    assert.equal(shift(next, row, -1, box.paired), code);
    if (row < 4) assert.equal(next[row + 1] !== code[row + 1], box.paired);
    for (let i = 0; i < 4 && code[row] !== box.goal[row]; i++) code = shift(code, row, 1, box.paired);
    assert.equal(code.slice(0, row + 1), box.goal.slice(0, row + 1));
  }
  assert(keepBands(baskets, box, code));
  assert(keepBands(baskets, box, '00000'));
  for (const bad of [0, '', '55555', '000000', {}, ['01234']]) {
    assert(!keepBands(baskets, box, bad));
    assert.equal(bandsAt({ [box.name]: { bands: bad } }, box), null);
  }
  assert.equal(bandsAt(structuredClone(baskets), box), '00000');
  assert.equal(baskets[box.name].day, 27);
}
assert.equal(tourAt(11, baskets).filter(s => s.done).length, boxes.length);

// Enumerate routes in tests only. A hint must never reject another valid path.
const walks = {};
for (const yard of yards) {
  const place = places.find(p => yardFor(p) === yard);
  assert(place.at.some(([role]) => role === 'terrace'));
  walks[yard.name] = { day: 11 };
  const solutions = [];
  function visit(path) {
    if (path.length === yard.route.length) solutions.push(path);
    for (const i of yard.route) if (canStep(yard, path, i)) visit([...path, i]);
  }
  visit([0]);
  assert.deepEqual(solutions, [yard.route]);
  assert(!canStep(yard, [0], yard.route.at(-1)));
  assert(!canStep(yard, [yard.size - 1], yard.size));
  assert.equal(hintFor(yard, [0, 1]), -1);
  for (let n = 1; n < yard.route.length; n++) {
    const path = yard.route.slice(0, n);
    assert(!finishWalk(walks, yard, path));
    assert.equal(hintFor(yard, path), yard.route[n]);
  }
  assert(!walked(walks, yard));
  assert(finishWalk(walks, yard, yard.route));
  assert(!finishWalk(walks, yard, yard.route));
  assert.equal(walks[yard.name].day, 11);
}
assert.equal(tourAt(11, walks).filter(s => s.done).length, yards.length);

// Every set of extra taps can be undone by following the remaining hints.
const brass = { [brassHall]: { day: 17 } };
assert.equal(places.filter(gongFor).length, 1);
assert.equal(strike(0, 0), 131);
assert.equal(strike(0, 7), 193);
assert(!finishRim(brass, 1, 0));
for (let stage = 0; stage < gongCount; stage++) {
  const initial = startRim(stage);
  assert(initial.mask);
  assert(!finishRim(brass, stage, initial.mask));
  for (let extra = 0; extra <= 255; extra++) {
    let mask = initial.mask;
    for (let i = 0; i < 8; i++) if (extra & (1 << i)) mask = strike(mask, i);
    const taps = initial.taps ^ extra;
    assert.equal(mask === 0, taps === 0);
    for (let i = 0; i < 8; i++) if (taps & (1 << i)) mask = strike(mask, i);
    assert.equal(mask, 0);
  }
  assert(finishRim(brass, stage, 0));
  assert(!finishRim(brass, stage, 0));
  assert.equal(gongProgress(structuredClone(brass)), stage + 1);
  assert.equal(tourAt(11, brass).find(s => s.name === brassHall).done, stage + 1 === gongCount);
}
assert.equal(brass[brassHall].day, 17);
for (const gongs of [-1, true, 1.5, 4, '3']) assert.equal(gongProgress({ [brassHall]: { gongs } }), 0);

// Old visits and personal bests survive a slower round.
const museumSave = {};
for (const gallery of galleries) {
  assert(places.find(p => galleryFor(p) === gallery).at.some(([role]) => role === 'still'));
  museumSave[gallery.name] = { day: 9 };
  for (const misses of [1, 0, 2]) {
    const game = deal(gallery, () => .35);
    assert.equal(new Set(game.cards).size, gallery.pairs);
    assert(!recordPairs(museumSave, gallery, game));
    reveal(game, -1);
    reveal(game, game.cards.length);
    assert.equal(game.first, -1);
    const other = game.cards.findIndex(n => n !== game.cards[0]);
    for (let i = 0; i < misses; i++) {
      reveal(game, 0);
      reveal(game, 0);
      assert.equal(game.attempts, i);
      reveal(game, other);
      assert.equal(game.second, other);
    }
    for (const id of new Set(game.cards)) {
      const a = game.cards.indexOf(id), b = game.cards.lastIndexOf(id);
      assert.notEqual(a, b);
      reveal(game, a);
      reveal(game, b);
      reveal(game, a);
      assert.equal(game.first, -1);
    }
    assert(allFound(game));
    assert.equal(game.attempts, gallery.pairs + misses);
    assert.equal(recordPairs(museumSave, gallery, game), misses !== 2);
    assert(!recordPairs(museumSave, gallery, game));
  }
  assert.equal(bestAt(structuredClone(museumSave), gallery), gallery.pairs);
  assert.equal(museumSave[gallery.name].day, 9);
}
assert.equal(tourAt(11, museumSave).filter(s => s.done).length, galleries.length);
assert.equal(dayStops.length, places.length);
