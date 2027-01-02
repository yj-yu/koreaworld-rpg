import { catalogue, showPlan, themes } from '../public/journey/kiln/province/selection.js';
import { fold, spread, wrapping } from '../public/journey/kiln/bojagi/fold.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { commissions, forms, location } from '../public/journey/kiln/commissions.js';
import { cylinder, distance, radiusAt, stroke, suggestion, throwClay, valid } from '../public/journey/kiln/wheel.js';
import { patterns, offsets, steps, turn, imprint } from '../public/journey/kiln/ornament.js';
import { controls, hearth, schedule, cold, fire, run } from '../public/journey/kiln/firing.js';
import { change, empty, grade, inspect, validPage } from '../public/journey/kiln/pottery.js';
import { guild } from '../public/journey/kiln/ledger.js';
function testWrap(order) {
  const puzzle = wrapping(order, 0);
  const moves = [];
  let sheet = spread();
  for (let n = 0; n < 4; n++) {
    const { move, undo } = puzzle.hint(moves);
    assert.equal(undo, 0);
    moves.push(move);
    sheet = fold(sheet, move);
    assert.ok(sheet);
  }
  assert.ok(puzzle.matches(sheet));
}

let variations = 0;
const master = wrapping({ seed: 27, shift: 2 }, 1);
function checkFold(sheet, path) {
  if (path.length < 4) {
    for (let i = 0; i < 4; i++) {
      const next = fold(sheet, i);
      if (next) checkFold(next, path.concat(i));
    }
    return;
  }
  variations++;
  assert.deepEqual(sheet.flat(2).map(Math.abs).sort((a, b) => a - b),
    Array.from({ length: 64 }, (_, i) => i + 1));
  const { undo } = master.hint(path);
  assert.equal(undo === 0, master.matches(sheet));
  const trimmed = path.slice(0, 4 - undo);
  while (trimmed.length < 4) trimmed.push(master.hint(trimmed).move);
  assert.ok(master.matches(trimmed.reduce(fold, spread())));
}
checkFold(spread(), []);
assert.equal(variations, 96);
assert.deepEqual(fold(fold(spread(), 0), 0)[0][0], [7, -2, 3, -6]);
for (const move of [null, 0.2, -1, 4, '1']) assert.equal(fold(spread(), move), null);


function solve(order) {
  let shape = cylinder();
  const clay = [];
  while (distance(shape, order.form.shape)) {
    const { from, to } = suggestion(shape, order.form.shape);
    const next = stroke(shape, from, to);
    assert.equal(distance(next, order.form.shape), distance(shape, order.form.shape) - 1);
    assert.ok(valid(next));
    clay.push([from, to]);
    shape = next;
  }
  assert.deepEqual(throwClay(clay), order.form.shape);
  return { clay, paint: order.glaze, turns: steps(order, offsets(order)), stokes: hearth(order).optimum.moves };
}

// Independent lower bound from matching the kth unit of clay in the
// cylinder with the kth unit in the final column, measured in bands.
const units = form => form.flatMap((amount, i) => Array(amount).fill(i));
for (const form of forms) {
  assert.ok(valid(form.shape));
  const base = units(cylinder());
  assert.equal(distance(cylinder(), form.shape), units(form.shape).reduce((n, id, i) => n + Math.abs(id - base[i]), 0));
  for (let k = 0; k <= 600; k++) {
    const i = Math.min(5, Math.floor(k / 100));
    const r = radiusAt(form.shape, k / 600);
    assert.ok(r >= Math.min(form.shape[i], form.shape[i + 1]) - 1e-10);
    assert.ok(r <= Math.max(form.shape[i], form.shape[i + 1]) + 1e-10);
  }
}
assert.equal(stroke(cylinder(), 0, 2), null);
assert.equal(stroke(cylinder(), -1, 0), null);
assert.equal(throwClay(Array(97).fill([0, 1])), null);
for (const { bands } of patterns) {
  for (const band of bands) {
    const shifted = [...band].map((_, i) => band.slice(i) + band.slice(0, i));
    assert.equal(new Set(shifted).size, 8);
  }
}
let rotations = 0;
for (let shift = 0; shift < 3; shift++) {
  for (let code = 0; code < 512; code++) {
    const row = [code & 7, code >> 3 & 7, code >> 6];
    const route = steps({ shift }, row);
    assert.ok(route.length < 64);
    assert.deepEqual(route.reduce((pos, id) => turn({ shift }, pos, id), row), [0, 0, 0]);
    for (let id = 0; id < 6; id++) {
      const next = turn({ shift }, row, id);
      assert.ok(steps({ shift }, next).length >= route.length - 1);
      assert.deepEqual(turn({ shift }, next, id ^ 1), row);
    }
    rotations++;
  }
}

