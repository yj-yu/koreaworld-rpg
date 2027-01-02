// Sights of Gyeongsang and Gangwon (public/visit/east): the real calendar, the moving parts, and where things stand on the real map.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ChunkCollider } from '../src/streamer.js';
import { visit, inBuilding, onRoad, wet } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import * as W from '../public/visit/east/when.js';
import * as Ferry from '../public/visit/east/gaetbae/plan.js';
import * as Glass from '../public/visit/east/hourglass/plan.js';
import * as Homi from '../public/visit/east/homigot/plan.js';
import * as Ganj from '../public/visit/east/ganjeolgot/plan.js';
import * as Drone from '../public/visit/east/drones/plan.js';
import { FIGURES, figure } from '../public/visit/east/drones/figures.js';
import * as Hahoe from '../public/visit/east/hahoe/plan.js';
import { createCast, pose } from '../public/visit/east/hahoe/dance.js';
import * as Jinju from '../public/visit/east/jinju/plan.js';
import { rows } from '../public/visit/east/crowd.js';
import * as NY from '../public/visit/east/newyear.js';

const day = (y, m, d, h = 12) => ({ ...W.dateOf(W.dayNumber(y, m, d)), h }), kst = (y, m, d, h, min = 0) => Date.UTC(y, m - 1, d, h, min) - 324e5;
assert.ok(EAST.length >= 7); for (const [id] of EAST) assert.equal(PLACES.filter(p => p.id === id).length, 1);

// ---- the day: a night played in the afternoon of 31 December turns to the first of January on the clock, and noon goes back
{
  const D = W.createDay(), now = kst(2026, 12, 31, 15); assert.equal(D.step(21, now).md, '1231'); assert.equal(D.step(23.99, now).md, '1231'); assert.equal(D.step(.01, now).md, '0101'); assert.equal(D.step(7.6, now).md, '0101'); assert.equal(D.step(12.5, now).md, '1231');
  const E = W.createDay(); assert.equal(E.step(23.9, kst(2026, 12, 31, 23, 54)).md, '1231'); assert.equal(E.step(.02, kst(2027, 1, 1, 0, 1)).md, '0101', 'real midnight is not counted twice');
  assert.equal(W.createDay().step(8.3, kst(2026, 12, 26, 15)).md, '1226', 'a morning chosen in the afternoon is still today');
}
// ---- sunrise as published for 1 January 2027 (Korea Astronomy and Space Science Institute): Ulsan 7:32, Pohang 7:33, Gangneung 7:40, a minute at most apart
for (const [la, lo, min] of [[35.54, 129.31, 452], [Homi.LAT, 129.36, 453], [37.75, 128.88, 460]]) assert.ok(Math.abs(W.sunAt(la, lo, day(2027, 1, 1)).rise * 60 - min) < 1.6);
assert.ok(Math.abs(W.sunPlace(37.69, 129.03, day(2027, 1, 1, 7.66)).az - 119) < 1, 'southeast, 29 degrees south of east');

