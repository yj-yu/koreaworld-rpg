// Gangnam block details: redrawn name signs and the measured panes behind the recessed narrow windows.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LABELS, bareWindows, bars, labelAt, litBays, plates, shopBays, soilWalls } from '../public/props-ext/hero-signs.js';
import { measurePanes, prepareLandmarkMaterial } from '../src/surface-highlights.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
for (const [id, names] of Object.entries(LABELS)) {
  assert.ok(existsSync(new URL(`../public/models/heroes/${id}.glb`, import.meta.url)), id);
  // Same names in the same order as the generator that painted the atlas.
  const source = read(`scripts/blender/station_${id.replace('gangnam-', 'gangnam_')}.py`);
  const table = /^(?:LABELS|NAMES) = \{([^}]*)\}/m.exec(source)[1];
  assert.deepEqual([...table.matchAll(/:\s*'([^']*)'/g)].map(m => m[1]), names, id);
}
assert.equal(labelAt(.51, .76, 6), 0);
assert.equal(labelAt(.7, .76, 6), 1);
assert.equal(labelAt(.51, (768 + 50) / 1024, 6), 4);
assert.equal(labelAt(.51, (768 + 70) / 1024, 6), -1, 'art below the last name');
assert.equal(labelAt(.4, .76, 6), -1);

const quad = (corners, uv, index = [0, 1, 2, 0, 2, 3]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(corners.flatMap(() => [0, 0, 1]), 3));
  g.setIndex(index);
  return g;
};
const U = [[.505, .765], [.62, .765], [.62, .755], [.505, .755]];
const lamp = new THREE.Mesh(quad([[0, 5, 0], [6, 5, 0], [6, 6, 0], [0, 6, 0]], U), new THREE.MeshStandardMaterial({ map: new THREE.Texture() }));
lamp.rotation.y = Math.PI / 2; lamp.updateMatrixWorld(true);
const [sign, extra] = plates(lamp, ['가'], THREE);
assert.equal(extra, undefined);
assert.ok(Math.abs(sign.w - 6) < 1e-4 && Math.abs(sign.h - 1) < 1e-4 && sign.text === '가');
assert.ok(sign.out.distanceTo(new THREE.Vector3(1, 0, 0)) < 1e-6, 'faces the way the turned wall faces');

// Panes: metres from the left and the sill, size, and none for panes sharing corners.
const slit = new THREE.Mesh(quad([[2, 1, 0], [2.6, 1, 0], [2.6, 3, 0], [2, 3, 0]], U));
slit.position.x = 100; slit.updateMatrixWorld(true);
measurePanes(slit);
const pane = slit.geometry.attributes.aPane, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, `${a} ${b}`);
for (const [i, s, t] of [[0, 0, 0], [1, .6, 0], [2, .6, 2], [3, 0, 2]]) {
  near(pane.getX(i), s); near(pane.getY(i), t); near(pane.getZ(i) % 100, .6); near(pane.getW(i), 2);
}
const strip = new THREE.Mesh(quad([[0, 0, 0], [1, 0, 0], [1, 2, 0], [0, 2, 0], [2, 0, 0], [2, 2, 0]], [...U, U[1], U[2]], [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2]));
strip.updateMatrixWorld(true);
measurePanes(strip);
assert.ok(strip.geometry.attributes.aPane.array.every(v => v === 0), 'shared corners stay unmeasured');

// Wide upper windows: bare rooms get bars on the street side, also when the room is painted mirrored.
const roomAt = (x, mirrored) => {
  const u = mirrored ? [.374, .126] : [.126, .374];
  const m = new THREE.Mesh(quad([[x, 4, 0], [x + 4.5, 4, 0], [x + 4.5, 5.6, 0], [x, 5.6, 0]], [u[0], .874, u[1], .874, u[1], .751, u[0], .751]));
  m.material.map = new THREE.Texture();
  m.updateMatrixWorld(true);
  return m;
};
const upright = (x, y0, y1) => {
  const m = new THREE.Mesh(quad([[x, y0, .1], [x + .07, y0, .1], [x + .07, y1, .1], [x, y1, .1]], U));
  m.updateMatrixWorld(true);
  return m;
};
for (const mirrored of [false, true]) {
  const [q] = bareWindows(roomAt(0, mirrored), null, THREE);
  assert.ok(q.out.z > .999, 'bars stand on the street side');
  assert.ok(bars(q).every(([x, y, w, h]) => Math.abs(x) + w <= q.w / 2 + 1e-6 && Math.abs(y) + h <= q.h / 2 + 1e-6), 'bars stay on the glass');
}
assert.equal(bareWindows(roomAt(0), upright(2, 0, 12), THREE).length, 0, 'an upright past several floors counts');
assert.equal(bareWindows(roomAt(0), upright(2, 3.6, 4.05), THREE).length, 1, 'an awning at the lower edge does not');
assert.equal(bareWindows(roomAt(0), upright(6, 0, 12), THREE).length, 1, 'nor does the next window');

