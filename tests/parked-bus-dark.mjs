// Parked buses dark inside at night, school buses with a blank LED sign (scripts/patches/parked-bus-dark.mjs, src/traffic/index.js
//   refreshParked; gpu-a shots-1213-e section 1: faint destination dots in the front panel, yellow-lit empty interiors at 20:00).
//   1. shader text (public/data/traffic-meta.json veh[3]): livery pattern read as mod(vB.a, 16); window night glow only without flag 16;
//      LED sign emission only without flag 32; the patch script is idempotent (each new part once, old part gone)
//   2. Iksan with a school yard plate, weekday 20:00 (night): the two parked school buses carry flags 16 + 32 (pattern 1 kept), other
//      parked buses flag 16, every running bus slot with a packed livery none; decoded as the vertex shader does (veh[1]), the school
//      buses get no window glow and no LED emission at night, running buses keep both
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

// 1. shader text
const V3s = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')).veh[3];
for (const [nw, old] of [['float y=p.y,P=mod(vB.a,16.);', 'float y=p.y,P=vB.a;'], ['if(w&&mod(vB.a,32.)<15.5)totalEmissiveRadiance+=a*max(n-.15,0.)', 'if(w)totalEmissiveRadiance+='], ['else totalEmissiveRadiance+=k>4.5?float(vB.a<31.5)*mix(a,', 'else totalEmissiveRadiance+=k>4.5?mix(a,']]) {
  assert.equal(V3s.split(nw).length - 1, 1, `veh[3] has once: ${nw}`); assert.ok(!V3s.includes(old), `veh[3] old part gone: ${old}`);
}
console.log('[PASS] 1. shader: pattern mod 16, window glow off with flag 16, LED off with flag 32');

// 2. Iksan at night with a school yard
// Iksan, real regional roads (the harness of tests/regional-school-buses.mjs)
const LAT = 36.18666, LON = 127.10305, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), loaded = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  loaded.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
globalThis.__game = { env: { tod: 'noon' }, hour: 13, weekday: 3 };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.onTeleport(st.pos);
const settle = async (h, wd) => { globalThis.__game.hour = h; globalThis.__game.weekday = wd; for (let k = 0; k < 60; k++) { T.update(0.1, st.pos, null, null); if (k % 10 === 0) await new Promise(r => setTimeout(r, 5)); } return T.parked; };
// a school yard plate (unit box scaled, as public/props/school-yards.js: dirt colour, top at 1.5 m)
const yard = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 1); yard.name = 'school-yards';
const yx = X + 40, yz = Z + 10, ang = 0.4, ux = Math.cos(ang), uz = -Math.sin(ang);
yard.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(yx, 1.25, yz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), new THREE.Vector3(60, 0.5, 34)));
yard.setColorAt(0, new THREE.Color(0.35, 0.2, 0.1)); scene.add(yard);
const night = async () => { await settle(20, 3); await new Promise(r => setTimeout(r, 2100)); return settle(20.01, 3); };
globalThis.__game.env.tod = 'night';
const P = await night(), bus = P.filter(p => p.model === 'traffic-blueBus');
const im = scene.getObjectByName('traffic-blueBus'), c = new THREE.Color(), M4 = new THREE.Matrix4(), V = new THREE.Vector3();
// as veh[1]: instanceColor.r > 1.5 is a livery slot; blue integer part / 256 = pattern (+ flags)
const flagsAt = i => { im.getColorAt(i, c); return c.r > 1.5 ? Math.floor((c.b - 2) / 256) : -1; };
const shown = i => { im.getMatrixAt(i, M4); return V.setFromMatrixPosition(M4).y > -9000; };
const glow = F => F % 32 < 15.5, led = F => F < 31.5;
const parked = [], running = [];
for (let i = 0; i < im.count; i++) { if (!shown(i)) continue; const F = flagsAt(i); if (F < 0) continue; (i >= im.pk0 ? parked : running).push(F); }
const school = parked.filter(F => F >= 48), other = parked.filter(F => F < 48);
console.log(`[info] Iksan weekday 20:00: parked school buses ${bus.length} (slots with flags ${school.join(',')}), other parked buses ${other.length} (${other.join(',')}), running buses with a livery ${running.length}`);
assert.equal(bus.length, 2, 'two school buses parked at night');
assert.equal(school.length, 2, 'both carry the school flags');
assert.ok(school.every(F => F % 16 === 1 && !glow(F) && !led(F)), 'school buses: pattern 1, no window glow, blank LED sign');
assert.ok(other.every(F => F >= 16 && F < 32 && !glow(F) && led(F)), 'other parked buses: dark windows, LED as before');
assert.ok(running.every(F => F < 16 && glow(F) && led(F)), 'running buses unchanged');
console.log(`[PASS] 2. parked buses: ${school.length} school buses dark with a blank sign, ${other.length} other parked dark, ${running.length} running buses unchanged`);
process.exit(0);
