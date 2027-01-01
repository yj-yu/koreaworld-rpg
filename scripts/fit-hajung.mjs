// Seogang Bridge, Hajung-dong junction, NGII B2 edges 402, 409, 432,
// 434, 436, 561, 562 and A2 links in sheet 239C702. Stations in metres
// from the south abutment. The 5 m road includes its drainage edges
// and shoulders. Use a single lane both for traffic and for the shader.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {editBank,surface} from './lib/han-meter.mjs';
import {editSeoulRoads} from './lib/edit-seoul-roads.mjs';
import {getWorkerBridges} from '../src/han-geo.js';
import './lib/han-river.mjs';

const write=process.argv.includes('--write');
assert.notEqual(write,process.argv.includes('--check'),'Pass --write or --check');
const editor=editSeoulRoads(), {map}=editor;
const {roads}=editor.tile(-9,4);
const b=getWorkerBridges()[7];
const round=v=>Math.round(v*10)/10;
const point=([s,l])=>[round(b.x1+b.ux*s-b.uz*l),round(b.z1+b.uz*s+b.ux*l)];
// Null keeps the old end shared with the next, unaffected map road.
const wMerge=[1425.9,-17.0], eSplit=[1408.7,15.7], turn=[1455.6,13.7], eMerge=[1490.7,13.4];
// Retain the connections to unsurveyed side streets. Interpolate the
// lead-ins from their old ends, which are shared by other one-way links.
// Chunk road, routing id, paved width in metres, fitted centreline.
const rows=[
  [15,6972,9.4,[null,eSplit]], // A2 076 and 078
  [9,6964,5,[eSplit,[1416.5,13.7],turn]], // 238
  // Changjeon-ro, OSM 203981108, one lane. The split is estimated.
  [81,6988,5,[eSplit,[1421,18.3],[1447.3,23.3],null]],
  [82,6989,5,[null,[1459.4,17.7],turn]],
  [16,6973,5,[turn,[1445.2,.1],[1436.8,-11],[1433.9,-14.1],[1430.6,-16.1],wMerge]], // 236 and 237
  [18,6975,5,[wMerge,[1371,-17.1],null]], // 235
  [74,6986,5,[null,[1525.5,-16.5],[1514.1,-16.9],[1490,-16.8],[1460,-16.8],wMerge]], // 224, 234
  [80,6987,5,[turn,[1471.3,13.5],eMerge]], // 239
  [83,6990,5,[null,[1484.3,35],[1483.7,30.3],[1483.4,26],[1483.3,23],
              [1483.6,20.5],[1484.5,17.9],[1486.1,15.8],[1488.2,14.2],eMerge]], // 081
  [89,6993,5,[eMerge,[1513.1,13.4],[1523.5,13.4],[1538.5,12.7],null]], // 326
];

// Keep the B3 pairs on the turning route under the two decks. These
// points only reposition the public footpath. The B3s retain their own
// headings and widths. No new section is added to the vehicle graph.
const walks=[
  [73,1,2,[[1421.1,-22.6],[1487,-23.35],[1510.8,-22.6]]],
  [77,1,3,[[1517.5,-16.9],[1527.8,13.3],[1528,16.7]]],
  [78,1,2,[[1508.9,17.55],[1493.4,17.55]]],
  [79,0,2,[[1493.4,17.55]]],
  [87,0,1,[[1528,16.7]]],
  [88,1,1,[[1528,16.7]]],
];

// Guard only the records below, not unrelated edits to this tile or
// the rest of Seoul. A second run on the fitted version is a no-op.
const affected=rows.concat(walks).map(([i])=>i);
const ids=rows.map(([,id])=>id);
function signature() {
  const local=affected.map(i=>{
    const r=roads[i];
    return [r.c,r.flags,round(r.w),...Array.from(r.pts,round)];
  });
  const routes=ids.map(id=>[map.mapOW[id],map.mapW[id],...map.mapRoads[id]]);
  return createHash('sha256').update(JSON.stringify([local,routes])).digest('hex');
}
const original='35833412443f82d9a7bc971f062a71494cc99e7eec356fb984689ddd64bbf406';
const fitted='e35f1df305c1af052abcc17f3137f27374817cad11f82d7f7a3a290e368592a1';
const prior=signature();
assert.ok(prior===original || prior===fitted,'Review Hajung junction geometry');
const before={...map,mapRoads:map.mapRoads.slice(),mapW:{...map.mapW}};
for(const [i,id,w,q] of rows) {
  const r=roads[i], old=Array.from(r.pts,round);
  assert.equal(r.c,1);
  assert.equal(r.flags,2);
  assert.equal(map.mapOW[id],'1');
  assert.deepEqual(map.mapRoads[id].slice(0,2),[1,18]);
  r.pts=q.flatMap((p,j)=>p ? point(p) : j ? old.slice(-2) : old.slice(0,2));
  r.w=map.mapW[id]=w;
  map.mapRoads[id]=[1,18,...r.pts.map(Math.round)];
}
if(prior===original)for(const [i,start,count,q] of walks) {
  const r=roads[i];
  assert.equal(r.c,7);
  const pts=Array.from(r.pts,round);
  pts.splice(2*start,2*count,...q.map(point).flat());
  r.pts=pts;
}
assert.equal(signature(),fitted);

