// Cook the bridge surround from public/palaces/grounds.js. The measured
// deck remains separate. Each family uses one batch for the whole crossing.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fittingGeometry } from '../../../public/palaces/grounds.js';
import { readFileSync } from './build-inputs.mjs';
import { append } from './landmark-stands.mjs';
import { canPaint,paintDocument } from './transport-paint.mjs';
import { treeTransforms } from './palace-ponds.mjs';

export function grove({trees},tile) {
  const out={};
  for (const [key,mats] of Object.entries(trees)) {
    if (!['pine','zelk'].includes(key)) throw Error('Unknown stream tree');
    out[key]=treeTransforms(mats,tile);
  }
  return out;
}

// Apply the whole affine transform for each stone, including crossfall.
// Keep the material tint in linear light and share one index buffer.
function instances(kind,rows) {
  const src=fittingGeometry(T,kind),{position,normal}=src.attributes;
  const n=position.count,verts=n*rows.length,base=src.index.array;
  const pos=new Float32Array(verts*3),norm=new Float32Array(verts*3);
  const rgb=new Float32Array(verts*3),idx=new Uint32Array(rows.length*base.length);
  const v=new T.Vector3(),N=new T.Matrix3(),col=new T.Color();
  for (const [i,[matrix,tint]] of rows.entries()) {
    if (!(matrix.determinant()>0)) throw Error('Degenerate bridge fitting');
    col.setHex(tint);
    N.getNormalMatrix(matrix);
    for (let j=0;j<n;++j) {
      const k=(n*i+j)*3;
      v.fromBufferAttribute(position,j).applyMatrix4(matrix).toArray(pos,k);
      v.fromBufferAttribute(normal,j).applyNormalMatrix(N).toArray(norm,k);
      col.toArray(rgb,k);
    }
    for (let j=0;j<base.length;++j) idx[i*base.length+j]=n*i+base[j];
  }
  src.dispose();
  const g=new T.BufferGeometry();
  for (const [key,attr] of [['position',pos],['normal',norm],['color',rgb]])
    g.setAttribute(key,new T.BufferAttribute(attr,3));
  return g.setIndex(new T.BufferAttribute(idx,1));
}

function paving({pos,colors,uv,indices}) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// The original water boxes overlap slightly to hide gaps. Average the
// touching top corners once, with independent left and right banks.
// Two joined sheets prevent the overlapping surfaces fighting in motion.
// UV0 is the local channel position in metres, also after a world rebase.
export function channelSkin(rows) {
  const pos=[],rgb=[],uv=[],indices=[];
  const tint=new T.Color(),q=new T.Vector3();
  for (const side of [-1,1]) {
    const cells=rows.filter(([m])=>Math.sign(m.elements[12])===side);
    const axis=k=>[...new Set(cells.map(([m])=>m.elements[k]))].sort((a,b)=>a-b);
    const xs=axis(12),zs=axis(14),stride=zs.length+1,base=pos.length/3;
    if (!xs.length || !zs.length || cells.length!==xs.length*zs.length)
      throw Error('Incomplete bridge channel');
    const samples=Array.from({length:(xs.length+1)*stride},()=>({p:new T.Vector3(),c:new T.Color(0),n:0}));
    const visited=new Set();
    for (const [m,colour] of cells) {
      const ix=xs.indexOf(m.elements[12]),iz=zs.indexOf(m.elements[14]);
      const a=ix*stride+iz;
      if (visited.has(a)) throw Error('Duplicate stream slab');
      visited.add(a);
      for (let i=0;i<=1;++i) for (let j=0;j<=1;++j) {
        const sample=samples[a+i*stride+j];
        sample.p.add(q.set(i-.5,.5,j-.5).applyMatrix4(m));
        sample.c.add(tint.setHex(colour));
        sample.n++;
      }
      const l=base+a,r=l+stride;
      indices.push(l,l+1,r+1,l,r+1,r);
    }
    for (const {p,c,n} of samples) {
      if (!n) throw Error('Uncovered bank');
      p.multiplyScalar(1/n); c.multiplyScalar(1/n);
      pos.push(p.x,p.y,p.z);
      rgb.push(c.r,c.g,c.b);
      uv.push(p.x,p.z);
    }
  }
  return paving({pos,colors:rgb,uv,indices});
}

// Reuse the source canvas offscreen. Reject missing-glyph boxes, and
// omit this optional textured face when the offline painter is absent.
async function lettering({text,vertical}) {
  if (!canPaint()) return;
  const [data]=await paintDocument(add=>{
    for (const name of ['palaces/grounds.js','palaces/delivery.js','lib/picture-stream.js'])
      add(name,readFileSync(new URL('../../../public/'+name,import.meta.url)));
  },page=>page.evaluate(async ({text,vertical})=>{
    const {paintLabel}=await import('/palaces/grounds.js');
    const canvas=document.createElement('canvas');
    const glyphs=new Set();
    for (const letter of new Set(text)) {
      paintLabel(canvas,letter,vertical);
      const png=canvas.toDataURL();
      if (glyphs.has(png)) return [];
      glyphs.add(png);
    }
    paintLabel(canvas,text,vertical);
    return [canvas.toDataURL().split(',')[1]];
  },{text,vertical}));
  if (data) return Buffer.from(data,'base64');
}

export async function appendStream(doc,scene,name,layout) {
  const {group,buckets,labels}=layout;
  const items=[];
  function put(kind,geometry,roughness,image) {
    const material=new T.MeshStandardMaterial({roughness,vertexColors:!image});
    const mesh=new T.Mesh(geometry,material);
    mesh.name='palace-'+kind+'-'+name;
    mesh.applyMatrix4(group.matrixWorld);
    const node=append(doc,scene,mesh);
    const prim=node.getMesh().listPrimitives()[0];
    if (image) {
      const tex=doc.createTexture(mesh.name).setMimeType('image/png').setImage(image);
      prim.getMaterial().setBaseColorTexture(tex);
    }
    items.push(mesh.name);
    geometry.dispose();material.dispose();
  }
  const solids=['block','round','arch'].filter(key=>buckets[key]).map(k=>instances(k,buckets[k]));
  put('bank',mergeGeometries(solids),.82);
  for (const g of solids) g.dispose();
  put('path',paving(layout),.94);
  put('shrubs',instances('shrub',buckets.shrub),.82);
  put('stream',channelSkin(buckets.brook),.26);
  if (labels.length>1) throw Error('Unexpected bridge signage');
  for (const label of labels) {
    const image=await lettering(label);
    if (!image) continue;
    const [x,y,z,w,h]=label.glyph;
    const plane=new T.PlaneGeometry(w,h).translate(x,y,z),{uv}=plane.attributes;
    for (let i=0;i<uv.count;++i) uv.setY(i,1-uv.getY(i));
    put('label',plane,1,image);
  }
  return items;
}
