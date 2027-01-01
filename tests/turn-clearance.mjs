// Two-car module probe. The observed taxi and SUV dimensions, contact pose,
// directions and edge ids come from the first bullet-taxi trip.
// The semicircle and the wait for the other car are synthetic.
import { laneCount, laneOffset, laneRight } from '../src/traffic/lanes.js';
import assert from 'node:assert/strict';
import { createTurns, radiusOf } from '../public/traffic-ext/turn-round.js';
const {sin,cos,atan2,hypot,abs,max,min}=Math, dt=1/30, r3=v=>Math.round(v*1e3)/1e3;
const touch=atan2(-.57,.822), R=radiusOf({len:4.91})*1.12;
const X=-857.013+R*sin(touch), Z=8887.421+R*(1-cos(touch));
const edge=(id,x,z,tx,L)=>({id,pts:[x,z,x+tx*L,z],cumLen:[0,L],w:12,el:-1,dx0:tx,dz0:0,dx1:tx,dz1:0,L,u:id,v:id+1});
// SAT independent of the planner, with four substeps between poses.
function gap(a,b) {
 const p=a.motion,q=b.motion;
 const radius=(a,m,x,z)=>(abs(m[7]*x+m[8]*z)*a.len+abs(m[8]*x-m[7]*z)*a.wid)/2;
 let d=-Infinity;
 for (const m of [p,q]) for(const [x,z] of [[m[7],m[8]],[-m[8],m[7]]])
   d=max(d,abs((p[4]-q[4])*x+(p[6]-q[6])*z)-radius(a,p,x,z)-radius(b,q,x,z));
 return d;
}
function probe({reciprocal=false,depart=Infinity,vertical=0,shift=0,entry=false,seat=true,secs=110,otherMode=false,upperWalker=false}={}) {
 const e=edge(14097,X-64,Z,1,69),p=edge(14201,X+5,Z-2*R,-1,100),other=edge(14094,-852.825,8887.117,-1,65);
 const taxi={kind:'taxi',len:4.91,wid:1.86,edge:e,active:true,slot:10,order:10,spawnN:3,sa:0,lane:0,lo:0,em:{carry:true},way:()=>p,sr:true,wild:true,nf:e,nx:p,motion:new Float64Array(14)};
 const suv={kind:'suv_mid',len:4.815,wid:1.9,edge:other,active:true,slot:24,order:24,spawnN:1,motion:new Float64Array(14)};
 if(reciprocal){suv._wr=taxi;suv._who=0}
 const m=taxi.motion,q=suv.motion,angle=atan2(-.715,-.699);
 m.set([64,0,0,0,X,0,Z,1,0]); q.set([63.491,0,0,0,-852.825+shift,vertical,8887.117,cos(angle),sin(angle)]);
 const st={mode:'walk',seat:seat?{}:null,pos:{x:X-17,y:0,z:Z+20}};
 if(otherMode){
   st.mode='drive';st.car={pos:{x:q[4],y:vertical,z:q[6]},yaw:atan2(-q[7],-q[8]),speed:0};st.seat=null;
 }
 if(upperWalker){
   st.pos={x:X+R,y:vertical,z:Z-R};st.seat=null;
 }
 const tr=createTurns({agents:otherMode||upperWalker?[taxi]:[taxi,suv],st,laneCount:()=>1,laneOffset:()=>0,coll:{roadAt:()=>0,sidewalkAt:()=>-Infinity}});
 // Make the stationary SUV leave forward once its lane opens. It never
 // disappears, and facing the opposite way preserves its stopped footprint.
 if(Number.isFinite(depart)){q[7]*=-1;q[8]*=-1}
 const P=tr.plan(taxi,e,p);assert(P?.length && P.every(v=>v.d>0));
 const called=[];let began=-1,done=-1,worst=Infinity,overlaps=0,poseJump=0,arrived=false;
 if(!entry){tr.follow(taxi,P,p,v=>called.push(v));began=0}
 for(let tick=0;tick<secs/dt;tick++){
  const t=tick*dt; if(t>=depart){q[1]=min(5,q[1]+2.4*dt);q[4]+=q[7]*q[1]*dt;q[6]+=q[8]*q[1]*dt;}
  if(seat&&!otherMode&&!upperWalker){st.pos.x=m[4]-.9*m[7]-.4*m[8];st.pos.z=m[6]-.9*m[8]+.4*m[7]}
  if(!taxi.yard&&entry){tr.frame(dt);if(taxi.yard && began<0)began=t}
  const Y=taxi.yard; const a=m[4],b=m[6],h=atan2(m[8],m[7]);
  if(Y)Y.drive(taxi,m,dt);
  const now=[m[4],m[6],m[7],m[8]], d=atan2(sin(atan2(m[8],m[7])-h),cos(atan2(m[8],m[7])-h));
  poseJump=max(poseJump,hypot(now[0]-a,now[1]-b));
  if(!otherMode&&!upperWalker&&suv.active&&abs(q[5]-m[5])<=3){
   let g=Infinity;
   for(let i=1;i<=4;i++){const u=i/4;m[4]=a+(now[0]-a)*u;m[6]=b+(now[1]-b)*u;m[7]=cos(h+d*u);m[8]=sin(h+d*u);g=min(g,gap(taxi,suv))}
   m[4]=now[0];m[6]=now[1];m[7]=now[2];m[8]=now[3];
   worst=min(worst,g);
   if(g<0)overlaps++;
  }
  if(began>=0&&!taxi.yard){done=t;arrived=taxi.edge===p;break}
 }
 assert.equal(taxi.spawnN,3);assert(!taxi.respawn);assert(!!st.seat===(seat&&!otherMode&&!upperWalker));
 return {done:r3(done),minGap:worst<Infinity?r3(worst):null,overlaps,jump:r3(poseJump),arrived,called};
}