// The flyover hides the ground between A4/039 and A4/041. Just south
// of the 10 m terrain seam the first metre jumps 85 cm. Estimate the
// covered ground by harmonic interpolation of its unchanged rim.
// The angled south limit follows the U-turn with room for its walk.
function island(tile) {
  const area=new Map(), key=(x,z)=>x*1000+z;
  for(let z=2351;z<2415;z++)for(let x=-4235;x< -4181;x++){
    const dx=x-b.x1, dz=z-b.z1;
    const s=dx*b.ux+dz*b.uz, l=dz*b.ux-dx*b.uz;
    if(s-.76*l<1452 || s>1515 || l< -9 || l>8)continue;
    area.set(key(x,z),{x,z,y:0});
  }
  const points=[...area.values()];
  const digest=()=>createHash('sha256').update(JSON.stringify(
    points.map(({x,z})=>Math.round(surface(tile,x,z)*100))
  )).digest('hex');
  const raw='c4e175d7111caac394a56dbb167cc53ecc9acdba5f66f778f03694b4dc045aec';
  const result='4fa69087e69a77beae0801884f35f49e153b2e836df4101e47b6b7f62412f117';
  assert.ok([raw,result].includes(digest()),'Review the ground under the flyover');
  for(const p of points){
    const side=(x,z)=>area.get(key(x,z))||{y:surface(tile,x,z)*100};
    const {x,z}=p;
    p.rim=[side(x-1,z),side(x+1,z),side(x,z-1),side(x,z+1)];
  }
  for(let step=0;step<500;step++){
    let change=0;
    for(const p of points){
      const [a,c,d,e]=p.rim;
      const delta=(a.y+c.y+d.y+e.y)/4-p.y;
      change=Math.max(change,Math.abs(delta));
      p.y+=1.5*delta;
    }
    if(change<.00001)break;
    assert(step<499,'Hajung grade did not settle');
  }
  // HBM1 stores each shared edge in both neighbouring 50 m grids.
  for(const {x,z,y} of points){
    const i=Math.floor(x/50),j=Math.floor(z/50);
    for(const a of x===i*50?[i-1,i]:[i])for(const c of z===j*50?[j-1,j]:[j]){
      const g=tile.fine.get(a*2048+c);
      assert.equal(g?.length,2927);
      g[(z-c*50)*51+x-a*50]=Math.round(y);
    }
  }
  assert.equal(digest(),result);
}

// Yeouido abutment. The original DEM interpolates the underpass
// into the intersection. Keep the lower street at its own height, and
// blend A2 centre heights back to the intact cell boundaries. The two
// approaches and every crossing then meet the same pedestrian surface.
function abutment(tile) {
  const cells=[];
  // Ease the banks into the two turning lanes, including the path at the west tile boundary.
  for(let z=3780;z<3900;z++)for(let x=-4999;x< -4875;x++){
    const dx=x-b.x1,dz=z-b.z1,s=dx*b.ux+dz*b.uz,l=dz*b.ux-dx*b.uz;
    // Signed distance along the bridge to the centre of OSM 475190608.
    const gap= -s-119.7+.133*l;
    const k=Math.min(1,(s+185)/12,(-s-126)/8,(gap-8)/6,
      (l+40)/16,(65-l)/33,(x+5000)/12,(z-3780)/7,(3900-z)/11,(-4875-x)/10);
    if(k<=0)continue;
    const y=surface(tile,x,z);
    // A2 lanes climb gently across the junction, then more steeply
    // towards the bridge. Stop raising the ground at the abutment.
    const t=Math.min(37,Math.max(0,s+176));
    const target=15.164+.026*t+.0008*t*t;
    cells.push({x,z,height:y+Math.max(0,target-y)*k});
  }
  const signature=()=>createHash('sha256').update(JSON.stringify(
    cells.map(({x,z})=>Math.round(surface(tile,x,z)*100))
  )).digest('hex');
  const from=signature();
  if(from==='89912dc0e88de09c0bba35de09af9540cde94882b9a39cd82f78308919e2afa8')return;
  assert.equal(from,'b536dc34c293190b784abbaf866dfc25dc4f7cc9032f3ce7e4d21b50b004b7eb','Recheck the Yeouido underpass');
  for (const {x,z,height} of cells) {
    const i=Math.floor(x/50),j=Math.floor(z/50);
    for(const a of x===i*50?[i-1,i]:[i])for(const c of z===j*50?[j-1,j]:[j]){
      const g=tile.fine.get(a*2048+c);
      assert.equal(g?.length,2601);
      g[(z-c*50)*51+x-a*50]=Math.round(height*100);
    }
  }
  assert.equal(signature(),'89912dc0e88de09c0bba35de09af9540cde94882b9a39cd82f78308919e2afa8');
}

const approach=new URL('../public/chunks/height_-5_3.bin',import.meta.url);
const survey=fs.readFileSync(approach), south=editBank(survey);
abutment(south.tile);
const southBytes=south.encode();
assert.equal(southBytes.length,survey.length);
if(!write)assert.ok(survey.equals(southBytes),'Run fit-hajung.mjs --write to grade the south abutment');

const file=new URL('../public/chunks/height_-5_2.bin',import.meta.url);
const input=fs.readFileSync(file), bank=editBank(input);
island(bank.tile);
const output=bank.encode();
assert.equal(output.length,input.length);
if(!write)assert.ok(input.equals(output),'Run fit-hajung.mjs --write to grade the island');
editor.save(write,{before,maxMove:21,ids});
if(write && !input.equals(output))fs.writeFileSync(file,output);
if(write && !survey.equals(southBytes))fs.writeFileSync(approach,southBytes);
