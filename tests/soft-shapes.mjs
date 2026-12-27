// The rounded shapes of walk-in halls: faces look outwards, chairs come from one stored shape, and a full hall stays cheap from afar.
import assert from 'node:assert/strict';
import * as T from 'three';
import { softShapes } from '../public/metro/soft-shapes.js';
import { furnish } from '../public/metro/rail-fittings.js';
import { railNetwork } from '../public/metro/intercity.js';
import { railLayout } from '../public/metro/rail-layout.js';

const material=new T.MeshBasicMaterial();
const shapes={
  box:s=>s.box(1,2,3,0,0,0,0xffffff,{r:.1,ry:.3,rx:.2}), 'sharp box':s=>s.box(1,1,1,0,0,0,0xffffff,{sharp:true}),
  turn:s=>s.turn([[0,0],[.4,0],[.4,1],[.2,1.3],[0,1.3]],0,0,0,0xffffff), tube:s=>s.tube([[0,0,0],[0,1,0],[1,1.5,0],[1,1.5,2]],.05,0xffffff),
  sheet:s=>s.sheet([[.5,.4],[.3,.4],[.1,.5],[.05,.9]],.5,.03,0,0,0,0xffffff,{across:4,dish:.01}), leaf:s=>s.leaf([[0,0,0],[0,.5,.1],[0,.8,.4]],.05,0xffffff),
  shade:s=>s.shade(1,2,0,0,0,0xffffff), plane:s=>s.plane(1,1,0,0,0,0xffffff,{ry:1})
};
for(const [name,draw] of Object.entries(shapes)) {
  const s=softShapes(T); draw(s);
  const {geometry:{index,attributes:{position,normal}}}=s.build(material,new T.Group()), v=[0,1,2].map(()=>new T.Vector3()), n=new T.Vector3(), q=new T.Vector3();
  assert.ok([...position.array].every(Number.isFinite),name+' points');
  for(let i=0;i<index.count;i+=3) {
    n.set(0,0,0);
    for(let k=0;k<3;k++) { v[k].fromBufferAttribute(position,index.getX(i+k)); n.add(q.fromBufferAttribute(normal,index.getX(i+k))); }
    const face=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
    assert.ok(face.length()<1e-9 || face.dot(n)>0,name+' face '+i/3+' looks inwards');
  }
}
// Near, far and behind the camera.
const s=softShapes(T,{near:5}), room=new T.Group();
s.object(0,0); s.box(1,1,1,0,0,0,0xffffff,{far:false}); s.box(1,1,1,0,0,0,0xffffff,{sharp:true,only:'far'});
for(const x of [0,20]) { s.place(x,0,0); s.stamp('cube',q=>q.box(1,1,1,0,0,0,0xffffff,{sharp:true}),0,0,2); }
s.build(material,room);
s.aim(0,1,0,0,true); assert.equal(s.triangles,44+12,'near'); assert.equal(room.getObjectByName('cube').count,1,'one stamp near');
s.aim(0,12,0,0,true); assert.equal(s.triangles,12,'far'); assert.equal(room.getObjectByName('cube').visible,false);
s.aim(0,12,0,1,true); assert.equal(s.triangles,0,'behind the camera'); s.aim(0,12,0,-1,true); assert.equal(s.triangles,12,'in front of it');

// The furniture of all 63 mainline halls from the street doors, from all over the hall, and in memory.
const {stations}=railNetwork({lat:37.5665,lon:126.978,kx:88000,kz:111000});
let doors=0,most=0,points=0;
for(const station of stations) {
  const {plan}=station.hub, half=plan?plan.width/2:40, span=plan?plan.depth:30;
  const layout=railLayout(station,{half,mouths:(plan?plan.doors:[0,-10,10,-20,20]).map(x=>({x}))},span,0), soft=softShapes(T), root=new T.Group();
  furnish({T,layout,sheet:{add(){}},shell:[],soft,floor:0xc9c7c0,lights:[],panes:[],H:0,hall:0,back:span,half,height:plan?.height??15.6,accent:0x164d83,wood:plan?.ceiling==='timber',station});
  const mesh=soft.build(material,root);
  assert.ok([...mesh.geometry.attributes.position.array].every(Number.isFinite),station.name+' points');
  soft.aim(0,1.5,0,1,true); doors=Math.max(doors,soft.triangles);
  for(let v=1.5;v<span-3;v+=4.5) for(let x=2-half;x<half;x+=6) for(const [dx,dz] of [[0,1],[1,0],[-1,0],[0,-1]]) { soft.aim(x,v,dx,dz,true); most=Math.max(most,soft.triangles); }
  points=Math.max(points,mesh.geometry.attributes.position.count);
}
assert.ok(doors<36e3,'triangles seen from the doors '+doors);
assert.ok(most<55e3,'most triangles anywhere '+most);
assert.ok(points<9e4,'stored points '+points);
console.log('soft-shapes: '+stations.length+' halls, '+Math.round(doors)+' triangles from the doors, at most '+Math.round(most)+', '+points+' points');
