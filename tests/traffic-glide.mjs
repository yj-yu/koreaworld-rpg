// Cars take their full step in turn (25 to 30 a second near the player, about 15 far away or outside the picture) and glide in between
// (src/traffic/index.js glideFrom, easeIn, glide). At 60 frames a second the drawn cars must still move as smoothly as with a full step
// every frame, must not roll back, and must drive on at the same speed. Reference, full step every frame, 90 s, Gangnam Station:
// 20 hops over 10 cm and 3 turns over 3 degrees in 100,000 car frames, no turn over 9 degrees.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createTrafficManager } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const rd = f => fs.readFileSync(f), js = f => JSON.parse(rd(f));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const meta = js('public/data/traffic-meta.json'), ws = js('public/data/world-static.json'), base = js('public/chunks/manifest.json');
const extra = ['tunnel-roads', 'road-links', 'side-roads', 'turn-links'].map(n => js(`public/data/${n}.json`));
const roads = [extra[0], ...extra.slice(1).map(x => x.roads)].flat(), ow = '0'.repeat(extra[0].length) + extra.slice(1).map(x => x.ow).join('');
const manifest = { ...base, mapRoads: base.mapRoads.concat(roads), mapOW: base.mapOW + ow };
const files = { 'traffic-pack.fmb': 'public/models/traffic-pack.fmb', 'seoul-signal.glb': 'public/models/seoul-signal.glb', 'seoul-signals.bin': 'public/data/seoul-signals.bin' };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.startsWith('file:') && s.includes('/data/hd/')) { const f = new URL(s.split('?')[0]); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = rd(f); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; }
  for (const k in files) if (s.includes(k)) { const b = rd(files[k]); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => meta };
  return { ok: false, status: 404 };
};
globalThis.postMessage = () => {};
setTrafficMeta(meta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' } };
globalThis.__koopTrafficX = 1; // every extra slot in service, as on a desktop with room

const scene = new THREE.Scene();
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const st = { pos: new THREE.Vector3(4377, 0, 7606), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const traffic = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: ws.busLines });
await traffic.readySignals;
const HZ = 60, dt = 1 / HZ, { x, z } = st.pos, cam = new THREE.PerspectiveCamera(60, 1.6, .1, 3000);
const picture = away => { // the game tells the traffic what the camera saw; from 4 km up, looking away, no car is in the picture
  cam.position.set(x, away ? 4000 : 3, z); cam.lookAt(x, away ? 9000 : 3, z - 10); cam.updateMatrixWorld();
  scene.onBeforeRender({ getRenderTarget: () => null, info: { render: {} }, shadowMap: {} }, scene, cam);
};
for (const away of [false, true]) {
  // A car over 120 m away and outside the picture sleeps for up to a tenth of a second and then takes the whole distance at once: it stands
  // between two hops, nobody sees it, and over time it must still cover the distance its speed says (naps, way, due).
  const last = new Map(); let n = 0, hops = 0, turns = 0, spins = 0, back = 0, speed = 0, glides = 0, moving = 0, naps = 0, dots = 0, way = 0, due = 0;
  const view = new THREE.Frustum(), ball = new THREE.Sphere();
  for (let i = 0; i < 50 * HZ; i++) {
    traffic.update(dt, st.pos, null, []); picture(away); if (!i) view.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    if (i < 10 * HZ) continue;
    for (const a of traffic.agents) {
      const m = a.motion, l = last.get(a);
      if (l && l.on && a.active) {
        const dx = m[4] - l.x, dz = m[6] - l.z, d = Math.hypot(dx, dz), w = Math.abs(Math.atan2(Math.sin(m[9] - l.w), Math.cos(m[9] - l.w)));
        const unseen = Math.hypot(m[4] - x, m[6] - z) > 115 && !view.intersectsSphere(ball.set(ball.center.set(m[4], m[5] + 1, m[6]), a.len * .5 + 13));
        if (d < 5 && m[1] > .5) { way += d; due += m[1] * dt; if (unseen) { moving++; naps += d === 0 || d > m[1] * dt * 2; glides += a._hs > 0; } }
        if (d < 5 && !unseen) { // farther: placed again
          n++; speed += d / dt; if (m[1] > .5) { moving++; glides += a._hs > 0; } // a car waiting at a light says nothing about gliding
          if (Math.abs(d - m[1] * dt) > .1) Math.hypot(m[4] - x, m[6] - z) > 250 ? dots++ : hops++; // over 250 m away full steps are a tenth of a second apart, and 10 cm is half a pixel
          if (w > .052) turns++;
          if (w > .16) spins++;
          if (dx * l.fx + dz * l.fz < -.01) back++;
        }
      }
      last.set(a, { x: m[4], z: m[6], w: m[9], fx: m[7], fz: m[8], on: a.active });
    }
  }
  const per = v => v / n * 1e5, line = `${away ? 'outside the picture' : 'in the picture'}: ${(glides / moving * 100).toFixed(1)}% of ${moving} moving car frames glide (${n} in all), mean ${(speed / n).toFixed(2)} m/s, per 100,000: ${per(hops).toFixed(1)} hops, ${per(turns).toFixed(1)} turns over 3 deg, ${per(spins).toFixed(1)} over 9 deg, ${per(back).toFixed(1)} back`;
  console.log('[traffic-glide]', line);
  console.log(`[traffic-glide] ${(naps / moving * 100).toFixed(1)}% asleep, ${per(dots).toFixed(1)} hops over 250 m away, ${(way / due * 100).toFixed(1)}% of the distance due, ${(way / dt / moving).toFixed(1)} m/s when moving`);
  assert.ok(moving > n * .3 && (glides + naps) / moving > (away ? .6 : .4), `cars no longer take turns: ${line}`);
  assert.ok(way / due > .93 && way / due < 1.07, `cars cover ${(way / due * 100).toFixed(1)}% of the distance their speed says`);
  assert.ok(per(hops) < 60 && per(dots) < 80 && per(turns) < 40 && per(spins) < 4 && per(back) < 40, line);
  assert.ok(way / dt / moving > 5 && way / dt / moving < 14, `moving cars do ${(way / dt / moving).toFixed(1)} m/s`);
}

// Flying past must not stop the city: above 28 m/s (100 km/h) every car in the street used to stand still until the player slowed down.
st.mode = 'fly'; st.flyVel = new THREE.Vector3();
for (const v of [40, 280]) {
  const last = new Map(); let moving = 0, frozen = 0, near = 0;
  st.pos.set(x, 90, z); st.flyVel.set(v, 0, 0);
  for (let i = 0; i < 8 * HZ; i++) {
    st.pos.x += (i < 4 * HZ ? v : -v) * dt; // out and back over the same streets
    traffic.update(dt, st.pos, null, []);
    for (const a of traffic.agents) {
      const m = a.motion, l = last.get(a);
      if (a.active && Math.hypot(m[4] - st.pos.x, m[6] - st.pos.z) < 400) near++;
      if (l && l.n === a.spawnN && a.active && m[1] > 3) { moving++; frozen += Math.hypot(m[4] - l.x, m[6] - l.z) < 1e-4; }
      last.set(a, { x: m[4], z: m[6], n: a.spawnN });
    }
  }
  const line = `flying at ${v} m/s: ${(frozen / moving * 100).toFixed(1)}% of ${moving} frames of driving cars without movement, ${(near / 8 / HZ).toFixed(0)} cars within 400 m`;
  console.log('[traffic-glide]', line);
  assert.ok(moving > 5000 && frozen / moving < .02 && near / 8 / HZ > 5, line);
}
process.exit(0);
