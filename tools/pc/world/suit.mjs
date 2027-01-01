// Source suit -> editable UE tiers. Shell silhouettes, hand sockets, jets and
// the local origin are from the game's own rig. Only the PC bake imports this.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import {
  BoxGeometry, CatmullRomCurve3, Color, CylinderGeometry, Euler, Matrix4,
  Quaternion, TorusGeometry, TubeGeometry, Vector3
} from 'three';
import { makeSuit, disposeSuit } from '../../../src/suit.js';
import { detailShell } from './tailor.mjs';
import { limbs,rest as resting } from './suit-pose.mjs';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const suitId='crowd/sky_suit';
// The armour takes its paint from the game's own material.
const profile={
  Trim:[.32,.66], Rubber:[.78,.08],
  Ice:[.3,.18,[.12,.78,.94]], Amber:[.38,.24,[1,.25,.04]],
  Exhaust:[.21,.1,[.23,.72,1]]
};
const sides=[-1,1];
const unit=new Vector3(1,1,1);
const matrix=(pos,rot=[0,0,0])=>new Matrix4().compose(new Vector3(...pos),
  new Quaternion().setFromEuler(new Euler(...rot)),unit);
function surface(name,kind,joint) {
  const xyz=[], normals=[], colours=[], indices=[];
  function append(g,transform,tint) {
    const geo=g.clone().applyMatrix4(transform), {position,normal,color}=geo.attributes;
    const offset=xyz.length/3, c=tint==null?null:new Color(tint);
    for(let i=0;i<position.count;i++){
      xyz.push(position.getX(i),position.getY(i),position.getZ(i));
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      if(c) colours.push(c.r,c.g,c.b,1);
      else colours.push(color.getX(i),color.getY(i),color.getZ(i),color.itemSize===4?color.getW(i):1);
    }
    if(geo.index) for(const index of geo.index.array) indices.push(offset+index);
    else for(let i=0;i<position.count;i++) indices.push(offset+i);
    geo.dispose();
  }
  return {name,kind,xyz,normals,colours,indices,joint,append,
    hardware(geometry,colour,position,rotation,world=new Matrix4()){
      append(geometry,world.clone().multiply(matrix(position,rotation)),colour);
      geometry.dispose();
    }
  };
}

