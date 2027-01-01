// Incheon, Yeongjong, Namhae, Machang and Geoga bridges: ships pass under the main spans, every carriageway piece meets the next one, the lower
// level of Yeongjong Bridge keeps headroom, and the pylon models stand on the same crest curve as the road.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { workerFor } from '../scripts/lib/regional-worker.mjs';
import { SEA_DECKS, deckLevel, raiseSeaDeck, seaPiers, seaRailLevel, seaSite, underSeaDeck } from '../public/structs/sea-decks.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const clear = { incheon: [74, 400], yeongjong: [35, 150], namhae: [28, 200], machang: [64, 175], geoga: [36, 216] };
for (const b of SEA_DECKS) {
  const [height, half] = clear[b.id];
  for (const d of [-half, 0, half]) assert.ok(deckLevel({ b, d }, true) - (b.v ? 2.35 : 1.4) > height, `${b.id}: ${height} m clear over the whole main span`);
  // the junction on the hill at the north end of Namhae Bridge is steeper than the bridge
  const [from, to] = b.v ? [b.id === 'namhae' ? -466 : b.v[0][0], b.v.at(-1)[0] - 1] : [-b.reach, b.reach];
  for (let d = from; d < to; d++) {
    const step = Math.abs(deckLevel({ b, d: d + 1 }) - deckLevel({ b, d }));
    assert.ok(step <= (b.v ? .05 : .0301), `${b.id}: grade at ${d} m`);
  }
  // the worker's own pieces round midspan
  const ends = new Map(), [cx, cz] = b.mid, levels = new Set();
  let pieces = 0;
  for (let tx = Math.floor(cx / 500) - 1; tx <= Math.floor(cx / 500) + 1; tx++) for (let tz = Math.floor(cz / 500) - 1; tz <= Math.floor(cz / 500) + 1; tz++) {
    const raw = (await kr.buildChunk(tx, tz))?.raw;
    if (!raw) continue;
    const { roads } = decodeChunk(raw);
    if (!roads.some(r => b.v ? r.flags & 1 : r.c === 0)) continue;
    for (const { pts, ys, w, c } of (await workerFor({ tx, tz, roads })).run() || []) {
      if (c && !b.v || !ys || !seaSite(...pts[0]) || b.v && !seaSite(...pts.at(-1))) continue;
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
  assert.ok(pieces >= (b.v ? 1 : 8), `${b.id}: ${pieces} pieces`);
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
// a road that passes below keeps its own height, one along the axis takes the alignment, whatever its class
const machang = SEA_DECKS.find(b => b.id === 'machang'), shore = [[143100, 266320], [143114, 266351], [143128, 266380]], lane = machang.axis.slice(12, 14);
assert.ok(underSeaDeck(shore) && !underSeaDeck(lane) && !underSeaDeck([[0, 0], [30, 0]]));
const Y = [12, 13, 13]; raiseSeaDeck(shore, Y, 7.2, 3); assert.deepEqual(Y, [12, 13, 13]);
const U = [8, 8]; raiseSeaDeck(lane, U, 26, 3); assert.ok(U.every((y, i) => y === deckLevel(seaSite(...lane[i]))));
// roads of other classes below the crossings of Incheon are left alone
const V = [8, 8]; raiseSeaDeck([incheon.mid, [incheon.mid[0] + 9, incheon.mid[1] + 5]], V, 7, 3); assert.deepEqual(V, [8, 8]);
// no pier line in a cable supported part
for (const b of SEA_DECKS) for (const k of b.piers || []) assert.ok(k < b.hang[0] || k > b.hang[1], `${b.id}: pier at ${k}`);
// the Blender generators carry the same numbers
const src = n => fs.readFileSync(`scripts/blender/gen_hero_${n}.py`, 'utf8');
assert.match(src('incheon_bridge_pylon_west'), new RegExp(`top=${incheon.top}, crest=${incheon.crest}`));
assert.match(src('yeongjong_bridge'), new RegExp(`top=${yeongjong.top}, crest=${yeongjong.crest}`));
console.log('[PASS] Decks of the sea bridges');
process.exit(0);
