// A near building keeps the same shops and collision hull, including roof access.
// A far tile should never pay for near window frames. Exercise the real worker.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sampleTri } from '../src/streamer.js';
import { decodeTerrainTile, decodeTerrainOverview } from '../src/chunk-format.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { nearBuilder } from '../scripts/lib/near-builder.mjs';
import { crossingFronts } from '../scripts/snu-station/upper-fronts.mjs';
import { sharosuFronts } from '../scripts/snu-station/sharosu-fronts.mjs';
import { gwanakRoadFronts } from '../scripts/snu-station/gwanak-ro-fronts.mjs';
import { bongcheonRoadFronts } from '../scripts/snu-station/bongcheon-ro-fronts.mjs';
import { westFronts } from '../scripts/snu-station/west-fronts.mjs';
import { eastFronts } from '../scripts/snu-station/east-fronts.mjs';
import { northFronts } from '../scripts/snu-station/north-fronts.mjs';
import { cornerFronts } from '../scripts/snu-station/corner-fronts.mjs';
import { windowBuildingSeed, windowUvOffset } from '../src/night-windows.js';
// Existing curtain walls have a different room seed and collision record.
// Changing a tower to opaque stone also silently changes how many people fit.
const curtainWindows = { '-5_18/583': 544, '-5_18/586': 336, '-6_18/39': 560,
  '-5_18/366': 189, '-5_18/304': 104, '-4_19/588': 280 };
// The existing window grid drives occupied rooms and the sign height.
// Rows, lit windows, margin at each jamb and vertical bounds of a pane.
// Keep the middle of curtain glass clear even when it has no painted frame.
const preserved = {
  348: [6, 90, .02, .24, .79], 350: [7, 189, .04, .14, .99], 351: [11, 308, .02, .24, .79],
  353: [7, 147, .21, .23, .8], 356: [5, 240, .21, .23, .8],
  357: [4, 104, .04, .14, .99], 358: [4, 280, .04, .177, .944],
};

// A shop on a slope can stretch the first upper row, or distribute
// the height equally up to the parapet. Follow the worker's UVs.
function checkTrim(e, parts, length, shop, height) {
  const [rows, , margin, foot, head] = preserved[e.frontage];
  const columns = Math.round(length / e.bayWidth), bay = length / columns, pitch = height / rows;
  const fit = Math.round(shop / pitch) > 1 && height - shop >= 1.2 * (rows - 1);
  const level = i => fit ? shop + (i - 1) * (height - shop) / (rows - 1) : i === 1 && shop ? shop : i * pitch;
  for (const [t, o, y, w, h, d] of parts) {
    if (h <= w && o + d / 2 <= .019) continue; // thin horizontal glazing bars
    const centre = t * columns;
    if (bay * Math.abs(centre - Math.round(centre)) + w / 2 <= bay * margin + .003) continue;
    for (let i = 1; i < rows; i++) {
      const bottom = level(i), span = level(i + 1) - bottom;
      assert.ok(y + h <= bottom + foot * span + .003 || y >= bottom + head * span - .003,
        e.id + ' trim crosses a window on row ' + i);
    }
  }
}

const profiles = { ...crossingFronts, ...sharosuFronts, ...gwanakRoadFronts, ...bongcheonRoadFronts, ...westFronts, ...eastFronts, ...northFronts, ...cornerFronts };
import { AREAS, buildingsOf, centre } from '../scripts/snu-station/build.mjs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url));
const json = p => JSON.parse(read(p));
const buf = p => new Uint8Array(read('public/' + p)).buffer;
const manifest = json('public/chunks/manifest.json');
const rows = AREAS.flatMap(a => json('data/snu-station/' + a + '.json').buildings).filter(b => b.frontage);
const ids = new Set(rows.map(e => e.frontage));
assert.equal(rows.length, ids.size, 'each building has its own profile');
assert.deepEqual(ids, new Set(Object.keys(profiles).map(Number)));
assert.equal(json('public/data/building-colors.json').buildings.filter(b => ids.has(b.frontage)).length, ids.size);
const fetch = globalThis.fetch;
let data;
try {
  globalThis.fetch = async p => p === 'data/building-colors.json' || p === 'data/worker-tables.json'
    ? Response.json(json('public/' + p)) : new Response(null, { status: 404 });
  data = await loadWorkerData(p => p);
} finally { globalThis.fetch = fetch; }

