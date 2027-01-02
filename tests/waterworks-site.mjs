// A visit to a dam and to a weir from arrival to departure, with the real kit, mesh and collision registry on a made up valley: it waits for the roads, builds once,
// opens its gates in a summer storm after the warning, answers the E key, notices finer ground, and leaves nothing behind.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { lonLatXZ } from '../scripts/lib/waterworks.mjs';
import { makeKit } from '../public/visit/kit.js';
import { createAxis } from '../public/waterworks/axis.js';
import { NOTICE, SIREN } from '../public/waterworks/rules.js';
import { open } from '../public/waterworks/site.js';
import { walkSites } from '../public/waterworks/field-walk.js';
import { booths } from '../public/waterworks/stamps.js';
import { valley } from './lib/waterworks-valley.mjs';

const RealDate = Date;
let now = RealDate.UTC(2026, 6, 20, 3); // noon in Korea in the rainy season
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
globalThis.fetch = async url => new Response(readFileSync(new URL(url)));
globalThis.__god = { s: {}, sv() {} };
const pen = new Proxy({}, { get: (_, k) => (k === 'canvas' ? null : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen }) };

const OTHER = { pts: new Float32Array([0, 0, 1, 0, 1, 1]), x0: 0, z0: 0, x1: 1, z1: 1, top: 1 };
const works = f => JSON.parse(readFileSync(`public/data/waterworks/${f}.json`, 'utf8')).works;
async function stage(file, id) {
  const work = works(file).find(w => w.id === id);
  const axis = createAxis(work, lonLatXZ.xz);
  const land = valley(work, axis);
  const scene = new THREE.Scene();
  const said = [];
  const env = { roads: null, up: 0 };
  const collider = new ChunkCollider(); // the real one: a method that it lacks must fail here too
  collider.addExtra([OTHER]);
  const [x, z] = axis.world(-5, 4);
  globalThis.__game = {
    st: { pos: new THREE.Vector3(x, land.H(x, z), z), mode: 'walk' },
    heightAt: (a, b) => land.H(a, b) + env.up, coverAt: land.cover, weather: { mode: 'clear' }, clockH: () => 14,
    streamer: { roadsOfChunk: () => env.roads, collider, mats: { road: { emissive: new THREE.Color(0) } } },
    toast: s => said.push(s), env: { quality: 'high' }, ensureQuests: async () => ({ addXp() {} }),
  };
  const K = makeKit({ THREE, scene, place: { id: 'work-' + id } });
  const it = await open(file, id).create(K);
  const run = (seconds, dt = .1) => { for (let i = 0; i < seconds / dt; i++) it.step(dt); };
  const settle = () => { for (let i = 0; i < 4000 && !it.made; i++) it.step(.1); assert(it.made, `${id} is built`); };
  const offers = spot => { const out = []; it.near(axis.mid[0] + spot.x, axis.mid[1] + spot.z, out); return out; };
  return { work, axis, scene, said, env, collider, K, it, run, settle, offers };
}

