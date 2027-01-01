import { ok } from 'node:assert/strict';
import { realKey, addDays, setGameDay } from '../public/lib/game-day.js';
import { create } from '../public/journey/lodging/haeundae.js';
import { lodgingTime, reserve, status, finish, checkIn, visit } from '../public/journey/lodging/reservation.js';

const room = {site:'a', id:'twin', open:true, capacity:3, arrive:900, depart:660, hold:540};
const yes = () => true, sites = new Set(['ski']);
for (const nights of [1, 2, 7, 30]) for (const day of [10, 364, 365, 20452]) {
  const w = {}, now = day * 1440, end = now + 1440 * nights + 660;
  const rates = Array.from({length:nights}, (_, i) => 100 + i);
  ok(reserve(w, now, room, day, 3, rates));
  ok(!reserve(w, now, room, day, 1, rates));
  ok(status(w.stay, now+899) === 'reserved');
  ok(status(w.stay, now+900) === 'arrival');
  ok(status(w.stay, now+1440) === 'expired');
  const clock = () => now+900;
  ok(!await checkIn(w, 'b', clock, yes, yes));
  ok(!await checkIn(w, 'a', clock, yes, () => false));
  let present = true;
  ok(!await checkIn(w, 'a', clock, () => present, (_, valid) => {
    present = false;
    return valid();
  }));
  const p = checkIn(w, 'a', clock, yes, (amount, valid) =>
    amount === rates.reduce((a,b) => a+b) && valid());
  ok(!finish(w, clock(), 'a', 'cancel'));
  ok(!await checkIn(w, 'a', clock, yes, yes));
  ok(await p);
  ok(!visit(w, clock(), 'b', 'ski', sites));
  ok(!visit(w, clock(), 'a', 'boat', sites));
  ok(visit(w, clock(), 'a', 'ski', sites));
  w.stay = JSON.parse(JSON.stringify(w.stay));
  ok(!visit(w, clock(), 'a', 'ski', sites));
  ok(status(w.stay, end-1) === 'guest');
  ok(status(w.stay, end) === 'expired');
  ok(finish(w, end, 'a', 'clear'));
}
for (const rates of [[], [-1], [NaN], [100,Infinity], [Number.MAX_SAFE_INTEGER,1]]) {
  const w = {};
  ok(!reserve(w, 0, room, 1, 1, rates));
}
ok(!reserve({}, 0, room, 1, 4, [1]));
ok(!reserve({}, 0, {...room,open:false}, 1, 2, [1]));
const w = {};
ok(reserve(w, 0, room, 1, 2, [1]));
ok(finish(w, 0, 'a', 'cancel'));
ok(reserve(w, 0, room, 0, 2, [1]));
ok(await checkIn(w, 'a', () => 900, yes, yes));
ok(finish(w, 901, 'a', 'checkout'));

for(const [site, types] of Object.entries({"yp-dragon":{"triple":3,"deluxeTwin":2,"deluxeFamilyTwin":3,"superiorTwin":2,"superiorDouble":2,"superiorFamilyTwin":3},"hh-0102":{"deluxe":4,"royal":7},"hh-0701":{"deluxeHotel":4,"platinum":4},"hh-0801":{"deluxeJazzHotel":2,"platinum":4},"hh-0901":{"deluxeCinemaHotel":2,"deluxeOceanHotel":4}})) for(const [id,capacity] of Object.entries(types)) {
 const unit={...room,site,id,capacity};
 const x={};
 ok(!reserve(x, 0, unit, 1, capacity+1,[1]));
 ok(reserve(x, 0, unit, 1, capacity,[1]));
 ok(!finish(x, 0, 'wrong', 'cancel'));
 ok(finish(x, 0, site, 'cancel'));
}

for (const stay of [false, 0, '']) {
  const wallet = { stay };
  ok(status(stay, 0) === 'invalid');
  ok(finish(wallet, 0, undefined, 'clear'));
  ok(status(wallet.stay, 0) === 'free');
}

// A free clock can run through two nights on the same real afternoon.
// The beach first loads on the morning after the initial payment.
{
  const wallet = {}, originalNow = Date.now, oldGame = globalThis.__game, oldGod = globalThis.__god;
  const site = 'haeundae-grand-josun';
  let h = 16;
  try {
    Date.now = () => Date.UTC(2026, 11, 30, 7);
    globalThis.__game = { clockH: () => h };
    globalThis.__god = { s: { visit: { lodging: wallet } } };
    const day = Date.parse(realKey()) / 864e5;
    const desk = () => lodgingTime(wallet, () => 12);
    ok(desk() === day * 1440 + 16 * 60);
    ok(reserve(wallet, desk(), {...room, site}, day, 1, [70000, 70000]));
    ok(await checkIn(wallet, site, desk, yes, (amount, valid) => amount === 140000 && valid()));
    const offers = () => {
      const beach = create({ place:{x:0,z:0}, hour:() => h, onFoot:yes, L:s => s });
      const out = [];
      beach.near(0, 51, out);
      return out.length;
    };
    h = 8;
    ok(offers() === 1);
    ok(desk() === (day + 1) * 1440 + 480);
    ok(lodgingTime({}, () => 12) === day * 1440 + 480);
    h = 17;
    ok(desk() === (day + 1) * 1440 + 1020);
    h = 10.5;
    ok(offers() === 1);
    ok(status(wallet.stay, desk()) === 'guest');
    for (h of [11, 12, 16]) {
      ok(status(wallet.stay, desk()) === 'expired');
      ok(offers() === 0);
    }
    setGameDay(addDays(realKey(), 3), true);
    ok(desk() === (day + 3) * 1440 + 960);
    h = 8;
    ok(desk() === (day + 3) * 1440 + 480);
    globalThis.__game.online = { hour:h };
    ok(desk() === day * 1440 + 480);
    delete globalThis.__game.clockH;
    ok(desk() === day * 1440 + 720);
  } finally {
    setGameDay(null, true);
    globalThis.__game = oldGame;
    globalThis.__god = oldGod;
    Date.now = originalNow;
  }
}
