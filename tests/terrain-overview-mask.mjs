// Exercise the real Seoul overview index, including the rows shared with regional tiles.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry, Scene, Box3, Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import * as THREE from 'three';
import { hideGround } from '../public/app-ext/ground-behind.js';
import { decodeTerrainOverview, TERRAIN_TILE_SIZE as tile } from '../src/chunk-format.js';
import { buildTerrainOverview, buildOvMesh, gridNormals, initTerrainOverview, setOvMask, setStreamerShaders } from '../src/streamer.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { grid, terrain } = JSON.parse(read('chunks/manifest.json'));
const data = new Uint8Array(read(terrain.overview)).buffer;
const { x0, z0, nx, nz, cell } = decodeTerrainOverview(data);
setStreamerShaders(JSON.parse(read('data/streamer-shaders.json')));
initTerrainOverview(grid, data);
const { mesh } = buildTerrainOverview(new Scene());
const index = mesh.geometry.index, original = index.array.slice();
const west = x0 / tile, north = z0 / tile;
const east = (x0 + (nx - 1) * cell) / tile, south = (z0 + (nz - 1) * cell) / tile;
const side = tile / cell;
assert.ok([west, north, east, south, side].every(Number.isInteger));
assert.equal(index.count, (nx - 1) * (nz - 1) * 6);

function outside(tiles) {
  const before = index.array.slice(), version = index.version;
  index.clearUpdateRanges();
  const changed = () => index.array.reduce((n, value, i) => n + (value !== before[i]), 0);
  for (const [tx, tz] of tiles) setOvMask(tx, tz, true);
  const hidden = changed();
  for (const [tx, tz] of tiles) setOvMask(tx, tz, false);
  assert.deepEqual({ hidden, afterEviction: changed() }, { hidden: 0, afterEviction: 0 });
  assert.equal(index.version, version, 'off-map tiles must not trigger a full index upload');
  assert.equal(index.updateRanges.length, 0, 'no zero-length or negative GL ranges');
}

// (-22,-16) used to call fill(0, 0, -60), erasing almost the entire overview.
// A second west tile then overwrote the backup at the same offset.
outside([[west - 2, north], [west - 3, north]]);
outside([[west - 1, 0], [east, 0], [east + 1, 0], [0, north - 1], [0, south]]);

for (const [tx, tz] of [[west, north], [0, 0], [east - 1, south - 1]]) {
  const expected = original.slice(), ranges = [];
  for (let row = 0; row < side; row++) {
    const start = (((tz - north) * side + row) * (nx - 1) + (tx - west) * side) * 6;
    ranges.push({ start, count: side * 6 });
    expected.fill(0, start, start + side * 6);
  }
  index.clearUpdateRanges();
  for (const on of [true, false]) {
    const version = index.version;
    setOvMask(tx, tz, on);
    setOvMask(tx, tz, on);
    assert.equal(index.version, version + 1, 'the rendered overview must update exactly once');
    assert.deepEqual(index.updateRanges, ranges, 'only the selected tile rows should be uploaded once');
    const target = on ? expected : original;
    assert.ok(index.array.every((value, i) => value === target[i]), `wrong terrain after mask(${tx},${tz},${on})`);
    // The tile across the western boundary shares a row start with a valid tile.
    outside([[west - 1, tz], [west - 2, tz]]);
  }
}
// Two adjacent tiles can arrive in the same frame. Releasing the first
// restores its own rows, without exposing any part of the second.
{
  index.clearUpdateRanges();
  setOvMask(0, 0, true);
  setOvMask(0, -1, true);
  const rows = index.updateRanges.slice();
  assert.equal(rows.length, 2 * side);
  setOvMask(0, 0, false);
  for (const [j, { start, count }] of rows.entries())
    for (let i = start; i < start + count; i++) assert.equal(index.array[i], j < side ? original[i] : 0);
  setOvMask(0, -1, false);
  assert.deepEqual(index.array, original);
}
// Recycle from A to C while B is still hidden. A reused backup must never
// belong to two live tiles, including cells with a flipped bank diagonal.
for (const [x,z,on] of [[0,0,true],[1,0,true],[0,0,false],[0,1,true],[1,0,false],[0,1,false]]) {
  index.clearUpdateRanges();
  setOvMask(x,z,on);
  assert.equal(index.updateRanges.length, side);
  for (const {start,count} of index.updateRanges) {
    for (let i=start; i<start+count; i++) assert.equal(index.array[i],on?0:original[i]);
  }
}
assert.deepEqual(index.array,original);
console.log('[PASS] Seoul HDEO masks stay inside their tile and restore every index after regional evictions');

