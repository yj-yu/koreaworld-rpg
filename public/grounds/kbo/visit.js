import { saveGame, resumeGame } from './book.js';
import { Match } from './session.js';
import { panel } from './panel.js';
import { board } from './board.js';
import { picture, troupe } from './scene.js';
import { serviceClock } from '../../metro/metro-clock.js';
import { createVoice } from '../sound.js';
import { clamp } from './diamond.js';

const {sin,cos,hypot,atan2,PI}=Math;
function field(entry) {
  const {match:m,group}=entry.parkVisit;
  const turn=-entry.park.bearing*PI/180, c=cos(turn),s=sin(turn);
  const [dx,,dz]=m.at,seats=m.supporters||[];
  for(let i=0;!m.supporters&&i<m.seats.length;i+=3){
    const x=m.seats[i]/10-dx,z=m.seats[i+2]/10-dz;
    seats.push([x*c-z*s,m.seats[i+1]/10,x*s+z*c]);
  }
  return {id:entry.id,seat:m.seat,walls:m.walls,turn,seats,
    x:entry.x+dx,get y(){return entry.y;},z:entry.z+dz,
    signs:group.getObjectByName('Signs')?.material.map};
}
function range(park,[u,v,y]){
  const c=cos(park.turn),s=sin(park.turn);
  return [park.x+c*v-s*u,park.y+y,park.z-s*v-c*u];
}

// The street camera uses the same first-person seat hook as rides.
// The dome already owns its seat and renderer, so use the hall's shot hook.
function camera(g,park,hall,close){
  const st=g.st,from=st.tpFrom,body=g.getPerson?.(),visible=body?.visible;
  const before={yaw:st.camYaw,pitch:st.camPitch,dist:st.camDist,fov:g.camera.fov,zoom:g.camera.zoom};
  const spot=st.pos.clone(),pose=hall?.posed,control=st.seat;
  let eye,look,yaw=0,pitch=0;
  const seat=()=>{g.velVec?.set(0,0,0);return true;};
  const view={model:null,inside:true,dark:true,act:()=>true,next:close,dispose:close,step(){},
    apply(cam,tgt){
      if(!eye)return;
      if(body)body.visible=false;
      cam.position.set(...eye);tgt.set(...look);
      if(hall){cam.position.add(hall.plan.group.position);tgt.add(hall.plan.group.position);}
    },
  };
  g.keys?.clear();
  if(!hall)st.seat=seat;
  st.airView=view;
  return {
    valid:()=>st.tpFrom===from&&st.mode==='walk'&&st.airView===view&&(hall?!hall.closed&&st.home===hall&&st.seat===control:
      st.seat===seat&&st.pos.distanceTo(spot)<3),
    pan(x,y){yaw-=x*.004;pitch=clamp(pitch+y*.004,-1.06,1.06);},
    center(){yaw=pitch=0;},
    magnify(factor){
      const zoom=before.zoom*factor;
      if(g.camera.zoom!==zoom){g.camera.zoom=zoom;g.camera.updateProjectionMatrix();}
    },
    move(pic,match){
      if(match.replay&&!match.replay.done)yaw=pitch=0;
      eye=range(park,pic.eye);
      const target=range(park,pic.look);
      const dx=target[0]-eye[0],dy=target[1]-eye[1],dz=target[2]-eye[2];
      const a=atan2(dx,dz)+yaw,b=clamp(atan2(dy,hypot(dx,dz))+pitch,-1.46,1.46);
      match.heading=[-sin(park.turn)*sin(a)-cos(park.turn)*cos(a),cos(park.turn)*sin(a)-sin(park.turn)*cos(a)];
      look=[eye[0]+sin(a)*cos(b)*8,eye[1]+sin(b)*8,eye[2]+cos(a)*cos(b)*8];
      if(hall){hall.shot=[eye,look];hall.hidePlayer=true;}
    },
    stop(){
      if(hall){hall.shot=null;hall.hidePlayer=false;}
      if(st.seat===seat)st.seat=null;
      if(st.airView&&st.airView!==view)return;
      g.keys?.clear();
      if(st.airView===view)st.airView=null;
      if(body)body.visible=visible;
      g.camera.zoom=before.zoom;g.camera.updateProjectionMatrix();
      if(st.tpFrom===from && (!hall||!hall.closed)){
        // Standing up, changing chairs or handing off control chooses a new view.
        if(hall?hall.posed===pose&&st.seat===control:!st.seat){
          st.camYaw=before.yaw;st.camPitch=before.pitch;st.camDist=before.dist;
        }
        g.camera.fov=before.fov;g.camera.updateProjectionMatrix();
      }
    },
  };
}

