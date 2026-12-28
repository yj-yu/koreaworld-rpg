// Ground of a modelled building under the open sky takes snow and rain like the pavement next to it (public/app-ext/snow-cover.js
// openSky, aSky): plaza flagstones, open steps, terraces. A floor under the storeys of the model, a canopy or a glass roof stays dry.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import start, { COVER_GLSL, coverMaterial, openSky, skyByte, skyMetres } from '../public/app-ext/snow-cover.js';

const run = it => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
// level rectangle as two triangles, with a corner every `step` metres
function slab(x0, z0, x1, z1, y, step = 1e9) {
  const out = [], nx = Math.max(1, Math.ceil((x1 - x0) / step)), nz = Math.max(1, Math.ceil((z1 - z0) / step));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, c = z0 + (z1 - z0) * j / nz, d = z0 + (z1 - z0) * (j + 1) / nz;
    out.push(a, y, c, b, y, c, b, y, d, a, y, c, b, y, d, a, y, d);
  }
  return out;
}
const part = (list, take = true) => ({ pos: new Float32Array(list.flat()), idx: null, take });
// metres to the edge of the cover as the shader reads them, at a point of a part: below zero is under cover
const metres = skyMetres;
function at(p, sky, x, z) {
  const q = p.pos;
  for (let t = 0; t < q.length; t += 9) {
    const ax = q[t], az = q[t + 2], bx = q[t + 3] - ax, bz = q[t + 5] - az, dx = q[t + 6] - ax, dz = q[t + 8] - az, det = bx * dz - dx * bz;
    const u = ((x - ax) * dz - dx * (z - az)) / det, v = (bx * (z - az) - (x - ax) * bz) / det;
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    const i = t / 3;
    const m = [0, 1, 2].map(e => metres(sky[i + e]));
    return m[0] + u * (m[1] - m[0]) + v * (m[2] - m[0]);
  }
  throw new Error('no ground at ' + x + ', ' + z);
}

// 1. One slab of 80 by 40 m runs from an open plaza under a hall (x below 0, 8 m high, wider than the slab).
// It changes on the wall line, although its corners are 40 m away from it.
{
  const plaza = part(slab(-40, -20, 40, 20, 0)), hall = part([slab(-60, -30, 0, 30, 8), slab(-60, -30, 0, 30, 30)]);
  const [sky, roof] = run(openSky([plaza, hall]));
  assert.equal(roof, null, 'a roof above the low ground asks nothing: the old rule covers it');
  for (const z of [-15, 0, 15]) {
    assert.ok(at(plaza, sky, 3, z) > .5, 'open 3 m outside the wall');
    assert.ok(at(plaza, sky, 30, z) > 20, 'and far out');
    assert.ok(at(plaza, sky, -3, z) < -1.5, 'dry 3 m inside');
    assert.ok(at(plaza, sky, -30, z) < -20);
    assert.ok(Math.abs(at(plaza, sky, 0, z)) < .8, 'the change lies on the wall line: ' + at(plaza, sky, 0, z));
  }
}

// 2. A lobby floor that ends exactly on the wall lines of its building is under cover at every corner, the paving around it is open
// up to the wall, and a glass roof (a part that takes no snow itself) shelters as well.
{
  const paving = part([slab(-30, -30, 30, -10, 0, 4), slab(-30, 10, 30, 30, 0, 4), slab(-30, -10, -10, 10, 0, 4), slab(10, -10, 30, 10, 0, 4)]);
  const floor = part(slab(-10, -10, 10, 10, .05)), roof = part(slab(-10, -10, 10, 10, 12), false);
  const [out, lobby, glass] = run(openSky([paving, floor, roof]));
  assert.equal(glass, null); assert.equal(lobby, null, 'nothing of the lobby floor is open: it gets no answer at all');
  for (const [x, z] of [[-20, -20], [0, -12], [12, 0], [-11, 11], [28, 28]]) assert.ok(at(paving, out, x, z) > .2, `open at ${x}, ${z}: ${at(paving, out, x, z)}`);
  const alone = run(openSky([floor]))[0];
  assert.ok(alone && [...alone].every(v => metres(v) > 5), 'the same floor without a roof lies open');
}

