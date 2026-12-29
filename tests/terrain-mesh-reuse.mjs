// Ground queries and rendered lakes share one decoded DEM, never its edits.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTerrainTileMesh, decodeSurfaceTile, fillGridIdx, seoulRock } from '../src/streamer.js';
import { terrainTileKey } from '../src/chunk-format.js';
import { runs } from '../public/lib/tile-ready.js';
import { setHanRiverData } from '../src/hanriver.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const river = JSON.parse(read('data/han-river.json'));
setHanRiverData(river);
const bank = read('chunks/height_-4_3.bin'), lake = read('chunks/height_11_6.bin');
const shared = decodeSurfaceTile(lake);
const original = structuredClone(shared);
const cold = await buildTerrainTileMesh(lake, true, true);
assert.ok(cold.lake?.idx.length, 'exercise a lake bed and shoreline');
const originalHeights = shared.heights;
let reads = 0;
Object.defineProperty(shared, 'heights', { get() { reads++; return originalHeights; } });
const warm = await buildTerrainTileMesh(lake, false, true, null, shared);
assert.ok(reads, 'the prepared tile was reused');
assert.deepEqual(warm, cold);
assert.deepEqual(shared, original);

const dry = decodeSurfaceTile(bank);
assert.ok(dry.wf, 'exercise the river bank');
const mesh = await buildTerrainTileMesh(bank, true, true);
assert(dry.fine?.size>0);
// One exposed triangle joins the 33 cm step at the north corner.
assert.equal(mesh.idx.length,60000+14850*dry.fine.size+3);
assert.equal(mesh.pos.length,3*(101*101+2601*dry.fine.size+3));
assert.deepEqual(mesh.pos.slice(-9), Float32Array.of(-4000,3.53,3950, -4000,3.2,3950, -3999,3.2,3950));
// Low mobile detail uses the same survey. Its render buffers only need
// the fine vertices referenced by the final triangulation.
const mobile = await buildTerrainTileMesh(bank, true, true, null, dry, true);
const grid = 101*101, marked = new Set();
for (const i of mobile.idx) if (i>=grid) marked.add(i);
assert.ok(marked.size>0 && marked.size<2601*dry.fine.size);
assert.equal(mobile.pos.length,3*(grid+marked.size));
assert.deepEqual(mobile,await buildTerrainTileMesh(bank, true, true, null, null, true));
for(let i=101*101*3;i<mesh.pos.length;i+=3){
  const x=mesh.pos[i],z=mesh.pos[i+2];
  if(x%50===0 || z%50===0)continue;
  const h=dry.fine.get(Math.floor(x/50)*2048+Math.floor(z/50));
  const a=(x%50+50)%50,b=(z%50+50)%50;
  assert(Math.abs(mesh.pos[i+1]-h[a+b*51]/100)<1e-5);
}
for (const cached of [shared, dry]) {
  assert.deepEqual(await buildTerrainTileMesh(bank, true, true, null, cached), mesh);
}
// Leave during preparation and return with the same DEM. A retired
// ticket cannot publish its survey or consume the next visit's heights.
const survey = structuredClone(dry);
assert.equal(await buildTerrainTileMesh(bank,false,true,null,dry,true,undefined,()=>false),null);
const card = await buildTerrainTileMesh(bank,false,true,null,dry,false,undefined,()=>true);
assert.ok(card.cut.length && card.packed.length);
for (const key of ['pos','norm','col','bs','lake']) assert.deepEqual(card[key],mesh[key]);
assert.equal(card.idx.length,mesh.idx.length);
assert.deepEqual(dry,survey);
assert.deepEqual(await buildTerrainTileMesh(bank,true,true,null,dry),mesh);

