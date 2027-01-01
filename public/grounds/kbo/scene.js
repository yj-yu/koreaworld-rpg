import { puppet, shapes } from '../../visit/rig.js';
import { athlete, ball, bat, OFFICIAL } from '../figures.js';
import { addCrowd, moveCrowd, BLOCKS } from '../crowd.js';
import { createBody } from '../gait.js';
import { UMPIRES } from '../baseball.js';
import { clamp, FIELD, defense, dirt, MOUND, lerp } from './diamond.js';
import { runner, side } from './rules.js';
import { teams, hitter, fielder } from './teams.js';

const count=26, officials=4, base=BLOCKS+5*(count+officials);
const {sin,cos,PI,atan2}=Math;
const clubKit=(T,b,i,club,home,atBat)=>{
  const shirt=home?0xf5f4ed:club.away, pants=home?0xf5f3eb:0xbec7d0;
  const line=home?club.cap:0xfaf6eb;
  athlete(T,b,i,[shirt,pants],{head:atBat?'helmet':'cap',long:true});
  T.skin(b,[[0,1.678,-.012,.09,.111,club.cap],[0,1.76,-.011,.08,.095,club.cap],[0,1.812,0,.026,.037,club.cap]],7);
  T.box(b,club.cap,0,1.688,.129,.151,.022,.115);
  T.box(b,home?club.trim:line,0,1.727,.099,.042,.045,.012);
  T.box(b,club.cap,0,1.005,0,.313,.046,.205);
  T.box(b,club.trim,0,1.006,.107,.052,.034,.012);
  if(home&&['LG','KIW'].includes(club.code)){
    for(let k=-3;k<=3;k++)T.box(b,club.cap,k*.034,1.23,.113-Math.abs(k)*.008,.004,.34,.007);
  }
  T.box(b,line,0,1.332,.123,.252,.062,.015,{rz:.14});
  T.box(b,club.trim,.01,1.28,.126,.231,.014,.01,{rz:.14});
  for(const j of [1,2]){
    const sign=j===1?1:-1;
    T.box(b+j,club.trim,sign*.076,-.18,0,.014,.39,.044);
    T.box(b+2+j,club.trim,0,-.176,0,.105,.042,.109);
  }
  if(!atBat){
    T.skin(b+3,[[0,-.52,0,.048,.045,0x512e1e],[0,-.64,.02,.107,.065,0x945328],[0,-.75,.042,.093,.039,0x60321f]],6);
    if(i%13===1) {
      T.box(b,club.cap,0,1.272,.134,.315,.39,.059);
      for(const y of [1.565,1.607,1.653])T.box(b,0x282c30,0,y,.122,.181,.013,.055);
    }
  } else T.box(b,club.cap,-.077,1.644,-.005,.033,.116,.129);
};