// ---- a show starts at its hour, runs in real seconds and is not cut short by the quick clock
{
  const s = W.createShow(), row = { id: 'a' }, d = day(2026, 12, 26); let log = []; for (let t = 0; t < 60; t++) { const e = s.step(1, t < 18 ? row : null, d, () => 40); if (e) log.push(e + t); } assert.deepEqual(log, ['begin0', 'end40']);
  log = []; for (let t = 0; t < 100; t++) { const e = s.step(1, row, { ...d, n: 9 }, () => 40); if (e) log.push(e); } assert.deepEqual(log, ['begin', 'again', 'again'], 'still its hour: shown once more');
}
// ---- calendars
assert.ok(Ferry.running(12, 5) && !Ferry.running(12, 4.6) && Ferry.running(7, 4.6) && !Ferry.running(12, 22.6) && Ferry.running(7, 23.2));
const drone = (...d) => W.program(Drone.PROGRAMME, day(...d))?.id;
assert.equal(drone(2026, 12, 26, 19.1), 'w19'); assert.equal(drone(2026, 12, 26, 20), undefined); assert.equal(drone(2026, 12, 27, 19.1), undefined); assert.equal(drone(2026, 7, 4, 22.1), 's22'); assert.equal(drone(2026, 12, 31, 23.9), 'count'); assert.equal(drone(2027, 1, 1, .1), 'year'); assert.equal(W.nextOf(Drone.PROGRAMME, day(2026, 12, 27)).in, 4);
const play = (...d) => !!W.program([Hahoe.PLAY], day(...d)); assert.ok(play(2026, 12, 26, 14.5) && !play(2026, 12, 28, 14.5) && !play(2027, 1, 5, 14.5) && play(2027, 1, 9, 14.5) && !play(2026, 12, 26, 15));
const fire = (...d) => !!W.program(Hahoe.FIRES, day(...d)); assert.ok(fire(2026, 10, 31, 18.1) && !fire(2026, 10, 30, 18.1) && fire(2026, 5, 23, 19.1) && !fire(2026, 5, 23, 18.1) && !fire(2026, 12, 26, 19));
assert.ok(Jinju.inSeason(day(2026, 10, 3)) && Jinju.inSeason(day(2026, 10, 18)) && !Jinju.inSeason(day(2026, 10, 19)) && !Jinju.inSeason(day(2026, 10, 2))); assert.equal(W.dateOf(Jinju.nextFirst(day(2026, 12, 26))).md, '1002');
assert.equal(W.program(Homi.PROGRAMME, day(2027, 1, 1, 6.9)).id, 'tiger'); assert.ok(Homi.soupOn(day(2027, 1, 1, 7.6)) && !Homi.soupOn(day(2026, 12, 31, 7.6))); assert.equal(W.program(Ganj.PROGRAMME, day(2027, 1, 1, 5.1)).id, 'drones');
{ const f = h => NY.share(day(2027, 1, 1, h), 7.55, { night: 1 }); assert.ok(f(3) < f(6) && f(6) < f(7.5) && f(7.5) > .95 && f(9.8) < .2); assert.ok(NY.share(day(2026, 12, 26, 3), 7.5) === 0); }
{ const c = NY.createCount(), said = []; for (let s = 12; s > -1; s -= .1) { const w = c(s); if (w) said.push(w); } assert.equal(said.length, 10); assert.equal(said.at(-1), NY.COUNT[1]); }

