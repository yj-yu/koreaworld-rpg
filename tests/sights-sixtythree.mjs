// The 63 Building: the ground round it (public/nature/sixtythree.js) and the visit to floors 60 and 63 (public/sights/sixtythree.js). Run: node tests/sights-sixtythree.mjs
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { sculpt } from '../public/nature/kit.js';
import * as N from '../public/nature/sixtythree.js';
import * as S from '../public/sights/sixtythree.js';

const { hypot, sin, cos, atan2, PI } = Math, xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const env = { json: async p => JSON.parse(readFileSync(new URL('../public/data/' + p, import.meta.url))), xz, H: (x, z) => 13 + .004 * (x + 3328), free: () => true, road: () => null };
{ // ground: the same sites every time, small, finite, and the way from the street to the door stays open
  const D = await N.load(env), again = await N.load(env); assert.deepEqual(D.S, again.S); assert.equal(new Set(D.S.map(s => s.k)).size, D.S.length); assert.equal(N.sites(D, 0, 0, 200).length, 0); assert.equal(N.sites(D, D.X, D.Z, 90).length, D.S.length);
  const solid = []; let all = 0, text = [];
  for (const s of D.S) {
    const out = { far: sculpt(), near: sculpt(), text: (...a) => text.push(a[0]), solid: (x, z, r, top) => { assert.ok(top > 10); solid.push([s.k, x, z, r]); }, path() {} }; for (const _ of N.build(s, env, out));
    const n = out.far.tris + out.near.tris; all += n; assert.ok(n > 90 && n < 2500, `${s.k}: ${n} triangles`); for (const g of [out.far.done(), out.near.done()]) assert.ok(g.p.every(Number.isFinite));
  }
  assert.ok(all < 10000, `${all} triangles`); assert.ok(text.includes('63빌딩') && text.includes('매표, 60층 전망대'));
  const g = D.D.gate; for (let u = -30; u <= -14; u += .25) for (const e of [-1, 0, 1]) { const [x, z] = D.at(u, g.v + e); for (const [k, a, b, r] of solid) assert.ok(Math.max(Math.abs(a - x), Math.abs(b - z)) > r + .1, `${k}: solid in front of the door at u ${u}`); }
  for (let m = 1; m <= 12; m++) assert.ok(['seed', 'cut', 'green', 'bloom'].includes(N.gardenIn(m))); assert.equal(N.gardenIn(12), 'seed'); assert.equal(N.gardenIn(7), 'bloom');
  console.log(`[PASS] ${D.S.length} sites, ${all} triangles, door free`);
}
{ // hours, weather, stamp
  assert.deepEqual([9.9, 10, 21.4, 21.5, 22, 2].map(S.openAt), ['early', 'open', 'open', 'late', 'shut', 'early']); assert.ok(S.roofShut('rain') && S.roofShut('snow') && !S.roofShut('clear') && !S.roofShut());
  const d = 864e5; assert.ok(S.stampGood(1, 89 * d) && !S.stampGood(1, 91 * d) && !S.stampGood(undefined, 5) && !S.stampGood(9, 5)); assert.equal(S.crowdAt(9), 0); assert.ok(S.crowdAt(18) > S.crowdAt(11));
}
{ // the lift: smooth, never fast, ends exactly on the floor; ears close on the way and a swallow opens them
  const T = S.liftAt(0).T; let last = 0, fl = 1, pops = 0; const e = S.ears(); assert.ok(T > 25 && T < 45);
  for (let t = 0; t <= T + .1; t += .05) { const L = S.liftAt(t), h = L.k * S.H60; assert.ok(h >= last - 1e-6 && h - last <= 9.01 * .05 && L.v <= 9.001 && L.floor >= fl); e.move(h - last); if (e.tight && e.swallow()) pops++; last = h; fl = L.floor; }
  assert.ok(Math.abs(last - S.H60) < 1e-6 && fl === 60 && S.liftAt(T).done); assert.ok(pops >= 2 && pops <= 4, `${pops} pops`); assert.equal(e.swallow(), false);
}
{ // walking: everything on offer can be reached from the lift, nobody leaves the floor
  const st = .2, seen = new Set(), Q = [[-3.8, -3.4]], id = (u, v) => Math.round(u / st) + ',' + Math.round(v / st); seen.add(id(...Q[0]));
  while (Q.length) { const [u, v] = Q.pop(); assert.ok(Math.abs(u) < S.HALF[0] && Math.abs(v) < S.HALF[1]); for (const [a, b] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const p = u + a, q = v + b, k = id(p, q); if (!seen.has(k) && !S.blocked(p, q)) { seen.add(k); Q.push([p, q]); } } }
  const near = (u, v, r) => [...seen].some(k => { const [a, b] = k.split(',').map(x => x * st); return hypot(a - u, b - v) < r; });
  for (const [u, v] of S.SCOPES) assert.ok(near(u, v, 1.2)); assert.ok(near(-13.4, 2.6, 1.2) && near(-3.8, -5, .6) && near(9.5, -6, 1) && near(13.8, .8, 1.4)); for (const o of S.ORBS) assert.ok(near(o.u, o.v, .42 + o.r), 'ball in reach');
  assert.ok(S.blocked(-3.8, -4.4, false), 'closed doors keep the rider in');
}
const world = (m, y = 13.14) => { const [x, z] = xz(m[1], m[2]); return { x, y: m[3], z }; };
{ // landmarks: a round is six different ones, each to be seen from some scope, and centred when the camera points at it
  const [X, Z] = xz(37.519811, 126.940283), c = cos(S.YAW), s = sin(S.YAW);
  for (let n = 1; n < 40; n++) { const L = S.pick(n); assert.equal(new Set(L).size, 6); assert.deepEqual(L, S.pick(n)); }
  for (const m of S.MARKS) {
    const p = world(m), ok = S.SCOPES.filter(([u, v]) => { const x = X + u * c + v * s, z = Z - u * s + v * c, dx = p.x - x, dz = p.z - z; return S.seesOut(u, v, dx * c - dz * s, dx * s + dz * c); }); assert.ok(ok.length, m[0]);
    const e = { x: X, y: 252, z: Z }, yaw = atan2(-(p.x - X), -(p.z - Z)), pitch = -atan2(p.y - 252, hypot(p.x - X, p.z - Z)), a = S.aim(e, p, yaw, pitch); assert.ok(hypot(a.x, a.y) < 1e-6); assert.ok(S.aim(e, p, yaw + .2, pitch).x > .19, 'turned left, so it lies to the right');
  }
}
{ // meshes within their allowance
  const P = S.plan(sculpt); assert.equal(P.filled, P.n); assert.ok(P.n / 3 < 8000); const R = S.roofPlan(sculpt()).done(); assert.ok(R.n / 3 < 1500 && R.p.every(Number.isFinite) && P.p.every(Number.isFinite)); console.log(`[PASS] floor ${P.n / 3}, roof ${R.n / 3} triangles`);
}
{ // a whole visit with a stand-in for the game: refused, paid, up, roof in rain and sun, game, down, everything back
  const el = () => { const o = { style: { setProperty() {} }, set: new Set(), append() {}, remove() {}, querySelector: () => el() }; o.classList = { add: (...a) => a.forEach(x => o.set.add(x)), remove: (...a) => a.forEach(x => o.set.delete(x)), toggle: (k, v) => (v ? o.set.add(k) : o.set.delete(k)) }; return o; };
  const body = el(); globalThis.document = { body, head: el(), createElement: el, getElementById: () => null };
  const [X, Z] = xz(37.519811, 126.940283), st = { pos: new THREE.Vector3(X - 40, 13, Z), mode: 'walk', camYaw: 0, camPitch: .2, camDist: 5, yaw: 0, walkPhase: 0, seat: null, home: undefined, airView: null }, person = new THREE.Object3D(), keys = new Set(), shell = new THREE.MeshBasicMaterial(), grp = new THREE.Group(); grp.add(new THREE.Mesh(new THREE.BufferGeometry(), shell));
  const extra = [], wx = { mode: 'clear' }, npc = { guests: [] }, G = { landmarks: { entries: [{ id: '63-building', y: 13.14, nearGroup: grp }] }, heightAt: () => 13, surfaceAt: () => 13.2, keys, weather: wx, npc, env: { tod: 'night', dark: 1 }, scene: new THREE.Scene(), renderer: {}, streamer: { collider: { extra } }, getPerson: () => person, velVec: new THREE.Vector3() };
  let hour = 9, won = 1000, said = [], S0 = {}, xp = 0; const mesh = (sc, name) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); m.name = name; return m; };
  const V = S.create({ tr: (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v?.[k] ?? _), G: () => G, st, THREE, xz, sculpt, mesh, scene: G.scene, get hour() { return hour; }, get foot() { return st.mode === 'walk' && !st.seat; }, save: () => S0, keep() {}, xp: n => (xp += n), say: s => said.push(s), cue: () => ({ stop() {} }), pay: async n => (won >= n ? (won -= n, true) : false) });
  const slow = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => slow(f, ms / 20, ...a); // waits pass twenty times faster
  const sleep = ms => new Promise(r => setTimeout(r, ms)), run = (n, dt = .05) => { for (let i = 0; i < n; i++) { st.seat?.(dt); V.tick?.(dt); } }, on = () => { const l = []; (st.home?.active ? st.home.near(l) : V.near(st.pos.x, st.pos.z, l)); return l.filter(c => c.d <= c.r).sort((a, b) => a.d - b.d); }, press = async re => { const c = on().find(c => re.test(c.label)); assert.ok(c, `${re} in ${on().map(c => c.label)}`); c.run(); await sleep(/옥상으로|60층/.test(re.source) ? 6000 : 1600); };
  assert.equal(V.tick, undefined, 'idle costs nothing'); await V.enter(); assert.ok(/닫혀/.test(said.at(-1)) && !st.seat); hour = 18; await V.enter(); assert.ok(!st.seat && won === 1000 && !V.state.phase, 'no money, no ride');
  won = 30000; await V.enter(); assert.equal(won, 3000); assert.equal(V.state.phase, 'up'); assert.ok(st.seat && st.airView && shell.depthFunc === THREE.NeverDepth && body.set.has('ci-inside'));
  run(270); assert.ok(V.state.y > 78 && V.state.y < 100); assert.equal(st.pos.y, V.state.y + 13.14); await press(/침/); run(600); assert.equal(V.state.phase, 'hall'); assert.ok(Math.abs(st.pos.y - 13.14 - S.H60) < 1e-6 && extra.length === 1 && npc.guests.length === 12); await press(/블라인드/); run(100); assert.equal(V.state.show, -1);
  keys.add('KeyW'); st.camYaw = S.YAW; run(400); keys.clear(); assert.ok(V.state.v < -10 && V.state.v > -S.HALF[1], 'walks to the glass, not through it');
  V.put(-14.4, 2.6); wx.mode = 'rain'; await press(/옥상으로/); assert.ok(V.state.phase === 'hall' && S0.stamp > 0); wx.mode = 'clear'; await press(/옥상으로/); assert.equal(V.state.phase, 'roof'); assert.ok(shell.depthFunc === THREE.LessEqualDepth && person.visible && !st.airView && !extra.length);
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) { keys.add(k); run(500); keys.clear(); assert.ok(V.state.u >= S.ROOF[0] && V.state.u <= S.ROOF[2] && V.state.v >= S.ROOF[1] && V.state.v <= S.ROOF[3], 'stays behind the rail'); }
  V.put(5.8, 3.9); await press(/해먹/); assert.ok(V.state.rest && st.airView); await press(/일어나기/); assert.ok(!V.state.rest && !st.airView); V.put(-17, 3.2); await press(/60층/); assert.equal(V.state.phase, 'hall');
  V.put(...[22.8, .4]); await press(/랜드마크/); for (let i = 0; i < 6; i++) { const g = V.state.game, m = S.MARKS[g.list[g.i]], p = world(m); for (const [u, w] of [[23, 1], [-9, -10], [2, 10], [-23, -7]]) { V.put(u, w); const dx = p.x - st.pos.x, dz = p.z - st.pos.z, c = cos(S.YAW), s = sin(S.YAW); if (S.seesOut(u, w, dx * c - dz * s, dx * s + dz * c)) break; } st.camYaw = atan2(-(p.x - st.pos.x), -(p.z - st.pos.z)); st.camPitch = -atan2(p.y - st.pos.y - 1.6, hypot(p.x - st.pos.x, p.z - st.pos.z)); run(30); }
  assert.ok(!V.state.game && S0.found && S0.best >= 0, 'all six found'); V.put(-3.8, -5.2); await press(/승강기/); assert.equal(V.state.phase, 'down'); run(720); await sleep(2000);
  assert.equal(V.state.phase, ''); assert.equal(V.tick, undefined); assert.ok(!st.seat && !st.airView && !st.home?.active && shell.depthFunc === THREE.LessEqualDepth && person.visible && !extra.length && !npc.guests.length && !body.set.size); assert.equal(st.pos.y, 13.2); assert.equal(G.scene.children.length, 0); assert.equal(st.camDist, 5);
  delete S0.stamp; S0.stamp = Date.now(); won = 0; await V.enter(); assert.equal(V.state.phase, 'up'); assert.ok(!S0.stamp, 'a stamped ticket works once'); run(300); st.pos.x += 900; run(1); assert.equal(V.state.phase, ''); assert.ok(!st.seat && shell.depthFunc === THREE.LessEqualDepth, 'taken elsewhere: the visit ends there'); globalThis.setTimeout = slow; console.log('[PASS] a whole visit, up, roof, game, down, restored');
}
{ // Drive each wait explicitly. Use the real indoor controls with a small DOM stand-in.
  await import('../public/interact/indoor-ui.js');
  const attached = new Set(), timers = new Map(), win = new EventTarget(), observed = new Set();
  const schedule = globalThis.setTimeout, clear = globalThis.clearTimeout;
  const el = () => Object.assign(new EventTarget(), {
    ownerDocument: doc, style: { setProperty() {} }, dataset: {}, setAttribute() {}, prepend() {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, querySelector: el,
    append: (...a) => a.forEach(x => attached.add(x)), appendChild: x => attached.add(x), remove() { attached.delete(this); },
  });
  const doc = globalThis.document = { createElement: el, getElementById: id => [...attached].find(e => e.id === id),
    defaultView: win };
  doc.body = el(); doc.head = el();
  let seq = 0, won = 100000, pause = null, stopped = 0;
  Object.assign(globalThis, {
    ResizeObserver: class { observe() { observed.add(this); } disconnect() { observed.delete(this); } },
    addEventListener: win.addEventListener.bind(win),
    setTimeout(fn, ms) { timers.set(++seq, { fn, ms }); return seq; }, clearTimeout: id => timers.delete(id),
  });
  function dock(active) {
    const node = doc.getElementById('sky63-ui');
    assert.equal(!!node, active);
    for (const key of ['keydown', 'resize']) assert.equal(getEventListeners(win, key).length, +active);
    assert.equal(observed.size, +active); return node;
  }
  const advance = async ms => {
    assert.equal(timers.size, 1); const [id, t] = timers.entries().next().value;
    assert.equal(t.ms, ms); timers.delete(id); t.fn(); await new Promise(setImmediate);
  };
  try {
    const [x, z] = xz(37.519811, 126.940283), p = new THREE.Vector3(), door = () => p.set(x - 40, 13, z);
    const st = { pos: p, mode: 'walk', camDist: 5, camPitch: .2, seat: null, yaw: 0, walkPhase: 0 };
    const scene = new THREE.Scene(), cues = [], save = {}, extra = [], g = {
      scene, st, keys: new Set(), renderer: {}, heightAt: () => 13, npc: { life: { n: { uuid: 'a' } } }, streamer: { collider: { extra } },
    };
    const make = () => S.create({ st, G: () => g, scene, THREE, sculpt, xz, tr: s => s, mesh: () => new THREE.Mesh(),
      get foot() { return !st.seat && st.mode === 'walk'; }, hour: 18, save: () => save, say() {}, keep() {}, xp() {},
      cue(s) { cues.push(s); return { stop() { stopped++; } }; },
      async pay(n, _, __, valid) { if (pause) await pause; if (valid && !valid()) return false; won -= n; return true; },
    });
    const v = make(); door(); const list = []; v.near(p.x, p.z, list);
    const first = list[0].run(); p.set(6000, 5, 6000); v.leave(); await first;
    assert.equal(timers.size, 0); assert(!v.room && !st.seat); assert.equal(won, 100000);
    door(); await list[0].run(); assert(!v.state.busy, 'an old prompt cannot start a new visit');
    save.stamp = Date.now(); const stamp = v.enter(); p.x += 900; await advance(430); await stamp;
    assert(save.stamp); assert.equal(scene.children.length, 0); assert(!st.seat && !cues.length);
    delete save.stamp; door(); let resume; pause = new Promise(done => { resume = done; });
    const pay = v.enter(); await advance(430); g.npc.life.n.uuid = 'b'; resume(); await pay; pause = null;
    assert.equal(won, 100000); assert(!v.state.phase);
    const enter = v.enter(); await advance(430);
    assert.equal(won, 100000 - S.FARE); assert.equal(v.state.phase, 'up');
    const firstBar = dock(true); assert(getEventListeners(firstBar, 'pointerdown').length);
    const disposed = []; for (const r of [v.room.geometry, v.room.material, v.roof.geometry]) r.addEventListener('dispose', () => disposed.push(r));
    const seat = st.seat = () => true; st.camDist = 11; p.set(6000, 5, 6000); v.leave(); await enter;
    assert.equal(timers.size, 0); assert.deepEqual(cues, ['door_close']); assert.equal(st.seat, seat); assert.equal(st.camDist, 11);
    assert.deepEqual(p.toArray(), [6000, 5, 6000]); assert.equal(disposed.length, 3); assert(!v.room && !v.roof);
    dock(false); assert.equal(scene.children.length, 0);
    for (const k of ['pointerdown', 'click']) assert.equal(getEventListeners(firstBar, k).length, 0);
    st.seat = null; door(); save.stamp = Date.now();
    const back = v.enter(); await advance(430); await advance(250); await back;
    assert.equal(won, 100000 - S.FARE); assert(!save.stamp); assert.notEqual(dock(true), firstBar);
    for (let i = 0; i < 1200; i++) { st.seat(.05); v.tick(.05); }
    assert.equal(v.state.phase, 'hall'); const host = g.npc; assert(host.guests.length && extra.length);
    v.put(-14.4, 2.6); const actions = []; st.home.near(actions); const climb = actions.find(c => /옥상으로/.test(c.label));
    climb.run(); await advance(430); assert.equal(timers.size, 1);
    g.npc = { guests: ['other'] }; g.streamer.collider = { extra: ['other'] }; v.leave(); await new Promise(setImmediate);
    assert.equal(timers.size, 0); assert.equal(host.guests.length, 0); assert.equal(extra.length, 0);
    assert.deepEqual(g.npc.guests, ['other']); assert.deepEqual(g.streamer.collider.extra, ['other']);
    dock(false); v.dispose(); door(); const other = make(), again = other.enter(); await advance(430); await advance(250); await again;
    climb.run(); assert.equal(other.state.phase, 'up'); dock(true);
    other.dispose(); other.dispose(); assert.equal(stopped, 2); assert.equal(scene.children.length, 0);
    assert(!st.seat && !st.airView && !st.home); dock(false);
  } finally {
    globalThis.setTimeout = schedule; globalThis.clearTimeout = clear; delete globalThis.ResizeObserver; delete globalThis.addEventListener;
  }
}
console.log('[PASS] sixtythree visit cancellation and return');
