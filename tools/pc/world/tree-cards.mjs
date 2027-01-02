// Three orthographic projections of the PC tree grown from street-trees.bin.
// Only used while packing. Keeping them fixed in object space preserves the
// original yaw, the root position and a continuous silhouette while turning.
import { Document } from '@gltf-transform/core';
import sharp from 'sharp';

const CELL=128, BORDER=8, SIZE=CELL*2, SAMPLES=4, SIDE=(CELL-BORDER*2)*SAMPLES, CUTOFF=.3;
const linear=Float32Array.from({length:256},(_,i)=>{
  const v=i/255;
  return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
});
const srgb=v=>Math.round(255*(v<=.0031308?12.92*v:1.055*Math.min(1,v)**(1/2.4)-.055));
const texel=(v,size)=>Math.floor((v-Math.floor(v))*size);

async function surface(part) {
  const m=part.getMaterial(), image=m.getBaseColorTexture().getImage();
  const {data,info}=await sharp(image).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const array=name=>part.getAttribute(name).getArray();
  return {p:array('POSITION'),uv:array('TEXCOORD_0'),color:array('COLOR_0'),tri:part.getIndices().getArray(),
    data,width:info.width,height:info.height,cut:m.getAlphaMode()==='MASK'?m.getAlphaCutoff()*255:0};
}

// Rasterize bark and cutout leaves together. A twig behind the trunk must
// never tint it. Average in linear space before the glTF sRGB conversion.
function project({p,uv,color,tri,data,width,height,cut},view,z,rgb) {
  const {u,v,w,lo,hi}=view;
  const x=new Float32Array(p.length/3), y=new Float32Array(x.length);
  for (let i=0;i<x.length;i++) {
    x[i]=SIDE*(p[i*3+u]-lo[u])/(hi[u]-lo[u])-.5;
    y[i]=SIDE*(hi[v]-p[i*3+v])/(hi[v]-lo[v])-.5;
  }
  for (let t=0;t<tri.length;t+=3) {
    const i=tri[t],j=tri[t+1],k=tri[t+2];
    const a=x[j]-x[i],b=x[k]-x[i],c=y[j]-y[i],d=y[k]-y[i],det=a*d-b*c;
    if (Math.abs(det)<1e-8) continue;
    const x0=Math.ceil(Math.min(x[i],x[j],x[k])),x1=Math.floor(Math.max(x[i],x[j],x[k]));
    const y0=Math.ceil(Math.min(y[i],y[j],y[k])),y1=Math.floor(Math.max(y[i],y[j],y[k]));
    for (let py=y0;py<=y1;py++) for (let px=x0;px<=x1;px++) {
      const dx=px-x[i],dy=py-y[i],B=(dx*d-dy*b)/det,C=(dy*a-dx*c)/det,A=1-B-C;
      if (A<0||B<0||C<0) continue;
      const n=py*SIDE+px,depth=A*p[i*3+w]+B*p[j*3+w]+C*p[k*3+w];
      if (depth<=z[n]) continue;
      const tx=texel(A*uv[i*2]+B*uv[j*2]+C*uv[k*2],width);
      const ty=texel(A*uv[i*2+1]+B*uv[j*2+1]+C*uv[k*2+1],height);
      const at=(ty*width+tx)*4;
      if (data[at+3]<cut) continue;
      z[n]=depth;
      for (let l=0;l<3;l++) rgb[n*3+l]=linear[data[at+l]]*
        (A*color[i*3+l]+B*color[j*3+l]+C*color[k*3+l]);
    }
  }
}

// A bare crown has mostly partial pixels. Applying a single fixed threshold
// to the raw projection either doubles its area or loses the twigs entirely.
// Match the visible area of this view in the 28, 14 and 7 pixel mips. Keep
// the same material threshold for all trees, without a per-frame shader.
function coverage(atlas,view,hits) {
  let threshold=0;
  for (const [step,weight] of [[4,.5],[8,.3],[16,.2]]) {
    const opacity=[];
    for (let y=view.row;y<view.row+CELL;y+=step) for (let x=view.col;x<view.col+CELL;x+=step) {
      let sum=0;
      for (let j=y;j<y+step;j++) for (let i=x;i<x+step;i++) sum+=atlas[(j*SIZE+i)*4+3];
      opacity.push(sum/(255*step*step));
    }
    opacity.sort((a,b)=>b-a);
    const pixels=hits/(SAMPLES*step)**2;
    const n=Math.max(1,Math.min(opacity.length-1,Math.round(pixels)));
    threshold+=weight*(opacity[n]+opacity[n-1])*.5;
  }
  const scale=CUTOFF/Math.max(.16,threshold);
  for (let y=view.row;y<view.row+CELL;y++) for (let x=view.col;x<view.col+CELL;x++) {
    const at=(y*SIZE+x)*4+3;
    atlas[at]=Math.min(255,Math.round(atlas[at]*scale));
  }
}

