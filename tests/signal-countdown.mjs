// Countdown beside the green pedestrian lamp: the seconds match the walk light, and the lit bars join the lens mesh.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import * as S from '../src/traffic/signals.js';
import { armScale, DIGITS, dress, roadModel } from '../public/app-ext/road-models.js';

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
// the red countdown: only big junctions of Seoul, exact, and dark for the last 6 seconds
let sites = 0;
for (let n = 0; n < 400; n++) for (const flags of [13, 15]) {
  const L = [n * 37.3 - 7000, n * 11.9, 1, 0, n % 9, 0, flags];
  if (!S.redLeft(L, 21 - L[4] + 12, 0)) continue;
  sites++;
  const cyc = flags & F.DIAGONAL ? S.CYCLE_DIAG : S.CYCLE_STD;
  if (n % 20 < 3) for (const ax of [0, 1]) for (let t = .013; t < cyc; t += .31) {
    if (S.signalPhaseState(L, t, ax, {}).ped || S.phaseLeft) continue;
    const left = S.redLeft(L, t, ax);
    if (!left) { let k = 0; while (!S.signalPhaseState(L, t + k, ax, {}).ped) k += .05; assert.ok(k < 6.1, `dark only at the end: ${k}`); continue; }
    assert.ok(left > 6 && left < 45);
    assert.equal(S.signalPhaseState(L, t + left - .02, ax, {}).ped, 0, 'red until the number ends'); assert.equal(S.signalPhaseState(L, t + left + .02, ax, {}).ped, 1, 'then green');
  }
}
assert.ok(sites / 800 > .2 && sites / 800 < .4, `share of big junctions ${sites / 800}`);
assert.equal(S.redLeft([0, 0, 1, 0, 0, 0, 9], 30, 0), 0, 'not at small junctions'); assert.equal(S.redLeft([90000, 0, 1, 0, 0, 0, 13], 30, 0), 0, 'nor outside Seoul');
S.setNightFlash(true); const N = [0, 0, 1, 0, 0, 0, 9]; N.fl = 1; S.signalPhaseState(N, 3, 0, {}); assert.equal(S.phaseLeft, 0, 'no number while the crossing only flashes at night'); S.setNightFlash(false);

