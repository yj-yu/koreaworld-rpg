// High detail in an Unreal session only. Keep the browser's roster and
// wardrobe authoritative. Never put a citizen key or a profile in KWF4.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { dresser } from './dresser.mjs';
import { cues } from './conversations.mjs';

// Serialized by Playwright. Resolve seasonal choices in the existing
// page, where the live weather uniforms have already been updated.
export async function enableCloseups(features=false) {
  const stance=features===true || features?.stance;
  const bags=!!features?.bags,screen=!!features?.screen;
  const body=window.__game?.residentBody;
  if (!body) return false;
  const style=await import(new URL('npc/walk-style.js',document.baseURI).href);
  const {TIGHTS}=await import(new URL('avatar/look.js',document.baseURI).href);
  // What the realistic citizen in the browser wears: same face, same clothes.
  // Without these modules the saved wardrobe decides (dress-worker.mjs).
  let people=null;
  try {
    const [{lookFrom},{dressFor}]=await Promise.all(['wardrobe','street'].map(n=>
      import(new URL('people/'+n+'.js',document.baseURI).href)));
    people={lookFrom,dressFor};
  } catch { console.warn('Realistic people unavailable'); }
  const wears=a=>people && a.npc?.uuid ? people.dressFor(a) : null;
  const person=a=>{
    const day=wears(a);
    return day ? people.lookFrom(a.avatar,{id:a.npc.uuid,age:+a.npc.age||undefined,...day}) : undefined;
  };
  const looks=new WeakMap(),pending=new Map(),seen=new Set();
  let sequence=0;
  // What the day changes: only a new token starts another fitting.
  function costume(a) {
    return {sleeve:!!style.longSleeve(a.lk),mask:style.masked(a.lk)?'#eef0f1':null,
      hat:style.beanieOf(a.lk),scarf:style.scarfOf(a.lk),
      tights:style.PAD.value>=.022?TIGHTS:null};
  }
  function sample(a) {
    const clothes=costume(a);
    const code=JSON.stringify([a.avatar,clothes,wears(a)?.season]);
    const owner=a.npc?.uuid;
    let record=looks.get(a);
    if (record?.code!==code || record.owner!==owner) {
      record={code,owner,token:++sequence};
      looks.set(a,record);
    }
    return {token:record.token};
  }
  body.street={
    bags,screen,
    begin() { pending.clear();seen.clear(); },
    consider(a,k,eye,out,ground=a.y,selected=false) {
      // Only consider a reader after assigning the handset. The idle
      // outfit otherwise stands still while the street rig reads.
      const reading=screen && selected && (a.gaitMode===-1 || a.fadeWeight>0 && a.fadeMode===-1);
      // Canes and clients without grip tables keep the crowd model.
      if (!a.avatar || a.sit || a.carry && !(selected && bags && a.carry.w) || a.ab || a.st && !(a.wt>0) ||
          a.kdT>0 && !stance || a.wv>0 || a.gaitMode<(reading?-1:0) || a.fadeMode<(reading?-1:0) || !a.lk) return;
      // The guest rig gives its live floor as _gy. A street elevation
      // can be several floors above the platform or carriage.
      const distance=Math.hypot(a.x-eye.x,ground+1.5-eye.y,a.z-eye.z);
      if (!(distance<17)) return;
      const who=a.npc?.uuid;
      if (who && seen.has(who)) return;
      if (who) seen.add(who);
      const {token}=sample(a);
      pending.set(token,a);
      out.push(a.kdT>0?[k,token,distance,1]:[k,token,distance]);
    },
    read(token) {
      const a=pending.get(token);
      if (!a || !a.avatar) return;
      const latest=sample(a);
      if (latest.token===token) return {base:a.avatar,look:person(a)};
    }
  };
  return true;
}

