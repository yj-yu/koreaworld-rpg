// 영상모의사격(public/visit/reserve/screen*.js): 나오는 순서, 가리는 것, 숨기와 탄창, 점수, 세 장면의 자리와 그리는 양.
// The simulated shooting: who comes out, what stops a shot, cover and magazines, points, the places of the three scenes and what they cost to draw.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as C from '../public/visit/reserve/screen-core.js';
import { SCENES, EYE_Z } from '../public/visit/reserve/screen-scenes.js';
import { SCREEN, FIGURES, buildScreen } from '../public/visit/reserve/screen-build.js';

const eye = { x: 0, y: C.EYE, z: EYE_Z }, to = (x, y, z) => { const v = [x, y - C.EYE, z - EYE_Z], l = Math.hypot(...v); return { x: v[0] / l, y: v[1] / l, z: v[2] / l }; };
assert.equal(C.wallAt([[-1, -5, 1, -4, 2]], { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }), 4); assert.equal(C.wallAt([[-1, -5, 1, -4, .5]], { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }), 1e9, 'over a low wall');
for (const q of SCENES) {
  assert.ok(q.spots.length >= 8 && q.walks.length >= 3, q.id);
  for (const [i, s] of q.spots.entries()) { // whoever has come out can be seen and hit, on one of the three pictures
    const [x, z] = s.show, d = to(x, 1.3, z), t = C.bodyAt(eye, d, x, z), a = Math.atan2(Math.abs(x), -(z - EYE_Z)); assert.ok(t && t < C.wallAt(q.blocks, eye, d), `${q.id} spot ${i} is hidden`); assert.ok(a < 1.98 && Math.hypot(x, z) > 7 && Math.hypot(x, z) < 40, `${q.id} spot ${i}`);
    assert.ok(Math.abs(x) > SCREEN.W / 2 || z < -SCREEN.D / 2, 'behind a screen');
  }
  for (let seed = 0; seed < 60; seed++) {
    const l = C.plan(q, seed); assert.equal(l.filter(p => p.foe).length, C.FOES); assert.ok(l.filter(p => !p.foe).length >= 3); const D = C.createDrill(q, seed); let n = 0;
    while (!D.over && n++ < 4000) { D.step(1 / 20, false); assert.ok(D.people.filter(p => p.foe).length <= FIGURES.foes && D.people.filter(p => !p.foe).length <= FIGURES.others, 'enough drawn figures'); } assert.ok(D.t > 40 && D.t < 100, `${D.t} s`);
  }
}
// somebody who only looks on is hit and gets nothing; somebody behind the wall is never hit
{ const D = C.createDrill(SCENES[0], 5), H = C.createDrill(SCENES[0], 5); while (!D.over) D.step(.05, false); while (!H.over) H.step(.05, true); assert.ok(D.hits > 3); assert.equal(C.judge(D).score, 0); assert.equal(H.hits, 0); assert.equal(C.judge(H).score, 0); }
// a careful trainee passes; one who shoots everybody does not
const play = careful => { const D = C.createDrill(SCENES[1], 8); let wait = 0; while (!D.over && !D.empty()) { D.step(.05, false); if (!D.mag) { D.reload(); continue; } if ((wait -= .05) > 0) continue; const p = D.people.find(p => p.state === 'on' && (!p.foe && !careful || p.up === 1)); if (p) { D.shoot(eye, to(p.x, 1.3, p.z)); wait = .8; } } return C.judge(D); };
{ const a = play(true), b = play(false); assert.ok(a.pass && a.score > 85 && a.wrong === 0, JSON.stringify(a)); assert.ok(b.wrong > 1 && b.score < a.score, JSON.stringify(b)); }
{ const D = C.createDrill(SCENES[2], 1), up = { x: 0, y: 1, z: 0 }; for (let i = 0; i < C.MAG; i++) assert.equal(D.shoot(eye, up), 'miss'); assert.equal(D.shoot(eye, up), null); assert.ok(D.reload()); assert.ok(!D.reload()); assert.equal(D.shoot(eye, up), null); for (let t = 0; t < C.CHANGE + .1; t += .05) D.step(.05, false); assert.equal(D.mag, C.MAG); D.step(.05, true); assert.equal(D.shoot(eye, up), null, 'not from behind the wall'); }

const pen = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : t[k] ?? (() => {}), set: (t, k, v) => (t[k] = v, true) });
const R = buildScreen(THREE, { scene: SCENES[0], D: { createElement: () => ({ getContext: () => pen }) } }); let most = 0;
for (const q of SCENES) { R.show(q); let n = 0, draws = 0; R.group.traverse(o => { if (o.isMesh) { draws++; n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } }); most = Math.max(most, n); assert.ok(n < 45000 && draws <= 10, `${q.id}: ${n} triangles, ${draws} draws`); }
R.people.pose(0, { x: 0, z: -10, yaw: 0, walk: 0, up: 1, foe: true }); R.people.pose(5, { x: 0, z: -10, yaw: 0, walk: 2, out: .5 }); R.people.flash(null); assert.ok(R.people.mesh.skeleton.boneMatrices.every(Number.isFinite)); R.dispose();
console.log(`reserve screen ok: ${SCENES.length} scenes, cover, magazines, points, at most ${Math.round(most)} triangles`);