const build = await nearBuilder(manifest.grid, decodeTerrainOverview(buf(manifest.terrain.overview)), data);
const byChunk = Object.groupBy(rows, r => r.id.split('/')[0]);
let triangles = 0, size = 0, fitted = 0, mounts = 0;
for (const [chunk, entries] of Object.entries(byChunk)) {
  const [x, z] = chunk.split('_').map(Number), key = [x, z].join(',');
  const tile = buf('chunks/' + manifest.chunks[key].file), dem = buf('chunks/height_' + Math.floor(x / 2) + '_' + Math.floor(z / 2) + '.bin');
  const ground = decodeTerrainTile(dem, 1);
  const run = lod => build(key, tile, dem, { lod });
  const loaded = await run('near'), far = await run('far');
  let expected = 0;
  const saved = [];
  for (const e of entries) {
    const b = buildingsOf(chunk)[Number(e.id.split('/')[1])], p = b.pts;
    const faces = data.tables[20][e.frontage];
    assert.deepEqual(faces, profiles[e.frontage], e.id + ' stale table');
    const row = data.bldgColors.find(b => (b[13] >>> 20) === e.frontage);
    const [cx, cz] = centre(p);
    const gc = sampleTri(ground.heights, ground.n, ground.n, ground.x0, ground.z0, ground.cell, cx, cz, ground.cover);
    assert.ok(Math.hypot(cx - row[0], cz - row[1]) < .05, e.id);
    assert.ok(e.estimated.includes('frontage') && e.source && e.windows);
    const floors = e.windowRows || e.floors;
    const curtain = e.style === 'glass';
    if (curtain) {
      assert.equal(e.windows, 'curtain');
      assert.equal(row[12], 4);
    } else assert.ok(row[12] % 1 > 0, e.id + ' missing window pattern');
    const wall = loaded.coll.find(c => c.k === b.k && Math.hypot(centre(c.pts)[0] - cx, centre(c.pts)[1] - cz) < .1);
    assert.ok(wall && !wall.est && wall.win > 0, e.id + ' keep normal windows and roof');
    if (preserved[e.frontage]) {
      const [rows, windows] = preserved[e.frontage];
      assert.equal(floors, rows, e.id + ' window rows');
      assert.equal(wall.win, windows, e.id + ' room capacity');
      assert.equal(wall.fl, curtain ? false : rows, e.id + ' sign mounting grid');
    }
    if (e.id in curtainWindows) {
      assert.ok(curtain && !wall.fl, e.id + ' original glazed hull');
      assert.equal(wall.win, curtainWindows[e.id], e.id + ' original window count');
      assert.ok(!loaded.coll.some(c => c.in && c.bx === wall.x0 && c.bz === wall.z0), e.id + ' no extra parapet');
    }
    for (const [index, parts] of Object.entries(faces)) {
      const j = Number(index) * 2, k = (j + 2) % p.length;
      const L = Math.hypot(p[j] - p[k], p[j + 1] - p[k + 1]);
      assert.ok(L > 0 && parts.length > 0);
      // Tall shops once lost the first row of windows, including every
      // upper window of the two-storey corner house at 관악로14길 42.
      const sill = wall.tops?.[index], roof = wall.top - .9;
      if (sill && !curtain) {
        const pos = loaded.shop.pos;
        for (let v = 0; v < pos.length; v += 12) {
          if (Math.hypot(pos[v] - p[j], pos[v + 2] - p[j + 1]) > .055 ||
              Math.hypot(pos[v + 3] - p[k], pos[v + 5] - p[k + 1]) > .055) continue;
          const trim = loaded.shopTrim?.[v / 3];
          assert.ok(trim && Math.abs(trim[0] - gc) < .01, e.id + ' shop trim datum');
          assert.deepEqual(trim.slice(1), [e.frontage, Number(index)], e.id + ' shop trim edge');
          mounts++;
        }
      }
      if (preserved[e.frontage]) checkTrim(e, parts, L, sill ? sill - gc : 0, roof - gc);
      if (curtain) {
        const { pos, uv } = loaded.glass;
        const topV = windowUvOffset(windowBuildingSeed(cx, cz), b.k !== 1 && b.k !== 2) + floors;
        let span;
        for (let n = 0; n < pos.length - 5; n += 3) {
          if (Math.hypot(pos[n] - p[k], pos[n + 1] - roof, pos[n + 2] - p[k + 1]) > .055 ||
              Math.hypot(pos[n + 3] - p[j], pos[n + 4] - roof, pos[n + 5] - p[j + 1]) > .055) continue;
          const v = n / 3 * 2;
          assert.equal(uv[v + 1], topV, e.id + ' night lighting seed and storeys');
          assert.equal(uv[v + 3], topV);
          span = uv[v] - uv[v + 2];
          break;
        }
        assert.equal(span, Math.round(L / (e.bayWidth || 1.6)), e.id + ' full curtain glass bays');
      }
      if (!curtain && floors > 1 && (sill - gc) * floors >= 1.5 * (roof - gc) && roof - sill >= 1.2 * (floors - 1)) {
        const { pos, uv } = loaded.wall;
        const at = (i, j, y) => Math.hypot(pos[i] - p[j], pos[i + 1] - y, pos[i + 2] - p[j + 1]) < .055;
        let found = false;
        for (let i = 0; i < pos.length - 8; i += 3) {
          if (!at(i, j, sill) || !at(i + 3, k, sill) || !at(i + 6, k, roof)) continue;
          const v = i / 3 * 2 + 1;
          assert.equal(uv[v + 4] - uv[v], floors - 1, e.n + ' upper storeys');
          assert.ok(uv[v - 1] !== uv[v + 1], e.n + ' horizontal bays');
          found = true;
          break;
        }
        assert.ok(found, e.n + ' full window grid from sign to parapet');
        fitted++;
      }
      for (const [t, o, y, w, h, d, c] of parts) {
        assert.ok(w > 0 && w / 2 <= Math.min(t, 1 - t) * L + .003, e.id + ' past edge ' + index);
        assert.ok(y >= Math.max(4, (wall.tops?.[index] ?? 0) - gc) && h > 0 && y + h <= b.h + 2, e.id + ' storefront or skyline');
        assert.ok(d >= 0 && o + d / 2 <= .45 && o + d / 2 >= .01 && c.length === 3 && c.every(x => x >= 0 && x <= 1), e.id);
        expected += d ? 12 : 2;
      }
    }
    // Compare with the same window grid, without its external relief.
    saved.push([row, row[13], row[12]]);
    row[13] &= 0xfffff;
  }
  const plain = await run('near'), distant = await run('far');
  for (const k of ['coll', 'shop', 'wall', 'glass', 'road']) assert.deepEqual(loaded[k], plain[k], key + ' ' + k);
  assert.equal(far.shopTrim, undefined);
  assert.equal(plain.shopTrim, undefined);
  assert.deepEqual(far.det, distant.det, key + ' distant geometry');
  // Also compare to the original unpatterned cladding. In particular, a
  // stone pier should not receive apartment roof plant or tenant rules.
  for (const [row] of saved) row[12] = Math.trunc(row[12]);
  const original = await run('near');
  for (const k of ['coll', 'shop', 'glass', 'road']) assert.deepEqual(loaded[k], original[k], key + ' original ' + k);
  for (const [row, id, pattern] of saved) { row[13] = id; row[12] = pattern; }
  const extra = (loaded.det.idx.length - plain.det.idx.length) / 3;
  assert.equal(extra, expected, key + ' output triangles');
  triangles += extra;
  for (const [k, a] of Object.entries(loaded.det)) if (ArrayBuffer.isView(a)) size += a.byteLength - plain.det[k].byteLength;
}
assert.ok(mounts > 0, 'registered shop fronts');
assert.ok(fitted >= 7, 'sloped street coverage');
console.log('snu-station fronts:', fitted, 'fitted elevations,', rows.length, 'buildings,', triangles, 'triangles,', size, 'bytes in the near mesh');