function game(g,T,parent,park,hall,appTrip,atGate){
  const clock=serviceClock();
  let time=Date.now(), rate=1, eye=null, can=false, dead=false, net=false;
  const match=new Match(park,time,Math.floor((time+32400000)/86400000));
  match.career=()=>eye&&g.st.duty?.role==='baseball'?g.st.duty.job:null;
  let paused=resumeGame(match,time),savedRole=match.role,lastSaved=match.s;
  if(paused)match.choose(0);
  const score=board(park),voice=createVoice();
  const low=g.mobile?.lowSpecActive||g.env?.quality==='low';
  let actors,job,kit='',last=performance.now();
  const night=g.scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow;
  // An app arrival already has the shared hand button. Keep the full game
  // and the normal walk-up button available without showing both prompts.
  const show=()=>ui.show(can&&(!!eye||!g.interact||!appTrip?.()));
  function close(){
    if(eye&&!net){
      savedRole=match.role;
      saveGame(match);
      paused=true;
    }
    eye?.stop();eye=null;
    match.choose(0);rate=1;ui.toggle(false);show();
  }
  function open(){
    // An action or a click can arrive between two scans of the steps.
    if(dead||eye||!can||(!hall&&(g.st.seat||g.st.airView||!atGate())))return;
    document.exitPointerLock?.();
    if(!net&&paused)match.choose(savedRole);
    paused=false;
    eye=camera(g,park,hall,close);
    ui.toggle(true);show();
  }
  const ui=panel(match,{
    open,close,
    cycle:()=>{if(!match.online)rate=rate===1?3:rate===3?8:1;},
    now:()=>match.online?clock.now():time,
    speed:()=>rate,
    restart(away,home){
      if(!match.start(away,home,net?clock.now():time))return false;
      eye?.center();
      return true;
    },
    zoom:factor=>eye?.magnify(factor),
    pan:(x,y)=>eye?.pan(x,y),center:()=>eye?.center(),
  });
  function build(){
    const key=match.s.clubs.join();
    if(kit!==key){
      kit=key;
      actors?.dispose();actors=null;
      job=troupe(T,match.s.clubs,park,low,g);
    }
    if(!job)return;
    const limit=performance.now()+2.8;
    do {
      const part=job.next();
      if(part.done){
        actors=part.value;parent.add(actors.mesh);job=null;
        break;
      }
    }while(performance.now()<limit);
  }
  return {
    match,open,
    get watching(){return !!eye;},
    step(dt,visible,onFoot,far){
      if(dead)return;
      if(eye&&(!eye.valid()||!visible))close();
      can=visible&&!!(onFoot||eye);
      show();
      const link=can?g.st.diamondRoom:null;
      const now=performance.now(),elapsed=clamp(now-last,0,250);
      last=now;
      if(link){
        if(!net){
          if(eye)saveGame(match);
          paused=false;
          clock.sync();
          match.start(...match.s.clubs,clock.now());
          match.begin(clock.now()+5500);
        }
        net=true;time=clock.now();
      }else{
        if(net){
          time=clock.now();net=false;match.disconnect();
          if(!resumeGame(match,time))match.start(...match.s.clubs,time);
          if(!eye){paused=true;savedRole=match.role;match.choose(0);}
        }
        const me=match.role&&(match.batter===match.role||match.pitcher===match.role||match.s.on.includes(match.role)||match.canField||match.hasControl||match.replay);
        if(!ui.menu&&!paused)time+=elapsed*(me?1:rate);
      }
      if(!visible){if(actors)actors.mesh.visible=false;match.disconnect();voice.stop();return;}
      match.tick(time,link);
      if(eye&&!link&&lastSaved!==match.s){
        saveGame(match);lastSaved=match.s;
      }
      build();
      if(!actors)return;
      actors.mesh.visible=true;
      actors.mesh.position.set(park.x,park.y,park.z);
      const pic=picture(match,eye?match.role:0);
      eye?.move(pic,match);
      const light=park.dome?0:clamp((night?.value||0)*1.4);
      actors.draw(match,pic,dt,light);
      score.update(match.shown);
      voice.set(match.s.over||paused?0:.85,match.result?.runs&&match.time>0?.94:0,far);
      ui.step();
    },
    dispose(){
      if(dead)return;
      dead=true;close();match.disconnect();ui.dispose();score.dispose();
      voice.stop();actors?.dispose();job=null;
    },
  };
}