// All hardware stays inside the reference silhouette in the bind pose.
// Directional fan blades face the chase camera. Cable endpoints enter the
// titanium casings rather than passing through the moving shoulder plates.
function hardware(rig,part) {
  const trim=part('Titanium','Trim'), lining=part('Gaskets','Rubber');
  const blue=part('Signals','Ice'), amber=part('Caution','Amber');
  const steel=0xa1b8c9, chrome=0xe6f3fb, graphite=0x536171, rubber=0x24333e;
  const h=Math.PI/2, tau=Math.PI*2;
  const disc=(r,l,segments=32)=>new CylinderGeometry(r,r,l,segments);
  const ring=(r,t,n=36)=>new TorusGeometry(r,t,7,n);
  const box=(x,y,z)=>new BoxGeometry(x,y,z);
  for(const side of sides) {
    // Intake shroud seats in the backpack. Its front is just proud of
    // the louvres so the rotor stays visible from the chase camera.
    const x=side*.137, yFan=1.466;
    lining.hardware(disc(.054,.094,48),rubber,[x,yFan,-.294],[h,0,0]);
    trim.hardware(ring(.052,.0038,48),steel,[x,yFan,-.341]);
    blue.hardware(ring(.045,.0015,48),0x49faff,[x,yFan,-.343]);
    for(let i=0;i<16;i++) {
      const a=i*tau/16, at=(r,z)=>[x+r*Math.cos(a),yFan+r*Math.sin(a),z];
      trim.hardware(box(.036,.006,.002),i%2?0x7794ab:steel,at(.027,-.343),[0,.077,a+side*.32]);
      if(i%2===0) trim.hardware(disc(.0025,.002,6),chrome,at(.052,-.345),[h,0,0]);
    }
    trim.hardware(disc(.012,.006,24),steel,[x,yFan,-.342],[h,0,0]);
    lining.hardware(disc(.008,.002,12),graphite,[x,yFan,-.345],[h,0,0]);
    const nozzle=side*.122;
    for(let i=0;i<4;i++)
      trim.hardware(ring(.084-i*.002,.002),i%2?steel:chrome,[nozzle,.966+i*.009,-.245],[h,0,0]);
    for(let i=0;i<18;i++){
      const a=i*tau/18;
      trim.hardware(box(.009,.045,.003),i%3?graphite:steel,
        [nozzle+.083*Math.sin(a),.932,-.245+.083*Math.cos(a)],[0,a,0]);
    }
    blue.hardware(ring(.073,.004,48),0x5deaff,[nozzle,.926,-.245],[h,0,0]);
    for(const dx of [-.008,.008]){
      const guide=[[.142,1.28,-.311],[.157,1.209,-.325],[.142,1.118,-.331],[.125,1.042,-.318]]
        .map(([u,v,w])=>new Vector3(side*(u+dx),v,w));
      lining.hardware(new TubeGeometry(new CatmullRomCurve3(guide),26,.006,8),dx<0?graphite:rubber,[0,0,0]);
    }
    for (let i=0;i<4;i++) {
      const y=1.102+i*.044;
      trim.hardware(box(.045,.008,.015),steel,[side*(.143+Math.sin(i*.9)*.011),y,-.332],[0,0,-side*.12]);
    }
    // Helmet transceivers, neck seal and alternating navigation lights.
    const ear=[side*.157,1.692,.004], rot=[0,0,h];
    trim.hardware(disc(.043,.012),steel,ear,rot);
    lining.hardware(disc(.035,.006),rubber,[side*.164,ear[1],ear[2]],rot);
    (side<0 ? amber : blue).hardware(ring(.027,.002),side<0?0xff8049:0x54edff,
      [side*.168,ear[1],ear[2]],[0,h,0]);
    trim.hardware(disc(.019,.006),graphite,[side*.168,ear[1],ear[2]],rot);
    for(let i=0;i<3;i++) {
      trim.hardware(disc(.004,.004,6),chrome,[side*(.055+i*.032),1.395+i*.009,.192],[h,0,0]);
    }
    const limb=side<0?rig.la:rig.ra;
    const arm=part(side<0?'LeftCuff':'RightCuff','Trim',limb);
    const glove=part(side<0?'LeftGlove':'RightGlove','Rubber',limb);
    for(let i=0;i<3;i++)
      arm.hardware(ring(.064,.002),i===1?graphite:chrome,[0,-.56+i*.008,.042],[h,0,0],limb.matrixWorld);
    // Segmented gloves curl in the same shoulder space as the source arm.
    for(let i=0;i<4;i++) {
      const dx=side*(i-1.5)*.0208, bottom=-.726+Math.pow(i-1,2)*.003;
      const finger=(w,l,d)=>new RoundedBoxGeometry(w,l,d,2,.005);
      glove.hardware(finger(.020,.061,.046),rubber,[dx,bottom+.01,.113],[.14,0,0],limb.matrixWorld);
      glove.hardware(finger(.020,.036,.048),rubber,[dx,bottom-.009,.087],[-.18,0,0],limb.matrixWorld);
      arm.hardware(finger(.019,.027,.011),graphite,[dx,bottom+.014,.135],[.16,0,0],limb.matrixWorld);
    }
    arm.hardware(new RoundedBoxGeometry(.097,.065,.023,3,.01),steel,[0,-.669,.034],[.05,0,0],limb.matrixWorld);
    for(let i=0;i<3;i++)
      arm.hardware(box(.084,.009,.011),graphite,[0,-.408-.032*i,-.103],[],limb.matrixWorld);
    arm.hardware(disc(.038,.018),graphite,[side*.071,-.318,.004],[0,0,h],limb.matrixWorld);
    arm.hardware(disc(.026,.019,8),steel,[side*.074,-.318,.004],[0,0,h],limb.matrixWorld);
    arm.hardware(ring(.027,.003),chrome,[side*.084,-.318,.004],[0,h,0],limb.matrixWorld);
    const hip=side<0?rig.ll:rig.rl, leg=hip.matrixWorld;
    const knee=part(side<0?'LeftKnee':'RightKnee','Rubber',hip), boot=part(side<0?'LeftBoot':'RightBoot','Trim',hip);
    for(let i=0;i<3;i++)
      knee.hardware(box(.111,.012,.014),rubber,[0,-.57-i*.035,-.126],[0,0,.1*side],leg);
    for(let i=0;i<4;i++)
      boot.hardware(box(.149,.012,.026),graphite,[0,-.88,-.058+i*.052],[],leg);
  }
  for(let i=0;i<3;i++)
    trim.hardware(ring(.119,.003),i===1?graphite:steel,[0,1.546+i*.008,0],[h,0,0]);
}

