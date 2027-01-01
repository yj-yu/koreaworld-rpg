// Yeouinaru, at the river end of Yeoui-dong-ro. The paired 501s run
// off-centre on a 3+1 road. Stations increase to the southeast.
// All links in this block belong to the same November 2023 survey.
import assert from 'node:assert/strict';
import {paintKey} from '../../public/traffic-ext/paint-key.js';
import {survey} from './median-sections.mjs';
import {lanePaths,trimStroke} from './street-sections.mjs';

const x0=-4011.5,z0=4397.2,u=1/Math.hypot(1,.96),v=.96*u;
const {round,abs}=Math,cm=x=>round(x*100)/100;
const local=([x,z,h])=>[(x-x0)*u+(z-z0)*v,(z-z0)*u-(x-x0)*v,h];
const world=(s,t)=>[x0+s*u-t*v,z0+s*v+t*u];
const knot=(s,t)=>world(s,t).map(x=>round(x*10)/10);
const main=p=>local(p)[0],south=p=>local(p)[1];
const seam=36;
const date='20231120',b2=n=>'B223BG0'+n;

// Sample both kerbs and the nearest through lanes on a normal to
// the paired 501s. Do not count the bus bay as a fourth inbound lane.
function section(hd,s,ids) {
  function at(id) {
    const {p,points}=hd.line(id);
    assert.equal(p.updatedate,date);
    for(let i=1;i<points.length;i++) {
      const [a,t,h]=local(points[i-1]),[b,T,H]=local(points[i]);
      if((a-s)*(b-s)>0 || a===b)continue;
      const f=(s-a)/(b-a);
      return [t+(T-t)*f,h+(H-h)*f];
    }
    assert.fail('Missing normal at '+s+' in '+id);
  }
  const [[l],[a,h],[b,H],[r]]=ids.map(i=>at(b2(i)));
  const lanes=(s>0?[16119,16121,16120,16558]:[16123,16118,16117,16557])
    .map(i=>at('A223BG0'+i));
  const [left,middle,inner,right]=lanes.map(p=>p[0]);
  assert.ok(l<left && left<middle && middle<inner && inner<a && a<b && b<right && right<r);
  assert.ok(b-a>.2 && b-a<.5 && r-l>12 && r-l<13.2);
  for(const [,y] of lanes)assert.ok(abs(y-h)<.4 && abs(y-H)<.4);
  return (l+r)/2;
}

export function yeouinaru({root,tile,set,map,changed}) {
  const hd=survey(-4014,4400,344,root,'A2,B2,B3');
  const west=section(hd,-45,[16062,17752,16051,16503]);
  const east=section(hd,40,[16408,16412,16415,16500]);
  assert.ok(abs(west-east)<.2);
  const r=tile(-9,8).roads,e=tile(-8,9).roads;
  // Put both bands of the east crossing in the same tile as the
  // junction. Keep its graph vertex and all three approach IDs.
  const node=knot(1,(west+east)/2),join=knot(seam,east),tip=knot(.36,17.7);
  set(r[59],13.2,[...join,...node,...knot(-18,west),...knot(-78,west),...knot(-157,-4.24),
    ...knot(-204,-3.79),-4173.8,4237.8],3664209243,2);
  set(e[2],13.2,[-3770.1,4625.5,...knot(311,-4.25),...knot(118,east),...join],3180876942,2);
  const graph=map.mapRoads[10339];
  assert.deepEqual(graph.slice(0,4),[2,14,-3770,4626]);
  assert.equal(map.mapOW[10339],'0');
  assert.ok([[-4014,4400],node.map(round)].some(([x,z])=>x===graph.at(-2) && z===graph.at(-1)));
  map.mapRoads[10339]=[2,14,...e[2].pts.map(round),...node.map(round)];
  map.mapW[10339]=13.2;
  changed.push(10339);
  // The south arm flares to two 20.6 and 21.4 m B3 bands. Carry
  // both outer stripes onto that flare, then return to the four-lane
  // width before the next B3 crossing. No cap on the through pavement.
  set(r[105],21.8,[...node,...knot(.8,8.8),...tip],56718745,3);
  set(r[56],14.5,[...tip,...knot(-5.15,55.91),...knot(-6,71.33),...knot(-9.05,92.2),
    ...knot(-15.93,121.13),-4144.1,4502.9],2267948328,3);
  const slip=r[109],next=[...tip,-4015.9,4419.5,-4014.2,4421];
  assert.equal(slip.flags,2);
  const key=p=>paintKey(4,7.2,2,p);
  assert.ok([123824331,key(next)].includes(paintKey(slip.c,slip.w,slip.flags,slip.pts)));
  slip.pts=next;

  function lines(chains,axis=main) {
    const section=points=>points.map(point=>{
      const [s,t,h]=local(point);
      return axis===south?[s,t,h]:[-t,s,h];
    });
    return lanePaths(hd,chains.map(q=>q.map(b2)),{date,dateFor:()=>date,section,laneLimit:()=>2.2});
  }
  const incoming=lines([[16051],[17752,17756,16052],[17753,17757,16060],[17754,17758,16061]]);
  const through=lines([[16412,16413],[16415],[16410],[16411],[16406],[16407]]);
  const entry=lines([[18133],[18134,16116],[18131],[18132],[18136],[18137],
    [18144],[18145],[18143],[18142],[18160],[18376],[18161],[18162]],south);

  const bands=[16344,16345,17736,17737].map(n=>{
    const {p,points}=hd.line('B323BG0'+n);
    assert.equal(p.kind,'5321');
    assert.equal(p.updatedate,date);
    const [q]=points;
    assert.deepEqual(q[0],q.at(-1));
    assert.ok(q.length>=5);
    let area=0,x=0,z=0;
    for(let i=1;i<q.length;i++) {
      const [a,b]=local(q[i-1]),[A,B]=local(q[i]),d=a*B-A*b;
      area+=d;x+=(a+A)*d;z+=(b+B)*d;
    }
    assert.ok(abs(area)>30);
    return world(x/(3*area),z/(3*area)).map(cm);
  });
  return {
    bearing:[x0,z0,u,v],bands,
    west:[...incoming.map(p=>trimStroke(main,p,-226.9)),
      ...through.filter(p=>p[0]!==212).map(p=>trimStroke(main,p,0,seam))],
    east:through.map(p=>trimStroke(main,p,seam)),
    south:entry.map(p=>trimStroke(south,p,17.66,166.5))
  };
}
