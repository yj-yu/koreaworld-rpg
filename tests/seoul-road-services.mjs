// 서울 도로 청소, 제설, 물청소 차(public/traffic-ext/night-services.js를 서울 길에도, src/traffic/index.js nsCtx ok/noGarbage):
// 지방과 같은 시각과 날씨 규칙으로 서울 큰길에 쓸기 차(4:30~7시), 눈 오면 제설 날, 폭염 낮 물청소. 쓰레기차는 서울 것(street-traffic.js) 그대로.
// Run: node tests/seoul-road-services.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ploughPaths } from '../src/road-snow.js';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  return { ok: false, status: 404 };
};
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear', snowCover: 0 } };
globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
const [X, Z] = toXZ(37.5665, 126.978);
st.pos.set(X, 0, Z); T.onTeleport(st.pos);
const run = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, null, null); };
const sweepers = () => T.agents.filter(a => a.kind === 'sweeper' && a.active && !a.off);
run(90); for (let k = 0; k < 40 && !T.stats?.().nightServices; k++) { await new Promise(r => setTimeout(r, 20)); run(2); }
const S = () => T.stats().nightServices;
assert.ok(S(), 'night services loaded in Seoul');
run(60); assert.equal(sweepers().length, 0, 'no sweepers at a clear noon');
globalThis.__game.weather = { mode: 'snow', snowCover: 0 };
run(1200); const ns = sweepers().length;
assert.ok(ns > 0, 'ploughs out in Seoul snow'); assert.equal(S().plows, S().sweepers);
assert.ok(ploughPaths.value[3] > 0, 'moving blades clear actual Seoul road segments');
assert.ok(sweepers().every(a => !a.edge?.kr), 'on Seoul roads');
assert.equal(S().garbage, 0, "Seoul's garbage trucks stay with street-traffic");
run(900); assert.ok(sweepers().some(a => a.edge.c >= 1 && a.edge.c <= 2), 'ploughs work the Seoul arterials ' + sweepers().map(a => a.edge.c));
// 새벽 쓸기(맑은 날 5:30)
globalThis.__game.weather = { mode: 'clear', snowCover: 0 }; globalThis.__game.hour = 5.5; globalThis.__game.env.tod = 'morning'; run(600);
assert.ok(sweepers().length > 0 && S().plows === 0, 'dawn sweepers in Seoul');
assert.ok(ploughPaths.value.every(v => !v), 'dawn brushes leave no plough paths');
console.log(`[PASS] Seoul road services: ${ns} ploughs in snow at noon, none on a clear noon, sweepers at dawn`);
process.exit(0);
