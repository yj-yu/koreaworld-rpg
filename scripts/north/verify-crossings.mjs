// Use the live road mesh and swim transition at both ends of each bridge.
// Test both directions at walking and running speeds.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWalking } from '../../src/walking.js';
import { createSwim } from '../../public/swim/swim.js';
import { streetSampler } from './street-sampler.mjs';

export async function checkCrossings(w,manifest,land,site,world,boxes,positions){
  const mansu=site.key==='mansuBridge';
  const wide=site.key==='okryuSpan', river=wide||site.key==='taedongSpan';
  const length=wide?364.57:315.72, joint=wide?[-54.033,1.968]:[-69.148,-1.377];
  const axis=river?[[-length-6,0],joint,[length+6,0]]:mansu?[[-76,0],[0,0],[76,0]]:[[59.264,42.343],[135.316,8.484],[186.381,-11.834],[205.482,-18.876],
    [341.329,-69.163],[348.16,-71.82]];
  const path=axis.map(([u,v])=>world(site,u,v));
  const samples=[];
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[a,b]=path[i];
    for(let j=0;j<=16;j++)samples.push([x+(a-x)*j/16,z+(b-z)*j/16]);
  }
  const roads=[];
  const sampler=await streetSampler(w,manifest,samples,land,river?m=>roads.push(m):null);
  const {collider,heightAt,surfaceAt,coverAt}=sampler;
  collider.addExtra(boxes);
  if(river)underpasses(site,world,sampler,roads,positions);
  if(mansu)for(const side of [-1,1])for(let x=-65;x<=65;x++){
    const [a,b]=world(site,x,14.23*side),[u,v]=world(site,x,12.35*side);
    const y=surfaceAt(u,v);
    assert.ok(collider.push({x:a,z:b},.35,y+.5),'Missing railing '+[x,side]);
    const [cx,cz]=world(site,x,0);
    const delta=y-surfaceAt(cx,cz);
    // Only at the west joint can the worker extend the raised kerb
    // onto the first two metres of the deck. It must be one step up.
    if(x<=-64 && side<0){
      assert.ok(Math.abs(y-collider.sidewalkAt(u,v))<.005 && delta>=0 && delta<.235,
        'Disconnected west kerb '+[x,side,y,delta]);
    }else assert.ok(Math.abs(delta)<.04,'Split deck '+[x,side,y,delta]);
  }
  // Stay on the paths between the external rails and the inner steelwork.
  if(river)for(const side of [-1,1])for(let x=-length+.8;x<length-.5;x+=.5){
    const offset=joint[1]*(x<joint[0]?(x+length)/(joint[0]+length):(length-x)/(length-joint[0]));
    const edge=wide?14.35:6.08;
    const [a,b]=world(site,x,offset+side*(edge-.17)), [u,v]=world(site,x,offset+side*(edge-1.12));
    const y=surfaceAt(u,v);
    assert.ok(y>5 && collider.push({x:a,z:b},.35,y+.5),'Missing railing '+[site.key,x,side]);
    assert.ok(Math.abs(collider.sidewalkAt(u,v,1)-y)<.05,'Missing walk surface '+[site.key,x,side]);
  }
  const offsets=wide?[-13,-12,-11.43,0,11.43,12,13]:river?[-5,-4.81,0,4.81,5]:mansu?[-13.08,-12.35,-11.62,11.62,12.35,13.08]:[-1.35,0,1.35];
  let frames=0;
  for(const offset of offsets)for(const sprint of [false,true])for(const reverse of [false,true]){
    const course=path.map(([x,z],i)=>{
      const [u,v]=path[Math.max(0,i-1)],[a,b]=path[Math.min(i+1,path.length-1)];
      const length=Math.hypot(a-u,b-v);
      return [x-offset*(b-v)/length,z+offset*(a-u)/length];
    });
    if(reverse)course.reverse();
    const [x,z]=course[0],pos=new THREE.Vector3(x,surfaceAt(x,z),z);
    const st={pos,yaw:0,mode:'walk',vy:0,walkPhase:0,onGround:true};
    const keys=new Set(sprint?['KeyW','ShiftLeft']:['KeyW']),velVec=new THREE.Vector3();
    const limbs=Object.fromEntries(['la','ll','ra','rl'].map(k=>[k,new THREE.Object3D()]));
    const person=new THREE.Object3D();
    person.userData=limbs;
    const swim=createSwim({G:{st,manifest,velVec,heightAt,surfaceAt,coverAt,streamer:{collider}},THREE,toast(){}});
    const {updateWalk}=createWalking([collider,st,{},{},keys,velVec],
      [heightAt,surfaceAt,()=>{},()=>person],{t:[],lsK:[]});
    const speed=sprint?5:1.4;
    for(const [tx,tz] of course.slice(1)){
      st.camYaw=Math.atan2(tx-pos.x,tz-pos.z)-Math.PI;
      let distance=Math.hypot(tx-pos.x,tz-pos.z);
      let budget=Math.ceil(30*distance/speed)+30;
      while(distance>.001){
        const from=pos.y;
        updateWalk(Math.min(1/30,distance/speed));
        if(river)assert.ok(pos.y>5&&Math.abs(pos.y-from)<.18,'Step at '+[site.key,pos.x,pos.z]);
        frames++;
        assert.ok(!swim.on && st.onGround && Number.isFinite(pos.y),'Broken landing '+[offset,sprint,reverse,pos.x,pos.y,pos.z,tx,tz]);
        distance=Math.hypot(tx-pos.x,tz-pos.z);
        assert.ok(--budget>=0,'Blocked at bridge '+[offset,pos.x,pos.y,pos.z,tx,tz]);
      }
    }
    swim.dispose();
    assert.ok(Math.abs(pos.y-surfaceAt(pos.x,pos.z))<.03);
  }
  console.log(site.key,'bridge crossings',frames,'frames');
  return sampler;
}