// No transposition cache in this oracle. Check every complete firing
// sequence on a representative of each glaze and shift combination.
function exhaustive(order) {
  const table = schedule(order);
  let count = 0, cost = Infinity, fuel = 0;
  function expand(state) {
    if (state.index === table.length) {
      count++;
      if (state.penalty < cost || (state.penalty === cost && state.fuel > fuel)) {
        cost = state.penalty;
        fuel = state.fuel;
      }
      return;
    }
    for (let id = 0; id < controls.length; id++) {
      const next = fire(table, state, id);
      if (next) expand(next);
    }
  }
  expand(cold());
  const { optimum } = hearth(order);
  assert.equal(cost, optimum.cost);
  assert.equal(fuel, optimum.fuel);
  return count;
}

const locations = new Set(), examples = new Set(), titles = new Set();
let total = 0, paths = 0;
for (const [province, , file] of sources) {
  const data = JSON.parse(readFileSync(file));
  const rows = museumRows(data, province, { x: 0, z: 0 }, toWorld, s => s);
  checkShows(rows);
  const reversed = rows.slice().reverse();
  const records = new Map();
  const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) };
  const shelf = guild(rows, storage);
  const desk = shelf.visit(0);
  const rival = guild(rows, storage).visit(0);
  for (const row of rows) {
    assert.ok(!locations.has(location(row)));
    locations.add(location(row));
    const orders = commissions(row);
    assert.equal(new Set(orders.map(o => o.form)).size, 3);
    for (const order of orders) {
      testWrap(order);
      const proof = solve(order);
      const finished = inspect(order, proof);
      assert.ok(finished.done);
      assert.deepEqual(imprint(order, finished.bands), patterns[order.sign].bands);
      assert.equal(grade(order, proof).stars, 3);
      assert.equal(run(schedule(order), [...proof.stokes, 1]), null);
      assert.equal(change(order, empty(), { type: 'fire', id: 0, index: 0 }), null);
      assert.ok(!validPage(order, { draft: proof, best: null }));
      titles.add(order.form);
      const sample = order.shift + '/' + order.glaze;
      if (!examples.has(sample)) {
        paths += exhaustive(order);
        examples.add(sample);
      }
      total++;
    }
  }
  const play = (type, fields = {}) => desk.play({ type, order: desk.order.key, ...fields });
  for (let id = 0; id < 3; id++) {
    if (id) assert.ok(play('select', { id }));
    const proof = solve(desk.order);
    for (const [from, to] of proof.clay) assert.ok(play('stroke', { from, to }));
    assert.ok(play('glaze', { id: proof.paint }));
    for (const move of proof.turns) assert.ok(play('turn', { id: move }));
    for (const [index, move] of proof.stokes.entries()) {
      assert.equal(play('fire', { id: move, index: index + 1 }), false);
      assert.ok(play('fire', { id: move, index }));
    }
    assert.deepEqual(desk.page.best, proof);
    assert.ok(play('revisit', { id: 2 }));
    assert.ok(play('recall'));
    assert.ok(play('fresh'));
    assert.ok(play('recall'));
    assert.deepEqual(desk.page.draft, proof);
  }
  assert.deepEqual(shelf.collection()[0], [true, true, true]);
  const restored = guild(reversed, storage).visit(rows.length - 1);
  assert.deepEqual(restored.state, desk.state);
  assert.equal(rival.play({ type: 'stroke', order: rival.order.key, from: 0, to: 1 }), false);
  assert.equal(rival.mode, 'stale');
  const [key] = records.keys();
  const saved = records.get(key);
  for (const amend of [
    x => x.v++, x => x.selected = 4, x => x.pages[0].best.clay.push([1, 6]),
    x => x.pages[1].draft.turns.push(97), x => x.pages[0].best.stokes.pop(),
  ]) {
    const copy = JSON.parse(saved);
    amend(copy);
    records.set(key, JSON.stringify(copy));
    const damaged = guild(rows, storage).visit(0);
    assert.equal(damaged.mode, 'protected');
    damaged.play({ type: 'select', order: damaged.order.key, id: 1 });
    assert.equal(records.get(key), JSON.stringify(copy));
  }
  assert.equal(guild(rows, null).visit(0).mode, 'temporary');
}
assert.equal(examples.size, 15);
assert.equal(titles.size, forms.length);
assert.equal(total, locations.size * 3);
console.log('Kiln court', locations.size, 'venues', total, 'orders', rotations, 'ring states', paths, 'firings');

