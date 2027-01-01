// The umpire sees tenths, replay uses the same continuous times that
// animate the glove and the runner. Only the closest contested bag is
// reviewable. A tie at full resolution belongs to the runner.
import { number } from './lineup.js';
import { BAGS, FIELD, MOUND, clamp, distance, lerp, relay, stride, possession } from './diamond.js';

export function contest(bag,ball,foot,force=false){
  const margin=foot-ball;
  const out=margin>0;
  const sameFrame=Math.round(ball*10)===Math.round(foot*10);
  const call=sameFrame?!force:out;
  return {bag,ball,foot,force,out,call,margin,at:Math.max(ball,foot)};
}
export function pickoff(state,base,rnd,actions){
  const point=[MOUND,0,1.54],dest=BAGS[base],receiver=[0,2,4,5][base];
  const arrival=distance(point,dest)/34+.06;
  const field={glove:0,pickup:0,release:0,arrival,point,receiver,target:dest,kind:'pick',
    legs:[{from:0,time:-.24,point,target:dest,bag:base,receiver,release:0,arrival}],
    ball(t){
      const f=clamp(t/arrival),p=lerp(point,[...dest,.38],f);
      p[2]+=4.9*arrival*arrival*f*(1-f);
      return p;
    }};
  const jump=actions.lead?1.1:0;
  const lead=1.88+rnd()*1.31+jump;
  const react=actions.dive==null?.125+rnd()*.19:Math.max(-.12,actions.dive);
  const foot=react+lead/7.15;
  const race=contest(base,arrival+.09,foot);
  const out=actions.review?race.out:race.call;
  const back=t=>lerp(dest,BAGS[(base+1)%4],lead/27.43*clamp((t+1.12)/.58)*(1-clamp((t-react)/(foot-react))));
  const plan={moves:[0,0,0,0],outAt:[0,0,0,0],starts:[0,0,0,0],outs:Number(out),race,pick:base,back};
  if(out)plan.outAt[base]=race.ball;
  return {kind:out?'picked':'returnSafe',field,plan};
}

// The first touch wins. Re-trace without fielders who broke from their
// automatic route. A late glove cannot turn a bounce into a fly out.
export function fieldBall(park,traceBall,original,actions,rnd){
  const gloves=actions.gloves||{};
  let mask=0;
  for(const k in gloves)mask|=1<<k;
  let d=mask?traceBall(mask):original;
  for(const [id,g] of Object.entries(gloves)){
    const t=g.grab;
    if(g.receive||!t||t>d.pickup||!d.raw||t<.12)continue;
    const p=d.raw(t),i=+id;
    if(p[2]>2.45||distance(FIELD[i],p)>1.6+7.8*t)continue;
    d=possession(park,d,i,t);
  }
  const missed=gloves[original.glove]&&original.pickup<d.pickup-.15;
  const ordinary=original.kind==='ground'||original.kind==='fly';
  // A routine ball goes off the glove, or the throw pulls the receiver
  // off the bag. Charge an error only when the extra time costs an out.
  const chance=rnd(),error=ordinary&&!mask&&chance<.026;
  let fault=missed&&ordinary?'miss':error?chance<.015?'bobble':'throw':'';
  if(fault==='bobble'){
    const p=original.point,t=original.pickup;
    const q=[p[0]+1.3,p[1]+.65,.04];
    const raw=time=>{
      if(time<t)return original.raw(time);
      const f=clamp((time-t)/1.3),b=lerp(p,q,f);
      b[2]+=1.9*f*(1-f);return b;
    };
    d=possession(park,{raw,bounce:t,wall:original.wall},original.glove,t+1.56);
  }
  const holder=gloves[d.glove];
  if(holder?.grab&&Math.abs(holder.grab-d.pickup)<.001){
    d.sendAt=holder.throwAt||d.pickup+3.6;
    d.held=!holder.throwAt;
  }
  return {d,fault,bag:holder?.bag||0};
}
export function wideThrow(field){
  const leg=field.legs[0],time=leg.arrival,off=[leg.target[0]+1.9,leg.target[1]+2.4,.1];
  const arrival=time+1.45;
  const ball=t=>{
    if(t<leg.release)return field.ball(t);
    if(t>=time)return lerp(off,[...leg.target,1.12],(t-time)/1.45);
    const f=clamp((t-leg.release)/(time-leg.release)),p=lerp([...leg.point.slice(0,2),1.48],off,f);
    p[2]+=4.9*(time-leg.release)**2*f*(1-f);
    return p;
  };
  return {...field,ball,arrival,legs:[{...leg,arrival}],target:leg.target,receiver:leg.receiver};
}

