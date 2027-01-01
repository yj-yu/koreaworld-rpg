// Players, officials and fans use the same bodies, faces, clothes and recorded
// movement as residents. Only the ball and sports equipment belong to the park.
import { teams, sideOf, orderOf } from './teams.js';
import { number } from './lineup.js';
import { stands } from './stands.js';
import { UMPIRES } from '../baseball.js';
import { clamp } from './diamond.js';

const {sin,cos,PI,hypot,atan2}=Math;
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const action='kbo_play';

export function uniform(look,clubs,key,reserve=0){
  const fan=key>24, ump=key>20&&!fan;
  const side=fan?key%2:ump?0:sideOf(key);
  const club=teams[clubs[side]];
  // An identity belongs to the batting order, even while fielding.
  const id=key>20?'kbo-'+key:'kbo-'+club.code+'-'+(reserve?'bench-'+reserve:orderOf(key));
  const seed=look.hashOf(id)>>>0;
  const age=ump?36+seed%18:fan?19+seed%43:21+seed%15;
  const profile=look.archAvatar({uuid:id,age},fan&&seed%2?'kr-office-f':'kr-office-m');
  delete profile.trim;delete profile.outer;profile.acc={};
  const cap=ump?'#151c26':hex(club.cap);
  const jersey=ump?'#242d3a':fan?hex(seed%3?club.trim:club.away):side?'#f6f4eb':hex(club.away);
  const pants=ump?'slacks #535a64':fan?'jeans #3e526e':'track-pants '+(side?'#f5f3eb':'#bdc5cd');
  const gear={
    outfit:{wear:[pants,(fan?'tee ':'polo ')+jersey],shoes:'runners '+(fan?'#dddeda':ump?'#121419':hex(club.trim))},
  };
  if(!ump&&!fan&&side&&['LG','KIW'].includes(club.code))gear.outfit.pattern={polo:'pin'};
  if(!fan||seed%3)gear.hat=['cap',cap];
  return {profile,opts:{id,age,gear}};
}

// Targets are in the actor's own frame (+x left, +z forward), in metres.
// The bat and mitt use the very same targets as the two-arm IK solver.
function reach(o,side,point,grip=false){
  o.hand(side,{point,hand:grip?'shaft':'cup',via:grip?'grip':'palm',
    palm:grip?[-1,0,0]:[-.42,0,1],fingers:[0,1,.28],pole:[.76,-1,-.48]});
}
export function motion(o){
  const a=o.arg;
  if(a.run)return; // keep the recorded running clip, including the arm swing
  const {down,turn,lean,lift,mitt,hand,bat}=a;
  if(down)o.hips(0,-down,-down*.4);
  if(lift)o.knee('L',1.36*lift,1.1*lift,.14*lift);
  o.spine(lean,turn);
  o.head(-lean*.76,bat?1.24-turn*.82:-turn*.78);
  if(bat){
    const {at,axis}=bat;
    reach(o,'L',at,true);
    reach(o,'R',at.map((v,i)=>v+.092*axis[i]),true);
  }else{
    if(mitt)reach(o,'L',mitt);
    if(hand)reach(o,'R',hand,true);
  }
}

export function batting(step,bunt,height){
  const cut=bunt?clamp(step*3):sin(step*PI);
  const sweep=bunt?0:step*PI;
  const tilt=.22+cut*(PI/2-.22+.65*(.99-height));
  const angle=bunt?0:(step-.5)*PI*1.37;
  return {
    at:[bunt?-.02:-.31*cos(sweep),1.39+cut*(.33*(height-.99)-.4),.31+.085*cut],
    axis:[sin(angle)*sin(tilt),cos(tilt),cos(angle)*sin(tilt)],angle,tilt,
  };
}

function stance(a,q,pic,match){
  const i=q.i%13,t=match.frameTime??match.time,p=match.preview,d=p?.field;
  a.run=false;a.lift=a.turn=a.lean=a.down=0;a.bat=a.mitt=a.hand=null;
  if(pic.batter===q){
    a.bat=batting(pic.step,p?.bunt,p?.pitch.h??.99);
    a.down=.09;a.lean=.13;a.turn=-.31+.95*pic.step;
  }else if(i>=9){
    a.run=a.speed>.4;a.lean=.17;a.down=.08;
  }else if(q.official){
    if(q.plate){a.down=.22;a.lean=.39;}
  }else if(i===0&&t<.04){
    const {wind,arm,throwing}=pic;
    a.lift=wind;a.turn=-wind*.87+.49*throwing;
    a.lean=.35*throwing-.11*wind;a.down=.09*throwing;
    a.mitt=[.09+.28*arm,1.27+.13*wind-.26*throwing,.39+.15*arm-.24*throwing];
    a.hand=[-.04-.35*arm,1.32+.24*wind+.53*arm+.27*throwing,.42-.75*arm+.77*throwing];
  }else{
    const take=q.pose?.receive,send=q.pose?.send;
    const squat=i===1&&!send&&!take&&a.speed<.6;
    if(!take&&!send&&!squat&&a.speed>.7){a.run=true;return;}
    a.down=squat?.51:.105;a.lean=squat?.29:.22;
    a.mitt=squat?[.14,.81,.43]:[.28,.85,.36];
    if(squat){
      const k=clamp((t+.21)/.26)*(1-clamp((t-.31)/.25));
      a.mitt=[.14-k*((p?.pitch.v||0)+.14),.81+k*((p?.pitch.h??.81)-.81),.43];
      a.hand=[-.28,.66,.29];
    }
    if(take){
      a.down+=take.k*clamp(1-take.h)*.33;
      a.lean+=take.k*.34*clamp(1-take.h);
      a.mitt=[.23,.85+take.k*(clamp(take.h,.14,1.9)-.85),.39];
    }
    if(send){
      a.turn=send.back*-.72+.63*send.follow;
      a.mitt=[.31,1.1,.34];a.hand=[-.41,1.21+.56*send.back,.32-.69*send.back+.31*send.follow];
    }
  }
}

