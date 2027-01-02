// The baked temples against their list and the map of the game: sources, free ground, ways that touch no wall.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createMessages } from '../public/ui/messages.js';
import { makeKit } from '../public/visit/kit.js';
import { buildSite } from './lib/countryside.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { createActs as hands } from '../public/visit/west/kit/act.js';
import { createActs } from '../public/temples/live/acts.js';
import { timetable } from '../public/temples/day.js';
import { momentOf } from '../public/temples/state.js';
import * as theme from '../public/temples/theme.js';
import { bake, withClearings } from '../scripts/bake-temples.mjs';
import { builtOn, clear } from '../scripts/lib/country/ground.mjs';
import { createPlaces, ROLES, wayOf } from '../public/temples/places.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const file = JSON.parse(read('public/data/country/temples.json'));
assert.deepEqual(file.places, JSON.parse(JSON.stringify(bake())), 'run node scripts/bake-temples.mjs');
assert(read('public/data/country/temples.json').length < 20000, 'the list stays small: it is read by everybody who leaves Seoul');

const clearings = JSON.parse(read('public/data/landmark-tree-clear.json'));
assert.deepEqual(withClearings(clearings, file.places), clearings, 'run node scripts/bake-temples.mjs: trees stand in the lanterns');

const list = JSON.parse(read('data/temples/temples.json'));
const heroes = new Set(JSON.parse(read('public/data/world-static.json')).heroLandmarks.map(h => h.id));
const used = new Set(list.temples.flatMap(t => t.at));
for (const t of list.temples) {
  assert(heroes.has(t.hero), `${t.ko}: ${t.hero}`);
  for (const k of t.at) assert(list.sources[k], `${t.ko}: source ${k}`);
  if (Object.keys(t.day).length || t.order || t.kimchi) assert(t.at.length, `${t.ko}: hours, order or kimchi without a source`);
}
for (const [k, s] of Object.entries(list.sources)) assert(/https?:\/\//.test(s), k);
assert(used.size >= 18);

const places = createPlaces(file);
let lanterns = 0;
for (const p of places.all) {
  assert(places.near(p.x, p.z, 1).includes(p));
  const count = {};
  for (const q of p.pieces) {
    count[q.role] = (count[q.role] || 0) + 1;
    assert(clear(q.x, q.z, q.r - .5), `${p.name}: ${q.role} on a road or in a house`);
    if (q.role === 'sweep') continue;
    for (const o of p.pieces) if (o !== q && o.role !== 'sweep') assert(Math.hypot(o.x - q.x, o.z - q.z) > o.r + q.r - .5, `${p.name}: ${q.role} on ${o.role}`);
  }
  for (const { id } of ROLES) assert(count[id] || id === 'lanterns', `${p.name}: no ${id}`); // a narrow yard has no room for lanterns on poles
  lanterns += count.lanterns || 0;
  for (const name of ['file', 'gate', 'round', ...(p.pavilion ? ['bell'] : [])]) {
    const line = wayOf(p, name);
    assert(line?.length > 1, `${p.name}: no way ${name}`);
    if (name === 'file' || name === 'bell') {
      assert(builtOn(...line[0], 2), `${p.name}: ${name} does not come out of a house`);
      line.shift();
      line.pop();
    }
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]];
      for (let k = 0; k <= 1; k += .1) assert(!builtOn(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, .3), `${p.name}: ${name} runs into a house`);
    }
  }
  const [file0, door] = [wayOf(p, 'file'), wayOf(p, 'round')[0]];
  assert(Math.hypot(file0.at(-2)[0] - door[0], file0.at(-2)[1] - door[1]) < 2, `${p.name}: the file ends at the hall`);
}
assert(lanterns > 30);

