// A picnic in the Han River parks: rules (public/sights/picnic-core.js), shapes and a whole afternoon played without a browser
// (public/sights/picnic.js). Run: node tests/sights-picnic.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import * as R from '../public/sights/picnic-core.js';
import { shapes, create } from '../public/sights/picnic.js';

const json = f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8')), O = json('../chunks/manifest.json').origin;
const xz = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz], { sin, cos, hypot, PI } = Math;
{ // seasons and hours: the city's rule for shade tents, mats all year
  assert.equal(R.tentNow(12, 2026, 14), 'season'); assert.equal(R.tentNow(2, 2027, 14), 'season'); assert.equal(R.tentNow(3, 2027, 9), ''); assert.equal(R.tentNow(5, 2027, 19), 'hours'); assert.equal(R.tentNow(7, 2027, 19.5), ''); assert.equal(R.tentNow(7, 2027, 20), 'hours'); assert.equal(R.tentNow(10, 2026, 21), ''); assert.equal(R.tentNow(10, 2027, 21), 'hours');
  assert.equal(R.second(1), 'warm'); assert.equal(R.second(4), 'tent'); assert.ok(R.rentOpen(10) && !R.rentOpen(9.9) && !R.rentOpen(21.5));
  assert.equal(R.orderStop('jjajang', 12), ''); assert.equal(R.orderStop('jjajang', 22), 'closed'); assert.equal(R.orderStop('chicken', 14, 'storm'), 'storm'); assert.equal(R.drinkFor(17), 'cola'); assert.equal(R.drinkFor(30), 'beer');
  for (const d of [0, 300, 900]) for (const r of [0, 1]) assert.ok(R.eta(d, r) >= 55 && R.eta(d, r) <= 120);
  assert.ok(Math.abs(R.sunsetAt(358) - 17.32) < .06 && Math.abs(R.sunsetAt(172) - 19.94) < .06); assert.ok(R.atSunset(17.2, 358) && !R.atSunset(16, 358));
  const m = R.createMeal('chicken'), said = []; while (m.left) said.push(m.bite()); assert.equal(said.filter(s => s === 'half').length, 1); assert.equal(said.at(-1), 'done'); assert.equal(m.bite(), null);
  const mat = { x: 0, z: 0 }, zone = { x: 800, z: 0 }; assert.ok(!R.leftBehind({ x: 0, z: 149 }, mat) && R.leftBehind({ x: 0, z: 151 }, mat)); assert.ok(R.leftBehind({ x: 400, z: 0 }, mat) && !R.leftBehind({ x: 400, z: 100 }, mat, zone) && R.leftBehind({ x: 1000, z: 0 }, mat, zone));
}
{ // the kite: with wind and care it stays, with neither it comes down; the line stays within its length
  const go = (wind, run, care) => { const F = R.createFlight({}, () => .4); F.launch(0); let t = 0, best = 0; for (; t < 90; t += .05) { const f = F.f, side = care ? Math.sign(Math.abs(f.off) > .06 ? f.off : 0) : 0; if (care && F.dip) F.pull(t * 1000); if (F.step(.05, t * 1000, wind, run, side) === 'fall') break; assert.ok(F.f.line >= R.LINE[0] && F.f.line <= R.LINE[1]); best = Math.max(best, F.f.line); } return { t, best }; };
  const good = go(3.6, 0, true), lazy = go(3.6, 0, false), calm = go(.8, 0, true), run = go(.8, 4, true); assert.ok(good.t > 89 && good.best > 60, JSON.stringify(good)); assert.ok(lazy.t < 40); assert.ok(calm.t < 20); assert.ok(run.t > 40, 'running lifts it in a calm');
  assert.equal(R.kiteStop(21, 3), 'night'); assert.equal(R.kiteStop(12, 3, { mode: 'rain' }), 'rain'); assert.equal(R.kiteStop(12, 14), 'storm'); assert.equal(R.kiteStop(12, 3), '');
}
{ // shapes: whole numbers, stable, in budget with everything out at once; both sides of the tent open; nothing hides under the mat
  const S = f => { const s = sculpt(); f(s); const t = s.tris, d = s.done(); assert.ok(d.p.every(Number.isFinite)); return { t, p: d.p }; }, flat = () => 0;
  const t = { mat: S(s => shapes.matShape(s, flat)), gear: S(s => { shapes.table(s, 0, .54, .045); shapes.tent(s, flat); }), warm: S(s => { shapes.table(s, 0, .54, .045); shapes.quilt(s, 0, true); }), rack: S(s => shapes.rack(s, flat, true)), moto: S(s => shapes.scooter(s, true)), board: S(shapes.board), bag: S(shapes.bag), kite: S(shapes.kiteShape) };
  const food = Math.max(...Object.keys(R.FOOD).map(k => Math.max(...[1, .5, 0].map(q => S(s => shapes.meal(s, k, q, 'beer', .045)).t)))), all = t.mat.t + Math.max(t.gear.t, t.warm.t) + food + t.rack.t + t.moto.t + t.board.t + t.bag.t; assert.ok(all < 8000, `${all} triangles`); assert.ok(t.kite.t < 900);
  assert.deepEqual(S(s => shapes.tent(s, flat)).p, S(s => shapes.tent(s, flat)).p); let blocked = 0; for (let i = 0; i < t.gear.p.length; i += 3) if (Math.abs(t.gear.p[i]) < .45 && Math.abs(t.gear.p[i + 2]) > .8 && t.gear.p[i + 1] > .1 && t.gear.p[i + 1] < .62) blocked++; assert.equal(blocked, 0, 'the doors are open');
  console.log(`[PASS] at most ${all} triangles with everything out, kite ${t.kite.t}`);
}

