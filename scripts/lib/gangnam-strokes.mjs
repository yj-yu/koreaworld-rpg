// Gangnam-daero. Match each B2 boundary to the A2 lane beside it in
// cross sections normal to the long axis of the bus lane. At this angle
// a horizontal cut can miss a short link next to a stop bar.
import assert from 'node:assert/strict';
import {survey} from './median-sections.mjs';
import {lanePaths} from './street-sections.mjs';

const id=n=>'B2251H17'+String(n).padStart(4,'0');
const cm=x=>+x.toFixed(2);
const {hypot,abs,sign}=Math;

// A nonzero first field identifies a stripe continuing outside the fit.
// Count from the central reservation, negative west and positive east.
// The short B2 531 closing each narrow island is checked separately.
const north=[
  [-6,840],[0,1343,1344],[-5,838],[0,1345,1346],[-4,842],[0,1347,1348],
  [-3,834],[0,1349,1350],[-2,836,501,502],[-1,1298,503],[1,1207],
  [0,325],[0,324],[0,1242,1243],[2,302],[3,1652,330],[4,1244,329],[0,1239],[5,306]
];
const south=[
  [-5,1195],[-4,553,1193],[-3,552,1191],[0,546,547],[0,532],[-2,533],[-1,1168],
  [1,1125],[2,1161,1213,1214,579],[3,1159,1212,1231],[0,1232],[4,1163,1233],
  [0,1234,1215],[5,1165,1216,1235],[0,1236],[6,1167,1217,1237],[0,1238]
];

export function gangnamStrokes(root,compact) {
  const src=survey(4377,7605,138,root);
  const points=n=>src.line(id(n)).points;
  const [a,b]=points(501)[0],[A,B]=points(501).at(-1);
  const len=hypot(A-a,B-b),u=(A-a)/len,v=(B-b)/len;
  const [x,z]=points(511).at(-1),[X,Z]=points(583).at(-1);
  const o=cm((x+X)/2),p=cm((z+Z)/2);
  assert.ok(len>35 && len<37 && u>.35 && u<.36 && v>.93);
  const frame={line(key){
    const {p:attrs,points}=src.line(key);
    return {p:attrs,points:points.map(([x,z,h])=>[(x-o)*v-(z-p)*u,(x-o)*u+(z-p)*v,h])};
  }};
  const profile={divided:true,date:'20250108',dateFor:()=> '20250108',
    // The outer turn peels away from the northbound through lane.
    laneLimit:r=>r.id==='A2251H170570'?2.5:2.2};
  function approach(groups,cap,left,right,reach) {
    const lines=lanePaths(frame,groups.map(([, ...keys])=>keys.map(id)),profile);
    assert.equal(lines.length,groups.length);
    const {p:bar,points:ends}=src.line(id(cap));
    assert.ok(bar.kind==='531' && bar.type==='211' && bar.updatedate===profile.date && ends.length===2);
    assert.deepEqual(ends[0],points(left)[0]);
    assert.deepEqual(ends[1],points(right)[0]);
    const rows=lines.map(([type,...coords],j)=>{
      const [slot]=groups[j],world=[type];
      for(let i=0;i<coords.length;i+=2) {
        const q=coords[i],s=coords[i+1];
        world.push(cm(o+q*v+s*u),cm(p-q*u+s*v));
      }
      return [slot,...compact(world)];
    });
    rows.push([0,211,...ends.flatMap(([x,z])=>[cm(x),cm(z)])]);
    return [[o,p,+u.toFixed(8),+v.toFixed(8),reach],...rows];
  }
  return [approach(north,326,325,324,-91),approach(south,531,532,546,94)];
}

