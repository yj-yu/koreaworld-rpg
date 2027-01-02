// The trees and the worn street furniture of the PC version, made from the browser's own files (tools/pc/world/tree-art.mjs,
// wear-art.mjs). About 10 s, no engine.
// Run: node tests/pc-tree-art.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { readInput } from '../tools/pc/editor-input.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readModel } from '../tools/pc/gltf.mjs';
import { inspect } from '../tools/pc/catalog.mjs';
import { encodeMesh } from '../tools/pc/unreal.mjs';
import { texturePack, surfaceCoordinates } from '../tools/pc/ue-textures.mjs';
import { treeAssets } from '../tools/pc/world/trees.mjs';
import { treeKinds, treeModel, packSeason } from '../tools/pc/world/tree-art.mjs';
import { canopies, canopyName, tileCanopy } from '../tools/pc/world/canopy.mjs';
import { propIds } from '../tools/pc/world/landmarks.mjs';
import { CLEAN, SOFT, surfaceOf, wornProp } from '../tools/pc/world/wear-art.mjs';

assert.deepEqual(Object.keys(treeKinds).sort(), [...treeAssets].sort(), 'one grown tree for every kind that Unreal places');
const origin={lat:37.5665,kz:111000};
assert.deepEqual(canopies.map(canopyName),['summer','spring','bare','autumn1','autumn2','autumn3']);
const year=Array.from({length:365},(_,i)=>tileCanopy(Date.UTC(2026,0,1+i),origin,0,0));
assert.deepEqual(new Set(year),new Set(canopies.map(canopyName)));
assert.equal(tileCanopy(Date.UTC(2026,8,12),origin,0,0),'summer');
assert.equal(tileCanopy(Date.UTC(2026,11,21),origin,450,50),'bare');
assert.equal(tileCanopy(Date.UTC(2026,3,1),origin,0,0),'bare');
assert.equal(tileCanopy(Date.UTC(2026,3,1),origin,450,0),'spring');
const day = s => packSeason(Date.parse(s + 'T03:00:00Z'));
assert.deepEqual([day('2026-12-24'), day('2026-07-01'), day('2026-04-15')].map(s => s.k), ['bare', 'summer', 'spring']);
// a new pack at most three times in autumn
const autumn = new Set(Array.from({ length: 45 }, (_, i) => packSeason(Date.parse('2026-10-16T03:00:00Z') + i * 864e5)).filter(s => s.k === 'autumn').map(s => s.a));
assert.ok(autumn.size <= 3 && autumn.has(1), [...autumn].join());
await assert.rejects(treeModel('models/tree-palm'), /Unknown tree/);
await assert.rejects(treeModel(treeAssets[0], day('2026-09-12'), 'missing'), /Unknown tree level/);

// Recreate the reduced alpha mips from the encoded UE texture. A full quad
// or disappearing winter branches would both pass a triangle-only check.
function silhouettes(bytes, cutoff, note) {
  const size = bytes.readUInt32LE(4), cell = size / 2;
  assert.equal(bytes.readUInt32LE(8), size);
  const alpha = (x, y) => bytes[24 + (y * size + x) * 4 + 3];
  for (const [x, y] of [[0, 0], [cell, 0], [0, cell]]) {
    const coverage = [];
    for (const step of [4, 8, 16]) {
      let count = 0;
      for (let j = y; j < y + cell; j += step) for (let i = x; i < x + cell; i += step) {
        let sum = 0;
        for (let v = j; v < j + step; ++v) for (let u = i; u < i + step; ++u) sum += alpha(u, v);
        if (sum >= 255 * cutoff * step * step) ++count;
      }
      const ratio = count * step ** 2 / cell ** 2;
      assert.ok(ratio >= .02 && ratio < .63, note + ' projected area ' + ratio);
      coverage.push(ratio);
    }
    assert.ok(coverage[1] > .55 * coverage[0] && coverage[1] < 1.6 * coverage[0], note + ' mip coverage ' + coverage);
    for (let k = 0; k < cell; ++k) {
      assert.equal(alpha(x, y + k) | alpha(x + cell - 1, y + k) | alpha(x + k, y) | alpha(x + k, y + cell - 1), 0, note + ' guard');
    }
  }
}

