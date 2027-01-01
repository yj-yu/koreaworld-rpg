import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { platforms } from '../public/god/introductions/band-platform.js';
import { touringBand } from '../public/god/introductions/band-tour.js';
import { guestStage, invite } from '../public/journey/busk-guests.js';
import { SHOW_R, songFor } from '../public/journey/busk-core.js';

const at = { x: 0, z: 0, yaw: 0 };
const all = [1, 2, 3, 4, 5];
const clear = () => true;
const level = () => 4;
const song = songFor('tour-1');

test('tour leaves an approach lane and respects the full footprint on rotated stages', () => {
  for (let k = 0; k < 36; k++) {
    const yaw = k * Math.PI / 18;
    const spots = platforms({ ...at, yaw }, all, clear, level);
    assert.deepEqual(spots.map(s => s.part), all);
    for (const a of spots) {
      assert.ok(a.x * Math.sin(yaw) + a.z * Math.cos(yaw) < .001);
      assert.ok(Math.hypot(a.x, a.z) > 1.5);
      for (const b of spots) {
        if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.5);
      }
    }
  }
  const lane = platforms(at, all, (x, z) => Math.abs(x) <= 1 && z < 0, level);
  assert.deepEqual(lane.map(s => s.part), [1]);
  assert.equal(platforms(at, all, () => false, level).length, 0);
  assert.equal(platforms(at, all, clear, x => 4 + x).length, 0);
  assert.equal(platforms(at, all, clear, () => NaN).length, 0);
  const edge = platforms(at, all, x => x < 1.9, level);
  assert.ok(edge.every(s => s.x < 1.6));
});

test('only occupied spots play and a new audio output replaces the previous send', () => {
  const scene = new THREE.Scene();
  const game = { scene, THREE, heightAt: level };
  const start = touringBand({ mask: 63 });
  assert.equal(start({ at, song }, game, () => false), null);
  const band = start({ at, song }, game, x => Math.abs(x) < 1);
  assert.equal(band.count, 1);
  const notes = [], disconnected = [];
  const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const context = {
    currentTime: 0,
    createGain() {
      return { gain: { ...param }, connect() {}, disconnect() { disconnected.push(this); } };
    },
    createOscillator() {
      return {
        frequency: param, connect() {}, disconnect() {}, stop() {},
        start(t) { notes.push([this.type, t]); },
      };
    },
  };
  const output = {};
  for (let i = 0; i < song.beats * 2; i++) band.schedule(context, output, i / 2, (i + 1) / 2, 0);
  const melody = song.notes.filter(([t, , , , kind]) => kind === 'm' && (t % 4 === 0 || t % 4 === 3));
  assert.deepEqual(notes, melody.map(([t]) => ['sawtooth', t * (60 / song.bpm)]));
  assert.equal(disconnected.length, 0);
  band.schedule(context, {}, 0, .5, song.secs);
  assert.equal(disconnected.length, 1);
  band.dispose();
  assert.equal(disconnected.length, 2);
  assert.equal(scene.children.length, 0);
});

test('an invitation costs no terrain probes outside the existing card radius', () => {
  const stage = guestStage();
  let probes = 0;
  const terrain = () => { probes++; return clear; };
  const game = { scene: new THREE.Scene(), THREE };
  const site = { at, song, d: SHOW_R };
  stage.update(site, game, terrain, 0);
  invite(touringBand({ mask: 63 }));
  stage.update({ ...site, d: SHOW_R + 1 }, game, terrain, 0);
  assert.equal(probes, 0);
  for (let i = 0; i < 100; i++) stage.update(site, game, terrain, i);
  assert.equal(probes, 1);
  assert.equal(stage.count, 5);
  assert.equal(game.scene.children.length, 1);
  stage.update(null, game, terrain, 0);
  assert.equal(game.scene.children.length, 0);
  stage.drop();
  invite(null);
});