// An occupied sweep may wait; after the lane clears it must finish exactly once.
// Use an ordinary and a mutually yielding car. Don't accept arrival by skipping.
const cases={
 laterWall:{depart:76},mutualYield:{depart:76,reciprocal:true},
 shortWait:{depart:4},withoutRider:{depart:4,seat:false},
 wallBeforeTurn:{depart:88,entry:true},
 adjacent:{shift:2},highSuv:{vertical:6},highPlayer:{vertical:6,otherMode:true},highWalker:{vertical:6,upperWalker:true}
};
const fail=[];
for(const [name,opt] of Object.entries(cases)){
 const r=probe(opt);
 console.log(name, r.done, r.minGap, r.overlaps);
 if(r.overlaps || !r.arrived || (!opt.entry&&(r.called.length!==1||r.called[0]!==true)) || r.done>(opt.depart||0)+12 || r.jump>.4) fail.push(name);
}
assert.deepEqual(fail,[], 'no body overlap, respawn or permanent stop after clearance');

// Two one-way approaches, with the first lane blocked permanently.
// Use the live lane layout, and put the blockade on each side in turn.
function alternate(D,lane,u,v,when=0,hz=30,rush=true){
 const anchor=lane===0?-1.6:1.6;
 const e={id:14097,pts:[-64,-anchor,5,-anchor],cumLen:[0,69],w:6.4,ow:1,el:-1,dx0:1,dz0:0,dx1:1,dz1:0,L:69,u:5,v:6};
 const p={id:14201,pts:[5,-D+anchor,-95,-D+anchor],cumLen:[0,100],w:6.4,ow:1,el:-1,dx0:-1,dz0:0,dx1:-1,dz1:0,L:100,u:8,v:9};
 const taxi={kind:'taxi',edge:e,active:true,nf:e,nx:p,sr:rush,wild:rush,em:rush?{carry:true}:null,slot:3,order:3,spawnN:1,lane,lo:anchor,len:4.91,wid:1.86,motion:new Float64Array([64,0,0,0,0,0,0,1,0,0,0,0,0,0]),sa:0};
 const suv={kind:'suv_mid',active:true,edge:p,lane,slot:7,order:7,spawnN:1,len:4.815,wid:1.90,motion:new Float64Array([5-u,0,0,0,u,0,v,-1,0,0,0,0,0,0])};
 const ctx={agents:[taxi,suv],laneOffset,laneCount,laneRight,coll:{roadAt:(x,z)=>x>=-8&&x<11&&z>=-D+anchor-3.2&&z<=3.2-anchor?0:-Infinity,sidewalkAt:()=>-Infinity}};

 const tr=createTurns(ctx), initial=tr.plan(taxi,e,p,{same:true});
 assert.equal(initial.line.lane,lane);
 assert.equal(initial.off,0);
 let closest=Infinity,turned=false;
 const dt=1/hz;
 for(let i=0;i<hz*15;i++) {
   suv.active=i*dt>=when;
   tr.frame(dt);
   const y=taxi.yard;
   if(!y)continue;
   assert.equal(y.P.off,0,'an alternate must stay on the carriageway');
   const x=taxi.motion[4],z=taxi.motion[6];
   y.drive(taxi,taxi.motion,dt);
   assert(hypot(x-taxi.motion[4],z-taxi.motion[6])<8*dt,'no jump to the other path');
   if(suv.active)closest=min(closest,gap(taxi,suv));
   if(!taxi.yard){turned=true;break;}
 }
 assert.ok(turned && taxi.edge===p && taxi.lane===1-lane,'use the other lane');
 assert.equal(tr.stats.swept,1);
 assert.ok(closest>(when ? .4 : .5),closest);
 if(!when)console.log('alternate lane',taxi.lane,'clearance',r3(closest));
}
alternate(14,0,0,-14);
alternate(14,1,0,-14.8);
// Exit centred in its lane. A 13.8 cm near miss makes the chosen sweep
// undriveable, including when it occurs only on the final sample.
for(const rush of [true,false]){
 alternate(14,1,0,-14,0,30,rush);
 alternate(13.6,1,-2,-13.6,0,30,rush);
}
// The exit can become occupied after the turn has started, too.
for(const hz of [20,30,60])for(const when of [.08,.67,1.34,2])
 for(const lane of [0,1])alternate(14,lane,0,lane?-14.4:-14,when,hz);

