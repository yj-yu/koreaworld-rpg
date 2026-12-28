// Run against the registered assets or pass the placement JSON from the Blender export.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { decodeChunk } from '../src/chunk-format.js';
import { fineHeight, quadFlip, quadH } from '../src/chunk-decode.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { decodeSurfaceTile, pointInPoly } from '../src/streamer.js';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';
import { segDist } from '../src/props/streetlight-placement.js';

const sites = JSON.parse(fs.readFileSync(new URL('../scripts/blender/campus_entries_sites.json', import.meta.url)));
const pub = file => new URL('../public/' + file, import.meta.url);
const config = JSON.parse(fs.readFileSync(process.argv[2] || pub('data/landmarks-meta.json')));
const entries = config.meta || config;
const registered = !!config.meta;
const elevations = registered && JSON.parse(fs.readFileSync(pub('data/world-static.json'))).landmarkDemY;
const { origin } = JSON.parse(fs.readFileSync(pub('chunks/manifest.json')));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
let draws = 0, triangles = 0, bytes = 0, footprints = 0, minMargin = Infinity;

// Compute an exact distance to the oriented footprint, including the inside of a
// long road segment whose endpoints could both be outside the gate's chunk.
function distance([x0, x1, z0, z1], ax, az, bx, bz) {
  if (ax > bx) return distance([x0, x1, z0, z1], bx, bz, ax, az);
  if (ax <= x1 && bx >= x0) {
    const dz = (bz - az) / (bx - ax || 1);
    const a = az + Math.max(0, x0 - ax) * dz, b = bz + Math.min(0, x1 - bx) * dz;
    if (Math.min(a, b) <= z1 && Math.max(a, b) >= z0) return 0;
  }
  const end = (x, z) => Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0));
  return Math.min(end(ax, az), end(bx, bz), segDist(x0, z0, ax, az, bx, bz), segDist(x0, z1, ax, az, bx, bz),
    segDist(x1, z0, ax, az, bx, bz), segDist(x1, z1, ax, az, bx, bz));
}

function checkSite(site, entry) {
  const { id, x, z, ry, dem, feet } = site;
  const c = Math.cos(ry), s = Math.sin(ry), { coll } = entry;
  const tile = decodeSurfaceTile(new Uint8Array(fs.readFileSync(pub(
    'chunks/height_' + Math.floor(x / 1000) + '_' + Math.floor(z / 1000) + '.bin'))).buffer);
  function ground(x, z) {
    // A surveyed riverbank can share a coarse tile with an inland campus.
    // Check both the gate and every foot on the surface used by the player.
    const surveyed = fineHeight(tile, x, z);
    if (surveyed != null) return surveyed;
    const { x0, z0, cell, n, heights: h, cover } = tile;
    const fx = (x - x0) / cell, fz = (z - z0) / cell;
    const i = Math.floor(fx), j = Math.floor(fz), k = j * n + i;
    return quadH(h[k], h[k+1], h[k+n], h[k+n+1], fx-i, fz-j, quadFlip(h, cover, k, n));
  }
  assert.equal(registered ? elevations[entry.id] : entry.demY, dem, id + ' runtime elevation');
  assert.ok(Math.abs(ground(x, z) - dem) < .01, id + ' DEM anchor');
  for (const [u, v, w, d, dy] of feet) {
    assert.ok(Math.abs(ground(x + u*c + v*s, z - u*s + v*c) - dem - dy) < .01, id + ' slope');
    assert.ok(coll.some(([a, b, e, f, h]) => a <= u-w/2+.001 && b >= u+w/2-.001 &&
      e <= v-d/2+.001 && f >= v+d/2-.001 && h > dy+1), id + ' unsupported base');
  }
  const local = (a, b) => [(a-x)*c - (b-z)*s, (a-x)*s + (b-z)*c];
  function checkSegment(pts, j, k, width) {
    const a = local(pts[j], pts[j+1]), b = local(pts[k], pts[k+1]);
    if (segDist(0, 0, ...a, ...b) > entry.r + width + 3) return;
    for (const rect of coll) {
      const margin = distance(rect, ...a, ...b) - width;
      assert.ok(margin > .1, id + ' conflicts with ' + (width ? 'road or sidewalk' : 'building'));
      minMargin = Math.min(minMargin, margin);
    }
  }
  for (let i = Math.floor(x/500)-1; i <= Math.floor(x/500)+1; i++) {
    for (let j = Math.floor(z/500)-1; j <= Math.floor(z/500)+1; j++) {
      const key = 'c_' + i + '_' + j, path = pub('chunks/' + key + '.bin');
      if (!fs.existsSync(path)) continue;
      const chunk = decodeChunk(fs.readFileSync(path));
      for (const { pts, w, c } of chunk.roads) {
        const width = w / 2 + (WORKER_TABLES[17][5][c] || 0);
        for (let k = 2; k < pts.length; k += 2) checkSegment(pts, k-2, k, width);
      }
      if (registered && site.replace?.[0] === key) {
        const block = chunk.buildings[site.replace[1]];
        assert.equal(block.h, site.replace[2], id + ' replacement height');
        assert.ok(isHiddenFootprint(block.pts), id + ' original solid block still spans the entrance');
      }
      for (const [bi, { pts }] of chunk.buildings.entries()) {
        if (site.replace?.[0] === key && site.replace[1] === bi) continue;
        for (const [u, , v] of coll) {
          assert.ok(!pointInPoly(x + u*c + v*s, z - u*s + v*c, pts), id + ' inside a building');
        }
        for (let k = 0; k < pts.length; k += 2) checkSegment(pts, k, (k+2) % pts.length, 0);
      }
    }
  }
  footprints += coll.length;
}

