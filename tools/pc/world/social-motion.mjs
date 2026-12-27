// Transient corrections to the two existing street rigs. Pose the original
// clip with and without the hand request. Only the difference on the arm
// chains crosses the private link. Feet, grip props and gameplay stay put.
import * as THREE from 'three';
import { createBody } from '../../../public/people/pose.js';
import { createPoser } from '../../../public/people/poser.js';
import { at } from '../../../public/people/gestures.js';
import { actions } from './conversations.mjs';

export const armJoints=['L','R'].flatMap(s=>['Shoulder','UpperArm','LowerArm','Wrist'].map(n=>n+'.'+s));
export const fittedJoints=armJoints.concat(['L','R'].flatMap(s=>['Index','Middle','Ring','Pinky','Thumb']
  .flatMap(name=>Array.from({length:name==='Thumb'?3:4},(_,i)=>name+(i+1)+'.'+s))));
const quantum=4096;
const motion=new WeakMap();

function solver(bank,rig,fitted) {
  const {bones,leg,bodyY,scale,clips}=rig;
  const body=createBody(THREE,bank,{bones,leg,bodyY});
  const poser=createPoser(bank,{bones:body.bones,list:bones,leg,bodyY});
  const joints=(fitted?fittedJoints:armJoints).map(name=>body.names.indexOf(name)*12);
  if (joints.some(j=>j<0)) throw Error('Missing arm joint');
  const rest=new Float32Array(bones.length*12),posed=new Float32Array(rest.length);
  const walk=bank.clips.get(clips.walk),idle=bank.clips.get(clips.idle);
  const phase=(walking,p)=>walking?p:.6*(1-Math.cos(Math.PI*2*p))/idle.T;
  const spine=['Body','Hips','Abdomen','Torso','Chest'].map(k=>[body.bones[k],new THREE.Quaternion()]);
  const start=new THREE.Vector3();
  return (row,gait,name,side,t,w,contact)=>{
    const [,frac,from,before,fade]=gait;
    const walking=row<16,p=(row-(walking?0:16)+frac)/(walking?16:4);
    // The PC crowd and fitted outfits sample the same stride. Never let
    // a previous caller's hand or a different wardrobe affect this one.
    body.play(walking?walk:idle,phase(walking,p),fade?(from?walk:idle):null,
      fade?phase(from,before):0,1-(fade||0));
    poser.apply({},[]);
    body.world(0,0,0,0,scale);
    body.write(rest,0);
    for (const [bone,q] of spine) q.copy(bone.quaternion);
    start.copy(body.bones.Body.position);
    const opts={side:side<0?'L':'R',w};
    if (contact) {
      const {x,y,z,palm,height,width}=contact;
      const h=fitted?scale:scale*height,d=fitted?scale:scale*width;
      opts.arg={point:[x/d,y/h,z/d],palm,fingers:[0,1,0],hand:'palm'};
    }
    poser.apply({},[at(contact?'touch':name,t,opts)]);
    // The original stance and FAC1 already articulate the spine. Keep
    // the shoulders attached there even if the recipe also leans forward.
    for (const [bone,q] of spine) bone.quaternion.copy(q);
    body.bones.Body.position.copy(start);
    body.world(0,0,0,0,scale);
    body.write(posed,0);
    const bytes=Buffer.alloc(joints.length*24);
    let offset=0;
    for (const joint of joints) for (let i=joint;i<joint+12;i++) {
      const value=Math.round((posed[i]-rest[i])*quantum);
      if (!(Math.abs(value)<=6*quantum)) throw Error('Invalid arm movement');
      bytes.writeInt16LE(value,offset);offset+=2;
    }
    return bytes;
  };
}

function sample(bank,rig,fitted,row,gait,name,side,t,w,contact) {
  if (!rig || !w) return;
  if (!motion.has(rig)) motion.set(rig,solver(bank,rig,fitted));
  return motion.get(rig)(row,gait,name,side,t,w,contact);
}

