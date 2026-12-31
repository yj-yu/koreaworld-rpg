// For handheld props read the shared shape and grip
// definitions, never the player's screen, photographs, contacts or messages.
import * as THREE from 'three';
import { createProps,shapeOf } from '../../../public/people/props.js';
import { jointsOf,measure } from '../../../public/people/poser.js';

export const holdsPhone=name=>name==='phone' || name==='photo' || name==='selfie' ||
  name==='text' || name==='call' || name==='map_point';

// The shared solid has the coffee, ice and straw. The source draws
// the clear outer wall in a second transparent pass. Keep its rim
// in the single opaque section supported by the local hand props.
function icedCup() {
  const {position,normal,color,index}=shapeOf('cup-iced');
  const p=Array.from(position),n=Array.from(normal),c=Array.from(color),tri=Array.from(index);
  const ring=new THREE.LatheGeometry([[.039,.040],[.044,.058],[.044,.062],[.040,.065]]
    .map(([r,y])=>new THREE.Vector2(r,y)),26);
  const offset=p.length/3;
  for (const i of ring.index.array) tri.push(i+offset);
  p.push(...ring.attributes.position.array);
  n.push(...ring.attributes.normal.array);
  for (let j=0;j<ring.attributes.position.count;j++)
    c.push(...(j%4<2?[.23,.15,.11]:[.66,.74,.75]));
  ring.dispose();
  return {position:p,normal:n,color:c,index:tri};
}

// The four current hand-carried looks in citizen-avatar.js. Use
// the source shape unmodified, including the senior's plum handbag.
export const satchels=[
  ['Case.khp','briefcase','KBC1'],
  ['Handbag.khp','handbag','KBH1'],
  ['Tote.khp','tote','KBT1'],
  ['Plum.khp','handbag','KBP1','#8d6080']
];

// One immutable, session-local mesh for all wearers, in UE centimetres.
export function handsetTable(session,kind='phone') {
  const bag=satchels.find(([file])=>file===kind);
  const cold=kind==='cup-iced',coffee=cold || kind==='cup';
  if (!bag && !coffee && kind!=='phone' && kind!=='flyer' && kind!=='skewer' && kind!=='umbrella') throw Error('Invalid hand prop');
  // A white canopy preserves the darker underside. Tint only the cloth
  // on the client, so differently coloured umbrellas share one model.
  const rain=kind==='umbrella';
  const {position:p,normal:n,color:c,index:tri}=bag?shapeOf(bag[1],bag[3]):cold?icedCup():shapeOf(kind,rain?'#ffffff':undefined);
  const count=p.length/3,end=16+count*28;
  if (!session || count>2048 || count<3 || n.length!==p.length || p.length!==c.length ||
      !tri.length || tri.length>(rain?8346:8192) || tri.length%3 || end+tri.length*2>16+2048*28+8192*2) throw Error('Invalid handset');
  const bytes=Buffer.alloc(end+tri.length*2);
  bytes.write(bag?bag[2]:cold?'KIC1':coffee?'KCP1':rain?'KUM1':kind==='phone'?'KHP1':kind==='flyer'?'KFL1':'KSK1');
  bytes.writeUInt32LE(session,4);
  bytes.writeUInt32LE(count,8);
  bytes.writeUInt32LE(tri.length,12);
  // Paper or the food surface on the skewer, matching people/props.js.
  const roughness=bag?(bag[1]==='tote'?210:138):cold?64:coffee?189:rain?140:kind==='phone'?96:Math.round(255*(kind==='flyer'?.85:.35));
  for (let j=0,i=16;j<p.length;j+=3,i+=28) {
    const v=[-p[j+2]*100,p[j]*100,p[j+1]*100,-n[j+2],n[j],n[j+1]];
    for (let k=0;k<6;k++) bytes.writeFloatLE(v[k],i+k*4);
    for (let k=0;k<3;k++) bytes[i+24+k]=Math.round(Math.min(1,Math.max(0,c[j+k]))*255);
    bytes[i+27]=roughness;
  }
  // Preserve the authored winding through the same conversion as unreal.mjs.
  for (let j=0;j<tri.length;j++) bytes.writeUInt16LE(tri[j],end+2*j);
  return bytes;
}

// The same prop is passed across the gap once, then returned by reversing
// roles. Move just the hands. Drop the exchange outside reach or if either
// person has already turned away. Both roles use the same clock.
export function exchangeTarget(frame,rigs,request,width,giving) {
  const [i,,side,t,,,,j]=request;
  const a=frame.actors[i],b=frame.actors[j];
  if (!b || Math.abs(a[4]-b[4])>.18) return;
  const dx=b[3]-a[3],dz=b[5]-a[5],length=Math.hypot(dx,dz);
  if (!(length>.58 && length<1.24)) return;
  const x=dx/length,z=dz/length,c=Math.cos(a[6]),s=Math.sin(a[6]);
  const localX=x*c-z*s,localZ=x*s+z*c;
  if (localZ<.9 || x*Math.sin(b[6])+z*Math.cos(b[6])>-.9) return;
  const h=rigs.get(a[2].split('_')[0]).height*a[8];
  const k=rigs.get(b[2].split('_')[0]).height*b[8];
  const span=length*h/(h+k);
  const y=Math.min(a[4]+h*.73,b[4]+k*.73)-a[4];
  const otherY=y+a[4]-b[4];
  if (length>(h+k)*.355 || !(y>h*.50 && y<h*.79 && otherY>k*.50 && otherY<k*.79)) return;
  // Each palm supports its end of the phone. The contact point lies
  // further along the fingers than the centre used by the arm solver.
  const forward=span-.085;
  const phase=Math.min(1,Math.max(0,(.33-Math.abs(t-.67))/.17));
  const contact=phase*phase*(3-2*phase);
  return {x:localX*forward,y:y-.013,z:localZ*forward,height:a[8],width:a[8]*width,
    palm:[0,1,0],fingers:[-side*localX,0,localZ],hand:'loose',
    transfer:{giving,show:giving===(t<.67),x:span*localX,y,z:span*localZ,contact}};
}

