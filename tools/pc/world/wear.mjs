// KWO1 holds a fitted wardrobe, not player state. A dynamic body is sampled
// from the source rig. Rigid attachments use the same head transform rather
// than copying every hair or eyelash into each pose. Coordinates are UE cm.
import { Matrix3,Matrix4,Vector3 } from 'three';
import { encodeExpression,hasMotion } from './expressive-outfit.mjs';
import { palette } from './palette.mjs';
import { compactBody } from './compact-outfit.mjs';
import { handsetTrack } from './handsets.mjs';

const byte=v=>Math.max(0,Math.min(255,Math.round(v*255)));
const count=layers=>layers.reduce(([nv,ni],l)=>[nv+l.colours.length/3,ni+l.index.length],[0,0]);
function colourAndIndices(out,at,layers,base) {
  let first=0;
  for (const {index,colours,rough} of layers) {
    for(let i=0;i<colours.length;i+=3) {
      out[at++]=byte(colours[i]);out[at++]=byte(colours[i+1]);out[at++]=byte(colours[i+2]);out[at++]=byte(rough);
    }
    for(const i of index) {
      out.writeUInt32LE(first+i,base);
      base+=4;
    }
    first+=colours.length/3;
  }
  return base;
}
// The realistic people bring their own mesh, already cut for this format.
export function encodePerson(person,session,serial,level='full',animate=false,compact=false) {
  const {body,rigid}=person;
  rigid.sort((a,b)=>Number(hasMotion(b))-Number(hasMotion(a)));
  const options={session,serial,inverse:new Matrix4(),live:animate||['full','ultra'].includes(level),
    phone:person.phone,pose:person.pose,sample:(k,p,n)=>person.place(body[k],p,n)};
  if (compact) {
    try {
      const skin=compactBody(body,person.joints);
      if (skin) return write(body,rigid,options,skin);
    } catch {
      // A future source rig can still use the existing posed vertices.
    }
  }
  return write(body,rigid,options);
}
// pose() moves the body and returns where the head is. sample() then fills
// in the points and directions of one part.
function write(body,rigid,{session,serial,inverse,live,phone,pose,sample},skin) {
  const [b,bi]=count(body),[h,hi]=count(rigid);
  const full=32+4*(b+bi+h+hi)+h*24+48*(48+b*24);
  const bytes=skin?full-48*b*24+skin.bytes:full;
  if (!session || !serial || !b || !bi || b>48000 || h>950000 || full>96*1024*1024)
    throw Error('Unsupported fitted outfit');
  const out=Buffer.alloc(bytes);
  out.write(skin?'KWC1':'KWO1');
  let at=4;
  for (const v of [session,serial,b,bi,h,hi,48]) {out.writeUInt32LE(v,at);at+=4;}
  const f=v=>{
    if (!Number.isFinite(v) || Math.abs(v)>500) throw Error('Invalid fitted vertex');
    out.writeFloatLE(v,at);at+=4;
  };
  const vector=(v,k=1)=>{f(-v.z*k);f(v.x*k);f(v.y*k);};
  const end=colourAndIndices(out,at,body,at+(b+h)*4);
  at=colourAndIndices(out,at+b*4,rigid,end);
  const pt=new Vector3(),n=new Vector3();
  for(const {mesh,vertices} of rigid) {
    const mat=inverse.clone().multiply(mesh.matrixWorld);
    const normal=new Matrix3().getNormalMatrix(mat);
    const attrs=mesh.geometry.attributes;
    for(const i of vertices) {
      vector(pt.fromBufferAttribute(attrs.position,i).applyMatrix4(mat),100);
      vector(n.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normal));
    }
  }
  if (skin) at=skin.rest(out,at);
  const points=skin?null:body.map(l=>[new Float32Array(l.colours.length),new Float32Array(l.colours.length)]);
  const grips=[];
  for (const kind of ['walk','idle','run']) for (let j=0;j<16;j++) {
    const m=pose(kind,j/16);
    if (phone && kind==='walk') grips.push(phone.sample());
    if (m) {
      vector(pt.setFromMatrixColumn(m,2).negate());
      vector(pt.setFromMatrixColumn(m,0));
      vector(pt.setFromMatrixColumn(m,1));
      vector(pt.setFromMatrixPosition(m),100);
    } else for (const x of [1,0,0,0,1,0,0,0,1,0,0,0]) f(x);
    if (skin) {at=skin.row(out,at);continue;}
    for (let k=0;k<body.length;k++) {
      const [p,q]=points[k];
      sample(k,p,q);
      for(let i=0;i<p.length;i+=3) {
        vector(pt.fromArray(p,i),100);
        vector(n.fromArray(q,i));
      }
    }
  }
  if(at!==bytes) throw Error('Mismatched outfit size');
  const expression=live ? encodeExpression(rigid,inverse,session,serial,h,hi) : undefined;
  const finish=palette(body,rigid,out);
  // The C++ decoder releases its temporary joints before loading these
  // two companions. Do not raise the previous per-person memory budget.
  if (skin) {
    const scratch=skin.bytes+48*48;
    if (!expression || scratch>expression.length+finish.length || full+scratch>96*1024*1024)
      throw Error('Compact outfit exceeds the existing memory budget');
  }
  return {out,expression,finish,handset:handsetTrack(out,phone,grips),summary:{vertices:b+h,rigid:h,triangles:(bi+hi)/3,bytes,
    paletteBytes:finish.length,
    movementBytes:expression?.length??0,deforming:expression?.readUInt32LE(20)??0}};
}