// A human covering a bag must still be there with the glove open.
// A missed relay is a live loose ball, not an out at an empty base.
export function coverage(field,gloves){
  if(!field.legs||!gloves)return field;
  const legs=[];
  for(const leg of field.legs){
    legs.push(leg);
    const g=gloves[leg.receiver];
    if(!g||leg.receiver===field.glove)continue;
    const {arrival,target,receiver}=leg,point=[...target,1.12];
    const caught=g.receive&&Math.abs(g.grab-arrival)<.12;
    if(!caught){
      legs[legs.length-1]={...leg,loose:true};
      const span=Math.max(1,distance(leg.point,target));
      const off=[target[0]+4*(target[0]-leg.point[0])/span,target[1]+4*(target[1]-leg.point[1])/span,.04];
      const ball=t=>{
        if(t<=arrival)return field.ball(t);
        const f=clamp((t-arrival)/.56),q=lerp(point,off,f);
        q[2]+=.75*f*(1-f);
        return q;
      };
      return {...field,ball,legs,arrival:arrival+2,missed:receiver};
    }
    if(!g.bag)return {...field,legs,arrival:arrival+3.6,
      ball:t=>t<arrival?field.ball(t):point};
    const next=relay({glove:receiver,point,pickup:arrival,sendAt:g.throwAt,ball:field.ball},[g.bag]);
    return {...field,legs:[...legs,...next.legs],arrival:next.arrival,ball:next.ball};
  }
  return field;
}

export const pace=3.54;
export function progress(run,t){
  return clamp(run.at+(t-run.when)*run.dir/pace,0,4);
}
export function finishTime(run,bag){
  return run.when+Math.abs(bag-run.at)*pace;
}
// Keep the running order, including when two runners want the same bag.
// The batter must go to first. A runner with a force behind must advance.
export function routes(s,play,commands,review,gloves,roster){
  let {plan,kind,field}=play;
  const moves=plan.moves,starts=plan.starts;
  const air=field.kind==='fly',times=[],legs=field.legs||[];
  const forced=[true,!!s.on[0],!!(s.on[0]&&s.on[1]),s.on.every(Boolean)];
  const running=plan.pace||stride;
  let next=5,extra=0;
  plan.speeds=[];
  for(let i=3;i>=0;i--){
    if(i&&!s.on[i-1]||air&&(!i||s.outs===2))continue;
    const run=commands?.[i],low=i+Number(!air&&forced[i]);
    const dest=run?.goal??(run?(run.dir>0?Math.ceil(run.at+.005):Math.floor(run.at+.005)):i+moves[i]);
    const end=clamp(dest,low,Math.min(4,next-1));
    if(end!==4)next=end;
    if(run&&end>i+moves[i])extra=end;
    moves[i]=end-i;
    plan.speeds[i]=running-(i&&number(roster,s.on[i-1])?.15:0);
    times[i]=run?finishTime(run,end):starts[i]+moves[i]*plan.speeds[i];
  }
  // Throw ahead when a runner tries for another base. A throw already
  // in flight must first reach its original receiver.
  if(extra&&legs.length&&legs.at(-1).bag!==extra&&!field.sendAt){
    field=relay(field,[...legs.filter(l=>l.bag).map(l=>l.bag),extra]);
    play.field=field;
  }
  field=coverage(field,gloves);
  play.field=field;
  const outs=air?[{i:0,time:field.pickup}]:[],races=[];
  for(const leg of field.legs||[]){
    if(!leg.bag||leg.loose)continue;
    // A relay through an unoccupied bag isn't a tag. A runner can be
    // forced only at the first bag he is obliged to touch.
    for(let i=0;i<4;i++){
      if(i&&!s.on[i-1]||air&&!i||leg.bag<=i||leg.bag>moves[i]+i)continue;
      const force=!air&&forced[i]&&leg.bag===i+1&&!outs.some(o=>o.i<i);
      const run=commands?.[i];
      let foot=times[i]-(moves[i]+i-leg.bag)*(run?pace:plan.speeds[i]);
      if(!run&&force&&i)foot-=.28;
      const r=contest(leg.bag,leg.arrival+(force?0:.14),foot,force);
      r.i=i;
      races.push(r);
    }
  }
  races.sort((a,b)=>Math.abs(a.margin)-Math.abs(b.margin));
  const race=races[0];
  for(const r of races.sort((a,b)=>a.ball-b.ball)){
    if(outs.some(o=>o.i===r.i)||outs.length+s.outs>=3)continue;
    if(r.force&&outs.some(o=>o.i<r.i)){r.force=false;r.ball+=.14;r.out=r.call=r.ball<r.foot;}
    if(r===race&&!review?r.call:r.out){
      outs.push({i:r.i,time:r.force?r.ball:r.foot,force:r.force});
    }
  }
  // A slow advance onto a bag without a throw remains live until touched.
  plan.outAt=[0,0,0,0];
  for(const o of outs)plan.outAt[o.i]=o.time;
  plan.outs=outs.length;plan.times=times;plan.commands=commands;
  plan.force=!!outs.at(-1)?.force;
  if(outs.length+s.outs>=3)plan.thirdAt=outs.at(-1).time;
  else delete plan.thirdAt;
  if(race&&Math.abs(race.margin)<.24)plan.race=race;
  if(field.missed!=null&&!air&&!outs.length){
    const missed=field.legs.at(-1);
    const i=missed.bag-1;
    if(i>=0&&forced[i]&&missed.arrival<times[i]){
      plan.error=field.missed;plan.fault='relay';kind='error';
    }else kind='single';
  }else if(outs.length>=2)kind='doublePlay';
  else if(air)kind=moves[3]&&!plan.outAt[3]?'sacFly':'fly';
  else if(plan.outAt[0]&&kind!=='sacBunt')kind=moves[0]>1?'stretchOut':'ground';
  else if(outs.some(o=>o.force))kind='choice';
  else if(!plan.outAt[0])kind=['','single','double','triple','insidePark'][moves[0]];
  return {...play,kind,plan};
}
