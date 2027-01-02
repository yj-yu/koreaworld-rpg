// 막힌 급한 차가 빠져나가기(public/traffic-ext/bypass.js). node tests/emergency-bypass.mjs
//  1. 지어낸 길 위의 막힌 상황: 옆 차로로, 인도로, 물러났다가, 돌아 나간다. 가는 내내 차, 벽, 나무, 사람과 겹치지 않는다. 정말 막힌 곳에서는 길이 없다고 한다
//  2. 실제 서울대입구 둘레 길과 교통에서 달리는 차의 앞을 막는다 (꽉 찬 길, 사고, 맞은편 순찰차와 마주침)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createBypass, findWay, gap, turning } from '../public/traffic-ext/bypass.js';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import { laneMin, laneRight } from '../src/traffic/lanes.js';
import { sampleEdgeAt } from '../src/traffic/road-graph.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

// A long coach has to check both ends, including at the corners of
// neighbouring six-metre squares. Bound the work between time checks
// independently of the runner's speed. Don't thin the obstacle tests.
{
  const solveCoach = (shift, farAway) => {
    let reads = 0, groundCalls = 0, peak = 0;
    const bodies = [[shift + 13.1, 0, 1, 0, 4.6, 2]];
    // Monitor a car well outside the detour. A flood should only test
    // it while building a local list, never at every sample.
    if (farAway) {
      const parked = [shift + 65, 110, 1, 0, 11, 2.5];
      Object.defineProperty(parked, 0, { get() { reads++; return shift + 65; } });
      bodies.push(parked);
    }
    const it = findWay({
      x: shift, z: 0, tx: 1, tz: 0, len: 11.4, wid: 2.5, cars: bodies,
      dots: [[shift + 9, 3.1, .85]], ground: (_, z) => { groundCalls++; return Math.abs(z) < 8 ? 1 : 0; },
      on: (x, z) => ({ p: x - shift, l: z, tx: 1, tz: 0, ok: Math.abs(z) < .9, lo: -1 }),
      need: 20, far: 36, clear: () => true,
    });
    for (;;) {
      groundCalls = 0;
      const r = it.next();
      peak = Math.max(peak, groundCalls);
      if (r.done) return { path: r.value, peak, reads };
    }
  };
  for (const shift of [-3.01, 3.01]) {
    const { path, peak, reads } = solveCoach(shift, true);
    assert.ok(path?.length, 'coach steers around a parked car');
    assert.deepEqual(path, solveCoach(shift, false).path);
    assert.ok(peak <= 672, 'between time checks: ' + peak);
    assert.ok(reads < 128, 'distant vehicle reads: ' + reads);
    for (const q of path) {
      assert.ok(gap(q.x, q.z, q.tx, q.tz, 11.4, 2.5, shift + 13.1, 0, 1, 0, 4.6, 2) > .1);
      const dx = shift + 9 - q.x, dz = 3.1 - q.z;
      assert.ok(Math.hypot(Math.max(0, Math.abs(dx * q.tx + dz * q.tz) - 5.7),
        Math.max(0, Math.abs(dx * q.tz - dz * q.tx) - 1.25)) > .7);
    }
  }
}
// The closest return lane can be in a different group of route samples.
// At an exact tie the bus must keep its original heading.
{
  const route = createBypass({
    laneMin: () => -4, laneRight: () => 5,
    sample(_, a, out) {
      const s = a[0], first = s < 64, last = s > 70;
      out[0] = first ? s : last ? 134 - s : 64;
      out[1] = first ? 0 : last ? 6 : s - 64;
      out[2] = first ? 1 : last ? -1 : 0;
      out[3] = first || last ? 0 : 1;
    },
  });
  const ag = { edge: { L: 134 }, wid: 2.5, motion: [8.5, 0] };
  route.follow({ ag }, []);
  const { track } = ag.yard;
  for (const x of [14.5, 16.5, 32.5, 48.5]) {
    assert.equal(track(x, 3).s, x);
    assert.equal(track(x, 4.5).s, 134 - x);
  }
  assert.equal(track(64, 3).tz, 1);
  assert.equal(track(40, 31).s, 94);
  assert.equal(track(40, 32.5), null);
  assert.equal(track(-60, 0), null);
}
// A queue of ambulances must not spend one full detour budget per
// vehicle. Model a fixed cost for a generator step without sleeping.
{
  const prior = Object.getOwnPropertyDescriptor(performance, 'now');
  let clock = 0;
  try {
    Object.defineProperty(performance, 'now', { value: () => clock, configurable: true });
    const by = createBypass({});
    for (const peers of [1, 4, 10, 25]) {
      let steps = 0;
      for (let i = 0; i < peers; ++i) {
        const before = steps, search = { next() { clock += .125; steps++; return { done: false }; } };
        const run = { ag: { motion: [] }, state: 'drive', search };
        by.watch(run, .05, peers);
        assert.equal(run.search, search);
        assert.ok(steps > before, 'every stopped vehicle makes progress');
      }
      assert.equal(steps, Math.max(20, peers), 'share 2.5 ms of simulated work');
    }
  } finally {
    if (prior) Object.defineProperty(performance, 'now', prior);
    else delete performance.now;
  }
}