const folder = mkdtempSync(join(tmpdir(), 'koop-tree-art-'));
try {
  const store = texturePack(folder);
  const summer = new Map();
  for (const season of [{ k: 'summer', a: 0 }, { k: 'bare', a: 0 }, { k: 'spring', a: 0 }, { k: 'autumn', a: 1 }]) for (const id of treeAssets) {
    const { glb, entry } = await treeModel(id, season), note = id + ' ' + season.k;
    assert.equal((await treeModel(id, season)).entry.sha256, entry.sha256, note + ' differs from one build to the next');
    const { bounds, triangles } = await inspect(glb, id);
    // The placements scale a tree of height one with its foot at zero.
    assert.ok(Math.abs(bounds[4] - 1) < .06 && bounds[1] < 0 && bounds[1] > -.12, note + ' height ' + bounds);
    assert.ok([0, 2, 3, 5].every(i => Math.abs(bounds[i]) < .62), note + ' width ' + bounds);
    assert.ok(triangles > 1500 && triangles < 6500, note + ' ' + triangles);
    const [bark, leaves] = (await readModel(glb, id)).getRoot().listMeshes()[0].listPrimitives();
    assert.equal(bark.getMaterial().getAlphaMode(), 'OPAQUE'); assert.equal(leaves.getMaterial().getAlphaMode(), 'MASK');
    // Both sides of a leaf card carry the same light direction, so neither side turns black.
    assert.ok(!leaves.getMaterial().getDoubleSided());
    const index = leaves.getIndices().getArray(), half = index.length / 2;
    assert.deepEqual([...index.slice(half, half + 3)], [index[0], index[2], index[1]]);
    for (const part of [bark, leaves]) {
      const normal = part.getAttribute('NORMAL').getArray();
      for (let i = 0; i < normal.length; i += 3) assert.ok(Math.abs(Math.hypot(normal[i], normal[i + 1], normal[i + 2]) - 1) < 1e-4);
      const coords = surfaceCoordinates(part), { maps } = await store(part, coords);
      assert.ok(maps.albedo && (part === leaves || maps.normal), note + ' pictures');
      const mesh = encodeMesh({ getWorldMatrix: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], getSkin: () => null, getName: () => id }, part, true, coords, part === leaves);
      assert.equal(mesh.readUInt32LE(8), part.getIndices().getCount());
    }
    const block = await treeModel(id, season, 'block'), far = await treeModel(id, season, 'far');
    assert.equal(block.entry.license, entry.license);
    assert.equal(far.entry.license, entry.license);
    assert.equal(far.entry.credit, entry.credit);
    const mid = await inspect(block.glb, id), distant = await inspect(far.glb, id);
    assert.ok(mid.triangles < .4 * triangles && mid.triangles > 500, note + ' block triangles ' + mid.triangles);
    assert.equal(mid.bounds[1], bounds[1], note + ' root');
    assert.ok(mid.bounds.every((v, i) => Math.abs(v - bounds[i]) < .07), note + ' block outline');
    const middle = (await readModel(block.glb, id)).getRoot().listMeshes()[0].listPrimitives();
    assert.equal(middle.length, 2);
    for (const [i, src] of [bark, leaves].entries()) {
      const image = p => Buffer.from(p.getMaterial().getBaseColorTexture().getImage());
      assert.ok(image(middle[i]).equals(image(src)), note + ' reuses the same bark and seasonal leaves');
    }
    assert.deepEqual(distant.bounds, bounds, note + ' distant outline');
    assert.equal(distant.triangles, 12);
    const node = (await readModel(far.glb, id)).getRoot().listNodes()[0];
    const [cards, extra] = node.getMesh().listPrimitives();
    assert.ok(cards && !extra && !cards.getMaterial().getDoubleSided());
    assert.equal(cards.getMaterial().getAlphaMode(), 'MASK');
    const order = cards.getIndices().getArray();
    for (let i = 0; i < 18; i += 3) assert.deepEqual([...order.slice(18 + i, 21 + i)], [order[i], order[i + 2], order[i + 1]]);
    const uv = surfaceCoordinates(cards), { maps } = await store(cards, uv);
    const bytes = readInput(join(folder, 'Textures', maps.albedo.name + '.kwt'));
    assert.equal(bytes.readUInt32LE(4), 256);
    silhouettes(bytes, cards.getMaterial().getAlphaCutoff(), note);
    const encoded = encodeMesh(node, cards, true, uv, true);
    assert.equal(encoded.readUInt32LE(4), 12);
    assert.equal(encoded.readUInt32LE(8), 36);
    if (season.k === 'summer') summer.set(id, far.entry.sha256);
    else if (id === 'models/tree-pine') assert.equal(far.entry.sha256, summer.get(id), note + ' evergreen');
    else assert.notEqual(far.entry.sha256, summer.get(id), note + ' seasonal paint');
  }
} finally { rmSync(folder, { recursive: true, force: true }); }

