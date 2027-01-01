// 서울 도로 공사(public/traffic-ext/roadworks.js를 서울 길에도, src/traffic/index.js FXs 공사장 자리, rwCtx ok): 지방과 같은 규칙으로
// 공사장 옆 큰길 바깥 차로를 콘으로 막고 굴착기와 신호수, 평일 낮(9~17시)만, 일요일 공휴일 비 눈은 쉼.
// Run: node tests/seoul-roadworks.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async url => { const s = String(url).replace(/^.*?\/public\//, '').replace(/^\.?\//, ''); const fp = 'public/' + s.replace(/^(models|data)/, '$1');
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(b) }; }
  return { ok: false, status: 404 }; };
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 11, weekday: 3, weather: { mode: 'clear', snowCover: 0, normalDays: () => [{ lo: 15, hi: 25 }] } };
globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
const at = async (la, lo, n = 300) => { const [X, Z] = toXZ(la, lo); st.pos.set(X, 0, Z); T.onTeleport(st.pos); for (let i = 0; i < n; i++) { T.update(1 / 30, st.pos, null, null); if (i % 30 === 0) await new Promise(r => setTimeout(r, 30)); } return T.stats().roadworks; };
const z1 = (await at(37.5665, 126.978)).zones, z2 = (await at(37.5172, 127.0473)).zones;
assert.ok(z1 + z2 >= 1, `lane closures by Seoul building sites on a weekday morning (${z1}, ${z2})`);
// 일요일, 저녁에는 새로 막지 않음(이미 있던 것은 걷힘)
globalThis.__game.weekday = 0; const s0 = await at(37.5665, 126.978, 300); assert.equal(s0.zones, 0, 'no works on Sunday');
globalThis.__game.weekday = 3; globalThis.__game.hour = 20; const s1 = await at(37.5172, 127.0473, 300); assert.equal(s1.zones, 0, 'none in the evening');
console.log(`[PASS] Seoul road works: ${z1 + z2} lane closures by building sites (city hall, Gangnam) on a weekday morning, none on Sunday or in the evening`);
process.exit(0);
