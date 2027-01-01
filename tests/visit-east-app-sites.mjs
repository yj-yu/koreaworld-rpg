// App pins on the actual land cover. The actions must still belong to this
// visit, this point on the bank or square, and this part of the programme.
import assert from 'node:assert/strict';
import { visit, wet, inBuilding, onRoad } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import * as Jinju from '../public/visit/east/jinju/plan.js';
import * as Hahoe from '../public/visit/east/hahoe/plan.js';
import { WHO } from '../public/visit/east/hahoe/masks.js';
import { interruptVisitors } from '../public/lib/visitor.js';

const dry = ({ x, z }) => !wet(x, z) && !inBuilding(x, z, .45) && !onRoad(x, z, .45);
async function open(id, ...day) {
  const [, lat, lon, , load] = EAST.find(e => e[0] === id);
  const [name, , pins] = THINGS.flatMap(g => g[1]).find(t => Array.isArray(t[2]) && t[2].some(p => p.at(-1) === id));
  const w = await visit(id, load, lat, lon), pay = w.K.pay;
  w.K.pay = async (price, valid) => { await Promise.resolve(); return valid() && pay(price); };
  w.G.ensureSearch = async () => ({ visit: row => { w.go(row[3], row[4]); return { ok: true }; } });
  w.G.visit = { get: key => id === key ? w.P : null };
  assert.ok(await goThing(w.G, name, pins.find(p => p.at(-1) === id)));
  w.set(...day).run(4);
  w.first = () => {
    const list = w.offers().map(o => ({ ...o, placeId: id }));
    return w.G.st.activityTrip?.select(list) || list[0];
  };
  assert.ok(dry(w.pos) && w.first()?.quick, id + ' has a prompt on land');
  assert.equal(w.won, 1e6);
  (w.P.play || w.P).wait = async () => {}; // keep the asynchronous boundary, skip only the gesture delay
  return w;
}
{
  const w = await open('jinju', 2026, 12, 26, 20), pin = w.pos.clone();
  assert.ok(dry(w.P.destination()), 'the off-season sign is on the bank');
  w.first().run(); assert.match(w.said.at(-1), /2027년 10월/);
  w.set(2026, 10, 9, 17).run(4); w.first().run(); assert.match(w.said.at(-1), /18~23/);
  w.set(2026, 10, 9, 19).run(1); const lantern = w.first();
  assert.ok(dry(w.P.destination()) && lantern.label.includes(Jinju.PRICE.float.toLocaleString()));
  const away = lantern.run(); w.pos.x += 6; await away; w.pos.copy(pin);
  const late = lantern.run(); w.set(2026, 10, 9, 23).run(.1); await late;
  assert.equal(w.won, 1e6); assert.equal(w.P.own.length, 0);
  w.set(2026, 10, 9, 19).run(.1);
  await Promise.all([w.first().run(), w.first().run()]);
  assert.equal(w.P.own.length, 1);
  for (let i = 1; i < Jinju.KEEP; i++) await w.first().run();
  assert.equal(w.won, 1e6 - Jinju.KEEP * Jinju.PRICE.float); assert.equal(w.xp, 40);
  const [x, z] = w.K.xz(Jinju.LAT, Jinju.LON);
  for (const o of w.P.own) for (let t = 0; t < 150; t += .5) {
    const [dx, dz] = Jinju.drift(o.s, o.q, t, o.k);
    assert.ok(wet(x + dx, z + dz), 'a launched lantern stays over the water');
  }
  const before = w.won;
  for (const q of [w.P.bank.s + 4, w.P.bank.n - 4]) {
    const [dx, dz] = Jinju.river(Jinju.BRIDGE.s, q); w.go(x + dx, z + dz);
    const bridge = w.first(); assert.ok(dry(w.pos) && bridge.label.includes(Jinju.PRICE.bridge.toLocaleString()));
    const buying = bridge.run(); w.pos.copy(pin); await buying; assert.equal(w.won, before);
    if (q < 0) {
      w.go(x + dx, z + dz); await Promise.all([bridge.run(), bridge.run()]); await bridge.run();
      assert.equal(w.won, before - Jinju.PRICE.bridge); assert.equal(w.xp, 55);
    }
  }
  w.P.dispose();
}
{
  const w = await open('homigot', 2026, 12, 31, 13);
  w.first().run(); assert.match(w.said.at(-1), /1월 1일.*\d\d:\d\d/); assert.equal(w.K.hour(), 13);
  w.set(2027, 1, 1, 7).run(4);
  const soup = w.first(), pin = w.pos.clone(); assert.equal(soup.icon, '🥣');
  const away = soup.run(); w.pos.x += 6; await away; w.pos.copy(pin);
  assert.ok(!w.xp); await w.first().run(); await w.first().run(); assert.equal(w.xp, 30);
  w.set(2027, 1, 1, 7.65).run(1); w.G.weather.mode = 'cloudy';
  const shot = w.offers().find(o => o.icon === '🤲'); await shot.run(); assert.match(w.said.at(-1), /구름/);
  w.set(2027, 1, 1, 11).run(2); await soup.run(); await shot.run();
  assert.equal(w.xp, 30); assert.equal(w.won, 1e6); w.P.dispose();
}
{
  const w = await open('hahoe', 2026, 12, 28, 13), play = w.P.play;
  assert.ok(play.on && dry(w.P.destination())); w.first().run(); assert.match(w.said.at(-1), /12월 29일.*14:00/);
  w.set(2026, 12, 29, 14.1).run(1); const call = w.first(); assert.equal(call.icon, '📣');
  call.run(); assert.equal(play.score.calls, 1);
  w.run(104, 0, .25); assert.equal(play.scene.id, 'halmi'); call.run(); assert.equal(play.score.calls, 1);
  const h = play.cast[WHO.halmi], approach = () => w.go(Hahoe.YARD.x + h.x, Hahoe.YARD.z + h.z);
  approach(); const offer = w.offers().find(o => o.icon === '🪙');
  const leaving = offer.run(); w.pos.x += 6; await leaving; assert.equal(w.won, 1e6);
  approach(); await Promise.all([offer.run(), offer.run()]); await offer.run(); assert.equal(w.won, 1e6 - Hahoe.ALMS);
  assert.equal(w.xp, 10); w.P.dispose();
}
{
  const [, lat, lon, , load] = EAST.find(e => e[0] === 'hahoe');
  const w = await visit('hahoe', load, lat, lon), [x, z] = Hahoe.RIVER.beach;
  w.go(x + 120, z).set(2026, 10, 31, 18.1).run(19, 0, .15);
  assert.ok(w.P.fire.programme.row); assert.equal(w.offers().length, 0, 'no remote call away from the audience');
  w.go(x, z); const old = w.offers()[0]; interruptVisitors(w.G.st); old.run(); assert.ok(!w.xp);
  const call = w.offers()[0]; call.run(); call.run(); assert.equal(w.xp, 40); w.P.dispose();
}
console.log('visit-east-app-sites ok: Jinju, Homigot, Hahoe');