// ---- the raft: pulls bring it across, an even hand is better than a hasty one, it stops at the ramp
function cross(gap) { const r = Ferry.createRaft(); let t = 0, n = -9; for (; t < 400; t += .05) { if (gap && t - n >= gap) { r.pull(); n = t; } else if (!t) r.side = 0; if (r.step(.05, 2) === 'land') break; assert.ok(Math.abs(r.x) <= Ferry.END + .01); } return { t, r }; }
{ const alone = cross(0), even = cross(1.3), hasty = cross(.6); assert.ok(alone.t > 45 && alone.t < 80 && even.t > 15 && even.t < 35); assert.equal(even.r.side, 1); assert.equal(even.r.done.good, even.r.done.strokes); assert.ok(hasty.r.done.strokes > 1.6 * even.r.done.strokes, 'hasty pulls are wasted'); }
// ---- the hourglass: sand is neither lost nor made, half a turn, nothing jumps
{
  const area = (a, b) => { let s = 0; for (let i = 0; i < 400; i++) s += Glass.width(a + (b - a) * (i + .5) / 400) * (b - a) / 400; return s; }; let last = 9;
  for (let s = 0; s <= 1; s += .1) { const l = Glass.levels(s), all = area(0, l.top) + area(l.low, Glass.BULB.r); assert.ok(Math.abs(all - area(0, Glass.BULB.r) * .8) < .03, `sand at ${s}`); assert.ok(l.low <= Glass.BULB.r && l.top < Glass.BULB.r); }
  for (let t = 0; t < Glass.TURN; t += 1) { assert.ok(Math.abs(Glass.angle(t + 1) - Glass.angle(t)) < .13); last = Glass.angle(t + 1); } assert.equal(last, Math.PI); assert.ok(Glass.left(day(2027, 1, 1, 0)) === 1 && Math.abs(Glass.left(day(2026, 12, 26)) - 5.5 / 365) < 1e-9);
}
// ---- the sun on the hand: from one strip of the square only, and walking the way that is said leads there
{
  const sun = W.sunPlace(Homi.LAT, Homi.LON, day(2027, 1, 1, 8.2)); let ok = 0; for (let z = -80; z <= 60; z += 2) if (Homi.onHand(60, z, 1.6, sun) === 'ok') ok++; assert.ok(ok >= 1 && ok < 6, `${ok * 2} m wide`);
  const f = sun.az * Math.PI / 180; Object.assign(sun, { alt: 7.6 }); let x = 60, z = 2; for (let i = 0; i < 12 && Homi.onHand(x, z, 1.6, sun) !== 'ok'; i++) { const m = Homi.aside(x, z, sun); x += -Math.cos(f) * -m; z += -Math.sin(f) * -m; } assert.equal(Homi.onHand(x, z, 1.6, sun), 'ok');
  assert.equal(Homi.onHand(60, 2, 1.6, { az: 250, alt: 3 }), '');
}
// ---- a crowd is no parade: nobody on top of another, no line, faces that differ, some who talk to each other
{
  const L = rows(40, [0, 0], 0, { wide: 24 }); assert.equal(L.length, 40); let apart = 9; const near = L.map((p, i) => { const d = Math.min(...L.filter((_, j) => j !== i).map(q => Math.hypot(p.x - q.x, p.z - q.z))); apart = Math.min(apart, d); return d; }); assert.ok(apart > .5, `closest ${apart}`);
  const spread = a => Math.max(...a) - Math.min(...a); assert.ok(spread(near) > .5, 'uneven gaps'); assert.ok(spread(L.map(p => p.z)) > 2, 'several metres deep'); assert.ok(L.filter(p => Math.abs(p.yaw) < .6).length > 22 && L.filter(p => Math.abs(p.yaw) > .8).length > 1, 'most look at the sight, some do not');
}
// ---- drones: every picture uses every drone, stays over the water and keeps the lights apart enough to be flown
for (const n of [1100, 1800, 3000]) for (const k of [...Object.keys(FIGURES), 'n2027']) { const L = figure(k, n); assert.equal(L.length, n, k); assert.ok(L.every(p => p.slice(0, 3).every(v => Math.abs(v) < 90))); }
assert.equal(Drone.snap(['sun'], 2), 'blur'); assert.equal(Drone.snap(['sun'], 9), 'ok'); assert.equal(Drone.snap(['sun'], 99), 'none');
// ---- the mask play: nobody leaves the ring, jumps, or walks through the band
{
  const cast = createCast(), last = {}; for (let t = 0; t < Hahoe.PLAY_SECONDS; t += .05) { const s = pose(cast, t); for (const p of cast) { if (!p.on) { delete last[p.id]; continue; } assert.ok(Math.hypot(p.x, p.z) < 6.2, `${s.id} ${p.id} in the ring`); const l = last[p.id]; if (l && l.s === s.id) assert.ok(Math.hypot(p.x - l.x, p.z - l.z) < .25, `${s.id} ${p.id} jumps at ${s.t.toFixed(1)}`); last[p.id] = { x: p.x, z: p.z, s: s.id }; } }
  assert.ok(Hahoe.call(0).good && Hahoe.call(Hahoe.BAR / 3).good && !Hahoe.call(Hahoe.BAR / 6).good); assert.equal(Hahoe.SCENES.length, 7);
}
// ---- on the real map: things stand on dry free ground, lanterns, raft and drones over water
const { xz } = await import('../public/visit/kit.js'), O = (P, q) => { const [x, z] = xz(P.LAT, P.LON); return [x + q.x, z + q.z]; }, dry = (p, r, what) => { assert.ok(!wet(...p), what + ' in the water'); assert.ok(!inBuilding(...p, r), what + ' in a building'); assert.ok(!onRoad(...p, r), what + ' on a road'); };
dry(xz(Glass.LAT, Glass.LON), 4, 'hourglass'); for (const k of ['BOX', 'DESK', 'STAGE']) dry(O(Ganj, Ganj[k]), 1, 'Ganjeolgot ' + k);
{ const P = await import('../public/visit/east/homigot/place.js'); for (const k of ['POT', 'STAGE']) dry(O(P, P[k]), 2, 'Homigot ' + k); assert.ok(wet(...O(P, P.HAND)), 'the hand in the sea'); }
assert.ok(wet(...O(Drone, Drone.SHOW))); dry(O(Drone, Drone.STAND), .5, 'Gwangalli board'); dry([Hahoe.YARD.x, Hahoe.YARD.z], 4, 'yard of the mask play'); assert.ok(wet(...Hahoe.RIVER.water)); assert.ok(!wet(...Hahoe.RIVER.beach) && !wet(...Hahoe.RIVER.rope) && !wet(...Hahoe.RIVER.cliff));
{ const l = Math.hypot(Hahoe.RIVER.rope[0] - Hahoe.RIVER.cliff[0], Hahoe.RIVER.rope[1] - Hahoe.RIVER.cliff[1]); assert.ok(l > 200 && l < 250, `ropes of ${l} m`); }
for (const [k, s, q] of Jinju.FLOATS) { const [x, z] = Jinju.river(s, q); assert.ok(wet(...O(Jinju, { x, z })), k + ' floats'); }
for (let t = 0; t < 150; t += 5) { const [x, z] = Jinju.drift(30, 70, t, 1); assert.ok(wet(...O(Jinju, { x, z })), 'a small lantern stays on the river'); }

