// Textures that show one image share one picture on the graphics card. Runs without a browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DataTexture, SRGBColorSpace } from 'three';
import { holdPlaces, sharePictures } from '../src/webgpu/pictures.js';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';

const log = [], known = new Map();
const backend = {
  get(o) { if (!known.has(o)) known.set(o, {}); return known.get(o); }, delete: o => known.delete(o),
  createTexture(t) { log.push('create'); Object.assign(this.get(t), { texture: { n: log.length }, textureDescriptorGPU: {}, initialized: true }); },
  updateTexture() { log.push('upload'); }, generateMipmaps() { log.push('mips'); },
  destroyTexture(t) { log.push('destroy'); this.delete(t); },
};
const { createTexture } = backend, stats = sharePictures(backend);
assert.notEqual(backend.createTexture, createTexture);
const size = { width: 2, height: 2, depth: 1, levels: 2 };
const draw = (t, o = size) => { if (!backend.get(t).initialized) backend.createTexture(t, { ...o }); backend.updateTexture(t, o); backend.generateMipmaps(t); return backend.get(t).texture; };
const took = fn => { log.length = 0; const r = fn(); return [r, log.join(' ')]; };

const a = new DataTexture(new Uint8Array(16), 2, 2); a.needsUpdate = true;
const b = a.clone(), c = a.clone(); b.repeat.set(3, 3); c.colorSpace = SRGBColorSpace;
const [one, first] = took(() => draw(a));
assert.equal(first, 'create upload mips');
assert.deepEqual(took(() => draw(b)), [one, ''], 'a clone uploads nothing');
assert.equal(stats.saved, 1);
const [other, second] = took(() => draw(c));
assert.ok(other !== one && second === 'create upload mips', 'another colour space is another picture');
// A change made through one clone reaches the other, once.
b.image.data[0] = 9; b.needsUpdate = true;
assert.deepEqual([took(() => draw(b))[1], took(() => draw(a))[1]], ['upload mips', '']);
// A part written straight into the picture, as the new letters of the signs are, makes its smaller copies again, once.
stats.painted(a); assert.deepEqual([took(() => backend.generateMipmaps(a))[1], took(() => backend.generateMipmaps(b))[1]], ['mips', '']);
stats.painted(new DataTexture(null, 2, 2));
// The picture stays until the last texture is gone, and can come back.
assert.equal(took(() => backend.destroyTexture(a))[1], '');
assert.equal(backend.get(b).texture, one);
assert.equal(took(() => backend.destroyTexture(b))[1], 'destroy');
assert.equal(took(() => draw(a))[1], 'create upload mips');
// Pictures that the renderer draws into are left alone.
const target = new DataTexture(null, 2, 2); target.isRenderTargetTexture = true;
const twin = target.clone(); twin.isRenderTargetTexture = true;
assert.notEqual(draw(target), draw(twin));
// A picture that is not there yet has its place held on the card, and is sent once it is there. One thrown away is let go.
{
  const card = new Map(), notes = new Map(), of = (m, o) => { if (!m.has(o)) m.set(o, {}); return m.get(o); }, wait = ms => new Promise(r => setTimeout(r, ms));
  let blanks = 0, asked = 0;
  const textures = { has: t => notes.has(t), get: t => of(notes, t), updateTexture(t) { const d = this.get(t); if (t.image.complete !== false) { of(card, t).texture = {}; d.isDefaultTexture = false; } return d.generation = t.version; } };
  holdPlaces(textures, { get: t => of(card, t), createDefaultTexture(t) { blanks++; of(card, t).texture = { blank: true }; } }, { every: 5, tries: 20 });
  const late = () => { const t = { version: 1, image: { complete: false }, set needsUpdate(_) { this.version++; } }; return t; };
  const ready = { version: 1, image: {} }, target = { version: 1, image: { complete: false }, isRenderTargetTexture: true }, [one, two] = [late(), late()];
  textures.updateTexture(ready); textures.updateTexture(target); assert.equal(blanks, 0, 'pictures that are there, and targets, are left alone');
  textures.updateTexture(one); textures.updateTexture(two); assert.ok(card.get(one).texture.blank && notes.get(one).isDefaultTexture && blanks === 2);
  await wait(30); assert.equal(one.version, 1, 'not sent while it is not there');
  notes.delete(two); one.image = {}; two.image = { get complete() { asked++; } };
  await wait(40); assert.equal(one.version, 2, 'asked for again, once'); assert.ok(two.version === 1 && asked === 0, 'one thrown away is not woken');
  textures.updateTexture(one); assert.ok(!card.get(one).texture.blank); await wait(20); assert.equal(one.version, 2);
}
// A slow upload can outlast the short polling window. Use a logical clock, including a disposed
// texture and one whose card was replaced before the old timer woke up.
{
  const wait = globalThis.setTimeout, jobs = [], card = new Map(), notes = new Map();
  const late = () => ({ version: 1, image: { complete: false }, set needsUpdate(_) { this.version++; } });
  const alive = late(), gone = late(), reused = late();
  const textures = {
    has: t => notes.has(t), get: t => notes.get(t),
    updateTexture(t) { if (!notes.has(t)) notes.set(t, {}); return t.version; },
  };
  const backend = { get: t => card.get(t) || {}, createDefaultTexture(t) { card.set(t, { texture: {} }); } };
  const tick = () => jobs.splice(0).map(([fn, delay, ...args]) => { fn(...args); return delay; });
  try {
    globalThis.setTimeout = (...job) => jobs.push(job);
    holdPlaces(textures, backend);
    for (const t of [alive, gone, reused]) textures.updateTexture(t);
    for (let i = 0; i < 100; i++) tick();
    assert.equal(alive.version, 1);
    const delay = tick();
    notes.delete(gone);
    notes.set(reused, { isDefaultTexture: true });
    for (const t of [alive, gone, reused]) t.image = {};
    tick();
    assert.equal(alive.version, 2, 'a picture arriving after ten seconds must wake its binding');
    assert.deepEqual([gone.version, reused.version, jobs.length], [1, 1, 0]);
    assert.ok(delay.length && delay.every(ms => ms > 100 && ms <= 2000), 'long waits back off');
  } finally { globalThis.setTimeout = wait; }
}
// The store can only be made once the graphics card is open. A slow card and quick files once left every tile to itself.
{
  const file = fileURLToPath(new URL('../src/main.js', import.meta.url)), text = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n'), main = webgpuPlugin().transform(text, file).code;
  assert.equal(webgpuPlugin().transform(text.replaceAll('\n', '\r\n'), file).code, main, 'a checkout on Windows builds the same page');
  const wait = main.indexOf('    rendererReady(),\n'), made = main.indexOf('streamer = createChunkStreamer(');
  assert.ok(wait > 0 && made > wait, 'the city is made before the graphics card is open');
}
// Every helper that a shader of the game reads a batch with must be known to the port, or its material is not built at all.
{
  const port = fs.readFileSync(new URL('../src/webgpu/ports/facade-patch.js', import.meta.url), 'utf8'), root = fileURLToPath(new URL('../public/', import.meta.url));
  for (const dir of ['props', 'props-ext', 'app-ext', 'npc', 'lib']) for (const name of fs.readdirSync(root + dir)) {
    if (!name.endsWith('.js')) continue;
    for (const [helper] of fs.readFileSync(`${root}${dir}/${name}`, 'utf8').matchAll(/get(Batching|Indirect)\w+(?=\()/g)) assert.ok(port.includes(`'${helper}()'`), `${dir}/${name}: ${helper} is missing in the port`);
  }
}
console.log('webgpu pictures: ok');