// 3. A canopy of 6 by 6 m, 3 m up: dry under it, open beside it. Thin and low things are no roof: a rail, a lamp arm, a bench,
// a kerb. Steps that climb to a terrace are open on every tread, and so is the terrace.
{
  const paving = part(slab(-20, -20, 20, 20, 0, 1)), canopy = part(slab(-3, -3, 3, 3, 3));
  const rail = part(slab(8, -15, 8.1, 15, 1.1)), arm = part(slab(-12, 10, -9, 10.2, 3.5)), bench = part(slab(-15, -15, -13.2, -14.5, .45)), kerb = part(slab(-20, 15, 20, 15.3, .15));
  const [sky, top] = run(openSky([paving, canopy, rail, arm, bench, kerb]));
  assert.ok(at(paving, sky, 0, 0) < -1.5, 'under the canopy'); assert.ok(at(paving, sky, 1.5, -1.5) < -.5);
  assert.ok(at(paving, sky, 5, 0) > 1, 'beside it'); assert.ok(at(paving, sky, 0, -6) > 1);
  for (const [x, z, what] of [[8.05, 0, 'rail'], [-10.5, 10.1, 'lamp arm'], [-14, -14.8, 'bench'], [0, 15.1, 'kerb']]) assert.ok(at(paving, sky, x, z) > .5, 'open under the ' + what);
  assert.ok(top && [...top].every(v => metres(v) > 1), 'the canopy itself lies under the sky');
  const treads = part(Array.from({ length: 20 }, (_, i) => slab(i * .3, -5, i * .3 + .3, 5, i * .15))), terrace = part(slab(6, -5, 16, 5, 3));
  const [stair, deck] = run(openSky([treads, terrace, part(slab(-10, -5, 0, 5, 0))]));
  assert.ok([...stair].every(v => metres(v) > .2), 'every tread'); assert.ok([...deck].every(v => metres(v) > .2), 'the terrace');
}

// 4. Corners shared by triangles (an index), and a model too large for half metre cells, give the same picture.
{
  const pos = new Float32Array([-40, 0, -20, 40, 0, -20, 40, 0, 20, -40, 0, 20]), idx = new Uint16Array([0, 1, 2, 0, 2, 3]);
  const [sky] = run(openSky([{ pos, idx, take: true }, part(slab(-60, -30, 0, 30, 8))]));
  assert.ok([0, 3].every(i => Math.abs(metres(sky[i]) + 40) < 1) && [1, 2].every(i => Math.abs(metres(sky[i]) - 40) < 1), [...sky].map(metres).join());
  // a floor and the paving outside that share their corners on the wall line: the change is on that line, each side whole
  const strip = new Float32Array([-10, 0, -10, 0, 0, -10, 10, 0, -10, -10, 0, 10, 0, 0, 10, 10, 0, 10]), both = new Uint16Array([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]);
  const [line] = run(openSky([{ pos: strip, idx: both, take: true }, part(slab(-30, -30, 0, 30, 8))])), m = [...line].map(metres);
  assert.ok(Math.abs(m[1]) < .5 && Math.abs(m[4]) < .5, 'on the edge, to half a cell: ' + m); assert.ok(m[0] + (m[1] - m[0]) * .9 < -5 && m[1] + (m[2] - m[1]) * .1 > .5, '1 m either side: ' + m);
  const wide = part(slab(-500, -300, 500, 300, 0)), shed = part(slab(-800, -400, 0, 400, 9));
  const [far] = run(openSky([wide, shed]));
  assert.ok(at(wide, far, 30, 0) > 25 && at(wide, far, -30, 0) < -25 && Math.abs(at(wide, far, 0, 200)) < 2, 'cells of more than a metre, same line: ' + at(wide, far, 0, 200));
  assert.deepEqual(run(openSky([{ pos: new Float32Array(0), idx: null, take: true }])), [null]);
}

// 4-1. The byte: no answer (0) reads far under cover, the edge is exact, and each step is 6% of the distance at most.
assert.ok(skyMetres(0) < -500); assert.equal(skyMetres(255), skyMetres(0), 'a slot another shader left at 1 is no answer either');
assert.equal(skyMetres(skyByte(0)), 0); assert.equal(skyByte(1e6), 254); assert.equal(skyByte(-1e6), 2, 'as far one way as the other');
for (const m of [.02, .1, .5, 2, 9, 40, 170, 480]) for (const s of [1, -1]) assert.ok(Math.abs(skyMetres(skyByte(s * m)) - s * m) <= Math.max(.01, .035 * m), 'byte for ' + s * m + ' m: ' + skyMetres(skyByte(s * m)));

