// A city outside Seoul for headless traffic tests: the real national road tiles, the real traffic manager, flat ground.
//   const city = await regionalCity({ survey: true }); await city.go('둔산'); city.run(60)
// survey: false answers every request for the surveyed signals with 404, which is the game as it was before them;
// limits: false does the same for the posted speed limits.
import fs from 'node:fs';
import * as THREE from 'three';
import { fileURLToPath } from 'node:url';
import { CHUNK_SIZE, decodeChunk } from '../../src/chunk-format.js';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { setTrafficMeta } from '../../src/props/streetlights.js';
import { createTrafficManager, loadTrafficPack, setFleetSpecs } from '../../src/traffic/index.js';
import '../../scripts/lib/world-static.mjs';
import '../../scripts/lib/han-river.mjs';

const root = new URL('../../', import.meta.url), pub = new URL('public/', root), json = f => JSON.parse(fs.readFileSync(new URL(f, pub), 'utf8'));
export const PLACES = {
  둔산: [36.3515, 127.3845], 서면: [35.1578, 129.0597], 상무: [35.1525, 126.8514], 동성로: [35.8714, 128.5943], 삼산: [35.5384, 129.3400],
  구월: [37.4483, 126.7052], 수원시청: [37.2636, 127.0286], 청주: [36.6424, 127.4890], 세종: [36.4800, 127.2890], 강릉: [37.7640, 128.8990],
};

export async function regionalCity({ survey = true, limits = true, hour = 12 } = {}) {
  const manifest = json('chunks/manifest.json'), O = manifest.origin, world = json('data/world-static.json'), before = globalThis.fetch, asked = [];
  globalThis.fetch = async url => {
    const s = String(url).split('?')[0], f = s.startsWith('file:') ? fileURLToPath(s) : fileURLToPath(new URL(s.replace(/^\.?\//, ''), pub));
    if (/^https?:/.test(s) || !survey && s.includes('regional-signals') || !limits && s.includes('regional-speed') || !fs.existsSync(f)) return { ok: false, status: 404 };
    if (s.includes('regional-signals')) asked.push(s.split('/').pop());
    const b = fs.readFileSync(f);
    return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  };
  globalThis.__game = { hour, weekday: 3, env: { tod: hour < 6 ? 'night' : 'noon' } };
  setTrafficMeta(json('data/traffic-meta.json')); setFleetSpecs(world.fleetSpecs); await loadTrafficPack('models/traffic-pack.fmb');
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  const chunks = new Map(), at = v => Math.floor(v / CHUNK_SIZE);
  let committed = 1;
  const streamer = {
    get committedCount() { return committed; },
    *roadWaysAround(x, z, r) { for (let j = at(z - r); j <= at(z + r); j++) for (let i = at(x - r); i <= at(x + r); i++) yield* chunks.get(i + ',' + j) || []; },
    roadSegsAround: () => [],
  };
  const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, st, streamer, busLines: world.busLines });
  await traffic.readySignals;
  const seoul = { lights: traffic.graph.lights.length, edges: traffic.graph.edges.length };
  const city = {
    traffic, st, seoul, asked, graph: traffic.graph,
    // Lights and edges of the street graph around the player
    lights: () => traffic.graph.lights.slice(seoul.lights), edges: () => traffic.graph.edges.slice(seoul.edges).filter(e => !e.dead),
    place(name) { const [lat, lon] = PLACES[name]; return [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz]; },
    async go(name, dx = 0) {
      const [X, z] = typeof name === 'string' ? city.place(name) : name, x = X + dx;
      if (!dx) chunks.clear();
      for (let j = at(z) - 3; j <= at(z) + 3; j++) for (let i = at(x) - 3; i <= at(x) + 3; i++) {
        if (chunks.has(i + ',' + j)) continue;
        const d = decodeChunk((await kr.buildChunk(i, j)).raw);
        chunks.set(i + ',' + j, d.roads.map(r => ({ c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts: Array.from({ length: r.pts.length / 2 }, (_, k) => [r.pts[k * 2], r.pts[k * 2 + 1]]) })));
      }
      st.pos.set(x, 0, z); committed++;
      // The tiles of the survey and the painted lines come in between the steps, as they do in the game.
      for (let k = 0; k < 40; k++) { traffic.update(1 / 30, st.pos, null, null); if (k % 8 === 0) await new Promise(r => setTimeout(r, 2)); }
      return city;
    },
    run(seconds, each) { for (let t = 0; t < seconds; t += 1 / 30) { traffic.update(1 / 30, st.pos, null, null); each?.(t); } return city; },
    close() { traffic.dispose?.(); globalThis.fetch = before; delete globalThis.__game; },
  };
  return city;
}
