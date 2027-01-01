// Exercise the player-facing coordinates against actual, decoded regional chunks.
// A pin at the surveyed origin would put the visitor inside the landmark.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { heroLandmarkExclusion, heroLandmarkHitsBuilding } from '../src/districts.js';

const sites = [
  'gyeongju-old-bulguksa-station', 'gangneung-gyeongpodae', 'daegu-old-dongchon-station',
  'gimcheon-jikjisa-station', 'gwangju-geungnakgang-station', 'hwasun-neungju-station',
  'uiseong-old-tapri-station', 'hampyeong-hakdari-water-tower', 'pohang-homigot-lighthouse',
  'changnyeong-suljeong-west-pagoda', 'cheongyang-seojeongri-pagoda', 'gimje-geumsansa-hexagonal-pagoda',
  'gwangju-jisandong-pagoda', 'buyeo-muryangsa-pagoda', 'hwasun-unjusa-circular-pagoda',
  'yeongyang-sanhaeri-stone-brick-pagoda'
];
const read = file => JSON.parse(fs.readFileSync('public/' + file));
const { meta } = read('data/landmarks-meta.json'), en = read('i18n/en.json');
const manifest = read('chunks/manifest.json'), O = manifest.origin;
const toX = lon => (lon - O.lon) * O.kx, toZ = lat => (O.lat - lat) * O.kz;
function only(rows, what) {
  assert.equal(rows.length, 1, what);
  return rows[0];
}

// Segment vs expanded model footprint, including crossings with both ends outside.
function cuts([ax, az], [bx, bz], [x0, x1, z0, z1], margin) {
  let lo = 0, hi = 1;
  for (const [p, d, min, max] of [[ax, bx - ax, x0 - margin, x1 + margin], [az, bz - az, z0 - margin, z1 + margin]]) {
    if (!d) {
      if (p < min || p > max) return false;
    } else {
      const a = (min - p) / d, b = (max - p) / d;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
    }
  }
  return lo <= hi;
}
const prior = globalThis.fetch;
globalThis.fetch = async url => {
  const file = 'public/' + new URL(url, 'https://local.invalid/').pathname.slice(1);
  if (!fs.existsSync(file)) return new Response(null, { status: 404 });
  return new Response(fs.readFileSync(file));
};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  let roads = 0, buildings = 0, tracks = 0;
  for (const id of sites) {
    const h = only(WORLD_STATIC.heroLandmarks.filter(l => l.id === id), id);
    const m = only(meta.filter(l => l.id === id), id);
    assert.ok(h.kr && h.est && m.approxDims && m.approxFacade && !m.far && m.near <= 850, id);
    assert.ok(en[h.name] && en[h.gu] && Number.isFinite(WORLD_STATIC.landmarkDemY[id]), id);
    const { origin: [lon, lat] } = JSON.parse(fs.readFileSync('contributions/assets/' + id + '.json'));
    assert.ok(Math.hypot(toX(lon) - toX(h.lon), toZ(lat) - toZ(h.lat)) < 0.1, id + ' source location');
    assert.ok(fs.statSync('public/' + m.glb).size > 0 && m.coll.length, id);
    const pin = only(kr.places.filter(p => p.name === h.name), h.name);
    assert.equal(pin.kind, 'l', id);
    const ex = heroLandmarkExclusion(h, toX, toZ);
    const c = Math.cos(m.ry), s = Math.sin(m.ry);
    const local = (x, z) => [(x - ex.x) * c - (z - ex.z) * s, (x - ex.x) * s + (z - ex.z) * c];
    const points = h.exclusionOutline.map(([x, z]) => local(ex.x + x, ex.z + z));
    const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
    const box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const [x, z] = local(pin.x, pin.z), visit = [x, x, z, z];
    assert.ok(Math.hypot(x, z) < 24 && !cuts([x, z], [x, z], box, 2), id + ' arrival');
    const testSegment = (a, b, radius, kind) => {
      assert.ok(!cuts(a, b, box, radius), id + ' model intersects ' + kind);
      assert.ok(!cuts(a, b, visit, radius + 1), id + ' arrival intersects ' + kind);
    };
    const arrival = { x: pin.x, z: pin.z, r: 1, poly: new Float64Array([
      pin.x - 1, pin.z - 1, pin.x + 1, pin.z - 1, pin.x + 1, pin.z + 1, pin.x - 1, pin.z + 1
    ]) };
    const cell = (v, dx) => Math.floor((v + dx) / CHUNK_SIZE);
    const macros = new Set();
    for (let tx = cell(ex.x, -36); tx <= cell(ex.x, 36); tx++) {
      for (let tz = cell(ex.z, -36); tz <= cell(ex.z, 36); tz++) {
        macros.add('korea/rw_' + (tx >> 5) + '_' + (tz >> 5) + '.json');
        const chunk = decodeChunk((await kr.buildChunk(tx, tz)).raw);
        for (const { pts } of chunk.buildings) {
          buildings++;
          assert.ok(!heroLandmarkHitsBuilding(ex, pts, pts[0], pts[1]), id + ' duplicate building');
          assert.ok(!heroLandmarkHitsBuilding(arrival, pts, pts[0], pts[1]), id + ' arrival in building');
        }
        for (const { pts, w } of chunk.roads) {
          roads++;
          for (let j = 2; j < pts.length; j += 2)
            testSegment(local(pts[j - 2], pts[j - 1]), local(pts[j], pts[j + 1]), w / 2, 'road');
        }
      }
    }
    for (const file of macros) if (fs.existsSync('public/' + file)) {
      for (const [, deltas] of read(file).t) {
        let u = 0, v = 0;
        for (let j = 0; j < deltas.length; j += 3) {
          const a = local(u / 10, v / 10);
          u += deltas[j]; v += deltas[j + 1];
          if (j) { tracks++; testSegment(a, local(u / 10, v / 10), 2, 'rail'); }
        }
      }
    }
  }
  assert.ok(roads && buildings && tracks, 'regional fixtures loaded');
  console.log('[PASS] landmark arrivals', sites.length, { roads, buildings, tracks });
} finally {
  globalThis.fetch = prior;
}
