// The modelled Gangnam blocks drawn together (public/app-ext/block-draw.js): shader text, tables of values, batching and handing back.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { prepareLandmarkMaterial } from '../src/surface-highlights.js';
import fs from 'node:fs';
import { HIDDEN, NUDGE, ORDER, probe, tables, tabulate, blockShader, createBlockDraw } from '../public/app-ext/block-draw.js';

// Values that differ become tables, the rest of a declaration stays.
{
  const code = tabulate('uniform bool uA,uB;uniform vec2 uList[7];uniform highp float uSnFoot;float f(int i){return uB?uList[i+1].x*uSnFoot:uAll;}', ['uB', 'uList', 'uSnFoot'], 16);
  assert.match(code, /uniform\s+bool uA;/);
  assert.match(code, /uniform\s+bool uB\[16\];/);
  assert.match(code, /uniform\s+vec2 uList\[112\];/);
  assert.match(code, /uniform highp float uSnFoot\[16\];/);
  assert.ok(code.includes('return uB[blockId]?uList[blockId*7+i+1].x*uSnFoot[blockId]:uAll;'), code);
  const shared = { value: 1 };
  assert.deepEqual(tables([{ uniforms: { a: shared, b: { value: false }, c: { value: [1, 2] } } }, { uniforms: { a: shared, b: { value: true }, c: { value: [1, 2] } } }]), { b: [[0], [1]] });
  assert.equal(tables([{ uniforms: { t: { value: {} } } }, { uniforms: { t: { value: {} } } }]), null);
}

let up = null; // the picture last sent to the card
const image = () => ({ width: 1024, height: 1024 });
const frontage = new THREE.Texture();
const block = (id, sheet = image()) => {
  const group = new THREE.Group(); group.name = 'lm-near-' + id;
  const map = new THREE.Texture(sheet); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.repeat.set(3, 4); map.offset.set(.1, .2);
  const lit = map.clone(); lit.channel = 1;
  const add = (name, extra, glow) => {
    const g = new THREE.BoxGeometry(10, 20, 10); g.setAttribute('uv1', g.attributes.uv.clone());
    const m = new THREE.MeshStandardMaterial({ name, map, ...extra });
    if (glow) { m.emissive.set(0xffffff); m.emissiveMap = glow; m.emissiveIntensity = .5; }
    if (name === 'Sky glazing') g.setAttribute('aPane', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(2), 4));
    prepareLandmarkMaterial(m, undefined, { value: 0 }, name === 'Sky glazing' ? frontage : null, id);
    const o = new THREE.Mesh(g, m); o.receiveShadow = !glow; group.add(o);
    return o;
  };
  add('Window frames', { roughness: .34, metalness: .32 });
  add('Recessed lights', { roughness: .37, metalness: .1 }, map.clone());
  add('Masonry', { roughness: .66, metalness: .03 });
  add('Sky glazing', { roughness: .24, metalness: .04 }, lit);
  return group;
};

