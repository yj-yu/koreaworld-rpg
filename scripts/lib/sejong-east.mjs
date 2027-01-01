import assert from 'node:assert/strict';
import {survey} from './median-sections.mjs';
import {lanePaths} from './street-sections.mjs';

const {abs,hypot,round}=Math;
const dm=n=>round(n*10)/10;

// Intersect the same easting with the two A4 pavement boundaries.
// The traffic centre (paired 501s) sits south of the surface axis.
function kerb(hd,id,x,side) {
  const {p,points:[ring]}=hd.line(id);
  assert.equal(p.subtype,'3');
  assert.equal(p.updatedate,'20240129');
  const hits=[];
  for(let i=1;i<ring.length;i++) {
    const [a,b]=ring[i-1],[c,d]=ring[i];
    if((a>x)!==(c>x))hits.push(b+(d-b)*(x-a)/(c-a));
  }
  assert.ok(hits.length>=2);
  return side(...hits);
}

export function sejongEast(root,tile,set) {
  const hd=survey(-15,-690,82,root,'A2,A4,B2,B3');
  const west=tile(-1,-2).roads,east=tile(0,-2).roads;
  const paths=(prefix,ids,date,width)=>lanePaths(hd,ids.map(i=>[prefix+i]),
    {date,dateFor:()=>date,laneLimit:()=>width});
  const left=paths('B2241C801',[101,106,102,103],'20240129',2.5);
  const right=paths('B2237C603',[208,213],'20230717',2.7);
  const cap=hd.line('B2237C603287');
  assert.equal(cap.p.updatedate,'20230717');
  assert.equal(cap.p.kind,'501');
  assert.equal(cap.p.type,'111');
  assert.deepEqual(cap.points[0].slice(0,2),left[1].slice(-2));
  assert.deepEqual(cap.points.at(-1).slice(0,2),left[0].slice(1,3));
  left.push([111,...left[1].slice(-2),...left[0].slice(1,3)]);
  // Where the painted shoulder opens beside the parking aisle,
  // follow the 531 on the traffic side between the two 515s.
  const date='20240129';
  left.push(...lanePaths(hd,[[105],[110,107,109]].map(g=>g.map(i=>'B2241C801'+i)),
    {date,kerb:true,dateFor:()=>date,laneLimit:()=>3.3}));
  // Inbound lanes meet the 530, outbound lane has its own 501.
  const stop=hd.line('B2241C801104');
  assert.equal(stop.p.updatedate,date);
  assert.equal(stop.points.length,5);
  const [[a,b],,split,,[c,d]]=stop.points;
  assert.equal(stop.p.kind,'530');
  assert.ok(hypot(a-c,b-d)>7 && abs(b-left[0].at(-1))<.02);
  assert.deepEqual(left[3].slice(-2),split.slice(0,2));
  assert.ok(hypot(a-split[0],b-split[1])>3 && hypot(c-split[0],d-split[1])>3);
  assert.deepEqual(left[2].slice(-2),left[3].slice(1,3));
  const north=kerb(hd,'A4241C801016',-44,Math.max);
  const south=kerb(hd,'A423BF057011',-44,Math.min);
  const centre=dm((north+south)/2);
  assert.ok(south-north>12 && south-north<12.3 && centre<b-1.4 && centre>b-1.8);
  // Keep a common width and tangent through the seam. Cover the two
  // offset stop bars at the rotary with at least 5 cm under each end.
  const bars=[209,215].map(n=>hd.line('B2237C603'+n));
  for(const {p} of bars) {
    assert.equal(p.kind,'530');
    assert.equal(p.updatedate,'20230717');
  }
  const [[,min],[,max]]=bars.map(r=>r.points.at(-1));
  const width=Math.ceil(10*(max-min+.1))/10,mid=dm((min+max)/2);
  assert.ok(width>=south-north && width-(south-north)<.6);
  // Place the seam one metre past the cap. Estimate the short blends.
  const node=[dm(cap.points[1][0]+1),-690],mouth=[12.2,-689.7];
  const tangent=node.map((v,i)=>dm(2*v-mouth[i]));
  set(west[53],width,[-64.1,-690.3,-53.9,-691,-46,centre,-23,-691.2,-10,-691.1,...tangent,...node],3521233435);
  set(east[4],width,[...node,...mouth,15.9,mid,18.6,mid,26.1,-689.3,33.5,-690.1],1596951664);
  // The alley once started inside the paired line. Move its junction
  // to the B3 crossing axis, retaining the parking aisle downstream.
  const {p,points:[band]}=hd.line('B3237C603061');
  const xs=band.map(q=>q[0]);
  assert.equal(p.kind,'5321');
  assert.ok(abs((Math.max(...xs)+Math.min(...xs))/2-mouth[0])<.1);
  set(east[3],6.5,[...mouth,12.2,-681.3,13.3,-582.8,11,-574.9,5.5,-571.6,-3.4,-568.2],829934444,5);
  return [left,right];
}