// Build both ways round. The adjoining ordinary DEM differs by up
// to 30 cm from the survey tile's own coarse rim. A rebuilt first tile
// must leave an existing neighbour's join alone.
async function joins(names, compact) {
  const grids = new Map(), tiles = [];
  let tail;
  for (const name of names) {
    const raw = read('chunks/height_'+name+'.bin'), tile = decodeSurfaceTile(raw);
    grids.set(terrainTileKey(tile.tx, tile.tz), tile);
    const build = () => buildTerrainTileMesh(raw, true, true, null, tile, compact, grids);
    const alone = await buildTerrainTileMesh(raw, true, true, null, tile, compact);
    const joined = await build();
    if (!tiles.length) assert.deepEqual(joined, alone);
    else {
      const n = alone.idx.length, first = alone.pos.length/3;
      assert.deepEqual(joined.idx.slice(0,n), alone.idx);
      assert.deepEqual(joined.pos.slice(0,first*3), alone.pos);
      assert.deepEqual(joined.idx, (await build()).idx);
      const transfer = await buildTerrainTileMesh(raw, false, true, null, tile, compact, grids, ()=>true);
      const [order, cut] = runs(joined.pos, joined.idx, true, false).next().value;
      assert.deepEqual(transfer.cut, cut);
      assert.equal(transfer.idx.length, order.length);
      // Verify every boundary face after packing and grouping for upload.
      let edges = 0;
      for (let j=0; j<order.length; j++) if (order[j] >= first) {
        edges++;
        for (const key of ['pos','norm','col']) for (let c=0; c<3; c++)
          assert.equal(transfer[key][3*transfer.idx[j]+c], joined[key][3*order[j]+c]);
      }
      assert.equal(edges, joined.idx.length-n);
      tail = { vertices: joined.pos.slice(first*3), normals: joined.norm.slice(first*3),
        indices: Array.from(joined.idx.subarray(n), i => i-first) };
      assert.ok(tail.indices.every(i => i >= 0 && i < tail.vertices.length/3));
    }
    tiles.push({ build, alone });
  }
  assert.deepEqual(await tiles[0].build(), tiles[0].alone);
  return tail;
}
for (const [pair,faces] of [[['6_2','6_3'],60], [['12_5','13_5'],7]]) {
  const a = await joins(pair, false);
  assert.equal(a.indices.length, faces*3);
  assert.deepEqual(await joins([...pair].reverse(), true), a);
}

// A replacement with the same tile coordinates must not reuse a stale surface.
const before = reads;
assert.deepEqual(await buildTerrainTileMesh(Uint8Array.from(lake), true, true, null, shared), cold);
assert.equal(reads, before);
const regional = await buildTerrainTileMesh(bank, true, false);
assert.deepEqual(await buildTerrainTileMesh(bank, true, false, null, dry), regional);
setHanRiverData({ ...river, spine: [] });
assert.deepEqual(await buildTerrainTileMesh(bank, true, true, null, dry), await buildTerrainTileMesh(bank, true, true));

// Preserve the winding and diagonal of every quad, including rectangular grids.
for (const Type of [Uint16Array, Uint32Array]) for (const flip of [null, (x,z) => (x+z)%2]) {
  const idx = new Type(3*2*6), expected = [];
  fillGridIdx(idx,3,2,flip);
  for (let z=0; z<2; z++) for (let x=0; x<3; x++) {
    const a=z*4+x, b=a+1, c=a+4, d=c+1;
    if (flip?.(x,z)) expected.push(a,c,d,a,d,b);
    else expected.push(a,c,b,b,c,d);
  }
  assert.deepEqual([...idx],expected);
}
{
  // Namsan's steep woods stay wooded. Grey blotches there looked like spots of light.
  const tile = decodeSurfaceTile(read('chunks/height_0_1.bin')), hill = await buildTerrainTileMesh(read('chunks/height_0_1.bin'), true, true);
  const side = 1000 / tile.cell + 1; let steep = 0;
  for (let j = 1; j < side - 1; j++) for (let i = 1; i < side - 1; i++) {
    const q = (j + tile.halo) * tile.n + i + tile.halo, k = (j * side + i) * 3;
    if ([0, 1, -1, tile.n, -tile.n].some(o => tile.cover[q + o] !== 1) || hill.norm[k + 1] > .77) continue;
    steep++; assert.ok(hill.col[k + 1] - Math.max(hill.col[k], hill.col[k + 2]) > .05, `grey forest at ${i},${j}`);
  }
  assert.ok(steep > 100, 'exercise the steep slopes');
}
assert.ok(seoulRock(240, 0, 0) > 2 && seoulRock(430, 0, 0) === .55 && seoulRock(250, -1800, -2050) === .55, 'rock starts by steepness on the high granite and Inwangsan only');
console.log('[PASS] Terrain reuse, lake isolation, replacement and grid diagonals');