// ---- a game small enough for node: flat ground, a clock, a wallet
const bus = new EventTarget(); Object.assign(globalThis, { addEventListener: bus.addEventListener.bind(bus), removeEventListener: bus.removeEventListener.bind(bus), dispatchEvent: bus.dispatchEvent.bind(bus), requestAnimationFrame: () => 0 }); globalThis.CustomEvent ||= class extends Event { constructor(n, o) { super(n); this.detail = o.detail; } };
const bag = new Map(); Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v), removeItem: k => bag.delete(k) } });
// querySelector must give something: without the answers' box the card of god/visit.js stops half way
const node = () => ({ style: { setProperty() {} }, classList: { add() {}, remove() {} }, dataset: {}, setAttribute() {}, appendChild() {}, append() {}, remove() {}, addEventListener() {}, querySelector: node, querySelectorAll: () => [], isConnected: true });
globalThis.document = { ...node(), baseURI: new URL('../public/', import.meta.url).href, getElementById: () => null, createElement: node, head: node(), body: node(), documentElement: node() };
globalThis.fetch = async u => ({ json: async () => JSON.parse(readFileSync(new URL(u), 'utf8')) });
let hour = 14, won = 100000, month = 5, said = [], acts = [], open = true, meshes = 0; const acted = e => acts.push(e.detail); addEventListener('koop:act', acted);
const st = { pos: { x: 0, y: 5, z: 0 }, yaw: 0, camYaw: 0, camPitch: 0, camDist: 5, walkPhase: 0, mode: 'walk', seat: null, doing: null }, hands = { busy: false, carry() {}, react() {}, look() {}, do: async () => true };
const game = globalThis.__game = { st, hands, keys: new Set(), velVec: null, heightAt: () => 5, coverAt: () => 1, npc: { guests: [], life: { n: { age: 30 } } }, weather: { mode: 'clear', liveData: { windSpeedMs: 3.6, windDirDeg: 270 } }, env: {}, streamer: { collider: { hits: () => !open, kindAt: () => 0 }, roadWaysAround: () => [{ w: 4, pts: [[-1e5, way], [1e5, way]] }] }, ensureQuests: async () => ({ addWon: n => (won += n, true), stats: () => ({ won }) }) };
var way = 1e7; game.streamer.roadWaysAround = () => [{ w: 4, pts: [[-1e5, way], [1e5, way]] }];
const T = { Euler: class { set() {} } }, saved = {}, ctx = { G: () => game, scene: { add() { meshes++; } }, xz, tr: (s, o) => (o ? s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m) : s), sculpt, THREE: T, get P() { return st.pos; }, st, say: (s, o) => said.push(ctx.tr(s, o)), cue() {}, save: id => saved[id] ||= {}, keep() {}, async pay(n) { if (won < n) { said.push('poor'); return false; } won -= n; return true; }, async xp() {}, get hour() { return hour; }, get month() { return month; }, get foot() { return !st.seat; },
  mesh(shape) { const d = shape.done(), at = a => ({ array: a, addUpdateRange() {} }); return { position: { set() {} }, geometry: { attributes: { position: at(d.p), normal: at(d.v) }, dispose() {} }, removeFromParent() { meshes--; } }; } };
