import { trailId, tabJournal, packJournal, unpackJournal } from '../public/god/introductions/field-journal.js';
import { approach, fieldDirections, surveyRange } from '../public/god/introductions/field-approach.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { fieldLayer } from '../public/god/introductions/field-chart.js';
import {
  fieldBook, fieldCourse, fieldSites, matchingTrails, sight, readAvatar, checkRadius,
} from '../public/god/introductions/field-course.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json', import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens, routines.rel, [], calendar(routines));
const sites = fieldSites(graph);
const districts = [...new Set(graph.people.map(p => p.district))];
const sample = fieldCourse(sites, districts[0], 2);

function avatar(place, mode = 'walk') {
  const origin = { lon: 127, lat: 37.5, kx: 88000, kz: 110540 };
  return { manifest: { origin }, st: { mode, pos: {
    x: (place.lon - origin.lon) * origin.kx, z: -(place.lat - origin.lat) * origin.kz,
  } } };
}

function reconstruct(course, practice = false) {
  const book = fieldBook(course, practice);
  for (let i = 1; i < course.path.length; i++) assert.ok(book.edit(book.help().next));
  assert.ok(book.help().ready);
  assert.ok(book.submit());
  return book;
}

test('each course has exactly one path through distinct non-overlapping public stops', () => {
  const publicPoints = new Set(graph.people.flatMap(p => p.windows.flat().map(w => JSON.stringify(w.place))));
  let forks = 0;
  assert.equal(districts.length, 25);
  for (const district of districts) {
    for (const level of [0,1,2]) {
      const course = fieldCourse(sites, district, level);
      assert.equal(course.stops.length, 6);
      assert.ok(course.stops[0].districts.includes(district));
      assert.equal(course.path.length, level + 3);
      assert.deepEqual(matchingTrails(course, [0]), [course.path]);
      for (const [i, stop] of course.stops.entries()) {
        assert.ok(publicPoints.has(JSON.stringify(stop.place)));
        assert.deepEqual(Object.keys(stop).sort(), ['activities','districts','place']);
        for (const other of course.stops.slice(i+1)) {
          assert.ok(sight(stop.place, other.place).metres > checkRadius * 2);
        }
      }
      const paper = reconstruct(course, true);
      const book = reconstruct(course);
      assert.ok(paper.view().done);
      assert.equal(book.view().visits, 0);
      for (const i of course.path) {
        const game = avatar(course.stops[i].place);
        assert.equal(book.view().target, i);
        assert.ok(book.check(game));
        assert.equal(book.check(game), false);
      }
      assert.equal(book.view().target, null);
      assert.ok(book.view().done);
      if (course.lookAhead) forks++;
    }
  }
  assert.ok(forks > 0);
});

test('an incorrect route needs editing before a second attempt and never creates a waypoint', () => {
  const book = fieldBook(sample);
  assert.equal(book.check(avatar(sample.stops[0].place)), false);
  assert.equal(book.edit(0), false);
  assert.equal(book.edit(-1), false);
  assert.equal(book.submit(), false);
  const wrong = sample.path.slice(1).reverse();
  for (const id of wrong) book.edit(id);
  assert.equal(book.submit(), false);
  assert.equal(book.submit(), false);
  assert.equal(book.view().attempts, 1);
  assert.equal(book.view().target, null);
  assert.equal(book.help().back, 1);
  while (book.back()) assert.equal(book.view().error, null);
  for (const id of sample.path.slice(1)) assert.ok(book.edit(id));
  assert.ok(book.submit());
  assert.equal(book.back(), false);
  assert.equal(book.view().visits, 0);
  assert.deepEqual(matchingTrails(sample, [0,0]), []);
});

test('every stamp reads current position and rejects rides, rooms, bad projections and distant players', () => {
  const book = reconstruct(sample);
  const start = sample.stops[0].place;
  for (const flags of [{ onGround:false }, { bike:true }, { seat:{} }, { swimP:{} }, { metro:{} },
    { busRide:{} }, { airRide:{} }, { boatRide:{} }, { stay:{} }, { hallEye:{} }, { airView:{ inside:true } }]) {
    const riding = avatar(start);
    Object.assign(riding.st,flags);
    assert.equal(book.check(riding),false);
  }
  for (const patch of [{ traffic: { riding: true } }, { traffic: () => ({ riding: {} }) },
    { traffic: () => { throw Error(); } }, { home: { room: {} } }, { manifest: null }]) {
    assert.equal(book.check({ ...avatar(start), ...patch }), false);
  }
  assert.equal(book.check(avatar(start, 'drive')), false);
  for (const key of ['indoor', 'underground']) {
    const inside = avatar(start);
    inside.st[key] = true;
    assert.equal(book.check(inside), false);
  }
  const game = avatar(start, 'run');
  game.st.room = 'shop';
  assert.equal(book.check(game), false);
  delete game.st.room;
  game.st.pos.z += checkRadius + 1;
  assert.equal(book.check(game), false);
  game.st.pos.z -= 2;
  assert.ok(book.check(game));
  game.manifest.origin.kx = 0;
  assert.equal(readAvatar(game), null);
  assert.equal(readAvatar(undefined), null);
});

