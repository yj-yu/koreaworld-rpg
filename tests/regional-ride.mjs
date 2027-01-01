// 서울 밖의 구급차: 실제 도로망에서 부르면 오고, 환자를 태우고 병원까지 달린다 (public/traffic-ext/dispatch.js, data/bases)
//  0. 신고 자리의 첫 길로 들어오는 길이 없는 곳에서도 온다(왜관)
//  1. 다른 길과 이어지지 않은 길 위에 나타나지 않고 병원까지 달린다(울산 삼산동)
//  2. 고속도로를 타고 받아 둔 길 밖으로 먼저 나가야 하는 곳에서도 병원에 닿는다(옥천)
//  3. 소방차가 그 지역 소방서에서 나와 돌아가고, 순찰차가 체포된 사람을 태우고 그 지역 경찰서까지 간다(의정부)
// Run: node tests/regional-ride.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import { createTrafficManager } from '../src/traffic/index.js';

const json = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const file = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async u => {
  const p = 'public/' + String(u).replace(/^.*\/public\//, '').replace(/\?.*/, '').replace(/^\.?\//, '');
  return fs.existsSync(p) ? { ok: true, status: 200, arrayBuffer: async () => file(p), json: async () => json(p) } : { ok: false, status: 404 };
};
const el = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: el, querySelectorAll: () => [], remove() {}, replaceChildren() {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {},
  getContext: () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }) });
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: () => null, body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
setTrafficMeta(json('public/data/traffic-meta.json')); await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { manifest: json('public/chunks/manifest.json'), env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' } }; globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true }, coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const manifest = json('public/chunks/manifest.json'), kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p }); await kr.readyP;
const full = new Map(), C = CHUNK_SIZE;
async function ensure(x, z) { const cx = Math.floor(x / C), cz = Math.floor(z / C), want = new Set(); let n = 0;
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const k = (cx + a) + ',' + (cz + b); want.add(k); if (full.has(k)) continue; n++; const d = decodeChunk((await kr.buildChunk(cx + a, cz + b)).raw); full.set(k, d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  for (const k of full.keys()) if (!want.has(k)) full.delete(k); return n; }
const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * C - x) < r + C && Math.abs((b + .5) * C - z) < r + C) yield* v; } }, roadSegsAround: () => [] };
coll.hasRoad = () => false;
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: json('public/data/world-static.json').busLines });
await T.readySignals;
const run = n => { for (let i = 0; i < n; i++) T.update(1 / 20, st.pos, null, null); }, O = manifest.origin, tick = ms => new Promise(r => setTimeout(r, ms));
// The routes and the bases are the subject here, so the traffic is the base fleet on every machine: with the extra cars (traffic-ext/regional.js
// extraShare turns them on by the speed of the machine) a fire engine without its siren can queue for minutes at Uijeongbu Station.
globalThis.__koopTrafficX = 0;
for (const [name, lat, lon, hospital, ride] of [['왜관', 35.9956, 128.4017, null, false], ['울산 삼산동', 35.5385, 129.338, '울산병원', true], ['옥천', 36.31338, 127.56509, '옥천성모병원', true]]) {
  const X = (lon - O.lon) * O.kx, Z = -(lat - O.lat) * O.kz; await ensure(X, Z); st.pos.set(X, 0, Z); T.onTeleport(st.pos); run(30);
  for (let k = 0; k < 300 && !T.dispatch?.nearest('hospital', X, Z, 60000); k++) { await tick(20); run(1); }
  const D = T.dispatch; let r = null, why = '';
  for (let k = 0; k < 60 && !r; k++) { r = D.call({ kind: 'ambulance', from: 'hospital', x: X, z: Z, y: 0, along: 7, min: 3, onStop: () => {}, onEnd: (_, w) => { why = w; } }); await tick(4); run(15); }
  assert.ok(r, `${name}: ${D.why}`);
  let t = 0; while (r.state === 'drive' && t < 200) { run(1); if (Math.round((t += 1 / 20) * 20) % 20 === 0) await tick(1); }
  assert.equal(r.state, 'there', `${name}: 구급차가 온다 (${why})`);
  if (ride) {
    const m = r.ag.motion; let end = null, n = 0; assert.equal(r.base.name, hospital);
    r.goTo(r.base, { reach: 150, siren: true, onStop: () => { end = 'there'; }, onFail: (_, w) => { end = w; } });
    for (t = 0; !end && t < 900; t += 1 / 20) { st.pos.set(m[4], 0, m[6]); run(1); if (n++ % 20 === 0) { await ensure(m[4], m[6]); await tick(1); } }
    assert.equal(end, 'there', `${name}: ${hospital}까지`); assert.ok(Math.hypot(m[4] - r.base.x, m[6] - r.base.z) < 250);
  }
  r.cancel(); run(5); console.log(`${name} ok, ${Math.round(t)} s`);
}
{
  const X = (127.03661 - O.lon) * O.kx, Z = -(37.73956 - O.lat) * O.kz; await ensure(X, Z); st.pos.set(X, 0, Z); T.onTeleport(st.pos); run(30);
  const D = T.dispatch, m = kind => async () => { let r = null; for (let k = 0; k < 90 && !r; k++) { r = D.call({ kind, x: X, z: Z, y: 0, along: 15, min: 5 }); await tick(4); run(15); } assert.ok(r, `${kind}: ${D.why}`); for (let t = 0; r.state === 'drive' && t < 200; t += 1 / 20) { run(1); if (Math.round(t * 20) % 20 === 0) await tick(1); } assert.equal(r.state, 'there', `${kind}: ${r.why}`); return r; };
  const fire = await m('firetruck')(), home = D.stats.home || 0; assert.equal(fire.base.name, '의정부소방서'); fire.release(); for (let k = 0; k < 6000 && (D.stats.home || 0) === home; k++) run(1); assert.equal(D.stats.home, home + 1, '소방서로 돌아간다');
  const car = await m('police')(), b = D.nearest('police', X, Z, 60000), ag = car.ag; assert.equal(b.name, '의정부경찰서'); car.release({ home: false });
  let end = null, n = 0; assert.ok(D.adopt(ag, { x: b.x, z: b.z, base: b, along: 0, reach: 140, siren: false, onStop: () => { end = 'there'; }, onEnd: (_, w) => { end ??= w; } }), '순찰차');
  for (let t = 0; !end && t < 600; t += 1 / 20) { st.pos.set(ag.motion[4], 0, ag.motion[6]); run(1); if (n++ % 20 === 0) { await ensure(ag.motion[4], ag.motion[6]); await tick(1); } }
  assert.equal(end, 'there'); assert.ok(Math.hypot(ag.motion[4] - b.x, ag.motion[6] - b.z) < 250); console.log('의정부 소방차와 순찰차 ok');
}
process.exit(0);
