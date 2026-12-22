// Sample one real window of each trade. The full map test additionally
// walks every packed footprint, including ambiguous matches and slopes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeChunk, encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { placeCivic } from '../src/civic-props.js';
import { counters } from '../public/app-ext/north-shops.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const manifest = JSON.parse(read('chunks/manifest.json'));
const savedFetch = globalThis.fetch, savedSelf = globalThis.self;
const trades = new Set();
try {
  globalThis.fetch = async path => {
    try { return new Response(path instanceof URL ? readFileSync(path) : read(path)); }
    catch { return new Response(null, { status: 404 }); }
  };
  const world = createKoreaStreamer({ manifest, assetUrl: s => s, scene: null });
  await world.readyP;
  assert.equal(world.north, null);
  await world.enableNorth();
  let result;
  globalThis.self = { postMessage(data) { result = data; } };
  await import('../src/chunk-worker.js?northFronts');
  await self.onmessage({data:{ type:'init', grid:manifest.grid, tables:WORKER_TABLES, roofPalette:ROOF_PALETTE }});
  for (const [tx,tz,rows] of counters) for (const row of rows) {
    const kind = row[5];
    if (trades.has(kind)) continue;
    const { buildings } = decodeChunk((await world.buildChunk(tx,tz)).raw);
    const match = buildings.filter(b => row.slice(0,4).every((v,i) => v === Math.round(b.pts[i]*10)));
    assert.equal(match.length, 1, kind);
    const buffer = encodeChunk(tx,tz,match,[]);
    const demBuf = await world.buildTerrain(tx>>1,tz>>1);
    const draw = async (walls,lod='near') => {
      result = null;
      await self.onmessage({data:{ type:'build', buffer, demBuf, walls, lod }});
      assert.equal(result?.type,'built',result?.message);
      return result;
    };
    const walls = world.north.walls(tx,tz);
    const plain = await draw(new URL('../public/app-ext/north-homes.js',import.meta.url).href);
    const shop = await draw(walls);
    const coll = structuredClone(shop.coll);
    if ([1,2].includes(match[0].k)) {
      const [edge,w] = coll.frontages.get(coll.find(o=>o.k===match[0].k).pts);
      assert.equal(edge,Math.abs(row[4])-1);
      assert.ok(w>2 && w<=5.4);
    } else assert.equal(coll.frontages,undefined);
    const {frontages,...records}=shop.coll;
    assert.deepEqual(records,{...plain.coll},kind);
    assert.deepEqual(shop.wall,plain.wall,kind);
    assert.equal(shop.shop,null);
    assert.ok(!(await draw(walls,'mid')).det);
    const {detail,uv,pos,idx} = shop.det;
    // Rooftop equipment and other worker details may follow the shop.
    const start = detail.indexOf(5000), end = detail.lastIndexOf(5000);
    assert.ok(start >= 0, kind+' needs painted fittings');
    let glass = 0;
    for (let i=start; i<=end; i++) {
      if (detail[i] === 5000) continue;
      // Unclassified surfaces can acquire brick courses over the lettering
      // and the left side of blue windows outside the Seoul grid.
      assert.equal(detail[i],6000,kind+' exposed to regional wall finish');
      const u=uv[i*2]%1, v=uv[i*2+1]%1;
      assert.ok(u>.12 && u<.478 && v>.24 && v<.76,kind+' crosses a sash');
      glass++;
    }
    assert.ok(glass>=16 && glass%4===0,kind+' needs windows on both sides of the doors');
    assert.ok(idx.every(i=>i*3<pos.length) && pos.every(Number.isFinite));
    trades.add(kind);
  }
} finally {
  globalThis.fetch=savedFetch;
  if (savedSelf===undefined) delete globalThis.self;
  else globalThis.self=savedSelf;
}
// Use the same cross-street twice. Only the shop side should lose the
// overlapping panels and their colliders. Farther panels still close the
// yard, and a short block must not put a guessed porch over the lettering.
for (const [k,half] of [[1,24],[2,24],[1,13]]) {
  const pts=[-half,-6,half,-6,half,6,-half,6];
  const coll=[{k,pts,x0:-half,x1:half,z0:-6,z1:6,top:k===1 ? 32 : 4}];
  const own=[-11,11].map(z=>({c:4,w:5,pts:[[-29,z],[29,z]]}));
  const props=()=>placeCivic({coll:structuredClone(coll),own,H:()=>0});
  const blocks=item=>item.z<0 && Math.abs(item.x)<item.s[0]/2+5.4;
  const rear=items=>items.filter(i=>i.z>0).map(({sl,...it})=>it);
  const before=props();
  assert.ok(before.some(i=>blocks(i) && (i.sc || i.s[0]===3.2)));
  coll.frontages=new Map([[pts,[0,5.4]]]);
  const after=props();
  assert.deepEqual(after.filter(blocks),[]);
  assert.deepEqual(rear(after),rear(before));
  assert.ok(rear(after).some(i=>i.sc));
  if (half===24) assert.ok(after.some(i=>i.z<0 && i.sc));
}
assert.ok(trades.size>=17);
console.log('KP display windows',trades.size,'trades, painted surfaces, glazing, LOD and collision');