for (const site of sites) {
  const id = 'campus-entry-' + site.id;
  const matches = entries.filter(e => e.id === id);
  assert.equal(matches.length, 1, id + ' placement');
  const entry = matches[0], { name, lat, lon, ry, glb, coll } = entry;
  assert.equal(name, site.name + (site.shape === 'marker' ? ' 정문 안내석' : ' 정문'));
  assert.ok(entry.approxDims && entry.approxFacade);
  assert.equal(ry, site.ry);
  assert.ok(Math.abs((lon-origin.lon)*origin.kx-site.x) < .01 && Math.abs((origin.lat-lat)*origin.kz-site.z) < .01);
  assert.equal(glb, 'models/heroes/' + id + '.glb');
  checkSite(site, entry);
  const file = fs.readFileSync(pub(glb)), doc = await io.readBinary(file);
  bytes += file.length;
  const before = draws;
  // Three passages at Sejong, plus pedestrian side gates at Seoul Women's.
  const lanes = site.shape === 'timber' ? [[-8.3, -4.3], [-3, 3], [4.3, 8.3]]
    : site.shape === 'arc' ? [[-10, -8], [-6, 6], [8, 10]] : [[-2, 2]];
  for (const [lo, hi] of lanes) {
    assert.ok(coll.every(([a, b]) => b <= lo || a >= hi), id + ' passage blocked');
  }
  for (const node of doc.getRoot().listNodes()) {
    const m = node.getWorldMatrix();
    for (const prim of node.getMesh()?.listPrimitives() || []) {
      draws++;
      assert.ok(prim.getAttribute('COLOR_0') && prim.getAttribute('NORMAL'));
      const position = prim.getAttribute('POSITION'), idx = prim.getIndices().getArray();
      const vertices = Array.from({ length: position.getCount() }, (_, i) => {
        const [x, y, z] = position.getElement(i, []);
        return [0, 1].map(j => m[j]*x + m[4+j]*y + m[8+j]*z + m[12+j]);
      });
      triangles += idx.length / 3;
      for (let i = 0; i < idx.length; i += 3) {
        const [a, u] = vertices[idx[i]], [b, v] = vertices[idx[i+1]], [c, w] = vertices[idx[i+2]];
        if (Math.min(u, v, w) >= 2.6) continue;
        for (const [lo, hi] of lanes) {
          assert.ok(Math.max(a, b, c) <= lo || Math.min(a, b, c) >= hi, id + ' low geometry spans opening');
        }
      }
    }
  }
  assert.ok(draws > before && draws-before <= 3, id + ' near draw budget');
}
console.log({ sites: sites.length, footprints, minMargin, draws, triangles, bytes });