function mesh(doc,buffer,scene,part) {
  const {name,kind,finish,xyz,normals,colours,indices}=part;
  const attr=(type,values)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(Float32Array.from(values));
  const prim=doc.createPrimitive()
    .setAttribute('POSITION',attr('VEC3',xyz)).setAttribute('NORMAL',attr('VEC3',normals))
    .setAttribute('COLOR_0',attr('VEC4',colours))
    .setIndices(doc.createAccessor().setBuffer(buffer).setType('SCALAR').setArray(Uint32Array.from(indices)));
  if(kind){
    const [rough,metal,glow=[0,0,0]]=finish ?? profile[kind];
    prim.setMaterial(doc.createMaterial(kind).setRoughnessFactor(rough).setMetallicFactor(metal)
      .setEmissiveFactor(glow).setDoubleSided(true).setAlphaMode(kind==='Exhaust'?'BLEND':'OPAQUE'));
  }
  const node=doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim));
  if(part.joint){
    const [north,east,up]=part.joint.pivot;
    node.setExtras({koopFlight:{kind:part.joint.kind,pivotMeters:[east/100,up/100,-north/100]}});
  }
  scene.addChild(node);
  return [node,prim];
}

function rest(suit) {
  const u=suit.userData;
  for(const name of limbs) u[name].rotation.set(resting[name][0],0,resting[name][1]);
  suit.updateMatrixWorld(true);
  return u;
}

export async function skySuit(add,detail){
  let suit=makeSuit();
  try {
    rest(suit);
    const base=surface('SkySuit');
    suit.traverseVisible(p=>{ if(p.geometry) base.append(p.geometry,p.matrixWorld); });
    const doc=new Document();
    const info={credit:'KO-OP, src/suit.js',license:'Review LICENSE, LICENSE-DATA.md and NOTICE'};
    const source=createHash('sha256').update(readFileSync(new URL('../../../src/suit.js',import.meta.url))).digest('hex');
    add(suitId,source,info,...mesh(doc,doc.createBuffer(),doc.createScene(suitId),base));
    if(!detail) return;
    disposeSuit(suit);
    suit=makeSuit(detailShell);
    const u=rest(suit);
    const parts=new Map();
    const part=(name,kind,link)=>{
      if(!parts.has(name)){
        const joint=link && {kind:u.flames.includes(link)?'jet':[u.la,u.ra].includes(link)?'shoulder':'hip',
          pivot:[-100*link.position.z,100*link.position.x,100*link.position.y]};
        parts.set(name,surface(name,kind,joint));
      }
      return parts.get(name);
    };
    suit.traverseVisible(p=>{
      if(!p.geometry) return;
      const limb=limbs.map(name=>u[name]).find(l=>l===p.parent) ?? null;
      const section=limb===u.la?'LeftArm':limb===u.ra?'RightArm':limb===u.ll?'LeftLeg':limb===u.rl?'RightLeg':'Shell';
      const kind=p.material.isMeshBasicMaterial?'Ice':'Armour';
      const shell=part(section+kind,kind,limb);
      if(kind==='Armour') shell.finish=[p.material.roughness,p.material.metalness];
      shell.append(p.geometry,p.matrixWorld);
    });
    for(const jet of u.flames){
      jet.scale.set(1,.64,1);
      jet.updateMatrixWorld();
      part(jet.position.x<0?'LeftJet':'RightJet','Exhaust',jet).append(jet.geometry,jet.matrixWorld);
    }
    hardware(u,part);
    const art=new Document(), buffer=art.createBuffer(), scene=art.createScene(suitId);
    const joints={}, lights=[];
    for(const [name,p] of parts){
      mesh(art,buffer,scene,p);
      if(p.joint) joints[name]=p.joint;
      if(profile[p.kind]?.[2]) lights.push(name);
    }
    detail.set(suitId,{glb:await new NodeIO().writeBinary(art),joints,lights});
  } finally { disposeSuit(suit); }
}

// Replacements can keep the flight rig by preserving the moving node names.
// Only the source defines the hinge location and flight motion.
export function bindFlight(id,parts,design) {
  if(id!==suitId || !design?.lights) throw Error('Missing suit rig on '+id);
  const names=new Set(parts.map(p=>p.sourceNode));
  for(const moving of Object.keys(design.joints))
    if(!names.has(moving)) throw Error('Missing suit node '+moving);
  for(const p of parts){
    if(Object.hasOwn(design.joints,p.sourceNode)) p.flight=design.joints[p.sourceNode];
    if(design.lights.includes(p.sourceNode)) p.powered=true;
  }
}