assert.deepEqual(DIGITS.map(m => m.toString(2).replaceAll('0', '').length), [6, 2, 5, 5, 4, 5, 6, 3, 7, 6], 'bars per digit');
const lens = new THREE.PlaneGeometry(.2, .2);
lens.setAttribute('color', new THREE.Float32BufferAttribute(new Array(16).fill(.5), 4));
for (let i = 0; i < 4; i++) lens.attributes.uv.setXY(i, 5.5 / 6, 0);
const mesh = new THREE.InstancedMesh(lens, new THREE.MeshBasicMaterial({ vertexColors: true }), 1);
mesh.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSC=instanceColor;'); };
dress(THREE, new THREE.Scene(), mesh, 'count');
assert.equal(mesh.geometry.index.count / 3, 4 * 10 + 2 * (28 + 2 * 8 + 14 * 2), 'the round lens of the file is replaced');
const all = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv;
for (let i = 4; i < 4 + 48; i++) { // vehicle lamps: green, arrow, yellow, red, 355 mm apart, each plate just larger than its 300 mm lamp
  const k = Math.floor(uv.getX(i) * 6); assert.equal(k, Math.floor((i - 4) / 12));
  const r = Math.hypot(all.getX(i) - 3.92 - (k - 1.5) * .355, all.getY(i) - 5.79); assert.ok(r > .155 && r < .355 / 2, `lamp plate ${r}`);
}
const first = all.count / 2; // the second half is the head that faces the road
const P = { count: first - 48, getX: i => all.getX(i < 4 ? i : i + 48), getY: i => all.getY(i < 4 ? i : i + 48) };
for (let i = 4; i < 4 + 56; i++) assert.ok(P.getX(i) < -.23 && P.getX(i) > -.47 && P.getY(i) > 2.76 && P.getY(i) < 2.98, 'inside the display window');
assert.ok(P.getX(4) > P.getX(4 + 28), 'tens on the left of someone who faces the signal (they look along +Z)');
const I = mesh.geometry.index, q = i => [all.getX(I.getX(i)), all.getY(I.getX(i))];
for (let i = 0; i < I.count && I.getX(i) < first; i += 3) { const [a, b, c] = [q(i), q(i + 1), q(i + 2)]; assert.ok((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0, 'faces the walker (-Z)'); }
for (let i = 60; i < P.count; i++) assert.ok(Math.abs(P.getX(i)) < .08 && Math.min(Math.abs(P.getY(i) - 3.21), Math.abs(P.getY(i) - 2.89)) < .115, 'figures inside their lamps');
const s = { vertexShader: '#include <begin_vertex>', fragmentShader: '' }; mesh.material.onBeforeCompile(s);
assert.match(s.vertexShader, /int\[10\]\(125,80,/);
// The second head: the same lamps turned to the road (+X), slots 24 to 39, no vehicle lamp among them.
{
  const used = new Set(); for (let i = 0; i < I.count; i++) if (I.getX(i) >= first) used.add(I.getX(i));
  assert.equal(used.size, first - 4 - 48);
  for (const i of used) {
    const j = i - first;
    assert.ok(Math.abs(all.getX(i) - .3855) < 1e-6 && all.getY(i) < 4 && all.getZ(i) === all.getX(j) && mesh.geometry.attributes.normal.getX(i) === 1);
    assert.equal(Math.floor(uv.getX(i) * 6), Math.floor(uv.getX(j) * 6) + 20);
  }
}
// One number carries both crossings: value + 2 x seconds, and 128 x twice that for the other one. As the shader takes it apart.
for (const a of [0, .5, 1]) for (const n of [0, 7, 55]) for (const b of [0, .5, 1]) for (const k of [0, 13, 55]) {
  let g = Math.fround(a + 2 * n + 256 * (b + 2 * k)); const other = Math.floor(g / 128); g -= other * 128;
  assert.equal(g, a + 2 * n); assert.equal(other % 4 * .5 + 2 * Math.floor(other * .25), b + 2 * k);
}
// The arm reaches over the lanes: as short as it was on a small street, longer with the width of the road, never past 10.5 m.
{
  const at = s => 3.92 + (armScale([0, 0], -s, 20, 0) - 1) * 5; // a post s metres to the right of the axis, seen along +Z
  assert.ok(Math.abs(at(6) - 3.92) < 1e-9 && at(14) > 7.5 && at(14) < 8 && Math.abs(at(40) - 10.5) < 1e-9);
  assert.ok(Math.abs(armScale([0, 0], -14, 20, 0) - armScale([0, 0], 14, -20, Math.PI)) < 1e-9, 'both directions alike');
  for (const level of [0, 1, 2]) { // what the shader takes for a head really is one: heads 3.09 to 4.76 m out, nothing of the pole at the height of the walkers' lamps
    const q = roadModel(THREE, 'signal', level).attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); if (x > 2.6) assert.ok(x > 3.05 && x < 4.8 || x > 5.1); if (y > 2.5 && y < 3.6) assert.ok(Math.hypot(x, y - 3.05, q.getZ(i)) < .8); }
  }
}
// with the real lamp colours the round face goes in, and every name it reads is there
const TM = JSON.parse(readFileSync(new URL('../public/data/traffic-meta.json', import.meta.url), 'utf8'));
const lit = { vertexShader: TM.lensVert.join('\n'), fragmentShader: TM.lensFrag.join('\n') + '\n#include <alphamap_fragment>' }; mesh.material.onBeforeCompile(lit);
assert.match(lit.vertexShader, /vSU=uv;vLampAt=/); assert.match(lit.fragmentShader, /float glass = [^]*#include <alphamap_fragment>/);
for (const name of ['sl', 'r', 'gOn', 'yOn', 'rOn', 'arOn', 'lc', 'boost']) assert.match(TM.lensFrag[1], new RegExp(`[ ,]${name}=`), name);
console.log('[PASS] signal countdown: seconds match the walk light, lamps, figures and digits in 184 triangles a signal head');