export function outside(K,id,prior){
  let entry,visit,session,closed=false;
  const g=K.G();
  function appTrip(){
    const trip=g.st.activityTrip;
    return trip&&trip.id===K.place.id&&trip.close()?trip:null;
  }
  function canWatch(distance){
    const {pos,bike,stay}=g.st;
    return K.onFoot()&&!bike&&!stay&&entry?.nearLoaded&&entry.nearGroup.visible&&
      (distance??hypot(entry.x-pos.x,entry.z-pos.z))<157&&Math.abs(pos.y-entry.y)<48&&
      Number.isFinite(entry.parkVisit?.floor(pos.x-entry.x,pos.z-entry.z));
  }
  function stop(){
    session?.dispose();session=null;visit=null;
  }
  return {
    get on(){return !!session;},
    get match(){return session?.match;},
    get watching(){return session?.watching;},
    near(x,z,out){
      const trip=appTrip();
      if(!session){
        // Keep the loading prompt ahead of stadium news until the visit
        // is ready, the player walks away or the normal wait expires.
        if(!trip?.preparing())prior?.near(x,z,out);
        return;
      }
      if(!(trip||document.pointerLockElement)||!canWatch())return;
      const open=session.open;
      out.push({kind:'visit',x,z,d:2.7,r:3,low:-1,icon:'⚾',label:K.L('야구 경기 보기'),
        quick:!!trip,run:trip?()=>{if(appTrip()===trip)open();}:open});
    },
    step(dt){
      if(closed)return;
      entry ||= g.landmarks?.get?.(id);
      if(visit&&visit!==entry?.parkVisit)stop();
      const {pos}=g.st;
      if(!entry?.parkVisit){prior?.step(dt);return;}
      const distance=hypot(entry.x-pos.x,entry.z-pos.z);
      const shown=entry.nearLoaded&&entry.nearGroup.visible&&distance<185;
      const inside=canWatch(distance);
      if(!session){
        prior?.step(dt);
        if(!inside && !(shown&&prior?.plan?.does==='league'))return;
        prior?.dispose();prior=null;
        visit=entry.parkVisit;
        session=game(g,K.THREE,K.scene,field(entry),null,appTrip,
          ()=>visit===entry.parkVisit&&canWatch());
      }
      session.step(dt,shown,inside,distance);
    },
    dispose(){closed=true;stop();prior?.dispose();},
  };
}

export function inside(K,hall){
  const {plan}=hall,{tick,dispose}=plan;
  const session=game(K.g,K.THREE,plan.group,plan.diamond(),hall);
  plan.tick=(dt,p)=>{
    tick(dt,p);
    session.step(dt,true,true,hypot(p.x,p.z));
  };
  plan.dispose=()=>{session.dispose();dispose();};
  return session;
}
