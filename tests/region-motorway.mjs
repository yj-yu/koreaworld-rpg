import assert from 'node:assert/strict';
import {accessPaths} from '../scripts/lib/access-paths.mjs';
import {surfaceGrid} from '../scripts/lib/road-surfaces.mjs';
import {fillet} from '../scripts/lib/curve-approaches.mjs';
import {fitBoundary,supported} from '../scripts/lib/seoul-boundary.mjs';
import {segmentGrid} from '../scripts/lib/road-reference.mjs';
import {easeEnd,carriagewayParts} from '../scripts/lib/motorways.mjs';
import {paintGraph} from '../scripts/lib/paint-paths.mjs';
import {paintKey} from '../public/traffic-ext/paint-key.js';
import {setPaint,deckPaint} from '../public/structs/road-paint.js';
import {regionalWays} from '../public/traffic-ext/regional.js';
import {buildRoadGraph,turnOf} from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

{
  const outside=(x,z)=>x>=0 && z>=0;
  assert.deepEqual(carriagewayParts(-12,4,25,4,outside),[[0,4,25,4]]);
  assert.deepEqual(carriagewayParts(18,10,-18,-10,outside),[[18,10,0,0]]);
  assert.deepEqual(carriagewayParts(498,2,503,3,outside),[[498,2,503,3]]);
  const end={x:0,z:10,tx:0,tz:0,u:1,v:0,c:2,e:1,one:true,w10:78};
  const ref={id:23,cls:3,one:1,pts:[-10,9,10,9,30,9,54,9],ids:[1,2,3,4]};
  const ground={c:2,w10:78,fl:2,pts:[34,9,90,9]};
  const roads=[ground,{...ground,pts:[30,10,0,10]},{...ground,fl:1,pts:[-10,10,21,10]},
    {...ground,fl:64,pts:[0,8,20,8]}];
  const g=segmentGrid();
  for(const r of roads)g.add(r);
  assert.equal(supported(end,g),false,'no reverse lane, overpass or tunnel shortcut');
  const tiles=new Map([['0,0',{tx:0,tz:0,roads}]]);
  assert.equal(fitBoundary(tiles,[end],[ref],outside).ground,1);
  const r=roads.at(-1);
  assert.equal(r.fl,2);
  assert.deepEqual(r.pts.slice(0,2),[0,10]);
  const i=ground.pts.indexOf(r.pts.at(-2));
  assert.ok(i>=0 && ground.pts[i+1]===r.pts.at(-1),'contact also splits the receiving segment');
  g.add(r);
  assert.ok(supported(end,g));
  assert.equal(fitBoundary(tiles,[end],[ref],outside).metres,0);
  assert.ok(!supported({...end,u:-1,x:120},g));
}
const polygon=(x,z,X,Z)=>[x,z,X,z,X,Z,x,Z,x,z];
{
  const g=surfaceGrid();
  g.include(0,0,50);
  g.add([polygon(-50,-15,50,15),polygon(-3,-5,3,5)]);
  assert.deepEqual(g.sections(0,0,1,0),[[-15,-5],[5,15]]);
  const h={x:0,z:0,ax:-1,az:0,bx:Math.cos(.16),bz:Math.sin(.16),dot:Math.cos(.16),reach:18};
  assert.equal(fillet(h,g,12),undefined,'a traffic island vetoes a curve');
  g.add([polygon(-10,-6,10,6)]);
  const c=fillet(h,g,12);
  assert.ok(c.after<c.before/2 && c.p.length>6);
  assert.deepEqual(g.sections(0,0,1,0),[[-15,15]]);
  const path=[0,0,10,0,20,0,40,0];
  const eased=easeEnd(path,0,0,6);
  assert.ok(eased[3]>0 && eased[3]<6 && eased[5]<eased[3]);
  assert.deepEqual(eased.slice(-2),[40,0]);
  assert.equal(easeEnd([0,0,10,0],0,16,0),undefined,'no inverted access edge');
}
{
  const pin=new Map([[1,{incoming:1,open:true}],[5,{outgoing:1,open:true}]]);
  const a={ids:[1,2,3],one:true,pts:[0,0,20,1,50,0]},b={ids:[3,4,5],one:true,pts:[50,0,70,10,100,0]};
  const paths=ways=>accessPaths(ways,pin).ways;
  assert.equal(paths([a,b]).length,2);
  assert.equal(paths([a,{...b,ids:[7,4,5]}]).length,0,'coincident, separate nodes');
  assert.equal(paths([a,{...b,ids:[5,4,3],pts:[100,0,70,10,50,0]}]).length,0,'against traffic');
}
{
  const graph=paintGraph(),a=[10,20,107,20],b=[107,20,210,20];
  const route=(pts,c,w)=>({pts,c,w,flags:50});
  graph.add({tx:0,tz:0,roads:[route(a,0,7.8),route(b,0,7.8),route([107,20,205,48],1,5.4)]},false);
  const {out,stats}=graph.bake(),m=out.get('0,0');
  assert.equal(stats.continuity.exits,1);
  assert.equal((m.get(paintKey(0,7.8,50,b))[0]-m.get(paintKey(0,7.8,50,a))[0])&4095,512);
}