// Test each discarded strip against a box built from its real vertices,
// including the taller neighbour on the tile seam. Use both overview sizes.
function views(surface, width, label) {
  const g = surface.geometry, step = (width-1)*6, v = new Vector3();
  const rows = Array.from({length:g.index.count/step},(_,j)=>{
    const b = new Box3();
    for(let i=0;i<2*width;i++)b.expandByPoint(v.fromBufferAttribute(g.attributes.position,j*width+i));
    return b;
  });
  let all=0, kept=0, full=0, empty=0;
  const f = new Frustum(), m = new Matrix4(), version = g.index.version;
  // When the far and side planes meet halfway down a 400 km strip, its
  // left and right ends can each pass a different plane. Subdivide until
  // each sub-box is completely outside at least one plane. Never sample
  // a few points to infer that a whole height interval is invisible.
  function assertOutside(b, depth = 0) {
    if (!f.intersectsBox(b)) return;
    assert.ok(depth < 18, label + ' potentially visible area '+JSON.stringify(b));
    const l = b.min.x, r = b.max.x, mid = (l+r)/2;
    b.max.x = mid;
    assertOutside(b, depth + 1);
    b.max.x = r;
    b.min.x = mid;
    assertOutside(b, depth + 1);
    b.min.x = l;
  }
  for (const aspect of [390/844, 16/9]) for (const y of [33,512,3400])
    for (const [x,z] of [[-6,-8],[-2251,9746],[-19471,-12435],[95620,173610]]) {
      const cam=new PerspectiveCamera(65,aspect,.3,Math.max(y*10,24000));
      cam.position.set(x,y,z);
      for(let i=0; i<24; i++) {
        const a=i*Math.PI/12;
        cam.lookAt(x+Math.sin(a),y+(y>100?-1.2:.05),z-Math.cos(a));
        cam.updateMatrixWorld(true);
        f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
        surface.onBeforeRender(null,null,cam);
        let { start, count } = g.drawRange;
        assert.ok(start>=0 && count>=0 && (surface.isBatchedMesh || start+count<=g.index.count));
        if (surface.isBatchedMesh) {
          // Each row is a range of its own. The cells left and right of it must be out of sight too.
          count=0;
          const kept=new Map();
          for (let k=0;k<surface._multiDrawCount;k++) {
            const from=surface._multiDrawStarts[k]/4, n=surface._multiDrawCounts[k], j=Math.floor(from/step);
            assert.ok(from%6===0 && n>0 && n%6===0 && from+n<=(j+1)*step && !kept.has(j));
            kept.set(j,[(from-j*step)/6,(from+n-j*step)/6]);
            count+=n;
          }
          for (let j=0;j<rows.length;j++) {
            const [a,e]=kept.get(j)||[0,0], b=rows[j], at=i=>g.attributes.position.getX(i);
            if (a) assertOutside(new Box3(b.min.clone(),b.max.clone().setX(at(a))));
            if (e<width-1) assertOutside(new Box3(b.min.clone().setX(at(e)),b.max.clone()));
          }
        } else {
          assert.equal(start%step+count%step,0);
          for (let j=0;j<rows.length;j++) {
            if (j*step>=start && j*step<start+count) continue;
            assertOutside(rows[j]);
          }
        }
        if (count===g.index.count) full++;
        if (!count) empty++;
        all+=g.index.count;
        kept+=count;
      }
    }
  assert.equal(g.index.version,version,'rotating the camera must not upload indices');
  console.log(label, '576 views, triangles retained', kept/3, 'of', all/3, {full,empty});
  assert.ok(kept>0 && kept<all/2, label+' lost useful culling');
}
views(mesh,nx,'Seoul');
views(buildTerrainOverview(new Scene(),true).mesh,nx,'Seoul, short rows');
const base=decodeTerrainOverview(new Uint8Array(read('data/korea-overview.bin')).buffer);
views(buildOvMesh(new Scene(),base,{kr:1}).mesh,base.nx,'Korea');
views(buildOvMesh(new Scene(),base,{kr:1,multi:true}).mesh,base.nx,'Korea, short rows');
// The normals are those of three, bit for bit, masked (empty) triangles included.
{
  const { mesh } = buildOvMesh(new Scene(), base, { kr: 1, mask: idx => idx.fill(0, 600, 1200) });
  const pos = new Float32Array(mesh.geometry.attributes.position.array), idx = new Uint32Array(mesh.geometry.index.array);
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(pos, 3)).setIndex(new BufferAttribute(idx, 1));
  let t = performance.now(); g.computeVertexNormals(); const old = performance.now() - t;
  t = performance.now(); const now = gridNormals(pos, idx), ms = performance.now() - t;
  assert.deepEqual(now, g.attributes.normal.array);
  console.log(`[PASS] overview normals equal to three over ${idx.length / 3} triangles (${old.toFixed(0)} ms before, ${ms.toFixed(0)} ms now)`);
}

