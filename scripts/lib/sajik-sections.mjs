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
      assert.equal(p.kind,id===690?'502':'501');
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
  const forward=offset(west,6),back=offset(west,-6.7);
  const A=offset([mid(-509.4,495,178)],6),B=offset([mid(-507.3,495,178)],-6.2);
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
  fit(w[184],688143385,5.2,[...row(6,7),...row(8,10),...C]);
  fit(s[22],2628227948,18.9,[...H,-486.4,-1118]);
  fit(s[23],3849323484,19.4,[...G,-477.4,-1068,-479.1,-1081,...H]);
  // Carry the whole west crossing on the junction tile. Ending a
  // ribbon inside one stripe makes the adjacent worker paint half twice.
  fit(w[189],1882016645,16.8,[...A,...D]);
  fit(s[25],2336349396,16.8,[...D,...F]);
  fit(s[27],3796726407,13.2,[...G,-486.5,-1055.3,...E]);
  fit(w[190],762681704,13.2,[...E,...B]);
  fit(w[191],2587072475,7,[...A,-503.1,-1044.9,-500.7,-1044.3]);
  fit(s[28],4003263921,7,[-500.7,-1044.3,-498.7,-1045.9,-498.1,-1048.8,-498.1,-1052.7,-499.3,-1055]);
  fit(w[192],4223600935,7,[-499.3,-1055,-501.3,-1056.5,...B]);
  fit(w[193],2487849785,14,[...B,...C]);
  fit(w[166],1972522758,13.2,[...Array.from(w[166].pts.slice(0,12),dm),
    -701.8,-1053.8,-690,-1053.7,-674.9,-1053.9,-671,-1054.1,...forward,...A]);
  fit(w[170],2444951507,14.6,[...offset([...west].reverse(),-6.7),-673.8,-1068.9]);
  fit(w[167],3191047475,5.2,[-671,-1054.1,-671,-1050.4,-672.2,-1021.2,-673.6,-987.8]);
  fit(w[168],2760262284,2.6,[...forward.slice(2,4),-605.1,-1050,-607,-1017.6,-619,-1016.7,-618.3,-992.4]);
  fit(s[32],1592311757,11.8,[-328.7,-1032.6,...offset([...east].reverse(),-5.25),
    -442.5,-1045.8,-449.9,-1048,...G]);
  fit(s[33],2295253375,15.4,[...F,-452,-1032.1,-439,-1031.3,...offset(east,7.05),-327.2,-1017.7]);
  assert.ok(s[32].pts.some((x,i,a)=>x===-398.9 && a[i+1]===-1038.5));
  assert.ok(hypot(s[0].pts[0]+469.4,s[0].pts[1]+1022.7)<.01);
  for(const [i,...roads] of [[356,w[166]],[357,w[170]],[358,s[16],w[184]],
    [362,w[189],s[25]],[363,s[27],w[190]],[364,w[191],s[28],w[192]],
    [365,w[193]],[366,s[32]],[367,s[33]]])graph(i,roads);
  for(const [i,r] of [[360,s[22]],[361,s[23]]]) {
    assert.equal(map.mapOW[i],'0');
    assert.deepEqual(map.mapRoads[i].slice(0,2),[1,18]);
    map.mapRoads[i]=[1,18,...r.pts.map(round)];
    map.mapW[i]=r.w;
    changed.push(i);
  }
}