export function residents(game,parent,clubs,park,low){
  const slots=new Map();
  let stage,room,crowd,people;
  let gone=false,loading=0,clock=0,frame=0,library;
  const needed=()=>!gone;
  const fans=park.seats.slice(0,low?8:20);
  const seat={sit:true,st:{seatHeight:.45}};
  function refresh(){
    const next=people?.stageNow();
    if(stage===next)return;
    crowd?.dispose();crowd=null;
    stage=next;
    if(!stage)return;
    if(park.dome){
      room=game.st.home.scene;
      stage.guest=room;stage.room(room,5);
    }
    if(fans.length)crowd=stands(stage,parent,park.seats.slice(0,low?65:165),slots,fans.length);
  }
  async function dress(slot){
    loading++;
    try{
      library??=Promise.all([game.avatar?.makeDouble?game.avatar:game.ensureAvatar?.(),
        import('../../avatar/look.js'),import('../../people/gestures.js'),import('../../people/stage.js')]);
      const [mgr,look,{GESTURES},engine]=await library;
      if(gone||!mgr)return;
      GESTURES[action]??={name:action,seconds:0,ease:.09,run:motion};
      const {profile,opts}=uniform(look,clubs,slot.key,slot.reserve);
      const d=await mgr.makeDouble(profile,{...opts,stillNeeded:()=>needed()&&slots.get(slot.key)===slot});
      if(!d)return;
      if(gone||slots.get(slot.key)!==slot){d.dispose();return;}
      people=engine;
      d.obj.visible=false;
      d.obj.name=opts.id;
      if(slot.key>24){
        d.seldom=true;d.away={clip:'sit',hips:.54};
      }
      parent.add(d.obj);slot.d=d;
    }catch(error){
      if(!gone)console.warn('[kbo] player wardrobe',error);
    }finally{
      loading--;slot.wait=false;slot.retry=clock+6;
    }
  }

  function use(key,reserve=0){
    let a=slots.get(key);
    if(a&&a.reserve!==reserve){a.d?.dispose();a=null;}
    if(!a){a={key,reserve,speed:0};slots.set(key,a);}
    if(!a.d&&!a.wait&&loading<3&&clock>=(a.retry||0)){
      a.wait=true;void dress(a);
    }
    return a;
  }
  function move(q,pic,match,dt){
    const a=use(q.role,number(match.book?.roster,q.role)),d=a.d;
    if(!d)return;
    const obj=d.obj,dx=q.v-obj.position.x,dz=-q.u-obj.position.z;
    const dist=hypot(dx,dz);
    a.speed=a.frame===frame-1&&dist<5&&dt?Math.min(8,dist/dt):0;
    a.frame=frame;
    stance(a,q,pic,match);
    a.yaw=a.run?atan2(dx,dz):a.bat?PI/2:atan2(q.aim[1]-q.v,q.u-q.aim[0]);
    obj.position.set(q.v,q.y,-q.u);obj.rotation.y=a.yaw;
    obj.visible=q.role!==pic.eyeRole;
    if(!obj.visible)return;
    const b=d.body;
    if(b){
      const live=!!a.bat||(q.official?q.plate:q.i%13<2||q.pose);
      b.handTool=!!live;
      b.hold=live&&b.seen&&b.distance>=38?2:-1;
    }
    if(a.acts!==d.acts){
      a.acts=d.acts;
      a.Chest=a.Head=null;
      a.acts?.start(action,{arg:a});
    }
    d.step(dt,a.run?a.speed:0);
    // A casual idle can turn the whole torso away from the plate.
    if(b&&!a.run)b.clip='stand';
  }
  return {
    draw(match,pic,dt){
      if(gone||!game)return;
      clock+=dt;frame++;
      refresh();
      for(const a of slots.values())if(a.d&&a.key<=24)a.d.obj.visible=false;
      // Start the plate group first. Keep one body per player as sides change.
      if(pic.batter)move(pic.batter,pic,match,dt);
      for(const q of pic.players)if(q!==pic.batter)move(q,pic,match,dt);
      UMPIRES.forEach(([u,v],i)=>move({role:21+i,i:0,official:true,plate:!i,u,v,y:0,
        aim:i?pic.target:[18,0]},pic,match,dt));
      crowd?.step(game.camera.position,clock);
      for(let j=0;j<fans.length;j++){
        const a=use(25+j),d=a.d;
        if(!d)continue;
        if(match.result?.runs&&match.time>0&&a.cheer!==match.result){
          a.cheer=match.result;d.acts?.start('clap');
        }
        if(!d.obj.visible){
          const [x,y,z,yaw]=fans[j];
          d.obj.position.set(x,y,z);d.obj.rotation.y=yaw??atan2(-x,-18-z);d.obj.visible=true;
        }
        if(!a.next||clock>=a.next){
          d.step(.18,0,undefined,seat);a.next=clock+.18;
        }
      }
    },
    get:key=>slots.get(key),
    dispose(){
      gone=true;
      crowd?.dispose();
      for(const a of slots.values())a.d?.dispose();
      slots.clear();
      if(room&&stage?.guest===room){stage.guest=null;stage.room(game.scene);}
    },
  };
}
