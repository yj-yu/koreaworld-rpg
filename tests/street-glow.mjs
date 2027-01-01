// Lamp light as one map: shader patch, sources, falloff, when it is drawn again.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFarShadow, createStreetGlow, FRONT, MAST, falloff, frontLight, unsigned, glowSources, lampLevel, openShare, patchGlow, signGroups, signLights } from '../public/app-ext/street-glow.js';
import { patchChunks } from '../public/app-ext/far-shadow.js';

const squeeze = s => s.replace(/[ \t]+/g, ' ').replace(/ ?([=+*?:,;(){}<>&-]) ?/g, '$1');
const { lights_fragment_begin, shadowmap_pars_fragment } = THREE.ShaderChunk;
for (const pack of [s => s, squeeze]) {
  const chunk = { lights_fragment_begin: pack(lights_fragment_begin), shadowmap_pars_fragment: pack(shadowmap_pars_fragment) };
  assert.ok(patchGlow(chunk), 'the spot light loop was found');
  const once = chunk.lights_fragment_begin;
  const pars = chunk.shadowmap_pars_fragment, original = pack(shadowmap_pars_fragment);
  const pc = s => s.slice(s.indexOf('getPointShadow'));
  assert.equal(pc(pars), pc(original), 'a cube map has a separate filter');
  const disk = pars.slice(pars.indexOf('float getShadow'), pars.indexOf('float getPointShadow'));
  assert.doesNotMatch(disk, /gl_FragCoord/, 'turning the camera must not rotate the sun filter');
  assert.equal(disk.match(/shadowCoord\.xy\s*[+-]\s*sun[AB]\b/g)?.length, 4, 'four comparisons about the same centre');
  assert.ok(patchGlow(chunk));
  assert.equal(chunk.lights_fragment_begin, once, 'patching twice changes nothing');
  assert.equal(chunk.shadowmap_pars_fragment, pars);
  assert.ok(patchChunks(chunk), 'the wide shadow still finds its place');
}
assert.equal(patchGlow({ lights_fragment_begin: 'void' }), false, 'unknown text is left alone');
{
  const chunk = { lights_fragment_begin, shadowmap_pars_fragment: 'future shader' };
  assert.ok(patchGlow(chunk));
  assert.equal(chunk.shadowmap_pars_fragment, 'future shader');
  const fallback = createFarShadow({ THREE: { ShaderChunk: { lights_fragment_begin: 'void' } }, renderer: { isWebGLRenderer: true }, sun: { castShadow: false } });
  fallback.update(0, 0, 0, 0);
}

assert.equal(falloff(0, 10), 1);
{ // A pool to be seen under a boulevard mast, the road between masts (30 m apart) as dark as with the even spread alone.
  const even = r => (1 + .75 * (r / MAST) ** 2) ** -1.5, screen = g => g / (1 + .3 * g), sum = (f, x) => [-60, -30, 0, 30, 60].reduce((s, m) => s + f(Math.abs(x - m)), 0);
  const under = screen(sum(r => falloff(r, MAST), 0)) / screen(sum(even, 0)), between = screen(sum(r => falloff(r, MAST), 15)) / screen(sum(even, 15));
  assert.ok(under > 1.33 && under < 1.6, `under the mast ${under.toFixed(2)} times`); assert.ok(between < 1.12, `between masts ${between.toFixed(2)} times`);
}
assert.ok(falloff(10, 10) > .4 && falloff(30, 10) < .15);
assert.equal(openShare(20), 1); assert.equal(openShare(9), 1);
assert.ok(openShare(24) < openShare(22.5) && openShare(4) === .2, 'shops close overnight');

// Lamps come on around the real sunset, not when the sunset sky begins.
assert.ok(lampLevel('sunset', 16.3, 17.3) < .3 && lampLevel('sunset', 17.6, 17.3) > .95);
assert.equal(lampLevel('sunset', 12, 17.3), .6, 'a sunset chosen by hand');
assert.deepEqual([7.25, 7.75, 9, 3].map(h => lampLevel('morning', h, 17.3, 7.72)), [1, 0, 0, 0], 'lamps go out at sunrise');
assert.equal(lampLevel('morning', 7.3), 0, 'sun times not loaded yet');
assert.deepEqual([lampLevel('night', 22, 17.3), lampLevel('noon', 12, 17.3)], [1, 0]);