function paint(atlas,parts,view) {
  const z=new Float32Array(SIDE*SIDE).fill(-Infinity),rgb=new Float32Array(z.length*3);
  for (const part of parts) project(part,view,z,rgb);
  const sum=[0,0,0],samples=SAMPLES**2;
  const patches=Array.from({length:(CELL/8)**2},()=>[0,0,0,0]);
  const patch=(x,y)=>patches[(y>>3)*(CELL/8)+(x>>3)];
  let hits=0;
  for (let y=0;y<SIDE;y+=SAMPLES) for (let x=0;x<SIDE;x+=SAMPLES) {
    const to=((y/SAMPLES+view.row+BORDER)*SIZE+x/SAMPLES+view.col+BORDER)*4;
    let n=0,r=0,g=0,b=0;
    for (let j=0;j<SAMPLES;j++) for (let i=0;i<SAMPLES;i++) {
      const at=(y+j)*SIDE+x+i;
      if (z[at]===-Infinity) continue;
      n++; r+=rgb[at*3]; g+=rgb[at*3+1]; b+=rgb[at*3+2];
    }
    if (!n) continue;
    atlas[to]=srgb(r/n); atlas[to+1]=srgb(g/n); atlas[to+2]=srgb(b/n); atlas[to+3]=Math.round(n*255/samples);
    hits+=n; sum[0]+=r; sum[1]+=g; sum[2]+=b;
    const cell=patch(x/SAMPLES+BORDER,y/SAMPLES+BORDER);
    cell[0]+=r; cell[1]+=g; cell[2]+=b; cell[3]+=n;
  }
  if (!hits) throw Error('Empty tree projection');
  // Transparent black would darken the smallest masked mips. Carry this
  // projection's local colour beneath the gaps, keeping the trunk and crown
  // separate even as a broadleaf tree turns yellow.
  const fill=sum.map(c=>srgb(c/hits));
  for (const p of patches) if (p[3]) for (let i=0;i<3;i++) p[i]=srgb(p[i]/p[3]);
  for (let y=0;y<CELL;y++) for (let x=0;x<CELL;x++) {
    const at=((y+view.row)*SIZE+x+view.col)*4;
    if (!atlas[at+3]) {
      const c=patch(x,y),src=c[3]?c:fill;
      for (let i=0;i<3;i++) atlas[at+i]=src[i];
    }
  }
  coverage(atlas,view,hits);
}

export async function treeCards(mesh) {
  const parts=await Promise.all(mesh.listPrimitives().map(surface));
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  for (const {p} of parts) for (let i=0;i<p.length;i++) {
    const k=i%3;
    lo[k]=Math.min(lo[k],p[i]); hi[k]=Math.max(hi[k],p[i]);
  }
  // The horizontal card sits in the crown at the mean height of the sprays.
  const leaves=parts.find(p=>p.cut).p;
  let crown=0;
  for (let i=1;i<leaves.length;i+=3) crown+=leaves[i];
  crown/=leaves.length/3;
  const points=[],normals=[],coords=[],faces=[],atlas=Buffer.alloc(SIZE*SIZE*4);
  for (const [u,v,w,col,row] of [[0,1,2,0,0],[2,1,0,CELL,0],[0,2,1,0,CELL]]) {
    paint(atlas,parts,{u,v,w,lo,hi,col,row});
    const start=points.length/3;
    for (const [x,y] of [[0,0],[1,0],[1,1],[0,1]]) {
      const p=[0,crown,0];
      p[u]=x?hi[u]:lo[u]; p[v]=y?lo[v]:hi[v];
      points.push(...p);
      // Smooth normals light both sides as a crown, even on grazing views.
      const n=[p[0],w===1 ? .9 : .1+.5*p[1],p[2]],length=Math.hypot(...n);
      normals.push(...n.map(t=>t/length));
      coords.push((col+BORDER+x*(CELL-2*BORDER))/SIZE,(row+BORDER+y*(CELL-2*BORDER))/SIZE);
    }
    for (const i of [0,1,2,0,2,3]) faces.push(start+i);
  }
  const index=faces.slice();
  for (let i=0;i<faces.length;i+=3) index.push(faces[i],faces[i+2],faces[i+1]);
  const doc=new Document(),buffer=doc.createBuffer();
  const set=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const png=await sharp(atlas,{raw:{width:SIZE,height:SIZE,channels:4}}).png().toBuffer();
  const image=doc.createTexture('canopy').setMimeType('image/png').setImage(png);
  const m=doc.createMaterial('canopy').setRoughnessFactor(.87).setMetallicFactor(0)
    .setAlphaMode('MASK').setAlphaCutoff(CUTOFF).setBaseColorTexture(image);
  const part=doc.createPrimitive().setMaterial(m).setAttribute('POSITION',set('VEC3',Float32Array.from(points)))
    .setAttribute('NORMAL',set('VEC3',Float32Array.from(normals)))
    .setAttribute('TEXCOORD_0',set('VEC2',Float32Array.from(coords))).setIndices(set('SCALAR',Uint16Array.from(index)));
  doc.createScene().addChild(doc.createNode(mesh.getName()).setMesh(doc.createMesh(mesh.getName()).addPrimitive(part)));
  return doc;
}