const LANE = 3.2, WALK = 3.5; // 2차로 길(가운데 z = 0, 동쪽으로 가는 차로가 z > 0), 양옆 인도
/** 상황 하나: half 차도 반폭, cars, trees [x, z], people [x, z], walls z가 이보다 크면 건물, back 돌아 나가기 */
function solve({ half = LANE, walk = WALK, cars = [], trees = [], people = [], len = 5.5, wid = 2, z = LANE / 2, back = false, far = 60, shut = null }) {
  const solid = (x, q, r) => trees.some(t => Math.hypot(t[0] - x, t[1] - q) < r + .2) || !!shut?.(x, q, r), info = {};
  const ground = (x, q) => solid(x, q, wid / 2 + .12) || Math.abs(q) > half + walk - wid / 2 - .1 ? 0 : Math.abs(q) > half - wid / 2 ? 2 : q < 0 ? 1.5 : 1;
  const on = back ? (x, q) => ({ p: -x, l: -q, tx: -1, tz: 0, ok: -q > .9 && -q < half - wid / 2 - .1, lo: .9, hi: half - wid / 2 - .1 }) : (x, q) => ({ p: x, l: q, tx: 1, tz: 0, ok: q > -half + wid / 2 && q < half - wid / 2 - .1, lo: .9, hi: half - wid / 2 - .1 });
  const clear = (_, x, q) => !cars.some(b => (back ? x - b[0] : b[0] - x) > 0 && Math.abs(b[0] - x) < 16 && Math.abs(b[1] - q) < 2.2);
  const it = findWay({ x: 0, z, tx: 1, tz: 0, len, wid, cars, dots: people.map(p => [p[0], p[1], .85]), ground, corner: (x, q) => solid(x, q, .45), on, need: 7, far, clear, back, info }); let r; do r = it.next(); while (!r.done);
  const P = r.value; if (P) {
    let worst = Infinity, body = Infinity, tree = Infinity;
    for (const p of P) {
      for (const b of cars) worst = Math.min(worst, gap(p.x, p.z, p.tx, p.tz, len, wid, ...b));
      const off = ([x, q]) => { const dx = x - p.x, dz = q - p.z; return Math.hypot(Math.max(0, Math.abs(dx * p.tx + dz * p.tz) - len / 2), Math.max(0, Math.abs(dx * p.tz - dz * p.tx) - wid / 2)); };
      for (const q of people) body = Math.min(body, off(q)); for (const t of trees) tree = Math.min(tree, off(t));
    }
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = Math.hypot(b.x - a.x, b.z - a.z), h = Math.acos(Math.min(1, a.tx * b.tx + a.tz * b.tz)); assert.ok(d < .75, 'the way has a hole of ' + d.toFixed(2) + ' m'); assert.ok(h < .3 / turning(len) * 1.6, 'the vehicle turns on the spot: ' + h.toFixed(2)); }
    Object.assign(P, { worst, body, tree, reverses: P.some(p => p.d < 0), walks: P.some(p => p.w), end: P.at(-1), open: clear(0, P.at(-1).x, P.at(-1).z), count: info.count });
  }
  return P;
}
const car = (x, z, along = 1, len = 4.7, wid = 1.85) => [x, z, along, 0, len, wid], wreck = (x, z, a, len = 4.7) => [x, z, Math.cos(a), Math.sin(a), len, 1.85];
const row = (x0, n, z, along = 1) => Array.from({ length: n }, (_, i) => car(x0 + i * 6.2, z, along));
const safe = (P, what) => { assert.ok(P, what + ': no way found'); assert.ok(P.worst > .1, what + ': touches a car ' + P.worst.toFixed(2)); assert.ok(P.body > .7, what + ': too near a person ' + P.body.toFixed(2)); assert.ok(P.tree > .2, what + ': hits a tree ' + P.tree.toFixed(2)); return P; };
{
  const past = (P, what) => { const { end } = safe(P, what); assert.ok(end.x > 6.9 && P.open, what + ': stops behind the next car at ' + end.x.toFixed(0)); }; // 앞이 트인 차도까지 나온다
  const A = solve({ cars: row(7, 4, LANE / 2) }); past(A, 'a queue ahead, the other side is free'); assert.ok(!A.walks, 'no need for the pavement when the other side is free');
  const B = solve({ cars: [...row(7, 4, LANE / 2), ...row(5, 5, -LANE / 2, -1)] }); past(B, 'a narrow street full both ways'); assert.ok(B.walks, 'only the pavement is left');
  past(solve({ cars: [car(7, .4, -1, 5.5, 2), ...row(14, 3, LANE / 2), ...row(4, 5, -LANE / 2 - .4, -1)] }), 'nose to nose with another ambulance');
  past(solve({ cars: [wreck(9, .5, 1.3), wreck(12, -1.5, -.6)], len: 7.6, wid: 2.4 }), 'a fire engine at a wreck across both lanes');
  const E = solve({ cars: [car(5.9, LANE / 2), car(-6, LANE / 2), car(0, -LANE / 2, -1)] }); past(E, 'boxed in in front, behind and beside');
  const trees = [[8, 4.4], [16, 4.4], [24, 4.4], [8, -4.4], [16, -4.4], [24, -4.4]], F = solve({ cars: [...row(9, 2, LANE / 2), ...row(9, 2, -LANE / 2, -1)], trees, walk: 5.5 }); past(F, 'trees along the kerb');
  const G = solve({ cars: [...row(8, 3, LANE / 2), ...row(8, 3, -LANE / 2, -1)], people: [[14, 5], [15, 5.6]] }); past(G, 'people on one pavement'); assert.ok(G.every(p => p.x < 9 || p.x > 19 || p.z < 0), 'it takes the pavement without people');
  const wall = [car(14, LANE / 2), car(14, -LANE / 2), car(14, 5.2), car(14, -5.2)], shut = (x, q, r) => x + r > 12;
  assert.equal(solve({ cars: wall, shut }), null, 'the street is closed from wall to wall');
  const H = safe(solve({ cars: wall, shut, back: true, far: 30 }), 'a dead end'); assert.ok(H.end.tx < -.99 && H.end.z < 0 && H.reverses, 'it turns round in several moves and leaves on the other side');
  const I = safe(solve({ cars: wall, shut, back: true, far: 30, len: 7.6, wid: 2.4, half: 5, z: 2.5 }), 'a fire engine in a dead end'); assert.ok(I.end.tx < -.99, 'it turns round');
  console.log('OK bypass 1: queue, full street, head-on, wreck, boxed in, trees, people, dead end; nodes ' + [A, B, E, F, G, H, I].map(p => p.count).join(' '));
}
const json = f => JSON.parse(fs.readFileSync('public/' + f, 'utf8')), bin = f => { const b = fs.readFileSync('public/' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const meta = json('data/traffic-meta.json'), world = json('data/world-static.json'), base = json('chunks/manifest.json'), tunnels = json('data/tunnel-roads.json');
const extra = ['road-links', 'side-roads', 'turn-links'].map(n => json(`data/${n}.json`));
const manifest = { ...base, mapRoads: base.mapRoads.concat(tunnels, ...extra.map(q => q.roads)), mapOW: base.mapOW + '0'.repeat(tunnels.length) + extra.map(q => q.ow).join('') };
const CELL=20, grid=new Map(), SPOTS = [[-2185, 9373]];
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const chunkOf = await createRealChunkReader(), seen=new Set();
for (const [X,Z] of SPOTS){const tx = Math.floor(X / CHUNK_SIZE), tz = Math.floor(Z / CHUNK_SIZE);
for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if(!seen.has(tx+i+','+(tz+j))&&seen.add(tx+i+','+(tz+j))) for (const r of chunkOf(tx + i, tz + j)?.roads || []) if (!r.bridge && r.c <= 5) for (let k = 1; k < r.pts.length; k++) {
  const [ax, az] = r.pts[k - 1], [bx, bz] = r.pts[k], hw = r.w * .5, sw = r.sidewalkRuns?.length ? 4 : 0, pad = hw + sw;
  for (let gx = Math.floor((Math.min(ax, bx) - pad) / CELL); gx <= Math.floor((Math.max(ax, bx) + pad) / CELL); gx++)
    for (let gz = Math.floor((Math.min(az, bz) - pad) / CELL); gz <= Math.floor((Math.max(az, bz) + pad) / CELL); gz++) { const q = gx * 100003 + gz; if (!grid.has(q)) grid.set(q, []); grid.get(q).push([ax, az, bx, bz, hw, sw]); }
}
}
const kindAt = (x, z) => {
  let walk = 0;
  for (const [ax, az, bx, bz, hw, sw] of grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)) || []) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d <= hw) return 1;
    if (d <= hw + sw) walk = 2;
  }
  return walk;
};
const files = { 'traffic-pack.fmb': 'models/traffic-pack.fmb', 'seoul-signal.glb': 'models/seoul-signal.glb', 'seoul-signals.bin': 'data/seoul-signals.bin' };