test('one layer follows the chosen point without modifying other map callbacks', () => {
  const first = () => {};
  const world = { __game: avatar(sample.stops[0].place), __mapLayers: [first] };
  const layer = fieldLayer(world);
  assert.ok(layer.mark(sample, 0));
  assert.ok(layer.mark(sample, 1));
  assert.equal(layer.mark(sample, 8), false);
  assert.equal(world.__mapLayers.length, 2);
  const calls = [];
  const ctx = { canvas: { width: 320 }, save() {}, restore() { calls.push('restore'); },
    beginPath() {}, fill() {}, stroke() {}, strokeText() {}, fillText(t) { calls.push(t); },
    arc(x,y,r) { calls.push([x,y,r]); } };
  world.__mapLayers[1](ctx, x => x, z => z);
  const { x,z } = avatar(sample.stops[1].place).st.pos;
  assert.deepEqual(calls, [[x,z,checkRadius], 'B', 'restore']);
  layer.clear();
  layer.clear();
  assert.deepEqual(world.__mapLayers, [first]);
  assert.equal(layer.active(), false);
});

test('compass is clockwise from geographic north and distances use metres', () => {
  const start = { lat: 37.5, lon: 127 };
  for (const [direction, [x,y]] of [[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]].entries()) {
    const vector = sight(start, { lat: start.lat + y / 1000, lon: start.lon + x / 1000 });
    assert.equal(vector.sector, direction);
    assert.ok(vector.metres > 80 && vector.metres < 150);
  }
  assert.equal(fieldCourse([], 'unknown', 1), null);
  assert.equal(fieldCourse(sites, districts[0], 4), null);
});

test('water-only meeting stays available to the calendar but out of field routes', () => {
  const river = s => s.place.lat === 37.5121 && s.place.lon === 126.9953;
  assert.ok(fieldSites(graph, true).some(river));
  assert.ok(!sites.some(river));
});

test('the local scout walks around obstacles and refuses a wall between samples', () => {
  const target = { x: 0, z: 0 };
  const starts = [{ x: 110, z: 0 }];
  const wall = (x,z) => x === 91 && Math.abs(z) <= 10;
  const route = approach(target, starts, (x,z) => wall(x,z) ? NaN : 5);
  assert.deepEqual(route[0], starts[0]);
  assert.ok(Math.hypot(route.at(-1).x, route.at(-1).z) <= checkRadius - 5);
  assert.ok(route.some(p => Math.abs(p.z) > 10));
  for (let i = 1; i < route.length; i++) {
    const a = route[i-1], b = route[i];
    assert.equal(Math.hypot(a.x - b.x, a.z - b.z), 2);
    assert.equal(wall((a.x+b.x)/2, (a.z+b.z)/2), false);
  }
  assert.equal(approach(target, starts, x => x === 91 ? null : 5), null);
  assert.equal(approach(target, starts, x => x > 92 ? 5 : 1), null);
  assert.equal(approach(target, starts, () => 0, 1), null);
  assert.equal(approach(target, [{ x: surveyRange + 1, z: 0 }], () => 0), null);
});

test('scouting uses the current world without moving the character or editing the target', () => {
  const target = { lat: 37.5, lon: 127 };
  const game = avatar(target);
  game.st.pos.x = 100;
  game.heightAt = () => 10;
  game.coverAt = () => 0;
  game.coll = { hits: ({ x, z }) => x >= 78 && x <= 83 && Math.abs(z) < 4 };
  const before = structuredClone(game.st);
  const course = fieldDirections(game, target);
  assert.ok(course.turns.length > 2);
  assert.ok(course.metres > 30);
  assert.deepEqual(game.st, before);
  assert.deepEqual(target, { lat: 37.5, lon: 127 });
  assert.ok(sight(target, course.turns.at(-1)).metres < checkRadius);
  game.coverAt = () => 3;
  assert.equal(fieldDirections(game, target), null);
  game.coverAt = () => { throw Error('tile not loaded'); };
  assert.equal(fieldDirections(game, target), null);
  assert.equal(fieldDirections(null, target), null);
});