// Street dirt follows the ground under each corner, also on a slope.
const base = new THREE.Mesh(quad([[0, 0, 0], [4, 0, 0], [4, 3, 0], [0, 3, 0]], U));
base.position.set(10, 20, 0); base.updateMatrixWorld(true);
soilWalls(base, x => 20 + (x - 10) * .1, THREE);
[100, 100.4, 97.4, 97].forEach((want, i) => near(base.geometry.attributes.aSoil.getX(i), want));

// Shop windows at the pavement light it, room by room as the shader has them, higher floors do not.
{
  const front = (y, w, v = .8) => {
    const m = new THREE.Mesh(quad([[0, y, 0], [w, y, 0], [w, y + 2.6, 0], [0, y + 2.6, 0]], [[.13, v + .05], [.24, v + .05], [.24, v], [.13, v]]));
    m.material.map = new THREE.Texture(); m.position.set(50, 20, 0); m.updateMatrixWorld(true); measurePanes(m);
    return m;
  };
  const ground = () => 20, bays = shopBays(front(.1, 10), ground, THREE);
  assert.equal(shopBays(front(4, 10), ground, THREE).length, 0, 'an upper floor');
  assert.deepEqual(bays.map(b => [b.x, b.rate]), [[52.5, 3], [57.5, 3]]);
  assert.equal(shopBays(front(.1, 4, .65), ground, THREE)[0].rate, 2, 'an office on the ground floor');
  const room = Math.floor(front(.1, 10).geometry.attributes.aPane.getZ(0) / 100);
  near(bays[0].lamp, (room * .618 + .21) % 1);
  assert.equal(litBays(bays, [0, 0, 0, bays[0].lamp - .01]).length, 0, 'closed');
  const rows = litBays([...bays, ...bays], [0, 0, 0, 1]);
  assert.equal(rows.length, 2, 'neighbouring panes share a row');
  const [x, z, y, , , nx, nz, floor, share, , own] = rows[0];
  near(x, 52.5); near(z, 0); near(y, 22.9); near(nz, 1); near(nx, 0);
  assert.ok(floor === 1 && share === 1.2 && own === true);
}

const compiled = name => {
  const m = new THREE.MeshStandardMaterial({ name, map: new THREE.Texture() });
  prepareLandmarkMaterial(m, undefined, undefined, name === 'Sky glazing' ? m.map : null, 'gangnam-pagoda');
  const s = { ...THREE.ShaderLib.standard, uniforms: {} };
  m.onBeforeCompile(s);
  return s;
};
const glass = compiled('Sky glazing');
assert.match(glass.vertexShader, /vPane = aPane;/);
assert.ok(glass.fragmentShader.indexOf('float solid = 0.') < glass.fragmentShader.indexOf('(1.-solid)'));
// Day and night show the same clear room, and the pane mask survives a dark one.
assert.match(glass.fragmentShader, /totalEmissiveRadiance = emissive\*lamplit\*mix\(\.05,1\.,step\(.*uRates/);
assert.match(glass.fragmentShader, /pane = max\(indoor,/);
assert.equal(glass.uniforms.uCityAtlas.value, false);
const stone = compiled('Masonry');
assert.match(stone.fragmentShader, /vec2 ease=/);
assert.match(stone.vertexShader, /vSoil=aSoil;/);
assert.match(stone.fragmentShader, /varying float vSoil;/);
console.log(`[PASS] ${Object.values(LABELS).flat().length} building names, sign directions, pane measurements, window bars and shader joins`);

// The window grid of every glass strip is the one its sheet was painted with, and one rule decides which windows are lit.
{
  const code = fs.readFileSync('src/surface-highlights.js', 'utf8').match(/const STRIPS = (\{[\s\S]*?\n\});/)[1], strips = Function('return ' + code)();
  for (const [name, grid] of Object.entries(strips)) {
    if (name === 'avenue') continue;
    const py = fs.readFileSync(`scripts/blender/station_gangnam_${name}.py`, 'utf8');
    const painted = [...py.matchAll(/^    \d+: \(\([^)]*\), ?\([^)]*\), ?(\d+), ?(\d+), ?\d\),/gm)].flatMap(m => [+m[2], +m[1]]);
    assert.deepEqual(grid, painted, name);
    assert.ok(grid.length <= 14);
  }
  assert.match(glass.fragmentShader, /emissive\*officeNight\(cell,in1,soft,who,uRates\.z\)/);
}

// Measuring the blocks is spread over frames: many short steps, same result as in one go.
{
  const code = fs.readFileSync('public/props-ext/hero-signs.js', 'utf8');
  assert.match(code, /while \(!r\.done && performance\.now\(\) - t0 < stats\.budget\)/);
  assert.match(code, /THREE\.RedFormat/, 'one channel for the names');
  assert.doesNotMatch(code.slice(code.indexOf('const tick =')), /finish\(|soilWalls\(|bareWindows\(|plates\(/, 'no whole block at once in a tick');
}
