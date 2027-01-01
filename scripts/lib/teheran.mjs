// Teheran-ro, the paired refuges east of Gangnam station. A section
// normal to the B2 501s is common to both road directions. The local
// coordinate s points east, t to the right when facing east.
import assert from 'node:assert/strict';
import {paintKey} from '../../public/traffic-ext/paint-key.js';
import {survey} from './median-sections.mjs';
import {lanePaths,trimStroke} from './street-sections.mjs';

const {abs,hypot,round,min,max}=Math;
const u=1/hypot(1,.386),v=-.386*u,x0=4683.91,z0=7486;
const cm=x=>round(x*100)/100,dm=x=>round(x*10)/10;
const world=(s,t)=>[x0+u*s-v*t,z0+v*s+u*t];
const local=([x,z])=>[(x-x0)*u+(z-z0)*v,(z-z0)*u-(x-x0)*v];
const station=([x,z])=>local([x,z])[0];
const knot=(s,t)=>world(s,t).map(dm);
const prefix=(area,n)=>'B2234B'+area+String(n).padStart(3,'0');
const main=n=>prefix(612,n),side=n=>prefix(481,n);

const section=points=>points.map(p=>{
  const [s,t]=local(p);
  return [-t,s,p[2]];
});
const checkApproach={
  section,opening:true,
  // Only the first 59 m of 377 is retained. A2 055 swings out
  // around a different block after that. Stay on the fitted stretch.
  stations:p=>p.id===main(377)?[.06,.14,.25]:undefined,
  laneLimit:p=>+p.laneno===91?3.7:+p.laneno===4?2.7:2.2
};

// The intersection and its western stop are in different chunks.
// Put their common cross section in the clear between the B3 and 530.
// Reproject the traffic graph and all connecting roads in one operation.
function pavement({tile,graph,set,map},centre) {
  const r=tile(9,14).roads,l=tile(9,15).roads;
  function one(road,key,p,w=17) {
    assert.equal(road.c,1);
    assert.equal(road.flags,2);
    const now=paintKey(road.c,road.w,road.flags,road.pts);
    assert.ok(now===key || now===paintKey(1,w,2,p),'Unexpected approach '+now);
    road.w=w;
    road.pts=p;
  }
  const along=(s,right)=>knot(s,centre(s)+(right?8.35:-8.35));
  const south=along(-2.4,true),north=along(-2.4,false);
  const sw=along(-25.5,true),nw=along(-25.5,false);
  const se=along(161,true),ne=along(161,false);
  const market=along(-81.4,true),access=along(83.9,true);
  one(l[45],2552317454,[4536.9,7551.6,...market,...sw]);
  const alley=along(-111.1,false);
  one(l[61],3730844985,[...nw,...alley]);
  one(l[57],4163028425,[...alley,...knot(-164.5,-7.75),...knot(-186,-7.55),4455.5,7567.3]);
  one(l[59],1370625154,[4475.4,7575.1,4536.9,7551.6]);
  one(r[75],3199543136,[...sw,...south]);
  one(r[83],3982143214,[...north,...nw]);
  one(r[69],296036194,[...south,...along(16.5,true),...access,...se]);
  one(r[70],1528732785,[...ne,...along(16.5,false),...north]);
  // Preserve the far tangents of the adjoining streets. No routing
  // endpoint may be left at the former centre of the wider carriageway.
  one(r[13],1120919141,[...se,...knot(191,8.64),...knot(238.9,8.71),4941.1,7398.5],17.4);
  one(r[16],4112171970,[4933.4,7380.2,...knot(238.9,-8.05),...knot(191,-8.13),...ne],17.4);
  graph(12805,[l[57]]);
  const previous=tile(8,15).roads[137];
  assert.equal(paintKey(previous.c,previous.w,previous.flags,previous.pts),395734933);
  graph(12806,[{...previous,pts:Array.from(previous.pts,dm)},l[59]]);
  // One routing edge includes 26 m of the previous tile at 20.9 m.
  // The longer section carries the measured four lanes.
  map.mapW[12806]=l[59].w;
  graph(12803,[l[45],r[75]]);
  graph(12807,[r[83],l[61]]);
  graph(12801,[r[69]]);
  graph(12802,[r[70]]);
  graph(12796,[r[13]]);
  graph(12797,[r[16]]);

  function join(road,key,pt,count=2) {
    const {c,w,flags,pts}=road,target=[...pt,...Array.from(pts.slice(count),dm)];
    const now=paintKey(c,w,flags,pts);
    assert.ok(now===key || now===paintKey(c,w,flags,target),'Moved entrance '+now);
    road.pts=target;
  }
  set(r[12],9.5,[...se,...knot(161.4,25),4862.4,7497.9],2503379530);
  set(r[72],9.9,[...ne,...knot(163.25,-19),...knot(163,-25),
    4807.3,7356.3,4789.2,7310.8],2609391301);
  // Keep both B3 bands and their SXWK fallback in tile 9,15.
  const landing=knot(-111.6,-26);
  set(l[60],8.6,[...alley,...knot(-111.1,-18.5),...landing],504839906);
  set(r[80],8.6,[...landing,4554.9,7466.2],1692519227);
  set(r[17],9.1,[4908.1,7308.1,...knot(273.2,-24),...knot(272.7,-18),
    4933.4,7380.2],2110155244);
  set(r[19],8.3,[4941.1,7398.5,...knot(270.7,19),...knot(270.9,26),
    4961.9,7455,4964.9,7457.6],3109006303);
  const drive=knot(83.9,25);
  join(r[74],972922659,[...access,...drive],4);
  join(l[33],2417231659,drive);
  join(l[42],1739159074,[...market,...knot(-81.4,25)],4);
  // The northern B3 narrows immediately to a pair of 4.2 m halves.
  // South of the box the auxiliary turn lane is on the east of 501,
  // between the 515s 044 and 045. Preserve the far alley connections.
  set(r[64],9.4,[4656.6,7428.3,...knot(-2.45,-31),...knot(-2.45,-22),...north],1684865673);
  set(r[66],10.4,[...south,...north],1281553863);
  set(l[44],13.8,[4752.2,7671.6,...knot(-3.25,175),...knot(-3.05,115.7),
    ...knot(-2.95,61),...knot(-2.8,29),...knot(-2.8,18),...south],4155313819);
  set(l[39],13.6,[4820.2,7852.8,...knot(-4.35,373),...knot(-4,287.7),
    ...knot(-3.86,267.7),...knot(-3.7,236),...knot(-3.7,207),4752.2,7671.6],1731402604);
  // Two B3 halves at the west driveway. Keep its outer junctions.
  set(l[48],8.6,[4607.4,7726,4556.7,7601.1,...knot(-157.95,27),
    ...knot(-158.05,19),4536.9,7551.6],35169905);
}

