// Local renderer only. The source actor still owns the movement, profile and
// clothes. A private array of indices and ephemeral tokens is all worldFrame
// needs. Only the normal NAR1 binding crosses the native client boundary.
import { readFileSync } from 'node:fs';
import { Quaternion,Vector3 } from 'three';
import { castLooks,memberFor,apart } from '../../../public/people/walkers.js';
import { dressFor,campusJacket } from '../../../public/people/street.js';
import { air } from '../../../public/people/stage.js';
import { inColour,keepsColour,lookFrom } from '../../../public/people/wardrobe.js';
import { packLin } from '../../../public/avatar/look.js';
import { streetAppearance } from './city.mjs';
import { closeups } from './nearby.mjs';
import { dresser } from './dresser.mjs';
import { checkLook } from './wardrobe.mjs';

const heights=new Map(JSON.parse(readFileSync(new URL('../../../public/models/citizens/manifest.json',import.meta.url)))
  .archetypes.map(a=>[a.id,a.heightM]));
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const srgb=Array.from({length:256},(_,i)=>Math.round(255*(i<=.0031308*255 ?
  12.92*i/255 : 1.055*(i/255)**(1/2.4)-.055)));
function colour(channel,source) {
  const n=Math.abs(channel);
  if (source && packLin(source)===n) return source;
  return hex(srgb[n>>16]*65536+srgb[n>>8&255]*256+srgb[n&255]);
}

// The anonymous pool uses the game's own face and garment choices, including
// its local dressing callback. Keep the same member while visible. Preserve
// the colour of the actual passer even if a default cast member wears grey.
function walker(a,art,member,weather) {
  const heightM=(art.height??heights.get(a.arch))*(a.hs??1);
  const look=structuredClone(member.look),ink=art.base?.colors;
  const colors={...ink,top:hex(a.c),bottom:colour(a.lk[2],ink?.bottom),
    skin:colour(a.lk[0],ink?.skin),hair:colour(a.lk[1],ink?.hair)};
  const acc={...art.base?.acc};
  if (a.lk[2]>=0) delete acc.glasses;
  else acc.glasses??=['glasses','#1d1d1d'];
  if (a.lk[0]<0) delete acc.back;
  const base={...art.base,body:look.sex,heightM,colors,acc};
  const own=lookFrom(base,{id:'h'+a.seed,age:member.age,job:a.arch.split('-')[1],...weather});
  look.scale*=heightM/look.height;
  look.height=heightM;
  look.skin=own.skin;
  if (look.hair) look.hair.colour=parseInt(colors.hair.slice(1),16);
  const glasses=p=>/^(glasses|sunglasses)/.test(p.name);
  look.props=look.props.filter(p=>!glasses(p) && !(a.lk[0]<0 && /backpack/.test(p.name)));
  look.props.push(...own.props.filter(glasses));
  for (const layer of look.wear) {
    if (keepsColour(layer.name)) continue;
    if (layer.name===look.dye.top) layer.tint=inColour(layer.name,colors.top);
    else if (layer.name===look.dye.bottom) layer.tint=inColour(layer.name,colors.bottom);
  }
  if (look.dye.shoes && colors.shoes && !keepsColour(look.shoes.name))
    look.shoes.tint=inColour(look.shoes.name,colors.shoes);
  return {base,look};
}

function resident(a) {
  const id=a.npc?.streetId||a.npc?.uuid,age=+a.npc?.age||undefined;
  const base=a.avatar;
  const look=lookFrom(base,{id,age,...dressFor(a)});
  campusJacket(look,a,id,age);
  return {base,look};
}

