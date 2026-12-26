// Decode the affected regional cells with the shipped buildings and roads.
// An address can cover more than one building. Keep the small building south
// of Oido Museum and clear both boxes at Wolmi Park, including its old shops.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeChunk } from '../src/chunk-decode.js';

const asset = name => readFileSync(new URL('../public/'+name,import.meta.url));
const saved = globalThis.fetch;
globalThis.fetch = async file => {
  if (!/^https?:/.test(file)) {
    try { return new Response(asset(file)); } catch {}
  }
  return new Response(null,{ status:404 });
};
try {
  const manifest=JSON.parse(asset('chunks/manifest.json'));
  const kr=createKoreaStreamer({manifest,assetUrl:x=>x});
  await kr.readyP;
  const {lat,lon,kx,kz}=manifest.origin;
  const cache=new Map();
  async function buildings(tx,tz) {
    const key=tx+','+tz;
    if (!cache.has(key)) {
      const {raw}=await kr.buildChunk(tx,tz);
      const ch=decodeChunk(raw);
      assert.ok(ch.buildings.length>0 && ch.roads.length>0, 'missing cell '+key);
      cache.set(key,ch.buildings.map(({pts,h})=>{
        let x=0,z=0;
        for(let i=0;i<pts.length;i+=2) { x+=pts[i]; z+=pts[i+1]; }
        return {x:x*2/pts.length,z:z*2/pts.length,h};
      }));
    }
    return cache.get(key);
  }
  for (const [tx,tz,x,z] of [
    [-52,49,-25635.55,24505.98],[-52,49,-25630.69,24512.82],
    [-52,50,-25592.52,25075.58],[-64,20,-31882.91,10100.4],[-66,20,-32884.1,10022.3],[-66,20,-32809.33,10019.38],
    [-67,19,-33423.6,9890.2],[-68,21,-33578.2,10665.4],
    [-66,56,-32538.24,28132.18],[-66,56,-32510.31,28162.28],[-66,56,-32534.54,28145.52],
  ]) {
    assert.ok(!(await buildings(tx,tz)).some(b=>Math.hypot(b.x-x,b.z-z)<.25), 'old shore box at '+x+','+z);
  }
  const x=(126.691168483-lon)*kx,z=(lat-37.335043903)*kz;
  assert.ok((await buildings(-66,56)).some(b=>b.h===10.5), 'small Sihwa service building');
  assert.ok((await buildings(-65,56)).some(b=>b.h===33 && Math.hypot(b.x+32456.04,b.z-28129.26)<.25), 'eastern facility');
  assert.ok((await buildings(Math.floor(x/500),Math.floor(z/500))).some(b=>b.h===5.5 && Math.hypot(b.x-x,b.z-z)<.25));
  // The two ship centres are 6 cm apart on opposite sides of a 5 m cell
  // boundary. Offer a second footprint through a synthetic vector tile.
  // A second, disjoint box is a control so a missing tile cannot pass.
  const offline=globalThis.fetch;
  const template='https://tiles.example.test/{z}/{x}/{y}.pbf';
  globalThis.fetch=async file=>{
    if (file.startsWith('https://tiles.openfreemap.org/planet')) return Response.json({tiles:[template]});
    if (file.endsWith('/14/13957/6357.pbf')) return new Response(twoBoxes());
    return offline(file);
  };
  const online=createKoreaStreamer({manifest,assetUrl:x=>x});
  await online.readyP;
  const {raw}=await online.buildChunk(-52,50);
  const boxes=decodeChunk(raw).buildings;
  const at=(x,z)=>boxes.some(b=>b.pts.length===8&&Math.abs((b.pts[0]+b.pts[4])/2-x)<.2&&Math.abs((b.pts[1]+b.pts[5])/2-z)<.2);
  assert.ok(at(-25630,25080),'neighbouring map-only building');
  assert.ok(!at(-25592.4,25075.6),'the second source must not bring back the gallery box');
  console.log('Coastal replacement footprints passed',cache.size,'cells');
} finally { globalThis.fetch=saved; }

// Two 10 m × 5 m rectangles in z14 tile coordinates, extent 65536.
function twoBoxes() {
  const uint=n=>n<128?[n]:[(n&127)|128,...uint(n>>>7)];
  const field=(id,v)=>[id*8+2,...uint(v.length),...v];
  const rect=(x,y)=>{
    const path=[9,2*(x-170),2*(y-85),26,680,0,0,340,679,0,15];
    return field(2,[24,3,...field(4,path.flatMap(uint))]);
  };
  return new Uint8Array(field(3,[120,2,...field(1,Buffer.from('building')),
    ...rect(46518,45776),...rect(45247,45924),40,...uint(65536)]));
}
