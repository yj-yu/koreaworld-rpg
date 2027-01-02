// A worker builds the same KAM1 models that the native reader already
// validates. A solid and all its blend shapes share one topology. Position
// and normal deltas are relative to the same reference pose.
import { BufferGeometry,Float32BufferAttribute,Color,Vector3 } from 'three';
import { channels } from './expression.mjs';

export const rgb=hex=>new Color(hex).toArray();
export const tint=(c,k)=>c.map(v=>Math.min(1,Math.max(0,v*k)));
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const {cos,sin,PI}=Math;
const tau=2*PI;

// A ribbon, lathed panel or closed rounded form. The last column shares
// its vertices and shading with the first on a closed seam.
export function fabric() {
  const pos=[],col=[],idx=[];
  function grid(width,height,at,wrap=true,flip=false) {
    const start=pos.length/3,step=width+(wrap?0:1);
    for (let v=0;v<=height;v++) for (let u=0;u<step;u++) {
      const [x,y,z,c]=at(u/width,v/height);
      pos.push(x,y,z);col.push(...c);
      if (v<height && u<width) {
        const a=start+step*v+u,b=start+step*v+(u+1)%step;
        if (flip) idx.push(a,a+step,b,b,a+step,b+step);
        else idx.push(a,b,a+step,b,b+step,a+step);
      }
    }
  }
  function oval([x,y,z],[w,h,d],c,res=16) {
    grid(res,Math.max(4,res/2),(u,v)=>{
      const a=tau*u,b=(v-.5)*PI,r=cos(b);
      return [x+w*sin(a)*r,y+h*sin(b),z+d*cos(a)*r,c];
    });
  }
  // Parallel transport along a short seam prevents visible flips where
  // the tangent passes vertical. The seed is perpendicular to the path.
  function cord(path,r,c,res=6) {
    const pts=path.map(p=>new Vector3(...p));
    let a=new Vector3(1,0,0);
    const bases=pts.map((p,i)=>{
      const v=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
      if (Math.abs(v.dot(a))>.99) {
        if (Math.abs(v.x)<.9) a.set(1,0,0);
        else a.set(0,0,1);
      }
      const b=v.clone().cross(a).normalize();
      a=b.clone().cross(v).normalize();
      return [a,b];
    });
    grid(res,pts.length-1,(u,v)=>{
      const i=Math.round(v*(pts.length-1)),[a,b]=bases[i],d=typeof r==='function'?r(v):r;
      const p=pts[i].clone().addScaledVector(a,cos(tau*u)*d).addScaledVector(b,sin(tau*u)*d);
      return [...p.toArray(),typeof c==='function'?c(u,v):c];
    });
  }
  function finish() {
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(pos,3));
    g.setAttribute('color',new Float32BufferAttribute(col,3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return {geometry:g};
  }
  return {grid,oval,cord,finish};
}

export function model(meshes,options={}) {
  return encodeModel(meshes,options,false);
}

// Only the original people stage, at close range on a sports field.
// Other activities keep their own size limits and two-weight API.
export function fieldModel(meshes) {
  return encodeModel(meshes,{bones:66},true);
}

function encodeModel(meshes,{double=false,bones=0},field) {
  const keys=channels.filter(k=>meshes.some(m=>m.morphTargetDictionary?.[k]!=null));
  const vertices=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
  const indices=meshes.reduce((n,m)=>n+m.geometry.index.count,0);
  if (!Number.isInteger(bones) || bones<0 || (field ? bones!==66 || keys.length : bones>64)) throw Error('Invalid fitting rig');
  const stride=9+(bones?5:0)+6*keys.length,size=32+4*(stride*vertices+indices);
  if ((field ? size>7*1048576 || vertices>100000 || indices>420000 :
      size>4*1048576 || vertices>65536 || indices>300000) || !indices || indices%3)
    throw Error('Activity fitting exceeds one model');
  const bytes=Buffer.alloc(size),words=new Uint32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4);
  const values=new Float32Array(bytes.buffer,bytes.byteOffset,words.length);
  words.set([0x314d414b,vertices,indices,bones,keys.length,Number(double),stride,0]);
  let next=8,indicesAt=8+stride*vertices,base=0;
  for (const mesh of meshes) {
    const g=mesh.geometry;
    const {position:p,normal:n,color:c}=g.attributes;
    const offset=mesh.parent?.position?.toArray()??[0,0,0];
    const changes=keys.map(key=>{
      const k=mesh.morphTargetDictionary?.[key];
      if (k==null) return;
      if (!g.morphTargetsRelative) throw Error('Expected relative targets');
      return [g.morphAttributes.position[k],g.morphAttributes.normal[k]];
    });
    for (let i=0;i<p.count;i++) {
      for (let d=0;d<3;d++) values[next++]=p.getComponent(i,d)+offset[d];
      values.set(n.array.subarray(3*i,3*i+3),next);next+=3;
      values.set(c.array.subarray(3*i,3*i+3),next);next+=3;
      if (field) {
        const {joints,weights,owners}=mesh;
        const start=owners ? 4*owners[i] : 0;
        const sum=weights[start]+weights[start+1]+weights[start+2]+weights[start+3];
        if (!(sum>0)) throw Error('Empty field influence');
        const packed=next++*4;
        for (let k=0;k<4;k++) {
          const w=weights[start+k],j=w ? joints[start+k] : 0;
          if (!Number.isInteger(j) || j<0 || j>=bones || w<0) throw Error('Invalid field influence');
          bytes[packed+k]=j;
          values[next++]=w/sum;
        }
      } else if (bones) {
        const [a,b,weight]=mesh.skin(i);
        if (![a,b].every(k=>Number.isInteger(k) && k>=0 && k<bones) ||
            !(weight>=0 && weight<=1)) throw Error('Invalid fitting influence');
        words[next++]=a|(b<<8);
        values[next++]=1-weight;values[next++]=weight;
        next+=2; // Zero weights in the remaining slots.
      }
      for (const delta of changes) {
        if (delta) {
          values.set(delta[0].array.subarray(3*i,3*i+3),next);
          values.set(delta[1].array.subarray(3*i,3*i+3),next+3);
        }
        next+=6;
      }
    }
    for (const i of g.index.array) words[indicesAt++]=base+i;
    base+=p.count;
  }
  if (next!==8+stride*vertices || indicesAt!==words.length ||
      !values.subarray(8,next).every(Number.isFinite)) throw Error('Invalid fitting geometry');
  return {bytes,vertices,bones,indices:indices*(double?2:1),channels:keys.map(k=>channels.indexOf(k))};
}
