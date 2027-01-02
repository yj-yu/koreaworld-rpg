// Optional data on a private, local Development link. A consumer must
// advertise a capability for this session before receiving its first block.
// A legacy consumer always gets an unmodified KWF4, including indoor frames.
import { statSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { starSession } from './stars.mjs';
import { moonSession } from './moon.mjs';
import { rainbowBlock } from './rainbow.mjs';
import { towerBlock,windowBlock } from './windows.mjs';
import { riverBlock } from './han-state.mjs';
import { poolCatalogue,poolSeason } from './pool-catalogue.mjs';
import { matchBlock } from './match-source.mjs';
import { windBlock } from './wind-block.mjs';
import { nightSky } from './night-sky.mjs';
import { vehicleTintBlock } from './vehicle-tint.mjs';
import { faceBlock,faceTable } from './faces.mjs';
import { passerFace } from './passer.mjs';
import { kit } from './person.mjs';
import { armJoints,stanceJoints,gestureBlock } from './social-motion.mjs';
import { handsetTable,satchels } from './handset.mjs';
import { encodeRig } from './crowd-motion.mjs';
import { walkBlock } from './walk-clips.mjs';
import { walkRows,walkTable } from './walk-table.mjs';
import { writeFade } from '../../../public/npc/gait.js';
import { encodeFrame,publish } from './protocol.mjs';
import { toUE } from '../ue-mesh.mjs';
import { shopWriter,windbreakWriter } from './shop-layout.mjs';
import { limbs,limbTurn,unrealTurn } from './suit-pose.mjs';

export const capabilities=Object.freeze({gait:1,windows:2,atmosphere:4,faces:8,near:16,transport:32,paint:64,
  activities:128,districts:256,landmarks:512,scene:1024,street:2048,flight:4096,pose:8192,social:16384,handsets:32768,stance:65536,
  flyers:131072,skewers:262144,umbrellas:524288,cups:1048576,bags:2097152,screen:4194304,
  windbreaks:1<<24,skyline:1<<25,shops:1<<26,pavement:1<<27,hall:1<<28,viewer:1<<29,yards:1<<30,
  // KXA1 is unsigned on the wire. Avoid bit 23, used by an earlier preview.
  river:0x80000000});
// KXA1 keeps the shared client bits intact. The previous development
// renderer always offered the spectator view in bit 23 and optionally
// yards in bit 24. Its bits 21 and 22 requested ice and the indoor hall.
// Never interpret those two as permission to send GST8 or GST9.
export function sessionFeatures(mask) {
  const oldView=1<<23,oldYards=1<<24;
  const visual=capabilities.pavement|capabilities.hall|capabilities.viewer|capabilities.yards;
  if (!(mask&oldView) || (mask&visual)) return mask;
  const always=capabilities.windows|capabilities.atmosphere|capabilities.transport|
    capabilities.paint|capabilities.activities|capabilities.districts|capabilities.landmarks|
    capabilities.flight|capabilities.pose;
  if ((mask&always)!==always || (mask>>>25)) return mask;
  return (mask&((1<<21)-1))|capabilities.viewer|
    (mask&oldYards?capabilities.yards:0)|(mask&(1<<21)?capabilities.pavement:0)|
    (mask&(1<<22)?capabilities.hall:0);
}

// Offline KXA1 survey bits predate the shared live reader. On the
// live link use the second word (KXB1 bits 16..21) exclusively.
export const capabilitiesExt=Object.freeze({sky:16384,meadow:32768,vehicleTint:65536,
  walks:131072,compact:262144,turbines:524288});
export const extensionShift=2;
export const maxResidents=4;
export function nearBlock(frame) {
  if (!frame.near?.length) return;
  if (frame.near.length>maxResidents || frame.player.inside || frame.player.mode!=='walk')
    throw Error('Invalid closeup count');
  const slots=new Set(),out=Buffer.alloc(frame.near.length*16);
  let last=-1;
  for (const [i,row] of frame.near.entries()) {
    const [actor,slot,revision,id]=row;
    if (row.length!==4 || !row.every(v=>Number.isInteger(v) && v>=0 && v<=0xffffffff) ||
        actor<=last || slot>=maxResidents || slots.has(slot) || !revision || !id ||
        frame.actors[actor]?.[0]!==id || frame.actors[actor][1]!=='citizen' ||
        !frame.faces?.some(f=>f[0]===actor)) throw Error('Invalid closeup');
    last=actor;slots.add(slot);
    for (const [j,v] of row.entries()) out.writeUInt32LE(v,i*16+j*4);
  }
  return out;
}
const rowBytes=48*20*12*2;
export async function rigTable(session,faces,rigs,tracks,walks) {
  const [{citizenRigs},{encodeMesh}]=await Promise.all([import('./models.mjs'),import('../ue-mesh.mjs')]);
  const head=Buffer.alloc(16),records=[head],names=new Set();
  head.write('KGC1');
  head.writeUInt32LE(session,4);
  if (!session || !Number.isInteger(session)) throw Error('Missing session');
  for await (const {body,bones,poses,index,node,prim,person} of citizenRigs(!!rigs)) {
    if (!/^kr-[a-z-]{1,22}$/.test(body.id) || names.has(body.id) || names.size>=32 ||
        bones.quantScale!==2048 || node.getWorldMatrix().some((v,i)=>v!==Number(i%5===0)))
      throw Error('Unexpected crowd rig');
    names.add(body.id);
    const mesh=encodeRig(encodeMesh,node,prim,person),key=Buffer.alloc(40);
    key.write(body.id);
    key.writeUInt32LE(mesh.length,32);
    // The last word marks a bag held at the wrist. These people hang theirs
    // on the body, so it stays zero.
    records.push(key,mesh,poses.subarray(index*rowBytes,(index+1)*rowBytes));
    if (walks && walks.length===index) {
      try {walks.push(walkRows(body.id,person));}
      catch (error) {console.warn('기본 보행 유지 / Keeping the source walk',error.message);}
    }
    if (faces && faces.length===index) {
      try {
        if (bones.boneNames?.[5]!=='Head') throw Error('Unexpected head joint');
        faces.push(passerFace(body.id,person));
        if (rigs && armJoints.every((name,i)=>bones.boneNames[6+i]===name)) {
          const stance=stanceJoints.every((name,i)=>bones.boneNames[i<6?i:i+8]===name);
          rigs.set(body.id,{...person.socialMotion,stance,pivot:person.pivot});
        }
        if (tracks?.length===index) {
          try { tracks.push(person.faceMotion()); }
          catch { console.warn('기본 군중 표정 유지 / Keeping the original street faces'); }
        }
      } catch (error) {
        console.warn('기본 군중 얼굴 유지 / Keeping source crowd faces',error.message);
      }
    }
  }
  if (!names.size) throw Error('Missing crowd');
  head.writeUInt32LE(names.size,8);
  return Buffer.concat(records);
}

export function gaitBlock(frame) {
  if (!frame.gait?.length || !frame.actors.length) return;
  const rows=Buffer.alloc(frame.gait.length*20);
  let index=-1;
  // Let the web module compute the outgoing pose, clip wrap and weight.
  // Each archetype in the wire format owns its own local 48 row table.
  const attr={
    setZ(k,z) {rows.writeFloatLE(z,k+16);},
    setXYZ(k,x,y,z) {
      rows.writeFloatLE(x,k+8);
      rows.writeUInt32LE(y,k+12);
      rows.writeFloatLE(z,k+16);
    }
  };
  for (const [i,row] of frame.gait.entries()) {
    const [actor,fraction,fadeMode,phase,weight]=row;
    const a=frame.actors[actor],k=i*20;
    if (!Number.isInteger(actor) || actor<=index || a?.[1]!=='citizen' ||
        !(Number.isFinite(fraction) && fraction>=0 && fraction<1)) throw Error('Invalid citizen phase');
    index=actor;
    rows.writeUInt32LE(actor,k);
    rows.writeFloatLE(fraction,k+4);
    if (fadeMode==null || weight==null || weight===0) continue;
    if (![-3,-2,-1,0,1,2].includes(fadeMode) || !Number.isFinite(weight) || weight<0 || weight>1 ||
        !Number.isFinite(phase??0)) throw Error('Invalid citizen transition');
    if (Math.fround(weight)===0) continue;
    const fadePhase=(phase??0)-Math.floor(phase??0);
    writeFade({fadeMode,fadePhase,fadeWeight:weight},attr,k,0);
  }
  return rows;
}

export function skyBlock(frame) {
  if (!frame.atmosphere || frame.player.inside) return;
  const {density,opacity,north,east,film,falling,frost,flash,dust,yellow}=frame.atmosphere;
  const bytes=Buffer.alloc(40);
  const levels=[density,opacity,film,falling,frost,flash,dust,yellow];
  for (const [i,value] of levels.entries()) {
    if (value!==undefined && !(Number.isFinite(value) && value>=0 && value<=1)) return;
    bytes.writeFloatLE(value??0,4*i);
  }
  if (![north,east].every(v=>Number.isFinite(v) && Math.abs(v)<=256)) return;
  if (yellow!==undefined && yellow!==0 && yellow!==1) return;
  if (density && !['rain','snow'].includes(frame.sky.weather)) return;
  bytes.writeFloatLE(north,32);
  bytes.writeFloatLE(east,36);
  return bytes;
}

// ATM2 preserves the 40 byte ATM1 prefix and adds the original packed
// road samples. Never replace a usable weather packet with a partial row.
export function pavementBlock(frame,sky) {
  if (!sky || !frame.atmosphere?.pavement || frame.player.inside || frame.player.mode==='fly') return;
  const {centre,cells}=frame.atmosphere.pavement;
  if (!Array.isArray(centre) || centre.length!==3 || !centre.every(Number.isFinite) ||
      !Array.isArray(cells) || cells.length!==64) return;
  const origin=toUE(...centre), pos=toUE(...frame.player.position);
  const bytes=Buffer.alloc(180);
  sky.copy(bytes);
  for (let k=0;k<3;++k) {
    const v=Math.fround(origin[k]);
    if (!Number.isFinite(v) || Math.abs(v-Math.fround(pos[k]))>(k===2 ? 800 : 3200)) return;
    bytes.writeFloatLE(v,40+4*k);
  }
  for (let k=0;k<64;++k) {
    if (!Number.isInteger(cells[k]) || cells[k]<0 || cells[k]>2047) return;
    bytes.writeUInt16LE(cells[k],52+2*k);
  }
  return bytes;
}

// ATM3 and ATM4 keep the exact ATM1 and ATM2 prefixes. The five added
// little-endian floats are the game's signed near, far (m) and linear RGB.
function sightBlock(weather,values) {
  if (!Array.isArray(values) || values.length!==5 || !values.every(Number.isFinite)) return;
  const [start,end,r,g,b]=values.map(Math.fround);
  if (!(start>=-1e6 && start<end && end>0 && end<=1e6 &&
        Math.min(r,g,b)>=0 && Math.max(r,g,b)<=4)) return;
  const packet=Buffer.alloc(weather.length+20);
  weather.copy(packet);
  for (let i=0;i<5;i++) packet.writeFloatLE(values[i],weather.length+4*i);
  return packet;
}

// FLT1, 64 bytes, sixteen little-endian f32, sent only while the suit is flown.
// Angles in rad, lengths in m, speeds in m/s. East, up, south like the frame.
//  0 bank (right shoulder down is positive, -1.2 to 1.2)
//  1 tilt from upright towards the flight (-.5 to 2.6)
//  2 thrust (0 to 1)
//  3 height above what is below, 4 gap the hover keeps (0 while landing, else up to 1)
//  5 kneel after a landing with force (0 upright, 1 down on one knee)
//  6 speed lost to a wall, 7 speed lost to the ground in this step
//  8 water below (0 or 1)
//  9 to 11 felt acceleration (m/s2), 12 to 14 push of the wind
// 15 camera roll (rad, already part of the camera quaternion of the frame, as are its lag and pull-in)
export function flightBlock(frame) {
  const f=frame.flight;
  if (!f || frame.player.mode!=='fly') return;
  if (f.length!==16 || !f.every(v=>Number.isFinite(v) && Math.abs(v)<=1e5) || Math.abs(f[0])>1.3 || f[1]<-.6 || f[1]>2.7 ||
      [2,4,5,8].some(i=>f[i]<0 || f[i]>1)) return;
  const bytes=Buffer.alloc(64);
  f.forEach((v,i)=>bytes.writeFloatLE(v,i*4));
  return bytes;
}

// PSE1, 92 bytes: where the suit's body stands from the player's position (cm,
// north, east, up), its turn, and how far each limb is turned from the baked
// rest pose. Quaternions x y z w in Unreal's axes. Limbs: right arm, left arm,
// right leg, left leg, the order and names of public/app-ext/flight-feel.js.
export function poseBlock(frame) {
  const p=frame.pose;
  if (!p || frame.player.mode!=='fly') return;
  if (p.length!==15 || !p.every(Number.isFinite) || p.slice(0,3).some(v=>Math.abs(v)>4) ||
      Math.abs(Math.hypot(...p.slice(3,7))-1)>1e-3 || p.slice(7).some(v=>Math.abs(v)>Math.PI)) return;
  const [east,up,south]=p,bytes=Buffer.alloc(92);
  [-100*south,100*east,100*up,...unrealTurn(p.slice(3,7)),
    ...limbs.flatMap((name,i)=>unrealTurn(limbTurn(name,p.slice(7+2*i,9+2*i))))]
    .forEach((v,i)=>bytes.writeFloatLE(v,i*4));
  return bytes;
}

// HLL1 transmits a fixed local room ID and origin, never a path,
// model, canvas or instance buffer. All positions stay in this tile.
export function hallBlock(frame) {
  if (!frame.hall || frame.player.inside || frame.player.mode!=='walk') return;
  const {flags,seats,sky,centre}=frame.hall;
  if (![0,2,4,6].includes(flags) || !Number.isInteger(seats) || seats<1 || seats>131072 ||
      !Number.isFinite(sky) || sky<0 || sky>12 || !Array.isArray(centre) ||
      centre.length!==3 || !centre.every(Number.isFinite)) return;
  const origin=toUE(...centre),p=toUE(...frame.player.position);
  const bytes=Buffer.alloc(28);
  bytes.writeUInt32LE(1); // Gocheok tour
  bytes.writeUInt32LE(flags,4);
  bytes.writeUInt32LE(seats,8);
  bytes.writeFloatLE(sky,12);
  for (let k=0;k<3;++k) {
    const v=Math.fround(origin[k]);
    if (!Number.isFinite(v) || Math.abs(v-Math.fround(p[k]))>(k===2?5000:20000)) return;
    bytes.writeFloatLE(v,16+4*k);
  }
  return bytes;
}

// Same hidden/seated bits as secondary scenes. Bit 3 leaves the camera
// switch with the original site and admits KeyC from an opted-in view.
// The game has already made the clearance, interaction and camera
// decisions. Send only the current span and the named room's light.
export function passageBlock(frame) {
  if (!frame.passage || frame.player.mode!=='walk' || frame.player.inside) return;
  const {eye,prompt,inside,reading,button,opening,along=1,across=0,intensity=0}=frame.passage;
  const span=Math.hypot(along,across);
  if (!(along>=0 && across>=0 && span>=.85 && span<=1.15 && intensity>=0 && intensity<=80) ||
      ![along,across,intensity].every(Number.isFinite) || (inside && (!eye || prompt)) ||
      (reading && !inside) || (button && !prompt)) throw Error('Invalid palace passage');
  const packet=Buffer.alloc(16);
  packet.writeUInt32LE((eye?1:0)|(prompt?2:0)|(inside?4:0)|(reading?8:0)|(button?16:0)|(opening?32:0));
  packet.writeFloatLE(along,4);
  packet.writeFloatLE(across,8);
  packet.writeFloatLE(intensity,12);
  return packet;
}

export function viewerBlock({player,viewerFlags}) {
  if (player.inside || player.mode!=='walk' || ![4,8,10,12,14].includes(viewerFlags)) return;
  const bytes=Buffer.alloc(4);
  bytes.writeUInt32LE(viewerFlags);
  return bytes;
}

export function yardBlock({player,yards}) {
  if (!yards || player.inside) return;
  const {mats,flow,poses=[]}=yards;
  if (!Array.isArray(poses) || poses.length>4) throw Error('Check temple pose count');
  const park=mats!==undefined;
  if (park && (!Number.isInteger(mats) || mats<0 || mats>65535 || !Number.isFinite(flow) || flow<0 || flow>1))
    throw Error('Check park visibility or brook phase');
  let flags=park?1:0,bytes=park?12:4;
  for (const [i,p] of poses.entries()) if (p) {flags|=2<<i;bytes+=28;}
  if (!flags) return;
  const data=Buffer.alloc(bytes);
  data.writeUInt32LE(flags);
  let at=4;
  if (park) {
    at=data.writeUInt32LE(mats,at);
    at=data.writeFloatLE(flow,at);
  }
  for (const p of poses) if (p) {
    const {centre,q}=p;
    if (centre.length!==3 || !centre.every(v=>Number.isFinite(v) && Math.abs(v)<4000) ||
        q.length!==4 || !(Math.abs(1-Math.hypot(...q))<.001)) throw Error('Check temple pose');
    for (const v of [...toUE(...centre),...unrealTurn(q)]) at=data.writeFloatLE(v,at);
  }
  return data;
}

export function withLayers(base,blocks,flags=0) {
  const list=Object.entries(blocks).filter(([,data])=>data?.length);
  if (!list.length) return base;
  const extra=(flags&capabilitiesExt.turbines) && blocks.WND1?.length ? 6 :
    (flags&(capabilitiesExt.meadow|capabilitiesExt.vehicleTint|capabilitiesExt.walks)) &&
      (blocks.MEA1?.length || blocks.VTC1?.length || blocks.WLK1?.length) ? 5 : Number(!!blocks.SKY1?.length);
  const limit=11+extra+Number(blocks.PLS1?.length===16)+Number(blocks.VWR1?.length===4)+Number(!!blocks.YRD1?.length)+
    Number(!!blocks.SHP1?.length)+Number(!!blocks.WBR1?.length)+Number(blocks.HAN1?.length===20 || blocks.HAN2?.length===28)+
    Number(!!blocks.MCH1?.length)+Number(!!blocks.ONS1?.length)+Number(!!blocks.JNT1?.length)+
    Number(blocks.NSL1?.length===12)+Number(!!blocks.HRO1?.length)+Number(!!blocks.NDS1?.length)+
    Number(blocks.RBW1?.length===52)+Number(blocks.LUN1?.length===36)+Number(blocks.AST1?.length===204);
  if (list.length>limit || base.toString('ascii',0,4)!=='KWF4') throw Error('Invalid frame base');
  const head=Buffer.alloc(16);
  head.write('KXL1');
  head.writeUInt32LE(base.length,4);
  head.writeUInt32LE(list.length,8);
  const parts=[head,base];
  for(const [tag,bytes] of list) {
    if (!/^[A-Z][A-Z0-9]{3}$/.test(tag) || !Buffer.isBuffer(bytes) || bytes.length>524288)
      throw Error('Invalid optional layer');
    const h=Buffer.alloc(8);
    h.write(tag);
    h.writeUInt32LE(bytes.length,4);
    parts.push(h,bytes);
  }
  return Buffer.concat(parts);
}

// Share immutable tables across views, keeping the session and stream
// flags independent. Old readers can still use the original poses.
export async function crowdTables(session,social=false,styles=true) {
  const faces=[],rigs=new Map(),tracks=[],rows=styles?[]:undefined;
  const table=await rigTable(session,faces,social?rigs:null,social?tracks:null,rows);
  const walks=rows?.length===table.readUInt32LE(8)?walkTable(session,rows):undefined;
  return {table,faces,rigs,tracks,walks};
}

export function seasonBlock(state) {
  const {active,willow}=state??{};
  if (!Number.isInteger(active) || active<1 || active>63 ||
      ((active&2) && !(active&1)) || ((active&16) && !(active&8))) return;
  const tint=!!(active&8);
  if (tint && (!Array.isArray(willow) || willow.length!==3 ||
      !willow.every(v=>Number.isFinite(v) && v>=0 && v<=1))) return;
  const block=Buffer.alloc(tint?16:4);
  block.writeUInt32LE(active);
  if (tint) for (let i=0;i<3;i++) block.writeFloatLE(willow[i],4+4*i);
  return block;
}

export function frameWriter(folder,session,now=()=>performance.now(),social=false) {
  const ready=join(folder,'Features.kxl');
  // Keep the 12-byte KXA1 contract with older readers. New renderers
  // publish the second capability word before the original ready marker.
  const extension=join(folder,'Features2.kxl');
  let rainbow=false,visibility=false,moon,stars;
  let seasons=false,fineRoster=false,tower=false,sports=false,supporters=false,badges=false,roster=false,partitions=false,onsong=false;
  let servings=false,passage=false,pools;
  const stores=shopWriter(),trees=windbreakWriter();
  // The old view used bit 24 for yards. Only a current viewer can
  // request the windbreak rows and sessionFeatures remaps old requests.
  const wantsTrees=()=>!!((advertised&capabilities.viewer) && (advertised&capabilities.windbreaks));
  let enabled=0,advertised=0,next=0,bank,rigs;
  const catalogue=nightSky();
  let enabledExt=0,advertisedExt=0;
  async function prepare(shared) {
    enabled|=capabilities.windows|capabilities.atmosphere|capabilities.pavement|capabilities.hall|capabilities.viewer|capabilities.yards|capabilities.transport|capabilities.paint|
      capabilities.activities|capabilities.districts|capabilities.landmarks|capabilities.scene|capabilities.street|capabilities.flight|
      capabilities.pose|capabilities.shops|capabilities.skyline|capabilities.windbreaks|capabilities.river;
    enabledExt|=capabilitiesExt.sky|capabilitiesExt.meadow|capabilitiesExt.vehicleTint|capabilitiesExt.turbines;
    try {
      const data=shared??await crowdTables(session,social);
      const {table,faces,tracks,walks}=data;
      if (table.readUInt32LE(4)!==session) throw Error('Crowd session mismatch');
      rigs=social?data.rigs:null;
      publish(join(folder,'Citizens.kgc'),table);
      enabled|=capabilities.gait;
      if (walks && walks.readUInt32LE(4)===session) {
        try {
          publish(join(folder,'Walks.kgw'),walks);
          enabledExt|=capabilitiesExt.walks;
        } catch (error) { console.warn('기본 보행 유지 / Keeping the source walk',error.message); }
      }
      if (faces.length===table.readUInt32LE(8)) {
        try {
          publish(join(folder,'Faces.kgf'),faceTable(session,faces));
          enabled|=capabilities.faces|capabilities.near;
          enabledExt|=capabilitiesExt.compact;
          if (rigs?.size===faces.length) {
            bank=(await kit()).bank;
            enabled|=capabilities.social;
            if ([...rigs.values()].every(rig=>rig.stance)) enabled|=capabilities.stance;
            try {
              publish(join(folder,'Handset.khp'),handsetTable(session));
              enabled|=capabilities.handsets|capabilities.screen;
            } catch { console.warn('휴대폰 소품 생략 / Handset unavailable'); }
            try {
              publish(join(folder,'Flyer.khp'),handsetTable(session,'flyer'));
              enabled|=capabilities.flyers;
            } catch { console.warn('전단지 소품 생략 / Flyer unavailable'); }
            try {
              publish(join(folder,'Skewer.khp'),handsetTable(session,'skewer'));
              enabled|=capabilities.skewers;
            } catch { console.warn('꼬치 소품 생략 / Skewer unavailable'); }
            try {
              publish(join(folder,'Umbrella.khp'),handsetTable(session,'umbrella'));
              enabled|=capabilities.umbrellas;
            } catch { console.warn('우산 소품 생략 / Umbrella unavailable'); }
            try {
              publish(join(folder,'Cup.khp'),handsetTable(session,'cup'));
              publish(join(folder,'Iced.khp'),handsetTable(session,'cup-iced'));
              enabled|=capabilities.cups;
            } catch { console.warn('음료 소품 생략 / Drink unavailable'); }
            try {
              for (const [file] of satchels) publish(join(folder,file),handsetTable(session,file));
              enabled|=capabilities.bags;
            } catch { console.warn('손가방 소품 생략 / Hand luggage unavailable'); }
            if (tracks.length===faces.length) {
              try { publish(join(folder,'Motion.kgm'),faceTable(session,tracks,'KGM1')); }
              catch { console.warn('기본 군중 표정 유지 / Keeping the original street faces'); }
            }
          }
        } catch (error) {
          console.warn('기본 군중 얼굴 유지 / Keeping source crowd faces',error.message);
        }
      }
    } catch (error) {
      console.warn('기본 보행 자세 유지 / Keeping the original poses',error.message);
    }
  }
  function write(frame,serial,readFit) {
    const base=encodeFrame(frame,session,serial);
    if (!enabled) return base;
    if (!advertised && !advertisedExt && now()>=next) {
      next=now()+250;
      try {
        if (statSync(ready).size===12) {
          const ack=readFileSync(ready);
          const valid=ack.length===12 && ack.toString('latin1',0,4)==='KXA1' && ack.readUInt32LE(4)===session;
          if (valid) advertised=(sessionFeatures(ack.readUInt32LE(8))&enabled)>>>0;
          if (valid && statSync(extension,{throwIfNoEntry:false})?.size===12) {
            const extra=readFileSync(extension);
            if (extra.length===12 && extra.toString('latin1',0,4)==='KXB1' && extra.readUInt32LE(4)===session) {
              const features=extra.readUInt32LE(8);
              advertisedExt=(features>>>extensionShift)&enabledExt;
              sports=!!((advertised&capabilities.scene) && (features&1));
              supporters=sports && !!(features&2);
              badges=sports && !!(features&32);
              roster=sports && !!(features&64);
              fineRoster=roster && !!(features&128);
              tower=!!((advertised&capabilities.skyline) && (features&16));
              if ((advertised&capabilities.atmosphere) && (features&2048)) stars=starSession(folder,session);
              if ((advertised&capabilities.atmosphere) && (features&1024)) moon=moonSession(folder,session);
              rainbow=!!((advertised&capabilities.atmosphere) && (features&512));
              visibility=!!((advertised&capabilities.atmosphere) && (features&4096));
              partitions=!!(features&4);
              servings=!!(features&8192);
              if ((advertised&capabilities.river) && (features&32768)) {
                try { pools=poolSeason(poolCatalogue()); }
                catch { /* A partial set of local data still gets the original river. */ }
              }
              passage=!!((advertised&capabilities.landmarks) && (features&16384));
              onsong=!!((advertised&capabilities.street) && (features&8));
              seasons=!!((advertised&capabilities.street) && (features&256));
            }
          }
        }
      } catch (e) {if (!['ENOENT','EBUSY','EPERM','EACCES'].includes(e.code)) throw e;}
    }
    if (!advertised && !advertisedExt) return base;
    const blocks={};
    if ((advertised&capabilities.gait) && frame.gait?.length && frame.actors.length) blocks.GAI1=gaitBlock(frame);
    if ((advertisedExt&capabilitiesExt.walks) && blocks.GAI1) blocks.WLK1=walkBlock(frame);
    if ((advertised&capabilities.faces) && blocks.GAI1 && !frame.player.inside) blocks.FAC1=faceBlock(frame);
    if ((advertised&capabilities.near) && blocks.FAC1) blocks.NAR1=nearBlock(frame);
    if ((advertised&capabilities.social) && blocks.FAC1 && frame.gestures) {
      try {
        const devices=advertised&capabilities.handsets?{screen:!!(advertised&capabilities.screen)}:undefined;
        const stance=advertised&capabilities.stance?{}:undefined;
        const flyers=advertised&capabilities.flyers?{}:undefined;
        const skewers=advertised&capabilities.skewers?{}:undefined;
        const umbrellas=advertised&capabilities.umbrellas?{}:undefined;
        const cups=advertised&capabilities.cups?{}:undefined;
        const bags=advertised&capabilities.bags?{}:undefined;
        const block=gestureBlock(frame,bank,rigs,blocks.NAR1?readFit:null,devices,stance,flyers,skewers,umbrellas,cups,bags);
        blocks[devices?.read?'GST9':bags?.used?'GST8':cups?.used?'GST7':umbrellas?.used?'GST6':skewers?.used?'GST5':flyers?.used?'GST4':stance?.used?'GST3':devices?.used?'GST2':'GST1']=block;
      }
      catch { console.warn('기본 동작 유지 / Keeping the original crowd pose'); }
    }
    if ((advertised&capabilities.windows) && !frame.player.inside) blocks.WIN1=windowBlock(frame,
      !!(advertised&capabilities.districts),!!(advertised&capabilities.landmarks),!!(advertised&capabilities.skyline));
    if (advertised&capabilities.flight) blocks.FLT1=flightBlock(frame);
    if (advertised&capabilities.pose) blocks.PSE1=poseBlock(frame);
    if (advertised&capabilities.atmosphere) {
      const sky=skyBlock(frame);
      const local=!frame.hall && (advertised&capabilities.pavement) && pavementBlock(frame,sky);
      const sight=visibility && sky && !frame.hall && !frame.scene &&
        sightBlock(local || sky,frame.atmosphere.visibility);
      if (sight) blocks[local?'ATM4':'ATM3']=sight;
      else if (local) blocks.ATM2=local;
      else blocks.ATM1=sky;
    }
    if ((advertised&capabilities.scene) && !frame.player.inside) {
      if (advertised&capabilities.hall) blocks.HLL1=hallBlock(frame);
      if (!blocks.HLL1) blocks.SCN1=frame.scene;
    }
    if (frame.room?.serving!=null) {
      const {serial:room,serving}=frame.room;
      if (!servings || frame.room.sections || !Number.isInteger(serving) || serving<1 || serving>0xffffffff)
        throw Error('Invalid meal service');
      const tray=blocks.TRY1=Buffer.alloc(8);
      tray.writeUInt32LE(room);
      tray.writeUInt32LE(serving,4);
    }
    if (frame.room?.sections) {
      const {count,visible}=frame.room.sections;
      if (!partitions || !Number.isInteger(count) || count<2 || count>32 ||
          !Number.isInteger(visible) || visible<1 || !(visible&1) || visible>=2**count)
        throw Error('Invalid room sections');
      const section=blocks.RMS1=Buffer.alloc(8);
      section.writeUInt32LE(count);
      section.writeUInt32LE(visible,4);
    }
    const outside=!frame.player.inside && !blocks.SCN1 && !blocks.HLL1;
    if (sports && frame.match && (frame.match.kind===3 ? blocks.HLL1 : outside))
      blocks.MCH1=matchBlock(frame.match,supporters,badges);
    if (roster && blocks.MCH1) blocks.JNT1=frame.roster;
    if (fineRoster && blocks.JNT1) blocks.HRO1=frame.fineRoster;
    if (moon && outside && frame.sky?.night && frame.sky.lunar)
      blocks.LUN1=moon.block(frame.sky.lunar);
    if (stars && outside && frame.sky?.night && frame.sky.stars)
      blocks.AST1=stars.block(frame.sky.stars);
    if (rainbow && outside && (blocks.ATM1 || blocks.ATM2 || blocks.ATM3 || blocks.ATM4) && frame.atmosphere?.rainbow)
      blocks.RBW1=rainbowBlock(frame.atmosphere.rainbow);
    if (tower && outside && blocks.WIN1) blocks.NSL1=towerBlock(frame.sky?.tower);
    if (outside && (advertised&capabilities.viewer)) blocks.VWR1=viewerBlock(frame);
    if (outside && !blocks.VWR1 && passage) blocks.PLS1=passageBlock(frame);
    if (outside && (advertised&capabilities.yards)) blocks.YRD1=yardBlock(frame);
    if (outside && (advertised&capabilities.river)) {
      const river=riverBlock(frame,undefined,pools);
      if (river) blocks[river.length===28?'HAN2':'HAN1']=river;
    }
    if (outside && (advertised&capabilities.shops) && frame.player.mode!=='fly') blocks.SHP1=stores(frame.shops);
    if (outside && wantsTrees() && frame.player.mode!=='fly') blocks.WBR1=trees(frame.windbreaks);
    if ((advertised&capabilities.transport) && outside) blocks.MOV1=frame.transport;
    if (outside && (advertisedExt&capabilitiesExt.sky) && !blocks.AST1) blocks.SKY1=catalogue(frame);
    if (outside && (advertisedExt&capabilitiesExt.turbines)) blocks.WND1=windBlock(frame);
    if ((advertised&capabilities.paint) && blocks.MOV1) blocks.MPT1=frame.paint;
    if ((advertised&capabilities.activities) && outside) blocks.ACT1=frame.activities;
    if ((advertised&capabilities.street) && outside) blocks.STR1=frame.street;
    if (onsong && outside) blocks.ONS1=frame.onsong;
    if (seasons && outside) blocks.NDS1=seasonBlock(frame.seasons);
    if (blocks.STR1 && (advertised&capabilities.scene)) blocks.SGN1=frame.labels;
    if ((advertisedExt&capabilitiesExt.meadow) && outside) blocks.MEA1=frame.meadow;
    if (advertisedExt&capabilitiesExt.vehicleTint) blocks.VTC1=vehicleTintBlock(frame);
    return withLayers(base,blocks,advertisedExt);
  }
  const required=capabilities.gait|capabilities.faces|capabilities.near;
  return {prepare,write,get canFit(){return (advertised&required)===required;},
    get social(){return !!(advertised&capabilities.social);},
    get screen(){return !!(advertised&capabilities.screen && advertised&capabilities.handsets && advertised&capabilities.social);},
    get bags(){return !!(advertised&capabilities.bags && advertised&capabilities.social);},
    get stance(){return !!(advertised&capabilities.stance && advertised&capabilities.social);},
    get walks(){return !!(advertisedExt&capabilitiesExt.walks);},
    get compact(){return !!(advertisedExt&capabilitiesExt.compact);},
    get transport(){return !!(advertised&capabilities.transport);},
    get meadow(){return !!(advertisedExt&capabilitiesExt.meadow);},
    get street(){return !!(advertised&capabilities.street);},
    get shops(){return !!(advertised&capabilities.shops);},
    get windbreaks(){return wantsTrees();},
    get skyline(){
      const all=capabilities.windows|capabilities.districts|capabilities.landmarks|capabilities.skyline;
      return (advertised&all)===all;
    },
    get scene(){return !!(advertised&capabilities.scene);},
    get partitions(){return partitions;},
    get servings(){return servings;},
    // An empty direct visit need not build the crowd tables.
    allowPassage(){enabled|=capabilities.landmarks;},
    get passage(){return passage;},
    get onsong(){return onsong;},
    get seasons(){return seasons;},
    get match(){return sports;},
    get badges(){return badges;},
    get roster(){return roster;},
    get fineRoster(){return fineRoster;},
    get moon(){return !!moon;},
    get stars(){return stars;},
    close(){return Promise.all([moon?.close(),stars?.close()]);},
    get rainbow(){return rainbow;},
    get tower(){return tower;},
    get supporters(){return supporters;},
    get hall(){return !!(advertised&capabilities.hall);},
    get yards(){return !!(advertised&capabilities.yards);},
    get activities(){return !!(advertised&capabilities.activities);},
    get paint(){return !!(advertised&capabilities.paint);}};
}
