import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { bounds, inside, clip, stride, trace, intersects, altitude, PAWS } from '../public/journey/alley/stride.js';
import { buildScene, crossing } from '../public/journey/alley/scene.js';
import { blocks } from '../public/journey/alley/blocks.js';
import { morning, choice, replay } from '../public/journey/alley/day.js';
import { trail } from '../public/journey/alley/trail.js';

test('the swept body catches a narrow post or a low overhang, including grazing an edge', () => {
  const path = { a: { x: 0, z: 0, y: 0 }, b: { x: 2, z: 0, y: 0 }, flight: .8 };
  const post = { x: .19, z: 0, y: 1, w: .016, d: .04 };
  assert.deepEqual(clip(path.a, path.b, { west: .25, east: .5, north: 0, south: 1 }), [.125, .25]);
  assert.equal(clip(path.a, path.b, { west: 1, east: 2, north: .04, south: .4 }), null);
  assert.equal(intersects(path, post), true);
  assert.equal(intersects(path, { ...post, z: .4 }), false);
  const roof = { x: 1, z: 0, y: 2, base: 1, w: 1, d: 1 };
  assert.ok(altitude(path, .5) < 1);
  assert.equal(intersects(path, roof), true);
  assert.equal(intersects(path, { ...roof, base: 1.5 }), false);
});

test('a one-way descent cannot be traversed upwards, and rain changes reach', () => {
  const a = { id: 'a', x: 0, y: 0, z: 0, w: .8, d: .8 };
  const b = { ...a, id: 'b', x: 1.5, y: 1.43 };
  assert.ok(stride(b, a, []).path);
  assert.equal(stride(a, b, []).error, 'high');
  const c = { ...b, x: 2.65, y: 0 };
  assert.ok(stride(a, c, []).path);
  assert.equal(stride(a, c, [], true).error, 'far');
  const d = { ...b, x: .8, y: 0 };
  assert.equal(stride(a, d, []).path.flight, 0);
});

test('cancelled or completed flights cannot restart a render loop', () => {
  let callback, cancelled = null, finished = 0, frames = 0;
  const scheduler = {
    requestAnimationFrame(fn) { callback = fn; return 42; },
    cancelAnimationFrame(id) { cancelled = id; },
  };
  const path = blocks[0].edges[0].get('drain').get('rail').path;
  const begin = () => crossing(path, () => frames++, () => finished++, scheduler);
  const cancel = begin();
  callback(100);
  cancel();
  callback(300);
  assert.equal(cancelled, 42);
  assert.equal(frames, 1);
  assert.equal(finished, 0);
  begin();
  callback(100);
  callback(100 + path.duration * 1100);
  callback(9000);
  assert.equal(finished, 1);
  assert.equal(frames, 3);
});

for (const block of blocks) {
  test(block.id + ' has safe takeoffs and continuous trajectories in both weather states', () => {
    for (const graph of block.edges) for (const row of graph.values()) {
      const paths = [...row.values()].map(r => r.path).filter(Boolean);
      assert.ok(paths.length);
      for (const path of paths) {
        assert.ok(inside(path.a, bounds(path.from, -PAWS)));
        assert.ok(inside(path.b, bounds(path.to, -PAWS)));
        for (const object of [...block.pads, ...block.barriers]) {
          if (object !== path.from && object !== path.to) assert.equal(intersects(path, object), false);
        }
        const n = Math.ceil(path.duration * 120);
        let last = trace(path, -1);
        for (let i = 1; i <= n; i++) {
          const sample = trace(path, i * path.duration / n);
          assert.ok(Math.hypot(sample.x - last.x, sample.z - last.z, sample.y - last.y) < .08);
          assert.ok(Number.isFinite(sample.pitch + sample.yaw));
          last = sample;
        }
        const end = trace(path, path.duration + 1);
        assert.ok(end.done && end.speed === 0);
        assert.ok(Math.hypot(end.x - path.to.x, end.z - path.to.z, end.y - path.to.y) < 1e-7);
      }
    }
  });

  test(block.id + ' renders the shared cat rig at departure, in flight and at dinner, then releases it', () => {
    const frames = [];
    const renderer = {
      setSize() {},
      render(scene, cam) {
        scene.updateMatrixWorld(true);
        const actor = scene.getObjectByName('story-cat');
        const legs = scene.getObjectByName('story-cat-legs');
        assert.ok(actor.geometry.attributes.position.count > 0);
        assert.ok(legs && legs.count === 4);
        assert.ok(actor.matrixWorld.elements.every(Number.isFinite));
        frames.push({ scene, cam, legs: legs.visible });
      },
    };
    const view = buildScene(T, renderer, block);
    view.resize(350, 300);
    const state = morning(block);
    view.draw(state);
    const moves = trail(block, state);
    const action = choice(block, state, moves[0]);
    view.draw(state, trace(action.path, action.path.duration / 2), 1 / 60);
    view.rotate(1);
    view.rotate(0);
    view.draw(replay(block, moves).state);
    assert.deepEqual(frames.map(f => f.legs), [false, true, !block.kitten]);
    for (const p of block.pads) assert.ok(view.project(p).every(Number.isFinite));
    const scene = frames[0].scene;
    let disposed = 0;
    scene.traverse(object => object.geometry?.addEventListener('dispose', () => disposed++));
    view.dispose();
    assert.ok(disposed > 6);
    assert.equal(scene.children.length, 0);
  });
}
