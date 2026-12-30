import assert from 'node:assert/strict';
import { sculpt } from '../public/nature/kit.js';
import { away, build, sites } from '../public/countryside/town/index.js';
import { createPlaces, encodeTowns } from '../public/countryside/town/places.js';
import { stateOf } from '../public/countryside/town/plan.js';

const point = (role, x, z) => ({ role, x, z, yaw:0 });
const places = createPlaces(encodeTowns([
  { name:'경북|의성군|가음면', places:[
    point('notice', 0, 0), point('rest', 0, -40), point('rest', 0, -60),
    point('square', 45, 0), point('lot', -75, 0),
  ] },
  { name:'경북|의성군|다른면', places:[point('rest', -22, 0)] },
]), 32);
const controller = new AbortController();
const env = { markers:new Map(), H:() => 0, free:() => true, signal:controller.signal,
  day:180, hour:11, weekday:1 };
const pos = { x:0, y:0, z:0 };
const game = globalThis.__game = { st:{ pos, mode:'walk' } };
let panel;
const providers = [];
game.interact = {
  register(provider) { providers.push(provider); },
  show(...args) { panel = args; },
};
function prompt() {
  const out = [];
  for (const provider of providers) provider.near(pos.x, pos.z, out);
  return out[0];
}
function scan() { return sites(places, pos.x, pos.z, 210, env); }
function draw(site) {
  const out = { far:sculpt(), near:sculpt(), text() {}, solid() {} };
  for (const _ of build(site, env, out)) { /* Finish all geometry slices. */ }
  if (out.marker) env.markers.set('town:' + site.k, out.marker);
  return out.marker;
}

// A scheduled site is not necessarily visible. Even another successful piece
// at this site must not make a blocked map board interactive.
const first = scan();
assert.equal(prompt(), undefined);
assert.equal(providers.length, 0);
const board = first.find(s => s.place.role === 'notice');
env.free = x => x > 0;
assert.equal(draw(board), undefined);
scan();
assert.equal(prompt(), undefined);
delete board.place.grid;
// The board can render while a planned locker behind it is obstructed.
env.free = x => x <= 0;
assert.equal(draw(board).kind, 'board');
scan();
prompt().run();
assert.deepEqual(panel[2], []);
delete board.place.grid;
env.free = () => true;
assert.equal(draw(board).kind, 'board');
scan();
prompt().run();
assert.match(panel[1][0], /표시할 활동이 없어요/);

for (const s of first) if (s !== board) draw(s);
prompt().run();
assert.deepEqual(panel[2].map(([name,price]) => [name,price]), [['택배함 우편번호 분류', null]]);
assert.equal(typeof panel[2][0][2], 'function');
assert.match(panel[0], /가음면/);
assert.match(panel[1].join(' '), /꽃탑  동/);
assert.match(panel[1].join(' '), /마을 쉼터  북/);
assert.equal(panel[1].filter(x => x.includes('쉼터')).length, 1);
globalThis.__i18n = { on:true, place:() => 'Gaeum' };
const action = prompt();
assert.equal(action.label, 'Read town board');
action.run();
assert.equal(panel[0], 'Gaeum today');
assert.match(panel[1].join(' '), /Rest bench  N/);
panel = null;
pos.y = 12;
assert.equal(prompt(), undefined);
action.run();
assert.equal(panel, null);
pos.y = 0;
game.st.mode = 'drive';
action.run();
assert.equal(panel, null);
game.st.mode = 'walk';

// Multiple states of the same site can coexist during replacement. Do not
// advertise yesterday's harvest or use a detached notice after a teleport.
const lot = first.find(s => s.place.role === 'lot')?.place ??
  places.near(0, 0, 150).find(p => p.role === 'lot');
for (let day = 296; day < 365; day++) {
  env.day = day;
  env.weekday = (day + 4) % 7;
  if (stateOf(lot, env).trade === 'rice') break;
}
assert.equal(stateOf(lot, env).trade, 'rice');
for (const site of scan()) draw(site);
scan();
prompt().run();
assert.match(panel[1].join(' '), /Rice collection/);
env.hour = 22;
scan();
prompt().run();
assert.doesNotMatch(panel[1].join(' '), /Rice collection/);
const stale = prompt();
panel = null;
pos.x = 400;
scan();
assert.equal(prompt(), undefined);
stale.run();
assert.equal(panel, null);
pos.x = 0;
scan();
const again = prompt();
assert.ok(again);
env.markers.clear();
again.run();
assert.equal(panel, null);
scan();
assert.equal(prompt(), undefined);
for (const site of scan()) draw(site);
scan();
assert.ok(prompt());
// A marker can be rebuilt under the same key, even during a pressed tap.
const previous = prompt();
const priorReader = providers[0].reader;
const key = [...env.markers].find(([, m]) => m.kind === 'board')[0];
env.markers.set(key, { ...env.markers.get(key) });
previous.run();
assert.equal(panel, null);
scan();
assert.equal(priorReader.nearby, null);
assert.ok(prompt());

// A new game can reuse a scene, or replace the whole city provider list.
const oldPress = prompt();
globalThis.__game = { ...game };
oldPress.run();
assert.equal(panel, null);
scan();
assert.ok(prompt());
const replacement = [];
globalThis.__game.interact = { ...game.interact, register:p => replacement.push(p) };
scan();
assert.equal(providers[0].reader, null);
assert.equal(replacement.length, 1);
assert.equal(prompt(), undefined);
globalThis.__game = game;
scan();
assert.equal(replacement[0].reader, null);

for (let i = 0; i < 50; i++) {
  const press = prompt();
  const reader = providers[0].reader;
  assert.ok(press);
  away(places);
  assert.equal(reader.nearby, null);
  assert.equal(providers[0].reader, null);
  assert.equal(places.retained(), 0);
  scan();
  assert.equal(providers.length, 1);
  assert.equal(places.retained(), 2);
  press.run();
  assert.equal(panel, null);
}
controller.abort();
away(places);
assert.equal(prompt(), undefined);
assert.equal(places.retained(), 0);
assert.equal(providers.length, 1);
assert.equal(providers[0].reader, null);
console.log('Town board placements, activities, translations and departure passed.');
