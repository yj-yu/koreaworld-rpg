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
    // Balcony rails, plants and washing use the same paint code.
    // Match every painted vertex of the plain building in order, even
    // if fitting the store displaced a generic entrance before them.
    // Only the following paint belongs to the counter. Rooftop kit
    // can still follow it.
    let start = detail.indexOf(5000);
    const end = detail.lastIndexOf(5000);
    if (plain.det) {
      const before = plain.det;
      for (let i=0; i<before.detail.length; i++) {
        if (before.detail[i] !== 5000) continue;
        assert.ok(start >= 0, kind+' lost painted trim');
        for (const key of ['pos','col','norm']) {
          assert.deepEqual(shop.det[key].subarray(3*start,3*start+3),
            before[key].subarray(3*i,3*i+3),kind+' changed painted trim');
        }
        start = detail.indexOf(5000,start+1);
      }
    }
    assert.ok(start >= 0 && start < end, kind+' needs painted fittings');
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
  // Songhak-ri is one village across three workers. Use its packed
  // coordinates so that an edit to a roof flag or house outline shows up.
  {
    const label='송학리 농촌마을',place=world.north.places.find(p=>p.name===label);
    const pins=JSON.parse(read('data/peninsula.json')).places.filter(p=>p[0]===label);
    assert.equal(pins.length,1);
    const [,en,lat,lon,kind]=pins[0],origin=manifest.origin;
    assert.equal(place.en,'Songhak-ri Farm Village');
    assert.equal(place.en,en);assert.equal(place.kind,kind);
    assert.ok(Math.hypot((lon-origin.lon)*origin.kx-place.x,(origin.lat-lat)*origin.kz-place.z)<.01);
    const [x,z,yaw]=world.north.view(label,place.x,place.z);
    assert.ok(Math.hypot(x-223379.8,z+534951.61)<.04);
    assert.ok(Math.abs(Math.atan2(place.x-x,z-place.z)+yaw)<.001);
    const generic=new URL('../public/app-ext/north-homes.js',import.meta.url).href;
    assert.equal(world.north.walls(447,-1070),generic);
    const {homesteads}=await import('../public/app-ext/north-songhak-walls.js');
    const lots=homesteads();
    const shapes=new Set(lots.map(p=>p.pts.join()));
    assert.equal(shapes.size,93);
    let cost=0,bytes=0,midCost=0,midBytes=0;
    for(const [tx,tz,count]of [[446,-1071,30],[446,-1070,57],[447,-1071,6]]){
      const walls=world.north.walls(tx,tz);
      assert.ok(walls.endsWith('/north-songhak.js'));
      const {buildings}=decodeChunk((await world.buildChunk(tx,tz)).raw);
      const group=buildings.filter(b=>b.h===6.5&&b.k===2&&b.pts.length===8);
      const buffer=encodeChunk(tx,tz,group,[]);
      const demBuf=await world.buildTerrain(tx>>1,tz>>1);
      async function render(walls,lod='near'){
        result=null;
        await self.onmessage({data:{type:'build',walls,buffer,demBuf,lod}});
        assert.equal(result?.type,'built',result?.message);
        return result;
      }
      const old=await render(generic),near=await render(walls),mid=await render(walls,'mid');
      assert.equal(old.coll.length,near.coll.length);
      assert.deepEqual(near.wall,mid.wall);
      assert.ok(!mid.coll&&!mid.det);
      let changed=0;
      for(const [i,b]of old.coll.entries()){
        const next=near.coll[i];
        if(next.ridge?.[4]>2.38&&next.win===9){
          changed++;
          assert.ok(shapes.delete(next.pts.join()));
          assert.deepEqual(next.pts,b.pts);
          for(const k of ['x0','x1','z0','z1','top'])assert.equal(next[k],b[k]);
          assert.ok(next.ridge[5]>4.8&&next.ridge[5]<5.1&&!next.ridge[6]);
          assert.equal(next.proceduralFacade,2);
        }else assert.deepEqual(next,b);
      }
      assert.equal(changed,count);
      for(const f of ['wall','det']){
        const size=o=>Object.values(o).reduce((n,a)=>n+(a?.byteLength||0),0);
        if(f==='wall'){
          midCost+=(mid.wall.idx.length-old.wall.idx.length)/3;
          midBytes+=size(mid.wall)-size(old.wall);
        }
        if(!near[f]){
          // No other buildings in this group need a detail mesh.
          assert.equal(f,'det');
          assert.equal(near.coll.length,count);
          cost-=old[f].idx.length/3;bytes-=size(old[f]);
        }else{
          cost+=(near[f].idx.length-old[f].idx.length)/3;
          bytes+=size(near[f])-size(old[f]);
          assert.ok(near[f].pos.every(Number.isFinite));
        }
      }
    }
    assert.equal(shapes.size,0);
    assert.ok(midCost<=8044&&midBytes<=845760);
    assert.ok(cost<=midCost&&bytes<=midBytes);
    console.log('Songhak-ri, 93 houses, delta',cost,'triangles',bytes,'bytes');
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