// The text of every kind keeps no trace of the single picture and its numbers.
for (const o of block('gangnam-crossing').children) {
  const m = o.material, s = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
  m.onBeforeCompile(s);
  blockShader(s, THREE.ShaderChunk, m.name === 'Sky glazing' ? ['uCrossingAtlas'] : [], 16, m.name === 'Sky glazing');
  const f = s.fragmentShader;
  assert.ok(!/texture(2D|Lod|Size)?\s*\(\s*(map|emissiveMap)\s*,/.test(f), m.name + ': reads the array texture everywhere');
  assert.ok(!/\bemissive\b/.test(f) && !/=\s*(roughness|metalness)\s*;/.test(f), m.name + ': numbers come from the table');
  assert.ok(/blockTexel\(\s*vMapUv\s*\)/.test(f) && f.includes('#define receiveShadow') && s.vertexShader.includes('blockId=int(getIndirectIndex(gl_DrawID))'));
  if (m.name === 'Sky glazing') assert.ok(f.includes('if (uCrossingAtlas[blockId])') && s.vertexShader.includes('uv1*blockUv1'));
}
assert.equal(probe(block('gangnam-city').children[3].material).text, probe(block('gangnam-crossing').children[3].material).text, 'blocks share one shader text');

// A small world: three blocks, a stand-in renderer and frames by hand.
const frames = []; globalThis.requestAnimationFrame = f => frames.push(f);
const run = n => { while (n-- && frames.length) frames.shift()(); };
const scene = new THREE.Scene(), root = new THREE.Group(); root.name = 'seoul-hero-landmarks'; scene.add(root);
const blocks = ['gangnam-crossing', 'gangnam-city', 'gangnam-kb'].map(id => block(id));
blocks.forEach((b, i) => { b.position.set(4000 + i * 40, 20, 7000); root.add(b); });
const ahead = block('gangnam-avenue'); ahead.visible = false; root.add(ahead); // fetched ahead of time
scene.updateMatrixWorld(true);
const copied = [], state = new Map();
const renderer = { properties: { get: k => state.get(k) || (state.set(k, {}), state.get(k)) }, extensions: { has: () => true }, domElement: new EventTarget(), state: { bindTexture() {}, unbindTexture() {} },
  initTexture: t => { up = t; }, copyTextureToTexture: (a, b, r, at) => { assert.equal(up, a, "on the card before it is copied"); copied.push(at.z); }, compile() {}, getContext: () => ({ generateMipmap() {} }) };
assert.equal(createBlockDraw({ THREE, scene, renderer: { ...renderer, extensions: { has: () => false } } }), null, 'without multi-draw nothing changes');
const measured = blocks[0].children[2].geometry;
const early = new THREE.BufferAttribute(new Float32Array(measured.attributes.position.count).fill(42), 1);
measured.setAttribute('aSoil', early);
const draw = createBlockDraw({ THREE, scene, renderer });
let now = 0; const tick = () => draw.tick(now += 1000);
tick(); tick(); assert.equal(frames.length, 0, 'waits for a moment without new models'); tick();
run(2000); assert.ok(!draw.busy);
assert.deepEqual(draw.pages.map(p => p.kind + p.items.length).sort(), ['frames6', 'glass3', 'stone3']);
assert.ok(draw.pages.every(p => p.order.version > 0 && p.places.version > 0), 'tables go up even when the order never changes');
assert.deepEqual(copied, [0, 1, 2]);
// The blocks are drawn before the plain buildings they stand around, which are then not shaded behind them.
// three sorts the opaque pass by draw order first, then by the age of the material, then by distance.
{
  const sorted = (a, b) => a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.z - b.z;
  const plain = { renderOrder: 0, material: { id: 1 }, z: 0 }; // an old material of the map tiles, right at the camera
  for (const p of draw.pages) {
    assert.equal(p.mesh.renderOrder, ORDER, p.kind);
    assert.ok(sorted({ renderOrder: p.mesh.renderOrder, material: p.mesh.material, z: 900 }, plain) < 0, p.kind + ' comes before the map tiles');
    assert.ok(sorted({ renderOrder: 0, material: p.mesh.material, z: 900 }, plain) > 0, p.kind + ' came after them without an order of its own');
    // First in line, a block keeps the pixels where its depth equals that of a later draw: one step nearer, no slope.
    const m = p.mesh.material;
    assert.deepEqual([m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits], [true, 0, NUDGE], p.kind);
  }
  assert.ok(ORDER < 0 && ORDER > -1 && NUDGE === -1, 'before the map tiles, behind what asks to be first with -1 or less, and no nearer than one step');
  // The kinds keep the order they had among themselves: one draw order, so the age of their materials decides.
  assert.equal(new Set(draw.pages.map(p => p.mesh.renderOrder)).size, 1);
  // Nothing of the map tiles asks for an earlier place: their pools take 0 or the order of their material.
  const tiles = fs.readFileSync('src/streamer.js', 'utf8');
  const orders = [...tiles.matchAll(/(?:renderOrder|userData\.ro)\s*[:=]\s*(-?[\d.]+)/g)].map(m => +m[1]);
  assert.ok(orders.length >= 4 && Math.min(...orders) >= 0, 'draw orders of the map tiles: ' + orders);
}
const parts = blocks.flatMap(b => b.children);
assert.ok(parts.every(o => o.layers.mask === 1 << HIDDEN), 'the models stay in the scene, unseen');
assert.ok(ahead.children.every(o => o.layers.mask === 1), 'a model still too far away costs nothing');

const camera = new THREE.PerspectiveCamera(60, 1, .5, 5000); camera.position.set(4000, 30, 7060); camera.lookAt(4000, 30, 7000); camera.updateMatrixWorld();
const show = (occluded, page = 'glass') => { const p = draw.pages.find(p => p.kind === page); p.mesh.onBeforeRender({ occluded }, scene, camera); return p; };
// A block goes out in parts (block-parts.js). How many blocks have at least one part in the picture?
const drawn = p => new Set(p.order.image.data.subarray(0, p.mesh._multiDrawCount)).size;
let page = show();
assert.equal(drawn(page), 2, 'the block outside the view is left out');
assert.equal(page.order.image.data[0], 0, 'nearest first');
assert.equal(drawn(show(o => o.parent === blocks[0])), 1, 'a block behind others is left out');
const at = new THREE.Vector3(5, 10, 5).applyMatrix4(new THREE.Matrix4().fromArray(page.places.image.data, 16)).applyMatrix4(page.mesh.matrixWorld);
assert.ok(at.distanceTo(new THREE.Vector3(4045, 30, 7005)) < .001, 'each part keeps its place');
assert.equal(page.parts[1], .5, 'night light follows the model');
blocks[0].children[3].material.emissiveIntensity = 1.2; show(); assert.ok(Math.abs(page.parts[1] - 1.2) < 1e-6);
assert.deepEqual([...draw.pages.find(p => p.kind === 'frames').suns.subarray(0, 4)], [1, 0, 1, 0], 'lights take no shadow, frames do');
blocks[0].visible = false; assert.equal(drawn(show()), 1); blocks[0].visible = true;

// Uploading the batch must release only its private copies, even before
// the next collection. The original geometry is still used for picking.
const owned = new Set();
const isReleased = a => !a.byteLength;
const source = parts.map(o=>o.geometry.attributes.position.array);
for (const p of draw.pages) {
  const g = p.mesh.geometry;
  owned.add(g);
  for (const [k, a] of [...Object.entries(g.attributes),['index', g.index]]) {
    const bytes = a.array, n = a.count;
    assert.ok(bytes.length);
    a.onUploadCallback();
    assert.equal(a.count,n);
    if (k === 'aSoil') assert.ok(bytes.byteLength && a.array === bytes);
    else {
      assert.equal(a.array.byteLength,0);
      if (ArrayBuffer.prototype.transfer) assert.ok(isReleased(bytes),'the old upload should not wait for GC');
    }
  }
}
assert.ok(source.every(a=>a.byteLength));
// Street dirt is measured later. A see-through part goes back to its own mesh.
const stone = blocks[1].children[2], soil = new THREE.BufferAttribute(new Float32Array(stone.geometry.attributes.position.count).fill(99), 1); soil.needsUpdate = true;
stone.geometry.setAttribute('aSoil', soil); stone.material.transparent = true; tick();
const stones = draw.pages.find(p => p.kind === 'stone');
const dirt = stones.mesh.geometry.attributes.aSoil;
assert.equal(dirt.usage, THREE.DynamicDrawUsage);
assert.equal(dirt.array[stones.items[0].base], 42);
assert.equal(dirt.array[stones.items[1].base], 99);
assert.deepEqual(dirt.updateRanges, [{ start: stones.items[1].base, count: soil.count }], 'already present at assembly, no second copy');
tick(); assert.equal(dirt.version, 1, 'unchanged blocks do not dirty the page');
const revised = early.clone();
revised.array.fill(68);
measured.setAttribute('aSoil', revised);
tick(); assert.equal(dirt.array[stones.items[0].base], 68, 'replacement with the same version');
revised.array.fill(83); revised.needsUpdate = true;
tick(); assert.equal(dirt.array[stones.items[0].base], 83, 'later measurement');
assert.equal(dirt.version, 3);
assert.equal(stone.layers.mask, 1); assert.equal(drawn(show(null, 'stone')), 1);
stone.material.transparent = false; tick(); assert.equal(stone.layers.mask, 1 << HIDDEN);

// Snow changes the materials one by one. The page follows once all of a kind have changed.
const glass = parts.filter(o => o.material.name === 'Sky glazing'), before = draw.pages.find(p => p.kind === 'glass').mesh.material;
const snow = (o, foot) => { const m = o.material, f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.uniforms.uSnFoot = { value: foot }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnFoot;'); }; };
snow(glass[0], 1); snow(glass[1], 2); tick(); run(50); assert.equal(draw.pages.find(p => p.kind === 'glass').mesh.material, before);
blocks[2].visible = false; tick(); run(50);
const white = draw.pages.find(p => p.kind === 'glass'), look = white.mesh.material; assert.notEqual(look, before);
assert.equal(glass[2].layers.mask, 1, 'one out of view that has not changed yet waits on its own mesh');
snow(glass[2], 3); blocks[2].visible = true; tick(); run(50); tick(); assert.notEqual(white.mesh.material, look); assert.equal(glass[2].layers.mask, 1 << HIDDEN);
assert.ok(white.mesh.material.polygonOffsetUnits === NUDGE && white.mesh.renderOrder === ORDER, 'a repainted page keeps its place in line and in depth');
{ const s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; white.mesh.material.onBeforeCompile(s); assert.deepEqual([...s.uniforms.uSnFoot.value.subarray(0, 3)], [1, 2, 3], 'each block keeps its own height for snow'); }

// Models that left are skipped, and switching off gives everything back.
blocks[2].removeFromParent(); for (const o of [...blocks[2].children]) o.removeFromParent(); show();
draw.enabled = false; assert.ok(blocks.slice(0, 2).flatMap(b => b.children).every(o => o.layers.mask === 1)); assert.equal(show().mesh._multiDrawCount, 0);
const gone = [];
globalThis.__koopRest = { discard(g) { gone.push(g); } };
draw.dispose(); draw.dispose();
assert.equal(gone.length,owned.size);
assert.deepEqual(new Set(gone),owned);
assert.ok(source.every(a=>a.byteLength));
delete globalThis.__koopRest;
assert.ok(!scene.children.some(o => /^gangnam-blocks/.test(o.name)));
console.log('[PASS] Gangnam blocks in one draw for each kind of part');
process.exit(0);
