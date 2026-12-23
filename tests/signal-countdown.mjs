// Countdown beside the green pedestrian lamp: the seconds match the walk light, and the lit bars join the lens mesh.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as S from '../src/traffic/signals.js';
import { DIGITS, dress } from '../public/app-ext/road-models.js';

const F = S.SIGNAL_FLAG;
for (const flags of [F.PED_LIGHT, F.PED_LIGHT | F.LEFT_ARROW, F.PED_LIGHT | F.LEFT_ARROW | F.DIAGONAL]) {
  const L = [0, 0, 1, 0, 0, 0, flags], cyc = flags & F.DIAGONAL ? S.CYCLE_DIAG : S.CYCLE_STD;
  for (const ax of [0, 1]) for (let t = .01; t < cyc; t += .05) {
    const now = S.signalPhaseState(L, t, ax, {}).ped, left = S.phaseLeft, flash = S.phaseFlash;
    assert.equal(left > 1e-6, now > 0 || flash > 0, `a number only during the walk light: ${flags} ${ax} ${t}`);
    if (left > .1) {
      S.signalPhaseState(L, t + left - .05, ax, {}); assert.ok(S.phaseLeft > 0, 'still walking just before zero');
      assert.equal(S.signalPhaseState(L, t + left + .05, ax, {}).ped, 0, 'red right after zero');
    }
  }
}
S.setNightFlash(true); const N = [0, 0, 1, 0, 0, 0, 9]; N.fl = 1; S.signalPhaseState(N, 3, 0, {}); assert.equal(S.phaseLeft, 0, 'no number while the crossing only flashes at night'); S.setNightFlash(false);

assert.deepEqual(DIGITS.map(m => m.toString(2).replaceAll('0', '').length), [6, 2, 5, 5, 4, 5, 6, 3, 7, 6], 'bars per digit');
const lens = new THREE.PlaneGeometry(.2, .2);
lens.setAttribute('color', new THREE.Float32BufferAttribute(new Array(16).fill(.5), 4));
for (let i = 0; i < 4; i++) lens.attributes.uv.setXY(i, 5.5 / 6, 0);
const mesh = new THREE.InstancedMesh(lens, new THREE.MeshBasicMaterial({ vertexColors: true }), 1);
mesh.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSC=instanceColor;'); };
dress(THREE, new THREE.Scene(), mesh, 'count');
assert.equal(mesh.geometry.index.count / 3, 28 + 2 * 8 + 14 * 2, 'the round lens of the file is replaced');
const P = mesh.geometry.attributes.position;
for (let i = 4; i < 4 + 56; i++) assert.ok(P.getX(i) < -.23 && P.getX(i) > -.47 && P.getY(i) > 2.76 && P.getY(i) < 2.98, 'inside the display window');
assert.ok(P.getX(4) > P.getX(4 + 28), 'tens on the left of someone who faces the signal (they look along +Z)');
const I = mesh.geometry.index, q = i => [P.getX(I.getX(i)), P.getY(I.getX(i))];
for (let i = 0; i < I.count; i += 3) { const [a, b, c] = [q(i), q(i + 1), q(i + 2)]; assert.ok((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0, 'faces the walker (-Z)'); }
for (let i = 60; i < P.count; i++) assert.ok(Math.abs(P.getX(i)) < .08 && Math.min(Math.abs(P.getY(i) - 3.21), Math.abs(P.getY(i) - 2.89)) < .115, 'figures inside their lamps');
const s = { vertexShader: '#include <begin_vertex>', fragmentShader: '' }; mesh.material.onBeforeCompile(s);
assert.match(s.vertexShader, /int\[10\]\(125,80,/);
console.log('[PASS] signal countdown: seconds match the walk light, figures and digits in 72 triangles a signal head');
