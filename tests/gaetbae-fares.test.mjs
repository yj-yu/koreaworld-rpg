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

test('an empty ferry heading away can return to a walker on either bank', async t => {
  const { W, won } = await landing(t);
  const raft = W.P.raft;
  const wait = () => W.offers().find(o => o.label === '갯배 대기 건너뛰기');
  for (const side of [-1, 1]) {
    W.go(x + side * 21.5, z).run(.2);
    assert.equal(raft.side, side);
    W.run(62);
    assert.equal(raft.side, 0);
    assert.equal(raft.way, -side);
    const offer = wait(), start = raft.x;
    W.G.weather.mode = 'storm';
    offer.run();
    assert.equal(raft.x, start, 'a stopped service cannot be called back');
    W.G.weather.mode = 'clear';
    wait().run();
    assert.equal(raft.way, side, 'the opposite stop comes first');
    assert.ok(raft.x * side < END && END - raft.x * side <= 1.5);
    assert.equal(wait(), undefined, 'leave the final approach visible');
    W.run(3.5);
    assert.equal(raft.side, side);
    assert.equal(W.won, won);
    assert.ok(!W.P.aboard && !W.K.kept.owed && !W.K.kept.ticket);
    // Let it make the next normal empty crossing.
    if (side < 0) W.run(119);
  }
});

test('an old balance can be cleared at the market one crossing at a time', async t => {
  const { W, fare, pay } = await landing(t);
  W.G.npc = { life: { n: { uuid: 'returning' } } };
  W.K.kept = { owed: 2 };
  W.go(x - 21.5, z).run(.2);
  assert.match(fare().label, /미납 뱃삯 2건 중 1건 내기 \(500원\)/);
  const passenger = W.K.kept.fares['p:returning'];
  W.won = 0;
  await pay(fare());
  assert.equal(passenger.owed, 2);
  W.won = 2 * FARE;
  const first = fare();
  await pay(first);
  await pay(first);
  assert.equal(W.won, FARE);
  assert.equal(passenger.owed, 1);
  W.run(.8);
  assert.match(fare().label, /이전 뱃삯 500원/);
  await pay(fare());
  assert.equal(W.won, 0);
  assert.equal(W.K.kept.fares['p:returning'], undefined);
  W.run(.8);
  const board = W.offers().find(o => o.label.includes('도착 후'));
  assert.ok(board && !W.P.aboard);
  await board.run();
  assert.ok(W.P.aboard);
});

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
  const previousSale = fare();
  book.owed = 1;
  W.go(x + BOOTH.x - 2.8, z + BOOTH.z);
  const debt = fare();
  const paying = pay(debt);
  assert.ok(W.P.settling, 'the passenger keeps the action until the wallet responds');
  await paying;
  assert.equal(book.owed, undefined);
  W.go(x + BOOTH.x - 1, z + BOOTH.z);
  await pay(debt);
  assert.equal(book.ticket, undefined);
  assert.equal(W.won, won - FARE);
  W.run(.2);
  assert.equal(fare(), undefined, 'the next tap at the booth must not buy the return ticket');
  assert.ok(W.P.settling, 'the next press belongs to the fare and cannot call a vehicle');
  W.go(x + BOOTH.x + 6, z + BOOTH.z);
  assert.ok(!W.P.settling, 'release away from the quay');
  W.go(x + BOOTH.x - 1, z + BOOTH.z);
  W.run(.6);
  assert.ok(!W.P.settling, 'the pause ends when the return can be bought');
  await pay(debt);
  await pay(previousSale);
  assert.equal(W.won, won - FARE);
  await pay(fare());
  assert.equal(book.ticket, 1);
  assert.equal(W.won, won - 2 * FARE);
});

