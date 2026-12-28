import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createGuide } from '../public/skywalks/guide.js';
import { createRental, PRICE } from '../public/beaches/rental.js';
import { read } from '../public/beaches/places.js';
import { makeKit } from '../public/visit/kit.js';
import { interruptVisitors } from '../public/lib/visitor.js';

const list = read(JSON.parse(fs.readFileSync(new URL('../public/data/country/beaches.json', import.meta.url))));
const beach = list.find(b => b.id === 'songjiho');
const before = [globalThis.__game, globalThis.__god, Date.now];
let date = Date.parse('2027-08-14T12:00:00+09:00');
const pos = { x: 0, y: 0, z: 0 };
const game = {
  st: { mode: 'walk', pos }, weather: { mode: 'clear' }, clockH: () => 12,
  manifest: { origin: { lat: 37, lon: 128, kx: 88000, kz: 111000 } },
};
try {
  globalThis.__game = game;
  Date.now = () => date;
  for (const id of ['beach', 'bridge']) {
    let won = 100000, charges = 0, saves = 0, messages = [], active = true;
    const price = id === 'beach' ? PRICE : 2000;
    globalThis.__god = { s: {}, sv() { saves++; } };
    game.toast = message => messages.push(message);
    let gate;
    game.ensureQuests = async () => {
      await gate;
      return { stats: () => ({ won }), addWon(n) { charges++; won += n; } };
    };
    const K = makeKit({ place: { id } });
    const rental = createRental({ K, b: beach, piece: () => active ? [0, 0] : null, hide() {} });
    const guide = createGuide(K, { len: 100, fee: price, form: true },
      { x: 0, z: 0, yaw: 0 }, [[0, 0, 3]]);
    const ask = () => {
      const out = [];
      if (id === 'beach') rental.near(0, 0, out);
      else guide.offers(0, 0, out);
      return out.find(o => o.label.includes('원')).run;
    };
    const buy = ask();
    const again = ask();
    await Promise.all([buy(), again(), buy()]);
    assert.equal(charges, 1, id);
    assert.equal(won, 100000 - price);
    assert.equal(saves, 1);
    await buy();
    assert.equal(charges, 1);
    date += 864e5;
    guide.step(1);
    messages = [];
    const cancel = async change => {
      const blocked = Promise.withResolvers();
      gate = blocked.promise;
      const payment = ask()();
      change();
      blocked.resolve();
      await payment;
      assert.deepEqual([charges, saves, messages.length], [1, 1, 0], id);
    };
    await cancel(() => { pos.x = 50; });
    pos.x = 0;
    await cancel(() => interruptVisitors(game.st));
    await cancel(() => { game.st.mode = 'drive'; });
    game.st.mode = 'walk';
    await cancel(() => { active = false; game.weather.mode = 'storm'; });
    active = true;
    game.weather.mode = 'clear';
    guide.step(1);
    await cancel(() => { date += 864e5; });
    guide.step(1);
    won = 0;
    await ask()();
    assert.equal(messages.length, 1);
    won = 100000;
    await ask()();
    assert.deepEqual([won, charges, saves], [100000 - price, 2, 2]);
    date += 864e5;
    guide.step(1);
    messages = [];
    {
      const blocked = Promise.withResolvers();
      gate = blocked.promise;
      const pending = ask()();
      rental.dispose();
      K.clear();
      blocked.resolve();
      await pending;
      assert.deepEqual([charges, saves, messages.length], [2, 2, 0]);
    }
  }
  // A free clock can already be on tomorrow while the real Korean date
  // stays put. Noon returns to the real date. Each day has its own pass.
  {
    date = Date.parse('2028-02-28T15:00:00+09:00');
    const real = Date.parse('2028-02-28') / 864e5;
    let hour = 12, charges = 0, rewards = 0;
    game.clockH = () => hour;
    globalThis.__god = { s: {}, sv() {} };
    game.ensureQuests = async () => ({ stats: () => ({ won: 100000 }), addWon(n) {
      assert.equal(n, -2000);
      charges++;
    } });
    const K = makeKit({ place: { id: 'bridge' } });
    K.reward = xp => { assert.equal(xp, 20); rewards++; };
    const guide = createGuide(K, { len: 100, fee: 2000, form: true },
      { x: 0, z: 0, yaw: 0 }, [[0, 0, 3]]);
    const visit = h => {
      hour = h;
      pos.z = 0;
      guide.step(1);
      const out = [];
      guide.offers(0, 0, out);
      return out.find(o => o.label.includes('원'))?.run;
    };
    const cross = () => {
      for (const z of [-49, 49, 0]) { pos.z = z; guide.step(1); }
    };
    const buy = visit(12);
    await buy();
    cross();
    assert.deepEqual(K.kept, { ticket: real, crossed: real });
    visit(23);
    await visit(1)();
    cross();
    assert.equal(guide.day.n, real + 1);
    globalThis.__god.s = JSON.parse(JSON.stringify(globalThis.__god.s));
    assert.equal(visit(12), undefined, 'no second ticket when returning to the real date');
    assert(!guide.closed);
    await buy();
    cross();
    visit(23);
    assert.equal(visit(1), undefined, 'the later ticket survives the earlier visit');
    assert(!guide.closed);
    cross();
    assert.deepEqual([charges, rewards], [2, 2]);

    date += 2 * 864e5;
    const fresh = visit(12);
    assert(guide.closed, 'no pass for an unpaid day');
    await fresh();
    cross();
    assert.deepEqual([charges, rewards], [3, 3]);
    assert.deepEqual(K.kept, { ticket: real + 2, crossed: real + 2 });
    K.clear();
  }
} finally {
  [globalThis.__game, globalThis.__god, Date.now] = before;
}
console.log('Daily board rental and bridge ticket charge once at the current counter');
