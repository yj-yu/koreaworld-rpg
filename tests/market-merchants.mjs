// The merchants of the markets (public/markets/merchants.js): they share the one list the street crowd takes, stand there only near the player and in opening
// hours, change their work by the common clock, and leave nothing behind.
import assert from 'node:assert/strict';
const coll = {}, st = { pos: { x: 0, y: 0, z: 0 } };
globalThis.__game = { st, streamer: { collider: coll } };
const { merchants, join, workOf, WORK, hash } = await import('../public/markets/merchants.js');
const { crowd } = await import('../public/visit/market-table.js');
const K = { L: s => s, place: { id: 'market-test' } };
const men = merchants(K, { most: 4 }), rows = Array.from({ length: 12 }, (_, i) => ({ id: i, x: i * 4, y: 2, z: 0, yaw: 0, trade: ['fish', 'meat', 'fruit', 'food'][i % 4] }));
men.set(rows); men.step(1, true);
assert.equal(coll.outdoorVisitors.length, 12, 'the crowd has the list');
assert.deepEqual(men.list.filter(q => q.y === 2).map(q => q.key), [0, 1, 2, 3], 'the nearest four stand there');
assert.ok(men.list.every(q => q.age >= 38 && q.age < 74 && q.duty && Number.isInteger(q.col) && ['여자', '남자'].includes(q.sex)));
// a second list in the same place: the counters of a food lane
const folk = crowd(); folk.set([{ id: 'cook', x: 1, y: 2, z: 1, yaw: 0, age: 60, sex: '여자', task: 'prep' }]); folk.step(true);
assert.equal(coll.outdoorVisitors.length, 13, 'both lists stand in the crowd');
men.step(1, false); assert.equal(coll.outdoorVisitors.length, 1, 'shut: the merchants go, the cook stays');
folk.step(false); assert.ok(!coll.outdoorVisitors);
// another place that holds the crowd keeps it
const theirs = coll.outdoorVisitors = [{ id: 'x' }]; men.step(1, true); assert.equal(coll.outdoorVisitors, theirs); assert.ok(men.list.every(q => q.y === -1e4), 'nobody is told to stand while others hold the crowd');
delete coll.outdoorVisitors; men.step(1, true); assert.equal(coll.outdoorVisitors.length, 12);
st.pos.x = 500; men.step(1, true); assert.ok(!coll.outdoorVisitors, 'far away: gone'); st.pos.x = 0; men.step(1, true);
// new rows take the place of the old
men.set(rows.slice(0, 3)); men.step(1, true); assert.equal(coll.outdoorVisitors.length, 3);
men.busy(men.by(1), 'serve'); men.step(1, true); assert.equal(men.by(1).task, 'serve'); men.busy(men.by(1), null);
men.set(['남자', '여자'].map((sex, id) => ({ ...rows[id], sex }))); assert.deepEqual(men.list.map(q => q.sex), ['남자', '여자'], 'a given sex is kept');
men.clear(); folk.clear(); assert.ok(!coll.outdoorVisitors);
// the same work on every device, and every work of a trade comes up
for (const t in WORK) { const seen = new Set(Array.from({ length: 80 }, (_, n) => workOf('a', t, n))); assert.equal(seen.size, new Set(WORK[t]).size, t); assert.equal(workOf('a', t, 7), workOf('a', t, 7)); }
assert.ok(new Set(Array.from({ length: 200 }, (_, i) => hash('m-' + i) % 100)).size > 60);
console.log('ok market merchants');
