// How the realistic people reach the screen: pictures packed for the graphics chip, packs that lose nothing, light packs,
// and a store that forgets what nobody uses. PEOPLE_PACKS=<folder> also checks a set written by scripts/people/ship.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { FORMAT, squeeze, half, second } from '../public/people/squeeze.js';
import { createShelf, createStore, openPack } from '../public/people/pack.js';
import { useOf } from '../public/people/pictures.js';
import { WEAVES } from '../public/people/art.js';
import { readPack, writePack } from '../scripts/people/kpl.mjs';
import * as THREE from 'three';
import { roomProbe } from '../public/people/stage.js';

// In a room without a picture of its own people should not require a shader
// compilation or a render target just to get their reflection. Check the small
// cube against the former room colours integrated over the GGX lobe.
{
  const t = roomProbe({ Texture: THREE.Texture });
  assert.ok(t.isCubeTexture && t.isCompressedCubeTexture && t.isCompressedTexture && t.isPMREMTexture);
  assert.equal(t.mapping, THREE.CubeReflectionMapping);
  assert.equal(t.format, THREE.RGBAFormat);
  assert.equal(t.generateMipmaps, false);
  assert.ok(t.version > 0);
  assert.equal(t.image.length, 6);
  for (const k of [1, 4, 5]) assert.equal(t.image[k].mipmaps, t.image[0].mipmaps);
  // For V = N and a GGX half vector, L is its reflection of V. The old
  // 8 rows, sampled linearly, had three for the floor and two for the ceiling.
  function reference(height, roughness) {
    const a = roughness ** 4, bands = [[67, 57, 49], [152, 140, 128], [240, 227, 208]];
    const rgb = [0, 0, 0];
    let weight = 0;
    for (let r = 0; r < 96; r++) {
      const u = (r + .5) / (96 * (1 + a)), h2 = (1 - u) / (1 + (a - 1) * u), cos = 2 * h2 - 1;
      for (let p = 0; p < 48; p++) {
        const y = cos * height + Math.sqrt((1 - cos * cos) * (1 - height * height)) * Math.cos((p + .5) * Math.PI / 48);
        const row = 3.5 + Math.asin(y) * (8 / Math.PI);
        const mix = offset => Math.max(0, Math.min(1, row - offset));
        for (let c = 0; c < 3; c++) rgb[c] += cos * ((1 - mix(2)) * bands[0][c] + (mix(2) - mix(5)) * bands[1][c] + mix(5) * bands[2][c]);
        weight += cos;
      }
    }
    return rgb.map(x => x / weight);
  }
  for (const k of [0, 2, 3]) {
    const mips = t.image[k].mipmaps;
    assert.equal(mips.length, 5);
    for (const [lod, { data, width: n, height }] of mips.entries()) {
      assert.equal(n, 128 >> lod); assert.equal(height, n);
      assert.ok(data instanceof Uint8Array && data.length === 4 * n * n);
      for (const y of [0, n / 4, n / 2, n - 1]) {
        const x = n >> 1, v = (2 * y + 1) / n - 1;
        const up = (k === 2 ? 1 : k === 3 ? -1 : -v) / Math.sqrt(1 + 1 / (n * n) + v * v);
        const rgb = reference(up, THREE.PMREMGenerator.lodToRoughness(lod, mips.length - 1));
        const o = (y * n + x) * 4;
        assert.equal(data[o + 3], 255);
        for (let c = 0; c < 3; c++) assert.ok(Math.abs(data[o + c] - rgb[c]) < 3, [k, lod, y, c, data[o + c], rgb[c]].join('/'));
      }
    }
  }
  t.dispose();
}

