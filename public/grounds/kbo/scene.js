import { puppet, shapes } from '../../visit/rig.js';
import { ball, bat } from '../figures.js';
import { gear, kit, fittings, bones } from './equipment.js';
import { residents, batting } from './cast.js';
import { clamp, BAGS, FIELD, defense, dirt, MOUND, lerp } from './diamond.js';
import { runner, side } from './rules.js';
import { hitter, fielder } from './teams.js';

const {sin,cos,PI}=Math;
// Local axes of the mesh are (first-base side, up, back towards the stands).
export function picture(match,eyeRole=0) {
  const {s,preview:p}=match,t=match.frameTime??match.time;
  const h=side(s), active=p&&t>=-p.pitch.flight;
  const delivery=p?t+p.pitch.flight:-10;
  const arm=clamp((delivery+1.04)/.78)*(1-clamp((delivery+.18)/.43));
  const wind=clamp((delivery+1.28)/.54)*(1-clamp((delivery+.62)/.63));
  const throwing=clamp((delivery+.29)/.38)*(1-clamp((delivery-.1)/.86));
  const release=[MOUND-throwing*.91,.03,1.58];
  const target=active?p.ball(t):[release[0]-.45,arm*.37,1.59+.51*arm];
  const players=[];
  const contact=p?.field&&!p.pick&&!p.field.steal&&p.field.kind!=='foul';
  const step=p?.swing ? clamp((t+.17-p.timing*.06)/.35) : 0;
  let batter;
  for(let i=0;i<9;i++) {
    const pos=defense(i,p||{},t);
    const [u,v]=i===0&&t<0?release:pos;
    const y=dirt(u,v,match.park.dome);
    const d=p?.field;
    const leg=d?.legs?.find(l=>l.from===i&&t>=l.time&&t<=l.release+.38);
    const relay=d?.legs?.find(l=>l.receiver===i&&Math.abs(t-l.arrival)<.38);
    const reach=i===d?.glove?clamp(1-Math.abs(t-d.pickup)/.43):0;
    const receive=relay?{h:1.12,k:1-Math.abs(t-relay.arrival)/.38}:reach?{h:d.point[2],k:reach}:null;
    const send=leg?{back:clamp(1-Math.abs(t-leg.release+.14)/.21),
      follow:clamp((t-leg.release+.14)/.22)*clamp(1-(t-leg.release)/.38)}:null;
    const aim=leg?.target||(t>0&&contact?target:i===1?FIELD[0]:[0,0]);
    players.push({i:(1-h)*13+i,role:fielder(s,i),u,v,y,aim,pose:receive||send?{receive,send}:null});
  }
  for(const [i,id] of [hitter(s),...s.on].entries()){
    if(!id)continue;
    const pos=runner(p,i,t);
    if(!pos)continue;
    const [u,v]=pos,ready=!i&&(!contact||t<.24);
    const a={i:h*13+9+i,role:id,u,v,y:0,aim:target};
    if(ready)batter=a;
    players.push(a);
  }
  const self=players.find(q=>q.role===eyeRole);
  // Waiting players see the game from the dugout. The spectator camera is
  // inside the backstop on a line above home, never a broadcast cutaway.
  let eye=eyeRole?[-.4,eyeRole>10?21:-21,1.63]:match.park.seat;
  if(self)eye=[self.u,self.v,self.y+(self.i%13===1?1.18:1.615)];
  const flight=(contact||p?.pick||p?.field?.steal)&&t>.04;
  const face=eyeRole===match.pitcher||self&&self.i%13>1&&self.i%13<9?[0,0,.86]:[MOUND,0,1.33];
  const near=flight&&self&&Math.hypot(target[0]-eye[0],target[1]-eye[1])<2.2;
  const bag=p?.field?.legs?.find(l=>l.from===self?.i%13&&t<=l.release)?.target;
  const follow=near?(bag?[...bag,1.12]:face):flight?target:face;
  let look=self?follow:flight?lerp([12,0,1],target,clamp(t*1.9)*.84):[12,0,1];
  const replay=match.replay;
  if(replay&&!replay.done){
    const [u,v]=BAGS[p.race.bag%4],sign=v<0?-1:1;
    eye=[u+3.1,v+sign*3.4,1.09];look=[u,v,.42];eyeRole=0;
  }else if(self&&match.running){
    const i=match.base;
    const dir=p.commands?.[i]?.dir??1;
    const next=Math.max(i,Math.floor(i+clamp((t-p.starts[i])/p.running,0,p.moves[i])));
    const aim=BAGS[(next+(dir>0?1:0))%4];
    look=[...aim,.85];
  }else if(self&&match.holding)look=[...BAGS[match.target%4||1],1.02];
  return {players,batter,eye,look,target,step,active,wind,arm,throwing,eyeRole,contact};
}