const trunk={c:1,w:26,f:0,o:0,pts:[[1000,1000],[1100,1000],[1140,1000],[1240,1000]]};
const enter={c:1,w:5.4,f:50,o:1,pts:[[1200,970],[1100,1000]]};
const exit={c:1,w:5.4,f:50,o:1,pts:[[1140,1000],[1240,1035]]};
const city=ways=>{
  const [R,O]=regionalWays(ways);
  return buildRoadGraph(R,null,null,O,null,{arms:1});
};
for(const deck of [false,true]) {
  const graph=paintGraph(),flags=deck?51:50;
  const a=[1000,1000,1101,1000],b=[1101,1000,1200,1000],q=[1200,1000,1300,1000];
  graph.add({tx:2,tz:2,roads:[
    {pts:a,c:0,w:7.8,flags:50},{pts:b,c:0,w:11.2,flags},{pts:q,c:0,w:7.8,flags:50},
    {pts:[1200,1000,1260,1018],c:1,w:5.4,flags:50}
  ]},false);
  const {out,stats}=graph.bake(),m=out.get('2,2');
  assert.equal(stats.continuity.tapers,2);
  const phase=m.get(paintKey(0,11.2,flags,b))[0];
  assert.equal(phase>>12,5,'one lane at either end');
  assert.equal((phase-m.get(paintKey(0,7.8,50,a))[0])&4095,5*512);
  assert.equal((m.get(paintKey(0,7.8,50,q))[0]-phase)&4095,3*512);
  const r={c:0,w:11.2,o:1,f:flags,bridge:deck,pts:[[1101,1000],[1200,1000]]};
  const P=Array.from({length:34},(_,i)=>[1101+3*i,1000]);
  if(deck) { deckPaint(r,P,m); r.pts=P; r.ys=P.map(()=>22); }
  else assert.equal(setPaint(P,P,r,m),0,'never use taper bits as survey count');
  const {edges}=city([structuredClone(r)]);
  const e=edges[0];
  assert.equal(e.krLanes,3);
  assert.equal(e.clA.length,P.length);
  for(let i=0;i<P.length;i++) {
    const [,scale,detail]=P[i].n;
    assert.ok(Math.abs(r.w*scale-e.clA[i]*2)<.001,'pavement and traffic must taper together');
    assert.ok(Math.abs((detail-.375)*64-r.w*(1-scale))<.001,'shader width agrees');
  }
  assert.ok(Math.abs(e.clA[0]-3.9)<.001 && Math.abs(e.clA.at(-1)-3.9)<.001);
  assert.ok(e.clA[16]>5.58);
}
for(const all of [[trunk,enter,exit],[exit,enter,trunk]]) {
  const {edges,nodes}=city(all);
  const off=edges.find(e=>e.krExit),on=edges.find(e=>e.krMerge);
  assert.ok(off && on);
  assert.equal(turnOf(off,off.krExit),2);
  assert.equal(turnOf(on,on.krMerge),2);
  assert.equal(nodes[on.v][3].length,1);
  assert.equal(nodes[off.v][3].length,2);
  assert.ok(edges.filter(e=>e.v===off.v).every(e=>e.dx1>.95),'no exit across oncoming traffic');
  assert.ok(on.krMerge.dx0<-.95 && on.dx1<-.95,'must enter westbound');
  assert.ok(on.pts.at(-1)<991 && off.krExit.pts[1]>1009,'both meet the outside lane');
  assert.ok(edges.filter(e=>e.c===1).every(e=>e.el<0),'no traffic light at an isolated slip');
}
{
  const main={c:0,w:11.2,f:50,o:1,pts:[[1010,1100],[1250,1100]]};
  const upper={c:1,w:5.4,f:51,o:1,bridge:true,ys:[15,16,15],
    pts:[[1150,1000],[1150,1100],[1150,1200]]};
  const nearby={...main,pts:[[1010,1104],[1250,1104]]};
  const {nodes,edges}=city([main,upper,nearby]);
  assert.equal(edges.length,3,'crossing decks and adjacent lanes keep their own edges');
  assert.equal(nodes.length,6);
}
console.log('[PASS] regional footprints, access nodes, carriageway dashes and legal ramp directions');
