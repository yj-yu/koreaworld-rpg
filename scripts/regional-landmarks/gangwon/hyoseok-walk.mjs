// Refit the paths after generating lit-pyeongchang-leehyoseok.glb.
// node scripts/regional-landmarks/gangwon/hyoseok-walk.mjs [--check]
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';

const id = 'lit-pyeongchang-leehyoseok', root = new URL('../../../', import.meta.url);
const { cos, sin, hypot, abs } = Math;
const round = n => +n.toFixed(4);
const local = (x, z, a) => ([u, v]) => [round(x + u * cos(a) + v * sin(a)), round(z + v * cos(a) - u * sin(a))];
const box = (l, r, a, b) => [[l, a], [r, a], [r, b], [l, b]];

async function walks(meta) {
  // The existing first polygon is the edge of the level courtyard.
  // Keep the original buildings. The grass banks start on that edge
  // and extend along its radii, in two rows of quads (yard in the generator).
  const coll = meta.coll.slice(0, 7), { pts: rim, h } = coll[0];
  assert.equal(rim.length, 16);
  assert.equal(h, 7);
  const world = local(0, 0, meta.ry);
  const plat = [{ pts: rim.map(world), slope: [h, 0, 0] }];
  const glb = new URL('public/' + meta.glb, root);
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(await readFile(glb));
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const matrix = new Matrix4().fromArray(node.getWorldMatrix());
    for (const p of node.getMesh().listPrimitives()) {
      const positions = p.getAttribute('POSITION'), index = p.getIndices();
      const points = Array.from({ length: positions.getCount() }, (_, i) => {
        const { x, y, z } = new Vector3().fromArray(positions.getElement(i, [])).applyMatrix4(matrix);
        const anchor = rim.find(([u, v]) => abs(u * z - v * x) < .13 && (x - u) * u + (z - v) * v > -.2);
        if (!anchor) return;
        // Join the two meshes at the design edge even after quantization.
        if (hypot(x - anchor[0], z - anchor[1]) < .01) return [...world(anchor), h];
        return [...world([x, z]), y + meta.yOff];
      });
      for (let i = 0; i < index.getCount(); i += 3) {
        const tri = [0, 1, 2].map(j => points[index.getScalar(i + j)]);
        if (!tri.every(Boolean)) continue;
        // Keep the exact diagonal. Both slope derivatives refer to world axes.
        const [[x, z, y], [a, b, c], [u, v, w]] = tri;
        const det = (a - x) * (v - z) - (b - z) * (u - x);
        assert.ok(abs(det) > 1);
        const dx = ((c - y) * (v - z) - (b - z) * (w - y)) / det;
        const dz = ((a - x) * (w - y) - (c - y) * (u - x)) / det;
        const slope = [y - dx * x - dz * z, dz, 0, dx].map(n => +n.toFixed(6));
        plat.push({ pts: tri.map(([x, z]) => [x, z]), slope });
      }
    }
  }
  assert.equal(plat.length, 1 + 4 * rim.length, 'check courtyard edges against the new model');
  const lawn = Array.from({ length: 30 }, (_, i) => {
    const a = i * Math.PI / 15;
    return world([-15.5 + cos(a) * 15, Math.max(-3.2, 8.5 + sin(a) * 15)]);
  });
  plat.push({ pts: lawn, slope: [h + .05, 0, 0] });
  // The low timber fence stops before the path to the entrance.
  for (let i = 1; i <= 8; i++) {
    const [x, z] = rim[i], [a, b] = rim[i + 1], length = hypot(a - x, b - z);
    const rail = local(.985 * x, .985 * z, Math.atan2(a - x, b - z));
    coll.push({ pts: box(-.07, .07, -.07, .985 * length + .07).map(rail), h: h + 1.05 });
  }
  coll.push({ pts: box(-3.4, 3.4, -3.4, 3.4).map(local(-17.2, 19.8, .5)), h: h + .84 });
  for (const [x, z] of [[-24, -4.6], [-18.5, -4.4], [-13, -4.4], [-7.5, -4.4], [-2.4, -4.2], [16.5, -2], [17.5, 4]]) {
    coll.push([x - .85, x + .85, z - .85, z + .85, h + .8].map(round));
  }
  // The back wing and the colonnade stand on the newly accessible
  // surface. Keep the spaces between the seven brick piers open.
  coll.push([.8, 10.6, -36.6, -30, 13], [8.5, 10.7, -8.67, -8.53, 9.1]);
  for (const x of [2.3, 6.3]) for (const z of [-5.2, -1.6, 2])
    coll.push([x - .05, x + .05, z - .05, z + .05, 10.4].map(round));
  for (let i = 0; i < 14; i += 2) {
    const a = -.22 + i * 1.14 / 14 + .02;
    const pier = local(-15.5 + 18.2 * cos(a), 8 + 18.2 * sin(a), Math.PI / 2 - a);
    coll.push({ pts: box(-.45, .45, -.45, .45).map(pier), h: 9.7 });
  }
  // Eight curved rows. Each of the twelve wedges uses the same
  // stepped plane as the mesh, projected along the middle of the wedge.
  const floor = -6.945, turn = 1.4 / 12, toe = 9 * cos(turn / 2);
  const point = (a, r) => [round(-46.5 + r * cos(a)), round(70 + r * sin(a))];
  const front = [];
  for (let i = 0; i < 12; i++) {
    const a = -2.45 + i * turn, b = a + turn;
    const strip = (r, t) => [point(a, r), point(b, r), point(b, t), point(a, t)];
    const start = world(point(a + turn / 2, toe));
    const rad = a + turn / 2 - meta.ry, grad = .42 / (1.25 * cos(turn / 2));
    const slope = [floor + .42, grad * sin(rad), -start[1], grad * cos(rad), -start[0], .42];
    plat.push({ pts: strip(9, 19).map(world), slope: slope.map(n => +n.toFixed(6)) });
    front.push(point(a, 9));
    if (i === 11) front.push(point(b, 9));
    coll.push({ pts: strip(18.96, 19.04), h: floor + 3.4 });
  }
  plat.push({ pts: [[-46.5, 70], ...front].map(world), slope: [floor, 0, 0] });
  for (const a of [-2.45, -1.05]) {
    const edge = local(-46.5, 70, -a);
    for (let j = 0; j < 4; j++) {
      const r = 9 + j * 2.5;
      coll.push({ pts: box(r, r + 2.5, -.04, .04).map(edge), h: round(floor + .84 * (j + 1)) });
    }
  }
  // These clipped pines have branches below head height.
  for (const [x, z, scale] of [[-14, -5.3, 1], [-9.8, -5.6, .9], [-3.8, -5.4, 1], [11, -7.6, 1.2], [13.6, -6.6, 1]]) {
    const r = 1.5 * scale;
    coll.push({ pts: Array.from({ length: 8 }, (_, j) => {
      const a = j * Math.PI / 4;
      return [round(x + r * cos(a)), round(z + r * sin(a))];
    }), h: round(h + 2.8 * scale) });
  }
  // The drive runs well below the courtyard. Heights estimated from
  // the fitted gate and wooden kiosk, relative to the hill reference.
  const gate = local(-20, 72.4, .12);
  for (const x of [-4.6, 4.6]) coll.push({ pts: box(x - .45, x + .45, -1.2, 1.2).map(gate), h: -8.3 });
  coll.push({ pts: box(-6.5, 6.5, -1.81, 1.81).map(gate), low: -8.38, h: -7.97 });
  coll.push([-33.44, -27.36, 68.66, 74.74, -6.6]);
  // The uphill corner of the eaves is less than a metre off the bank.
  coll.push({ pts: [[-34.4, 67.9], [-29.4, 67.9], [-30.9, 68.9], [-33.34, 69.15], [-34.4, 69.6]], h: -8.28 });
  coll.push({ pts: box(-8.35, -5.5, -.76, -.33).map(gate), h: -9.7 });
  assert.ok(meta.coll.length === 7 || meta.coll.length === coll.length, 'review new courtyard fixtures');
  return { ...meta, coll, walkSlope: true, groundFill: true, plat };
}

const edits = [];
for (const [path, key] of [['scripts/regional-landmarks/gangwon/pyeongchang.json', 'landmarks'],
                           ['public/data/landmarks-meta.json', 'meta']]) {
  const file = new URL(path, root), text = await readFile(file, 'utf8');
  const entry = JSON.parse(text)[key].find(r => (r.meta || r).id === id);
  const item = entry.meta || entry;
  const next = JSON.stringify(await walks(item));
  if (edits.length) assert.equal(next, edits[0].next, 'catalog and game must agree');
  const old = JSON.stringify(item);
  assert.ok(text.indexOf(old) >= 0 && text.indexOf(old) === text.lastIndexOf(old));
  edits.push({ file, path, text, old, next });
}
for (const { path, file, text, old, next } of edits) {
  if (old === next) continue;
  if (process.argv.includes('--check')) throw Error('Stale paths in ' + path);
  await writeFile(file, text.replace(old, next));
}