// Neighbouring triangles of a bat or glove often repeat two
// corners. Reuse a corner only when every packed attribute agrees. Scan a
// short window in place so there is no second copy of the equipment.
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

export function* troupe(T,clubs,park,low,game){
  const art=shapes(T);
  art.lit=.95;
  ball(art,0,.038,0xfff9dc);
  art.lit=.34;
  bat(art,1);
  art.skin(1,[[0,0,0,.022,.022,0x251922],[0,.21,0,.021,.021,0x473641]],10);
  gear(T,art,clubs);
  const night={value:0};
  const map=kit(T,clubs);
  const rig=puppet(T,art,bones,{map,name:'kbo-diamond',x:0,y:0,z:0,reach:205,night});
  yield* indexCast(T,rig.mesh.geometry);
  rig.mesh.castShadow=false;
  if(map)rig.mat.alphaTest=.33;
  rig.mesh.rotation.y=park.turn;
  if(park.dome)rig.mesh.layers.enable(5);
  const cast=residents(game,rig.mesh,clubs,park,low);
  const fit=fittings(T,rig,cast);
  const camera=new T.Vector3();
  function place(b,q,a,point,yaw=0,tilt=0,scale=1){
    const [x,y,z]=point,c=cos(a.yaw),s=sin(a.yaw);
    rig.put(b,q.v+c*x+s*z,q.y+y,-q.u-s*x+c*z,a.yaw+yaw,tilt,0,scale);
  }
  return {
    mesh:rig.mesh,
    draw(match,pic,dt,glow){
      const {s,preview:p}=match,t=match.frameTime??match.time;
      const {players,step,batter,target:[u,v,h],active,eye,eyeRole}=pic;
      night.value=glow;
      cast.draw(match,pic,dt);
      rig.hide(0,bones);
      fit(pic);
      const pitcher=cast.get(match.pitcher);
      for(const q of players){
        const a=cast.get(q.role);
        if(!a?.d?.obj.visible)continue;
        if(a.mitt){
          const [x,y,z]=a.mitt;
          place(3+q.i%13,q,a,[x,y+.019,z+.066],0,-.16,q.i%13===1?1.27:1.13);
        }
        if(a.bat)place(1,q,a,a.bat.at,a.bat.angle,a.bat.tilt);
      }
      if(active){
        if(game?.camera)rig.mesh.worldToLocal(camera.copy(game.camera.position));
        else camera.set(eye[1],eye[2],-eye[0]);
        const range=Math.hypot(u+camera.z,v-camera.x);
        if(!(p.kind==='homer'&&t>p.field.pickup+.39||p.kind==='foul'&&t>p.field.pickup)){
          rig.put(0,v,h,-u,0,0,0,clamp(range*.058,1,2.7));
        }
      }else if(pitcher?.d?.obj.visible&&pitcher.hand){
        place(0,players[0],pitcher,pitcher.hand);
      }
      if(batter&&eyeRole===batter.role){
        const {angle,tilt,at}=batting(step,p?.bunt,p?.pitch.h??.99);
        // Keep the grip below the near plane's sightline on portrait screens.
        const cut=p?.bunt?clamp(step*3):sin(step*PI);
        const grip=clamp((game?.camera?.aspect||1)*.23,.108,.32);
        rig.put(1,batter.v+grip+cut*.13,at[1]-.19*(1-cut),-batter.u-.57+.24*cut,PI/2+.46*angle,tilt);
      }
      if(eyeRole===match.pitcher&&!active)rig.put(2,.18,1.46+.14*pic.wind,-MOUND+.69,PI,.32,-.26,1.27);
      if(eyeRole&&match.canMove){
        const [a,b]=match.heading||[-1,0];
        const ready=match.holdUntil>=t||match.holding;
        const side=clamp((game?.camera?.aspect||1)*.2,.092,.29);
        const x=eye[1]+b*.61-a*side,z=-eye[0]-a*.61-b*side;
        const y=eye[2]-(ready?.222:.32);
        rig.put(2,x,y,z,Math.atan2(b,-a)+PI,.38,.19,.92);
        if(match.holding)rig.put(0,x-b*.07,y+.05,z+a*.07,0,0,0,1);
      }
      if(s.over)rig.hide(0,3);
      rig.flush();
    },
    dispose(){
      cast.dispose();map?.dispose();
      rig.mesh.removeFromParent();rig.mesh.geometry.dispose();rig.mat.dispose();rig.free();
    },
  };
}
