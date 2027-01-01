import { searches } from '../public/journey/alley/search-streets.js';
import { floods } from '../public/journey/alley/flood-streets.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { batch, compactRenderer, surfaceSize } from '../public/journey/alley/batch.js';
import { buildScene } from '../public/journey/alley/scene.js';
import { blocks } from '../public/journey/alley/blocks.js';
import { morning, replay } from '../public/journey/alley/day.js';
import { trail } from '../public/journey/alley/trail.js';
import { trace } from '../public/journey/alley/stride.js';

test('narrow and high density surfaces stay bounded without distorting board aspect', () => {
  for (const [w, h] of [[1366, 988], [358, 260], [844, 390], [280, 204], [411, 298]]) {
    for (const density of [1, 1.25, 2, 3]) {
      const [x, y] = surfaceSize(w, h, density);
      assert.ok(x * y <= 115200);
      assert.ok(Math.abs(x / y - w / h) < .02);
      assert.ok(x <= w * density && y <= h * density);
    }
  }
});

test('packing preserves parent, instance and normal transforms, per-instance colours and index offsets', () => {
  const root = new T.Group();
  root.position.set(1, 2, -2);
  root.rotation.y = .24;
  const source = new T.SphereGeometry(.5, 8, 5);
  const item = new T.InstancedMesh(source, new T.MeshStandardMaterial(), 2);
  root.add(item);
  const local = new T.Matrix4().makeScale(.6, 2, .9);
  local.setPosition(1, .5, .3);
  item.setMatrixAt(0, new T.Matrix4());
  item.setMatrixAt(1, local);
  item.setColorAt(0, new T.Color(0xff0000));
  item.setColorAt(1, new T.Color(0x00ff00));
  const packed = batch(T);
  packed.sync(root);
  const geo = packed.model.geometry;
  const n = source.attributes.position.count;
  const matrix = item.matrixWorld.clone().multiply(local);
  const normals = new T.Matrix3().getNormalMatrix(matrix);
  const read = (a, i) => new T.Vector3().fromBufferAttribute(a, i);
  for (let i = 0; i < n; i++) {
    const p = read(source.attributes.position, i).applyMatrix4(matrix);
    const actual = read(geo.attributes.position, i + n).multiply(packed.model.scale);
    assert.ok(p.distanceTo(actual) < .00025);
    const surface = read(source.attributes.normal, i).applyNormalMatrix(normals);
    assert.ok(surface.distanceTo(read(geo.attributes.normal, i + n)) < .008);
    assert.equal(geo.attributes.color.getX(i), 1);
    assert.equal(geo.attributes.color.getY(i + n), 1);
  }
  for (let i = 0; i < source.index.count; i++) {
    assert.equal(geo.index.getX(source.index.count + i), n + source.index.getX(i));
  }
  item.visible = false;
  packed.sync(root);
  assert.equal(geo.drawRange.count, 0);
  packed.dispose();
  item.dispose();
  source.dispose();
  item.material.dispose();
});

test('rejects out-of-range world points before a fixed point conversion could wrap them', () => {
  const o = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial());
  o.position.x = 9;
  const packed = batch(T);
  assert.throws(() => packed.sync(o), /bounds/);
  packed.dispose();
  o.geometry.dispose();
  o.material.dispose();
});

for (const block of [...blocks, ...floods, ...searches]) {
  test(block.id + ' keeps one fixed backdrop and one changing mesh throughout the route', () => {
    let renders = 0, version, stage;
    const packed = compactRenderer(T, {
      setSize(w, h) { assert.ok(w * h <= 115200); },
      render(s) {
        stage = s;
        const meshes = [];
        s.traverseVisible(obj => { if (obj.isMesh) meshes.push(obj); });
        assert.equal(meshes.length, 2);
        for (const obj of meshes) {
          const geo = obj.geometry;
          assert.ok(!obj.castShadow);
          assert.ok(geo.drawRange.count > 0);
          assert.ok(geo.drawRange.count <= geo.index.count);
          assert.equal(geo.drawRange.count % 3, 0);
          assert.equal(geo.groups.length, 0);
        }
        const background = s.getObjectByName('alley-set').geometry;
        version ??= background.index.version;
        assert.equal(background.index.version, version);
        renders++;
      },
    });
    const scene = buildScene(T, packed, block);
    scene.resize(880, 638);
    const start = morning(block);
    const { events } = replay(block, trail(block, start));
    let current = start;
    scene.draw(current);
    for (const { path, next } of events) {
      if (path) {
        const p = trace(path, path.duration / 2);
        scene.draw(current, { ...p, kitten: path.kitten, progress: .5 }, .016);
      }
      current = next;
      scene.draw(current);
      assert.ok(packed.bytes < 1_500_000, String(packed.bytes));
    }
    assert.ok(renders > events.length);
    scene.dispose();
    packed.dispose();
    assert.equal(stage.children.length, 0);
  });
}
