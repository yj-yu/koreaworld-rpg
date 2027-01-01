import assert from 'node:assert/strict';
import {repairs, twist, visible, width} from '../public/journey/fair/parade/bands.js';
import {follows, ready, position, straightening} from '../public/journey/fair/parade/lineup.js';
import {clock, depart, finished, location, neighbours, shortest, walk} from '../public/journey/fair/parade/streets.js';
import {commission, curtain, apply, suggestion, complete, judgement} from '../public/journey/fair/parade/procession.js';

// Count turns independently from the zero position to every possible
// orientation. Turning in reverse makes the shortest distance symmetric.
function bandDistances(design) {
  const zero = design.offset.map(() => 0);
  const distances = new Map([[zero.join(''), 0]]);
  const queue = [zero];
  for (const current of queue) {
    const moves = distances.get(current.join('')) + 1;
    for (let i = 0; i < current.length; i++) for (const direction of [-1, 1]) {
      const next = current.slice();
      next[i] = (width + next[i] + direction) % width;
      if (design.links[i]) next[i + 1] = (width + next[i + 1] + direction * design.links[i]) % width;
      if (distances.has(next.join(''))) continue;
      distances.set(next.join(''), moves);
      queue.push(next);
    }
  }
  return distances;
}

function checkBands(design) {
  const distances = bandDistances(design);
  assert.equal(distances.size, width ** design.offset.length);
  for (const [key, moves] of distances) {
    let offset = Array.from(key, Number);
    const plan = repairs(design, offset);
    assert.equal(plan.length, moves);
    for (const {row, turn} of plan) offset = twist(design, offset, row, turn);
    design.design.forEach((strip, i) => {
      assert.equal(strip.filter(id => id === design.mark).length, 1);
      assert.deepEqual(visible(design, offset, i), strip);
    });
  }
  return distances.size;
}

// Reconstruct every possible seating to check clue sufficiency and
// playability, including recovery from a perfectly reversed arrangement.
function checkFleet(train, kinds) {
  const matches = [];
  function seat(line) {
    if (line.length === train.tray.length) {
      if (ready(line, train)) matches.push(line);
      return;
    }
    for (const id of train.tray) if (!line.includes(id)) seat([...line, id]);
  }
  seat([]);
  assert.deepEqual(matches, [train.order]);
  assert.notDeepEqual(train.tray, train.order);
  for (const c of train.clues) {
    assert.equal(follows(train.order, c), true);
    assert.equal(follows(train.order.map(() => null), c), null);
    kinds.add(c.kind);
  }
  let line = train.order.slice().reverse();
  assert.equal(position(line, 99, train.tray), line);
  for (let i = 0; i < 2 * line.length; i++) {
    const fix = straightening(line, train.order);
    if (!fix) break;
    assert.equal(fix.remove, line.includes(fix.id));
    line = position(line, fix.id, train.tray);
  }
  assert.deepEqual(line, train.order);
}

// Exact minute-by-minute search keeping every phase of the stoplight
// cycle. An implementation which charges a light on arrival rather than
// before entering the block diverges on the higher levels.
function timedSearch(map, origin) {
  const queue = Array.from({length:180}, () => []);
  queue[origin.time].push([origin.tile, origin.stamped]);
  const seen = new Set();
  for (const [time, states] of queue.entries()) for (const [tile, lit] of states) {
    if (lit === map.stops.length && tile === map.gate) return time;
    const key = [time % 3, tile, lit].join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    for (let i = 0; i < map.size ** 2; i++) {
      const dx = Math.abs(tile % map.size - i % map.size);
      const dy = Math.abs(Math.floor(tile / map.size) - Math.floor(i / map.size));
      if (dx + dy !== 1 || map.walls.includes(i)) continue;
      let arrival = time;
      while (map.signals.includes(i) && arrival % 3 !== map.phase) arrival++;
      arrival += map.wet.includes(i) ? 2 : 1;
      const count = lit + Number(i === map.stops[lit]?.tile);
      queue[arrival].push([i, count]);
    }
  }
  throw Error('Gate unreachable');
}