// The phone should land on the open side of the built board. A yard pin
// can be more than 90 m away, even though it is in the right temple.
const [title, , pins] = THINGS.flatMap(([, rows]) => rows).find(row => row[0] === '산사의 하루');
assert.deepEqual(pins.map(([name]) => name), ['송광사', '해인사', '운문사', '월정사']);
const t = momentOf(Date.parse('2026-05-20T12:00:00+09:00'), 140, 12, { mode: 'clear' }, 19);
// Run the same two duplicate filters as the HUD. The player may read
// twice in 20 s, or ask two temples whose next events differ only in time.
const js = read('src/main.js'), seen = [];
let now = 100000;
const line = { style: {}, set textContent(s) { if (s) seen.push(s); } };
const { toast, toastNext } = runInNewContext(js.slice(js.indexOf('const toastQ ='), js.indexOf('const dock = ')) +
  '\n({ toast, toastNext })', {
  __koopMsg: createMessages({ store: null, now: () => now }), performance: { now: () => now },
  addEventListener() {}, setTimeout: () => 1, clearTimeout() {}, Mn: Math.min, Mx: Math.max,
  D: { body: { classList: { contains: () => false } }, querySelector: () => null },
  HP: { 8: 'line' }, $: id => id === 'line' ? line : null, suitCine: {}, ldEl: { style: { display: 'none' } },
});
function finishLine() { now += 3000; toastNext(); }
toast('ordinary answer', true);
finishLine();
toast('ordinary answer', true);
assert.deepEqual(seen.splice(0), ['ordinary answer'], 'keep ordinary repeats out of the queue');
for (const pin of pins) {
  const [name] = pin, pos = { x: 0, z: 0 }, st = { mode: 'walk', pos };
  const game = { st, scene: { userData: {} }, ensureSearch: async () => ({
    visit([, , , x, z]) { Object.assign(pos, { x, z }); st.tpFrom = []; return { ok: true }; },
  }) };
  assert.ok(await goThing(game, title, pin));
  const place = places.near(pos.x, pos.z, 130).find(p => p.name === name);
  assert.ok(place && Math.hypot(place.x - pos.x, place.z - pos.z) < 130);
  const piece = place.pieces.find(p => p.role === 'board');
  const model = buildSite(theme, { piece, state: '' }, { H: heightAt, free: clear });
  assert.ok(clear(pos.x, pos.z, .55) && piece.spot);
  for (const [x, z, r] of model.solids) assert.ok(Math.hypot(pos.x - x, pos.z - z) > r + .55);
  const [x, z] = piece.spot.point(.78, 1.45);
  const [nx, nz] = piece.spot.point(0, 1);
  assert.ok(Math.cos(st.camYaw - Math.atan2(nx - piece.spot.x, nz - piece.spot.z)) > .99999,
    name + ' should frame the notice to one side of the visitor');
  assert.ok(Math.hypot(pos.x - x, pos.z - z) < .08, name + ' should land in front of its board');
  place.table = timetable(place.day);
  globalThis.__game = game;
  game.toast = toast;
  const K = makeKit({ scene: game.scene, place });
  const acts = createActs(K, hands(K), place, () => t);
  game.scene.userData.temples = { visit: { acts } };
  function scan() {
    const offers = [];
    acts.near(pos.x, pos.z, offers);
    return st.activityTrip?.select(offers) || offers[0];
  }
  const action = scan();
  assert.equal(action?.label, '안내판 읽기', name);
  assert.equal(st.activityTrip, null, 'walking towards the hall will not suggest the board again');
  assert.ok(await goThing(game, title, pin));
  assert.equal(scan()?.label, '안내판 읽기', 'second visit');

  if (place.id === 'songgwangsa') {
    // A slope or corrected arrival can leave the sign out of reach. Only
    // this temple's actual notice board may own the shortcut.
    const planned = piece.spot;
    const moved = dz => ({ ...planned, z: planned.z + dz, point(u, v) {
      const [x, z] = planned.point(u, v); return [x, z + dz];
    } });
    piece.spot = moved(5);
    let jumps = 0, onLoad;
    game.teleport = async (x, z, _, options) => {
      onLoad?.();
      if (options.beforeMove?.() === false) return false;
      jumps++;
      Object.assign(pos, { x, z });
      st.tpFrom = [];
      options.onMove?.();
      return true;
    };
    assert.ok(await goThing(game, title, pin));
    const old = scan();
    assert.equal(old?.label, '안내판 앞으로 이동');
    assert.ok(!acts.destination('temple-haeinsa'));
    piece.spot = moved(-5);
    await old.run();
    assert.equal(jumps, 0, 'do not walk to a stale sign');
    onLoad = () => { piece.spot = moved(5); };
    await scan().run();
    onLoad = null;
    assert.equal(jumps, 0, 'the board moved while loading the ground');
    const retry = scan();
    assert.equal(retry?.label, '안내판 앞으로 이동', 'keep the shortcut to the corrected position');
    await retry.run();
    assert.equal(jumps, 1);
    assert.deepEqual([pos.x, pos.z], piece.spot.point(.78, 1.45));
    assert.equal(scan()?.label, '안내판 읽기', 'a shifted sign is readable at its real position');
  }

  const message = scan().run();
  finishLine();
  const next = scan().run();
  finishLine();
  const first = seen.splice(0);
  assert.ok(first[0]?.startsWith(name), name);
  assert.equal(first[1], '다음은 저녁 사물 ' + (place.id === 'woljeongsa' ? '18:15' : '17:35'));
  K.clear();
  await Promise.all([message, next]);
  assert.equal(seen.length, 0, 'no more messages after leaving');

  const again = makeKit({ scene: game.scene, place });
  const reread = createActs(again, hands(again), place, () => t);
  const offers = [];
  reread.near(pos.x, pos.z, offers);
  const repeat = offers.find(o => o.label === '안내판 읽기').run();
  finishLine();
  again.clear();
  await repeat;
  assert.deepEqual(seen.splice(0), first.slice(0, 1), 'an explicit reread is visible immediately');
}

console.log(`temples places: ${places.all.length} temples on free ground [OK]`);