const trim=(path,lo,hi)=>trimStroke(station,path,lo,hi);

// Sample A2 at a common normal. Require the adjacent carriageway at
// the same grade, in travel order, on the correct side of the line.
function sample(points,s) {
  for(let i=1;i<points.length;i++) {
    const [a,t]=local(points[i-1]),[b,r]=local(points[i]);
    if((a-s)*(b-s)>0 || a===b)continue;
    const f=(s-a)/(b-a);
    return [t+f*(r-t),points[i-1][2]+f*(points[i][2]-points[i-1][2])];
  }
  assert.fail('Missing lane at '+s);
}

function inner(hd,end) {
  // The eastern 501 only reaches the 530. One 503 on the same
  // approach is absent too. Continue the measured 501 at its A2 lane
  // offset, and place the missing divider halfway between A2 1 and 2.
  const lanes=[130,47].map((n,i)=>hd.lanes(['A223AB209'+String(n).padStart(3,'0')],i+1));
  const [start,t]=local(end),margin=t-sample(lanes[0],start+.1)[0];
  assert.ok(margin>1.4 && margin<1.7);
  const continuation=[],divider=[];
  assert.ok(start>28 && start<28.2);
  for(let i=0;i<=40;i++) {
    const s=186.7-(186.7-28.25)*i/40;
    const [a,h]=sample(lanes[0],s),[b,H]=sample(lanes[1],s);
    assert.ok(a-b>2.7 && a-b<3.4 && abs(h-H)<.45);
    continuation.push(...world(s,a+margin));
    divider.push(...world(s,(a+b)/2));
  }
  return [continuation,divider];
}

// Fit the two low kerbs inside the B2 curves, leaving the paint
// exposed. Ramp heights and the short unseen backs are estimates.
function island(hd,n,d) {
  const {p,points}=hd.line(main(n));
  assert.equal(p.kind,d<0?'501':'505');
  assert.equal(p.type,'111');
  assert.equal(p.updatedate,'20230901');
  assert.equal(p.r_linkid,d<0?'A223AB209135':'A223AB209139');
  const edge=points.map(local).map(([s,t])=>[s*d,t]);
  const start=min(...edge.map(a=>a[0]));
  assert.ok(start>11.4 && start<12);
  const profile=[];
  for(let s=start+.25;s<14.4;s+=.36) {
    const hit=[];
    for(let i=1;i<edge.length;i++) {
      const [a,t]=edge[i-1],[b,T]=edge[i];
      if((a<=s)!==(b<=s))hit.push(t+(s-a)*(T-t)/(b-a));
    }
    assert.equal(hit.length,2);
    const low=min(...hit)+.26,high=max(...hit)-.26;
    assert.ok(low<high);
    profile.push([s*d,low,high].map(cm));
  }
  for(const [s,w] of [[14.5,2],[15.5,2],[18.7,2],[22.9,2],[23.8,1.9],[24.5,1.45],[25,.72],[25.1,.22]])
    profile.push([s*d,.34-w,.34+w].map(cm));
  if(d<0)profile.reverse();
  return {profile,curve:[111,...points.flatMap(([x,z])=>[x,z])]};
}