// The camera may move faster than an outfit can be fitted. Only the
// latest occupants own slots. There is one active bake and no work queue.
// A release invalidates all companion files by revision immediately.
// The native camera ranks candidates by an edge penalty. In the linked
// game the same tuple position carries the fallen actor flag instead.
export function closeups(folder,session,quality,make=dresser,options=false) {
  const native=typeof options==='number';
  const maxSlots=native?options:3,social=native?false:options;
  const limit=Math.min(maxSlots,quality==='ultra'?3:quality==='full'?1:0);
  if (!limit) return;
  const slots=Array.from({length:limit},(_,i)=>({folder:join(folder,'Close'+i)}));
  let previous='',closed=false;
  const owns=token=>slots.find(s=>s.token===token);
  function reset(s) {
    if (s.token) s.worker?.set(null);
    s.token=s.index=s.when=s.started=s.walk=s.displayed=s.actor=undefined;
  }
  return {
    async advance(frame,now,read,allow=true,features={}) {
      if (closed) throw Error('Closed closeups');
      const candidates=frame?.player.mode==='walk' && !frame.player.inside ? frame.candidates??[] : [];
      const choices=candidates.filter(([index,key,d,down])=>{
        const current=owns(key);
        if (!(d<(current?17:13))) return false;
        // Keep a fitted outfit through a fall only while the same
        // frame actually carries its full-body pose. Don't start a new
        // fitting for a person on the ground.
        return native || !down || social==='stance' && current?.worker?.ready &&
          frame.gestures?.some(([k,code])=>k===index &&
            (code===cues.knocked_down[0] || code===cues.on_stretcher[0] || code===cues.tumble[0]));
      })
        .map(([index,token,d,edge=0])=>{
          const slot=owns(token);
          // Once fitting has started, use the existing four-metre entry
          // and exit gap as hysteresis on capable local clients. Recently
          // crossed walkers no longer evict one another on every step.
          const keep=features.compact && (slot?.worker?.busy || slot?.worker?.ready);
          return {index,token,score:d+(native?edge:0)-(keep?4:slot?1.8:0)};
        })
        .sort((a,b)=>a.score-b.score || a.token-b.token).slice(0,limit);
      for (const s of slots) if (!choices.some(c=>s.token===c.token)) reset(s);
      for (const {index,token} of choices) {
        const s=owns(token)??slots.find(x=>!x.token);
        if (!s.token) { s.token=token;s.when=now; }
        s.index=index;
        // A stop or run has its own rows and must not restart the fitting.
        // Keep the same identity and colours across a new source walk.
        if (features.walks) {
          const id=frame.walks?.find(row=>row[0]===index)?.[1];
          if (id && id!==s.walk) {
            s.walk=id;
            if (s.started) {s.started=false;s.when=now;}
          }
        }
      }
      if (allow && !slots.some(s=>s.worker?.busy)) {
        for (const {token} of choices) {
          const s=owns(token);
          if (!s.started && now-s.when>=200) {
            s.started=true;
            try {
              const look=await read(token);
              if (closed || s.token!==token) break;
              // The source can move between sample and read. Never block
              // the same selection forever after a missed sample.
              if (!look) { s.started=false;s.when=now;break; }
              if (!s.worker) {
                mkdirSync(s.folder,{recursive:true,mode:0o700});
                s.worker=make(s.folder,session,'full',social);
              }
              s.worker.follow(look.base,{},look.look,{walk:s.walk,compact:!!features.compact});
            } catch {
              console.warn('기존 시민 모델 유지 / Keeping the original citizen');
            }
            break;
          }
        }
      }
      const near=[];
      for (const [slot,s] of slots.entries()) {
        if (!s.token) continue;
        const id=frame.actors[s.index][0];
        if (s.worker?.ready) {
          s.displayed=s.worker.ready;
          s.actor=id;
        }
        // A new walk clip for the same unchanged outfit can be fitted
        // while the previous one remains visible. Never cross an actor,
        // wardrobe token, departure or failed job with this revision.
        const revision=s.worker?.ready || (features.compact && s.actor===id && s.worker?.busy && s.displayed);
        if (revision) near.push([s.index,slot,revision,id]);
      }
      near.sort((a,b)=>a[0]-b[0]);
      if (near.length) frame.near=near;
      else if (frame) delete frame.near;
      if (frame) delete frame.candidates;
      const signature=JSON.stringify(near);
      const changed=signature!==previous;
      previous=signature;
      return changed;
    },
    motion(slot,revision) {
      const worker=slots[slot]?.worker;
      return worker?.ready===revision?worker.motion:undefined;
    },
    async idle(){await Promise.all(slots.map(s=>s.worker?.idle()));},
    async close(){closed=true;await Promise.all(slots.map(s=>s.worker?.close()));}
  };
}
