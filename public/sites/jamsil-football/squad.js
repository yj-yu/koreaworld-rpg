import { archAvatar, hashOf } from '../../avatar/look.js';
import { canDraw } from '../../people/switch.js';
import { angle } from '../jamsil-plan.js';
import { GOAL, THROW, shirts, clip } from './match.js';
import { attack } from './clock.js';

// The slot is the same person on every client, including when control
// passes between the AI and a visitor. Only the outfit belongs to the team.
export function dress(i) {
  const ref = i>=22, keeper = !ref && i%11===0, blue = i>=11;
  const id = 'jamsil-football-'+i, seed = hashOf(id);
  const age = (ref ? 32 : 20)+seed%13;
  const profile = archAvatar({uuid:id,age},'kr-youth-m');
  delete profile.trim;
  profile.acc = {};
  profile.heightM = ((keeper ? 185 : 171+(seed>>8&7))+seed%8)/100;
  profile.bw = seed>>6&1;
  const [top,bottom] = ref ? ['#ffcf17','#222632'] : keeper ?
    (blue ? ['#963bb9','#341542'] : ['#16b676','#123732']) :
    (blue ? ['#1355d5','#f0f2fc'] : ['#df1836','#831632']);
  const shirt = keeper ? 'sweater' : 'tee';
  const boots = ref ? '#131519' : ['#181b22','#f6f5ef','#ff7436','#222833'][seed>>13&3];
  const outfit = {wear:[shirt+' '+top,'shorts '+bottom],shoes:'sneakers '+boots,
    socks:ref || keeper ? bottom : blue ? top : '#faf7ef'};
  if (!ref) outfit.number = shirts[i%11];
  return {profile,opts:{id,seed,age,gear:{outfit,gloves:keeper ? '#f4f4ed' : null}}};
}

const turn = a=>Math.atan2(Math.sin(a),Math.cos(a));
export function squad({THREE,scene},entry,world=globalThis.__game) {
  const team = new THREE.Group();
  team.name = 'Jamsil squad';
  team.position.set(entry.x+.5,entry.y+.36,entry.z+2.5);
  team.rotation.y = angle;
  scene.add(team);
  const slots = Array.from({length:25},(_,i)=>({i,face:{hdY:0,chatGaze:{pitch:0}},action:'',actor:null}));
  let closed = false, loading = false, retry = 0;
  async function load() {
    loading = true;
    try {
      const mgr = world?.avatar?.makeDouble ? world.avatar : await world?.ensureAvatar?.();
      if (!mgr?.makeDouble || closed) return;
      // Keep the worker available to the rest of the city. Centre forwards
      // and nearby players should be visible before either distant corner.
      const queue = slots.filter(r=>!r.actor).sort((a,b)=>a.distance-b.distance);
      async function next() {
        while (queue.length && !closed) {
          const slot = queue.shift(), {profile,opts} = dress(slot.i);
          const actor = await mgr.makeDouble(profile,{...opts,stillNeeded:()=>!closed});
          if (closed) { actor?.dispose(); return; }
          if (!actor) continue;
          actor.obj.visible = false;
          team.add(actor.obj);
          slot.actor = actor;
        }
      }
      await Promise.allSettled(Array.from({length:4},next));
    } finally {
      loading = false;
      retry = slots.every(r=>r.actor) ? Infinity : 3;
    }
  }
  function move(i,x,z,b,dt,hidden,action,speed,dx,dz) {
    const slot = slots[i], d = slot.actor;
    const ball = Math.atan2(b.x-x,b.z-z);
    if (!d) {
      slot.distance = Math.hypot(x-b.x,z-b.z);
      return;
    }
    const o = d.obj;
    if (speed==null) {
      dx = x-o.position.x; dz = z-o.position.z;
      speed = o.visible ? Math.min(7,Math.hypot(dx,dz)/Math.max(.001,dt)) : 0;
    }
    const yaw = speed>.6 ? Math.atan2(dx,dz) : ball;
    o.rotation.y += turn(yaw-o.rotation.y)*(o.visible ? 1-Math.exp(-12*dt) : 1);
    o.position.set(x,0,z);
    o.visible = !hidden;
    if (hidden) return;
    if (slot.action!==action) {
      if (slot.action==='high_hand' || slot.action==='throw_in' || slot.action==='football_ready') d.acts.end('signal');
      if (action) d.acts.start(action,{key:'signal',side:'R',arg:{keeper:i%11===0}});
      slot.action = action;
    }
    slot.face.hdY = clip(turn(ball-o.rotation.y),-.6,.6);
    slot.face.chatGaze.pitch = clip(Math.atan2(1.54-b.y,Math.hypot(x-b.x,z-b.z))*.63,-.32,.32);
    d.step(dt,speed,null,slot.face);
    return d;
  }
  return {
    player(p,x,z,b,s,dt,paused,hidden) {
      const stop = paused || s.restart===GOAL;
      const cheer = s.restart===GOAL && attack(s,p.team)===Math.sign(b.z);
      const speed = s.restart===GOAL ? 0 : Math.hypot(p.vx,p.vz);
      const action = cheer ? 'cheer' : stop ? '' :
        s.restart===THROW && s.owner===p.i ? 'throw_in' :
        p.kick ? (!p.role && s.last!==p.i ? 'save' : 'kick') : p.call ? 'high_hand' :
        speed<.35 ? 'football_ready' : '';
      return move(p.i,x,z,b,dt,hidden,action,speed,p.vx,p.vz);
    },
    official(i,a,b,s,dt) {
      return move(i,a.x,a.z,b,dt,false,s.restart && s.tick>=0 ? i===22 ? 'point' : 'high_hand' : '');
    },
    update(dt) {
      retry -= dt;
      if (retry<=0 && !loading && !closed && canDraw()) void load().catch(e=>console.warn('[jamsil] squad',e));
    },
    dispose() {
      closed = true;
      team.removeFromParent();
      for (const r of slots) r.actor?.dispose();
    }
  };
}