test('the brief pause after settling belongs only to this passenger', async t => {
  const { W, fare, pay, won, book } = await landing(t);
  book.owed = 1;
  await pay(fare());
  W.K.kept = {};
  assert.ok(!W.P.settling, 'a different passenger can act immediately');
  await pay(fare());
  assert.equal(W.won, won - 2 * FARE);
  assert.equal(W.K.kept.ticket, 1);
  assert.ok(!book.ticket && !book.owed);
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

test('a fare already paid cannot settle a later crossing', async t => {
  const { W, fare, pay, won, book } = await landing(t);
  book.owed = 1;
  const receipt = fare(), previous = fare();
  await pay(receipt);
  book.owed = 1;
  await pay(receipt);
  await pay(previous);
  assert.equal(W.won, won - FARE);
  assert.equal(book.owed, 1);
  await pay(fare());
  assert.equal(W.won, won - 2 * FARE);
});

test('replacing the fare record cancels both a pending sale and an old offer', async t => {
  const { W, fare, pay, won, book } = await landing(t);
  const old = fare(), pending = pay(fare());
  W.K.kept = {};
  await pending;
  await pay(old);
  assert.equal(W.won, won);
  assert.ok(!book.ticket && !W.K.kept.ticket);
});

test('a confirmed charge grants the ticket even if the passenger leaves before auto-boarding', async t => {
  const { W, fare, pay, won, book } = await landing(t);
  Object.assign(W.P.raft, { x: END, side: 1, way: -1 });
  W.go(x + 21.5, z).run(.2);
  const charge = W.K.pay;
  W.K.pay = async (...args) => {
    const paid = await charge(...args);
    if (paid) W.go(x + 30, z);
    return paid;
  };
  await pay(fare());
  assert.equal(W.won, won - FARE);
  assert.equal(book.ticket, 1);
  assert.ok(!W.P.aboard);
  assert.equal(W.pos.x, x + 30);
});

test('a fare on deck cannot settle after leaving the village landing', async t => {
  const { W, fare, pay, won, book } = await landing(t);
  Object.assign(W.P.raft, { x: END, side: 1, way: -1 });
  W.pos.set(x + END, DECK, z + 1);
  W.run(.2);
  book.owed = 1;
  const paying = pay(fare());
  W.P.raft.pull();
  await paying;
  assert.equal(W.won, won);
  assert.equal(book.owed, 1);
});

test('a shared visit save never lends a paid return to the next body', async t => {
  const { W, fare, pay, won } = await landing(t);
  const life = { n: { uuid: 'first' } };
  W.G.npc = { life };
  const old = fare();
  life.n = { uuid: 'second' };
  await pay(old);
  assert.equal(W.won, won);
  await pay(fare());
  assert.equal(fare(), undefined);
  // A reload gives a new object, but the ticket stays with its purchaser.
  W.K.kept = JSON.parse(JSON.stringify(W.K.kept));
  life.n = { uuid: 'third' };
  assert.ok(fare());
  await pay(fare());
  life.n = { uuid: 'second' };
  assert.equal(fare(), undefined);
  life.n = { uuid: 'first' };
  assert.ok(fare());
  life.n = { uuid: 'third' };
  assert.equal(fare(), undefined);
  assert.equal(W.won, won - 2 * FARE);
});

test('a new fare, a payment in flight and a settled debt belong to one body', async t => {
  const { W, fare, pay, won } = await landing(t);
  const life = { n: { uuid: 'first' } };
  W.G.npc = () => ({ life });
  const pending = pay(fare());
  life.n.uuid = 'second';
  await pending;
  assert.equal(W.won, won);
  // Old saves have a single unnamed debt. The first real passenger at
  // the counter still has it, and a second account can buy its own fare.
  W.K.kept = { owed: 1 };
  W.go(x + BOOTH.x + 6, z + BOOTH.z);
  assert.equal(fare(), undefined);
  assert.deepEqual(W.K.kept, { owed: 1 });
  W.go(x + BOOTH.x - 1, z + BOOTH.z);
  assert.match(fare().label, /뱃삯/);
  await pay(fare());
  assert.ok(W.P.settling);
  life.n.uuid = 'third';
  assert.ok(!W.P.settling);
  assert.match(fare().label, /표 사기/);
  await pay(fare());
  life.n.uuid = 'second';
  W.run(.9);
  assert.match(fare().label, /표 사기/);
  assert.equal(W.won, won - 2 * FARE);
});
