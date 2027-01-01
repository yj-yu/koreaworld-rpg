// 체포 뒤 연행(public/traffic-ext/custody.js), 유치장(public/life/custody-room.js), 경찰서에서 나오는 순찰차(public/traffic-ext/pursuit.js):
// 벌금은 어떤 끝이든 한 번만, 경찰서가 없으면 예전 그대로, 감방 문은 열어야 지나가고, 풀려나는 자리는 차도 밖이다.
// Arrest, cell and release: the fine is taken once whatever happens, no station means the old behaviour, the cell door is solid until opened.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RIGHTS } from '../public/life/rights.js';
import { createService, doorstep, HOLD } from '../public/traffic-ext/custody.js';
import { custodyRoom, SPOT, W, D } from '../public/life/custody-room.js';
import { decorMaterial, joinMeshes, turnRange } from '../public/traffic-ext/patrol-cabin.js';
import { inside, pushOut } from '../public/life/stay-room.js';
import { doorOf, doorway } from '../public/life/building-door.js';
import { findPath, clear } from '../public/traffic-ext/emergency-crew.js';

const sample = (e, i, o) => { const s = i[0]; o[0] = e.x0 + e.dx0 * s; o[1] = e.z0 + e.dz0 * s; o[2] = e.dx0; o[3] = e.dz0; };
const road = { L: 200, w: 8, x0: 0, z0: 0, dx0: 1, dz0: 0 };

// ---- 풀려나는 자리: 차도 밖, 건물 쪽 ----
{
  const p = doorstep({ x: 100, z: 30 }, [road], sample);
  assert.ok(p.z > road.w / 2 + 1 && p.z < 10 && Math.abs(p.x - 100) < 3, JSON.stringify(p)); assert.ok(Math.abs(Math.cos(p.yaw) + 1) < .02, '길을 바라본다');
  assert.deepEqual(doorstep({ x: 5, z: 7 }, [], sample), { x: 5, z: 7, yaw: 0 }); assert.equal(doorstep({ x: 100, z: 900 }, [road], sample).z, 900, '길이 너무 멀면 건물 자리');
}

// ---- 걸어 나와 서는 자리: 길이 멀어도 건물 문 앞, 길을 보는 벽, 막힌 안마당이 아니다 ----
{
  const inP = (P, x, z) => { let q = false; for (let i = 0, n = P.length, j = n - 2; i < n; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) q = !q; return q; };
  const box = (a, b, c, d) => [a, b, c, b, c, d, a, d], town = (...L) => ({ wall: (x, z) => L.find(P => inP(P, x, z)) || null, hits: (x, z, r) => L.some(P => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => inP(P, x + a, z + b))) });
  const south = (x, z) => ({ x, z: 150 }), main = box(-20, -10, 20, 10), base = { x: 0, z: 0 };
  const a = doorOf(base, { ...town(main), road: south }); assert.ok(a && Math.abs(a.z - 13.6) < .01 && Math.abs(a.x) < 15 && Math.cos(a.yaw) > .99, '길을 보는 벽 앞 ' + JSON.stringify(a));
  for (let d = .6; d < 4; d += .3) assert.ok(!inP(main, a.x + Math.sin(a.cam) * d, a.z + Math.cos(a.cam) * d), '카메라가 건물 안에 들어가지 않는다');
  assert.deepEqual(doorOf({ x: 0, z: 22 }, { ...town(main), road: south }), a, '점이 건물 밖에 찍혔어도 그 건물');
  const b = doorOf(base, { ...town(main, box(-22, 14, 22, 16), box(-24, -16, -22, 16), box(22, -16, 24, 16), box(-24, -16, 24, -14)), road: south }); assert.equal(b, null, '사방이 막힌 마당에는 세우지 않는다');
  const c = doorOf(base, { ...town(main, box(-22, 11, 22, 16)), road: south }); assert.ok(c && c.z < 11 && Math.abs(c.x) > 20 || c?.z < -10, '앞이 막히면 다른 벽 ' + JSON.stringify(c));
  assert.ok(doorOf({ x: 0, z: 0 }, { ...town(box(-2, -2, 2, 2), box(10, -10, 40, 10)), road: south }).x > 9, '초소가 아니라 본관'); assert.equal(doorOf(base, { ...town(), road: south }), null);
  assert.ok(Math.abs(doorOf(base, { ...town(main), road: south, lane: (x, z) => z > 12 }).z) < 12, '차도 위에는 세우지 않는다');
}

