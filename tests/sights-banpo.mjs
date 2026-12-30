// Banpo Hangang Park: what stands there (public/nature/banpo.js) and what a visitor does there (public/sights/banpo.js). Run: node tests/sights-banpo.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { personDouble, rigs } from './helpers/person-double.mjs';
import { sculpt } from '../public/nature/kit.js';
import { strip } from '../public/nature/index.js';
import * as N from '../public/nature/banpo.js';
import * as S from '../public/sights/banpo.js';

const { hypot, sin, cos, atan2, PI } = Math, at = (mo, d) => Date.UTC(2026, mo - 1, d, 3);
{ // sites: always the same, small, near the ground, and no walking line of the park is blocked
  const L = await N.load(), again = await N.load(); assert.deepEqual(L.map(s => s.k), again.map(s => s.k)); assert.equal(new Set(L.map(s => s.k)).size, L.length); assert.equal(N.sites(L, 0, 0, 200).length, 0); assert.ok(N.sites(L, 1555, 6167, 60).some(s => s.k === 'gate'));
  const ways = [[[1549, 6147.3], [1557.6, 6164.3], [1552.5, 6177.6], [1557, 6189.6], [1571, 6230.1]], [[1663.9, 6119.9], [1679.9, 6102.6], [1685.4, 6089.8], [1687.4, 6074.1], [1687.3, 6060], [1693.6, 6035.4]], [[1455.4, 6207.5], [1468, 6221.4]], [[1488.6, 6201.3], [1478, 6189.6]]], solid = []; let all = 0;
  const env = { H: (x, z) => 5 + .004 * (x - 1600), cover: () => 1, free: () => true, road: () => null, winter: true };
  for (const s of L) {
    const wet = s.kind === 'bridge', out = { far: sculpt(), near: sculpt(), coll: [], ways: [], text() {}, solid(x, z, r, top) { out.coll.push({ pts: [x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r], top }); }, path(...a) { out.ways.push(a); } }; for (const _ of N.build(s, wet ? { ...env, H: (x, z) => 5 - 3 * Math.max(0, 1 - hypot(x - s.x, z - s.z) / 14) } : env, out));
    const t = out.far.tris + out.near.tris; all += t; assert.ok(t > 90 && t < 2500, `${s.k}: ${t} triangles`); for (const o of [out.far.done(), out.near.done()]) assert.ok(o.p.every(Number.isFinite)); for (const c of out.coll) solid.push([s.k, c]); for (const w of out.ways) assert.ok(strip(w[4], w[5], w[6]).length);
    if (wet) assert.equal(out.ways.length, 1, 'one way over the channel');
  }
  { const s = L.find(s => s.kind === 'bridge'), out = { far: sculpt(), near: sculpt(), text() {}, solid() {}, path() {} }; for (const _ of N.build(s, env, out)); assert.equal(out.far.tris, 0, 'no bridge where the ground has no channel'); }
  const inside = (P, x, z) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) if ((P[i * 2 + 1] > z) !== (P[j * 2 + 1] > z) && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; };
  for (const w of ways) for (let i = 1; i < w.length; i++) { const [a, b] = [w[i - 1], w[i]], l = hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d <= l; d += .5) for (const e of [-1, 0, 1]) { const x = a[0] + (b[0] - a[0]) * d / l - (b[1] - a[1]) / l * e, z = a[1] + (b[1] - a[1]) * d / l + (b[0] - a[0]) / l * e; for (const [k, c] of solid) assert.ok(!inside(c.pts, x, z), `${k}: solid on the path at ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
  console.log(`[PASS] ${L.length} sites, ${all} triangles in all, paths clear`);
}
{ // beds by month
  assert.ok(N.bloom(5).col[0] > .8 && N.bloom(5).col[2] < .3, 'rape in May'); assert.ok(N.bloom(9).col[2] > .7, 'buckwheat in September'); assert.ok(N.bloom(12).h < .2, 'straw in December');
}
{ // the board tells what the fountain really does, minute by minute
  const src = readFileSync(new URL('../src/hanriver.js', import.meta.url), 'utf8').match(/export function fountainOn\(now, hour, wet\) \{[\s\S]*?\n\}/)[0], real = new Function(src.replace('export function fountainOn', 'return function fountainOn'))();
  for (const [mo, d] of [[1, 5], [3, 14], [3, 15], [5, 20], [6, 1], [7, 20], [9, 30], [10, 31], [11, 1], [12, 24]]) for (let m = 0; m < 1440; m += 3) for (const wet of [false, true]) assert.equal(+!!S.show(at(mo, d), m / 60, wet).on, real(at(mo, d), m / 60, wet), `${mo}/${d} ${m}`);
  assert.deepEqual(S.show(at(5, 20), 13, false), { at: '19:30' }); assert.ok(S.show(at(5, 20), 21.6, false).morrow && S.show(at(10, 31), 22, false).off && S.show(at(12, 24), 20, false).off); assert.equal(S.show(at(7, 1), 21.4, false).at, '21:30');
}
{ // the yacht: days, prices and hours
  assert.deepEqual(S.tour(at(12, 24), 20), { fest: true, price: 20000, open: true }); assert.equal(S.tour(at(12, 25), 20).price, 31000); assert.equal(S.tour(at(12, 26), 20).price, 31000); assert.equal(S.tour(at(12, 28), 20).fest, false); assert.equal(S.tour(at(12, 18), 20).fest, false); assert.ok(!S.tour(at(12, 24), 22).open && !S.tour(at(12, 24), 13.9).open);
  // a plain helmsman gets through every gate and home without touching anything
  const b = { ...S.BERTH, v: 0, gas: .5, rud: 0, roll: 0 }; let i = 0, t = 0, clean = 0; for (; t < 400 && i <= S.GATES.length; t += .05) {
    const home = i === S.GATES.length, [x, z, yaw] = home ? [S.BERTH.x, S.BERTH.z, 0] : S.GATES[i], far = hypot(x - b.x, z - b.z), lead = home ? 0 : Math.min(28, far * .45), w = atan2(x - sin(yaw) * lead - b.x, z - cos(yaw) * lead - b.z), e = atan2(sin(w - b.yaw), cos(w - b.yaw)), [x0, z0] = [b.x, b.z];
    S.sail(b, .05, b.gas < .8 ? 1 : 0, Math.max(-1, Math.min(1, e * 2.5))); if (t > 6 && !(home && far < 45)) assert.ok(!S.barred(b.x, b.z), `barred at ${b.x.toFixed()}, ${b.z.toFixed()} on the way to ${i}`); if (home) { if (far < 22) break; } else { const q = S.through(S.GATES[i], x0, z0, b.x, b.z); if (q) { clean += q > 0; i++; } }
  }
  assert.equal(clean, S.GATES.length, `gates passed, ended at gate ${i}`); assert.ok(t > 80 && t < 240, `${t.toFixed()} s for a round`); console.log(`[PASS] yacht: ${clean} gates in ${t.toFixed()} s`);
  for (const f of [true, false]) { const s = sculpt(), m = S.shape(s, f); assert.ok(m.end / 3 < 2500 && m.hull < m.end); assert.ok(s.done().p.every(Number.isFinite)); }
  assert.equal(S.through([0, 0, 0], 2, -1, 2, 1), 1); assert.equal(S.through([0, 0, 0], 12, -1, 12, 1), -1); assert.equal(S.through([0, 0, 0], 2, 1, 2, -1), 0);
}
{ // the run: out to the middle, back again; off the bridge it is over
  const q = { leg: 0, t: 0 }, ev = []; let s = S.RUN.from; for (let i = 0; i < 4000; i++) { s += q.leg ? -.4 : .4; const e = S.pace(q, .1, s, 1, true); if (e) ev.push(e); if (e === 'done') break; } assert.deepEqual(ev, ['turn', 'done']); assert.ok(Math.abs(q.t - 210) < 1); assert.equal(S.pace({ leg: 0, t: 0 }, .1, 300, 20, true), 'out'); assert.equal(S.pace({ leg: 0, t: 0 }, .1, 300, 0, false), 'out');
}
{ // seats: on the round platform, on the timber decks, on the stone rows, nowhere else
  assert.equal(S.seatNear(N.DISC.x + 13, N.DISC.z).kind, 'disc'); assert.equal(S.seatNear(1722, 6111).kind, 'deck'); assert.equal(S.seatNear(1600, 6100), null); const a = 16 * PI / 180, r = S.seatNear(N.STANDS.x + 33 * cos(a), N.STANDS.z + 33 * sin(a)); assert.equal(r.kind, 'row'); assert.ok(hypot(r.x - N.STANDS.x, r.z - N.STANDS.z) < 34);
}
{ // the module as the game runs it: pays or stays ashore, sails, comes home; nothing left behind
  let won = 25000, said = [], T = { BufferGeometry: class { attributes = {}; setAttribute(k, v) { this.attributes[k] = v; } setDrawRange(a, b) { this.range = b; } dispose() {} }, BufferAttribute: class { constructor(a) { this.array = a; } setUsage() {} clearUpdateRanges() {} addUpdateRange() {} }, Sphere: class {}, Vector3: class {}, MeshLambertMaterial: class { dispose() {} }, Mesh: class { constructor(g) { this.geometry = g; this.rotation = { set(...a) { this.v = a; } }; this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }; } removeFromParent() { kids.delete(this); } } };
  const kids = new Set(), pos = { x: 1423, y: 4.05, z: 6072, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, st = { pos, mode: 'walk', seat: null, camDist: 7, camYaw: 0, camPitch: 0, yaw: 0, lastMouse: 0 }, g = { THREE: T, keys: new Set(), st, heightAt: () => 5, coverAt: () => 3, weather: {}, ensureQuests: async () => ({ addWon(n) { won += n; } }) };
  globalThis.document = { createElement: () => ({ style: {}, setAttribute() {}, remove() {} }), body: { append() {} } }; const sv = {};
  const ctx = { G: () => g, scene: { add: m => kids.add(m), getObjectByName: () => null }, sculpt, tr: (s, o) => o ? s.replace(/\{(\w+)\}/g, (m, k) => o[k]) : s, say: s => said.push(s), cue() {}, save: () => sv, keep() {}, xp() {}, get st() { return st; }, get P() { return pos; }, get foot() { return st.mode === 'walk' && !st.seat; }, hour: 20, async pay(n) { if (won < n) return false; won -= n; return true; } };
  const M = await S.create(ctx); M.act.force({ now: at(12, 24), hour: 20 }); M.tick(.6, pos); assert.equal(kids.size, 1); const out = []; M.near(pos.x, pos.z, out); const c = out.find(o => /루돌프/.test(o.label)); assert.ok(c); await c.run(); assert.equal(won, 5000); assert.ok(M.ride && st.seat);
  for (let i = 0; i < 100; i++) assert.equal(st.seat(.05), true); assert.ok(hypot(pos.x - 1416.6, pos.z - 6069.5) > 8, 'the boat moves'); const mine = []; M.near(pos.x, pos.z, mine); assert.equal(mine.length, 1); mine[0].run(); assert.ok(!M.ride && !st.seat && st.camDist === 7); assert.deepEqual([pos.x, pos.z], [1423, 6072]);
  await M.act.board(); assert.ok(!M.ride, 'no money, no trip'); M.act.force({ now: at(12, 24), hour: 9 }); won = 1e6; await M.act.board(); assert.ok(!M.ride && won === 1e6, 'closed in the morning'); M.leave(); assert.equal(kids.size, 0);
  // An ordinary tour and the winter boat use the same helm. Drive the live
  // seat with each of the clips that used to leave a hand under the chin.
  g.THREE = THREE;
  ctx.scene = new THREE.Scene();
  const trip = await S.create(ctx), inverse = new THREE.Matrix4();
  for (const [rig, scale, seed, mo] of [['man', 1, 2166136261, 7], ['woman', .94, 14, 12], ['heavy man in a puffer', 1.11, 1, 12], ['child', 1, 4, 7]]) {
    const actor = personDouble({ body: rig === 'woman' ? 'f' : 'm' }, { rig, scale, seed });
    g.getPerson = () => actor.obj;
    const atJoint = n => actor.joints[n].getWorldPosition(new THREE.Vector3()).applyMatrix4(inverse);
    // Recover the grasp centre from the original rest pose, in wrist coordinates.
    const hand = (side, k) => {
      const { bones, marks } = rigs[rig], bone = n => bones[n + '.' + side];
      const p = n => new THREE.Vector3(...bone(n).p);
      const along = p('Middle2').sub(p('Wrist')), normal = along.clone().cross(p('Index2').sub(p('Pinky2'))).normalize();
      const grip = along.multiplyScalar(.98).addScaledVector(normal, k * .03 * marks.size).applyQuaternion(new THREE.Quaternion(...bone('Wrist').q).invert());
      return actor.joints['Wrist.' + side].localToWorld(grip).applyMatrix4(inverse);
    };
    trip.act.force({ now: at(mo, 24), hour: 20 });
    trip.tick(.6, pos);
    await trip.act.board();
    const job = st.seat.doing;
    assert.equal(job.do, 'steer');
    const { mesh } = trip, p = mesh.geometry.attributes.position, { wheel } = S.shape(sculpt(), mo === 12);
    const centre = p.getX(wheel);
    for (let i = 0; i < wheel; i++) {
      if (Math.abs(p.getX(i)) >= .6 || p.getY(i) < 1.1 || p.getY(i) > 1.79) continue;
      assert.ok(p.getZ(i) < -1.4 || p.getZ(i) > -.9, 'open footwell in front of the seat');
    }
    let last = null;
    for (const key of ['', 'KeyA', 'KeyD']) {
      g.keys.clear();
      g.keys.add('KeyW');
      if (key) g.keys.add(key);
      for (let i = 0; i < (key ? 45 : 121); i++) {
        assert.equal(st.seat(1 / 30), true);
        actor.acts.start(job.do, { arg: job.arg });
        actor.step(1 / 30, 0, null, { sit: true, st: { seatHeight: job.sit } });
      }
      mesh.updateMatrixWorld();
      inverse.copy(mesh.matrixWorld).invert();
      const hands = [hand('L', 1), hand('R', -1)];
      for (const [i, side] of ['L', 'R'].entries()) {
        const { x, y, z } = hands[i], dy = y - 1.886, dz = z + .84;
        assert.ok(Math.abs(hypot(x + .28, dy, dz) - .184) < .003 && Math.abs(dz - dy * .04 / .18) < .003, rig + ' grasps the tilted rim');
        const knee = atJoint('LowerLeg.' + side), toe = atJoint('Toe.' + side);
        assert.ok(knee.y < atJoint('Hips').y + .08 && knee.z < -.94, 'knees clear of the panel');
        const height = toe.y - (.9936 + .0216 * (toe.z + 2.4));
        assert.ok(height > .04 && height < .09 && toe.z < -.90, 'toe above the sloping deck');
      }
      const spoke = p.getX(wheel);
      if (last != null) {
        const sign = key === 'KeyA' ? -1 : 1;
        assert.ok((hands[0].y - hands[1].y) * sign > .1 && (spoke - last) * sign > .005, 'hands and spoke turn together');
      }
      last = spoke;
    }
    g.keys.clear();
    trip.act.ashore(false);
    assert.equal(st.seat, null);
    assert.equal(p.getX(wheel), centre, 'wheel centred on return');
    actor.acts.stop(job.do);
    for (let i = 0; i < 20; i++) actor.step(1 / 30);
    assert.equal(actor.acts.active().length, 0);
    actor.dispose();
  }
  trip.dispose();
  assert.equal(ctx.scene.children.length, 0);
}
const dict = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); if (!('🔁 반환점! 이제 남쪽으로 돌아가세요.' in dict)) console.log('note: English of /tmp/i18n/banpo.json not merged yet');
console.log('[PASS] sights-banpo');
