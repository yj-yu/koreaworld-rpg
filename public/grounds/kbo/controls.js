import { BAGS, FIELD, clamp, defense, distance, stride, wallCrossing } from './diamond.js';
import { fielder, sideOf, orderOf } from './teams.js';
import { progress } from './contests.js';
import { packStaff, unpackStaff, left, useReview } from './lineup.js';
import { change } from './book.js';
import { packet, unpack } from './wire.js';

const hundred=x=>Math.round(x*100);
const position=(s,role)=>FIELD.findIndex((_,i)=>fielder(s,i)===role);
const who=(m,role)=>role===m.batter?0:role?m.s.on.indexOf(role)+1||-1:-1;
const kind={staff:0,move:1,throw:2,run:3,dive:4,bench:5,appeal:6,review:7};
const slotTime=t=>Math.round(t*100)/100;

// The player can take over from the automatic route at any instant before
// contact with the glove. Field coordinates and clocks are metres and seconds.
export class Controls {
  resetControls(){
    this.actions={gloves:{},runs:{}};
    // Actions also contain inputs received from other players. Keep
    // local credit separate when a seat changes hands during a play.
    this.localRun=this.localCatch=0;
    this.positions={};
    this.revision=0;
    this.reviewAt=null;
    this.request=null;
    this.drive=null;
    this.sinceMove=0;
    this.replaced=new Set();
    this.holdUntil=-1;
  }
  get index(){return this.role?position(this.s,this.role):-1;}
  get base(){return who(this,this.role);}
  get onPlay(){
    const p=this.result;
    return !!(p&&p.field?.raw&&!p.pick&&!this.s.over&&this.reviewAt==null&&this.time>=0&&this.time<p.call);
  }
  get canMove(){
    if(!this.onPlay)return false;
    const i=this.index;
    if(i<0)return false;
    if(this.actions.gloves[i])return true;
    // Do not rewrite a completed AI catch when a movement key arrives late.
    const d=this.result.field;
    return !(i===d.glove&&this.time>=d.pickup||d.legs?.some(l=>l.receiver===i&&this.time>=l.arrival));
  }
  get running(){
    const i=this.base,p=this.result;
    return this.onPlay&&this.time<20&&i>=0&&(!p.outAt[i]||this.time<p.outAt[i])&&
      (p.field.kind!=='fly'||i>0&&this.s.outs<2&&this.time>=p.field.pickup);
  }
  get holding(){
    const g=this.actions.gloves[this.index];
    return !!(this.canMove&&g?.grab&&!g.throwAt&&this.time<g.grab+3.6&&(this.result.field.glove===this.index||g.receive));
  }
  get diving(){return !!(this.result?.pick===this.base&&this.time>=-.95&&this.time<this.result.field.arrival&&this.actions.dive==null);}
  get canChallenge(){
    const p=this.result;
    return !!(this.role&&p?.race&&this.reviewAt==null&&this.time>=p.call&&this.time<p.duration&&
      left(this.book.roster[sideOf(this.role)],this.s.half)&&sideOf(this.role)===(this.s.half%2^Number(!p.race.call)));
  }
  get replay(){
    if(this.reviewAt==null||!this.result?.race)return;
    const elapsed=this.time-this.reviewAt;
    return {elapsed,at:this.result.race.at+clamp(elapsed-2,-2,1.6)*.25,done:elapsed>=3.6};
  }
  get frameTime(){const r=this.replay;return r&&!r.done?r.at:this.time;}
  get hasControl(){return this.canMove||this.running||this.diving||this.canChallenge;}
  changePlayer(role,actor=this.role){
    if(!Number.isInteger(role)||role<1||role>20||this.s.over||this.pitch||this.online&&
       (!actor||sideOf(actor)!==sideOf(role)||this.owners.has(role)&&role!==actor))return false;
    const side=sideOf(role),row=this.book.roster[side],arm=!orderOf(role);
    if((arm?row.arms:row.bench.length)>=3)return false;
    if(this.mine)return change(this.book,this.s,role);
    this.request={type:kind.bench,data:role+21*(arm?row.arms:row.bench.length)};
    return true;
  }
  pickoff(base,now){
    if(!Number.isInteger(base)||base<1||base>3||!this.s.on[base-1]||this.s.over||
        this.role!==this.pitcher||this.command||this.pitch||this.online&&now>this.t-2100)return false;
    this.command=125+base;
    if(this.mine){
      if(!this.online)this.t=Math.round((now+1350)/50)*50;
      this.pitch=this.command;this.bat=1;
    }
    return true;
  }
  dive(){
    if(!this.diving)return false;
    this.actions.dive=slotTime(Math.max(-.12,this.time));
    this.revision++;
    return true;
  }
  challenge(){
    if(!this.canChallenge)return false;
    if(!this.mine){this.request={type:kind.appeal,data:1};return true;}
    return this.review(sideOf(this.role));
  }
  review(team){
    const p=this.result,r=p?.race;
    if(!r||this.reviewAt!=null||team!==(this.s.half%2^Number(!r.call))||this.time<p.call-.15||
      !useReview(this.book.roster[team],this.s.half,r.call!==r.out))return false;
    this.reviewAt=slotTime(this.time);
    this.actions.review=true;
    this.revision++;
    return true;
  }
  run(dir){
    if(!this.running||![1,-1].includes(dir))return false;
    const t=this.time,i=this.base,p=this.result,old=this.actions.runs[i];
    const at=clamp(old?progress(old,t):i+Math.min(p.moves[i],(t-p.starts[i])/(p.speeds?.[i]||p.pace||stride)),i,i+p.moves[i]);
    if(at>=4||dir<0&&!i&&at<=1)return false;
    const bound=p.field.kind!=='fly'&&this.s.on.slice(0,i).every(Boolean)?i+1:i;
    const next=dir>0?Math.floor(at+.015)+1:Math.floor(at+.015);
    const run={at:Math.round(at*1000)/1000,when:slotTime(t),dir:next<bound||dir>0?1:-1};
    if(run.at===bound&&dir<=0)run.dir=0;
    run.goal=clamp(Math.max(next,bound),i,4);
    if(run.dir>0&&next>4||old?.dir===run.dir&&Math.abs(at-old.at)<.005)return false;
    this.localRun=this.role;
    this.actions.runs[i]=run;
    this.revision++;
    return true;
  }
  // Holding forward through the last four metres rounds the bag.
  // Releasing before that leaves the runner on the current target.
  roundBase(){
    const i=this.base,run=this.actions.runs[i];
    if(!run||run.dir!==1||run.goal===4||!this.running)return;
    if(progress(run,this.time)<run.goal-.15||this.result.moves[i]+i<run.goal)return;
    run.goal++;
    this.revision++;
  }
  steer(x,y){
    if(!this.canMove||!Number.isFinite(x+y)||this.actions.gloves[this.index]?.grab)return false;
    this.takeOver();
    const len=Math.max(1,Math.hypot(x,y));
    this.drive=[x/len,y/len];
    return true;
  }
  takeOver(){
    const i=this.index;
    if(!this.actions.gloves[i]){
      this.positions[i]=defense(i,this.result,this.time).slice(0,2);
      this.actions.gloves[i]={};this.revision++;
      this.sinceMove=this.time;
    }
  }
  catchBall(){
    if(!this.canMove||this.actions.gloves[this.index]?.grab)return false;
    this.takeOver();
    this.holdUntil=this.time+.67;
    return true;
  }
  sendTo(bag){
    if(!this.holding||!Number.isInteger(bag)||bag<1||bag>4)return false;
    const hand=this.actions.gloves[this.index];
    hand.bag=bag;hand.throwAt=slotTime(Math.max(hand.grab+.32,this.time+.17));
    this.revision++;
    return true;
  }
  updateControl(previous){
    if(!this.canMove)return;
    const i=this.index;
    if(this.manual&&!this.actions.gloves[i])this.takeOver();
    const hand=this.actions.gloves[i],p=this.positions[i],d=this.result.field;
    if(!p||!hand||hand.grab)return;
    const [x,y]=this.drive||[0,0];
    // Direction is relative to the player's actual view. Sweep both the
    // glove and the ball so a low frame rate cannot skip a line drive.
    const [a,b]=this.heading||[-1,0];
    const start=Math.max(this.sinceMove,previous,0),end=this.time;
    const n=clamp(Math.ceil((end-start)*120),1,120),step=clamp(end-start,0,.3)/n*7.7;
    for(let j=1;j<=n;j++){
      const q=[p[0]+(a*y-b*x)*step,p[1]+(b*y+a*x)*step];
      if(q[0]>=-5&&Math.abs(q[1])<=q[0]+9&&distance(q,BAGS[0])<134&&
        (q[0]<46||!wallCrossing(p,q,this.park.walls))){p[0]=q[0];p[1]=q[1];}
      const time=slotTime(start+(end-start)*j/n);
      if(time<.12||time>this.holdUntil)continue;
      const leg=d.legs?.find(l=>l.receiver===i&&time>=l.arrival-.005&&time<l.arrival+.1);
      if(leg&&distance(p,leg.target)<1.45){
        hand.grab=slotTime(leg.arrival);hand.receive=true;
        this.positions[i]=leg.target.slice(0,2);this.revision++;
        break;
      }
      if(time>d.pickup)continue;
      const ball=d.raw(time);
      if(ball[2]>2.45||distance(ball,p)>1.35)continue;
      hand.grab=time;
      this.positions[i]=ball.slice(0,2);this.revision++;
      break;
    }
    if(hand.grab)this.localCatch=this.role;
    this.sinceMove=end;
  }
  actionPacket(now){
    const send=(type,data)=>packet(this.t,this.role,type,data);
    if(this.pitch&&this.request?.type===kind.bench)this.request=null;
    if(this.request)return send(this.request.type,this.request.data);
    const meta=()=>send(kind.staff,packStaff(this.book.roster));
    if(this.leader&&this.reviewAt!=null&&Math.floor(now/220)%2===0)return send(kind.review,hundred(this.reviewAt));
    if(this.leader&&Math.floor(now/180)%6===0)return meta();
    const i=this.index,g=this.actions.gloves[i],p=this.positions[i];
    if(g?.grab)return send(kind.throw,((hundred(g.grab)+(g.receive?2048:0))*2048+hundred(g.throwAt||0))*5+(g.bag||0));
    if(p&&g)return send(kind.move,(Math.round((p[0]+10)*10)*2048+Math.round((p[1]+101)*10))*512+Math.min(511,Math.round(this.time*25)));
    const run=this.actions.runs[this.base];
    if(run)return send(kind.run,((hundred(run.when)*4001+Math.round(run.at*1000))*3+run.dir+1)*5+run.goal);
    if(this.actions.dive!=null&&this.base===this.result?.pick)return send(kind.dive,100+hundred(this.actions.dive));
    return this.leader?meta():0;
  }
  receive(peer,host){
    const {role}=peer;
    if(peer.t!==this.t||!peer.action||!host&&(!role||this.owners.get(role)!==peer.id))return;
    const msg=unpack(peer.action,this.t,role);
    if(!msg)return;
    const {type,data}=msg;
    if(host&&type===kind.staff){
      const roster=unpackStaff(data);
      if(!roster||packStaff(this.book.roster)===data)return;
      roster.forEach((row,j)=>{
        const old=this.book.roster[j],id=j*10+1;
        for(let i=old.arms;i<row.arms;i++)change(this.book,this.s,id);
        for(const pos of row.bench.slice(old.bench.length))change(this.book,this.s,id+pos);
      });
      this.book.roster=roster;this.revision++;
      if(this.request?.type===kind.bench)this.request=null;
      return;
    }
    if(host&&type===kind.review&&this.reviewAt==null&&data<=3000){
      this.reviewAt=data/100;this.actions.review=true;this.request=null;this.revision++;return;
    }
    if(!role||this.owners.get(role)!==peer.id)return;
    if(type===kind.bench&&this.leader&&!this.replaced.has(role)){
      const target=data%21,row=this.book.roster[sideOf(role)];
      if((orderOf(target)?row.bench.length:row.arms)===Math.floor(data/21)&&this.changePlayer(target,role))this.replaced.add(role);
    }
    if(type===kind.appeal&&this.leader)this.review(sideOf(role));
    if(!this.pitch||this.reviewAt!=null)return;
    const i=position(this.s,role),base=who(this,role);
    if(type===kind.dive&&base>0&&this.pitch===125+base&&data>=88&&data<200&&this.actions.dive==null){
      this.actions.dive=(data-100)/100;this.revision++;
    }
    if(type===kind.run&&base>=0){
      const goal=data%5,at=Math.floor(data/15)%4001/1000,dir=Math.floor(data/5)%3-1,when=Math.floor(data/60015)/100;
      const last=this.actions.runs[base];
      if(when>22||when>this.time+1.9||at<base||at>base+when/3+.07||goal<base||when<(last?.when??-1)||when===last?.when&&goal<=last.goal)return;
      this.actions.runs[base]={at,dir,when,goal};this.revision++;
    }
    if(i<0)return;
    const last=this.actions.gloves[i];
    if(type===kind.move&&!last?.grab){
      const tick=data%512,point=[Math.floor(data/1048576)/10-10,Math.floor(data/512)%2048/10-101];
      if(tick<=(last?.tick??-1)||tick/25>this.time+1.9||distance(point,FIELD[i])>2+tick/25*8)return;
      this.positions[i]=point;this.actions.gloves[i]={tick};
      if(!last)this.revision++;
    }else if(type===kind.throw&&!last?.throwAt){
      const code=Math.floor(data/10240),receive=code>=2048;
      const bag=data%5,grab=code%2048/100,throwAt=Math.floor(data/5)%2048/100;
      if(grab<.12||grab>(receive?18:11)||grab>this.time+1.9||bag&&throwAt<grab+.29||!bag&&throwAt||last?.grab===grab&&!bag)return;
      this.actions.gloves[i]={grab,throwAt,bag,...(receive?{receive:true}:{})};
      delete this.positions[i];this.revision++;
    }
  }
}
