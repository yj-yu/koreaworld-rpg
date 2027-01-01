// Gyeongbokgung Station, Sajik-ro. Take both pavement axes from the
// same 501 section, or from the centre of a designated 502 opening.
// Widths and tapers between surveyed sections are fitted estimates.
import assert from 'node:assert/strict';
import {paintKey} from '../../public/traffic-ext/paint-key.js';
import {survey} from './median-sections.mjs';

const {abs,round,hypot}=Math,dm=x=>round(10*x)/10;
export function sajik({root,tile,map,changed,graph,join}) {
  const hd=survey(-518,-1050,230,root);
  const traced=new Map();
  function cut(x,id) {
    if(!traced.has(id)) {
      const {points,p}=hd.line('B221AG06'+String(id).padStart(4,'0'));
      assert.equal(p.kind,id===690 || id===692?'502':'501');
      traced.set(id,points);
    }
    const q=traced.get(id);
    for(let i=1;i<q.length;i++) {
      const [a,b,h]=q[i-1],[c,d,k]=q[i];
      if(a===c || (a-x)*(c-x)>0)continue;
      const t=(x-a)/(c-a);
      return [b+t*(d-b),h+t*(k-h)];
    }
    assert.fail('No B2 section at '+x);
  }
  function mid(x,left,right) {
    const [a,h]=cut(x,left),[b,y]=cut(x,right);
    assert.ok(a<=b && b-a<.9 && abs(y-h)<.45,'Divided carriageway at '+x);
    return [x,(a+b)/2];
  }
  const west=[mid(-646.2,609,571),mid(-605.1,504,571),mid(-580.2,504,572),
    [-555.2,-1056.1],[-536,cut(-536,690)[0]]];
  const east=[mid(-428,852,358),mid(-412,852,358),mid(-398.9,852,358),
    // Interpolate only the axis under the double B3 crossing.
    [-383.5,-1031.4],mid(-367.5,73,18),mid(-350,73,18)];
  const offset=(rows,d)=>rows.flatMap(([x,z])=>[x,dm(z+d)]);
  // The opposing ribbons overlap slightly to keep both edges under
  // the centre stripe even on a bend. Keep the outer kerbs separate.
  const forward=offset(west,7.9),back=offset(west,-7.2);
  const A=offset([mid(-509.4,495,178)],7.9),B=offset([mid(-507.3,495,178)],-6.2);
  const C=back.slice(-2),D=[-499.7,-1042],E=[-498.5,-1056.5];
  const F=[-470.4,-1033.1],G=[-475.5,-1054.5],H=[-481.1,-1095.9];
  const s=tile(-1,-3).roads,w=tile(-2,-3).roads;
  function fit(r,key,width,pts) {
    const {c,flags}=r;
    const original=paintKey(c,r.w,flags,r.pts);
    assert.ok(original===key || original===paintKey(c,width,flags,pts),'Sajik-ro changed '+key);
    r.w=width;
    r.pts=pts;
    return r;
  }
  // A2 067 follows a single slip lane. Do not widen it to the full
  // width of the westbound arterial. Join at its actual tangent.
  const {points:slip,p}=hd.line('A2241C500067');
  assert.equal(+p.laneno,1);
  assert.equal(slip.length,10);
  const row=(i,j)=>slip.slice(i,j).flatMap(([x,z])=>[dm(x),dm(z)]);
  fit(s[0],4054868815,10.5,[...join,...F]);
  fit(s[24],3602874645,8,[...F,...G]);
  fit(s[16],3352589991,5.2,[...H,-488.2,-1087.3,...row(2,7)]);
  fit(w[184],3953398657,5.2,[...row(6,7),...row(8,10),...C]);
  fit(s[22],2628227948,18.9,[...H,-486.4,-1118]);
  fit(s[23],3849323484,19.4,[...G,-477.4,-1068,-479.1,-1081,...H]);
  // Carry the whole west crossing on the junction tile. Ending a
  // ribbon inside one stripe makes the adjacent worker paint half twice.
  fit(w[189],4172459043,16.8,[...A,...D]);
  fit(s[25],2336349396,16.8,[...D,...F]);
  fit(s[27],3796726407,13.2,[...G,-486.5,-1055.3,...E]);
  fit(w[190],762681704,13.2,[...E,...B]);
  // The westbound return crosses the B2 502 opening, well before
  // the stop bar and the 501 pair. It runs entirely on the through
  // pavement. A third strip would cut the white dashes as a junction.
  const turn=hd.lanes(['A221AG060300'],1);
  assert.equal(turn.length,12);
  const part=(i,j)=>turn.slice(i,j).flatMap(([x,z])=>[dm(x),dm(z)]);
  const {points:gap,p:mark}=hd.line('B221AG060692');
  assert.equal(mark.kind,'502');
  assert.ok(turn.slice(2,-2).every(([x])=>x>gap[0][0] && x<gap.at(-1)[0]));
  const key=r=>paintKey(r.c,r.w,r.flags,r.pts);
  const old=[w[191],s[28],w[192]].map(key);
  if(old[0]!==paintKey(1,14,2,[...B,...C])) {
    assert.ok([[2587072475,4003263921,4223600935],
      [2910054512,583774355,3276420808],
      [446407680,583774355,3276420808]].some(keys=>keys.every((v,i)=>v===old[i])),
      'Unexpected Sajik-ro turn geometry');
    w.splice(191,2);
    s.splice(28,1);
  }
  fit(w[191],1725440043,14,[...B,...C]);
  // The two 501s are several metres apart west of lane 91. Carry
  // three eastbound lanes to the fork, and widen after the taper to
  // five lanes. Preserve the traffic graph id and both side streets.
  const lane=(x,d=5.9)=>[x,dm(cut(x,174)[0]+d)];
  const arm=[-671,-1054.1];
  fit(w[166],1601303514,13.2,[-802.9,-1007.2,-770.3,-1035.2,-762.5,-1040.9,
    ...lane(-759),...lane(-745.9),...lane(-727.4),...lane(-712.2),...lane(-701.8),
    ...lane(-690,5),...lane(-680.8,4.4),-674.9,-1053.9,...arm,...forward.slice(0,2)]);
  const wide=[...forward,...A];
  if(w.length===196)w.push({c:1,w:16.8,flags:2,pts:wide});
  assert.equal(w.length,197);
  fit(w[196],paintKey(1,16.8,2,wide),16.8,wide);
  fit(w[38],18262390,14,Array.from(w[38].pts,dm));
  fit(w[170],2404324840,14.8,[...offset([...west].reverse(),-7.2),-673.8,-1068.9]);
  fit(w[167],3191047475,5.2,[...arm,-671,-1050.4,-672.2,-1021.2,-673.6,-987.8]);
  fit(w[168],1495685836,2.6,[...forward.slice(2,4),-607,-1017.6,-619,-1016.7,-618.3,-992.4]);
  fit(s[31],1592311757,11.8,[-328.7,-1032.6,...offset([...east].reverse(),-5.25),
    -442.5,-1045.8,-449.9,-1048,...G]);
  fit(s[32],2295253375,15.4,[...F,-452,-1032.1,-439,-1031.3,...offset(east,7.05),-327.2,-1017.7]);
  assert.ok(s[31].pts.some((x,i,a)=>x===-398.9 && a[i+1]===-1038.5));
  assert.ok(hypot(s[0].pts[0]+469.4,s[0].pts[1]+1022.7)<.01);
  for(const [i,...roads] of [[302,w[38]],[356,w[166],w[196]],[357,w[170]],[358,s[16],w[184]],
    [362,w[189],s[25]],[363,s[27],w[190]],
    [365,w[191]],[366,s[31]],[367,s[32]]])graph(i,roads);
  // Move the graph split only. The two through pavements already
  // cover the full return. Their axes lie within 7 m of its endpoints.
  const x=dm(turn[0][0]),X=dm(turn.at(-1)[0]);
  const entry=[round(x),round(cut(x,690)[0]+7.9)];
  const exit=[round(X),round(cut(X,692)[0]-6.2)];
  const roads=map.mapRoads;
  roads[356].splice(-2,2,...entry);
  roads[362].splice(2,0,...entry);
  roads[363].push(...exit);
  roads[365].splice(2,2,...exit);
  // The first 4 m set the left-turn tangent. A shorter chord looks
  // straight to lane selection. Skip the penultimate sample sharing
  // the exit's 4 m graph cell so the tight arc reaches its last point.
  assert.equal(map.mapOW[364],'1');
  assert.deepEqual(roads[364].slice(0,2),[1,18]);
  roads[364]=[1,18,...part(0,1),...part(3,10),...part(11,12)];
  // The 3.8 m lane width is an estimate. A2 300 meets 295,
  // the third lane from the median, on the westbound road.
  const target=hd.lanes(['A221AG060295'],3);
  assert.ok(hypot(...turn.at(-1).map((v,i)=>v-target[0][i]))<.1);
  map.mapW[364]=3.8;
  changed.push(364);
  (map.laneBounds??={})[364]=[1.9,1.9,1];
  (map.laneRoutes??={})[364]=[[365,2]];
  for(const [i,r] of [[360,s[22]],[361,s[23]]]) {
    assert.equal(map.mapOW[i],'0');
    assert.deepEqual(map.mapRoads[i].slice(0,2),[1,18]);
    map.mapRoads[i]=[1,18,...r.pts.map(round)];
    map.mapW[i]=r.w;
    changed.push(i);
  }
}
