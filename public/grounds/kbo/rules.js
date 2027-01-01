import { BAGS, MOUND, clamp, lerp, stride, trace, relay, distance } from './diamond.js';
import { contest, pickoff, fieldBall, routes, wideThrow, progress } from './contests.js';
import { number } from './lineup.js';
import { hitter, fielder } from './teams.js';

export const initial=(away,home)=>({
  clubs:[away,home],half:0,outs:0,balls:0,strikes:0,
  score:[0,0],next:[0,0],on:[0,0,0],over:false,
});
export const side=s=>s.half%2;
export const speeds=[148,132,119,130,143];
export const pitchCode=(type,x,y)=>1+type*25+y*5+x;
export const swingCode=(cell,beat,power=false)=>(power?48:2)+cell*5+beat;
export function location(code) {
  const n=code-1,type=Math.floor(n/25),x=n%5,y=Math.floor(n/5)%5;
  return {x,y,type,speed:speeds[type],v:(x-2)*.176,h:.748+(2-y)*.198,
    inside:x>0&&x<4&&y>0&&y<4,flight:16.9*3.6/speeds[type]};
}
export function source(seed) {
  let x=seed|0;
  return ()=>{ x=(Math.imul(1664525,x)+1013904223)|0; return (x>>>0)/4294967296; };
}
export function autoPitch(seed,s){
  const rnd=source(seed^0x5ad473ef),pick=()=>Math.floor(rnd()*3)+1;
  const x=pick(),y=pick(),edge=2*Math.round(rnd())*2;
  const n=rnd(),border=s?.balls===3?.133:s?.strikes===2?.29:.218;
  const type=rnd()<(s?.balls>=2?.48:.31)?0:1+Math.floor(rnd()*4);
  return pitchCode(type,n<border?edge:x,n>1-border?edge:y);
}
export function autoBat(s,code,seed){
  const r=source(seed^0xbafcab73),p=location(code);
  if(r()>(p.inside?(s.strikes===2?.89:.68):.26))return 1;
  if(s.on[0]&&!s.on[2]&&!s.outs&&s.strikes<2&&p.inside&&r()<.09)return r()<.5?93:95;
  const cell=clamp(p.y-1,0,2)*3+clamp(p.x-1,0,2),a=r(),b=r();
  const power=s.strikes<2&&r()<(s.next[side(s)]>=2&&s.next[side(s)]<=4?.48:.18);
  return swingCode(a<.43?cell:Math.floor(r()*9),b<.18?2:b<.51?1:b<.82?3:b<.91?0:4,power);
}
export const thief=s=>s.on[2]?0:s.on[1]||s.on[0];
const motion=()=>({moves:[0,0,0,0],starts:[0,0,0,0],outAt:[0,0,0,0],outs:0});
const pending=k=>['strike','miss','foul','ball','picked','returnSafe'].includes(k);
const bases={single:1,double:2,triple:3,homer:4,insidePark:4};