// On a paired bus ribbon fitBus scales UVs to the A2 lane, then
// interpolates towards the fixed kerb. The shader pitch is in those
// coordinates. Read it from the same road triangles when baking the
// transition, before the mesh is discarded. Only flat bands are valid.
export function busCoordinate({detail,col},{face:{a,b,c},uv}) {
  const code=i=>Math.floor(-4*col[3*i])>>9;
  const median=code(a)-256;
  assert.ok(median>0 && code(a)===code(b) && code(b)===code(c));
  const band=Math.floor((median-1)/9),gap=3+(median-1)%9;
  assert.ok(gap<=8 && detail[a]===detail[b] && detail[b]===detail[c]);
  const half=.05*(gap===8?9:gap);
  const extra=.5*(band-13+Math.max(0,band-20));
  const hw=.1*Math.floor(detail[a]/16);
  return abs(5*uv.x+hw+extra-.5-half)-half;
}

export async function busProjection(hd) {
  const {roadWorker}=await import('./seoul-road-worker.mjs');
  const {BufferGeometry,BufferAttribute,Mesh,Raycaster,Vector3}=await import('three');
  const build=await roadWorker({observePavement(){}});
  const {road}=await build(8,15,true,structuredClone(hd));
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(road.pos,3));
  geometry.setAttribute('uv',new BufferAttribute(road.uv,2));
  geometry.setIndex(new BufferAttribute(road.idx,1));
  const mesh=new Mesh(geometry);
  return (x,z)=>{
    const ray=new Raycaster(new Vector3(x,150,z),new Vector3(0,-1,0));
    const floor=ray.intersectObject(mesh).find(h=>road.detail[h.face.a]>=10);
    assert.ok(floor,'No pavement at the Gangnam handoff');
    return busCoordinate(road,floor);
  };
}

// Match the ordinary bus median and its 3.15 m shader pitch once,
// at an oblique cut outside the island. The last 18 m of the dashed
// lanes are an estimated transition. Never move a solid stop approach.
export function joinApproach([[x,z,u,v,reach],...rows],axes,project) {
  const along=([a,b])=>(a-x)*u+(b-z)*v;
  const side=([a,b])=>(a-x)*v-(b-z)*u;
  const sample=(a,b,s)=>{
    const t=(s-along(a))/(along(b)-along(a));
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  };
  const targets=[];
  for(const [gap,w,...p] of axes)for(let i=2;i<p.length;i+=2) {
    const a=p.slice(i-2,i),b=p.slice(i,i+2);
    if((along(a)-reach)*(along(b)-reach)>=0)continue;
    const q=sample(a,b,reach);
    if(abs(side(q))<4 && abs(w-3.15)<.1)targets.push([q,Math.round(gap*10)*.05]);
  }
  assert.equal(targets.length,1,'Expected one aligned bus median');
  const [[[A,B],half]]=targets;
  assert.ok(half>=.3 && half<=.5);
  const direction=sign(reach),begin=reach-direction*18;
  const paths=rows.map(([slot,type,...pairs])=>{
    if(!slot)return [type,...pairs];
    const line=Array.from({length:pairs.length/2},(_,j)=>pairs.slice(2*j,2*j+2));
    const reverse=direction*(along(line[0])-along(line.at(-1)))>0;
    if(reverse)line.reverse();
    const i=line.findIndex(p=>direction*(along(p)-begin)>=0);
    assert.ok(i>0 && direction*(along(line.at(-1))-reach)>0,'B2 must straddle the join');
    const start=sample(line[i-1],line[i],begin);
    const lane=3.15*(abs(slot)-1);
    let offset=sign(slot)*(half+lane);
    if(lane) {
      // Only the estimated outer join can move. The 501 pair stays
      // on the surveyed median and the stop ends stay at their B2 nodes.
      const delta=lane-project(A+offset*v,B-offset*u);
      assert.ok(abs(delta)<.4,'Gangnam bus projection changed');
      offset+=sign(slot)*delta;
    }
    const end=[cm(A+offset*v),cm(B-offset*u)];
    assert.ok(abs(lane-project(...end))<.035,'Lane misses the shader boundary');
    assert.ok(abs(side(start)-side(end))<1.7,'Lane order changed at the join');
    const kept=line.slice(0,i);
    if(abs(along(kept.at(-1))-begin)<.1)kept.pop();
    kept.push(start.map(cm),end);
    return [type,...(reverse?kept.reverse():kept).flat()];
  });
  const cut=[cm(A),cm(B),direction*u,direction*v];
  return {cut,paths};
}