const lamp = { x: 0, z: 0, hx: 3, hz: 0, y: 5 };
const list = glowSources([lamp, { ...lamp, tee: true }], [[{ hx: 9, hz: 9, y: 5, h: 5.2, dim: .3 }], []], [[1, 2, 8, '', 0, 0, 1, 1], [1, 2, 11, '', 0, 0, 1, 2]]);
assert.deepEqual(list.map(s => [s.x, s.w]), [[3, 0], [0, 0], [9, 0], [1, 1]], 'only ground floor signs light the pavement');

{ // A media pole: its painted screen is found by colour, the dark mast under it is not, and it lights the paving around it.
  const { screenSpots } = await import('../public/props-ext/media-poles.js');
  const pole = new THREE.BufferGeometry(), screen = [.5, .5, .8], mast = [.1, .1, .1];
  pole.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 4, 0, .5, 4, 0, .5, 12, 0, -.5, 12, 0, 6, 0, 0], 3));
  pole.setAttribute('color', new THREE.Float32BufferAttribute([screen, screen, screen, screen, mast].flat(), 3));
  const at = new THREE.Mesh(pole); at.position.set(100, 20, 50); at.updateMatrixWorld();
  assert.deepEqual(screenSpots(at, () => 19), [{ x: 100, z: 50, y: 19 }]);
  const [s] = glowSources([], [], [], 1, [], screenSpots(at, () => 19));
  assert.ok(s.w === 2 && s.k < 1, 'weaker than a street lamp, in its own colour');
}
assert.deepEqual(glowSources([], [], [[0, 0, 3, '', 0, 0, 1, 1], [0, 0, 3, '', 0, 0, 1, 1, .5]]).map(s => +s.k.toFixed(2)), [+(FRONT * 1.2).toFixed(2), +(FRONT * .5).toFixed(2)], 'a row can scale its light');
assert.equal(glowSources([], [], [[0, 0, 3, '', 0, 0, 1, 1, 1, 1, true]], .2)[0].k, FRONT, 'a list with its own hours is not dimmed again');
assert.notEqual(frontLight([[0, 0, 3, '', 0, 0, 1, 1, .5]]), frontLight([[0, 0, 3, '', 0, 0, 1, 1]]), 'other shops lit, other sum');
{ // Painted shops count where no sign on the same wall stands for them. A front still lights the kerb 4.5 m away.
  const sign = [0, 0, 3, '', 0, 0, 1, 1], at = (x, z, nz = 1) => [x, z, 3, '', 0, 0, nz, 1];
  assert.deepEqual(unsigned([sign], [at(2, 0), at(2, 0, -1), at(9, 0)]).map(p => [p[0], p[6]]), [[2, -1], [9, 1]]);
  const [f] = glowSources([], [], [sign]), light = z => f.k * falloff(z - f.z, f.h) * Math.max(0, 1 - ((z - f.z) / f.r) ** 2) ** 2;
  assert.ok(light(4.5) > .4 * light(1.4) && light(9) < .15 * light(1.4), 'reaches the kerb and ends on the road');
}

{ // Boards above the shop fronts light the street in front of their wall. Two on one wall shine as one, low ones belong to the front.
  const board = (x, y, nz = 1, hw = 1.5) => [x, 0, y, y + 1, hw, 0, nz], ground = () => 10;
  const lit = (...rows) => signLights(signGroups([rows.flat()], [], 0, 0), ground);
  assert.equal(lit(board(1, 12.5)).length, 0, 'the board of the ground floor');
  const [one] = lit(board(1, 16)), [two] = lit(board(1, 16), board(3, 16)), [high] = lit(board(1, 24));
  assert.ok(one.z > 2 && one.y === 10 && one.k > .1 && one.k < .4, 'in front of the wall, weaker than a street lamp');
  assert.ok(Math.abs(two.k - 2 * one.k) < 1e-9 && lit(board(1, 16), board(3, 16)).length === 1);
  assert.ok(high.k < one.k / 4 && lit(board(1, 60)).length === 0, 'fades with height');
  assert.equal(lit(board(1, 16), board(1, 16, -1)).length, 2, 'two walls, two lights');
  assert.equal(lit(board(400, 16)).length, 0, 'far away');
  const [edge] = signLights(signGroups([], [[0, 0, 15, 17]], 0, 0), ground);
  assert.deepEqual([edge.x, edge.z], [0, 0], 'a board on edge shines both ways');
}