// Local axes of the mesh are (first-base side, up, back towards the stands).
export function picture(match,eyeRole=0) {
  const {s,preview:p,time:t}=match;
  const h=side(s), active=p&&t>=-p.pitch.flight;
  const delivery=p?t+p.pitch.flight:-10;
  const arm=clamp((delivery+1.04)/.78)*(1-clamp((delivery+.18)/.43));
  const wind=clamp((delivery+1.28)/.54)*(1-clamp((delivery+.62)/.63));
  const throwing=clamp((delivery+.29)/.38)*(1-clamp((delivery-.1)/.86));
  const pitcher=defense(0,p||{},t);
  const release=[MOUND-throwing*.91,.03,1.58];
  const target=active?p.ball(t):[release[0]-.45,arm*.37,1.59+.51*arm];
  const players=[];
  const contact=p?.field&&!p.field.steal&&p.field.kind!=='foul';
  const step=p?.swing ? clamp((t+.17-p.timing*.06)/.35) : 0;
  let batter;
  for(let i=0;i<9;i++) {
    const pos=defense(i,p||{},t);
    const [u,v]=i===0&&pos===pitcher&&t<.54?release:pos;
    const y=dirt(u,v,match.park.dome);
    let pose=null;
    if(!i && t<.68)pose={arm:-1.08-.65*wind,arm2:-1.14+3.45*arm-1.25*throwing,crouch:.27*throwing};
    if(i===1)pose={crouch:1,arm:-1.47};
    const d=p?.field;
    if(i===d?.glove){
      const grasp=clamp(1-Math.abs(t-d.pickup)/.43),toss=clamp(1-Math.abs(t-d.release)/.36);
      pose={arm:-.5-grasp*clamp(d.point[2]*1.5,0,2.47),crouch:grasp*clamp(1-d.point[2]),arm2:toss*(t<d.release?2.5:-1.85)};
    }
    const relay=d?.legs?.find(l=>l.receiver===i&&Math.abs(t-l.arrival)<.32);
    const pivot=d?.legs?.[1];
    if(relay||i===d?.receiver&&Math.abs(t-d.arrival)<.5)pose={arm:-1.15,crouch:.19};
    if(pivot?.from===i&&t>pivot.time&&t<pivot.release+.3){
      pose={arm:-1.05,arm2:t<pivot.release?2.5:-1.85,crouch:.16};
    }
    players.push({i:(1-h)*13+i,role:fielder(s,i),u,v,y,aim:t>0?target:i===1?FIELD[0]:[0,0],pose});
  }
  for(const [i,id] of [hitter(s),...s.on].entries()){
    if(!id)continue;
    const pos=runner(p,i,t);
    if(!pos)continue;
    const [u,v]=pos,ready=!i&&(!contact||t<.24);
    const a={i:h*13+9+i,role:id,u,v,y:0,aim:ready?[.15,2]:target,pose:ready?{arm:-1.83-.34*sin(step*PI),arm2:-1.9,crouch:.2}:null};
    if(ready)batter=a;
    players.push(a);
  }
  const self=players.find(q=>q.role===eyeRole);
  // Waiting players see the game from the dugout. The spectator camera is
  // inside the backstop on a line above home, never a broadcast cutaway.
  let eye=eyeRole?[-.4,eyeRole>10?21:-21,1.63]:match.park.seat;
  if(self)eye=[self.u,self.v,self.y+(self.pose?.crouch===1?1.18:1.615)];
  const flight=(contact||p?.field?.steal)&&t>.04;
  const face=eyeRole===match.pitcher||self&&self.i%13>1&&self.i%13<9?[0,0,.86]:[MOUND,0,1.33];
  const near=flight&&self&&Math.hypot(target[0]-eye[0],target[1]-eye[1])<2.2;
  const bag=p?.field?.legs?.find(l=>l.from===self?.i%13&&t<=l.release)?.target;
  const follow=near?(bag?[...bag,1.12]:face):flight?target:face;
  const look=self?follow:flight?lerp([12,0,1],target,clamp(t*1.9)*.84):[12,0,1];
  return {players,batter,eye,look,target,step,active,wind,eyeRole,contact};
}

// Neighbouring triangles of a sleeve, cap or seat often repeat two
// corners. Reuse a corner only when every packed attribute agrees. Scan a
// short window in place so there is no second copy of the full crowd.
export function* indexCast(T,g){
  const attrs=Object.entries(g.attributes);
  const count=g.attributes.position.count;
  const indices=count<=65535?new Uint16Array(count):new Uint32Array(count);
  let used=0;
  function same(i,j){
    for(let k=0;k<attrs.length;k++){
      const {array,itemSize:n}=attrs[k][1];
      for(let q=0;q<n;q++)if(array[i*n+q]!==array[j*n+q])return false;
    }
    return true;
  }
  for(let i=0;i<count;i++){
    if(i&&i%3072===0)yield;
    let j=used-1;
    const stop=Math.max(0,used-12);
    while(j>=stop&&!same(j,i))j--;
    if(j<stop){
      j=used++;
      if(j!==i)for(let k=0;k<attrs.length;k++){
        const {array,itemSize:n}=attrs[k][1];
        for(let q=0;q<n;q++)array[j*n+q]=array[i*n+q];
      }
    }
    indices[i]=j;
  }
  for(const [name,{array,itemSize:n,normalized}] of attrs){
    g.setAttribute(name,new T.BufferAttribute(array.slice(0,used*n),n,normalized));
  }
  g.setIndex(new T.BufferAttribute(indices,1));
}