// Re-slice the rotated footprint along world X. This retains the
// existing pavement and kerb renderer on both desktop and web.
function footprint([a,b,profile]) {
  const point=([s,n,t],i)=>world(s,i?n:t);
  const ring=profile.map(p=>point(p,1)).concat(profile.map(p=>point(p,0)).reverse());
  const xs=[...new Set(ring.map(([x])=>x))].sort((a,b)=>a-b);
  const rows=[];
  for(const x of xs) {
    const hits=[];
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [s,t]=ring[i],[S,T]=ring[j];
      if(x===s)hits.push(t);
      if((s-x)*(S-x)<0)hits.push(t+(x-s)*(T-t)/(S-s));
    }
    assert.ok(hits.length>0 && hits.length<=2);
    const row=[x,min(...hits),max(...hits)].map(cm);
    if(row[0]!==rows.at(-1)?.[0])rows.push(row);
  }
  return [cm(world(a,-1.7)[0]),cm(world(b,2.35)[0]),rows];
}

// A half-metre height discontinuity in one 1.5 m sample is shared
// by two 501s and the northbound first lane. Interpolate check
// heights between two stations on the opposite A2. The painter uses
// the live road mesh for height. Never move or flatten the terrain.
function levelCheck(hd) {
  const opposite=hd.lanes(['A2238B141064'],1).map(p=>{
    const [s,t]=local(p);
    return [...world(t,s),p[2]];
  });
  const height=t=>sample(opposite,t)[1],a=height(239),b=height(250);
  assert.ok(a>b && (a-b)/11<.08);
  const corrected=new Map([side(4),side(10),'A2238B141065'].map(id=>
    [id,hd.level(id,(x,z,h)=>{
      const [s,t]=local([x,z]);
      if(t<239 || t>250)return h;
      assert.ok(s> -4.3 && s< -1.4 && abs(height(t)-h)<.26);
      return a+(t-239)*(b-a)/11;
    })]));
  return {line:id=>corrected.get(id) || hd.line(id)};
}

// Link the HDR1 tile records to the original B3 polygons, whose
// game export keeps neither the survey ID nor the exterior ring.
// Use the area centroid so extra points along one edge cannot pull
// a skewed band onto a neighbouring driveway.
function crossings(hd) {
  const ids=[35,36,282,283,292,293,297,298,299,300,301,302,303,304,
    370,371,372,373,374,375,376,377,378,379,380,381,382];
  return Object.fromEntries(ids.map(n=>{
    const id='B3'+(n<100?side(n):main(n)).slice(2);
    const {p,points:[ring]}=hd.line(id);
    assert.equal(p.kind,'5321',id);
    assert.deepEqual(ring[0],ring.at(-1));
    let x=0,z=0,sum=0;
    for(let i=1;i<ring.length;i++) {
      const [a,b]=local(ring[i-1]),[c,d]=local(ring[i]);
      const cross=a*d-b*c;
      x+=(a+c)*cross;
      z+=(b+d)*cross;
      sum+=cross;
    }
    assert.ok(abs(sum)>10,id);
    return [n,world(x/(3*sum),z/(3*sum)).map(cm)];
  }));
}

