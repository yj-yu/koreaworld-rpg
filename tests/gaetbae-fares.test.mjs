import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, Group, Mesh } from 'three';
import { visit } from './helpers/east-world.mjs';
import { xz } from '../public/visit/places.js';
import { EAST } from '../public/visit/east/list.js';
import { BOOTH, DECK, END, FARE, START } from '../public/visit/east/gaetbae/plan.js';

const [id, lat, lon, , load] = EAST.find(row => row[0] === 'gaetbae');
const [x, z] = xz(lat, lon);

async function landing(t) {
  // Only the model is a stand-in. Use the site's actual moving deck and fare offers.
  const nearObj = new Group(), raft = new Mesh(new BoxGeometry(8, .2, 3));
  nearObj.position.set(x, 0, z);
  raft.position.set(START, DECK - .1, 0);
  nearObj.add(raft);
  const entries = [{ id: 'sokcho-abai-gaetbae', nearObj, x, y: 0, z }];
  const previous = globalThis.__game;
  const W = await visit(id, load, lat, lon, { entries });
  t.after(() => {
    W.P.dispose();
    raft.geometry.dispose();
    raft.material.dispose();
    globalThis.__game = previous;
  });
  W.set(2026, 10, 14, 12).go(x + BOOTH.x - 1, z + BOOTH.z).run(2);
  assert.ok(W.mesh());
  const fare = () => W.offers().find(o => o.icon === '🎫');
  const won = W.won;
  // As in the real wallet, the visit must still be valid when funds become available.
  const charge = W.K.pay;
  W.K.pay = async (price, valid) => {
    await Promise.resolve();
    return (!valid || valid()) && charge(price);
  };
  const pay = async action => {
    await action.run();
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(!W.P.busy);
  };
  return { W, fare, pay, won, book: W.K.kept };
}

test('a paid booth offer cannot charge again after the payment lock clears', async t => {
  const { W, fare, pay, won, book } = await landing(t);
  const sale = fare();
  await Promise.all([pay(sale), pay(sale)]);
  await pay(sale);
  assert.equal(W.won, won - FARE);
  assert.equal(book.ticket, 1);
  assert.equal(fare(), undefined);
});

test('settling a crossing does not turn a repeated debt action into a new sale', async t => {
  const { W, fare, pay, won, book } = await landing(t);
  book.owed = 1;
  W.go(x + BOOTH.x - 2.8, z + BOOTH.z);
  const debt = fare();
  await pay(debt);
  assert.equal(book.owed, undefined);
  W.go(x + BOOTH.x - 1, z + BOOTH.z);
  await pay(debt);
  assert.equal(book.ticket, undefined);
  assert.equal(W.won, won - FARE);
  await pay(fare());
  assert.equal(book.ticket, 1);
  assert.equal(W.won, won - 2 * FARE);
});

for (const [name, leave] of [
  ['walking beyond the ticket radius', W => W.go(x + BOOTH.x - 2.5, z + BOOTH.z)],
  ['teleporting back to the same point', W => { W.G.st.tpFrom = {}; }],
  ['leaving the site', W => W.go(x + 500, z).run(1)],
]) {
  test('no debit while loading the wallet and ' + name, async t => {
    const { W, fare, pay, won, book } = await landing(t);
    const before = W.said.length;
    const pending = pay(fare());
    assert.ok(W.P.busy);
    leave(W);
    await pending;
    assert.equal(W.won, won);
    assert.equal(book.ticket, undefined);
    assert.equal(W.said.length, before);
  });
}

test('a passenger can pay on the Abai deck but not from the quay after stepping off', async t => {
  const { W, fare, pay, won, book } = await landing(t);
  Object.assign(W.P.raft, { x: END, side: 1, way: -1 });
  const board = () => { W.pos.set(x + END, DECK, z + 1); W.run(.2); assert.ok(W.P.aboard); };
  board();
  const pending = pay(fare());
  W.go(x + BOOTH.x - 1, z + BOOTH.z).run(.2);
  await pending;
  assert.equal(W.won, won);
  board();
  await pay(fare());
  assert.equal(W.won, won - FARE);
  assert.equal(book.ticket, 1);
  assert.ok(W.offers().some(o => o.icon === '🪝'));
});