function checkRoad(map, train) {
  const special = [map.start, map.gate, ...map.stops.map(s => s.tile), ...map.walls, ...map.wet, ...map.signals];
  assert.equal(new Set(special).size, special.length);
  assert.deepEqual(map.stops.map(s => s.lantern), train.order.slice(0, map.stops.length));
  const from = depart(map);
  const path = shortest(map, from);
  assert.equal(path.at(-1).time, timedSearch(map, from));
  assert.equal(path.at(-1).time, map.target);
  assert.ok(map.target < map.deadline);
  let last = from;
  for (const step of path) {
    assert.ok(neighbours(map.size, last.tile).includes(step.tile));
    assert.deepEqual(walk(map, last, step.tile), step);
    last = step;
  }
  assert.ok(finished(map, last));
  assert.equal(walk(map, last, path.at(-2).tile), null);
  for (const tile of map.walls) assert.equal(walk(map, from, tile), null);
  assert.equal(walk(map, from, from.tile), null);
  assert.equal(walk(map, from, -1), null);
  for (const tile of [map.signals[0], map.wet[0]].filter(i => i != null)) {
    for (const time of [0, 1, 2]) {
      const state = {time, stamped:0, tile};
      assert.equal(shortest(map, state).at(-1).time, timedSearch(map, state));
    }
  }
}

function play(show, hints, late) {
  let run = curtain(show);
  for (let act = 1; act <= 3; act++) {
    assert.equal(run.act, act);
    const skip = apply(show, run, {type:'next'});
    assert.equal(skip, run);
    assert.equal(judgement(show, run), null);
    assert.equal(apply(show, run, {type:'take'}), run);
    assert.equal(apply(show, run, {type:'rewind'}), run);
    assert.equal(apply(show, run, {type:'unknown'}), run);
    if (late && act === 3) {
      const start = run.current.tile;
      const next = suggestion(show, run).tile;
      for (let i = 0; i < show.map.deadline; ++i) {
        run = apply(show, run, {type:'step', tile:next});
        run = apply(show, run, {type:'step', tile:start});
      }
    }
    for (let i = 0; i < 90 && !complete(show, run); i++) {
      const move = suggestion(show, run);
      const prev = run.current;
      if (hints) {
        run = apply(show, run, {type:'hint'});
        assert.equal(apply(show, run, {type:'hint'}), run);
        run = apply(show, run, {type:'take'});
      } else run = apply(show, run, move);
      assert.notDeepEqual(run.current, prev);
      assert.deepEqual(apply(show, run, {type:'rewind'}).current, prev);
      assert.equal(apply(show, run, {type:'restart'}).hints, run.hints);
    }
    assert.equal(suggestion(show, run), null);
    assert.ok(complete(show, run));
    if (act < 3) run = apply(show, run, {type:'next'});
  }
  const result = judgement(show, run);
  assert.equal(result.stars, hints ? 1 : late ? 2 : 3);
  assert.equal(result.delay > 0, late);
}

const kinds = new Set();
let bands = 0;
for (const level of [1, 2, 3]) {
  bands += checkBands(commission(0, level, 12).design);
  for (let month = 1; month <= 12; month++) {
    const seed = Math.imul(0x973651df, month) >>> 0;
    const show = commission(seed, level, month);
    assert.deepEqual(show, commission(seed, level, month));
    assert.ok(show.train.tray.includes(show.design.mark));
    checkFleet(show.train, kinds);
    checkRoad(show.map, show.train);
    play(show, false, false);
    play(show, true, false);
    play(show, false, true);
  }
}
assert.equal(kinds.size, 8);
assert.equal(clock(23 * 60 + 58, 4), '00:02');
assert.equal(location({size:5}, 24), 'E5');
console.log({bands, clues:kinds.size, maps:36, parades:108});
