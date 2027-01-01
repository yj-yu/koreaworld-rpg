import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock } from 'node:test';
import * as THREE from 'three';
import { read, locate } from '../public/beaches/places.js';
import { createVisit } from '../public/beaches/visit.js';

// Actual visit and skeleton with a clear, level coast along the mapped line.
const beaches = read(JSON.parse(readFileSync(new URL('../public/data/country/beaches.json', import.meta.url))));
const xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const saved = globalThis.__game;
let date = Date.parse('2026-08-01T14:00:00+09:00');
const clock = mock.method(Date, 'now', () => date);

async function visitAt(id, low, check) {
  const b = beaches.find(q => q.id === id);
  const scene = new THREE.Scene(), [x, z] = b.L[b.L.length >> 1];
  const pos = new THREE.Vector3(x, 1, z);
  const game = globalThis.__game = {
    scene, st: { pos, mode: 'walk' }, streamer: { collider: {} },
    heightAt: () => 1, surfaceAt: () => 1, hour: 14,
  };
  const env = { THREE, low, xz, H: () => 1, cover: (a, c) => locate(b, a, c).d < 0 ? 3 : 8, free: () => true };
  const visit = await createVisit(b, scene, env);
  function tick(hour) {
    game.hour = hour;
    for (let i = 0; i < 40; i++) visit.step(.1);
  }
  try {
    tick(14);
    check(visit, tick, () => {
      const [a, c] = b.L[Math.floor(b.L.length / 4)];
      pos.set(a, 1, c);
    });
  } finally {
    visit.dispose();
    assert.equal(scene.getObjectByName('beach-life'), undefined);
  }
}

try {
  for (const low of [false, true]) {
    for (const id of ['machajin', 'myeongpa', 'songjiho']) {
      await visitAt(id, low, (v, tick, move) => {
        const { mesh } = v;
        assert.ok(mesh.visible);
        if (v.b.has('surf')) assert.equal(v.surfers.length, low ? 5 : 8);
        else {
          assert.equal(v.surfers.length, 0);
          assert.ok(v.triangles <= (low ? 5378 : 8968), 'no unused surfers');
        }
        move();
        tick(3);
        assert.equal(v.mesh, mesh);
        assert.equal(mesh.skeleton.boneMatrices.some(x => x !== 0), false);
        assert.equal(mesh.visible, false);
        const texture = mesh.skeleton.boneTexture, version = texture.version;
        tick(4);
        assert.equal(texture.version, version, 'no bone uploads while empty');
        tick(14);
        assert.equal(v.mesh, mesh);
        assert.ok(mesh.visible && texture.version > version);
        assert.ok(mesh.skeleton.boneMatrices.some(x => x !== 0));
      });
    }
  }

  // New Year visitors arrive before the sun. Night alone must not hide them.
  date = Date.parse('2027-01-01T06:00:00+09:00');
  await visitAt('jeongdongjin', false, (v, tick) => {
    tick(v.now.sun.rise - .6);
    assert.ok(v.now.state.night && v.now.dawn);
    assert.ok(v.mesh.visible && v.mesh.skeleton.boneMatrices.some(x => x !== 0));
  });
} finally {
  clock.mock.restore();
  globalThis.__game = saved;
}