const real = Date.now, wait = (ms = 0) => new Promise(r => setTimeout(r, ms)); Date.now = () => Date.UTC(2027, month - 1, 15, 5); let ms = 0; const pnow = performance.now.bind(performance); performance.now = () => pnow() + ms;
const m = await create(ctx), D = m.debug, cands = () => { const o = []; m.near(st.pos.x, st.pos.z, o); return o; }, run = async re => { ms += 2000; const c = cands().find(c => re.test(c.label)); assert.ok(c, `no ${re} in ${cands().map(c => c.label)} / ${said.at(-1)}`); c.run(); await wait(); }, press = async n => { await wait(25); const e = new Event('keydown', { cancelable: true }); e.code = 'Digit' + n; e.preventDefault = () => {}; dispatchEvent(e); await wait(5); }, play = s => { for (let t = 0; t < s && m.tick; t += .05) { ms += 50; m.tick(.05, st.pos); } }, go = (x, z) => { st.pos.x = x; st.pos.z = z; }, frame = () => st.seat?.(.016);
assert.equal(m.tick, undefined, 'idle: no work per frame'); assert.ok(D.SHOPS.length >= 11 && D.ZONES.length >= 11);
// Use the actual activity selector. A successful app rental at the Yeouido
// lawn must not send the next press straight back to the returns counter.
{
  const { arrive } = await import('../public/ui/activity-arrival.js');
  go(...xz(37.529120, 126.933379)); D.look();
  const trip = arrive(game, 'picnic', '여의도', st.pos);
  ctx.arrival = id => id === trip.id && trip.close() ? trip : null;
  game.scene = { userData: { sights: { destination: () => m.destination() } } };
  game.teleport = () => assert.fail('the lawn is underfoot');
  const rent = trip.select(cands());
  assert.match(rent.label, /22,000.*10,000/);
  await rent.run(); ms += 2000; D.look();
  assert.equal(won, 100000 - R.SETS.table.won - R.DEPOSIT);
  open = false; st.yaw = 1;
  assert.equal(trip.select(cands()), undefined, 'walk to a clear patch without a return detour');
  open = true; st.yaw = 0;
  const spread = trip.select(cands());
  assert.match(spread?.label ?? '', /펴기/);
  await spread.run(); play(3);
  const { x, z } = D.set.at;
  go(x, z); assert.match(trip.select(cands()).label, /앉기/);
  go(x, z - 1.25); await run(/정리하기/);
  assert.match(m.destination().label, /반납/);
  go(D.shop.rx, D.shop.rz); await trip.select(cands()).run();
  assert.equal(won, 100000 - R.SETS.table.won);
  assert.equal(D.set, null);
  // A second trip goes past the 24 m arrival area. An obstructed
  // lawn and the time it takes to unroll a mat both have no target.
  const balance = won, counter = D.shop;
  const guide = arrive(game, 'picnic', '여의도', st.pos);
  ctx.arrival = id => id === guide.id && guide.close() ? guide : null;
  await guide.select(cands()).run();
  ms += 2000;
  const scan = () => st.activityTrip?.select(cands());
  go(...xz(37.529120, 126.933379));
  go(st.pos.x, st.pos.z + 112); D.look();
  st.yaw = .3;
  open = false;
  assert.equal(scan(), undefined);
  assert.equal(st.activityTrip === guide, true, 'keep the rental while looking for grass');
  open = true; st.yaw = 0;
  await scan().run();
  scan(); play(3);
  const spot = D.set.at;
  go(spot.x, spot.z);
  assert.match(scan()?.label ?? '', /앉기/);
  go(spot.x - sin(spot.yaw) * 1.25, spot.z - cos(spot.yaw) * 1.25);
  await run(/정리하기/);
  const rack = { x: counter.rx, z: counter.rz, kind: 'pin' };
  const walk = scan();
  assert.equal(walk?.label, '반납하러 가기', 'offer the refund route before another spread');
  const packed = { x: st.pos.x, z: st.pos.z };
  go(packed.x, packed.z + .99);
  assert.equal(scan()?.label, walk.label);
  go(packed.x, packed.z + 1.01);
  assert.equal(scan(), undefined);
  assert.ok(cands().some(c => /펴기/.test(c.label)), 'choose another patch instead');
  for (const d of [50, 40, 125]) {
    go(counter.x, counter.z + d); D.look();
    assert.equal(scan(), undefined, 'the route does not buy, jump or return remotely');
    assert.deepEqual(guide.waypoint, rack, 'guide to the actual rack even when it is out of view');
  }
  assert.equal(won, balance - R.SETS.table.won - R.DEPOSIT);
  await walk.run(); // stale, cannot move the player once they have walked away
  go(packed.x, packed.z); D.look();
  assert.equal(D.shop, null, 'the rental rack is outside its drawing range');
  for (const fail of [async () => false, async () => { throw Error('ground'); }]) {
    game.teleport = fail;
    await scan().run();
    assert.equal(scan()?.label, walk.label, 'a refused move at the mat leaves a retry');
    assert.deepEqual(guide.waypoint, rack);
    assert.equal(won, balance - R.SETS.table.won - R.DEPOSIT);
  }
  let trips = 0;
  game.teleport = async (x, z, prepared, { onMove }) => {
    ++trips; st.tpFrom = [st.pos.x, st.pos.z]; go(x, z); onMove(); return true;
  };
  const shortcut = scan();
  await Promise.all([shortcut.run(), shortcut.run()]);
  assert.equal(trips, 1);
  assert.deepEqual([st.pos.x, st.pos.z], [rack.x, rack.z]);
  assert.equal(won, balance - R.SETS.table.won - R.DEPOSIT, 'the jump cannot refund');
  const back = scan();
  assert.match(back?.label ?? '', /반납/, 'the first scan at the rack, before the next shop poll');
  await back.run(); await back.run(); scan();
  assert.equal(won, balance - R.SETS.table.won, 'refund only once');
  assert.equal(st.activityTrip, null, 'release the marker after returning the mat');
  delete st.activityTrip; delete ctx.arrival; delete game.scene; delete game.teleport;
  go(0, 0); D.look();
}
const shop = D.SHOPS[0]; go(shop.x + 3, shop.z); D.look(); assert.equal(meshes, 1); go(shop.rx, shop.rz);
won = 100; await run(/빌리기/); await press(2); assert.equal(D.set, null); assert.equal(said.at(-1), 'poor'); // pay refused: nothing handed out
won = 100000; await run(/빌리기/); await press(2); assert.equal(D.set?.kind, 'tent'); assert.equal(D.hold, 'set'); assert.equal(won, 100000 - R.SETS.tent.won - R.DEPOSIT);
{ // nothing on a way, in water or in a wall
  let spot = null; const L = R.lawns(json('han-parks.json').parks, xz); for (let r = 20; r < 120 && !spot; r += 5) for (let a = 0; a < 6.2 && !spot; a += .4) { const x = shop.x + sin(a) * r, z = shop.z + cos(a) * r; if ([0, 2, -2].every(e => R.lawnAt(L, x + e, z + e))) spot = [x, z]; } assert.ok(spot, 'a lawn near the shop'); go(...spot);
  way = spot[1] + 1.7; assert.ok(!cands().some(c => /펴기/.test(c.label)), 'not on a path'); way = 1e7; st.yaw = .01; open = false; assert.ok(!cands().some(c => /펴기/.test(c.label)), 'not in a wall'); open = true; st.yaw = 0;
}
await run(/펴기/); assert.ok(m.tick); play(2.5); assert.equal(m.tick, undefined, 'laid: idle again'); assert.equal(meshes, 1, 'one mesh'); assert.ok(bag.get('koop.picnic'));
const A = { ...D.set.at }; go(A.x, A.z); await run(/앉기/); for (let i = 0; i < 60; i++) frame(); assert.equal(D.pose, 'sit'); assert.ok(hypot(st.pos.x - A.x, st.pos.z - A.z) < .5);
const before = won; await run(/배달 시키기/); await press(1); assert.equal(D.order?.kind, 'chicken'); assert.equal(won, before - R.FOOD.chicken.won); const wait1 = D.order.t; assert.ok(wait1 <= 120);
D.look(); play(wait1 + 9); assert.equal(D.order.phase, 'wait'); assert.equal(meshes, 1); game.keys.add('KeyW'); frame(); game.keys.clear(); assert.equal(st.seat, null, 'any step stands up');
const o = D.order; go(o.bx, o.bz); D.look(); assert.ok(D.set, 'the way to the zone does not cost the mat'); await run(/받기/); assert.equal(D.hold, 'bag'); play(14); assert.equal(D.order, null); assert.equal(game.npc.guests.length, 0); D.look(); assert.ok(D.set, 'nor does the way back');
go(A.x, A.z); await run(/차리기/); assert.equal(D.set.food.meal.left, 7); await run(/앉기/); for (let i = 0; i < 7; i++) { await run(/한 입/); play(4.6); } assert.equal(D.set.food.meal.left, 0); assert.deepEqual(acts.filter(a => a.fx === 'eat').map(a => a.w ?? 1), [.5, 1]);
await run(/누워/); for (let i = 0; i < 60; i++) frame(); assert.equal(D.pose, 'lie'); await run(/일어나/); hour = 19.2; D.look(); assert.ok(D.set.shut, 'the tent comes down at its hour'); hour = 14;
game.keys.add('KeyS'); for (let i = 0; i < 40; i++) frame(); game.keys.clear(); assert.equal(st.seat, null);
await run(/앉기/); go(A.x + 60, A.z); frame(); assert.equal(st.seat, null, 'a jump elsewhere is not pulled back');
go(A.x - sin(A.yaw) * 1.25, A.z - cos(A.yaw) * 1.25); await run(/정리/); assert.ok(D.set.waste); assert.equal(D.hold, 'set'); go(shop.rx, shop.rz); D.look(); const w0 = won; await run(/반납/); await wait(5); assert.equal(won, w0 + R.DEPOSIT); assert.equal(D.set, null); assert.ok(!bag.get('koop.picnic'));
await run(/빌리기/); await press(1); go(A.x, A.z); st.yaw = 0; await run(/펴기/); play(3); go(A.x + 900, A.z); const w1 = won; D.look(); assert.equal(D.set, null, 'left behind: cleared'); assert.equal(won, w1); assert.equal(meshes, 0);
go(shop.x + 3, shop.z); D.look(); go(shop.rx, shop.rz); month = 12; assert.ok(!saved.picnic.kite); await run(/빌리기/); await press(3); assert.ok(saved.picnic.kite); go(A.x, A.z); await run(/연날리기/); assert.ok(D.flight.mesh); assert.equal(meshes, 2 - (D.shop ? 0 : 1)); for (let i = 0; i < 80; i++) { play(.5); const f = D.flight.f.f; if (!f) break; game.keys.clear(); if (Math.abs(f.off) > .06) game.keys.add(f.off > 0 ? 'KeyD' : 'KeyA'); cands().find(c => /당기기/.test(c.label))?.run(); } game.keys.clear(); assert.ok(D.flight.mesh, 'care keeps it up for 40 s'); while (!/거두기/.test(cands()[0].label)) { cands()[0].run(); play(1.5); } await run(/거두기/); assert.ok(!D.flight.mesh && saved.picnic.kiteT >= 40, JSON.stringify(saved.picnic)); await run(/연날리기/); play(60); assert.ok(!D.flight.mesh, 'without care it comes down'); assert.equal(m.tick, undefined);
await wait(); m.leave(); assert.equal(meshes, 0, 'leave() takes everything away'); assert.equal(m.tick, undefined); assert.equal(st.seat, null); m.dispose(); Date.now = real;
console.log('[PASS] rent, spread, sit, order, fetch, eat, lie, tidy up, give back, lose, kite'); process.exit(0);
