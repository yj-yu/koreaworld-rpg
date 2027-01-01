// Real regional meshes and ride clocks. The context, decoding and fetch are fakes, so no audio plays.
import assert from 'node:assert/strict';
import { setImmediate as frame } from 'node:timers/promises';
import * as THREE from 'three';
import { STAY, raised } from '../public/rides/cycle.js';
import { createSeoulLand } from '../public/rides/regional/seoulland.js';
import { createGyeongju } from '../public/rides/regional/gyeongju.js';
import { topSpin } from '../public/rides/regional/top-spin.js';
import { tornado, klake } from '../public/rides/regional/pendulum.js';

const requests = [], started = [], playing = new Set();
let time, ports = 0, decoded = 0, delay;
const param = () => ({ value: 0, setTargetAtTime(v) { assert.ok(Number.isFinite(v)); this.value = v; } });
const node = () => ({
  gain: param(), frequency: param(), playbackRate: param(), pan: param(),
  connect(p) { this.out = p; }, disconnect() {},
  start() { playing.add(this); started.push(this); },
  stop() { assert.ok(playing.delete(this), 'each source stops just once'); },
});
const ctx = {
  state: 'running', get currentTime() { return time; },
  createGain: node, createBufferSource: node, createStereoPanner: node, createBiquadFilter: node,
  async decodeAudioData(name) { decoded++; return { name }; },
};
const api = { ctx, out: {}, edges: () => [0, 2], sample: () => assert.fail('do not request wind, water or splash') };
const camera = new THREE.PerspectiveCamera(), pos = new THREE.Vector3(), origin = { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 };
const G = globalThis.__game = {
  camera, manifest: { origin }, st: { mode: 'walk', pos }, home: {}, month: 12, clockH: 14, heightAt: () => 20,
};
const oldTime = Date.now, oldFetch = globalThis.fetch;
Date.now = () => time * 1000;
const sfx = globalThis.__koopSfx = { on: false, port() { ports++; return api; } };
globalThis.fetch = async (src, { signal }) => {
  requests.push({ src, signal });
  return { ok: true, arrayBuffer: async () => { await delay; return src; } };
};
try {
  for (const [make, r, phase] of [[createSeoulLand, topSpin, 0], [createGyeongju, tornado, 0], [createGyeongju, klake, 37]]) {
    const { at: [lat, lon], kind, T } = r, x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
    const start = Math.floor(18e8 / (STAY + T)) * (STAY + T) + STAY - phase;
    const first = started.length, count = requests.length, idle = ports;
    const look = d => { camera.position.set(x + d, 22.12, z); camera.updateMatrixWorld(); pos.copy(camera.position); };
    time = start - 3;
    const host = await make({ THREE, scene: new THREE.Scene(), assetUrl: p => '/' + p });
    const step = (t, close = true) => { time = start + t; host.update(.125, pos, null, close); };
    sfx.on = false; look(1); step(-3);
    sfx.on = true; look(65); step(-3);
    G.home.room = true; look(1); step(-3); G.home.room = false;
    G.clockH = 1; step(-3); G.clockH = 14;
    assert.equal(ports, idle); assert.equal(requests.length, count);
    // Even a late module import cannot start a sound after the visitor has left.
    step(-3); look(80); step(-3); await frame(); step(-3);
    assert.equal(requests.length, count);
    look(4);
    for (let i = 0; i < 1000 && requests.length === count; i++) { step(-3); await frame(); }
    await frame();
    assert.deepEqual(requests.slice(count).map(q => q.src).sort(), ['/rides/sounds/lock.mp3', '/rides/sounds/motor.mp3']);
    step(-2.125); assert.ok(raised(host.now(kind)) > 0); assert.equal(started.length, first);
    step(-2); assert.equal(raised(host.now(kind)), 0);
    step(-1.875); assert.equal(started.length, first + 1);
    assert.equal(started.at(-1).buffer.name, '/rides/sounds/lock.mp3');
    assert.ok(!started.at(-1).loop);
    let peak = 0;
    for (let t = 0; t < T; t += .125) {
      step(t);
      const m = started.at(-1);
      if (m.loop) {
        assert.equal(m.buffer.name, '/rides/sounds/motor.mp3');
        assert.ok(m.playbackRate.value >= .65 && m.playbackRate.value <= 1.14);
        peak = Math.max(peak, m.out.out.gain.value);
      }
    }
    assert.ok(peak > .16 && peak < .48, kind + ' actual motion drives the motor');
    assert.equal(started.length, first + 2, 'a single latch and one motor loop');
    step(T); step(T + 5); assert.ok(![...playing].some(o => o.loop), 'no motor at rest');
    step(T + STAY - 2.75); step(T + STAY - 1.5);
    assert.equal(started.length, first + 2, 'no replay on a clock jump');
    look(66); step(T + STAY); assert.ok(!requests.at(-1).signal.aborted);
    look(70); step(T + STAY); assert.ok(requests.slice(count).every(q => q.signal.aborted));
    assert.equal(playing.size, 0); assert.equal(requests.length, count + 2);
    const before = decoded;
    const wait = Promise.withResolvers(); delay = wait.promise;
    look(5); step(-3); await frame();
    assert.equal(requests.length, count + 4);
    sfx.on = false; step(-3);
    wait.resolve(); await frame(); delay = null;
    assert.equal(decoded, before); assert.ok(requests.at(-1).signal.aborted, 'muting cancels pending buffers');
    sfx.on = true; step(-3); await frame(); step(-2.25); step(-2);
    assert.equal(playing.size, 1);
    host.dispose(); host.dispose(); step(-1);
    assert.equal(playing.size, 0); assert.ok(requests.slice(count).every(q => q.signal.aborted));
  }
} finally {
  globalThis.fetch = oldFetch; Date.now = oldTime; delete globalThis.__game; delete globalThis.__koopSfx;
}
console.log('regional-ride-sound', '3 machines, 2 files each, no voices, no active sources');