// One owner per local physics session. Sampling is cheap, the cast and
// garment choices are resolved only for an admitted, visible close-up.
export function streetFittings(game,slots=2) {
  const records=new WeakMap(),pools=new Map(),pending=new Map(),seen=new Set();
  const inverse=new Quaternion(),local=new Vector3(),up=new Vector3();
  let sequence=0,weather,season,tx,ty;
  function resolve(slot,around) {
    if (!slot) return;
    const {actor:a,art}=slot;
    if (slot.result) return slot.result;
    try {
      let result;
      if (art) {
        let pool=pools.get(a.arch);
        if (!pool || pool.dress!==art.dress) {
          const members=castLooks([{id:a.arch}],1,weather,art.dress);
          // apart() considers only members available to this renderer.
          for (const m of members) m.shape={mesh:m.look};
          pools.set(a.arch,pool={members,dress:art.dress});
        }
        const first=memberFor(pool.members,a.seed,art.outer);
        const neighbours=[];
        for (const q of around.values()) if (q.member)
          neighbours.push({m:q.member,x:q.actor.x,z:q.actor.z});
        const member=apart(first,pool.members,neighbours,neighbours.length,a);
        result=walker(a,art,member,weather);
        slot.member=member;
      } else result=resident(a);
      checkLook(result.base);
      return slot.result=result;
    } catch {
      // A missing optional profile must not replace a valid shared rig.
      return;
    }
  }
  return {
    ambient:true,
    begin() {
      seen.clear();pending.clear();
      weather=air();
      const stamp=weather.season+Number(weather.wet);
      if (season!==stamp) {pools.clear();season=stamp;}
      const camera=game.camera;
      inverse.copy(camera.quaternion).invert();
      if (slots>1) up.set(0,1,0).applyQuaternion(inverse);
      ty=Math.tan(camera.fov*Math.PI/360);tx=ty*camera.aspect;
    },
    consider(a,index,eye,out,ground=a.y) {
      const dx=a.x-eye.x,dy=ground+1.35-eye.y,dz=a.z-eye.z;
      const d2=dx*dx+dy*dy+dz*dz;
      if (!(d2<17*17) || !a.lk || a.ab || a.sit || a.kdT>0 || a.wv>0 || a.carry ||
          a.gaitMode<0 || a.fadeMode<0 || a.st && !(a.wt>0)) return;
      local.set(dx,dy,dz).applyQuaternion(inverse);
      const front=-local.z;
      if (!(front>.3) || Math.abs(local.x)>front*tx+.35 || Math.abs(local.y)>front*ty+.45) return;
      const art=streetAppearance(a),who=a.npc?.uuid;
      if (!art && (!who || !a.avatar || seen.has(who))) return;
      if (who) seen.add(who);
      const code=JSON.stringify([season,a.arch,a.seed,who,a.avatar,a.c,a.lk,a.hs,a.duty,a.inside]);
      let slot=records.get(a);
      if (!slot || slot.code!==code) {
        slot={token:++sequence,code,actor:a,art};
        records.set(a,slot);
      }
      pending.set(slot.token,slot);
      // A two-person view can keep a second, close face in the lower
      // corners. A torso at 1.35 m is a poor proxy for a child's head
      // or a tall walker's face. Estimate the centre 11 cm below the
      // crown in camera space, including pitch. Keep the one-slot view
      // and the real 13/17 m admission and retirement distances intact.
      const d=Math.sqrt(d2);
      let bias;
      if (slots>1) {
        const h=(art?.height??heights.get(a.arch))*(a.hs??1);
        const height=art?h:a.avatar?.heightM??h;
        const lift=height>=.8 && height<=2.3?height-.11-1.35:0;
        const depth=Math.max(.3,front-lift*up.z);
        const x=Math.abs(local.x+lift*up.x),y=Math.abs(local.y+lift*up.y);
        const w=depth*tx,t=depth*ty,room=Math.min(w-x,t-y);
        // Allow one head and a small step at the edge. Projected size
        // follows depth. Compress differences within 8 m so the existing
        // slot hysteresis holds a fitted walker through a passing group.
        const edge=10*Math.max(0,.3-room)+6*Math.max(0,x/w-.75,y/t-.75);
        const focus=.3*d+.7*depth;
        bias=focus-.3*Math.min(focus,8)+edge-d;
      } else bias=Math.max(0,Math.abs(local.y)/(front*ty)-.65,Math.abs(local.x)/(front*tx)-.8)*8;
      out.push([index,slot.token,d,bias]);
    },
    read(token) {return resolve(pending.get(token),pending);},
    // The best survey angle may precede several later camera probes.
    // Snapshot the references locally, and fit only the winning angle.
    capture() {
      const chosen=new Map(pending);
      return token=>resolve(chosen.get(token),chosen);
    }
  };
}

export function nativeCloseups(game,folder,session,quality,make=(dir,id)=>
  dresser(dir,id,'mini',{strictLook:true})) {
  const jobs=closeups(folder,session,quality,make,2);
  if (!jobs || !game || game.streetFittings || game.residentBody?.street) return;
  let source;
  return {
    async advance(frame,now,enabled,allow,features) {
      if (!enabled) {
        if (source && game.streetFittings===source) {
          delete game.streetFittings;
          source=undefined;
          delete frame.candidates;
          return jobs.advance(frame,now,()=>undefined,false);
        }
        return;
      }
      if (!source) game.streetFittings=source=streetFittings(game,quality==='ultra'?2:1);
      return jobs.advance(frame,now,source.read,allow,features);
    },
    idle:jobs.idle,
    async close() {
      if (source && game.streetFittings===source) delete game.streetFittings;
      await jobs.close();
    }
  };
}