// Worn street furniture: the same props as in the browser, the same shape, and every triangle still there.
const rooftops = readFileSync('public/app-ext/rooftops.js', 'utf8');
assert.ok(rooftops.includes(`const SOFT = ${SOFT};`) && rooftops.includes(`const CLEAN = ${CLEAN};`), 'the lists of props without rust or wear differ from the browser');
assert.deepEqual([[.42, .02, .02], [.3, .31, .32], [.45, .42, .36], [.01, .01, .01], [.05, .2, .03]].map(surfaceOf), ['paint', 'zinc', 'stone', 'dark', 'leaf']);
const area = async bytes => {
  let sum = 0;
  const mesh = (await readModel(bytes)).getRoot();
  mesh.listScenes()[0].traverse(node => { for (const p of node.getMesh()?.listPrimitives() ?? []) {
    const m = node.getWorldMatrix(), P = p.getAttribute('POSITION'), ix = p.getIndices()?.getArray() ?? [...Array(P.getCount()).keys()];
    const at = i => { const q = P.getElement(i, []); return [0, 1, 2].map(k => m[k] * q[0] + m[4 + k] * q[1] + m[8 + k] * q[2] + m[12 + k]); };
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map(k => at(ix[t + k])), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
      sum += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    }
  } });
  return sum;
};
let worn = 0, parts = 0;
for (const id of propIds) {
  const base = readFileSync('public/' + id + '.glb'), made = await wornProp(id, base);
  if (!made) { assert.ok(CLEAN.test(id) || id.includes('/tree-'), id + ' stays plain'); continue; }
  worn++;
  const a = await inspect(base, id), b = await inspect(made.glb, id);
  assert.ok(a.bounds.every((v, i) => Math.abs(v - b.bounds[i]) < .002), id + ' changed its size');
  const before = await area(base), after = await area(made.glb);
  assert.ok(Math.abs(after / before - 1) < .002, id + ' surface ' + before + ' to ' + after);
  assert.ok(b.triangles < a.triangles * 3.5 + 200, id + ' triangles ' + a.triangles + ' to ' + b.triangles);
  const list = (await readModel(made.glb, id)).getRoot().listMeshes()[0].listPrimitives();
  parts += list.length;
  assert.ok(list.length <= 8, id + ' draws ' + list.length);
  for (const p of list) assert.ok(p.getAttribute('COLOR_0').getArray().every(v => v >= 0 && v <= 1));
}
assert.ok(worn > 140, 'worn props ' + worn);
const [first, again] = [await wornProp('models/seoul-postbox', readFileSync('public/models/seoul-postbox.glb')), await wornProp('models/seoul-postbox', readFileSync('public/models/seoul-postbox.glb'))];
assert.equal(first.entry.sha256, again.entry.sha256);
console.log('[PASS] Grown trees and worn street furniture for the PC version', { worn, parts });
