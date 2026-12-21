// KWO1 holds a fitted wardrobe, not player state. A dynamic body is sampled
// from the source rig. Rigid attachments use the same head transform rather
// than copying every hair or eyelash into each pose. Coordinates are UE cm.
import { BufferGeometry,Float32BufferAttribute,Matrix3,Vector3 } from 'three';
import { sections,sample,normals } from './fitting.mjs';
import { fitPortrait } from './portrait.mjs';
import { encodeExpression,hasMotion } from './expressive-outfit.mjs';
import { palette } from './palette.mjs';

const byte=v=>Math.max(0,Math.min(255,Math.round(v*255)));
const count=layers=>layers.reduce(([nv,ni],l)=>[nv+l.colours.length/3,ni+l.index.length],[0,0]);
const owned=(obj,ancestor)=>{
  for(let o=obj;o;o=o.parent) if(o===ancestor) return true;
  return false;
};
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
export function encodeOutfit(model,session,serial,{level='full',sculpt={}}={}) {
  const live=['full','ultra'].includes(level);
  const hd=['mini','full','ultra'].includes(level) && fitPortrait(model,sculpt,level,live);
  const head=model.fittings.head;
  const body=[],rigid=[];
  for(const part of sections(model.obj,level))
    (head && !part.mesh.isSkinnedMesh && owned(part.mesh,head) ? rigid:body).push(part);
  if(live && hd) rigid.sort((a,b)=>Number(hasMotion(b))-Number(hasMotion(a)));
  const [b,bi]=count(body),[h,hi]=count(rigid);
  const bytes=32+4*(b+bi+h+hi)+h*24+48*(48+b*24);
  if (!session || !serial || !b || !bi || b>48000 || h>950000 || bytes>96*1024*1024)
    throw Error('Unsupported fitted outfit');
  const out=Buffer.alloc(bytes);
  out.write('KWO1');
  let at=4;
  for (const v of [session,serial,b,bi,h,hi,48]) {out.writeUInt32LE(v,at);at+=4;}
  const f=v=>{
    if (!Number.isFinite(v) || Math.abs(v)>500) throw Error('Invalid fitted vertex');
    out.writeFloatLE(v,at);at+=4;
  };
  const vector=(v,k=1)=>{f(-v.z*k);f(v.x*k);f(v.y*k);};
  const end=colourAndIndices(out,at,body,at+(b+h)*4);
  at=colourAndIndices(out,at+b*4,rigid,end);
  const inv=head?.matrixWorld.clone().invert();
  const pt=new Vector3(),n=new Vector3();
  for(const {mesh,vertices} of rigid) {
    const mat=inv.clone().multiply(mesh.matrixWorld);
    const normal=new Matrix3().getNormalMatrix(mat);
    const attrs=mesh.geometry.attributes;
    for(const i of vertices) {
      vector(pt.fromBufferAttribute(attrs.position,i).applyMatrix4(mat),100);
      vector(n.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normal));
    }
  }
  const geos=body.map(l=>{
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(new Float32Array(l.colours.length),3));
    g.setIndex(l.index);
    return g;
  });
  for (const kind of ['walk','idle','run']) for (let j=0;j<16;j++) {
    model.pose(kind,j/16);
    if (head) {
      const m=head.matrixWorld;
      vector(pt.setFromMatrixColumn(m,2).negate());
      vector(pt.setFromMatrixColumn(m,0));
      vector(pt.setFromMatrixColumn(m,1));
      vector(pt.setFromMatrixPosition(m),100);
    } else for (const x of [1,0,0,0,1,0,0,0,1,0,0,0]) f(x);
    for (let k=0;k<body.length;k++) {
      const g=geos[k];
      const attr=g.attributes.position;
      attr.array.set(sample(body[k]));
      normals(body[k],g);
      for(let i=0;i<attr.count;i++) {
        vector(pt.fromBufferAttribute(attr,i),100);
        vector(n.fromBufferAttribute(g.attributes.normal,i));
      }
    }
  }
  for(const g of geos) g.dispose();
  if(at!==bytes) throw Error('Mismatched outfit size');
  const expression=live && hd ? encodeExpression(rigid,inv,session,serial,h,hi) : undefined;
  const finish=hd ? palette(body,rigid,out) : undefined;
  return {out,expression,finish,summary:{vertices:b+h,rigid:h,triangles:(bi+hi)/3,bytes,face:!!hd,
    paletteBytes:finish?.length??0,
    movementBytes:expression?.length??0,deforming:expression?.readUInt32LE(20)??0}};
}