{
  const s = await stage('dams', 'chungju');
  s.run(3);
  assert.equal(s.it.made, null, 'nothing before the roads are in');
  assert.equal(s.it.destination(), null);
  s.env.roads = [];
  s.settle();
  assert.equal(s.scene.children.length, 2, 'two draw calls');
  assert(s.collider.extra.length > 5 && s.collider.solids.list.length > 5, 'walls to stop at and a crest to walk on');
  const top = s.collider.solids.top(...s.axis.world(s.axis.L / 2, 0), s.it.made.fit.crest + .5);
  assert(Math.abs(top - s.it.made.fit.crest) < .1, `one stands on the crest: ${top}`);
  s.run(30);
  assert.equal(s.said.length, 0);
  assert.equal(s.it.release.share, 0);

  // the board: first what happens now, then figure after figure, round and round
  const goal = s.it.destination(), out = [];
  s.it.near(goal.x, goal.z, out);
  assert(out.some(o => o.label === goal.label && o.d > .9 && o.d + goal.r <= o.r + 1e-6));
  const board = s.offers(s.it.made.sign).find(o => o.icon === '📋');
  board.run();
  assert(/MW/.test(s.said.at(-1)), s.said.at(-1));
  board.run();
  assert(/97.5 m/.test(s.said.at(-1)) && /447 m/.test(s.said.at(-1)), s.said.at(-1));
  const stamp = s.offers(s.it.made.stamp).find(o => o.icon === '🚲');
  stamp.run();
  assert.equal(globalThis.__god.s.visit['bike-route'].stamps?.chungju, undefined, 'too far from the booth');
  const { pos } = globalThis.__game.st, was = pos.clone();
  pos.set(stamp.x, globalThis.__game.heightAt(stamp.x, stamp.z), stamp.z);
  stamp.run();
  pos.copy(was);
  assert.equal(globalThis.__god.s.visit['bike-route'].stamps.chungju, '2026-07-20');

  // a storm in the season: some day within a week the operator opens
  s.said.length = 0;
  globalThis.__game.weather.mode = 'storm';
  for (let i = 0; i < 7 && s.it.release.state === 'shut'; i++) { now += 864e5; s.run(1); }
  s.run(NOTICE + SIREN + 40);
  assert.deepEqual(s.said.map(t => [...t][0]), ['📢', '🚨', '🌊']);
  assert(s.it.release.share > .15, 'gates stand open');
  board.run();
  s.said.length = 0;
  for (let i = 0; i < 40 && !/초당/.test(s.said.at(-1) || ''); i++) board.run();
  assert(/초당 약 [1-9]/.test(s.said.at(-1)), 'the board tells the discharge');
  globalThis.__game.weather.mode = 'clear';
  s.run(60);
  assert.equal(s.it.release.share, 0);

  // finer ground: the same work once more, not twice
  const before = s.it.made;
  const walls = s.collider.extra.length;
  s.env.up = 3;
  for (let i = 0; i < 4000 && s.it.made === before; i++) s.it.step(.1);
  assert.notEqual(s.it.made, before, 'built again on the new ground');
  assert.equal(s.scene.children.length, 2);
  assert(Math.abs(s.collider.extra.length - walls) < 6, 'the old walls are gone');

  s.it.dispose();
  s.K.clear();
  assert.equal(s.scene.children.length, 0);
  assert.deepEqual(s.collider.extra, [OTHER], 'only what belongs to others is left');
  assert.equal(s.collider.solids.list.length, 0);
}
{
  // leaving while it is still being built
  const s = await stage('dams', 'andong');
  s.env.roads = [];
  s.it.step(.6);
  s.it.dispose();
  assert.equal(s.scene.children.length, 0);
}
{
  const s = await stage('weirs', 'sejong');
  s.env.roads = [];
  s.settle();
  s.run(40);
  assert(s.it.release.share > .9, 'the gates of the Sejong weir lie down');
  assert.equal(s.said.length, 0, 'and nobody warns of what has been so for years');
  s.it.dispose();
}
{
  // a dam whose model stands already gets water, a board and a warning, and no second body
  const s = await stage('dams', 'soyanggang');
  s.env.roads = [];
  s.settle();
  assert(s.it.made.corners < 2000, `${s.it.made.corners} corners`);
  assert.equal(s.it.made.plan.ways.length, 0);
  s.it.dispose();
}
{
  const s = await stage('weirs', 'ipo');
  const it = booths('tangeumdae').create(s.K);
  const [x, z] = lonLatXZ.xz(36.989312, 127.903374);
  const out = [];
  it.near(x + 1, z, out);
  it.near(x + 9, z, out);
  assert.equal(out.length, 1);
}
{
  // The activity list first points at the notice board. At the booth next
  // door, the stamp (and a return visit to see it) must beat a jump back.
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const { PLACES } = await import('../public/visit/places.js');
  const id = 'work-andong', s = await stage('dams', 'andong');
  Object.assign(s.K.place, PLACES.find(p => p.id === id));
  s.env.roads = [];
  s.settle();
  const row = THINGS.flatMap(([, games]) => games).find(([, , pins]) => pins?.some(([, place]) => place === id));
  const pin = row[2].find(([, place]) => place === id);
  const g = globalThis.__game, { pos } = g.st, { stamp } = s.it.made;
  const firstDay = s.K.kst().toISOString().slice(0, 10), xp = [];
  let saved;
  const effects = [];
  g.life = { act: key => effects.push(key) };
  globalThis.__god = { s: {}, sv() { saved = JSON.stringify(this.s); } };
  g.visit = { get: key => key === id ? s.it : null };
  g.map = {}; // the water game also offers to mark its observation site
  g.ensureQuests = async () => ({ addXp: n => xp.push(n) });
  g.teleport = async (x, z, _, opts) => {
    g.st.tpFrom = [pos.x, pos.z];
    pos.set(x, g.heightAt(x, z), z);
    opts?.onMove?.();
    return true;
  };
  g.ensureSearch = async () => ({ visit: p => g.teleport(p[3], p[4]) });
  function prompt() {
    const out = [];
    s.it.near(pos.x, pos.z, out);
    for (const item of out) item.placeId = id;
    out.sort((a, b) => (a.low || 0) - (b.low || 0) || a.d - b.d);
    return g.st.activityTrip.select(out) ?? out[0];
  }
  for (const label of ['자전거길 인증 도장 찍기', '자전거길 도장 보기']) {
    assert(await goThing(g, row[0], pin));
    const move = prompt();
    assert.equal(move.icon, '📍');
    await move.run();
    const board = prompt();
    assert.equal(board.icon, '📋');
    assert.equal(g.st.activityTrip.waypoint, null);
    board.run();
    const at = pos.clone();
    assert.equal(prompt().icon, '📋', 'keep cycling through the board');
    const next = g.st.activityTrip.waypoint;
    assert.ok(next && next.kind === 'pin', 'show the nearby stamp booth after reading');
    // A wrong turn offers the booth, not a trip back to the board.
    pos.x += 5 * Math.sign(at.x - next.x || 1);
    const link = prompt();
    assert.equal(link.label, '자전거길 인증센터로');
    assert.equal(link.x, next.x);
    assert.equal(link.z, next.z);
    pos.copy(at);
    pos.x = s.axis.mid[0] + stamp.x + Math.sin(stamp.yaw);
    pos.z = s.axis.mid[1] + stamp.z + Math.cos(stamp.yaw);
    const booth = pos.clone(), button = prompt();
    assert.equal(button.label, label);
    pos.copy(at);
    button.run();
    assert.equal(prompt().icon, '📋');
    pos.copy(booth);
    assert.equal(prompt().label, label, 'an old press away from the booth does nothing');
    assert.ok(Math.hypot(pos.x - next.x, pos.z - next.z) < .01);
    assert.equal(g.st.activityTrip.waypoint, null);
    if (xp.length) {
      // Take the shortcut on the second visit. It only moves the visitor.
      pos.x += 7;
      await prompt().run();
      assert.ok(Math.hypot(pos.x - next.x, pos.z - next.z) < .01);
      assert.equal(prompt().label, label);
    }
    prompt().run();
    await new Promise(resolve => setImmediate(resolve));
    globalThis.__god.s = JSON.parse(saved);
    assert.equal(globalThis.__god.s.visit['bike-route'].stamps.andong, firstDay);
    assert.deepEqual(xp, [30]);
    assert.deepEqual(effects, ['fun'], 'checking an old stamp does not award another activity');
    now += 864e5;
  }
  s.it.dispose();
  s.K.clear();
}
// Walk from the real board, save at each turn and come back in another session.
{
  const dams = works('dams');
  assert.deepEqual(walkSites(dams).map(w => w.id).sort(), ['chungju', 'goesan', 'hoengseong', 'hwacheon', 'uiam']);
  assert.deepEqual(walkSites(dams.map(w => ({ ...w, limit: undefined }))), []);
  const xp = [];
  let saved;
  globalThis.__god = { s: {}, sv() { saved = JSON.stringify(this.s); } };
  const visit = async (id, sky) => {
    const s = await stage('dams', id);
    s.env.roads = [];
    s.settle();
    const sign = s.it.made.sign;
    assert(sign, id);
    const g = s.K.G();
    g.weather.mode = sky;
    g.ensureQuests = async () => ({ addXp: n => xp.push(n) });
    const move = d => {
      g.st.pos.x = s.axis.mid[0] + sign.x + d;
      g.st.pos.z = s.axis.mid[1] + sign.z;
      s.run(.7);
    };
    move(0);
    const read = () => {
      s.offers(sign).find(o => o.icon === '📋').run();
      return s.said.at(-1);
    };
    const levels = () => {
      for (let i = 0; i < 20; i++) {
        const text = read();
        if (text.includes('홍수기 제한수위')) return text;
      }
      assert.fail(id);
    };
    const leave = () => { s.it.dispose(); s.K.clear(); globalThis.__god.s = JSON.parse(saved); };
    const collect = async () => {
      const board = s.offers(sign).find(o => o.icon === '📋');
      await Promise.all([board.run(), board.run()]);
      return s.said.at(-1);
    };
    return { g, move, read, levels, leave, collect, said: s.said };
  };

  let s = await visit('hoengseong', 'clear');
  assert.match(s.levels(), /178.2 m.*1.8 m.*12 m/);
  s.levels();
  assert.deepEqual(xp, [], 'reading without walking gives nothing');
  s.leave();
  s = await visit('hoengseong', 'rain');
  assert.match(s.levels(), /12 m/, 'resume the original distance');
  s.move(14);
  s.move(0);
  s.g.st.mode = 'drive';
  for (let i = 1; i <= 13; i++) s.move(i);
  s.g.st.mode = 'walk';
  s.g.st.bike = true;
  for (let i = 13; i >= 0; i--) s.move(i);
  s.g.st.bike = false;
  s.move(0);
  assert.equal(JSON.parse(saved).visit.damWalks.hoengseong.back, undefined, 'no jump, driving or cycling');
  s.move(2);
  s.move(4);
  s.leave();
  s = await visit('hoengseong', 'rain');
  assert.match(s.levels(), /걷기 8 m/);
  for (const d of [2, 4, 2, 4]) s.move(d);
  assert.equal(JSON.parse(saved).visit.damWalks.hoengseong.second, .5);
  s.leave();
  s = await visit('hoengseong', 'clear');
  const ensure = s.g.ensureQuests;
  s.g.ensureQuests = async () => { throw Error('offline'); };
  assert.equal(await s.collect(), '다시 시도');
  assert(!JSON.parse(saved).visit.damWalks.hoengseong.done);
  s.g.ensureQuests = ensure;
  assert.match(await s.collect(), /0 → 비.*1.8 m.*1\/5.*화천댐.*6 m/);
  s.g.weather.mode = 'storm';
  s.levels();
  assert.match(s.said.at(-2), /지금 강수.*폭우/);
  assert.deepEqual(xp, [5]);
  s.leave();

  for (const [id, sky, metres] of [['goesan', 'storm', 6], ['uiam', 'clear', 12],
    ['chungju', 'rain', 9], ['hwacheon', 'storm', 6]]) {
    const v = await visit(id, sky);
    assert(v.levels().includes(`걷기 ${metres} m`));
    for (let d = 1; d <= metres; d++) v.move(d);
    for (let d = metres; d >= 0; d--) v.move(d);
    const result = await v.collect();
    assert(result.includes('/5'));
    if (sky === 'clear') assert(result.includes('충주댐'));
    if (id === 'hwacheon') assert.match(result, /5\/5 일정 완료/);
    v.read();
    v.leave();
  }
  assert.deepEqual(xp, [5, 5, 15, 5, 25], 'third and last distinct visits earn bonuses');
  assert.equal(Object.keys(globalThis.__god.s.visit.damWalks).length, 5);
}
globalThis.Date = RealDate;
console.log('waterworks visit: a dam, a weir and a booth from arrival to departure');