// ---- every module for real: built from the map, played, cleaned up
const RUN = [['hourglass', 2026, 12, 31, 23.9], ['homigot', 2027, 1, 1, .01], ['homigot', 2027, 1, 1, 6.9], ['ganjeolgot', 2027, 1, 1, 5.01], ['ganjeolgot', 2026, 12, 26, 12], ['drones', 2026, 12, 26, 19.02], ['hahoe', 2026, 12, 26, 14.02], ['hahoe', 2026, 10, 31, 18.1], ['jinju', 2026, 10, 9, 20.05], ['jinju', 2026, 12, 26, 12]];
for (const [id, ...at] of RUN) {
  const [, lat, lon, , load] = EAST.find(e => e[0] === id), w = await visit(id, load, lat, lon); w.set(...at); if (id === 'hahoe') w.go(...(at[1] === 12 ? [Hahoe.YARD.x, Hahoe.YARD.z] : Hahoe.RIVER.beach)); w.run(6, 1 / 90);
  assert.ok(w.mesh(), id + ' is built'); assert.ok(w.triangles() <= 20000, `${id} ${w.triangles()} triangles`); assert.ok([...w.shown].filter(o => o.visible).length <= 2, id + ' draws'); assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), id + ' bones'); w.run(30, 1 / 90, .1);
  if (id === 'hourglass') { assert.ok(w.said.some(s => s.includes('반 바퀴')), 'it turns at midnight on the clock'); assert.ok(w.P.programme.row); }
  for (const site of id === 'hahoe' ? [w.P.play, w.P.fire] : [w.P])
    assert.equal(typeof site.act, 'function', id + ' exposes the action handler');
  if (id === 'drones') {
    const [x, z] = O(Drone, Drone.STAND), y = w.K.ground(x, z), c = new ChunkCollider();
    c.extra = w.G.streamer.collider.extra;
    assert.ok(c.hits({ x, y, z }, .15), 'drone programme board');
    assert.ok(Math.abs(c.roofAt(x, z, y, 2) - y - 1.7) < .003);
    assert.ok(!c.hits({ x, y, z: z + .8 }, .3));
    assert.ok(w.go(x, z + .8).offers().some(o => o.label.includes('드론쇼 시간')));
  }
  if (id === 'hourglass' || id === 'drones' || (id === 'ganjeolgot' && at[0] === 2027)) {
    // Reuse the loaded site. Pause just before the shutter, hand contact or last spoonful.
    const { P, K, G } = w;
    let finish, fun = 0;
    K.fun = () => fun++;
    G.npc = { life: { n: { uuid: 'A' } } };
    P.wait = G.hands.do = () => new Promise(resolve => { finish = resolve; });
    if (id === 'hourglass') {
      const c = Math.cos(-.42), s = Math.sin(-.42);
      w.go(...O(Glass, { x: -12.5 * c + 7.5 * s, z: 12.5 * s + 7.5 * c }));
    } else if (id === 'ganjeolgot') {
      w.set(2027, 1, 1, 8).run(.6);
      w.go(...O(Ganj, { x: Ganj.DESK.x, z: Ganj.DESK.z + 3 }));
    } else {
      P.programme.t = Drone.STEP.fly + 1;
      w.run(.05);
      assert.equal(Drone.snap(P.pictures, P.programme.t), 'ok');
    }
    const [icon, key] = id === 'hourglass' ? ['🎀', 'wish'] : id === 'drones' ? ['📷', 'photo'] : ['🥣', 'soup'];
    const press = () => w.offers().find(o => o.icon === icon).run();
    const stale = press();
    G.npc.life.n.uuid = 'B';
    finish(true); await stale;
    assert.deepEqual([fun, K.kept.n?.[key], K.kept.album], [0, undefined, undefined], id);
    const own = press();
    finish(true); await own;
    assert.deepEqual([fun, K.kept.n[key]], [1, 1], id);
    if (id === 'drones') assert.equal(K.kept.album.length, 1);
  }
  w.go(w.pos.x + 3000, w.pos.z).run(1); assert.equal(w.shown.size, 0, id + ' is put away'); assert.equal(w.G.streamer.collider.extra.length, 0); w.P.dispose();
}
// ---- the letter box: a card is written, posted and arrives three days later
{ const [, lat, lon, , load] = EAST.find(e => e[0] === 'ganjeolgot'), w = await visit('ganjeolgot', load, lat, lon), at = q => O(Ganj, q), press = async i => { const o = w.offers().find(o => o.icon === i); assert.ok(o, i); o.run(); await new Promise(r => setTimeout(r, 20)); };
  w.set(2026, 12, 26, 12).run(2); w.go(...at(Ganj.DESK)); await press('✍️'); assert.ok(w.P.card); w.go(...at({ x: Ganj.BOX.x - 1.7, z: Ganj.BOX.z })); await press('📮'); assert.equal(w.P.card, null); assert.equal(w.K.kept.cards, 1); w.set(2026, 12, 29, 12).run(1); w.said.length = 0; await press('📮'); assert.ok(w.said[0].startsWith('📬')); }

