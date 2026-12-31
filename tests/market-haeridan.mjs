import assert from 'node:assert/strict';
import { MARKETS } from '../public/markets/list.js';
import { layout } from '../public/markets/port-lane.js';
import { loadTable } from '../public/markets/kit/sheets.js';
import { cellOf, inPoly, segD } from '../scripts/lib/korea-cells.mjs';

const [id,lat,lon,r,load]=MARKETS.find(([key])=>key==='market-haeridan');
const {site,walls}=await load();
assert.equal(site.id,id);
assert.ok(Math.hypot((lon-126.978)*88237.38-site.x,(37.5665-lat)*110950-site.z)<.1);
for(const sheet of await Promise.all(site.sheets.map(loadTable))){
  const tiles=Object.values(sheet).map(t=>t.px);
  for(const [i,[x,y,w,h]] of tiles.entries()){
    assert.ok(x>=0 && y>=0 && x+w<=1024 && y+h<=960);
    for(const [u,v,a,b] of tiles.slice(i+1)) assert.ok(x+w<=u || u+a<=x || y+h<=v || v+b<=y,"overlapping display artwork");
  }
}
const plan=layout(site,(x,z)=>2+.01*(x-site.x)+.02*(z-site.z),true);
assert.ok(plan.parts.position.every(Number.isFinite));
assert.ok(plan.parts.index.length<30000);
for(const label of ['해리단사진관','50 / 50','DUPLIT','RAW & SWEET','스타★부동산','송정동 핫도그','뷰티인 해리단','PONYFILM','DEEP FLOW','BUSAN BADA SAND','TAIGA TEMPURA'])
  assert.ok(plan.signs.some(s=>s.text===label),label);
const buildings=[], roads=[];
for(const z of [532,533]){
  const cell=cellOf(384,z);
  buildings.push(...cell.b);
  for(const [w,a,k,bridge] of cell.r) if(k<=5&&!bridge)
    for(let i=2;i<a.length;i+=2) roads.push([w,a.slice(i-2,i+2)]);
}
// Shared building addresses, not exact shop entrances. Coordinates from
// public/korea/m_12_16.bin and sn_48_66.json. Check both street corners.
const pins=[
  [192362.75,266498], [192362.8125,266498],
  [192363.25,266435], [192323.53125,266524.109375], [192323.53125,266524.109375],
  [192380.796875,266471.40625], [192392.390625,266472.65625],
  [192390.109375,266489.609375], [192390.109375,266489.609375],
];
assert.equal(walls.length,pins.length);
for(const [i,[x,z,angle]] of walls.entries()){
  const a=angle*Math.PI/180, dx=Math.sin(a), dz=Math.cos(a);
  assert.ok(Math.hypot(x-site.x,z-site.z)<r);
  const hit=buildings.filter(b=>inPoly(x-dx*.35,z-dz*.35,b));
  assert.equal(hit.length,1);
  assert.ok(inPoly(...pins[i],hit[0]));
  if(i===2) assert.ok(inPoly(192363.171875,266435.015625,hit[0]));
  assert.ok(!buildings.some(b=>inPoly(x+dx*.45,z+dz*.45,b)));
}
for(const {pts} of plan.solids) for(let i=0;i<pts.length;i+=2){
  const [x,z]=pts.slice(i,i+2);
  assert.ok(!roads.some(([w,a])=>segD(x,z,...a)<w),'road '+[x,z]);
  assert.ok(!buildings.some(b=>inPoly(x,z,b)),'building '+[x,z]);
}
console.log(walls.length,'faces',plan.parts.index.length/3,'triangles');