// Two palms share a target in metres. Project it back through each person's
// yaw and proportions. The existing arm solver limits shoulder and wrist
// travel. Never shift a foot, stretch a limb or chase a departing partner.
function palms(frame,rigs,request,width) {
  const [i,code,side,t,,,,j]=request;
  const other=frame.gestures.find(r=>r[0]===j && r[7]===i && r[1]===code);
  if (!other || i===j || !Number.isInteger(j) || actions[code-1]!=='high_five')
    throw Error('Unpaired greeting');
  const a=frame.actors[i],b=frame.actors[j];
  const height=a[8],k=b[8];
  if (!(height>=.4 && height<=2 && k>=.4 && k<=2)) return;
  const dx=b[3]-a[3],dz=b[5]-a[5],length=Math.hypot(dx,dz);
  if (!(length>.45 && length<1.32 && Math.abs(a[4]-b[4])<.24)) return;
  const x=dx/length,z=dz/length,c=Math.cos(a[6]),s=Math.sin(a[6]);
  const localX=x*c-z*s,localZ=x*s+z*c;
  if (localZ<.8 || x*Math.sin(b[6])+z*Math.cos(b[6])>-.8) return;
  const h=rigs.get(a[2].split('_')[0]).height*height;
  const bh=rigs.get(b[2].split('_')[0]).height*k;
  // Allow the longer arm to cover slightly more of the shared distance.
  const span=length*h/(h+bh),across=.08*(other[2]-side);
  const away=Math.min(1,Math.max(0,(Math.abs((t+other[3])*.5-.58)-.055)/.3));
  const release=away*away*(3-2*away);
  const reach=span-.009-.095*release;
  const y=Math.min(a[4]+h*.95,b[4]+bh*.95)-a[4]-.065*release;
  return {x:localX*reach+localZ*across,y,z:localZ*reach-localX*across,
    height,width:height*width,palm:[-side*localX,0,localZ]};
}

// GST1: records sorted by the base actor index. Each carries just two facial
// weights, optionally eight crowd matrices and another 46 for a pinned fit.
export function gestureBlock(frame,bank,rigs,readFit) {
  if (!frame.gestures?.length || frame.player.mode!=='walk' || frame.player.inside || frame.secondary) return;
  if (frame.gestures.length>12) throw Error('Too many gestures');
  const chunks=[];
  let cursor=0,previous=-1;
  for (const values of frame.gestures) {
    const [index,code,side,t,w,brow,voice]=values;
    if ((values.length!==7 && values.length!==8) || !values.every(Number.isFinite) || !Number.isInteger(index) ||
        index<=previous || !Number.isInteger(code) || code<0 || code>actions.length ||
        Math.abs(side)!==1 || t<0 || t>6 || w<0 || w>1 || (!code && w) ||
        brow<0 || brow>1 || voice<0 || voice>1) throw Error('Invalid gesture');
    previous=index;
    while (cursor<frame.gait.length && frame.gait[cursor][0]<index) cursor++;
    const gait=frame.gait[cursor],actor=frame.actors[index];
    if (gait?.[0]!==index || actor?.[1]!=='citizen' || frame.faces[cursor]?.[0]!==index)
      throw Error('Missing gesture actor');
    const [arch,n]=actor[2].split('_'),row=Number(n);
    const contact=values.length===8 && palms(frame,rigs,values,frame.faces[cursor][5]);
    const name=values.length===8 && !contact?'wave_small':actions[code-1];
    const fitting=frame.near?.find(r=>r[0]===index);
    const arms=row<20 && (!gait[4] || gait[2]===0 || gait[2]===1) && w;
    const crowd=arms && sample(bank,rigs.get(arch),false,row,gait,name,side,t,w,contact);
    const fit=crowd && fitting && sample(bank,readFit?.(fitting[1],fitting[2]),true,row,gait,name,side,t,w,contact);
    if (!crowd && !brow && !voice) continue;
    const h=Buffer.alloc(24);
    h.writeUInt32LE(index);h.writeUInt32LE(actor[0],4);
    h.writeUInt32LE(fit?fitting[2]:0,8);
    h.writeUInt32LE(crowd?1:0,12);
    h.writeFloatLE(brow,16);h.writeFloatLE(voice,20);
    chunks.push(h);
    if (crowd) chunks.push(crowd);
    if (fit) chunks.push(fit);
  }
  if (chunks.length) return Buffer.concat(chunks);
}