// Reuse the original wrist and finger measurements. The rig's lifetime
// bounds the two transient grip objects. They never enter a browser scene.
export function grip(body,bones,scale,kind='phone') {
  const model={bones:body.bones,list:bones};
  model.marks=measure(jointsOf(model));
  const props=createProps({THREE});
  const hold=side=>props.hold(model,kind,{side});
  const right=hold('R'),left=hold('L');
  const p=new THREE.Vector3(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
  const f=new THREE.Vector3(),across=new THREE.Vector3(),target=new THREE.Vector3();
  const basis=new THREE.Matrix4(),turn=new THREE.Quaternion();
  const relaxed=new THREE.Quaternion();
  function startPass(side) {
    const device=side<0?left:right;
    device.update();
    relaxed.copy(device.object.quaternion);
  }
  function pose(side,name,contact,w) {
    const device=side<0?left:right;
    device.update();
    p.copy(device.object.position);q.copy(device.object.quaternion);
    if (name==='photo' || name==='text') {
      // Two hands flank the screen. A single wrist would point the lens
      // into the other hand, particularly for a portrait of two friends.
      const blend=.5*w*w*(3-2*w);
      // A witness with a bag holds the phone in just one hand.
      // Keep the lens facing the street without averaging in the bag.
      if (!contact?.spare) {
        const other=side<0?right:left;
        other.update();
        p.lerp(other.object.position,blend);
      }
      // The wrists can turn past opposite rotations on the way up.
      // Aim the screen at the reader instead of averaging that half turn.
      const half=name==='photo'?.05:.18;
      q.slerp(turn.set(0,Math.cos(half),Math.sin(half),0),2*blend);
    }
    p.multiplyScalar(scale);
    if (name==='bag' && contact?.arc) {
      // Roll the hanging load a little after each step. Never borrow a
      // previous swing from another wearer of the same base rig.
      q.premultiply(turn.setFromAxisAngle(across.set(1,0,0),contact.arc));
    }
    if (name==='cup') {
      // Keep the diameter independent of the wearer's scale. Guide
      // the last centimetre between the relaxed grip and the mouth.
      const {u,tilt,target:rim}=contact;
      q.setFromAxisAngle(across.set(1,0,0),tilt*u);
      if (rim) p.lerp(target.fromArray(rim),u**18);
    }
    if (name==='umbrella') {
      // Keep the canopy fixed relative to the shaft as the grip changes.
      const {dx,dy,dz,shift,width,height}=contact;
      p.x-=shift*dx/width;p.y-=shift*dy/height;p.z-=shift*dz/width;
      q.setFromUnitVectors(up,target.set(dx,dy,dz));
    }
    if (contact?.ground) {
      // Stay flat at the source mark through the descent. Lift with the
      // fingers, easing into the same grip used for the following walk.
      const {x,y,z,width,height,lift}=contact;
      const flat=lift?w:1;
      target.set(x/width,y/height,z/width);
      p.lerp(target,flat**18);
      q.copy(relaxed).slerp(turn.set(-Math.SQRT1_2,0,0,Math.SQRT1_2),flat);
    }
    const h=contact?.transfer;
    if (h) {
      // A shared centre at contact prevents a jump at the ownership change.
      const d=contact.width,r=contact.height;
      target.set(h.x/d,h.y/r,h.z/d);
      f.set(h.x,0,h.z).normalize().multiplyScalar(h.giving?1:-1);
      basis.makeBasis(across.crossVectors(f,up),f,up);
      p.lerp(target,h.contact);
      // Interpolate the whole turn from the relaxed grip. A second
      // interpolation from the turning wrist can reverse mid-reach.
      q.copy(relaxed).slerp(turn.setFromRotationMatrix(basis),w);
    }
    if (kind==='skewer' && contact.width!==contact.height) {
      // OnCrowd widens the hand and mouth but keeps the stick rigid.
      // Align its axis with their separation after that scaling.
      f.copy(up).applyQuaternion(q);
      target.set(f.x*contact.width,f.y*contact.height,f.z*contact.width).normalize();
      q.premultiply(turn.setFromUnitVectors(f,target));
    }
    if (contact?.tips) {
      // The attachment follows the person's scale. The free end of
      // the sheet stays the same distance from the grip in both rigs.
      target.set(0,.102,0).applyQuaternion(q);
      contact.tips.push([p.x*contact.width+target.x,p.y*contact.height+target.y,p.z*contact.width+target.z]);
    }
    const data=Buffer.alloc(28);
    for (const [i,x] of [-p.z*100,p.x*100,p.y*100,q.z,-q.x,-q.y,q.w].entries())
      data.writeFloatLE(x,4*i);
    return data;
  }
  return {startPass,pose};
}