// ---- 문을 그려 둔 건물은 그 문 앞이 먼저다 ----
{
  const base = { x: 0, z: 0 }; let shut = false, door = { x: 5, z: 11, nx: 0, nz: 1, yaw: 0 };
  globalThis.__game = { heightAt: () => 0, streamer: { collider: { hits: (p, r) => shut && p.z > 12, push: () => null } }, traffic: { dispatch: { doors: { entrance: b => b === base ? door : null } } } };
  const a = doorway(base, true); assert.ok(a.x === 5 && a.z > 12 && a.z < 14 && a.yaw === 0 && Number.isFinite(a.cam)); shut = true; assert.equal(doorway(base, true).z, 11, '앞이 막히면 문 바로 밖');
  shut = false; door = null; assert.equal(doorway({ x: 9, z: 9 }, true), null); delete globalThis.__game;
}

// ---- 감방: 닫힌 문은 막고 열린 문은 지나간다 ----
{
  const pen = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : t[k] ?? (() => {}), set: (t, k, v) => (t[k] = v, true) });
  globalThis.document = { createElement: () => ({ getContext: () => pen, style: {} }) };   // 안내판 글자
  const r = custodyRoom(THREE), free = (x, z) => !inside(r.solid, x, z, .25) && Math.abs(x) < W / 2 - .25 && Math.abs(z) < D / 2 - .25, wall = (x, z) => !free(x, z);
  const from = SPOT.cell.slice(0, 2), to = SPOT.desk.slice(0, 2), reach = () => { const p = findPath(from, to, wall); let at = from; for (const q of p || []) { assert.ok(clear(at, q, wall)); at = q; } return Math.hypot(at[0] - to[0], at[1] - to[1]) < .5; };
  for (const [k, [x, z]] of Object.entries(SPOT)) if (k !== 'officer') assert.ok(free(x, z), k + ' is free to stand on');
  assert.ok(!reach(), '문이 닫혀 있으면 못 나간다'); r.swing(1); assert.ok(reach(), '문을 열면 감시대까지'); r.swing(0); assert.ok(!reach());
  const p = { x: W, z: 0 }; pushOut(r, p, .28); assert.ok(Math.abs(p.x) <= W / 2 - .28 + 1e-9, '바깥벽 안');
  let draws = 0, tris = 0; r.group.traverse(o => { if (o.isMesh) { draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } });
  assert.ok(draws <= 15 && tris < 200000, `${draws} draws, ${tris} triangles`); r.dispose(); delete globalThis.document;
}

// ---- 순찰차 한 메시: 문은 제 경첩에서 돌고 몸은 그대로 ----
{
  const box = (w, h, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, .9, z); return m; }, root = new THREE.Group(), body = box(1.8, 1, 4, 0, 0), door = box(.1, 1, 1, .9, 1.1); door.geometry.translate(0, 0, -.5);
  root.position.set(50, 3, -20); root.rotation.y = 1; root.add(body, door); const { geo, at } = joinMeshes(THREE, root, [body, door], ['position', 'normal']);
  assert.deepEqual(at, [[0, 24], [24, 48]]); assert.equal(geo.index.count, 72);
  const P = geo.attributes.position, rest = { position: P.array.slice(), normal: geo.attributes.normal.array.slice() }, near = (a, b, m) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-4, m));
  const want = new THREE.Vector3(); turnRange(geo, rest, at[1], [.9, 1.1], -1.1); door.rotation.y = -1.1; door.updateMatrix();
  for (let i = 0; i < 24; i++) { want.fromBufferAttribute(door.geometry.attributes.position, i).applyMatrix4(door.matrix); near(want.toArray(), [P.getX(24 + i), P.getY(24 + i), P.getZ(24 + i)], '경첩에서 돈 문과 같다'); }
  near([...rest.position.slice(0, 72)], P.array.slice(0, 72), '몸은 움직이지 않는다'); turnRange(geo, rest, at[1], [.9, 1.1], 0); near([...rest.position], P.array, '닫으면 제자리');
}