// Decide where the play is, then race the runners and the relay on the
// same clock used to draw the ball. No second roll for the call at the bag.
export function liveBall(s,d,bag=0,bunt=false){
  const plan=motion(),{moves,starts,outAt}=plan;
  let kind=d.kind,field=d;
  if(d.glove<0)return {field,kind};
  const basesFull=s.on.every(Boolean);
  if(kind==='fly'){
    plan.outs=1;moves[0]=1;outAt[0]=d.pickup;
    if(s.outs<2&&s.on[2]&&distance(d.point,BAGS[0])>66){
      field=relay(d,[bag||4]);
      starts[3]=d.pickup;
      moves[3]=1;
      plan.pace=3.35;
      if(field.legs.at(-1).bag===4&&field.arrival+.13<d.pickup+plan.pace){
        outAt[3]=d.pickup+plan.pace;plan.outs++;kind='doublePlay';
      }else kind='sacFly';
    }
    return {field,kind,plan};
  }
  const forced=[true,!!s.on[0],!!(s.on[0]&&s.on[1]),basesFull];
  const infield=d.glove<=5&&d.pickup<4;
  if(infield){
    const target=bag||(basesFull&&s.outs<2&&!bunt?4:s.on[0]&&!bunt&&s.outs<2?2:1);
    field=relay(d,[target]);
    const i=target-1,deadline=i?stride-.28:stride;
    if(forced[i]&&field.arrival<deadline){
      moves[0]=1;
      for(let k=1;k<4;k++)if(forced[k]||s.on[k-1]&&(bunt||target===1&&d.point[1]>2))moves[k]=1;
      outAt[i]=field.arrival;
      plan.outs=1;
      kind=i?'choice':'ground';
      if(i&&s.outs<2){
        field=relay(d,[target,1]);
        if(field.arrival<stride){
          outAt[0]=field.arrival;plan.outs++;kind='doublePlay';
        }
      }
      if(bunt&&!i&&s.outs<2&&moves.slice(1).some(Boolean))kind='sacBunt';
      plan.force=true;
      return {field,kind,plan};
    }
    // A throw to an empty base or a late attempt on the lead runner.
    if(d.kind==='ground')kind='choice';
  }
  // With a running start around first and second a batter can stretch a
  // drive to the gap into a triple. Race the complete cut-off to third.
  if(!infield&&kind==='double'&&relay(d,[3]).arrival>10.91){
    kind='triple';
    plan.pace=3.6;
  }
  const n=bases[kind]||1;
  moves[0]=n;
  let next=5,contested=0;
  for(let i=3;i>=1;i--){
    if(!s.on[i-1])continue;
    let dest=Math.min(4,i+n);
    if(dest<4&&dest+1<next&&!infield&&
      (d.arrival>(n+1)*stride-1.65 || s.outs===2&&d.pickup>3.9)){
      dest++;contested=i;
    }
    moves[i]=dest-i;
    if(dest!==4)next=dest;
  }
  if(!infield){
    const dest=contested?contested+moves[contested]:n===3?3:n+1;
    field=relay(d,[bag||dest]);
    if(contested&&(!bag||bag===dest)&&field.arrival+.16<moves[contested]*stride){
      outAt[contested]=moves[contested]*stride;
      plan.outs++;
      if(s.outs===2)plan.thirdAt=outAt[contested];
    }
  }
  return {field,kind,plan};
}

// The state presented to a new pitch never has three outs or an expired count.
export function settle(state,kind,plan) {
  const s={...state,next:state.next.slice(),on:state.on.slice(),score:state.score.slice()};
  const team=side(s),current=hitter(s),route=plan||motion(),{moves,outAt}=route;
  if(s.over)return {...route,s,kind:'end',runs:0};
  if(kind==='ball'&&++s.balls===4)kind='walk';
  if((kind==='strike'||kind==='miss')&&++s.strikes===3)kind='strikeout';
  if(kind==='foul'&&s.strikes<2)s.strikes++;
  const complete=!pending(kind);
  let runs=0;
  if(!plan){
    if(['fly','ground','strikeout'].includes(kind)){
      route.outs++;
      if(kind==='ground'){moves[0]=1;outAt[0]=stride;}
    }else if(kind==='walk'||kind==='hbp'){
      moves[0]=1;
      for(let i=1;i<=3&&s.on[i-1];i++)moves[i]=1;
    }else if(bases[kind]){
      [current,...s.on].forEach((id,i)=>{if(id)moves[i]=Math.min(4-i,bases[kind]);});
    }else if(complete)throw Error('Unknown play '+kind);
  }else if(kind==='strikeout')route.outs++;
  s.outs+=route.outs;
  s.on=[0,0,0];
  [current,...state.on].forEach((id,i)=>{
    if(!id||outAt[i]||(!i&&!moves[i]))return;
    if(i+moves[i]>=4){
      if(!route.thirdAt||(route.times?.[i]??moves[i]*stride)<route.thirdAt)runs++;
    }
    else s.on[i+moves[i]-1]=id;
  });
  if(s.outs===3&&route.force)runs=0;
  // On a walk-off only the winning run counts, except for a home run.
  if(team&&s.half>=17&&kind!=='homer')runs=Math.min(runs,Math.max(0,1+s.score[0]-s.score[1]));
  s.score[team]+=runs;
  if(complete)s.next[team]=(s.next[team]+1)%9;
  if(complete||s.outs===3)s.balls=s.strikes=0;
  if(team&&s.half>=17&&s.score[1]>s.score[0])s.over=true;
  if(s.outs===3){
    s.on.fill(0);
    if((!team&&s.half>=16&&s.score[1]>s.score[0]) ||
       (team&&s.half>=17&&(s.score[0]!==s.score[1]||s.half===21)))s.over=true;
    else {s.half++;s.outs=0;}
  }
  return {...route,s,kind,moves,runs,complete};
}

