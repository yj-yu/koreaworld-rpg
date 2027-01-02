// What a temple costs in a frame, without a browser: everything public/temples does in 10,000 frames at 60 a second, in the busiest hours there are. The ground is
// a function of this file, a cheap stand-in for the lookup of the game; how often it is asked is counted and limited. The limit is for a slow runner.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const FRAMES = 10000;
const LIMIT = .1; // ms a frame, all together
const TRIANGLES = 20000;
const pos = new THREE.Vector3();
let asked = 0;
const surfaceAt = (x, z) => { asked++; return 1 + .2 * Math.sin(x * .1) * Math.cos(z * .1); };
const asks = new Set();
globalThis.document ??= { baseURI: 'http://localhost/' };
globalThis.__game = {
  st: { pos, mode: 'walk' }, heightAt: surfaceAt, surfaceAt, toast() {}, streamer: { collider: { hits: () => false } },
  interact: { register: o => asks.add(o) }, weather: { mode: 'clear', liveData: { tempC: 9, windSpeedMs: 2, windDirDeg: 40 } },
};
const theme = await import('../public/temples/theme.js');
const { createLive } = await import('../public/temples/live/index.js');
const { BEAT, SLOW } = await import('../public/temples/live/monks.js');
const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));

const CASES = [
  ['a day off in October, everybody at work and visitors', 'songgwangsa', '2026-10-24T14:00', false],
  ['the file and the instruments in the evening', 'songgwangsa', '2026-10-24T17:50', false],
  ['kimchi making on a day off', 'woljeongsa', '2026-11-07T14:30', false],
  ['the same on a phone', 'woljeongsa', '2026-11-07T14:30', true],
];
for (const [name, id, when, low] of CASES) {
  const ms = Date.parse(when + '+09:00');
  const scene = globalThis.__game.scene = new THREE.Scene();
  const day = Math.floor((ms + 324e5 - Date.UTC(new Date(ms).getUTCFullYear(), 0, 1)) / 864e5);
  const env = { THREE, low, day, dayMs: ms, hour: (ms + 324e5) % 864e5 / 36e5, H: surfaceAt };
  const data = await theme.load({ json: async () => read('public/data/country/temples.json') });
  const place = data.places.all.find(p => p.id === id);
  data.places.near(place.x, place.z, 1);
  for (const p of place.pieces) p.spot = { x: p.x, y: 1, z: p.z, yaw: 0, point: (u, v) => [p.x + u, p.z + v] };
  pos.set(place.x + 3, 1, place.z + 3);
  const out = [];
  data.live = createLive(env, scene);
  const { nearby } = scene.userData;
  const frame = i => {
    env.hour += 1 / 60 / 3600;
    if (i % 30 === 0) theme.sites(data, pos.x, pos.z, 210, env);
    nearby.step(1 / 60, pos);
    out.length = 0;
    for (const o of asks) o.near(pos.x, pos.z, out);
  };
  // the figures are made one in a frame, then the code is warm
  let slowest = 0;
  const { monks } = (frame(0), data.live).visit;
  for (let i = 1; i <= monks.all.length + 1; i++) { const t = performance.now(); frame(i); slowest = Math.max(slowest, performance.now() - t); }
  assert(monks.rig, 'the mesh is there');
  for (let i = 0; i < 3000; i++) frame(i);
  asked = 0;
  let uploads = 0;
  const flush = monks.rig.flush;
  monks.rig.flush = () => { uploads++; flush(); };
  let most = 0;
  let worst = 0;
  const start = performance.now();
  for (let i = 0; i < FRAMES; i++) { frame(i); most = Math.max(most, monks.seen); worst = Math.max(worst, monks.rig.mesh.geometry.drawRange.count / 3); }
  const cost = (performance.now() - start) / FRAMES;
  const geo = monks.rig.mesh.geometry;
  const bytes = [...Object.values(geo.attributes), geo.index].reduce((n, a) => n + a.array.byteLength, 0);
  console.log(`${name}: ${cost.toFixed(4)} ms a frame, up to ${most} people, ${worst} triangles, ${(bytes / 1e6).toFixed(2)} MB, ${(uploads / FRAMES).toFixed(2)} uploads and ${(asked / FRAMES).toFixed(2)} looks at the ground a frame, slowest figure ${slowest.toFixed(1)} ms`);
  assert(most >= (low ? 6 : 10), `${name}: only ${most} people`);
  assert(cost < LIMIT, `${name}: ${cost} ms`);
  assert(worst <= TRIANGLES, `${name}: ${worst} triangles`);
  assert(bytes < 2e6, `${name}: ${bytes} bytes`);
  assert(uploads / FRAMES < .35 && asked / FRAMES < 2);

  // at night nobody is about: nothing is written and nothing is drawn
  env.hour = 1;
  for (let i = 0; i < 6000; i++) { env.hour = 1; frame(i); }
  uploads = 0;
  asked = 0;
  for (let i = 0; i < 600; i++) { env.hour = 1; frame(i); }
  assert.deepEqual([monks.seen, monks.rig.mesh.visible, uploads, asked], [0, false, 0, 0], name);
  data.live.dispose();
}
assert(1 / BEAT <= 25 && 1 / BEAT >= 15 && SLOW > BEAT);
console.log('temples cost [OK]');