// ---- 연행: 가짜 몸으로 처음부터 끝까지 ----
const tick = () => new Promise(r => setImmediate(r));
function world({ bases = [{ name: '시험경찰서', x: 900, z: 30 }], mode = 'walk' } = {}) {
  const body = () => ({ size: 1, obj: new THREE.Object3D(), dispose() {}, step() {}, acts: { start: name => ({ g: { name } }) } }), person = new THREE.Object3D();
  globalThis.__game = { traffic: { wanted: { reason: '폭행' } }, avatar: { makeDouble: async () => body() }, getPerson: () => person, velVec: new THREE.Vector3() };
  const st = { pos: new THREE.Vector3(10, 0, 9), mode, yaw: 0, walkPhase: 0, metro: null, seat: null, stay: null }, calls = [], toasts = [], words = [];
  const dispatch = { nearest: (k, x, z, max) => bases.find(b => k === 'police' && Math.hypot(b.x - x, b.z - z) < max) || null, call: o => { calls.push(o); return null; }, adopt: () => null };
  const S = createService({ THREE, scene: new THREE.Scene(), st, dispatch, toast: t => toasts.push(t), agents: [], coll: { push: () => false }, surf: () => 0, sample, eachNear: (x, z, f) => f(road), veil() {}, spawnAgent: () => false });
  let paid = 0; const go = async (sec, f) => { for (let i = 0; i < sec * 20 && !f?.(); i++) { S.frame(.05, i * .05, () => {}); if (S.job?.words && words.at(-1) !== S.job.words) words.push(S.job.words); if (S.busy) st.seat?.(.05); if (i % 10 === 0) await tick(); } };
  return { S, st, calls, toasts, words, go, arrest: (o = {}) => S.arrest(1, { fine: 50000, settle: () => paid++, ...o }), get paid() { return paid; } };
}
assert.ok(HOLD.length >= 6 && HOLD.every((s, i) => s <= 90 && (!i || s >= HOLD[i - 1])), '★마다 길어지되 90초를 넘지 않는다');
for (const o of [{ bases: [] }, { bases: [{ name: '먼 곳', x: 80000, z: 0 }] }, { mode: 'fly' }]) { const w = world(o); assert.equal(w.arrest(), false, '예전처럼 그 자리에서'); assert.equal(w.S.busy, false); assert.equal(w.paid, 0); }
{ // 순찰차가 끝내 오지 않으면 바로 경찰서로. 방을 열 수 없는 곳이어도 갇히지 않고 벌금은 한 번
  const w = world(); assert.equal(w.arrest(), true); assert.equal(w.arrest(), false, '두 번 잡히지 않는다');
  await w.go(12, () => w.S.job?.cuffed); assert.ok(w.S.job?.cuffed, '수갑'); assert.equal(w.paid, 0, '아직 내지 않는다'); assert.ok(w.st.seat && w.st.stay, '움직일 수 없다');
  await w.go(5); assert.ok(w.words.length >= 1 && w.words.length < 4, '권리는 한 문장씩, 데려가는 동안 이어서'); await w.go(20); assert.deepEqual(w.words, RIGHTS('폭행')); assert.equal(w.S.job.words, ''); assert.ok(w.calls.length && w.calls.every(c => c.kind === 'police'), '순찰차를 부른다');
  await w.go(150, () => !w.S.busy); assert.equal(w.S.busy, false); assert.equal(w.paid, 1); assert.equal(w.st.seat, null); assert.equal(w.st.stay, null); w.S.dispose(); assert.equal(w.paid, 1);
}
for (const [name, act] of Object.entries({ fly: w => { w.st.mode = 'fly'; }, teleport: w => { w.st.pos.x += 500; }, dispose: w => w.S.dispose(), skip: w => { w.S.job.skip = true; } })) {
  const w = world(); w.arrest(); await w.go(3); act(w); await w.go(3, () => !w.S.busy);
  assert.equal(w.S.busy, false, name); assert.equal(w.paid, 1, name); assert.equal(w.st.seat, null, name); assert.equal(w.S.crew.members?.length || 0, 0, name);
}
{ const w = world(); w.arrest({ ready: () => false }); await w.go(12, () => !w.S.busy); assert.equal(w.paid, 1, '차에서 내리지 못해도 끝난다'); }
// A real cell, including the door and both signs, with no street renderer.
{
  const { staying } = await import('../public/life/stay-room.js');
  const { here } = await import('../public/online/place.js');
  const pen = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : t[k] ?? (() => {}) });
  const panels = [], modes = new Set();
  globalThis.document = {
    createElement() { const c = { getContext: () => pen, style: {} }; panels.push(c); return c; },
    getElementById: id => id === 'mini' ? null : {},
    body: { classList: { add: (...a) => a.forEach(k => modes.add(k)), remove: (...a) => a.forEach(k => modes.delete(k)), toggle: (k, on) => on ? modes.add(k) : modes.delete(k) } },
  };
  let fail;
  const render = () => { if (fail) throw Error('interrupted'); };
  function setup(x = 25) {
    const w = world({ bases: [{ name: 'local', x, z: 18 }] });
    const g = Object.assign(globalThis.__game, { THREE, st: w.st, scene: new THREE.Scene(), heightAt: () => 0,
      renderer: { render }, camera: new THREE.PerspectiveCamera(), keys: new Set() });
    g.scene.add(g.getPerson());
    return { w, g };
  }
  function clear(w, g) {
    assert.equal(staying() === null, true, 'no room after the arrest ends');
    assert.equal(here() === null, true);
    assert.equal(g.renderer.render, render);
    assert.equal(w.st.seat, null);
    assert.equal(w.st.stay, null);
    assert.equal(w.paid, 1);
    assert.equal(modes.size, 0);
    for (const p of panels) assert.ok(p.width * p.height <= 1);
    assert.equal(g.getPerson().parent === g.scene, true);
  }
  function skip(w) {
    assert.ok(w.arrest());
    const j = w.S.job;
    j.skip = true; w.S.frame(.05, 0, () => {});
    return j.room;
  }
  try {
    // A second citizen does not inherit a pending fine, a cell or its exit camera.
    for (const phase of ['outside', 'waiting', 'cell']) {
      const { w, g } = setup();
      const ev = new EventTarget(), billed = [];
      const { addEventListener, removeEventListener } = globalThis;
      let wallet = 'first';
      try {
        globalThis.addEventListener = ev.addEventListener.bind(ev);
        globalThis.removeEventListener = ev.removeEventListener.bind(ev);
        assert.ok(w.arrest({ settle: () => billed.push(wallet) }));
        const j = w.S.job;
        if (phase !== 'outside') {
          j.skip = true; w.S.frame(.05, 0, () => {});
          if (phase === 'cell') { await j.room; assert.ok(staying()); }
        }
        ev.dispatchEvent(new Event('koop:body-save', { cancelable: true }));
        // A save can be retried before the body actually changes.
        ev.dispatchEvent(new Event('koop:body-save', { cancelable: true }));
        wallet = 'second';
        w.st.pos.x = 129; w.st.camDist = 18;
        ev.dispatchEvent(new Event('koop:body'));
        await j.room;
        assert.deepEqual(billed, ['first'], phase);
        assert.ok(!w.S.busy && !staying() && !w.st.seat && !w.st.stay, phase);
        assert.equal(w.st.pos.x, 129);
        assert.equal(w.st.camDist, 18);
        assert.equal(g.renderer.render, render);
      } finally {
        w.S.dispose();
        Object.assign(globalThis, { addEventListener, removeEventListener });
      }
    }
    // Cross-tab replacement does not send an in-tab save or transfer a fine.
    const { switchTo, swap } = await import('../public/god/body.js');
    for (const rejoin of [false, true]) {
      const { w, g } = setup();
      const ev = new EventTarget(), db = new Map(), key = 'seoulworld.quests.v1';
      const saved = ['localStorage', 'dispatchEvent', 'addEventListener', 'removeEventListener'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
      try {
        const ls = { getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, String(v)), removeItem: k => db.delete(k) };
        Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true });
        for (const name of ['dispatchEvent', 'addEventListener', 'removeEventListener']) globalThis[name] = ev[name].bind(ev);
        switchTo('a'); ls.setItem(key, '{"won":200000}');
        let cash = 200000;
        ev.addEventListener('koop:body', () => cash = JSON.parse(ls.getItem(key)).won);
        assert.ok(w.arrest({ settle: () => ls.setItem(key, JSON.stringify({ won: cash -= 50000 })) }));
        const j = w.S.job;
        j.skip = true; w.S.frame(.05, 0, () => {}); await j.room;
        swap(ls, 'b', () => ({ [key]: { won: 700000 } }));
        if (rejoin) {
          switchTo('b');
          assert.equal(cash, 700000);
          assert.ok(!w.S.busy && !staying() && !w.st.seat);
          assert.equal(g.renderer.render, render);
        }
        w.S.dispose();
        assert.equal(JSON.parse(ls.getItem(key)).won, 700000, 'do not spend the new wallet');
      } finally {
        w.S.dispose();
        for (const [k, d] of saved) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
      }
    }
    for (const how of ['dispose', 'fly', 'travel']) {
      const { w, g } = setup();
      await skip(w);
      const s = staying();
      assert.ok(s?.crew && s.room, 'the room is ready before the story resumes');
      assert.equal(w.S.job.S === s, true);
      fail = true;
      assert.throws(() => g.renderer.render(g.scene, g.camera), /interrupted/);
      fail = false;
      assert.equal(g.getPerson().parent === g.scene, true);
      const officers = [...s.crew.list];
      assert.equal(officers.length, 2);
      let disposed = 0;
      s.room.group.traverse(o => o.material?.map?.addEventListener('dispose', () => disposed++));
      if (how === 'fly') { w.st.mode = 'fly'; w.S.frame(.05, 1, () => {}); }
      if (how === 'travel') {
        w.st.tpFrom = [10, 9]; w.st.camDist = 70; w.st.pos.x = 345;
        assert.equal(w.st.seat(.05), false);
        assert.equal(w.st.pos.x, 345);
        assert.equal(w.st.camDist, 70);
      }
      w.S.dispose();
      assert.ok(officers.every(m => m.gone && !m.o.parent));
      assert.equal(s.crew.list.length, 0);
      s.room.dispose();
      assert.equal(disposed, 2);
      clear(w, g);
    }
    {
      const { w, g } = setup();
      let built = 0, freed = 0;
      const finish = [];
      g.avatar.makeDouble = () => new Promise(resolve => finish.push(() => {
        built++;
        resolve({ obj: new THREE.Object3D(), dispose() { freed++; } });
      }));
      const room = skip(w);
      for (let i = 0; i < 30 && finish.length < 2; i++) await tick();
      assert.equal(finish.length, 2);
      assert.ok(staying()?.crew);
      w.S.dispose();
      for (const late of finish) late();
      await room;
      await tick();
      assert.equal(built, 2);
      assert.equal(freed, built, 'late officers have no room to enter');
      clear(w, g);
    }
    // The shader driver or arrival can answer after this service no longer owns the player.
    for (const how of ['dispose', 'travel']) {
      const { w, g } = setup();
      let started, ready = false;
      const waiting = new Promise(r => { started = r; });
      Object.assign(g.renderer, { isWebGLRenderer: true, extensions: { has: () => true }, compile: () => [{}],
        properties: { get: () => ({ currentProgram: { isReady() { started(); return ready; } } }) } });
      const room = skip(w);
      await Promise.race([waiting, room.then(() => assert.fail('never waited for a shader'))]);
      assert.equal(staying(), null);
      assert.equal(w.st.pos.x, 10, 'not yet in the cell');
      if (how === 'travel') { w.st.tpFrom = [10, 9]; w.st.pos.x = 180; }
      else w.S.dispose();
      ready = true;
      await room;
      w.S.frame(.05, 1, () => {});
      assert.equal(w.st.pos.x, how === 'travel' ? 180 : 10);
      clear(w, g);
    }
    {
      const { w, g } = setup(900);
      let resolve, signal;
      g.teleport = (x, z, prepared, opts) => new Promise(r => { resolve = r; signal = opts.signal; });
      const room = skip(w);
      for (let i = 0; i < 20 && !resolve; i++) await tick();
      assert.ok(resolve);
      w.S.dispose(); w.st.camDist = 22; resolve(false);
      await room;
      assert.equal(signal.aborted, true);
      assert.equal(w.st.camDist, 22);
      clear(w, g);
    }
    {
      const { openPatrol } = await import('../public/traffic-ext/patrol-cabin.js');
      let needed = true, builds = 0;
      const g = { async ensureFleet() { needed = false; }, fleet: { model() { builds++; } } };
      assert.equal(await openPatrol({ THREE, g, needed: () => needed }), null);
      assert.equal(builds, 0, 'already in the cell when the car arrived');
    }
  } finally {
    staying()?.close(); delete globalThis.document;
  }
}
// ---- 유리와 무늬의 셰이더: 배포본은 three의 셰이더도 줄여서 void main(){ 로 쓴다. 자리를 못 찾으면 차 안 무늬가 통째로 안 그려진다 ----
for (const main of ['void main() {', 'void main(){']) {
  const shader = { uniforms: {}, fragmentShader: `#include <common>\n${main}\n#include <map_fragment>\n#include <color_fragment>\n}` };
  decorMaterial(THREE, null, { value: new THREE.Vector2() }).onBeforeCompile(shader);
  assert.ok(shader.fragmentShader.indexOf('uniform vec2 uLit;') >= 0 && shader.fragmentShader.indexOf('uniform vec2 uLit;') < shader.fragmentShader.indexOf('void main'), main);
}
console.log('police custody ok: doorstep, building door, cell door, the fine once in six endings, no station no custody');
