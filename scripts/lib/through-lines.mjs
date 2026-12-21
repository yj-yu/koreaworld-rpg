// One B2 stripe can outlive a change of road width or chunk road id.
// Keep one distance along it. Require the recorded A2 direction, height
// and lateral side at three stations on every source link.
import assert from 'node:assert/strict';
import {simplifyStroke} from '../../public/traffic-ext/guide-curves.js';
import {survey} from './median-sections.mjs';
import {lanePaths} from './street-sections.mjs';

const {abs,hypot}=Math;
function compact([type,...pairs]) {
  const points=[];
  let s=0;
  for(let j=0;j<pairs.length;j+=2) {
    const x=pairs[j],z=pairs[j+1];
    if(j)s+=hypot(x-pairs[j-2],z-pairs[j-1]);
    points.push({x,z,y:0,s});
  }
  // Use the renderer's 23 mm lateral tolerance. Re-sample height from
  // actual ground in the worker, never from a different altitude datum.
  return [type,...simplifyStroke(points,18).flatMap(({x,z})=>[x,z])];
}

export function throughLines(root) {
  const office=survey(1842,234,90,root);
  const read=(hd,prefix,chains,profile)=>lanePaths(hd,
    chains.map(ids=>ids.map(id=>prefix+String(id).padStart(3,'0'))),profile).map(compact);
  const east=read(office,'B2237C630',[[129,152],[130],[119],[120]],{
    date:'20230821',
    dateFor:id=>id==='A2237C609089'?'20230718':'20230821',
    laneLimit:()=>2.2
  });
  assert.deepEqual(east.map(r=>r[0]),[111,111,212,211]);

  const west=survey(-630,-1058,172,root);
  const id=k=>'B221AG060'+k;
  // The 502 is recorded in both directions. Check both pairs of
  // endpoints and join the two westbound links into one dashed stripe.
  for(const [a,b] of [[689,692],[690,691]]) {
    const x=west.line(id(a)),y=west.line(id(b));
    for(const {p} of [x,y])assert.ok(p.kind==='502' && p.type==='212');
    assert.deepEqual(x.points[0],y.points.at(-1));
    assert.deepEqual(x.points.at(-1),y.points[0]);
    for(const [X,Z,H] of y.points) {
      const i=x.points.findIndex(([v],j)=>j && v<=X && X<=x.points[j-1][0]);
      assert.ok(i>0);
      const [r,t,h]=x.points[i-1],[R,T,K]=x.points[i],q=(X-r)/(R-r);
      assert.ok(abs(t+q*(T-t)-Z)<.1 && abs(h+q*(K-h)-H)<.18);
    }
  }
  const sajik=read(west,'B221AG060',[
    [504,609,503],[174,571,572],[495,496],[178,179],[689,690],
    [349,578],[577,569,574,685,686],[568,575],[579,573],[581],[582],[681,682],[683,684],
    [492,696,697,611],[493,698,699,678],[494,700,701,676],
    [694,695],[693],[677,507],[679,506],[86]
  ],{
    date:'20200813',opening:true,
    // The outer link 281 retained its original survey date.
    dateFor:id=>/^A221AG06028[02-9]$/.test(id)?'20220615':'20200813',
    // Extra width beside the outer kerb and the opening of lane 91.
    laneLimit:p=>(+p.laneno>=3 || p.id==='A221AG060220')?2.8:2.2
  });
  assert.equal(sajik.length,21);
  assert.deepEqual(sajik.slice(0,5).map(p=>p[0]),[111,111,111,111,212]);
  // The raised island between the west zebra and the narrow slip
  // is one monotone A4 ring. Preserve all its measured corners.
  const {p,points}=survey(-496,-1069,35,root,'A4').line('A421AG060020');
  assert.ok(p.subtype==='3' && p.name==='보도' && p.updatedate==='20240124');
  assert.equal(points.length,1);
  const [ring]=points;
  assert.deepEqual(ring[0],ring.at(-1));
  const xs=[...new Set(ring.map(q=>q[0]))].sort((a,b)=>a-b);
  // Avoid a zero-area tip without stepping past the next corner.
  // At the west nose the second measured row is only 1 cm in.
  if(xs[0]+.02>=xs[1])xs.shift();
  else xs[0]+=.02;
  if(xs.at(-1)-.02<=xs.at(-2))xs.pop();
  else xs[xs.length-1]-=.02;
  const profile=xs.map(x=>{
    const z=[];
    for(let j=1;j<ring.length;j++) {
      const [a,b]=ring[j-1],[u,v]=ring[j];
      if(x<Math.min(a,u) || x>Math.max(a,u) || a===u)continue;
      z.push(b+(v-b)*(x-a)/(u-a));
    }
    const low=Math.min(...z),high=Math.max(...z);
    assert.ok(high< -1061 && low> -1078 && high-low<15);
    assert.ok(high-low>.01);
    return [+x.toFixed(2),+low.toFixed(2),+high.toFixed(2)];
  });
  assert.ok(profile.every(([x],i)=>!i || x>profile[i-1][0]));
  return [east,sajik,profile];
}
