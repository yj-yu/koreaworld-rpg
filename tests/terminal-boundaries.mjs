// Check the high edge of the bus apron on a flat overview and the four
// inner supports of the covered ferry links. No model or network requests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import '../scripts/lib/world-static.mjs';
import {ChunkCollider} from '../src/streamer.js';
import {createWalking} from '../src/walking.js';

const bus='terminal-gangneung', ferry='ferry-yeosu-coastal';
const pack=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
pack.meta=pack.meta.filter(m=>m.id===bus || m.id===ferry);
globalThis.fetch=async url=>{
  assert.equal(url,'data/landmarks-meta.json');
  return Response.json(pack);
};
globalThis.document={createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider(), heightAt=(x,z)=>z<0 ? 36.4 : 2.6;
const lm=createLandmarkManager({coll,scene:new Scene(),heightAt,hasTerrainAt:()=>true});
const station=lm.get(bus), quay=lm.get(ferry);
for(const site of [station,quay]) {
  site.nearPromise=Promise.resolve();
  lm.update(site,null,0,true);
}
assert.ok(JSON.stringify(station.coll).length<1500,'bus terminal collision must stay inline');
assert.ok(Math.abs(station.y-36.4)<.001 && Math.abs(quay.y-2.558099)<.001,'flat overview');
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
let walls=0, paths=0;
function check(site,u,v,du,dv,distance,blocked,bike){
  const {x,z,ry}=site, c=Math.cos(ry),s=Math.sin(ry);
  const pos=new Vector3(x+c*u+s*v,0,z+c*v-s*u);
  pos.y=floor(pos.x,pos.z);
  const start=pos.clone(), heading=Math.atan2(-du,-dv)+ry;
  const st={pos,bike,vy:0,camYaw:heading,yaw:heading,mode:'walk',walkPhase:0,onGround:true};
  const keys=new Set(['KeyW','ShiftLeft']), person=new Group();
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  const noop=()=>{}, {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const dt=.05, speed=bike?10.5:5;
  let along=0,contact;
  for(let i=0;i<(distance+2)/speed/dt+12;i++) {
    const y=pos.y;
    updateWalk(blocked?dt:Math.min(dt,(distance-along)/speed));
    const a=c*(pos.x-start.x)-s*(pos.z-start.z), b=s*(pos.x-start.x)+c*(pos.z-start.z);
    along=du*a+dv*b;
    // A long push can slide around a narrow post. Record the first
    // contact and check the rider stays clear for the rest of the pass.
    if(blocked && along>=distance-.39 && contact==null)contact=along;
    const drift=Math.abs(dv*a-du*b);
    if(blocked && site===quay)assert.ok(Math.hypot(distance+.11-along,drift)>.435,'inside a support');
    else assert.ok(drift<.05,'lateral shove '+[u,v,drift]);
    assert.ok(Math.abs(y-pos.y)<.21 && st.onGround,'step '+[site.id,u,v,along,pos.y-y]);
    if(!blocked && along>=distance-.001)break;
  }
  const travel=blocked && site===quay?contact:along;
  assert.ok(Math.abs(travel-(blocked?distance-.36:distance))<.035,
    'edge or passage '+[site.id,u,v,du,dv,bike,distance,travel]);
  if(blocked)walls++;else paths++;
}
for(const bike of [false,true]) {
  for(const v of [-1.7,-18.9,-20,-21.6])check(station,94,v,-1,0,2,true,bike);
  for(const u of [58,66,74,80,90])check(station,u,-24.26,0,1,2,true,bike);
  // Cross each of the new stops while already on the deck. Keep the
  // whole service aisle, the taper and the route from the street open.
  check(station,91.5,-1.7,-1,0,72,false,bike);
  check(station,57,-22.21,1,0,34.75,false,bike);
  check(station,91.82,-21.92,0,1,19,false,bike);
  check(station,-.6,48,0,-1,29,false,bike);
  for(const x of [-13.48,-7.72,12.12,17.88])for(const side of [-1,1])
    check(quay,x-1.31*side,-15.10,side,0,1.20,true,bike);
  for(const x of [3.7,18.633333])check(quay,x,24.7,0,-1,10.8,false,bike);
  check(quay,-20,-16.45,1,0,40,false,bike);
  for(const x of [-10.6,14.06])check(quay,x,-29.3,0,1,15.4,false,bike);
}
for(const [site,n] of [[station,3],[quay,4]])
  for(let i=site.coll.length-n;i<site.coll.length;i++)
    assert.ok(site.viewColl.includes(i),'camera wall '+[site.id,i]);
lm.dispose();
console.log('Terminal boundaries',walls,'stops',paths,'open routes');
