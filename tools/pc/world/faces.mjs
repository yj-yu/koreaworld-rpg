// One shared source of crowd geometry. The head and wardrobe annotations
// are generated in the browser after loading each GLB, so the GLB alone
// has no eyes, expressions or colour groups.
import { BufferGeometry,BufferAttribute } from 'three';
import { create } from '../../../public/npc/npc-geo.js';
import { fitFeatures } from './face-fit.mjs';
import { packLin } from '../../../public/avatar/look.js';

const source=create({BufferGeometry,BufferAttribute});

export function augment(prim,fitted=true) {
  const g=new BufferGeometry();
  for(const [key,semantic,n] of [['position','POSITION',3],['normal','NORMAL',3],['uv','TEXCOORD_0',2],['color','COLOR_0',3]]) {
    const a=prim.getAttribute(semantic),data=new Float32Array(a.getCount()*n),tmp=[];
    for(let i=0;i<a.getCount();i++) {
      a.getElement(i,tmp);
      for(let j=0;j<n;j++) data[n*i+j]=tmp[j];
    }
    g.setAttribute(key,new BufferAttribute(data,n));
  }
  g.setIndex(new BufferAttribute(prim.getIndices().getArray(),1));
  const out=source.eyes(g);
  out.userData.headPivot=source.pivot(out);
  if (fitted) fitFeatures(out,prim.getAttribute('POSITION').getCount());
  return out;
}

// The rig and its pose table remain byte-for-byte KGC1. Send the small
// facial additions and material classes separately for newer readers.
export function faceRecord(body,prim) {
  const g=augment(prim);
  try {
    const {position:p,color,uv,aCls:cls}=g.attributes;
    if (!cls || cls.count!==p.count) throw Error('Missing citizen material classes');
    const base=prim.getAttribute('POSITION').getCount();
    const head=new Map(),classes=Array.from(cls.array.subarray(0,base)),indices=[];
    // A wrist attachment may also follow the facial geometry. Its state
    // belongs to the hand and cannot be inferred from the facial pose.
    for(let i=base;i<p.count;i++) if(uv.getX(i)===5*256+5) {
      head.set(i,head.size);
      classes.push(cls.getX(i));
    }
    for(let i=prim.getIndices().getCount();i<g.index.count;i+=3) {
      const row=[0,1,2].map(j=>head.get(g.index.getX(i+j)));
      if(row.every(Number.isInteger)) indices.push(...row);
      else if (row.some(Number.isInteger)) throw Error('Mixed attachment');
    }
    if (!base || !head.size || head.size>2048 || !indices.length || indices.length>12288 ||
        classes.some(k=>!Number.isInteger(k)||k<0||k>8)) throw Error('Unsupported face topology');
    const out=Buffer.alloc(56+28*head.size+4*indices.length+classes.length);
    out.write(body.id,0,31);
    [base,head.size,indices.length].forEach((n,i)=>out.writeUInt32LE(n,32+4*i));
    const write=(v,at)=>{
      if (!Number.isFinite(v)) throw Error('Invalid facial data');
      out.writeFloatLE(v,at);
    };
    g.userData.headPivot.forEach((v,i)=>write(v,44+4*i));
    let at=56;
    for (const i of head.keys()) {
      for (const value of [p.getX(i),p.getY(i),p.getZ(i),color.getX(i),color.getY(i),color.getZ(i),uv.getY(i)]) {
        write(value,at);at+=4;
      }
    }
    for(const k of indices) {out.writeUInt32LE(k,at);at+=4;}
    out.set(classes,at);
    return out;
  } finally {g.dispose();}
}

export function faceTable(session,records) {
  if (!session || !records.length || records.length>32) throw Error('Missing face pack');
  const head=Buffer.alloc(16);
  head.write('KGF1');head.writeUInt32LE(session,4);head.writeUInt32LE(records.length,8);
  const out=Buffer.concat([head,...records]);
  if (out.length>2097152) throw Error('Face data over budget');
  return out;
}

// A FAC1 record matches the corresponding GAI1 instance. No social data,
// messages, age, name or durable character key is part of this projection.
export function faceBlock(frame) {
  const {faces,gait}=frame;
  if (!faces?.length || faces.length!==gait?.length) return;
  const out=Buffer.alloc(44*faces.length);
  for (let j=0;j<faces.length;j++) {
    const [index,head,pose,smile,clock,width,skin,hair,shirt,legs,weather]=faces[j];
    if (index!==gait[j][0] || ![head,pose,smile,clock,width].every(Number.isFinite) ||
        Math.abs(head)>1.201 || pose<0 || pose>1 || Math.abs(smile)>1 || clock<0 || clock>10000 ||
        width<.5 || width>1.5 || ![skin,hair,shirt,legs].every(c=>Number.isInteger(c)&&Math.abs(c)<=0xffffff) ||
        shirt<0 || !Number.isInteger(weather) || weather<0 || weather>11) throw Error('Invalid citizen expression');
    const at=j*44;
    out.writeUInt32LE(index,at);
    for (const [k,v] of [head,pose,smile,clock,width].entries()) out.writeFloatLE(v,at+4+4*k);
    const flags=(legs<0?1:0)|(hair<0?2:0)|(skin<0?4:0)|(weather<<3);
    const top=skin?packLin('#'+shirt.toString(16).padStart(6,'0')):0;
    for(const [k,v] of [Math.abs(skin),Math.abs(hair),top,Math.abs(legs),flags].entries())
      out.writeUInt32LE(v,at+24+4*k);
  }
  return out;
}
