// The same phone, palm, handedness and finger measurements as people/props.
// A rig stores its two bind poses once. A fitted body has its own hands and
// no published wrist joints, so retain just its sixteen actual walk samples.
import * as THREE from 'three';
import { createProps,shapeOf } from '../../../public/people/props.js';
import { jointsOf,measure } from '../../../public/people/poser.js';
import { recordings } from './walk-clips.mjs';

const props=createProps({THREE});
const sides={call:'L',callR:'R',screen:'L',standScreen:'L'};
const modes=['call','callR','screen'];
export const handsetId='handheld/phone';

function hold(list,bones,side) {
  const person={list,bones};
  person.marks=measure(jointsOf(person));
  return props.hold(person,'phone',{side});
}

// Same axes as encodeMesh and KWO1. Columns describe vectors in unit
// lengths and a centre in cm. Preserve the source scale of a child's grip.
function basis(item,scale=1) {
  item.update(0);
  item.object.updateMatrix();
  const m=item.object.matrix.elements;
  const column=(i,v=scale)=>[-m[i+2]*v,m[i]*v,m[i+1]*v];
  const values=[...column(8,-scale),...column(0),...column(4),...column(12,100*scale)];
  if (!values.every(x=>Math.abs(x)<=500)) throw Error('Invalid phone grip');
  return values;
}

function compatible(bank) {
  return modes.every((name,i)=>recordings[14+i]===name) &&
    Object.entries(sides).every(([name,side])=>bank.clips.get(name)?.grip===side);
}

export function bindPhones(bank,list,order) {
  if (!compatible(bank) || order[9]!=='Wrist.L' || order[13]!=='Wrist.R') return;
  // A resting arm is already posed. Skinning matrices instead transform
  // from bindP / bindQ. Present the two absolute wrist frames as roots
  // while keeping the full bind list for the palm and finger landmarks.
  const bones=Object.fromEntries(list.filter(b=>b.name==='Wrist.L' || b.name==='Wrist.R').map(b=>[b.name,{
    position:new THREE.Vector3(...b.bindP),quaternion:new THREE.Quaternion(...b.bindQ)
  }]));
  return ['L','R'].flatMap(side=>{
    const item=hold(list,bones,side);
    try {return basis(item);} finally {item.dispose();}
  });
}

export function walkingPhone(bank,walk,list,actor,scale) {
  const name=recordings[walk-1];
  if (!modes.includes(name) || !compatible(bank)) return;
  const item=hold(list,actor.bones,sides[name]);
  return {walk,sample:()=>basis(item,scale),dispose:()=>item.dispose()};
}

export function handsetTrack(out,phone,frames) {
  if (!phone || frames.length!==16) return;
  const bytes=Buffer.alloc(32+16*48);
  out.copy(bytes,4,4,28);
  bytes.write('KPH1');
  bytes.writeUInt32LE(phone.walk,28);
  frames.forEach((frame,j)=>frame.forEach((x,i)=>bytes.writeFloatLE(x,32+j*48+i*4)));
  return bytes;
}

export function handsetMesh(doc) {
  const g=shapeOf('phone'),buffer=doc.createBuffer();
  const attr=(data,type='VEC3')=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(
    type==='SCALAR'?Uint32Array.from(data):Float32Array.from(data));
  const prim=doc.createPrimitive().setAttribute('POSITION',attr(g.position)).setAttribute('NORMAL',attr(g.normal))
    .setAttribute('COLOR_0',attr(g.color)).setIndices(attr(g.index,'SCALAR'));
  return [doc.createNode('phone').setMesh(doc.createMesh('phone').addPrimitive(prim)),prim];
}
