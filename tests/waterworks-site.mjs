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
  const board = s.offers(s.it.made.sign).find(o => o.icon === '📋');
  board.run();
  assert(/MW/.test(s.said.at(-1)), s.said.at(-1));
  board.run();
  assert(/97.5 m/.test(s.said.at(-1)) && /447 m/.test(s.said.at(-1)), s.said.at(-1));
  const stamp = s.offers(s.it.made.stamp).find(o => o.icon === '🚲');
  stamp.run();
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
globalThis.Date = RealDate;
console.log('waterworks visit: a dam, a weir and a booth from arrival to departure');