// ---- pictures: read the blocks back the way a chip does
const bits = (b, o) => { let at = 0; return n => { let v = 0; for (let i = 0; i < n; i++, at++) v |= (b[o + (at >> 3)] >> (at & 7) & 1) << i; return v; }; };
const W4 = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64];
function bc7(b, o) { // mode 6: one line through the block, sixteen steps
  const r = bits(b, o); assert.equal(r(7), 64); const e = Array.from({ length: 4 }, () => [r(7), r(7)]), p = [r(1), r(1)], t = Array.from({ length: 16 }, (_, i) => r(i ? 4 : 3));
  return t.map(i => e.map(c => ((c[0] * 2 + p[0]) * (64 - W4[i]) + (c[1] * 2 + p[1]) * W4[i] + 32) >> 6));
}
function bc4(b, o) { const r = bits(b, o), a = r(8), z = r(8), step = i => (i === 0 ? a : i === 1 ? z : a > z ? ((8 - i) * a + (i - 1) * z) / 7 : i === 6 ? 0 : i === 7 ? 255 : ((6 - i) * a + (i - 1) * z) / 5); return Array.from({ length: 16 }, () => step(r(3))); }
const S = 64, wave = (x, y, k) => 128 + 60 * Math.sin(x / 9 + k) + 45 * Math.cos(y / 7 - k), picture = f => { const d = new Uint8ClampedArray(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) d.set(f(x, y), (y * S + x) * 4); return d; };
const cloth = picture((x, y) => { const g = wave(x, y, 0) + 12 * ((x * 7 + y * 13) % 5 - 2); return [g, g * .8 + 10, g * .6 + 25, 255]; }), slope = picture((x, y) => [wave(x, y, 0), wave(x, y, 1.3), 255, 255]);
const noise = (kind, use, src, read, channels) => {
  const b = squeeze(kind, use, src, S, S); assert.equal(b.length, S * S, 'one byte a pixel'); let sum = 0;
  for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) read(b, (y / 4 * S / 4 + x / 4) * 16).forEach((v, i) => { for (let c = 0; c < channels; c++) sum += (v[c] - src[((y + (i >> 2)) * S + x + (i & 3)) * 4 + c]) ** 2; });
  return 10 * Math.log10(255 ** 2 / (sum / (S * S * channels)));
};
assert(noise('bc', 'colour', cloth, bc7, 4) > 38, 'cloth keeps its colours'); assert(noise('bc', 'slope', slope, (b, o) => { const x = bc4(b, o), y = bc4(b, o + 8); return x.map((v, i) => [v, y[i]]); }, 2) > 42, 'folds keep their slopes');
// The phone formats were compared with an independent reader once (42 to 60 dB on our cloth, skin and folds); these are the same bytes.
const print = b => createHash('sha256').update(b).digest('hex').slice(0, 12); assert.equal(print(squeeze('astc', 'colour', cloth, S, S)), 'b2ce68d459fd'); assert.equal(print(squeeze('astc', 'slope', slope, S, S)), 'e1157552a1eb');
assert.deepEqual(FORMAT.bc.gl, [0x8E8D, 0x8DBD]); assert.deepEqual(FORMAT.astc.gl, [0x93D0, 0x9272]);
{ // strands of hair keep their share in alpha: it moves to green, and both survive packing like slopes do. A sheet without alpha stays as it is.
  const hair = picture((x, y) => [wave(x, y, 0), 7, 7, wave(x, y, 2)]), want = hair.slice(), sheet = picture((x, y) => [x, y, 0, 255]), same = sheet.slice(); second(hair); second(sheet); assert.deepEqual(sheet, same);
  for (let i = 0; i < hair.length; i += 4) assert(hair[i] === want[i] && hair[i + 1] === want[i + 3] && hair[i + 3] === 255); assert(noise('bc', 'pair', hair, (b, o) => { const x = bc4(b, o), y = bc4(b, o + 8); return x.map((v, i) => [v, y[i]]); }, 2) > 42, 'hair keeps its strands');
}
{ const h = half(cloth, S, S, false); assert.equal(h.w, 32); assert.equal(half(new Uint8ClampedArray(8).fill(9), 2, 1).h, 1); assert(Math.abs(h.data[0] - (cloth[0] + cloth[4] + cloth[S * 4] + cloth[S * 4 + 4]) / 4) <= 1); }
for (const [n, u] of [['jeans-f-c', 'colour'], ['jeans-f-n', 'slope'], ['strand', 'pair'], ['hairline', 'pair'], ['close', 'colour'], ['eye', 'colour'], ['marks', 'colour'], ['weave-knit', 'mask'], ['skin-f', 'colour']]) assert.equal(useOf(n), u, n);

// ---- packs: whatever order and folding the writer picks, the reader gives the same numbers back
const buffer = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const N = 300, arrays = [
  { name: 'position', type: 'i2', shape: [N, 3], step: .001, v: Int16Array.from({ length: N * 3 }, (_, i) => 30000 * Math.sin(i / 50)) }, { name: 'tie', type: 'u2', shape: [N, 4], v: Uint16Array.from({ length: N * 4 }, (_, i) => (i * 7919) % 65536) },
  { name: 'fold', type: 'i1', shape: [N, 3], v: Int8Array.from({ length: N * 3 }, (_, i) => (i * 37) % 256 - 128) }, { name: 'lod0', type: 'u4', shape: [N, 3], v: Uint32Array.from({ length: N * 3 }, (_, i) => i ^ 5) }, { name: 'w', type: 'f4', shape: [N], v: Float32Array.from({ length: N }, (_, i) => i / 7) }];
