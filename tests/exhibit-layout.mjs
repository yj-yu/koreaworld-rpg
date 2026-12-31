import assert from 'node:assert/strict';
import {chooseHall, halls} from '../public/journey/exhibit/layout-halls.js';
import {walk, fits, install, hint, inspect, hall} from '../public/journey/exhibit/layout-rules.js';

// Independent distance oracle. Carry the cost to each possible viewing
// square forward after each work. Doors are only legal endpoints.
function distance(h, cases) {
  const {tiles, width, entry, exit} = h;
  const cells = [...tiles].map((_,i) => i);
  const d = cells.map(i => cells.map(j => {
    if (cases.includes(i) || cases.includes(j) || tiles[i] === '#' || tiles[j] === '#') return Infinity;
    if (i === j) return 0;
    if (i === exit || j === entry) return Infinity;
    const dx = j%width - i%width;
    const dy = Math.floor(j/width) - Math.floor(i/width);
    if (Math.abs(dx) + Math.abs(dy) !== 1) return Infinity;
    const dir = dx ? (dx > 0 ? '>' : '<') : (dy > 0 ? 'v' : '^');
    return '<>v^'.includes(tiles[i]) && tiles[i] !== dir ? Infinity : 1;
  }));
  for (const k of cells) for (const i of cells) {
    if (!Number.isFinite(d[i][k])) continue;
    for (const j of cells) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
  }
  let costs = d[entry];
  for (const piece of cases) {
    const views = cells.filter(i => i !== entry && i !== exit &&
      Math.abs(i%width - piece%width) + Math.abs(Math.floor(i/width) - Math.floor(piece/width)) === 1);
    costs = cells.map(j => Math.min(...views.map(v => costs[v] + d[v][j])));
  }
  return costs[exit];
}

assert.equal(halls.length, 18);
assert.equal(new Set(halls.map(h => h.tiles)).size, 18);
let layouts = 0, blocked = 0, revisits = 0;
for (const [n, room] of halls.entries()) {
  assert.equal(chooseHall(1 + Math.floor(n/6), n+6), room);
  assert.equal(room.tiles.length % room.width, 0);
  assert.equal(room.tiles.match(/I/g).length, 1);
  assert.equal(room.tiles.match(/E/g).length, 1);
  assert.match(room.tiles, /^[IEosm.#<>v^]+$/);
  assert.match(room.needs, /^[*sm]{3}$/);
  let minimum = Infinity, over = 0;
  const solutions = [];
  for (const a of room.pads) for (const b of room.pads) for (const c of room.pads) {
    const cases = [a,b,c];
    const {path, moves, solved} = inspect(room, cases);
    if (new Set(cases).size < 3 || cases.some((p,i) => room.needs[i] !== '*' && room.needs[i] !== room.tiles[p])) {
      assert.equal(path, null);
      assert.equal(solved, false);
      continue;
    }
    layouts++;
    const shortest = distance(room, cases);
    assert.equal(moves ?? Infinity, shortest);
    assert.equal(solved, shortest <= room.limit);
    if (!path) {
      blocked++;
      continue;
    }
    if (solved) solutions.push(cases);
    else over++;
    minimum = Math.min(minimum, moves);
    assert.deepEqual(path[0], {p:room.entry,seen:0});
    assert.deepEqual(path.at(-1), {p:room.exit,seen:3});
    if (new Set(path.map(step => step.p)).size < path.length) revisits++;
    let count = 0;
    for (const [i, step] of path.entries()) {
      assert(!cases.includes(step.p));
      if (i > 0) assert(room.edges[path[i-1].p].includes(step.p));
      if (i && i < moves) while (count < 3 && room.adjacent[step.p].includes(cases[count])) count++;
      assert.equal(step.seen, count);
    }
  }
  assert.equal(minimum, room.best);
  assert(over && solutions.length);
  assert.equal(hint(room, solutions[0]), null);
  for (const partial of [[-1,-1,-1], ...room.pads.map(p => fits(room, 1, p) ? [-1,p,-1] : null).filter(Boolean)]) {
    let current = partial;
    for (let i = 0; i < 3 && !inspect(room, current).solved; i++) {
      const {piece,p} = hint(room, current);
      const after = install(room, current, piece, p);
      const matches = state => Math.max(...solutions.map(answer => answer.filter((q,j) => q === state[j]).length));
      assert(matches(after) > matches(current));
      current = after;
    }
    assert(inspect(room, current).solved);
  }
  for (const bad of [null, {}, [], [-1,-1,-1], [0,1,room.exit], Array(3)]) assert.equal(walk(room,bad),null);
}
assert(blocked && revisits);
const tiny = hall(['.o.', 'I.E', '.o.'], '**', 2);
assert.deepEqual(walk(tiny, [1,7]), [{p:3,seen:0},{p:4,seen:2},{p:5,seen:2}]);
assert.equal(walk(hall(['oIEo'], '**', 2), [0,3]), null);
assert.deepEqual(install(tiny,[1,7],1,1), [-1,1]);
assert.deepEqual(install(tiny,[1,7],1,7), [1,-1]);
assert.deepEqual(install(tiny,[1,7],1,2), [1,7]);
console.log('Gallery walks:', layouts, 'legal layouts checked,', blocked, 'blocked,', revisits, 'revisiting a square.');
