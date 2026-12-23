// Incheon and Yeongjong bridges: ships pass under the main spans, every carriageway piece meets the next one, the lower
// level of Yeongjong Bridge keeps headroom, and the pylon models stand on the same crest curve as the road.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { workerFor } from '../scripts/lib/regional-worker.mjs';
import { SEA_DECKS, deckLevel, seaPiers, seaRailLevel, seaSite } from '../public/structs/sea-decks.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const clear = { incheon: [74, 400], yeongjong: [35, 150] };
for (const b of SEA_DECKS) {
  const [height, half] = clear[b.id];
  assert.ok(deckLevel({ b, d: half }, true) - 1.4 > height, `${b.id}: ${height} m clear over the whole main span`);
  for (let d = -b.reach; d < b.reach; d++) {
    const step = Math.abs(deckLevel({ b, d: d + 1 }) - deckLevel({ b, d }));
    assert.ok(step <= .0301, `${b.id}: grade at ${d} m`);
  }
  // the worker's own pieces round midspan
  const ends = new Map(), [cx, cz] = b.mid, levels = new Set();
  let pieces = 0;
  for (let tx = Math.floor(cx / 500) - 1; tx <= Math.floor(cx / 500) + 1; tx++) for (let tz = Math.floor(cz / 500) - 1; tz <= Math.floor(cz / 500) + 1; tz++) {
    const raw = (await kr.buildChunk(tx, tz))?.raw;
    if (!raw) continue;
    const { roads } = decodeChunk(raw);
    if (!roads.some(r => r.c === 0)) continue;
    for (const { pts, ys, w, c } of (await workerFor({ tx, tz, roads })).run() || []) {
      if (c || !ys || !seaSite(...pts[0])) continue;
      pieces++;
      for (let i = 0; i < pts.length; i++) {
        const at = seaSite(...pts[i]), low = !!b.low && w < 9;
        assert.ok(Math.abs(ys[i] - deckLevel(at, low)) < .06, `${b.id}: road on the alignment at ${Math.round(at.d)} m`);
        if (Math.abs(at.d) < 200) levels.add(low);
      }
      for (const i of [0, pts.length - 1]) {
        const key = pts[i].map(Math.round) + ',' + w;
        if (ends.has(key)) assert.ok(Math.abs(ends.get(key) - ys[i]) < .1, `${b.id}: pieces meet at ${key}`);
        ends.set(key, ys[i]);
      }
    }
  }
  assert.ok(pieces >= 8, `${b.id}: ${pieces} pieces`);
  assert.equal(levels.size, b.low ? 2 : 1, `${b.id}: road levels`);
}
const [incheon, yeongjong] = SEA_DECKS;
assert.ok(deckLevel({ b: yeongjong, d: 0 }) - 1.4 - deckLevel({ b: yeongjong, d: 0 }, true) > 4.7, 'headroom on the lower level');
assert.ok(Math.abs(seaRailLevel(...yeongjong.mid) - yeongjong.low) < .01, 'rails on the lower level');
assert.equal(seaRailLevel(0, 0), -Infinity);
// no pier between the pylons, both carriageways on the same pier lines
const along = (o, z = 0) => Array.from({ length: 700 }, (_, i) => { const d = -1050 + i * 3, [x, y] = incheon.mid, k = Math.hypot(1500, 921); return [x + d * 1500 / k - o * 921 / k, y + d * 921 / k + o * 1500 / k + z]; });
const lines = o => { const out = []; const P = along(o); assert.ok(seaPiers(P, P.map(() => 70), 11.2, { pier: p => out.push(Math.round(seaSite(p[0], p[1]).d)), truss: () => assert.fail("no truss"), girder() {} })); return out.filter(d => Math.abs(d) < 1000); };
assert.deepEqual(lines(-6), lines(6));
assert.ok(lines(6).length && lines(6).every(d => Math.abs(d) >= 740), 'main span free of piers');
assert.equal(seaPiers([[0, 0], [30, 0]], [9, 9], 11.2, {}), false, 'other bridges keep their usual piers');
// the Blender generators carry the same numbers
const src = n => fs.readFileSync(`scripts/blender/gen_hero_${n}.py`, 'utf8');
assert.match(src('incheon_bridge_pylon_west'), new RegExp(`top=${incheon.top}, crest=${incheon.crest}`));
assert.match(src('yeongjong_bridge'), new RegExp(`top=${yeongjong.top}, crest=${yeongjong.crest}`));
console.log('[PASS] Incheon and Yeongjong bridge decks');
process.exit(0);
