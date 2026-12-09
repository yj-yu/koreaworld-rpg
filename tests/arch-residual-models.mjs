import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { compoundModels, fitCompound } from '../scripts/lib/compound-footprints.mjs';
import { clip } from '../scripts/lib/arch-instance-safety.mjs';
import { polygonArea } from '../src/footprint-metrics.js';

const read = path => readFileSync(new URL(`../public/${path}`, import.meta.url));
const catalog = JSON.parse(read('data/building-archetypes.json'));
const atlas = JSON.parse(read('models/arch/atlas.json'));
const models = catalog.archetypes.filter(a => a.id >= 21);
assert.deepEqual(models.slice(0, 18).map(a => a.id), Array.from({ length: 18 }, (_, i) => i + 21));
assert.ok(models.length > 18 && models.length <= 18 + compoundModels.length);
const counts = new Map(models.map(a => [a.id, 0]));
let records = 0;
for (const file of readdirSync(new URL('../public/data/arch-inst/', import.meta.url))) {
  if (!file.endsWith('.bin')) continue;
  const bytes = read(`data/arch-inst/${file}`);
  const count = bytes.readUInt16LE(12);
  assert.equal(bytes.readUInt16LE(4), 2, file);
  assert.equal(bytes.length, 48 + 28 * count, file);
  let previous = -1;
  for (let offset = 48; offset < bytes.length; offset += 28) {
    const id = bytes.readUInt16LE(offset + 24);
    const index = bytes.readUInt16LE(offset + 26);
    assert.ok(index > previous && index < bytes.readUInt16LE(14), file);
    previous = index;
    assert.equal(bytes.readFloatLE(offset + 20) >= 21, id >= 31 && id <= 38, file);
    if (counts.has(id)) {
      counts.set(id, counts.get(id) + 1);
      // T20a platform roofs are rendered before the worker consults the skip mask.
      if (file === '12_-28.bin') assert.ok(![21, 24, 26].includes(index), `Dobongsan canopy ${index}`);
    }
  }
  records += count;
}
assert.equal(records, catalog.instanceData.records);
assert.equal([...counts.values()].reduce((a, b) => a + b, 0),
  catalog.activation.additional + catalog.tallCoverage.activated + catalog.compoundCoverage.activated);

for (const archetype of models) {
  const { id, modelSpec } = archetype;
  assert.equal(archetype.status, 'ready', id);
  if (id < 31) { if (!catalog.storefrontProtection || archetype.kind !== 3) assert.ok(counts.get(id) > 0, String(id)); }
  else assert.equal(counts.get(id), archetype.safetyAccepted, id);
  assert.equal(counts.get(id), archetype.activatedAdditional, id);
  const bytes = read(`models/arch/${id}.glb`);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const model = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  assert.deepEqual(model.nodes.map(n => n.name).sort(), ['body', 'roof']);
  assert.equal(model.images[0].uri, 'atlas.png');
  assert.equal(model.materials.length, 1);
  assert.equal(model.materials[0].extras.wallTile, atlas.archWall[id]);
  const roof = model.nodes.find(n => n.name === 'roof');
  assert.deepEqual(roof.translation, [0, 1, 0]);
  assert.equal(roof.extras.roofH, modelSpec.roof.roofH);
  assert.equal(roof.extras.roofType, modelSpec.roof.type);
  assert.equal(roof.extras.scaleY, false);
  let triangles = 0;
  for (const node of model.nodes) {
    const [primitive] = model.meshes[node.mesh].primitives;
    assert.equal(model.meshes[node.mesh].primitives.length, 1);
    assert.equal(primitive.mode ?? 4, 4);
    assert.ok(Number.isInteger(primitive.attributes.TEXCOORD_0));
    assert.ok(Number.isInteger(primitive.attributes.COLOR_0));
    const { min, max } = model.accessors[primitive.attributes.POSITION];
    assert.deepEqual(min, [-0.5, 0, -0.5]);
    assert.equal(max[0], 0.5);
    assert.equal(max[2], 0.5);
    assert.ok(Math.abs(max[1] - (node === roof ? roof.extras.roofH : 1)) < 1e-6);
    triangles += model.accessors[primitive.indices].count / 3;
  }
  assert.ok(triangles > 0 && triangles <= 300, id);
  if (id >= 39) {
    const template = compoundModels.find(a => a.id === id);
    assert.deepEqual(modelSpec.footprintXZ, template.outline);
    const { body, roof: roofMesh } = parseGlbGeometries(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
    for (const mesh of [body, roofMesh]) {
      const vertices = mesh.attributes.position, indices = mesh.index.array;
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = indices.subarray(i, i + 3);
        const x = (vertices.getX(a) + vertices.getX(b) + vertices.getX(c)) / 3 + 0.5;
        const z = (vertices.getZ(a) + vertices.getZ(b) + vertices.getZ(c)) / 3 + 0.5;
        assert.ok(template.rectangles.some(([x0, x1, z0, z1]) =>
          x >= x0 - 1e-6 && x <= x1 + 1e-6 && z >= z0 - 1e-6 && z <= z1 + 1e-6),
        `Model ${id} has a triangle outside the intended compound footprint`);
        const triangle = [a, b, c].flatMap(v => [vertices.getX(v) + 0.5, vertices.getZ(v) + 0.5]);
        const auditedArea = template.rectangles.reduce((sum, [x0, x1, z0, z1]) =>
          sum + polygonArea(clip(clip(clip(clip(triangle, 0, x1, 1), 0, x0, -1), 1, z1, 1), 1, z0, -1)), 0);
        assert.ok(Math.abs(auditedArea - polygonArea(triangle)) < 1e-7, `Model ${id} projects geometry beyond the audited pieces`);
      }
    }
  }
}
for (const template of compoundModels) {
  // Rotate the building by 90 degrees relative to the MBR's first axis.
  const points = template.outline.flatMap(([x, z]) => [100 - z * 12, 200 + x * 8]);
  const row = { x: 100, z: 200, yaw: 0, w: 12, d: 8, points, area: 96 * template.area };
  assert.equal(fitCompound(row)?.archId, template.id);
}
console.log(`ARCH-7/8/9: validated ${models.length} GLBs and ${catalog.compoundCoverage.activated} compound instances`);
