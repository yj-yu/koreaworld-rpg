import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { sculpt } from '../public/nature/kit.js';
import * as courses from '../public/nature/mountain-courses.js';
import { gate, GATES } from '../public/mountains/gates.js';
import { PEAKS, xz } from '../public/mountains/peaks.js';
import { createLife, worth } from '../public/mountains/life.js';

const original = { __game: globalThis.__game, __god: globalThis.__god };
const pos = new THREE.Vector3(), scene = new THREE.Scene();
globalThis.__game = { st: { pos, mode: 'walk' } };
globalThis.__god = { s: {}, sv() {} };
const env = {
  H: () => 900, free: () => true, road: () => false, cover: () => 1, low: true, markers: new Map(),
  json: async file => JSON.parse(readFileSync(new URL('../public/data/' + file, import.meta.url))),
};
const life = createLife({ THREE, env, scene });
function place(site, build) {
  const solid = [];
  const out = { near: sculpt(), far: sculpt(), text() {}, solid(x, z) { solid.push([x, z]); } };
  for (const _ of build(site, env, out)) {}
  if (out.marker) env.markers.set(site.k, out.marker);
  return { marker: out.marker, solid };
}
function check(x, z, height = 900) {
  pos.set(x, height, z);
  life.tick(pos);
  const prompts = [];
  life.near(x, z, prompts);
  return prompts;
}
try {
  const data = await courses.load(env);
  for (const s of data.P.filter(s => s.t === 's')) {
    const { marker, solid } = place(s, courses.build);
    assert.deepEqual([marker.x, marker.z], solid.at(-1));
  }
  const marked = PEAKS.filter(p => p.marked);
  assert.equal(marked.length, 7);
  for (const p of marked) {
    const matching = [...env.markers.values()].filter(m => m.stone === p.top && Math.hypot(p.x - m.x, p.z - m.z) < 400);
    assert.equal(matching.length, 1, p.id);
    const [{ x, z }] = matching;
    if (p.id === 'wolchul') {
      const goals = [];
      globalThis.__game.phone = async () => ({ setNav: point => goals.push(point) });
      const guide = check(p.x, p.z).find(prompt => prompt.label === '등정 지점 안내');
      assert(guide, 'the reference location offers directions, not a summit stamp');
      await guide.run();
      assert.deepEqual(goals.map(goal => [goal.x, goal.z]), [[x, z]]);
      assert.equal(globalThis.__god.s.visit?.peaks?.done?.[p.id], undefined);
      delete globalThis.__game.phone;
    }
    assert.equal(check(x, z, 910).length, 0, 'different level');
    assert.equal(check(x + 9, z).length, 0);
    check(x + 20, z);
    for (let i = 0; i < 3; i++) {
      const [prompt] = check(x, z + 1);
      assert.deepEqual([prompt.x, prompt.z], [x, z]);
      assert.equal(globalThis.__god.s.visit?.peaks?.done?.[p.id], undefined);
    }
    check(x, z + 1);
    assert.equal(globalThis.__god.s.visit.peaks.done[p.id][1], 1, p.id);
    if (p.id === 'wolchul') {
      assert.ok(Math.hypot(x - p.x, z - p.z) > 120);
      assert.equal(check(p.x, p.z).length, 0, 'no phantom stone at the old peak');
    }
  }
  env.markers.clear();
  const messages = [];
  globalThis.__game.toast = text => messages.push(text);
  let remote = 0, total = 0;
  for (const s of data.P.filter(s => s.t === 'p' || s.t === 'h')) {
    const { marker: m } = place(s, courses.build);
    assert.ok(m, s.k);
    if (!worth(m.x, m.z, 800)) remote++;
    assert.ok(worth(m.x, m.z, 800, env.markers));
    const prompt = check(m.x, m.z).find(p => p.s === m);
    assert.ok(prompt, s.k);
    prompt.run();
    const text = messages.at(-1);
    if (s.tag) assert.ok(text.includes(s.tag));
    for (const [name, d] of s.boards || []) assert.ok(text.includes(name + ' ' + (d / 10).toFixed(1) + 'km'));
    for (const c of s.rows || []) assert.ok(text.includes(c.start) && text.includes(c.end + ' ' + (c.len / 1000).toFixed(1) + 'km'));
    globalThis.__game.st.mode = 'drive';
    assert.equal(check(m.x, m.z).length, 0);
    globalThis.__game.st.mode = 'walk';
    env.markers.clear();
    assert.ok(!check(m.x, m.z).some(p => p.s === m));
    total++;
  }
  assert.ok(remote > 100);
  console.log('[PASS] course signs', total, 'beyond the old activity radius', remote);
  // At Jungsan-ri and Yuilsa the near road mesh covers all six possible
  // board positions. The arrival pins are offset from the mapped trailhead.
  const head = id => data.P.find(s => s.rows?.some(c => c.id === id));
  const maps = (x, z, y) => check(x, z, y).filter(p => p.s?.course);
  const { free, cover, H } = env;
  env.free = () => false;
  for (const [id, x, z] of [['jungsanri', 67960.78, 250793.16], ['yuilsa', 170383.47, 50090.15]]) {
    const s = head(id), { solid } = place(s, courses.build);
    assert.deepEqual(solid, [], 'no posts on a road or pavement');
    assert.ok(worth(x, z, 800, env.markers));
    const [p] = maps(x, z);
    assert.equal(p?.label, '등산로 안내도', id);
    assert.deepEqual([p.x, p.z], [s.x, s.z]);
    p.run();
    assert.ok(messages.at(-1).includes(s.rows[0].end));
    const count = messages.length;
    assert.equal(maps(s.x + 6, s.z).length, 0);
    assert.equal(maps(x, z, 906).length, 0);
    p.run();
    globalThis.__game.st.mode = 'drive';
    assert.equal(maps(x, z).length, 0);
    p.run();
    globalThis.__game.st.mode = 'walk';
    env.markers.delete(s.k);
    assert.equal(maps(x, z).length, 0);
    p.run();
    assert.equal(messages.length, count, 'discard a prompt after moving, boarding or unloading');
  }
  const s = head('sangwonsa');
  env.cover = () => 3;
  assert.equal(place(s, courses.build).marker, undefined, 'no trail map on water');
  env.cover = cover;
  // A board on the far side of the road has its own height and position.
  env.free = (x, z) => x > s.x + 3.5;
  env.H = (x, z) => x > s.x + 2 ? 904 : 900;
  const { marker, solid } = place(s, courses.build);
  assert.equal(solid.length, 2);
  assert.deepEqual(maps(140219.08, -24490.88).map(p => p.label), ['등산로 안내도']);
  assert.deepEqual(maps(s.x, s.z).map(p => p.label), ['안내판 읽기'], 'board wins when both are in range');
  assert.deepEqual(maps(s.x, s.z, 896).map(p => p.label), ['등산로 안내도']);
  assert.equal(maps(marker.x, marker.z, 904)[0].s, marker);
  env.markers.clear();
  Object.assign(env, { free, H });
  for (const g of GATES) {
    const [x, z] = xz(g.lat, g.lon);
    const s = { ...g, x, z, day: { m: 7, d: 22 } };
    env.free = () => false;
    assert.equal(place(s, gate).marker, undefined);
    assert.equal(check(x + g.off, z).length, 0, 'no board');
    let attempts = 0;
    env.free = () => ++attempts === 48;
    const { marker, solid } = place(s, gate);
    assert.ok(Math.hypot(marker.x - x, marker.z - z) > g.off + 9);
    assert.ok(solid.every(([a, b]) => Math.hypot(marker.x - a, marker.z - b) < 1));
    const [prompt] = check(marker.x, marker.z);
    assert.deepEqual([prompt.x, prompt.z], [marker.x, marker.z]);
    assert.equal(check(x + g.off, z).length, 0, 'opposite side of entrance');
    env.markers.delete(s.k);
    assert.equal(check(marker.x, marker.z).length, 0, 'removed board');
  }
  console.log('[PASS] mapped course stones and park boards', marked.length, GATES.length);
} finally {
  life.dispose();
  Object.assign(globalThis, original);
}
