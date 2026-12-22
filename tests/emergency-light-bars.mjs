// V41 ambulance and fire engine light bars at night (gpu-a shots-1212-w 2: the ambulance bar looked dark in 6 night shots).
//   The path: the agent's sr (siren) sets aSig bits 8 / 16 alternating at 3 Hz (src/traffic/index.js); syncHi copies them, plus 32 x slot,
//   to the drawn instances (rIM or hiIM), the traffic shader (traffic-meta veh) lights class 8 vertices (above 1.5 m, red near (0.6, <0.03, x) or
//   blue near (x, >0.04, 0.55)): bit 8 the right side, bit 16 the left; with no bit the bar is dimmed (an idle vehicle drives dark).
//   1) the ambulance (red left, blue right) and fire engine (red both sides) low-poly meshes carry class 8 bar vertices on both sides; the
//      lit colour comes from the side (left red, right blue), not the vertex (the police car's bar is
//      painted, not class 8); no street car is swapped for a near GLB (only buses have one), so the low-poly bar is what is seen
//   2) Busan Seomyeon at 22:00 (real roads, the harness of tests/regional-night-buses.mjs, copied): traffic.siren('ambulance') lights the
//      nearest ambulance; over 4 s its drawn instance shows the right and the left side lit in turn (shader rule evaluated on the drawn aSig);
//      an idle ambulance's drawn bar is dark; siren(kind, false) turns it off; the same for the fire engine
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

// Seomyeon, Busan (the browser shot that had 0 cars 5 s after arrival)
const LAT = 35.1578, LON = 129.0597, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
assert.ok(nRoads > 1000, `real Seomyeon near chunks carry city roads (${nRoads})`);
const order = [...full.keys()].sort((a, b) => { const d = k => { const [x, z] = k.split(',').map(Number); return (x - ctx) ** 2 + (z - ctz) ** 2; }; return d(a) - d(b); });

const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(trafficMeta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
const scene = new THREE.Scene(), xs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  const [gx, gz] = f.slice(3, -5).split('_').map(Number);
  if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
assert.ok(xs.length > 30, `real Seomyeon bus stops (${xs.length})`);
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
globalThis.__game.env.tod = 'night'; globalThis.__game.hour = 22;
// 1) bar vertices (the shader's class 8 rule on the low-poly geometry)
const cls = im => {
  const p = im.geometry.attributes.position, c = im.geometry.attributes.color, o = { red: [0, 0], blue: [0, 0] };
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), r = c.getX(i), g = c.getY(i); let b = c.getZ(i); if (b <= -0.0005) b = -b - 0.001;
    if (y > 1.5 && Math.abs(r - 0.62) < 0.03 && Math.abs(g - 0.3) < 0.03 && b < 0.03) continue;
    if (y > 1.5 && Math.abs(r - 0.6) < 0.03 && g < 0.03) o.red[x < 0 ? 0 : 1]++;
    else if (y > 1.5 && Math.abs(b - 0.55) < 0.03 && r < 0.05 && g > 0.04) o.blue[x < 0 ? 0 : 1]++;
  }
  return o;
};
const IM = k => T.agents.find(a => a.kind === k).im;
const ca = cls(IM('ambulance')), cf = cls(IM('firetruck')), cp = cls(IM('police'));
console.log(`[info] class 8 bar vertices (left/right): ambulance red ${ca.red} blue ${ca.blue}; fire engine red ${cf.red} blue ${cf.blue}; police red ${cp.red} blue ${cp.blue}`);
for (const [n, o] of [['ambulance', ca], ['fire engine', cf]]) assert.ok(o.red[0] + o.blue[0] >= 12 && o.red[1] + o.blue[1] >= 12, `${n}: bar vertices on both sides`);
assert.ok(fs.readFileSync(path.join(ROOT, 'src/traffic/index.js'), 'utf8').includes("for (const f of lowSpec ? ['bus'] : ['bus', 'bus-fine']) loadGlbGeometries"), 'no near GLB for the ambulance');
const VEH = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')).veh[3];
// The phase may be scaled by the parked-dark factor (pkd, 1 for any moving car: b79aadc32), which leaves the tested rule unchanged.
assert.ok(/else if\(k>7\.5\)\{float r=mod\(floor\(vS\*\.125\),4\.\)(\*pkd)?;/.test(VEH), 'shader light bar rule as tested');

// 2) Seomyeon at night
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
for (let k = 0; k < 300; k++) T.update(1 / 10, st.pos, null, null);
// the shader's side rule on the drawn instance: 1 right side lit, 2 left side lit, 3 both, 0 dark
const checked = new Set();
const drawn = ag => {
  // A nearby engine is promoted to the detailed mesh. Ensure the signal
  // reaches exactly one visible instance carrying both halves of the bar.
  let phase = null;
  for (const r of [ag.im.rIM, ag.im.rIM.std, ag.im.rIM.far, ag.im.hiIM]) {
    if (!r?.visible) continue;
    for (const value of r.sigA.subarray(0,r.count)) {
      if (Math.floor(value / 32) !== ag.slot) continue;
      assert.equal(phase, null, 'duplicate emergency light bar');
      if (!checked.has(r)) {
        const { red, blue } = cls(r);
        for (const side of [0,1]) assert.ok(red[side] + blue[side] >= 12, r.name + ' bar side ' + side);
        checked.add(r);
      }
      const vS = Math.floor(value);
      phase = Math.floor(vS * .125) % 4;
      if (!phase && vS % 4 > 2.5) phase = 3;
    }
  }
  return phase;
};
for (const kind of ['ambulance', 'firetruck']) {
  const idle = T.agents.filter(a => a.kind === kind && a.active && !a.sr);
  const s = T.siren(kind);
  assert.ok(s && s.kind === kind, `${kind}: siren on the nearest one`);
  const ag = T.agents.filter(a => a.kind === kind && a.active && a.sr).sort((a, b) => Math.hypot(a.motion[4] - X, a.motion[6] - Z) - Math.hypot(b.motion[4] - X, b.motion[6] - Z))[0];
  const seen = { 0: 0, 1: 0, 2: 0, 3: 0, none: 0 };
  for (let k = 0; k < 40; k++) { T.update(1 / 10, st.pos, null, null); const q = drawn(ag); seen[q ?? 'none']++; }
  console.log(`[info] ${kind} siren on (${s.d} m): drawn bar right ${seen[1]}, left ${seen[2]}, both ${seen[3]}, dark ${seen[0]}, not drawn ${seen.none} of 40 frames; idle ${idle.length}`);
  assert.ok(seen[1] >= 10 && seen[2] >= 10 && seen.none === 0, `${kind}: drawn bar blinks right and left`);
  for (const a of idle.filter(a => !a.sr && a.active)) { const q = drawn(a); if (q != null) assert.ok(q === 0 || (a.sig === 3 && q === 3), `${kind}: idle bar dark (${q})`); }
  T.siren(kind, false);
  for (let k = 0; k < 3; k++) T.update(1 / 10, st.pos, null, null);
  assert.equal(drawn(ag) === 0 || drawn(ag) === 3 && ag.sig === 3 || drawn(ag) === null, true, `${kind}: siren off`);
}
console.log('[PASS] emergency light bars: ambulance and fire engine bars are class 8 on both sides, blink right and left on the drawn instances with the siren on, dark when idle; traffic.siren(kind, on) for shots');
process.exit(0);