// The phone starts at the lighthouse. Each jump must land beside the prop
// without writing, posting or reading anything for the arriving citizen.
{
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const id = 'ganjeolgot', [, lat, lon, , load] = EAST.find(e => e[0] === id);
  const row = THINGS.flatMap(([, rows]) => rows).find(r => r[2]?.some(p => p[1] === id));
  const pin = row[2].find(p => p[1] === id), w = await visit(id, load, lat, lon), { G, P, K } = w;
  let who = 'A';
  G.npc = () => ({ life: { n: { uuid: who } } });
  G.visit = { get: key => key === id ? P : null };
  const move = (x, z) => { G.st.tpFrom = w.pos.clone(); w.go(x, z); return true; };
  G.ensureSearch = async () => ({ visit: r => move(r[3], r[4]) });
  G.teleport = async (x, z, fly, opts) => { move(x, z); opts.onMove(); return true; };
  const start = async citizen => { who = citizen; assert.ok(await goThing(G, row[0], pin)); };
  function action(icon) {
    const a = G.st.activityTrip.select(w.offers().map(o => ({ ...o, placeId: id })));
    assert.equal(a?.icon, icon, a?.label); return a;
  }
  async function approach(label, icon) {
    const jump = action('📍'), target = P.destination(), count = w.acts.length;
    assert.ok(jump.label.includes(label), jump.label);
    dry([jump.x, jump.z], .45, label);
    for (const s of G.streamer.collider.extra) assert.ok(jump.x < s.x0 - .4 || jump.x > s.x1 + .4 || jump.z < s.z0 - .4 || jump.z > s.z1 + .4, label);
    await jump.run(); assert.equal(w.acts.length, count, 'moving is not consent');
    const a = action(icon); assert.ok(a.d + target.r < a.r && a.label.includes(label), 'the whole landing radius is within reach'); return a;
  }
  w.set(2026, 12, 23, 12).run(2);
  await start('A');
  const pen = await approach('소망엽서 쓰기', '✍️');
  assert.equal(P.card, null); await pen.run(); const first = P.card; assert.ok(first);
  await pen.run(); assert.equal(P.card, first, 'a repeated press cannot replace the draft');
  const post = await approach('엽서 넣기', '📮');
  assert.equal(K.kept.cards, undefined);
  const interrupted = post.run(); who = 'B'; await interrupted; await post.run();
  assert.equal(P.card, null); assert.equal(K.kept.cards, undefined, 'a change of body cancels posting');
  await start('B');
  const other = await approach('소망엽서 쓰기', '✍️');
  const writing = other.run(); who = 'A'; await writing; assert.equal(P.card, first);
  await start('B'); assert.equal(P.card, null);
  await (await approach('소망엽서 쓰기', '✍️')).run(); const second = P.card; assert.ok(second);
  K.kept = JSON.parse(JSON.stringify(K.kept));
  await start('A'); assert.equal(P.card, first);
  await (await approach('엽서 넣기', '📮')).run();
  assert.equal(P.card, null); assert.equal(K.kept.cards, 1);
  assert.equal(action('📮').label, '소망우체통 보기', 'posting ends the trip without a loop back to the desk');
  w.set(2026, 12, 24, 12).run(1); await start('B'); assert.equal(P.card, second);
  await (await approach('엽서 넣기', '📮')).run(); assert.equal(K.kept.cards, 2);
  // A second send the next day must not postpone the first delivery.
  await start('A'); await (await approach('소망엽서 쓰기', '✍️')).run();
  const again = P.card; assert.ok(again && again !== first);
  await (await approach('엽서 넣기', '📮')).run();
  assert.ok(!JSON.stringify(K.kept).includes(again), 'only save card numbers');
  K.kept = JSON.parse(JSON.stringify(K.kept));
  w.set(2026, 12, 26, 12).run(1); await start('B');
  assert.ok(action('📍').label.includes('소망엽서 쓰기'), 'no early delivery to a different sender');
  for (const [citizen, d, wish] of [['A', 26, first], ['B', 27, second], ['A', 27, again]]) {
    w.set(2026, 12, d, 12).run(1); await start(citizen);
    const read = await approach('소망우체통 보기', '📮');
    w.said.length = 0; await read.run(); assert.ok(w.said[0].startsWith('📬'));
    assert.ok(w.said[0].includes(wish), 'remember what this person actually wrote');
    await start(citizen); assert.ok(action('📍').label.includes('소망엽서 쓰기'));
  }
  K.kept.sent = P.day.n - 3; // saved by the old letter box
  await (await approach('소망우체통 보기', '📮')).run();
  assert.equal(K.kept.sent, undefined);
  P.dispose();
}