// 4-2. A shape pays for its answer on every frame, corner by corner, so one with only a doorstep of open ground gets none and
// keeps the old rule. The open ground is counted where it lies, however finely the shape is cut.
{
  const hall = part([slab(-20, 0, 20, 30, 8), slab(-20, 0, 20, 30, 30)]), floor = slab(-20, 0, 20, 30, .1);
  const step = part([floor, slab(-2, -3, 2, 0, 0)]), court = part([floor, slab(-4, -5, 4, 0, 0)]);
  assert.deepEqual(run(openSky([step, hall])), [null, null], '12 m2 of doorstep');
  assert.ok(run(openSky([step, hall], undefined, 0))[0], 'the same doorstep when no least is asked');
  const [sky] = run(openSky([court, hall]));
  assert.ok(sky && at(court, sky, 0, -3) > .5 && at(court, sky, 0, 15) < -5, '40 m2 of forecourt, and the floor behind it stays dry');
  assert.ok(run(openSky([part(slab(-3, -8, 3, -2, 0, .2)), hall]))[0], '36 m2 cut into triangles smaller than a cell');
  assert.equal(run(openSky([part(slab(-3, -6, 3, -2, 0, .2)), hall]))[0], null, '24 m2 cut as finely');
  assert.equal(run(openSky([part(slab(-3, -4, 3, 4, 0, .2)), hall]))[0], null, '48 m2, half of it under the hall');
  assert.ok(run(openSky([part(slab(-3, -6, 3, 4, 0)), hall]))[0], '60 m2 in two triangles, 36 of them open');
}

// 5. The work comes in many small steps, so the game can stop after 4 ms and go on in the next turn. The middle step is far
// below that on any machine (a single slow one may be the garbage collector).
{
  const it = openSky([part(slab(-60, -60, 60, 60, 0, 1)), part(slab(-30, -30, 30, 30, 20))]), took = [];
  for (let t = performance.now(), r = it.next(); !r.done; r = it.next()) { const now = performance.now(); took.push(now - t); t = now; }
  took.sort((a, b) => a - b);
  assert.ok(took.length > 20, 'steps ' + took.length); assert.ok(took[took.length >> 1] < 2, 'middle step ' + took[took.length >> 1].toFixed(2) + ' ms');
}

