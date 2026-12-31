// The guard at Gwanghwamun (public/visit/guards-core.js): hours, the order of the change, nobody walks through a pier or a comrade, the drum
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { shapes } from '../public/visit/rig.js';
import * as R from '../public/visit/guards-core.js';

// The first and last edges coincide in space, but use opposite sides of the atlas.
{
  const rings = [[0, 0, 0, .16, .12, 0xffffff], [0, .02, 0, .16, .12], [0, .04, 0, .16, .12]];
  const ring = pic => shapes(THREE).skin(7, rings, 12, true, pic).finish();
  const band = ring([.5, .25, 1, .5]), plain = ring();
  for (const key of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) assert.deepEqual(band.attributes[key].array, plain.attributes[key].array);
  assert.ok(plain.attributes.uv.array.every(x => x === -1));
  const { uv, position } = band.attributes;
  assert.equal(uv.count, 12 * 6 * 2);
  const seam = new Set();
  for (let i = 0; i < uv.count; i += 3) {
    const u = [0, 1, 2].map(k => uv.getX(i + k));
    assert.ok(Math.max(...u) - Math.min(...u) <= .5 / 12 + 1e-6);
    for (let k = i; k < i + 3; k++) {
      if (position.getX(k) === 0 && position.getZ(k) > 0) seam.add(uv.getX(k));
      assert.ok(Math.abs(uv.getY(k) - (.25 + position.getY(k) * 6.25)) < 1e-6);
    }
  }
  assert.deepEqual(seam, new Set([.5, 1]));
}

assert.equal(R.program(2, 10.1).on, false, 'closed on Tuesday'); assert.equal(R.program(3, 10.1).show, 'change'); assert.equal(R.program(3, 14.2).show, 'change'); assert.equal(R.program(3, 11.1).show, 'watch');
assert.equal(R.program(3, 13.6).show, 'drill'); assert.equal(R.program(3, 12).show, null); assert.ok(R.program(3, 12).on && !R.program(3, 18).on); assert.equal(R.program(3, 10.1, true).show, null, 'not in the rain'); assert.ok(R.program(3, 10.1, true).on);
assert.ok(Math.abs(R.program(3, 10 + 1 / 60).t - 60) < 1e-6);
assert.deepEqual(R.next(3, 10.5), { day: 0, h: 11, kind: 'watch' }); assert.deepEqual(R.next(1, 15), { day: 2, h: 10, kind: 'change' }, 'Monday afternoon: Wednesday');

for (const end of [1200, 310]) {
  const C = R.change(end), all = [C.first, C.chief, ...C.old, ...C.fresh, ...C.flags], last = all.map(() => null); let close = 9;
  for (let t = 0; t < end; t += .1) {
    const P = all.map(w => ({ ...R.along(w, t) }));
    P.forEach((p, i) => {
      assert.ok(Number.isFinite(p.x + p.z + p.yaw)); if (last[i]) assert.ok(Math.hypot(p.x - last[i].x, p.z - last[i].z) < R.V * .1 + .02, `jump of ${i} at ${t}`); last[i] = p;
      if (Math.abs(p.z) < 6.3) assert.ok(Math.abs(p.x) < 2.3, `in the wall ${i} ${t} ${p.x} ${p.z}`); assert.ok(Math.abs(p.x) < 13.6 && p.z < 45, 'on the terrace');
      if (p.z > -40) assert.ok(Math.hypot(p.x - R.DRUM[0], p.z - R.DRUM[1]) > 1.6, 'clear of the drum');
      for (let j = 0; j < i; j++) if (p.z > -50) { const d = Math.hypot(p.x - P[j].x, p.z - P[j].z); if (d < close) close = d; assert.ok(d > .5, `${i} runs into ${j} at ${t.toFixed(1)}: ${d.toFixed(2)}`); }
    });
  }
  const at = (w, t) => { const p = R.along(w, t); return [p.x, p.z]; };
  assert.ok(R.along(C.chief, R.AT.second).z > 20, 'the relief is there at the second signal'); C.fresh.forEach((w, i) => assert.deepEqual(at(w, R.AT.third - 1), R.POSTS[i], 'at the posts by the third')); C.old.forEach(w => assert.ok(at(w, R.AT.home)[1] < -40, 'marched off')); assert.deepEqual(at(C.chief, R.AT.home), R.CHIEF);
  C.old.forEach((w, i) => assert.ok(!R.along(w, R.AT.third - 1).go, 'fallen in ' + i));
  console.log('closest', close.toFixed(2));
}
for (const n of R.PHRASES) { const w = R.SIGNALS[n]; assert.equal(R.judge(n, w.map(t => t + .3)).grade, 2); assert.equal(R.judge(n, w.slice(1)).grade, 0); }
assert.equal(R.judge('first', [0, 1.5, 2.6, 4.5, 4.9, 6.3]).grade, 1); assert.equal(R.judge('first', [0, .4, .8, 1.2, 1.6, 2]).grade, 0);
assert.equal(R.setAt(12), 1); assert.equal(R.setAt(15), 0); assert.equal(R.swing(0), 1); assert.equal(R.swing(1), 0); assert.ok(R.swing(-.08) > .4);
assert.equal(R.program(3, 9.6).on, false, 'the drill in the morning is held elsewhere');
const src = ['guards.js', 'guards-core.js'].map(f => 'public/visit/' + f).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join(''); assert.ok(!/[\u2014\u2013\u00B7]/.test(src));
// Direction and offset come from the loaded gate, including a rotated one.
{
  const { create } = await import('../public/visit/guards.js'), { makeKit } = await import('../public/visit/kit.js');
  const old = [globalThis.__game, globalThis.__god, globalThis.document, globalThis.removeEventListener];
  const scene = new THREE.Scene(), gate = new THREE.Group(), pos = new THREE.Vector3(32, 0, 10);
  const K = makeKit({ THREE, scene, place:{ id:'guards' } });
  const ctx = new Proxy({ measureText:() => ({ width:20 }) }, { get:(o,k) => o[k] ?? (() => {}) });
  try {
    globalThis.__god = { s:{}, sv() {} };
    globalThis.document = { body:{ classList:{ contains:() => false } }, getElementById:() => null, head:{ append() {} }, createElement:() => ({ getContext:() => ctx }) };
    globalThis.removeEventListener = () => {};
    globalThis.__game = { st:{ pos, mode:'walk' }, heightAt:() => 0, surfaceAt:() => 0, landmarks:{ entries:[{ id:'gwanghwamun', nearObj:gate }] } };
    K.person = async () => null; K.kst = () => new Date('2026-12-24T12:00:00Z');
    const m = create(K); m.step(.6); assert.equal(m.destination(),null);
    gate.position.set(22,0,-10); gate.rotation.y = .47; scene.add(gate); m.step(.6);
    for (let i = 0; i < 24 && !m.triangles; i++) await new Promise(r => setTimeout(r, 4));
    const follow = (hour, pattern) => {
      K.hour = () => hour; m.step(.6); const d = m.destination(), out = [];
      pos.set(d.x,0,d.z); m.near(d.x,d.z,out);
      assert.match(d.label,pattern); assert.ok(out.some(q => q.label === d.label && q.d < q.r));
    };
    follow(8,/시간 보기/); follow(12,/큰북/);
    K.kept.drum = 4; follow(12,/사진 찍기/);
    m.dispose(); assert.equal(m.destination(), null);
  } finally {
    K.clear(); [globalThis.__game, globalThis.__god, globalThis.document, globalThis.removeEventListener] = old;
  }
}
console.log('visit guards ok');
