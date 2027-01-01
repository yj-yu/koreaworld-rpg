import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { assignment, briefs } from '../public/journey/kiln/gift/sets.js';

const distance = (a, b) => Math.round(Math.hypot(a.x - b.x, a.z - b.z));
let venues = 0, challenges = 0, routes = 0;
for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  for (const [origin, home] of rows.entries()) {
    venues++;
    for (const [kind] of briefs.entries()) {
      const task = assignment(rows, origin, kind);
      assert.ok(task, province + '/' + origin + '/' + kind);
      challenges++;
      let best = Infinity, count = 0;
      // Try all ordered triples without relying on the planner's recursion.
      for (const a of task.catalogue) for (const b of task.catalogue) {
        if (a.site === b.site || a.tier === b.tier || a.value === b.value) continue;
        for (const c of task.catalogue) {
          if (c.site === a.site || c.site === b.site || c.tier === a.tier || c.tier === b.tier ||
              c.value === a.value || c.value === b.value) continue;
          count++;
          const x = a.stop.row, y = b.stop.row, z = c.stop.row;
          best = Math.min(best, distance(home, x) + distance(x, y) + distance(y, z) + distance(z, home));
        }
      }
      assert.equal(best, task.best);
      assert.equal(count, task.routes);
      routes += count;
      assert.equal(task.assess([0, 0]), null);
      assert.equal(task.assess([-1]), null);
      assert.equal(task.hint([0, 1]).type, 'remove');
      assert.equal(task.pack([0, 1, 2], () => true), null);
      const ids = [];
      while (ids.length < 3) {
        const move = task.hint(ids);
        assert.equal(move.type, 'choose');
        assert.equal(move.length, best);
        ids.push(move.id);
      }
      assert.equal(task.hint(ids).type, 'ready');
      assert.equal(task.pack(ids, () => false).completed, false);
      assert.deepEqual(task.pack(ids, (_, tier) => tier !== 1).progress.filter(Boolean), [true, true]);
      const delivered = task.pack(ids, () => true);
      assert.ok(delivered.completed && delivered.shortest);
      assert.equal(delivered.extra, 0);
      assert.equal(task.assess(ids.reverse()).length, best);
    }
  }
}
console.log('Regional gift sets', venues, challenges, routes);

// Complete a real set, switch venues between orders, then reopen using
// the same browser data. A new draft cannot take a prior delivery away.
import { guild } from '../public/journey/kiln/ledger.js';
import { cylinder, distance as strokesLeft, stroke, suggestion } from '../public/journey/kiln/wheel.js';
import { offsets, steps } from '../public/journey/kiln/ornament.js';
import { hearth } from '../public/journey/kiln/firing.js';
const [city, , file] = sources.find(([name]) => name === '대전');
const localRows = museumRows(JSON.parse(readFileSync(file)), city, { x: 0, z: 0 }, toWorld);
const store = new Map();
const disk = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
const itinerary = assignment(localRows, 0, 0);
const choice = [];
for (let i = 0; i < 3; i++) choice.push(itinerary.hint(choice).id);
function ready() {
  const fresh = guild(localRows, disk);
  return itinerary.pack(choice, (index, tier) => fresh.visit(index).state.pages[tier].best);
}
for (const [index, id] of choice.entries()) {
  const { stop, tier } = itinerary.catalogue[id];
  const book = guild(localRows, disk).visit(stop.index);
  if (tier !== 0) assert.ok(book.play({ type: 'select', id: tier, order: book.order.key }));
  const { order } = book;
  const play = (type, fields) => assert.ok(book.play({ type, order: order.key, ...fields }));
  let shape = cylinder();
  while (strokesLeft(shape, order.form.shape)) {
    const move = suggestion(shape, order.form.shape);
    play('stroke', move);
    shape = stroke(shape, move.from, move.to);
  }
  play('glaze', { id: order.glaze });
  for (const id of steps(order, offsets(order))) play('turn', { id });
  hearth(order).optimum.moves.forEach((id, index) => play('fire', { id, index }));
  assert.equal(ready().progress.filter(Boolean).length, index + 1);
  play('fresh');
  assert.equal(ready().completed, index === 2);
}
assert.ok(ready().completed && ready().shortest);
assert.equal(store.size, 3);
console.log('Daejeon three-workshop delivery and fresh drafts passed');