export function teheran(options) {
  const hd=survey(4684,7486,393,options.root,'A2,B2,B3');
  const checked=levelCheck(hd);
  const road=(chain,arm=false)=>{
    const date=arm?'20230720':'20230901',id=arm?side:main;
    const [path]=lanePaths(checked,[chain.map(id)],{
      date,dateFor:()=>date,kerb:true,
      // A2 and B2 are intersected on a north-south plane. The wide
      // outside lanes have up to 2.7 m of apparent lateral separation.
      ...arm?{laneLimit:()=>2.2}:checkApproach
    });
    return path;
  };
  // Use the segments ending at the B3 bands. Their two 501 pairs
  // bracket an unpainted strip, not a single line to be averaged away.
  const west=road([21]),east=road([27]);
  const westBack=road([24,25]),eastBack=road([28]);
  const centre=(a,b)=> {
    const s=local(a.slice(1,3)),t=local(b.slice(-2));
    assert.ok(abs(s[0]-t[0])<.4 && Math.sign(s[1])!==Math.sign(t[1]));
    assert.ok(abs(s[1]-t[1])>4.6 && abs(s[1]-t[1])<5.1);
    return (s[1]+t[1])/2;
  };
  const w=centre(west,westBack),e=centre(east,eastBack);
  pavement(options,s=>w+(e-w)*min(1,max(0,(s+22.6)/45.5)));
  const [back,divider]=inner(hd,eastBack.slice(1,3));
  const tips=[island(hd,26,-1),island(hd,339,1)];
  const [a,b]=tips;
  // Both halves of each crosswalk terminate at a shared refuge. A
  // white double perimeter is visible in the aerial view. Estimate
  // its span from the clear field bounded by the four zebra groups.
  const box=w=>[211,...[[-w,-w-3.5],[0,-w-3.5],[w,-w-3.5],[w,0],[w,w+3.5],
    [0,w+3.5],[-w,w+3.5],[-w,0],[-w,-w-3.5]].flatMap(([s,t])=>world(s,t+.35).map(cm))];
  // At s=-164.48 an auxiliary first lane opens. One 501 bends
  // away, the 503 begins exactly at the fork and follows the original
  // direction. Survey sheets here change twice within 90 metres.
  const link=(n,date='20250107')=>{
    const id=date==='20250107'?'B224CH260'+n:'B2251H17'+n;
    return lanePaths(hd,[[id]],{date,dateFor:()=>date,...checkApproach})[0];
  };
  function join(...parts) {
    const [path,...rest]=parts,points=path.slice();
    for(const [kind,x,z,...q] of rest) {
      assert.equal(kind,path[0]);
      assert.ok(hypot(x-points.at(-2),z-points.at(-1))<.15,'B2 seam');
      points.push(...q);
    }
    return points;
  }
  const outgoing=[west,road([322]),road([310]),road([306]),westBack];
  const far=[[604,1789],[602,1792],[603,1794],[605],[601,1790]].map(([n,m],i)=>{
    const path=link(n),next=m?join(path,link(m,'20250108')):path;
    return trim(i===4?next:join(outgoing[i],next),-242.15,-25.62);
  });
  const westArm=[...far,trim(westBack,-226.45,-25.62),
    trim(link(1788,'20250108'),-242.15),
    ...[313,318,305,320,321,319].map(n=>trim(road([n]),-226.45))];
  // The next pair of transverse bands is followed by the opening
  // for a U-turn (A2 lane 91). The two 502s on its opposite side
  // retrace the same boundary. Keep one copy and the 505 end bar.
  for(const [first,second] of [[36,39],[37,38]]) {
    const a=hd.line(main(first)),b=hd.line(main(second));
    assert.equal(a.p.kind,'502');
    assert.equal(a.p.type,'212');
    assert.equal(b.p.kind,a.p.kind);
    assert.equal(b.p.type,a.p.type);
    assert.deepEqual(a.points.map(p=>p.slice(0,2)),b.points.map(p=>p.slice(0,2)).reverse());
  }
  const transverse=hd.line(main(40));
  assert.equal(transverse.p.kind,'505');
  assert.equal(transverse.p.type,'111');
  assert.equal(transverse.p.updatedate,'20230901');
  const endBar=[111,...transverse.points.flatMap(([x,z])=>[x,z])];
  const turn=hd.line('A223AB209222');
  assert.equal(+turn.p.laneno,91);
  const core=[
    ...outgoing.map(path=>trim(path,-25.62)),
    a.curve,b.curve,
    trim(east),trim([111,...back,...eastBack.slice(1)]),
    trim([212,...divider]),...[351,352,353,354,357,349,350,355,356,358].map(n=>trim(road([n]))),
    box(10.1),box(9.55),
    endBar,...[[29],[178],[36,37],[30],[42,43],[376,377],[387,386],[391,390],[393,394],
      [406,407],[419,418],[421,422],[423,424],[425,426],[997,998],[999]]
      .map(chain=>trim(road(chain),-Infinity,270.65))
  ];
  const southArm=[[6,7],[8,9],[61],[62,63],[65],[64]].map(q=>trim(road(q,true)));
  const continuation=[[3],[4,5],[10],[11,12],[57],[58],[59],[60],[66],[67],[68],[71]]
    .map(q=>trim(road(q,true)));
  const islands=tips.map(({profile},i)=>[i?14.3:-23.1,i?23.1:-14.3,profile]);
  // Tessellate along the full transverse seam. A single 32 m wide
  // span samples the crown every 8 m and buries the northern 501.
  const aprons=[
    [...world(-25.45,-15.65),...world(-25.45,16.35),.9],
    [...world(238.7,.9),...world(271.1,.9),5]
  ].map(a=>a.map(cm));
  return {bands:crossings(hd),bearing:[x0,z0,u,v],islands:islands.map(footprint),aprons,core,westArm,southArm,continuation};
}