const el = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: el, querySelectorAll: () => [], remove() {}, replaceChildren() {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {},
  getContext: () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }) });
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: () => null, body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
globalThis.dispatchEvent = () => true;
globalThis.fetch = async u => { const p = 'public/' + String(u).replace(/^.*\/public\//, '').replace(/\?.*/, '').replace(/^\.?\//, ''); return fs.existsSync(p) ? { ok: true, status: 200, arrayBuffer: async () => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, json: async () => JSON.parse(fs.readFileSync(p, 'utf8')) } : { ok: false, status: 404 }; };
try {
  setTrafficMeta(meta); setFleetSpecs(world.fleetSpecs);
  await loadTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' }, manifest };
  const trees = [], st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const coll = { hasRoad: () => true, roadAt: (x, z) => kindAt(x, z) ? 0 : -Infinity, sidewalkAt: (x, z) => kindAt(x, z) === 2 ? .16 : -Infinity, kindAt, push: (p, r) => !kindAt(p.x, p.z) || trees.some(t => Math.hypot(p.x - t[0], p.z - t[1]) < r + .2) ? { nx: 1, nz: 0 } : null };
  // Keep the base fleet. Optional traffic created to exploit a faster
  // device can be reclaimed in the middle of the road closure.
  globalThis.__koopDevTraffic = globalThis.__koopTrafficX = 0;
  const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: world.busLines });
  await traffic.readySignals;

  const npc = { active: [], crowd: [] }, T = traffic, tick = ms => new Promise(r => setTimeout(r, ms)), run = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, null, npc); };
  const obb = (a, b) => { const p = a.motion, q = b.motion, dx = q[4] - p[4], dz = q[6] - p[6], c = Math.abs(p[7] * q[7] + p[8] * q[8]), s = Math.abs(p[7] * q[8] - p[8] * q[7]);
    const f = (m, A, B) => Math.min((A.len + c * B.len + s * B.wid) / 2 - Math.abs(dx * m[7] + dz * m[8]), (A.wid + c * B.wid + s * B.len) / 2 - Math.abs(dx * m[8] - dz * m[7])); return Math.min(f(p, a, b), f(q, b, a)); };
  const [X, Z] = SPOTS[0], at = (e, s) => { const o = [s, 0, 0, 0]; sampleEdgeAt(e, o, o); return o; };
  for (const [what, kind] of [['full', 'ambulance'], ['wreck', 'firetruck'], ['meet', 'tow']]) {
    st.pos.set(X + 14, 0, Z + 14); T.onTeleport(st.pos); trees.length = 0; run(300);
    for (let k = 0; k < 200 && !T.dispatch?.bases('fire').length; k++) { await tick(20); run(1); }
    const D = T.dispatch, held = []; let r = null, why = ''; const walked = D.by.stats.walk;
    for (let k = 0; k < 60 && !r; k++) { r = D.call({ kind, x: X, z: Z, y: 0, along: 6, min: 4, onEnd: (_, w) => { why = w; } }); await tick(2); run(15); }
    assert.ok(r, `${kind}: ${D.why}`); const a = r.ag, m = a.motion; let t = 0, hit = 0, tree = 9;
    let parkedSpawn;
    /** 먼 데 있던 차를 길 e의 (s, l)에 세워 둔다 */
    const park = (e, s, l, turn, sign = 1) => {
      const far = q => Math.hypot(q.motion[4] - m[4], q.motion[6] - m[6]);
      const b = T.agents.filter(b => b !== a && b.active && b.edge && !b.em && !b.isBus && b.len < 5.2 &&
        !b.xtra && !b.off && !b.respawn && !b.blockRecycle && !b.run && !b.yard &&
        !b.fz && !b.emg && !b.police && !held.includes(b)).sort((x, y) => far(y) - far(x))[0];
      assert.ok(b, 'missing a regular car for the closure');
      const q = b.motion, p = at(e, s), h = Math.atan2(p[3], p[2]) + turn + (sign < 0 ? Math.PI : 0);
      b.edge = e; b.cv = b.hl = b.nf = b.nx = null; b.lo = l; q[0] = s; q[1] = 0; q[2] = 1e6; q[4] = p[0] - p[3] * l; q[5] = m[5]; q[6] = p[1] + p[2] * l; q[7] = Math.cos(h); q[8] = Math.sin(h); q[9] = Math.atan2(q[7], q[8]); held.push(b);
    };
    for (let n = 0; r.state === 'drive' && n < 30 * 240; n++) {
      // Watch the blocked ambulance from the call site. The other two
      // scenarios still exercise recovery when the vehicle is off screen.
      if (what === 'full' && !__game.camera && !r.away && a.edge && m[1] > 0) {
        const cam = __game.camera = new THREE.PerspectiveCamera(60, 1.6, .1, 800);
        cam.position.copy(st.pos); cam.position.y += 10;
        cam.lookAt(m[4], m[5] + 1, m[6]); cam.updateMatrixWorld();
      }
      run(1); if (r.away || !a.edge) { if (n % 30 === 0) await tick(1); continue; } const e = a.edge;
      if (!held.length && !a.yard && !a.cv && m[1] > 5 && e.L - m[0] > 52 + m[1] ** 2 / 9 && m[0] > 6 && r.left > 100 && !e.ys) {
        parkedSpawn = a.spawnN;
        for (const b of T.agents) { const q = b.motion, x = q[4] - m[4], z = q[6] - m[6]; if (b !== a && b.active && !b.em && Math.hypot(x, z) < 75 && x * m[7] + z * m[8] > 3) { b.active = false; b.edge = null; } }
        const far = m[1] ** 2 / 9 - 2, hw = laneRight(e, m[0] + 30), two = !e.sep && !e.ow, lo = two ? -hw : laneMin(e, 0, m[0] + 30) - .3, k = Math.max(2, Math.floor((hw - lo - .2) / 2.55)), g = (hw - lo) / k, mid = k >> 1;
        for (const d of what === 'wreck' ? [26, 33] : [22, 28, 34]) for (let i = 0; i < k; i++) if (what !== 'meet' || i !== mid) { const l = lo + g * (i + .5); park(e, m[0] + far + d, l, what === 'wreck' ? i % 2 ? 1.2 : -.9 : 0, l < 0 && two ? -1 : 1); }
        if (what === 'meet') park(e, m[0] + far + 42, lo + g * (mid + .5), 0, -1); // 하나 남은 틈의 저쪽 끝에 이쪽을 보고 선 차
        for (let d = 8; d < 56 + far; d += 9) for (const l of [hw + 1.2, lo - 1.2]) { const p = at(e, m[0] + d); trees.push([p[0] - p[3] * l, p[1] + p[2] * l]); }
      }
      if (held.length && what === 'full') {
        assert.equal(a.spawnN, parkedSpawn, 'the same ambulance must get through');
        if (D.by.stats.walk <= walked + 3)
          assert.ok(held.every(b => b.active && b.motion[2] > 1e5), 'the closure must remain in place');
      }
      if (!held.length) continue; t += 1 / 30; for (const b of held) if (b.active && b.motion[2] > 1e5 && obb(a, b) > .1) hit++; // 치워진 차는 빼고
      for (const q of trees) { const x = q[0] - m[4], z = q[1] - m[6]; tree = Math.min(tree, Math.hypot(Math.max(0, Math.abs(x * m[7] + z * m[8]) - a.len / 2), Math.max(0, Math.abs(x * m[8] - z * m[7]) - a.wid / 2))); }
    }
    assert.ok(held.length > 5, what + ': the road was never closed'); assert.equal(r.state, 'there', `${kind}, ${what}: it does not get past (${why})`);
    assert.equal(hit, 0, `${kind}, ${what}: overlaps a standing car`); assert.ok(tree > .2, `${kind}, ${what}: hits a tree`); if (what === 'full') assert.ok(D.by.stats.walk > walked + 3, 'only the pavement was free');
    console.log(`[PASS] 2. ${what}, ${kind}: there ${t.toFixed(0)} s after the road was closed, ${(D.by.stats.walk - walked).toFixed(0)} m on the pavement`);
    delete __game.camera;
    r.cancel(); for (const b of held) { b.motion[2] = 0; b.active = false; b.edge = null; } run(5);
  }
} catch (e) { console.error(e); process.exit(1); }
process.exit(0);