// 6. The shader: a near model reads aSky in the vertex stage and the old height rule stays beside it. Everything else keeps its text,
// and still has no texture read and no loop.
{
  const lit = () => ({ uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader });
  const u = { uSnCov: { value: 0 } }, HIGH = 'smoothstep(0.,1.5,uSnEye.y-dot(viewMatrix[1].xyz,vViewPosition)-uSnFoot)';
  const yard = lit(), far = lit(), odd = { ...lit(), vertexShader: 'void main(){}' };
  coverMaterial(new THREE.MeshStandardMaterial(), u, `*snF*max(smoothstep(-.75,.125,vSky),${HIGH})`).onBeforeCompile(yard);
  assert.match(yard.vertexShader, /attribute float aSky;\nvarying float vSky;/); assert.match(yard.vertexShader, /#include <begin_vertex>\nfloat skN=aSky>\.998\?-128\.:aSky\*255\.-128\.;vSky=sign\(skN\)\*0\.25\*\(exp2\(abs\(skN\)\*0\.086\d+\)-1\.\);/, 'metres from one byte');
  assert.match(yard.fragmentShader, /varying float vSky;/); assert.equal(yard.fragmentShader.split('max(smoothstep(-.75,.125,vSky),').length, 3, 'snow and rain both');
  coverMaterial(new THREE.MeshStandardMaterial(), u, '*snF*' + HIGH).onBeforeCompile(far);
  assert.equal(far.vertexShader, THREE.ShaderLib.standard.vertexShader); assert.ok(!far.fragmentShader.includes('vSky'));
  // wet ground far away is an even sheen instead of pools smaller than a pixel: only on the ground of near models
  assert.match(yard.fragmentShader, /mix\(\.36,\.2,snF\*mix\(smoothstep\(\.4,\.62,snG\),\.5,min\(1\.,8\.\*length\(fwidth\(snQ\)\)\)\)\)/);
  assert.match(far.fragmentShader, /mix\(\.36,\.2,snF\*smoothstep\(\.4,\.62,snG\)\)/); assert.ok(!far.fragmentShader.includes('fwidth(snQ)'));
  coverMaterial(new THREE.MeshStandardMaterial(), u, '*snF*max(vSky,0.)').onBeforeCompile(odd);
  assert.equal(odd.vertexShader, 'void main(){}'); assert.match(odd.fragmentShader, /#define vSky -9\.\n/, 'a vertex stage without the hook is under cover: the old rule');
  assert.ok(!/texture|sampler|discard|for\s*\(/.test(COVER_GLSL.join('\n')));
}

// 7. In the game: the ground of a near model is measured before its material changes, so the snow arrives in one piece. A far
// silhouette and a street of props are not measured. Clear weather does nothing at all.
{
  const geo = list => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); return g; };
  const mesh = (name, list, m = new THREE.MeshStandardMaterial()) => Object.assign(new THREE.Mesh(geo(list), m), { name });
  const near = Object.assign(new THREE.Group(), { name: 'lm-near-some-hall' }), far = mesh('lm-far-some-hall', slab(-9, -9, 9, 9, 0)), street = Object.assign(new THREE.Group(), { name: 'lm-near-some-street' });
  const plaza = mesh('mesh_0', slab(-40, -20, 40, 20, 0)), hall = mesh('mesh_1', [slab(-60, -30, 0, 30, 8), slab(-60, -30, 0, 30, 30)]), glass = mesh('mesh_2', slab(0, -20, 10, 20, 4), new THREE.MeshStandardMaterial({ transparent: true }));
  const jets = mesh('fountain-jets', slab(20, -20, 40, 20, 2)), stall = mesh('mesh_0', slab(-2, -2, 2, 2, 0));
  near.position.set(100, 30, -50); near.rotation.y = .4; near.add(plaza, hall, glass, jets); street.add(stall);
  const scene = new THREE.Scene(); scene.add(near, far, street); scene.updateMatrixWorld(true);
  const compiled = [];
  let walks = 0;
  globalThis.__game = { THREE, camera: new THREE.PerspectiveCamera(), scene: { traverseVisible(f) { walks++; scene.traverseVisible(f); } },
    renderer: { compile: o => compiled.push([o.material.customProgramCacheKey(), !!o.geometry.attributes.aSky]), properties: { get: () => ({ currentProgram: { isReady: () => true } }) } } };
  const snow = { value: 0 }, wet = { value: 0 }, sync = start(snow, wet);
  sync(); assert.equal(walks, 0, 'clear: the scene is not even looked at');
  wet.value = .8; sync(); sync();
  await new Promise(r => setTimeout(r, 900));
  const sky = plaza.geometry.attributes.aSky;
  assert.ok(sky && sky.normalized && sky.array instanceof Uint8Array && sky.count === 6, 'one byte a corner');
  const P = { pos: plaza.geometry.attributes.position.array };
  assert.ok(at(P, sky.array, 20, 0) > 5 && at(P, sky.array, -10, 0) < -5, 'measured in the model\'s own frame, whatever way it is turned');
  assert.ok(at(P, sky.array, 5, 0) < -1, 'under the glass roof'); assert.ok(at(P, sky.array, 30, 0) > 5, 'water jets are no roof');
  for (const o of [hall, glass, jets, far, stall]) assert.ok(!o.geometry.attributes.aSky, o.name + ' of ' + (o.parent.name || 'scene'));
  const keyOf = o => compiled.find(c => c[0] === o.material.customProgramCacheKey());
  assert.match(plaza.material.customProgramCacheKey(), /cover1\*snF\*max\(smoothstep\(-\.75,\.125,vSky\),smoothstep\(0\.,1\.5,/);
  assert.ok(keyOf(plaza)[1], 'its ground was known when its program was built');
  assert.ok(!far.material.customProgramCacheKey().includes('vSky')); assert.match(far.material.customProgramCacheKey(), /cover1\*snF\*smoothstep/);
  assert.equal(stall.material.customProgramCacheKey().split('cover1')[1], '', 'street props: everywhere, as before');
  assert.equal(glass.material.customProgramCacheKey(), new THREE.MeshStandardMaterial().customProgramCacheKey(), 'glass takes nothing');
  // a model that arrives later with materials already changed (shared ones) is measured too
  const late = Object.assign(new THREE.Group(), { name: 'lm-near-late-hall' }), court = mesh('mesh_0', slab(-5, -5, 5, 5, 0, 2), plaza.material);
  late.add(court); scene.add(late); scene.updateMatrixWorld(true);
  const before = compiled.length; sync();
  await new Promise(r => setTimeout(r, 300));
  assert.ok(court.geometry.attributes.aSky, 'late arrival'); assert.equal(compiled.length, before, 'and nothing is compiled for it');
  // WebGPU has no format for a single byte: there the same numbers arrive as floats
  globalThis.__game.renderer.isWebGPURenderer = true;
  const float = Object.assign(new THREE.Group(), { name: 'lm-near-float-hall' }), yard = mesh('mesh_0', slab(-5, -5, 5, 5, 0, 2), plaza.material);
  float.add(yard); scene.add(float); scene.updateMatrixWorld(true); sync();
  await new Promise(r => setTimeout(r, 300));
  const { aSky } = yard.geometry.attributes, bytes = court.geometry.attributes.aSky;
  assert.ok(aSky.array instanceof Float32Array && !aSky.normalized && aSky.itemSize === 1);
  assert.deepEqual([...aSky.array].map(v => Math.round(v * 255)), [...bytes.array], 'the shader reads the same number');
  wet.value = 0;
}
console.log('plaza-weather ok');
process.exit(0);