test('reload the complete district notebook without leaking avatar coordinates or sharing practice stamps', () => {
  const files = new Map();
  for (const [area,district] of districts.entries()) for (const level of [0,1,2]) {
    const course = fieldCourse(sites,district,level);
    for (const practice of [true,false]) {
      const book = reconstruct(course,practice);
      if (!practice) {
        for (const n of course.path.slice(0,area % course.path.length)) {
          assert.ok(book.check(avatar(course.stops[n].place)));
        }
      }
      files.set(trailId(area,level,practice),{ course,book });
    }
  }
  const id = trailId(21,2,false);
  const raw = packJournal(files,id);
  assert.ok(raw.length < 65536);
  assert.doesNotMatch(raw,/lat|lon|player|avatar|pos|37\.|127\./);
  const restored = unpackJournal(raw,sites,districts);
  assert.equal(restored.skipped,0);
  assert.equal(restored.files.size,150);
  assert.deepEqual(restored.cursor,{ area:21,level:2,practice:false });
  for (const [k,{ book }] of files) assert.deepEqual(restored.files.get(k).book.view(),book.view());
  const { book,course } = restored.files.get(id);
  const next = course.stops[book.view().target].place;
  assert.equal(book.check(avatar(next,'drive')),false);
  assert.ok(book.check(avatar(next)));
  assert.notEqual(files.get(id).book.view().target,book.view().target);
  assert.equal(packJournal(files,id),raw);
});

test('keep unsent guesses, wrong answers and edits separate when resuming', () => {
  const book = fieldBook(sample);
  const reload = () => {
    const copy = fieldBook(sample,false,book.save());
    assert.deepEqual(copy.view(),book.view());
    return copy;
  };
  book.help();
  reload();
  const wrong = sample.path.slice(1).reverse();
  for (const n of wrong) { book.edit(n); reload(); }
  assert.equal(book.submit(),false);
  assert.equal(reload().submit(),false);
  book.back();
  assert.equal(reload().view().error,null);
  const good = reconstruct(sample).save();
  for (const bad of [{ picks:[1,1] },{ picks:[0] },{ picks:[9] },{ helped:-1 },{ tried:0 },
    { stamped:6 },{ submitted:false,stamped:1 },{ submitted:true,picks:[1] }]) {
    assert.equal(fieldBook(sample,false,{ ...good,...bad }),null);
  }
  assert.equal(fieldBook(sample,true,good),null);
});

function tab() {
  let raw = null, writes = 0, denied = false;
  const storage = {
    getItem: () => raw,
    setItem(key,data) { raw = data; writes++; },
    removeItem() { raw = null; },
  };
  return {
    reader: () => tabJournal(() => {
      if (denied) throw Error('Storage unavailable');
      return storage;
    }),
    inspect: () => ({ raw,writes }),
    corrupt: value => { raw = value; },
    block: value => { denied = value; },
  };
}

test('one tab can opt in, reload twice, recover after quota errors and forget just the journal', () => {
  const id = trailId(0,2,false);
  const files = new Map([[id,{ course:sample,book:reconstruct(sample) }]]);
  const t = tab(), journal = t.reader();
  assert.equal(journal.read(sites,districts),null);
  journal.write(files,id);
  assert.equal(t.inspect().raw,null);
  journal.enable();
  journal.write(files,id);
  for (let round = 0; round < 2; round++) {
    const next = t.reader();
    const copy = next.read(sites,districts);
    assert.deepEqual(copy.files.get(id).book.view(),files.get(id).book.view());
    next.write(copy.files,id);
    assert.equal(t.inspect().writes,1);
  }
  t.block(true);
  journal.write(files,trailId(1,0,true));
  assert.equal(journal.status().failed,true);
  assert.equal(journal.status().enabled,false);
  assert.equal(t.reader().read(sites,districts),null);
  journal.remove();
  assert.equal(journal.status().stored,true);
  t.block(false);
  journal.enable();
  journal.write(files,id);
  assert.equal(journal.status().failed,false);
  journal.remove();
  assert.equal(t.inspect().raw,null);
  assert.ok(files.get(id).book.view().route);
});

test('partial recovery preserves a damaged original until the player elects to replace it', () => {
  const id = trailId(0,2,false);
  const files = new Map([[id,{ course:sample,book:reconstruct(sample) }]]);
  const parsed = JSON.parse(packJournal(files,id));
  const page = parsed.pages[0];
  parsed.pages.push(null,page,['00/2/false',...page.slice(1)],['2/1/true',0,page[2],0]);
  parsed.cursor = '23/9/true';
  const raw = JSON.stringify(parsed);
  const t = tab(), journal = t.reader();
  t.corrupt(raw);
  const restored = journal.read(sites,districts);
  assert.equal(restored.files.size,1);
  assert.equal(restored.skipped,4);
  assert.equal(restored.cursor,null);
  journal.write(restored.files,id);
  assert.equal(t.inspect().raw,raw);
  journal.enable();
  journal.write(restored.files,id);
  assert.equal(JSON.parse(t.inspect().raw).pages.length,1);
  for (const s of ['{','{}',raw.repeat(65536 / raw.length + 2),JSON.stringify({ version:1,pages:Array(151).fill(null) })]) {
    assert.equal(unpackJournal(s,sites,districts),null);
  }
});