export function play(state,park,code,bat,seed,steal=false,bag=0,actions={}) {
  const pick=code>125?code-125:0;
  const pitch=location(pick?13:code),rnd=source(seed^0x7b4a317c);
  // Relief arms are a touch fresher. This is a simulation modifier,
  // never an estimate of a named player's ability.
  if(number(actions.roster,fielder(state,0))){
    pitch.speed+=2;pitch.flight=16.9*3.6/pitch.speed;
  }
  let kind=pitch.inside?'strike':'ball',field=null,plan,exit;
  const swing=bat>=2,power=bat>=48&&bat<93,bunt=bat>=93;
  const input=bat-(power?48:2);
  const timing=bat===47?-4:swing&&!bunt?input%5-2:0;
  if(pick){
    pitch.speed=0;pitch.flight=.24;
    ({field,kind,plan}=pickoff(state,pick,rnd,actions));
  }else if(!pitch.x&&pitch.y<4&&source(seed^0x5c0fe19)()<.092){
    // The pitch tails inside and strikes the batter. A swing takes priority.
    pitch.v=-.7;kind=swing?'miss':'hbp';
  }else if(bat===47)kind='miss';
  else if(swing){
    const cell=Math.floor(input/5),dx=pitch.x-1-cell%3,dy=pitch.y-1-Math.floor(cell/3);
    const skill=1-Math.hypot(dx,dy)*(power?.29:.233)-Math.abs(timing)*(power?.225:.18);
    if(bunt?!pitch.inside&&rnd()<.57:skill<.45)kind='miss';
    else {
      const az=bunt?(bat-94)*.56+(rnd()-.5)*.77:timing*.49+dx*.31+(rnd()-.5)*1.18;
      const angle=bunt?-15+rnd()*24:-8+rnd()*44-dy*14+(power?6:0);
      const lift=angle*Math.PI/180,speed=bunt?7+rnd()*9:((power?41:36)+rnd()*17)*skill;
      const flat=speed*Math.cos(lift);
      const traceBall=mask=>trace(park,[flat*Math.cos(az),flat*Math.sin(az),speed*Math.sin(lift)],pitch.h,mask);
      const original=traceBall(0);
      const {d,fault,bag:manual}=original.glove<0?{d:original}:fieldBall(park,traceBall,original,actions,rnd);
      exit={speed:Math.round(speed*3.6),angle:Math.round(angle)||0,metres:Math.round(distance(BAGS[0],d.ball(d.pickup)))};
      let outcome=liveBall(state,d,manual||bag,bunt);
      if(outcome.plan){
        if(fault==='throw'&&outcome.field.legs)outcome.field=wideThrow(outcome.field);
        if(d.sendAt&&!outcome.field.legs)outcome.field=relay(d,[manual||1]);
        if(outcome.field.legs||actions.runs&&Object.keys(actions.runs).length){
          outcome=routes(state,outcome,actions.runs,actions.review,actions.gloves,actions.roster);
        }
      }
      ({field,kind,plan}=outcome);
      if(fault&&plan&&plan.outs===0&&d.kind!=='fly'){
        kind='error';plan.error=original.glove;plan.fault=fault;
      }
      if(bunt&&kind==='foul'&&state.strikes===2)kind='strike';
    }
  }
  if(steal&&kind!=='hbp'&&thief(state)&&!field&&!(kind==='ball'&&state.balls===3)&&
    !(kind!=='ball'&&state.strikes===2&&state.outs===2)){
    const i=state.on[1]?2:1,point=[-1.38,pitch.v,pitch.h];
    const glove={glove:1,point,pickup:.06,steal:true,ball:t=>lerp([0,pitch.v,pitch.h],point,t/.06)};
    field=relay(glove,[i+1]);
    plan=motion();
    plan.starts[i]=-pitch.flight;
    plan.moves[i]=1;
    plan.pace=(i===1?2.18:1.77)+rnd()*.63-(number(actions.roster,thief(state))?.09:0);
    const race=contest(i+1,field.arrival+.09,plan.pace-pitch.flight);
    if(Math.abs(race.margin)<.24)plan.race=race;
    if(actions.review?race.out:race.call){
      plan.outAt[i]=plan.pace-pitch.flight;plan.outs=1;plan.steal='caught';
    }else plan.steal='stolen';
  }
  const result=settle(state,kind,plan);
  const running=result.pace||(kind==='homer'?5:stride);
  const runTime=Math.max(...result.moves.map((n,i)=>result.outAt[i]||result.times?.[i]||n*running+result.starts[i]));
  const call=pick?Math.max(result.race.at,.9):kind==='homer'?field.pickup:field?.arrival?
    (kind==='fly'&&!field.sendAt?field.pickup:Math.max(field.arrival,runTime)):.27;
  const eligible=result.race&&Math.abs(result.race.margin)<.24;
  if(result.race&&!eligible)delete result.race;
  const duration=Math.max(1.65,runTime+.5,(field?.arrival||0)+.8,call+(eligible?2.0:.95));
  function ball(t){
    const f=clamp(1+t/pitch.flight);
    if(pick)return field.ball(t);
    if(t<0){
      const bend=4*f*(1-f);
      return [16.9*(1-f),.36*(1-f)+pitch.v*f+[0,.32,.09,-.18,-.24][pitch.type]*bend,
        2.11*(1-f)+pitch.h*f+[.13,.23,.56,.41,.21][pitch.type]*bend];
    }
    if(field)return field.ball(t);
    if(pitch.v===-.7)return [-.15-1.4*clamp(t),-.7+1.8*clamp(t),Math.max(.04,pitch.h-4.9*t*t)];
    if(t<.06)return lerp([0,pitch.v,pitch.h],[-1.38,pitch.v,pitch.h],t/.06);
    const back=clamp((t-.46)/1.05);
    return [-1.38+(MOUND+1.38)*back,pitch.v*(1-back),pitch.h+(1.61-pitch.h)*back+4.2*back*(1-back)];
  }
  return {...result,ball,field,pitch,swing,timing,call,duration,running,bunt,power,exit};
}

export function runner(p,i,t) {
  if(p?.pick===i&&(!p.outAt[i]||t<p.outAt[i]))return p.back(t);
  const count=p?.moves[i]||0;
  if(p?.outAt?.[i]&&t>=p.outAt[i]&&(!p.review||t>p.outAt[i]+.5))return null;
  const step=count?clamp((t-(p.starts?.[i]||0))/(p.speeds?.[i]||p.running),0,count):0;
  const run=p?.commands?.[i];
  const at=run&&t>=run.when?run.dir<0?Math.max(i+count,progress(run,t)):clamp(progress(run,t),i,i+count):i+step;
  if(at>=4)return null;
  const base=Math.floor(at),next=BAGS[(base+1)%4];
  const from=base?BAGS[base]:[-.22,-.87];
  return lerp(from,next,at-base);
}