// In lite mode already streamed neighbours can stay at mid detail indefinitely.
// Exercise the real phone pins, counters, prices and first frame on real land cover.
{
  const { THINGS } = await import('../public/ui/things-to-do.js');
  const { arrive } = await import('../public/ui/activity-arrival.js');
  const pins = THINGS.flatMap(([, rows]) => rows.flatMap(([, , dest]) => dest || []));
  const low = JSON.parse(fs.readFileSync('public/data/streamer-shaders.json')).ui.lods.low.nearR;
  const previous = globalThis.__koopLean;
  try {
    for (const [id, lean, price, gear] of [['sail', 1, 30000, 'dinghy'], ['surf', 2, 30000, 'surfboard'], ['horse', 2, 12000, 'horse']]) {
      const [, lat, lon, , load] = EAST.find(([key]) => key === id);
      const [, a, b] = pins.find(([, p, , key]) => (key || p) === id);
      const w = await visit(id, load, typeof a === 'string' ? lat : a, b ?? lon);
      const { P, G, pos } = w, { streamer } = G;
      w.set(2027, 6, 1, 12);
      const { x, z } = pos, tx = Math.floor(x / 500), tz = Math.floor(z / 500);
      const radius = low * (lean === 1 ? .8 : .62);
      let local = true, streamed = true, terrain = true, warm = true;
      streamer.roadsOfChunk = (i, j) => Math.hypot(i * 500 + 250 - x, j * 500 + 250 - z) <= radius &&
        (local || i !== tx || j !== tz) ? [] : null;
      streamer.isChunkLoaded = () => streamed;
      streamer.groundReady = (a, b) => terrain || (x === a && z === b);
      streamer.collider.warmAt = () => warm;
      const trip = arrive(G, id, id, pos);
      const wait = why => { w.run(.7); assert(!P.on && !w.offers().length, id + ' waits for ' + why); };
      globalThis.__koopLean = 0;
      wait('full detail normally');
      globalThis.__koopLean = lean;
      G.st.activityTrip = null;
      wait('a player request');
      G.st.activityTrip = trip;
      pos.x += 25; wait('the correct arrival area'); pos.x = x;
      streamed = false; wait('the surrounding chunks');
      streamed = true; local = false; wait('local roads');
      local = true; terrain = false; wait('terrain');
      terrain = true; warm = false; wait('the collider');
      warm = true;
      w.run(3);
      let choices;
      G.interact = { show(title, text, rows) { choices = rows; } };
      const offer = trip.select(w.offers()), fee = price.toLocaleString('en-US');
      assert(offer?.quick, id + ' offers a start');
      if (id === 'horse') {
        await offer.run();
        assert.equal(w.won, 1e6, 'opening the course menu is free');
        assert.equal(choices.length, 2);
        await choices.find(([label]) => label.includes(fee))[2]();
      } else {
        assert(offer.label.includes(fee));
        await offer.run();
      }
      assert.equal(w.won, 1e6 - price);
      assert.equal(G.st.seat?.doing.gear.is, gear);
      assert(G.st.seat(.05), id + ' can start the ride');
      P.dispose();
    }
  } finally {
    if (previous === undefined) delete globalThis.__koopLean;
    else globalThis.__koopLean = previous;
  }
}

const files = ['', ...fs.readdirSync('public/visit/east', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name + '/')].flatMap(d => fs.readdirSync('public/visit/east/' + d).filter(f => f.endsWith('.js')).map(f => 'public/visit/east/' + d + f));
for (const f of files) assert.ok(!/[\u2013\u2014\u00b7]/.test(fs.readFileSync(f, 'utf8')), f);
console.log(`visit-east ok: ${EAST.length} sights, ${files.length} files, ${RUN.length} days played`);