const bytes = writePack({ head: { kind: 'piece', sex: 'f' }, arrays }), opened = await openPack(buffer(Buffer.from(bytes))), again = readPack(Buffer.from(bytes)); assert.equal(opened.kind, 'piece');
for (const a of arrays) { const want = a.step ? Float32Array.from(a.v, x => x * a.step) : a.v; assert(opened.a[a.name].length === want.length && opened.a[a.name].every((x, i) => x === want[i]), a.name); assert(Buffer.from(again.arrays.find(x => x.name === a.name).v.buffer).equals(Buffer.from(a.v.buffer)), a.name); }

// ---- the store: one download each, the light pack where there is one, and room for the latest only
const asked = [], folder = { 'list.json': { v: 'abc', small: { kpl: ['coat'], webp: ['coat-c'] } } }, from = list => async (url, as) => { asked.push(url); const name = url.replace(/^x\/|\?.*$/g, ''); if (as === 'json') { if (!list) throw new Error('PackError list.json 404'); return folder[name]; } if (/gone/.test(name)) throw new Error(`PackError ${name} 404`); return buffer(Buffer.from(bytes)); };
{ const store = createStore('x/', from(true), { idle: 40 }); await store('body-f'); assert(store.held() > 0); await new Promise(ok => setTimeout(ok, 150)); assert.equal(store.held(), 0, 'a pack nobody asks for is let go'); asked.length = 0; await store('body-f'); assert.deepEqual(asked, ['x/body-f.kpl'], 'and comes again when it is needed'); }
{ const shelf = createShelf('x/', from(true)), size = Object.values(opened.a).reduce((s, a) => s + a.byteLength, 0), store = createStore('x/', from(true), { shelf, room: size * 2.5 }); await shelf.ready;
  assert(shelf.small('coat', 'kpl') && !shelf.small('hat', 'kpl')); assert.equal(shelf.path('coat-c', 'webp', true), 'small/coat-c.webp?v=abc'); assert.equal(shelf.path('hat-c', 'webp', true), 'hat-c.webp?v=abc');
  asked.length = 0; const [a, b] = await Promise.all([store('coat'), store('coat')]); assert.equal(a, b); await store.small('coat'); await store.small('hat'); assert.deepEqual(asked, ['x/coat.kpl?v=abc', 'x/small/coat.kpl?v=abc', 'x/hat.kpl?v=abc']); assert(store.held() <= size * 2.5);
  await store('body-f'); await store('hat'); await store('shoes'); assert(store.held() <= size * 2.5); asked.length = 0; await store('body-f'); assert.equal(asked.length, 0, 'bodies stay'); await store('coat'); assert.equal(asked.length, 1, 'the coat had left');
  await assert.rejects(store('gone'), /PackError/); asked.length = 0; await assert.rejects(store('gone')); assert.equal(asked.length, 1, 'a failed pack is asked for again'); }
{ const shelf = createShelf('y/', from(false)); await shelf.ready; assert.equal(shelf.path('coat', 'kpl', true), 'coat.kpl', 'a folder straight from library.py works too'); }

// ---- a published set: complete, and exactly the one its list names. public/people-packs is where the game reads it.
const dir = process.env.PEOPLE_PACKS || 'public/people-packs';
if (fs.existsSync(path.join(dir, 'list.json'))) {
  const list = JSON.parse(fs.readFileSync(path.join(dir, 'list.json'))), all = [...fs.readdirSync(dir).filter(f => /\.(kpl|webp)$/.test(f)), ...fs.readdirSync(path.join(dir, 'small')).map(f => `small/${f}`)].sort(), sha = createHash('sha256'); let size = 0;
  sha.update(all.map(f => { const b = fs.readFileSync(path.join(dir, f)); size += b.length; return f + createHash('sha256').update(b).digest('hex'); }).join('\n')); assert.equal(sha.digest('hex').slice(0, 10), list.v, 'files and list.json belong together: run scripts/people/ship.mjs again');
  assert.deepEqual(all.filter(f => f.startsWith('small/')), [...list.small.kpl.map(n => `small/${n}.kpl`), ...list.small.webp.map(n => `small/${n}.webp`)].sort()); assert(size < 100e6, `${size} bytes`);
  assert(all.filter(f => /^weave-/.test(f)).length <= WEAVES, 'every weave needs a layer: raise WEAVES in art.js');
  const store = createStore(dir + '/', async f => buffer(fs.readFileSync(f)), { shelf: { ready: Promise.resolve({ path: (n, t, s) => (s && list.small[t].includes(n) ? 'small/' : '') + n + '.' + t }) } });
  for (const n of list.small.kpl) { const f = await store(n), l = await store.small(n); assert(l.a.position.length < f.a.position.length, n); assert(l.a.lod0.every(i => i < l.a.position.length / 3), n); if (l.kind === 'hair') assert(l.a.shell0 && l.a.shell1.length && l.a.swap, n); }
}
console.log('people-loading: ok');