const scene = new THREE.Scene(), sun = new THREE.DirectionalLight();
sun.castShadow = true;
let drawn = 0;
const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true }, domElement: {}, getRenderTarget: () => null, setRenderTarget() {}, getClearAlpha: () => 1, getClearColor: c => c, setClearColor() {}, clear() {}, render() { drawn++; } };
const glow = createStreetGlow({ THREE, scene, sun, renderer });
assert.ok(!scene.children.some(o => o.isDirectionalLight), 'not mistaken for a sun');
const lights = { glow: 0, version: 1, lamps: [lamp], lowLamps: [[], []] };
const game = { streetlights: lights, clockH: () => 20 };
let now = 1e5;
const step = x => glow.update(x, 5, 0, now += 100, game);
assert.equal(step(0), false); assert.equal(glow.light.intensity, 0, 'no light by day'); assert.equal(lights.mapped, true);
lights.glow = 1;
assert.equal(step(0), true); assert.ok(glow.light.intensity > 1);
assert.equal(step(20), false, 'a short walk keeps the map'); assert.equal(step(60), true);
lights.version++; assert.equal(step(60), true, 'lamps were placed again');
assert.equal(drawn, 3);
lights.areaSigns = new Map([['street', [60, 0, 11, 12, 1.5, 0, 1]]]);
assert.equal(glow.update(60, 5, 0, now += 4000, game), true, 'boards that arrive later'); assert.equal(glow.update(60, 5, 0, now += 4000, game), false);
// The viewer stands in the middle of the map, north up.
const at = new THREE.Vector4(60, 5, -44, 1).applyMatrix4(glow.light.shadow.matrix);
assert.ok(Math.abs(at.x - .5) < 1e-6 && Math.abs(at.y - .55) < 1e-6);
// Phones draw no shadows. They keep the lamp light, in a smaller map.
const size = glow.target.width;
sun.castShadow = renderer.shadowMap.enabled = false;
assert.equal(step(60), true, 'drawn again at the other size'); assert.ok(glow.light.visible && lights.mapped && glow.target.width <= size / 2);
assert.equal(step(60), false);

// A phone can move from Low to High, and back to Low before either
// module arrives. On the next visit use only the current road tiles.
{
  const world = new THREE.Scene(), game = globalThis.__game;
  const phone = createFarShadow({ THREE: { ...THREE, ShaderChunk: { lights_fragment_begin: '' } }, scene: world, sun, renderer });
  const rows = [{ pts: [[0, 0], [8, 0]], ys: [4, 5], w: 8, bridge: true }];
  let reads = 0;
  globalThis.__game = { streamer: { roadsOfChunk(i, j) { reads++; return i === 0 && j === 0 ? rows : null; } } };
  try {
    const shadow = () => world.getObjectByName('viaduct-shade');
    const visit = (on, x) => {
      sun.castShadow = renderer.shadowMap.enabled = on;
      phone.update(x, 4, 0);
    };
    visit(false, 0); visit(true, 0); visit(false, 5000);
    await Promise.all([import('../public/app-ext/still-shadow.js'), import('../public/app-ext/deck-shade.js')]);
    visit(false, 0);
    assert.equal(reads, 0); assert.ok(!shadow(), 'late import while off');
    visit(true, 5000); assert.ok(!shadow());
    visit(true, 0); assert.ok(shadow());
    visit(false, 0); assert.ok(!shadow());
    visit(true, 0); assert.ok(shadow());
    visit(true, 5000); assert.ok(!shadow());
  } finally { globalThis.__game = game; }
}
console.log('street glow: ok');
