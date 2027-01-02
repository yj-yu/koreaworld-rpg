// Cook the gate and bridge surrounds from public/palaces/grounds.js. The measured
// deck remains separate. Each family uses one batch for the whole crossing.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FLOOR,TURN,terraceGeometry } from '../../../public/palaces/terrace.js';
import { fittingGeometry } from '../../../public/palaces/grounds.js';
import { readFileSync } from './build-inputs.mjs';
import { append } from './landmark-stands.mjs';
import { canPaint,paintDocument } from './transport-paint.mjs';
import { foundations,channelGeometry } from './palace-channel.mjs';
import { treeTransforms } from './palace-ponds.mjs';

export function grove({trees},tile) {
  const out={};
  for (const [key,mats] of Object.entries(trees)) {
    if (!['pine','zelk','gink'].includes(key)) throw Error('Unknown palace tree');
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
    if (!(matrix.determinant()>0)) throw Error('Degenerate palace fitting');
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

export async function appendStream(doc,scene,name,layout,plan,survey) {
  const {group,buckets,labels}=layout;
  const items=[];
  function put(kind,geometry,roughness,image,pose=group.matrixWorld) {
    const material=new T.MeshStandardMaterial({roughness,vertexColors:!image});
    const mesh=new T.Mesh(geometry,material);
    mesh.name='palace-'+kind+'-'+name;
    mesh.applyMatrix4(pose);
    const node=append(doc,scene,mesh);
    const prim=node.getMesh().listPrimitives()[0];
    if (geometry.attributes.uv1) {
      const flow=geometry.attributes.uv1.array;
      prim.setAttribute('TEXCOORD_1',doc.createAccessor().setType('VEC2').setArray(flow));
      if (kind==='stream') prim.getMaterial().setDoubleSided(false);
    }
    if (image) {
      const tex=doc.createTexture(mesh.name).setMimeType('image/png').setImage(image);
      prim.getMaterial().setBaseColorTexture(tex);
    }
    items.push(mesh.name);
    geometry.dispose();material.dispose();
  }
  if (plan) {
    // The small rocks once rested on top of the shallow map boxes. Keep
    // their plan positions but seat them just above the recessed water.
    for (const [m] of buckets.arch) m.elements[13]=plan.level-.012;
  }
  const solids=['block','round','arch'].filter(key=>buckets[key]).map(k=>instances(k,buckets[k]));
  put(plan?'bank':'wall',mergeGeometries(solids),.82);
  for (const g of solids) g.dispose();
  if (layout.indices.length) put('path',paving(layout),.94);
  if (buckets.shrub) put('shrubs',instances('shrub',buckets.shrub),.82);
  if (plan) {
    const {water,lining}=channelGeometry(plan,foundations(group,survey,plan));
    put('stream',water,.135);
    put('lining',lining,.79);
  }
  if (layout.terrace) {
    // The terrace is aligned with the street, not the gate model. Undo
    // only the host yaw here. The shared placement restores it at load.
    const {base,yaw}=layout.terrace;
    const pose=new T.Matrix4().makeRotationY(TURN-yaw).setPosition(0,FLOOR-base,0);
    put('terrace',terraceGeometry(T),.93,null,pose);
  }
  if (labels.length>1) throw Error('Unexpected palace signage');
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