export function* troupe(T,clubs,park,low){
  const art=shapes(T),actors=[];
  art.lit=.54;
  for(let i=0;i<count+officials;i++){
    const b=BLOCKS+5*i;
    if(i<count)clubKit(art,b,i,teams[clubs[Math.floor(i/13)]],i>=13,i%13>=9);
    else athlete(art,b,i,OFFICIAL,{head:'cap',long:true});
    actors.push(createBody(b));
    if(i%3===2)yield;
  }
  art.lit=.95;
  ball(art,base,.048,0xfff9dc);
  bat(art,base+1);
  // The first-person glove, sleeve and grip share the same mesh as the game.
  art.skin(base+2,[[0,0,0,.068,.059,0x39201b],[0,.11,.02,.156,.081,0x7c3e1e],[0,.249,.06,.122,.05,0x995731]],8);
  for(let i=-2;i<=2;i++)art.box(base+2,0x4e271a,i*.046,.17,.084,.018,.17,.04,{rz:-i*.08});
  art.box(base+3,0xeac095,0,-.025,0,.102,.138,.088);
  art.box(base+3,0x242634,0,-.126,0,.104,.097,.096);
  art.lit=.24;
  const seats=park.seats.slice(0,low?65:165);
  for(let i=0;i<seats.length;i+=9){
    addCrowd(art,0,seats.slice(i,i+9),[0,-18],false,i); yield;
  }
  const night={value:0};
  const rig=puppet(T,art,base+4,{name:'kbo-diamond',x:0,y:0,z:0,reach:205,night});
  yield;
  yield* indexCast(T,rig.mesh.geometry);
  rig.mesh.castShadow=false;
  rig.mesh.rotation.y=park.turn;
  if(park.dome)rig.mesh.layers.enable(5);
  return {
    mesh:rig.mesh,
    draw(match,pic,dt,glow){
      const {s,time:t,preview:p}=match;
      const {players,step,batter,target:[u,v,h],active,eye,eyeRole}=pic;
      night.value=glow;
      moveCrowd(rig,0,.91,p?.runs&&t>0?.87:0,t);
      for(let j=0;j<count;j++)rig.hide(actors[j].b,5);
      for(const q of players) {
        if(q.role===eyeRole)continue;
        const body=actors[q.i];
        body.move(rig,q.v,q.y,-q.u,q.aim[1],-q.aim[0],dt,q.pose);
        if(q.i%13===0 && pic.wind)rig.limb(body.b+1,.09,.9,0,-pic.wind*1.4);
      }
      UMPIRES.forEach(([a,b],i)=>actors[count+i].move(rig,b,0,-a,v,-u,dt,i===0?{crouch:.4}:null));
      const range=Math.hypot(...[u-eye[0],v-eye[1]]);
      if((p?.kind==='homer'&&t>p.field.pickup+.39)||(p?.kind==='foul'&&t>p.field.pickup))rig.hide(base);
      else rig.put(base,v,h,-u,0,0,0,clamp(range*.094,1,4.4));
      rig.hide(base+1,3);
      if(batter){
        const fp=eyeRole===batter.role;
        const cut=p?.bunt?clamp(step*3):sin(step*PI),a=p?.bunt?PI/2:PI*(.5+1.36*(step-.5));
        const x=batter.v+(fp?-.10:.23)+cut*(fp?.33:0);
        const z=-batter.u-(fp?.59:.10)+cut*(fp?.38:-.11);
        const y=1.414-.44*cut,tilt=.27+cut*(1.31+(.97-(p?.pitch.h??.97))*.99);
        rig.put(base+1,x,y,z,a,tilt);
        if(fp)rig.put(base+3,x,y,z,a,.32);
      }
      if(eyeRole===match.pitcher && !active)rig.put(base+2,.18,1.46+.14*pic.wind,-MOUND+.69,PI,.32,-.26);
      if(s.over)rig.hide(base,4);
      rig.flush();
    },
    dispose(){
      rig.mesh.removeFromParent();rig.mesh.geometry.dispose();rig.mat.dispose();rig.free();
    },
  };
}