// Exchanges carry designs only. Scores come from replay at the recipient.
import { stock, edit, recipe, unpack, commission, drawing, repeats } from '../public/journey/kiln/blueprint.js';
import { album, limit } from '../public/journey/kiln/album.js';
const standard = stock();
assert.deepEqual(unpack(recipe(standard).toLowerCase()), standard);
for (const bad of [null, {}, '', 'MW1-0000', '<script>', recipe(standard) + '-', 'x'.repeat(300)]) {
  assert.equal(unpack(bad), null);
}
for (const form of forms) {
  for (let n = 0; n < 256; n++) {
    const word = n.toString(4).padStart(4, '0');
    const model = {
      shape: form.shape, size: n % 5, paint: (n >> 4) % 5, shift: n % 3,
      bands: [word + '2201', '3011' + word, '1000' + word],
    };
    const code = recipe(model);
    assert.deepEqual(unpack(code), model);
    assert.equal(!!commission(model), !model.bands.some(repeats));
    for (let k = 4; k < code.length; k++) {
      if (code[k] === '-') continue;
      const altered = code.slice(0, k) + (code[k] === '1' ? '2' : '1') + code.slice(k + 1);
      assert.equal(unpack(altered), null);
    }
  }
}
const desk = drawing();
assert.equal(desk.apply({ kind: 'mark', row: 0, col: 8, value: 3 }), false);
assert.equal(desk.apply({ kind: 'clay', row: 2, col: 5 }), false);
assert.equal(desk.apply({ kind: 'size', value: -1 }), false);
assert.equal(desk.apply({ kind: 'paint', value: 4 }), true);
assert.equal(desk.apply({ kind: 'mark', row: 2, col: 0, value: 3 }), true);
const original = recipe(desk.model);
assert.ok(desk.apply({ kind: 'slide', row: 2 }));
assert.ok(desk.undo());
assert.equal(recipe(desk.model), original);
assert.ok(desk.redo());
assert.ok(desk.apply({ kind: 'reverse', row: 1 }));
assert.ok(desk.undo());
assert.ok(desk.open(original));
assert.equal(desk.redo(), false);
assert.equal(desk.open('junk'), false);
assert.equal(recipe(desk.model), original);
assert.ok(desk.apply({ kind: 'clay', row: 0, col: 1 }));
const model = desk.model;
const code = recipe(model);
const memory = new Map();
const local = { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
const shelf = album(local);
const parallel = album(local);
assert.ok(shelf.add(model));
assert.equal(shelf.add(model), false);
assert.equal(parallel.add(standard), false);
assert.equal(parallel.mode, 'stale');
const guest = shelf.session(code);
const solution = solve(guest.order);
const play = action => guest.play({ ...action, order: code });
for (const [from, to] of solution.clay) assert.ok(play({ type: 'stroke', from, to }));
assert.ok(play({ type: 'glaze', id: solution.paint }));
for (const id of solution.turns) assert.ok(play({ type: 'turn', id }));
solution.stokes.forEach((id, index) => assert.ok(play({ type: 'fire', id, index })));
assert.equal(grade(guest.order, guest.page.best).stars, 3);
assert.deepEqual(album(local).session(code).page, guest.page);
assert.ok(shelf.remove(code));
assert.ok(shelf.add(model));
assert.equal(play({ type: 'undo' }), false);
const display = { ...standard, bands: ['01230123', ...standard.bands.slice(1)] };
assert.ok(shelf.add(display));
assert.equal(shelf.session(recipe(display)), null);
for (let i = 0; i < limit - 2; i++) assert.ok(shelf.add({ ...standard, paint: i % 5, size: Math.floor(i / 5) }));
assert.equal(shelf.add({ ...standard, size: 4 }), false);
assert.equal(album(local).items.length, limit);
assert.equal(album(null).mode, 'temporary');
let writes = 0;
const damaged = album({ getItem: () => '{', setItem: () => writes++ });
assert.ok(damaged.add(model));
assert.equal(damaged.mode, 'protected');
assert.equal(writes, 0);
console.log('Designs round-tripped, single-character changes rejected, guest games replayed');

import { halls, weight, collection, measure, curator, exchange } from '../public/journey/kiln/balance/frame.js';
import { layout } from '../public/journey/kiln/balance/mobile.js';

// Independent static equilibrium check using the drawn horizontal
// coordinates. A counterweight attaches exactly one tick from the pivot.
function displayLoad(frame, plan, pieces, node) {
  if (node < 0) return pieces[-node - 1];
  const { x, unit, start, end } = frame.knots[node];
  const left = displayLoad(frame, plan, pieces, plan[node][0]);
  const right = displayLoad(frame, plan, pieces, plan[node][1]);
  const imbalance = (start.x - x) * left + (end.x - x) * right;
  const clip = Math.round(Math.abs(imbalance / unit));
  assert.ok(Math.abs(Math.abs(imbalance) - clip * unit) < 1e-6);
  return left + right + clip;
}
function visitOrders(remaining, current, visit) {
  if (!remaining.length) return visit(current);
  for (const item of remaining) visitOrders(remaining.filter(x => x !== item), [...current, item], visit);
}
let arrangements = 0;
for (const plan of halls) {
  const frame = layout(plan);
  const size = plan.length + 1;
  const inputs = Array.from({ length: 12 }, (_, i) => ({
    code: recipe({ ...stock(), paint: i % 5, size: Math.floor(i / 5) }),
  }));
  const before = JSON.stringify(inputs);
  for (const count of [0, 1, 6, 12]) {
    const works = collection(standard, inputs.slice(0, count), size, 3);
    assert.equal(works.length, size);
    assert.equal(works[0].code, recipe(standard));
    assert.equal(new Set(works.map(w => w.code)).size, size);
    for (const work of works) {
      assert.equal(work.mass, weight(unpack(work.code)));
      assert.ok(work.mass > 0);
    }
  }
  assert.equal(JSON.stringify(inputs), before);
  const weights = Array.from({ length: size }, (_, i) => 8 + i);
  const bare = weights.reduce((sum, w) => sum + w);
  const solution = curator(plan, weights);
  let minimum = Infinity;
  visitOrders(weights, [], pieces => {
    const load = displayLoad(frame, plan, pieces, plan.length - 1);
    minimum = Math.min(minimum, load - bare);
    arrangements++;
  });
  assert.equal(minimum, solution.minimum);
  for (const masses of [weights, weights.map(w => w % 3 + 7), weights.map(() => 9)]) {
    const guide = curator(plan, masses);
    let places = guide.opening;
    for (let i = 0; i < size; i++) {
      const pair = guide.hint(places);
      if (!pair) break;
      places = exchange(places, ...pair);
    }
    const state = measure(plan, masses, places);
    assert.equal(guide.hint(places), null);
    assert.equal(state.cost, guide.minimum);
    assert.equal(state.joints.at(-1).total, state.cost + masses.reduce((sum, w) => sum + w));
    assert.equal(exchange(places, 0, 0), null);
    assert.equal(exchange(places, 0, size), null);
    assert.equal(exchange(places, -1, 1), null);
  }
}
console.log('Hanging exhibitions verified', arrangements, 'distinct arrangements');

// Independent breadth-first set cover and ownership tie breaks.
function checkShows(rows) {
  const items = catalogue(rows);
  assert.deepEqual(catalogue(rows.slice().reverse()).map(p => p.key), items.map(p => p.key));
  for (const theme of themes.keys()) {
    const game = showPlan(items, theme, () => false);
    const full = (1 << game.labels.length) - 1;
    let frontier = new Set([0]);
    let par = 0;
    const masks = [...new Set(game.pieces.map(p => p.mask))];
    while (!frontier.has(full)) {
      assert.ok(++par <= game.labels.length);
      frontier = new Set([...frontier].flatMap(bits => masks.map(m => bits | m)));
    }
    assert.equal(game.par, par);
    assert.equal(game.best.missing, par);
    for (const piece of game.pieces) {
      const line = [piece];
      const advice = game.inspect(line);
      line.length -= advice.remove;
      while (line.length < par) {
        const next = game.inspect(line).hint;
        assert.ok(next && !line.includes(next));
        line.push(next);
      }
      const verdict = game.inspect(line);
      assert.ok(verdict.complete && !verdict.ready);
    }
    const owned = new Set(game.best.plan.map(p => p.key));
    // The label order follows catalogue order. With the same catalogue the
    // planner should always recover a fully owned minimum selection.
    const restored = showPlan(items, theme, p => owned.has(p.key));
    assert.ok(restored.inspect(restored.best.plan).ready);
    assert.equal(restored.best.missing, 0);
  }
}

import { boards, layout as hallLayout, session as hallSession, assess, visible, rays } from '../public/journey/kiln/sightlines/plan.js';

// Enumerate by individual cell, independent of the row permutation generator.
const sightGrids = [];
function fillHall(data) {
  if (data.length === 16) {
    const counts = rays.map(ray => ray.filter((id, i) =>
      ray.slice(0, i).every(first => data[first] < data[id])).length);
    sightGrids.push({ data, counts });
    return;
  }
  for (let level = 1; level <= 4; level++) {
    if (data.some((n, i) => n === level && (i % 4 === data.length % 4 ||
        Math.floor(i / 4) === Math.floor(data.length / 4)))) continue;
    fillHall(data.concat(level));
  }
}
fillHall([]);
assert.equal(sightGrids.length, 576);
assert.equal(boards().length, 372);
assert.deepEqual(visible([2, 1, 3, 4]), [true, false, true, true]);
assert.deepEqual(visible([0, 2, 2, 0]), [false, true, false, false]);
const testedHalls = new Set();
for (let mode = 0; mode < 3; mode++) {
  // A single BMP code point varies the hash consecutively.
  for (let n = 0; n < boards().length; n++) {
    const plan = hallLayout(String.fromCharCode(n + 1000), mode);
    testedHalls.add(mode + '/' + plan.solution.join(''));
    const matches = omit => sightGrids.filter(hall => plan.clues.every((c, i) =>
      !c || i === omit || hall.counts[i] === c));
    assert.deepEqual(matches().map(item => item.data), [plan.solution]);
    if (mode === 2) {
      plan.clues.forEach((c, i) => { if (c) assert.ok(matches(i).length > 1); });
    }
    assert.equal(assess(plan, Array(16).fill(5)), null);
    const game = hallSession(plan);
    assert.equal(game.set(16, 1), false);
    assert.equal(game.set(0, 1.2), false);
    if (!mode) assert.equal(game.set(0, 0), false);
    const id = game.state.next;
    const wrong = plan.solution[id] % 4 + 1;
    assert.ok(game.set(id, wrong));
    assert.equal(game.state.wrong, id);
    assert.ok(game.back(false));
    assert.deepEqual(game.row, plan.start);
    assert.ok(game.back(true));
    assert.equal(game.row[id], wrong);
    assert.ok(game.set(id, plan.solution[id]));
    assert.equal(game.redo, false);
    for (let i = 0; i < 16; i++) {
      const state = game.state;
      if (state.done) break;
      assert.equal(state.blocked.size, 0);
      assert.ok(state.options[state.next].has(plan.solution[state.next]));
      assert.ok(game.set(state.next, plan.solution[state.next]));
    }
    assert.ok(game.state.done);
    assert.deepEqual(game.row, plan.solution);
    assert.ok(game.back(false));
    assert.equal(game.state.done, false);
    assert.ok(game.back(true));
    assert.ok(game.state.done);
  }
}
assert.equal(testedHalls.size, 1116);
console.log('Hall sightlines', testedHalls.size, 'unique puzzles, three levels and irredundant expert clues');

import { exhibitionBook } from '../public/journey/kiln/province/book.js';
const ledgerRows = museumRows(JSON.parse(readFileSync('public/data/museum-local/dj.json')),
  '대전', { x: 0, z: 0 }, toWorld, s => s);
const entries = catalogue(ledgerRows);
const shows = themes.map((_, i) => showPlan(entries, i, () => false));
let rawShow = null;
const showStorage = {
  getItem: () => rawShow,
  setItem: (_, text) => { rawShow = text; },
};
const exhibitBook = exhibitionBook(entries, showStorage);
const exhibitionRival = exhibitionBook(entries, showStorage);
assert.equal(exhibitBook.commit(), 'saved');
assert.equal(rawShow, null);
const expected = [];
for (const [i, show] of shows.entries()) {
  exhibitBook.data.theme = i;
  const line = exhibitBook.data.lines[i] = show.best.plan.slice();
  // Different stand orders produce independent puzzles, even for the same pieces.
  for (let offset = 0; offset < line.length; offset++) {
    line.push(line.shift());
    for (let level = 0; level < 3; level++) {
      const round = exhibitBook.find(i, line, level);
      assert.equal(round.game.length, 0);
      const cell = round.game.state.next;
      for (let n = 0; n < 105; n++) assert.ok(round.game.set(cell, 1 + n % 4));
      assert.equal(round.game.length, 96);
      assert.equal(round.game.seek(-1), false);
      assert.equal(round.game.seek(97), false);
      assert.equal(round.game.frame(97), null);
      const cursor = 70 + offset;
      assert.ok(round.game.seek(cursor));
      assert.deepEqual(round.game.frame(cursor), round.game.row);
      round.rotation = offset % 4;
      assert.equal(exhibitBook.remember(round), 'saved');
      expected.unshift(round);
    }
  }
}
assert.ok(expected.length > 24);
assert.ok(rawShow.length < 24000);
const initialShowRecord = rawShow;
exhibitionRival.data.theme = 1;
assert.equal(exhibitionRival.commit(), 'stale');
assert.equal(rawShow, initialShowRecord);
const reopened = exhibitionBook(catalogue(ledgerRows.slice().reverse()), showStorage);
assert.equal(reopened.mode, 'saved');
assert.equal(reopened.data.rounds.length, 24);
assert.equal(reopened.data.theme, 2);
for (const [i, round] of reopened.data.rounds.entries()) {
  const source = expected[i];
  assert.deepEqual(round.keys, source.keys);
  assert.equal(round.rotation, source.rotation);
  assert.deepEqual(round.game.save(), source.game.save());
  assert.ok(reopened.recover(round));
  assert.equal(reopened.find(round.theme, reopened.data.lines[round.theme], round.level), round);
  for (let frame = 0; frame <= 96; frame++) {
    assert.deepEqual(round.game.frame(frame), source.game.frame(frame));
  }
  assert.ok(round.game.back(true));
  assert.ok(round.game.set(round.game.state.wrong >= 0 ? round.game.state.wrong :
    round.game.row.findIndex((n, j) => n && !round.game.plan.start[j]), 0));
  assert.ok(!round.game.redo);
}
for (const damage of [
  data => { data.theme = -1; },
  data => { data.lines[0][0] = data.lines[0][1]; },
  data => { data.rounds[0][1][0] = 'unknown'; },
  data => { data.rounds[1] = data.rounds[0]; },
  data => { data.rounds[0][4][1] = '0x'; },
  data => { data.rounds[0][4][2] = 97; },
]) {
  const record = JSON.parse(initialShowRecord);
  damage(record.data);
  rawShow = JSON.stringify(record);
  const damaged = exhibitionBook(entries, showStorage);
  assert.equal(damaged.mode, 'protected');
  damaged.data.theme = 1;
  assert.equal(damaged.commit(), 'protected');
  assert.equal(rawShow, JSON.stringify(record));
}
assert.equal(exhibitionBook(entries, null).mode, 'temporary');
console.log('Exhibition archive', expected.length, 'games, 24 recent, 96 steps each', initialShowRecord.length, 'chars');

import { clay as marbling, workshop as paddles } from '../public/journey/kiln/marbling/clay.js';
import { notebook as clayBook, action as rollClay } from '../public/journey/kiln/marbling/progress.js';

function checkMarbling() {
  let edges = 0, designs = 0;
  for (let mode = 0; mode < 3; mode++) {
    const table = paddles(mode);
    // Verify the shortest path certificate against every directed edge.
    // A unit lower bound on all neighbours and a descending witness at
    // every non-goal node establish the distance even after wrong turns.
    assert.equal(table.steps(0), 0);
    assert.equal(table.hint(0), null);
    assert.equal(table.roll(6561, 0), null);
    assert.equal(table.roll(0, -1), null);
    for (let n = 0; n < 6561; n++) {
      if (n) {
        assert.ok(table.steps(n) > 0);
        assert.equal(table.steps(table.roll(n, table.hint(n))), table.steps(n) - 1);
      }
      for (let i = 0; i < table.tools.length; i++) {
        const next = table.roll(n, i);
        assert.equal(table.roll(next, i ^ 1), n);
        assert.equal(table.roll(table.roll(next, i), i), n);
        assert.ok(Math.abs(table.steps(n) - table.steps(next)) <= 1);
        edges++;
      }
    }
  }
  for (const [province, , file] of sources) {
    const data = JSON.parse(readFileSync(file));
    for (const row of museumRows(data, province, { x: 0, z: 0 }, toWorld, s => s)) {
      const book = guild([row], null).visit(0);
      let record = null;
      const local = { getItem: () => record, setItem: (_, text) => { record = text; } };
      const notes = clayBook(book, local);
      for (const order of book.orders) {
        const game = marbling(order);
        const slot = notes.data.slots[order.shift];
        assert.equal(rollClay(game, slot, 'studio'), false);
        assert.equal(game.play([0.5]), null);
        assert.equal(game.play(Array(97).fill(0)), null);
        for (let i = 0; i < 8; i++) {
          assert.equal(new Set(game.goal.map(band => band[i])).size, 3);
        }
        assert.ok(rollClay(game, slot, 0));
        assert.ok(rollClay(game, slot, 'undo'));
        assert.equal(game.play(slot.moves), game.opening);
        assert.ok(rollClay(game, slot, 'redo'));
        assert.ok(rollClay(game, slot, 'reset'));
        for (let i = 0; i < game.steps(game.opening); i++) {
          const before = game.play(slot.moves);
          assert.ok(rollClay(game, slot, game.hint(before)));
        }
        assert.equal(game.play(slot.best), 0);
        assert.equal(rollClay(game, slot, 0), false);
        assert.ok(rollClay(game, slot, 'studio'));
        assert.ok(rollClay(game, slot, 1));
        const model = game.transfer(stock(), 0);
        assert.deepEqual(unpack(recipe(model)), model);
        assert.ok(commission(model));
        assert.deepEqual(model.bands, game.goal);
        designs++;
      }
      assert.equal(notes.commit(), 'saved');
      const loaded = clayBook(book, local);
      assert.equal(loaded.mode, 'saved');
      assert.deepEqual(loaded.data, notes.data);
      const corrupt = JSON.parse(record);
      corrupt.data.slots[0].best = [];
      record = JSON.stringify(corrupt);
      assert.equal(clayBook(book, local).commit(), 'protected');
      assert.equal(record, JSON.stringify(corrupt));
    }
  }
  console.log('Marbled clay', edges, 'directed turns and', designs, 'playable guest designs');
}
checkMarbling();

import { course as beadCourse, deltas as beadDeltas } from '../public/journey/kiln/beads/course.js';
import { routes as beadRoutes } from '../public/journey/kiln/beads/record.js';
import { imprint as stampTrack } from '../public/journey/kiln/beads/glaze.js';

function testBeads() {
  let tested = 0, rails = 0, traps = 0, longest = 0;
  for (const [province, , file] of sources) {
    const data = JSON.parse(readFileSync(file));
    for (const row of museumRows(data, province, { x: 0, z: 0 }, toWorld, s => s)) {
      const book = guild([row], null).visit(0);
      let raw = null;
      const local = { getItem: () => raw, setItem: (_, text) => { raw = text; } };
      const notes = beadRoutes(book, local);
      for (const order of book.orders) {
        const { game, entry, play } = notes.visit(order.shift, 0);
        assert.equal(game.legs.length, order.shift + 2);
        assert.equal(game.visited.at(-1), game.visited[0]);
        assert.equal(new Set(game.visited).size, game.legs.length);
        assert.equal(game.trace([-.1]), null);
        assert.equal(game.trace([4]), null);
        assert.equal(stampTrack(game, []), null);
        for (const leg of game.legs) {
          assert.equal(leg.remaining[leg.target], 0);
          for (let cell = 0; cell < 48; cell++) {
            const distance = leg.remaining[cell];
            if (distance > 0) assert.ok(leg.stops[cell].some(n => leg.remaining[n] === distance - 1));
            for (let dir = 0; dir < 4; dir++) {
              const adjacent = cell + beadDeltas[dir];
              const wall = leg.walls[cell] & (1 << dir);
              if (adjacent < 0 || adjacent >= 48 || Math.abs(cell % 8 - adjacent % 8) > 1) {
                assert.ok(wall);
              } else {
                assert.equal(!!wall, !!(leg.walls[adjacent] & (1 << (dir ^ 2))));
              }
              const end = leg.stops[cell][dir];
              assert.equal(end, wall ? cell : leg.stops[adjacent][dir]);
              if (leg.remaining[end] >= 0) assert.ok(distance >= 0 && distance <= leg.remaining[end] + 1);
              rails++;
            }
          }
        }
        for (let i = 0; i < game.par; i++) {
          const hint = game.hint(entry.moves);
          assert.equal(hint.left, game.par - i);
          assert.equal(hint.undo, 0);
          for (let dir = 0; dir < 4; dir++) {
            const path = entry.moves.concat(dir);
            const candidate = game.trace(path);
            if (!candidate || candidate.done) continue;
            const advice = game.hint(path);
            if (advice.undo) {
              assert.equal(advice.undo, 1);
              assert.equal(game.legs[candidate.phase].remaining[candidate.cell], -1);
              traps++;
            }
          }
          assert.ok(play(hint.direction));
        }
        assert.equal(game.hint(entry.moves), null);
        assert.ok(game.trace(entry.best).done);
        assert.equal(play(0), false);
        assert.ok(play('undo'));
        assert.ok(play('redo'));
        assert.ok(play('again'));
        assert.ok(play('best'));
        const art = stampTrack(game, entry.moves);
        assert.ok(art.tiles > 1 && art.tiles <= 48);
        const piece = { ...stock(), bands: art.bands };
        assert.ok(commission(piece));
        assert.deepEqual(unpack(recipe(piece)), piece);
        longest = Math.max(longest, game.par);
        tested++;
      }
      const reloaded = beadRoutes(book, local);
      assert.deepEqual(reloaded.list, notes.list);
      const record = JSON.parse(raw);
      record.data[0].best = [5];
      raw = JSON.stringify(record);
      const practice = beadRoutes(book, local).visit(0, 0);
      assert.equal(practice.status, 'protected');
      assert.ok(practice.play(practice.game.hint([]).direction));
      assert.equal(raw, JSON.stringify(record));
    }
  }
  assert.equal(beadCourse(['0', '0', '0'], 1), null);
  assert.ok(traps > 0);
  console.log('Bead gardens', tested, 'courses', rails, 'rail ends', traps, 'recoveries, longest', longest);
}
testBeads();

import { joints, copyCourse, review as inspectGarden, change as editGarden,
  code as gardenCode, readCode as readGarden, playable as playGarden } from '../public/journey/kiln/beads/pattern.js';
import { workshop as gardenBook } from '../public/journey/kiln/beads/workshop.js';

function checkGardenEditor() {
  const palettes = ['32012301', '20132303', '01301230'];
  const first = beadCourse(palettes, 0);
  const source = copyCourse(first);
  const original = gardenCode(source);
  assert.equal(joints.length, 82);
  for (const [cell, direction] of joints) {
    const next = editGarden(source, 0, cell, direction);
    const back = editGarden(next, 0, cell + beadDeltas[direction], direction ^ 2);
    assert.notEqual(gardenCode(next), original);
    assert.equal(gardenCode(back), original);
    assert.deepEqual(readGarden(gardenCode(next)), next);
  }
  assert.equal(editGarden(source, 0, 0, 3), null);
  assert.equal(editGarden(source, 0, 47, 2), null);
  assert.equal(editGarden(source, 0, source.pins[0], 'target'), null);
  const malformed = copyCourse(first);
  malformed.boards[0][0] = 0;
  assert.equal(inspectGarden(malformed), null);
  const book = guild(ledgerRows, null).visit(0);
  let raw = null, total = 0;
  const store = { getItem: () => raw, setItem: (_, text) => { raw = text; } };
  const editor = gardenBook(book, store, first);
  assert.equal(raw, null);
  const rival = gardenBook(book, store, first);
  for (const [province, , file] of sources) {
    const data = JSON.parse(readFileSync(file));
    for (const row of museumRows(data, province, { x: 0, z: 0 }, toWorld, s => s)) {
      for (const order of commissions(row)) {
        const standard = beadCourse(marbling(order).goal, order.shift);
        const id = gardenCode(copyCourse(standard));
        const guest = playGarden(id.toLowerCase().replaceAll('-', ' '));
        assert.equal(guest.par, standard.par);
        assert.deepEqual(guest.visited, standard.visited);
        assert.deepEqual(guest.bands, standard.bands);
        assert.equal(gardenCode(copyCourse(guest)), id);
        assert.equal(readGarden(id + '0'), null);
        total++;
        if (total > 10) continue;
        assert.ok(editor.load(id));
        const round = editor.launch();
        for (let i = 0; i < guest.par; i++) {
          assert.ok(round.play(round.game.hint(round.entry.moves).direction));
        }
        assert.ok(round.game.trace(round.entry.moves).done);
        assert.ok(round.play('undo'));
        assert.equal(round.entry.redo.length, 1);
      }
    }
  }
  assert.equal(editor.saved.length, 8);
  const snapshot = raw;
  assert.ok(rival.edit(0, 0, 1));
  assert.equal(rival.mode, 'stale');
  assert.equal(raw, snapshot);
  const restored = gardenBook(book, store, first);
  assert.deepEqual(restored.saved, editor.saved);
  const replay = restored.launch();
  assert.ok(replay.play('redo'));
  assert.ok(replay.game.trace(replay.entry.moves).done);
  const entry = replay.entry.id;
  assert.ok(restored.edit(0, 0, 'blank'));
  assert.ok(restored.edit(0, 0, 'start') || restored.draft.pins.includes(0));
  const cell = restored.draft.pins[0];
  for (let dir = 0; dir < 4; dir++) restored.edit(0, cell, dir);
  assert.equal(restored.launch(), null);
  const blocked = gardenCode(restored.draft);
  assert.equal(playGarden(blocked), null);
  assert.equal(restored.load(blocked), false);
  assert.equal(restored.load('BG1-not-a-board'), false);
  assert.ok(restored.load(entry));
  assert.ok(restored.back(false));
  assert.equal(gardenCode(restored.draft), blocked);
  assert.ok(restored.back(true));
  assert.equal(gardenCode(restored.draft), entry);
  for (let i = 0; i < entry.length; i++) {
    if (entry[i] === '-') continue;
    assert.equal(readGarden(entry.slice(0, i) + (entry[i] === '0' ? '1' : '0') + entry.slice(i + 1)), null);
  }
  const dirty = JSON.parse(raw);
  dirty.data.saved[0].moves = [-2];
  raw = JSON.stringify(dirty);
  const practice = gardenBook(book, store, first);
  assert.equal(practice.mode, 'protected');
  practice.launch();
  assert.equal(raw, JSON.stringify(dirty));
  console.log('Custom gardens', total, 'imports, 82 reversible rails, 8 restored guest courses');
}
checkGardenEditor();