// Check the rendered soffit as well as both levels of walking collision.
// The mapped bank roads run below these two spans. At a plan crossing
// a pedestrian must remain on the footway while traffic passes under it.
function underpasses(site,world,sampler,roads,positions){
  const {heightAt,surfaceAt,collider}=sampler;
  const wide=site.key==='okryuSpan', extent=wide?14.17:5.86;
  // Centre of each crossing, change of x per metre south, half width,
  // required clear height. After each bank road the entries refer to paths.
  const lanes=wide?[[-332.22,-.02764,3.5,4.05],[-338.876,-.0007,1,2.25]]:
    [[-290.539,.02594,2.8,4.05],[286.406,-.02778,1,2.25],[235.3,-.04268,1,2.25]];
  const angle=site.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  // The narrow eastern embankment connects four mapped footways. At
  // 10 m resolution the water mask used to cut their joins in two.
  if(!wide){
    const banks=[[241.72,-154],[236.29,-23.18],[235.21,2.12],[235.21,16],[233.24,61.21]];
    const links=[[banks[1],[287.6,-21.4]],[banks[2],[286.32,3.11]]];
    for(let i=1;i<banks.length;i++)links.push([banks[i-1],banks[i]]);
    let n=0,maxStep=0;
    for(const [[a,b],[u,v]] of links)for(const offset of [-.74,0,.74]){
      const l=Math.hypot(u-a,v-b),steps=Math.ceil(l*5);
      let last;
      for(let i=0;i<=steps;i++){
        const x=a+(u-a)*i/steps+(v-b)/l*offset,z=b+(v-b)*i/steps-(u-a)/l*offset;
        const [r,s]=world(site,x,z),g=heightAt(r,s),y=surfaceAt(r,s,g,.63);
        assert.ok(g>3&&sampler.coverAt(r,s)!==3,'Wet riverside path '+[x,z,g]);
        assert.ok(!collider.push({x:r,z:s},.35,y+.5),'Obstruction on bank '+[x,z,y]);
        if(i)maxStep=Math.max(maxStep,Math.abs(y-last));
        last=y;
        n++;
      }
    }
    console.log('Taedong bank',n,'samples, maximum change in height (m)',maxStep.toFixed(3));
    assert.ok(maxStep<.17);
  }
  const triangles=[];
  function collect(pos,ids){
    const n=ids?ids.length:pos.length/3;
    function point(i){
      const k=3*(ids?ids[i]:i);
      if(!ids)return [pos[k],pos[k+1]+site.y,pos[k+2]];
      const x=pos[k]-site.x,z=pos[k+2]-site.z;
      return [x*c+z*s,pos[k+1],z*c-x*s];
    }
    for(let i=0;i<n;i+=3){
      const [x,y,z]=point(i),[a,b,h]=point(i+1),[u,v,w]=point(i+2);
      const left=Math.min(x,a,u),right=Math.max(x,a,u);
      if(!lanes.some(([t])=>left<t+6 && right>t-6))continue;
      const det=(a-x)*(w-z)-(u-x)*(h-z);
      if(Math.abs(det)<.00001)continue;
      triangles.push({x,y,z,left,right,front:Math.min(z,h,w),back:Math.max(z,h,w),
        a:a-x,b:b-y,h:h-z,u:u-x,v:v-y,w:w-z,det});
    }
  }
  collect(positions);
  for(const mesh of roads)if(mesh?.idx?.length)collect(mesh.pos,mesh.idx);
  const crossings=[];
  for(const [axis,slope,width,clear] of lanes){
    let minimum=Infinity;
    const faces=triangles.filter(t=>t.left<axis+width+1 && t.right>axis-width-1);
    for(let j=-4;j<=4;j++)for(let i=-64;i<=64;i++){
      const bend=wide?1.968*(axis+364.57)/310.537:-1.377*(axis<0?(axis+315.72)/246.572:(315.72-axis)/384.868);
      const z=extent*i/64+bend,x=axis+z*slope+width*j/4;
      const [u,v]=world(site,x,z);
      const g=heightAt(u,v),road=surfaceAt(u,v,g,.63);
      const at=[site.key,x,z,road];
      assert.ok(Number.isFinite(road)&&Math.abs(g-road)<.45,'Wrong street level '+at);
      assert.ok(!collider.push({x:u,z:v},.35,road+.5),'Pier in bank road '+at);
      let gap=Infinity;
      for(const t of faces){
        if(x<t.left||x>t.right||z<t.front||z>t.back)continue;
        const a=((x-t.x)*t.w-(z-t.z)*t.u)/t.det;
        const b=((z-t.z)*t.a-(x-t.x)*t.h)/t.det;
        if(a<0||b<0||a+b>1)continue;
        const d=t.y+t.b*a+t.v*b-road;
        if(d>.52)gap=Math.min(gap,d);
      }
      assert.ok(Number.isFinite(gap)&&gap>=clear,'Underpass clearance '+[...at,gap]);
      minimum=Math.min(minimum,gap);
    }
    crossings.push(minimum.toFixed(2));
  }
  console.log(site.key,'bank road and path headroom (m)',crossings.join(', '));
}
