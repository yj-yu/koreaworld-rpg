import { Controls } from './controls.js';
import { autoBat, autoPitch, initial, play, swingCode, thief, source } from './rules.js';
import { teams, hosts, hitter, fielder, sideOf } from './teams.js';
import { scorebook, record, manage } from './book.js';
import { encode, decode } from './wire.js';

// The elected scorekeeper accepts a pitch and a swing only from the
// corresponding slots. Each packet stands on its own for a late arrival.
const nearest = t => Math.round(t/50)*50;
const compare = (a,b) => a.id<b.id?-1:a.id>b.id?1:0;
export class Match extends Controls {
  constructor(park,now,day) {
    super();
    this.park=park;
    this.role=0;
    this.owners=new Map();
    this.link=null;
    this.cache=new Map();
    this.leader=false;
    this.count=1;
    const options=hosts(park.id),home=options[day%options.length];
    this.start((home+1+day%9)%10,home,now);
  }
  start(away,home,now) {
    if(teams[home]?.park!==this.park.id || !teams[away] || away===home || (this.link&&(!this.leader||!this.s.over&&this.count>1)))return false;
    this.s=initial(away,home);
    this.last='';
    this.book=scorebook();
    this.begin(now+6500);
    return true;
  }
  begin(time) {
    this.t=nearest(time);
    this.resetControls();
    this.pitch=this.bat=this.command=0;
    this.steal=this.bag=this.attempt=this.target=0;
    this.plans=new Map();
    this.result=this.preview=null;
    this.seed=Math.imul(Math.round(this.t/50)+65536*(this.s.clubs[1]*10+this.s.clubs[0]+1),0x9e3779b1);
  }
  get pitcher(){return fielder(this.s,0);}
  get batter(){return hitter(this.s);}
  get mine(){return !this.link||this.leader;}
  get online(){return !!this.link;}
  choose(role){
    if(!Number.isInteger(role)||role<0||role>20||role&&this.owners.has(role)&&role!==this.role)return false;
    this.owners.delete(this.role);
    if(this.role!==role){this.drive=null;this.manual=false;this.request=null;this.holdUntil=-1;}
    this.role=role;
    this.command=this.attempt=this.target=0;
    if(role)this.owners.set(role,this.link?.id||'local');
    return true;
  }
  get canRun(){return !this.s.over&&this.role&&this.role===thief(this.s)&&!this.pitch;}
  get canField(){
    if(this.s.over||!this.role||sideOf(this.role)===this.s.half%2||this.bat)return false;
    for(let i=0;i<9;i++)if(fielder(this.s,i)===this.role)return true;
    return false;
  }
  stealBase(){
    if(!this.canRun)return false;
    this.attempt=1-this.attempt;
    return true;
  }
  aim(bag){
    if(!this.canField||!Number.isInteger(bag)||bag<0||bag>4)return false;
    this.target=bag;
    return true;
  }
  throw(code,now){
    if(this.s.over||this.role!==this.pitcher||this.command||this.pitch||this.online&&now>this.t-2100||!Number.isInteger(code)||code<1||code>125)return false;
    this.command=code;
    if(this.mine){
      if(!this.online)this.t=nearest(now+1360);
      this.pitch=code;
    }
    return true;
  }
  swing(cell,now,style=0) {
    const diff=(now-this.t)/1000;
    if(this.s.over||this.role!==this.batter||this.command||this.bat||!this.pitch||this.pitch>125||!Number.isInteger(cell)||cell<0||cell>8||diff< -1.1||diff>.19)return false;
    this.command=Math.abs(diff+.052)>.255?47:style===2?93+cell%3:
      swingCode(cell,Math.max(0,Math.min(4,2+Math.round((diff+.052)/.083))),style===1);
    if(this.mine)this.bat=this.command;
    return true;
  }
  commit(p){
    record(this.book,this.s,p);
    // Only completed plays reach the local job. Preview, replay and box
    // score rendering can all run many times for the same pitch.
    this.career?.()?.post(this,p);
    this.last=p.kind;
  }
  adopt(m){
    if(this.t!==m.t||this.s.clubs.join()!==m.state.clubs.join()){
      const next=m.state;
      const fresh=next.half===0&&!next.outs&&!next.next[0]&&!next.balls&&!next.strikes&&!next.score[0]&&!next.on.some(Boolean);
      if(fresh){this.book=scorebook();this.last='';}
      else if(this.result&&encode(this.result.s,0,0,false,0,0)===encode(next,0,0,false,0,0)){
        this.commit(this.result);
      }else this.book.partial=true;
      this.s=m.state;
      this.begin(m.t);
    } else if(this.s!==m.state){
      this.s=m.state;
      this.preview=null;
    }
    this.pitch=m.pitch;
    this.bat=m.bat;
    this.bag=m.bag;this.steal=m.steal;
  }
  peers(link,now){
    if(link!==this.link){
      this.disconnect();
      this.link=link;
      this.since=now;
    }
    const id=link.id, list=[];
    for(const peer of link.read()){
      let msg=this.cache.get(peer.token);
      if(!msg||Math.abs(now-msg.t)>75000){
        msg=decode(peer.token,now,this.park.id);
        if(this.cache.size>=80)this.cache.clear();
        if(msg)this.cache.set(peer.token,msg);
      }
      if(msg&&!msg.state.over&&now>msg.t+42500)continue;
      if(msg && peer.id!==id)list.push({...msg,id:peer.id,action:peer.action});
    }
    list.push({id,leader:this.leader,role:this.role});
    list.sort(compare);
    this.count=list.length;
    this.owners.clear();
    for(const p of list)if(p.role&&!this.owners.has(p.role))this.owners.set(p.role,p.id);
    if(this.role&&this.owners.get(this.role)!==id){this.role=0;this.command=this.attempt=this.target=0;this.request=this.drive=null;}
    const host=list.find(p=>p.leader)||list[0];
    this.leader=host.id===id&&now-this.since>=850;
    if(host.id!==id&&host.leader){
      // Ignore a delayed packet from a previous pitch of this same leader.
      if(host.id!==this.host||host.t>=this.t||host.state.over||this.s.over)this.adopt(host);
      this.host=host.id;
    }
    if(this.leader){
      this.host=id;
      this.plans.clear();
      for(const p of list){
        if(p.id===id||p.leader||p.t!==this.t||this.owners.get(p.role)!==p.id)continue;
        this.plans.set(p.role,p);
        if(p.role===this.pitcher&&p.pitch&&!this.pitch&&now<this.t-1050&&(p.pitch<=125||this.s.on[p.pitch-126]))this.pitch=p.pitch;
        if(p.role===this.batter&&p.bat&&!this.bat&&now>=this.t-1250&&now<this.t+1350)this.bat=p.bat;
      }
    }
    for(const p of list)if(p.id!==id)this.receive(p,p.id===host.id&&p.leader);
  }
  disconnect(){
    if(this.link && this.link.token===this.packet){this.link.token='';this.link.action=0;}
    this.link=null;
    this.leader=false;
    this.host=null;
    this.cache.clear();
    this.count=1;
    this.owners.clear();
    if(this.role)this.owners.set(this.role,'local');
  }
  tick(now,link=null){
    if(link)this.peers(link,now);
    else if(this.link)this.disconnect();
    const s=this.s;
    // Local pitchers can take as long as they need. Online the room
    // still has a pitch clock so that a departed player cannot stall it.
    if(!link&&!s.over&&this.role===this.pitcher&&!this.pitch&&now>this.t-3400)this.t=nearest(now+3400);
    const delta=(now-this.t)/1000;
    const previous=this.time||0;
    if(!s.over && this.mine){
      // A long lead invites a throw behind the runner. Don't interrupt
      // a human pitcher's choice, or chain pickoffs indefinitely.
      if(!this.pitch&&delta>=-2.1&&!this.owners.has(this.pitcher)&&this.last!=='returnSafe'&&thief(s)){
        const role=thief(s);
        const lead=role===this.role?this.attempt:this.plans.get(role)?.steal;
        if(source(this.seed^0x5c231)()<(lead?.24:this.owners.has(role)?0:.024))
          this.pitch=126+s.on.indexOf(role);
      }
      if(this.pitch>125)this.bat=1;
      if(!this.pitch && delta>=-(this.owners.has(this.pitcher)?1.1:2.1))this.pitch=autoPitch(this.seed,s);
      if(this.pitch&&!this.preview){
        const lead=thief(s);
        if(lead)this.steal=lead===this.role?this.attempt:this.owners.has(lead)?
          this.plans.get(lead)?.steal||0:+(source(this.seed^0x617531)()<.043);
      }
      if(this.pitch&&!this.bat) {
        if(!this.owners.has(this.batter))this.bat=autoBat(s,this.pitch,this.seed);
        else if(delta>=(link?1.35:.19))this.bat=1;
      }
    }
    // Show an incoming ball before the batter chooses to swing. Local
    // feedback is immediate. Other clients buffer a brief network delay.
    const batting=this.role===this.batter;
    this.time=delta-(link&&this.pitch<=125&&this.owners.has(this.batter)&&!batting?1.35:0);
    this.updateControl(previous);
    const choice=this.bat||(batting?this.command:0);
    if(this.pitch&&(!this.preview||this.preview.pitchCode!==this.pitch||this.preview.choice!==choice||
      this.preview.revision!==this.revision||this.preview.bag!==this.bag||this.preview.attempt!==this.steal)){
      this.actions.roster=this.book.roster;
      this.actions.lead=this.steal&&s.on[this.pitch-126]===thief(s);
      const resolve=()=>play(s,this.park,this.pitch,choice||1,this.seed,this.steal,this.bag,this.actions);
      let p=resolve();
      if(this.mine&&choice&&p.field?.glove>=0&&!p.field.steal&&!p.pick){
        const glove=fielder(s,p.field.glove);
        const target=glove===this.role?this.target:this.plans.get(glove)?.bag||0;
        if(this.bag!==target){this.bag=target;p=resolve();}
      }
      if(p.race&&this.reviewAt!=null){
        p.duration=this.reviewAt+5.5;
        p.review=p.race.out===p.race.call?'upheld':'reversed';
      }
      this.preview={...p,revision:this.revision,position:this.positions,choice,pitchCode:this.pitch,attempt:this.steal,bag:this.bag};
    }
    this.result=this.bat?this.preview:null;
    const p=this.result;
    // An unoccupied dugout can challenge a visibly close call too.
    if(this.mine&&p?.race&&this.reviewAt==null&&this.time>p.call+.35&&this.time<p.duration-.12&&
       Math.abs(p.race.margin)<.052){
      const team=s.half%2^Number(!p.race.call);
      if(![...this.owners.keys()].some(role=>sideOf(role)===team))this.review(team);
    }
    if(p && !s.over && this.mine && delta>=p.duration+(link?1.65:0)){
      const changed=p.s.half!==s.half;
      this.commit(p);
      this.s=p.s;
      manage(this.book,this.s,changed,this.owners);
      const defending=[...this.owners.keys()].some(id=>sideOf(id)!==p.s.half%2);
      const involved=defending||this.owners.has(hitter(p.s))||this.owners.has(thief(p.s));
      this.begin(now+(p.s.over?0:changed?7000:this.owners.has(fielder(p.s,0))?6900:involved?5300:3500));
      this.time=(now-this.t)/1000;
    }
    if(link){
      const a=this.leader?this.pitch:this.role===this.pitcher?this.command:0;
      const b=this.leader?this.bat:this.role===this.batter?this.command:0;
      const run=this.leader?this.steal:this.attempt,bag=this.leader?this.bag:this.target;
      if(this.sentRun!==run||this.sentBag!==bag||this.sentState!==this.s||this.sentT!==this.t||this.sentRole!==this.role||
        this.wasLeader!==this.leader||this.sentPitch!==a||this.sentBat!==b){
        this.packet=encode(this.s,this.t,this.role,this.leader,a,b,run,bag);
        this.sentRun=run;this.sentBag=bag;
        this.sentState=this.s;this.sentT=this.t;this.sentRole=this.role;
        this.wasLeader=this.leader;this.sentPitch=a;this.sentBat=b;
      }
      link.token=this.packet;
      link.action=this.actionPacket(now);
    }
  }
  get shown(){
    return this.result && (!this.replay||this.replay.done) && this.time>=this.result.call ? this.result.s : this.s;
  }
}