// With WEBGL_multi_draw the squares behind the buildings in front are left out (src/horizon.js), and nothing else.
{
  const { mesh: m } = buildOvMesh(new Scene(), decodeTerrainOverview(new Uint8Array(read(terrain.overview)).buffer), { multi: {} }); assert.ok(hideGround(THREE, m)); const p = m.geometry.attributes.position, idx = m.geometry.index.array;
  const cam = new PerspectiveCamera(60, 16 / 9, .3, 24000); cam.position.set(0, 30, 0); cam.updateMatrixWorld(); cam.userData.main = true;
  const drawn = () => { m.onBeforeRender(null, null, cam); const s = new Set(); for (let k = 0; k < m._multiDrawCount; k++) for (let i = m._multiDrawStarts[k] / 4, e = i + m._multiDrawCounts[k]; i < e; i += 6) s.add(i); return s; };
  const all = drawn(); let asked = 0;
  globalThis.__koopHorizon = { box: (x0, y0, z0, x1, y1) => { asked++; return x0 > 1500 && y1 < 400; } };
  const some = drawn(); delete globalThis.__koopHorizon;
  assert.ok(some.size < all.size * .8 && asked < 1500, `${some.size} of ${all.size} cells, ${asked} questions`);
  for (const i of some) assert.ok(all.has(i));
  for (const i of all) if (!some.has(i)) for (let k = 0; k < 6; k++) assert.ok(p.getX(idx[i + k]) > 1500 && p.getY(idx[i + k]) <= 400, 'only what is hidden');
  assert.equal(drawn().size, all.size);
  console.log(`[PASS] ${all.size - some.size} of ${all.size} far cells left out behind buildings, ${asked} questions`);
}

// The national overview is rebuilt in both directions at the border.
// Each replacement owns exactly one pair of lookup textures.
{
  const { createKoreaStreamer } = await import('../src/korea-stream.js');
  const saved = globalThis.fetch, scene = new Scene();
  try {
    globalThis.fetch = async path => {
      try { return new Response(path instanceof URL ? readFileSync(path) : read(path)); }
      catch { return new Response(null, { status: 404 }); }
    };
    const world = createKoreaStreamer({ scene, multi: true, manifest: JSON.parse(read('chunks/manifest.json')), assetUrl: p => p });
    await world.readyP;
    for (const swap of [world.enableNorth, world.disableNorth]) {
      const current = scene.getObjectByName('korea-horizon-skirt');
      assert.ok(current?.isBatchedMesh);
      const shader = { vertexShader: '#include <common>', fragmentShader: '', uniforms: {} };
      current.material.onBeforeCompile(shader);
      assert.match(shader.vertexShader, /#undef USE_BATCHING/);
      let disposed = 0;
      for (const tex of [current._matricesTexture, current._indirectTexture]) tex.addEventListener('dispose', () => disposed++);
      await swap();
      assert.equal(disposed, 2);
      assert.equal(current.parent, null);
      assert.ok(scene.getObjectByName(current.name)?.isBatchedMesh);
    }
  } finally { globalThis.fetch = saved; }
}
