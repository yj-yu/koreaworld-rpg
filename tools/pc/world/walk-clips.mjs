// Presentation only. Both selectors and the walking style come from the
// original game. WLK1 carries a clip number, never the seed, job or age.
import { standClip,timing,walkClip } from '../../../public/npc/motion-pick.js';
import { STYLES } from '../../../public/npc/walk-style.js';
import { pickClip,seedOf } from '../../../public/people/actor.js';

// Stable one-based indices into KGW1. Zero keeps the KGC1 row. A new
// recording outside this version falls back to the existing gait.
export const recordings=Object.freeze([
  'plain','plain2','plain3','plain4','reserved','lively','brisk','power',
  'pocket','shuffle','old','stooped','swagger','kid','call','callR',
  'screen','stroll','low','heavy','tired','behind','narrow','tipsy'
]);
const number=new Map(recordings.map((name,i)=>[name,i+1]));

// The anonymous walkers switch clips on the phase selected by the game.
// Use the same .3 second blend as people/walkers.js. Do not restart a
// clip when the camera turns or keep departed actors alive.
const walking=new WeakMap();

// The ambient manager supplies distance-based walking phase even at a
// stop. people/walkers.js instead plays a personal clock for stationary
// clips. Keep the source choice and timing on this private renderer handle.
// KGC1 has stand and standScreen. Other holds keep the neutral stand shape.
export function ambientPose(a,phase,gait,style,view,clock,times) {
  let mode=gait===1 || gait===2 || gait===-3 ? gait : 0;
  let idle=phase,still;
  if (gait===0 || gait===-1) {
    const own=a.own??=timing(a.seed);
    const slot=Math.floor(clock/14+own.phase),waiting=!!view.waiting;
    if (gait===-1) still='standScreen';
    else {
      const choice=(view.held?-1:style)*2+Number(waiting);
      if (a.slot!==slot || a.choice!==choice) {
        a.slot=slot;
        a.choice=choice;
        a.stationary=standClip(view.held?'plain':STYLES[style&15]?.[0],{seed:a.seed,slot,waiting});
      }
      still=a.stationary;
    }
    if (still==='standScreen' && !view.held) mode=-1;
    const duration=times.get(still)??times.get('stand');
    if (duration) {
      const p=clock*own.tempo/duration+own.phase;
      idle=p-Math.floor(p);
    }
  }
  // Use the existing GAI1 crossfade on a change of stance. Do not blend
  // from a stale pose after a long absence or re-start on a camera turn.
  if ((a.gaitMode!==mode || a.still!==still) && a.lastDraw!=null && clock-a.lastDraw<=.3) {
    a.fadeMode=a.gaitMode;
    a.fadePhase=a.gaitMode>0?a.p:a.idlePhase;
    a.changeAt=clock;
  }
  if (a.fadeMode!=null) {
    const t=Math.min(1,(clock-a.changeAt)/.3);
    a.fadeWeight=1-t*t*(3-2*t);
    if (t>=1) a.fadeMode=null;
  }
  a.lastDraw=clock;
  a.still=still;
  a.p=phase;
  a.idlePhase=idle;
  a.gaitMode=mode;
  ambientWalk(a,style,view.tipsy,clock);
}

export function ambientWalk(a,style,tipsy,clock) {
  if (!Number.isInteger(style) || a.gaitMode!==1) return;
  const key=(style&15)+(tipsy?16:0);
  let record=walking.get(a);
  if (record?.key!==key) {
    const wish=STYLES[style&15]?.[0]??'plain';
    const name=walkClip(a.m.age<13 && wish==='plain'?'kid':wish,
      {seed:a.seed,female:a.m.female,tipsy});
    const id=number.get(name);
    if (!id) {walking.delete(a);return;}
    record={key,id,old:record?.id,at:clock,weight:0};
    walking.set(a,record);
  }
  if (record.old && record.old!==record.id) {
    const k=Math.max(0,Math.min(1,(clock-record.at)/.3));
    record.weight=1-k*k*(3-2*k);
    if (k>=1) record.old=0;
  }
}

export function streetWalk(a,ambient) {
  if (a.gaitMode!==1 || a.sit || a.ab || a.carry || a.kdT>0 || a.wv>0) return;
  if (ambient) return walking.get(a);
  const who=a.npc?.streetId||a.npc?.uuid;
  if (!who || !Number.isInteger(a.ws)) return;
  const options={seed:seedOf(who),female:a.avatar?.body==='f',age:+a.npc.age||30};
  const id=number.get(pickClip(a.spd,a,options));
  if (!id) return;
  const old=a.wsB>0 && Number.isInteger(a.wsP) ?
    number.get(pickClip(a.spd,{...a,ws:a.wsP},options)) : 0;
  return {id,old,weight:old && old!==id ? Math.min(1,a.wsB) : 0};
}

// Sparse, ordered subset of GAI1, walking rows only.
export function walkBlock(frame) {
  if (!frame.walks?.length || !frame.gait?.length || frame.player.inside) return;
  const count=frame.walks.length;
  if (count>frame.gait.length) throw Error('Too many walking clips');
  const out=Buffer.alloc(count*8);
  let last=-1,j=0;
  for (let i=0;i<count;i++) {
    const [index,id,old,weight]=frame.walks[i];
    while (j<frame.gait.length && frame.gait[j][0]<index) j++;
    const actor=frame.actors[index],valid=id=>Number.isInteger(id) && id>0 && id<=recordings.length;
    if (!Number.isInteger(index) || index<=last || frame.gait[j]?.[0]!==index || actor?.[1]!=='citizen' ||
        !/^kr-[a-z-]+_(?:[0-9]|1[0-5])$/.test(actor[2]) || !valid(id) ||
        !(weight>=0 && weight<=1) || (weight && (!valid(old) || old===id)))
      throw Error('Invalid walking clip');
    const at=8*i,q=Math.round(weight*65535);
    out.writeUInt32LE(index,at);
    out[at+4]=id;
    out[at+5]=q?old:0;
    out.writeUInt16LE(q,at+6);
    last=index;
  }
  return out;
}