// A passenger may be trapped in a turn with no safe alternate. The taxi
// must report the existing stuck outcome once, even on a yard path.
import { createDispatch } from '../public/traffic-ext/dispatch.js';
function blockedRide({moveAt,passenger=true,by='turn',rush=true}={}) {
 const pos={x:0,y:0,z:0},road=edge(1,-16,0,1,60),m=new Float64Array(14);
 m[0]=16; m[7]=1;
 const ag={kind:'taxi',motion:m,active:true,edge:road,spawnN:3,sa:0,slot:1,
  wild:rush,sr:rush,len:4.91,wid:1.86,yard:{by,drive(){}}};
 const dispatch=createDispatch({st:{pos},agents:[ag],closed:()=>true,eachNear(){}});
 const ended=[];
 const run=ag.em={ag,kind:'taxi',quiet:true,spawn:3,plan:{e:road,s:55},o:{},carry:passenger,
   t:0,state:'drive',x:39,z:0,sx:0,sz:0,sat:0,still:0,
   there(){ended.push('arrived')},fail(self,why){ended.push([why,Math.round(self.t)])}};
 dispatch.runs.push(run);
 for(let i=0;i<30*95;i++){
   if(i===moveAt*30)m[4]+=2.5;
   dispatch.frame(dt,i*dt,0,0);
 }
 assert.equal(ag.spawnN,3);
 assert(!ag.respawn);
 return ended;
}
assert.deepEqual(blockedRide(),[['stuck',60]]);
assert.deepEqual(blockedRide({moveAt:30}),[['stuck',90]]);
for(const opt of [{passenger:false},{by:'driveway'},{rush:false}])assert.deepEqual(blockedRide(opt),[]);

// Nonhyeon, 90 s at 30 Hz. Rotate the three real approaches into +X.
// After reversing they were still .54, 1.08 and 1.15 m behind the
// first lane sample. On the next frame their positions snapped forward.
for (const [w,len,wid,lo,d] of [
  [5.6,4.815,1.90,1.232,6.59242],
  [5.2,4.64,1.865,1.3675,6.50250],
  [5.2,4.64,1.865,1.144,6.50265],
  [5.2,5.13,1.75,1.144,6.74927] // last reverse already on the road
]) for (const hz of [20,30,60]) {
  const e = {...edge(1,-22,0,1,22),w}, out = {...edge(2,0,0,-1,22),w};
  const m = new Float64Array(14);
  m.set([22-d,0,0,0,-d,0,lo,1,0]);
  const car = {edge:e,motion:m,len,wid,active:true,spawnN:1,lane:0,sa:0,lo};
  const tr = createTurns({agents:[car],laneCount,laneOffset,laneRight});
  const P = tr.plan(car,e,out,{split:true});
  assert.ok(P?.parts && P.some(q=>q.d<0));
  const Y = tr.follow(car,P,out);
  let reverse=false, paused=false, forward=false;
  for(let n=0;car.yard && n<35*hz;n++) {
    const x=m[4],z=m[6];
    Y.drive(car,m,1/hz);
    const step=(m[4]-x)*m[7]+(m[6]-z)*m[8];
    if(step< -1e-6){reverse=true;paused=forward=false;}
    if(reverse && !m[1])paused=true;
    if(reverse && step>1e-6){assert.ok(paused); forward=true;}
    assert.ok(hypot(m[4]-x,m[6]-z) <= 3.01/hz);
  }
  assert.ok(!car.yard && car.edge===out);
  // The normal lane driver restores only car.lo from the turn.
  assert.ok(hypot(m[4]+m[0],m[6]+car.lo)<.001, 'longitudinal jump from '+m[4].toFixed(3)+' m');
  assert.ok(reverse && paused && forward);
}
