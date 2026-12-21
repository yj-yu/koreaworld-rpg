// One B2 stripe can outlive a change of road width or chunk road id.
// Keep one distance along it. Require the recorded A2 direction, height
// and lateral side at three stations on every source link.
import assert from 'node:assert/strict';
import {simplifyStroke} from '../../public/traffic-ext/guide-curves.js';
import {survey} from './median-sections.mjs';
import {lanePaths} from './street-sections.mjs';
import {gangnamStrokes} from './gangnam-strokes.mjs';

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

export function throughLines(root,tile) {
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
  return [east,sajik,profile,...sejong(root,tile),...gangnamStrokes(root,compact)];
}

// Sejong-daero. The western and eastern ribbons end at different
// stations. Split the measured path at the shared western road node,
// retaining the same transverse row of broken lines in both cells.
function sejong(root,tile) {
  const src=survey(-70,-550,167,root);
  const route={line(id) {
    const row=src.line(id);
    if(id!=='B223BF057221')return row;
    // The fourth southbound lane starts on lane three. The recorded
    // dash lies outside both centre paths for the first four metres.
    // Only use the part bracketed by the two A2 lanes after they split.
    const {l_linkid:l,r_linkid:r}=row.p;
    const left=src.line(l),right=src.line(r);
    assert.equal(left.p.fromnodeid,right.p.fromnodeid);
    assert.ok(hypot(...left.points[0].map((v,k)=>v-right.points[0][k]))<.1);
    const points=row.points.slice(2);
    assert.ok(abs(points[0][1]+469.05)<.01);
    return {...row,points};
  }};
  const dateFor=id=>/^A223BF05708[5-8]$/.test(id)?'20240129':'20231116';
  const paths=groups=>lanePaths(route,groups.map(g=>g.map(n=>'B223BF057'+n)),
    {date:'20231116',dateFor,laneLimit:()=>2.2}).map(compact);
  const north=paths([[141],[159],[309],[310],[311],[312],[223],[224],[225],[226],[227],[228]]);
  // The remainder of the eastern 501 was surveyed with the next tile.
  const [tail]=lanePaths(src,[['B2241C801111']],{
    date:'20240129',dateFor:()=> '20240129',laneLimit:()=>2.2});
  assert.ok(hypot(tail[1]-north[1].at(-2),tail[2]-north[1].at(-1))<.02);
  north[1].push(...compact(tail).slice(3));
  const both=paths([[219,220,151],[155,156],[144],[145],[217,218],[146],[221],[222],
    [157,211],[212],[158,213],[214],[215],[216]]);
  // Reproduce the worker's shared end row from the two actual edges.
  // At this bend, a constant Z cut misses the pavement by up to 22 cm.
  const [ax,az,x,z]=tile(-1,-2).roads[41].pts.slice(-4);
  const [X,Z,bx,bz]=tile(-1,-1).roads[27].pts;
  assert.ok(hypot(X-x,Z-z)<.001 && az<z && z<bz);
  const a=hypot(x-ax,z-az),b=hypot(bx-x,bz-z);
  const u=(x-ax)/a+(bx-x)/b,v=(z-az)/a+(bz-z)/b;
  const offset=(p,q)=>q-z+(p-x)*u/v;
  const south=[];
  for(const row of both) {
    const at=i=>offset(row[i-1],row[i]);
    let i=4;
    while(i<row.length && at(i-2)*at(i)>0)i+=2;
    // The three solid dividers terminate on the eastern strip at
    // its own stop, before that strip continues in the next tile.
    if(i>=row.length || row[0]===211) {
      assert.ok(at(2)>0 && (i>=row.length || Math.min(row[2],row.at(-1))> -548));
      south.push(row);
      continue;
    }
    // Stay inside both float32 triangle edges by a fraction of a mm.
    const cut=d=>{
      const t=(at(i-2)-d)/(at(i-2)-at(i));
      assert.ok(t>=0 && t<=1);
      return [i-3,i-2].map(j=>+(row[j]+t*(row[j+2]-row[j])).toFixed(4));
    };
    const first=at(2)<0,step=first?-.0003:.0003;
    (first?north:south).push(row.slice(0,i-1).concat(cut(step)));
    (first?south:north).push([row[0],...cut(-step),...row.slice(i-1)]);
  }
  assert.deepEqual([south.length,north.length],[14,16]);
  return [south,north,plaza(root),turnBay(root)];
}

// The fourth southbound lane tapers into the lane beside it. In the
// other direction the two yellows spread apart near the north stop.
// Never mirror one carriageway or centre both on a constant lane pitch.
function plaza(root) {
  const src=survey(-75,-764,126,root);
  const paths=(prefix,date,groups)=>lanePaths(src,groups.map(g=>g.map(n=>prefix+n)),
    {date,dateFor:()=>date,laneLimit:()=>2.2}).map(compact);
  const west=paths('B223BF057','20231116',[[236,237],[133],[134],[238],[239,235],[135]]);
  const east=paths('B2241C801','20240129',[[119,120],[113,114],[115,116],[117,118]]);
  const bars=paths('B223BF057','20240129',[[230],[232],[234]]);
  // Each 503 dash chain meets its own 506 solid divider. The outside
  // west lane merges before the stop. There is no sixth solid line.
  for(const [dash,solid] of [[west[1],west[2]],[west[3],west[4]],
    ...bars.map((line,i)=>[east[i+1],line])]) {
    assert.equal(dash[0],212);
    assert.equal(solid[0],211);
    assert.ok(hypot(dash.at(-2)-solid[1],dash.at(-1)-solid[2])<.02);
  }
  assert.equal(west[0][0],111);
  assert.equal(east[0][0],111);
  const width=(a,i,b,j)=>hypot(a.at(i)-b.at(j),a.at(i+1)-b.at(j+1));
  assert.ok(abs(width(west[0],-2,east[0],1)-.52)<.02);
  assert.ok(abs(width(west[0],1,east[0],-2)-3.08)<.02);
  return [...west,...east,...bars];
}

// South of Gwanghwamun gate. The two sides of the median separate
// into a U-turn lane. Do not extend a yellow stripe across its mouth.
function turnBay(root) {
  const src=survey(-78,-898,93,root);
  const id=n=>'B223BF057'+n,date='20231116';
  const rows=[[128],[167],[173],[170,171],
    [180,181],[129],[182,183],[130],[184,185],[131],
    [188,189],[169],[174],[175],[176],[195],[177,240],
    [196,197,178],[168]];
  const paths=lanePaths(src,rows.map(q=>q.map(id)),
    {date,kerb:true,dateFor:()=>date,laneLimit:()=>2.2}).map(compact);
  assert.equal(paths.length,rows.length);
  for(const [i,j] of [[4,5],[6,7],[8,9],[10,11],[12,13]]) {
    const a=paths[i],b=paths[j];
    assert.ok(a[0]===212 && b[0]===211 && hypot(a.at(-2)-b[1],a.at(-1)-b[2])<.02);
  }
  // The transverse yellow has no A2 of its own. Its 3D endpoints are
  // shared exactly with the two verified longitudinal boundaries.
  const {p,points}=src.line(id(241));
  assert.ok(p.kind==='501' && p.type==='111' && p.updatedate===date && points.length===2);
  assert.deepEqual(points[0],src.line(id(171)).points.at(-1));
  assert.deepEqual(points[1],src.line(id(173)).points[0]);
  paths.push([111,...points.flatMap(([x,z])=>[x,z])]);
  return paths;
}
