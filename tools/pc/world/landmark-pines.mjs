// Red pine boughs embedded in original landmark models. Keep the fitted
// trunk and bent branches. Replace only closed needle pads that match BOTH
// the colour ramp and the exact icosphere topology of addKoreanPine in
// scripts/lib/heritage-park-kit.mjs. No new tree, trunk or placement.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Vector3,Box3} from 'three';
import {createHash} from 'node:crypto';
import {headerEnd} from '../hero-images.mjs';
import {readModel} from '../gltf.mjs';
import {sprayUv,leafColor} from '../../../public/props-ext/street-trees.js';
import {packSeason,treeTwigs} from './tree-art.mjs';

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const ramp=[0x203822,0x2f5232,0x456b3a].map(rgb=>[16,8,0].map(i=>{
  const s=((rgb>>i)&255)/255;
  return 255*((s+.055)/1.055)**2.4;
}));
function needle(r,g,b) {
  if(r<3 || r>16 || g<9 || g>39 || b<3 || b>12) return false;
  const n=g<ramp[1][1]?0:1,a=ramp[n],d=ramp[n+1];
  const t=Math.max(0,Math.min(1,(g-a[1])/(d[1]-a[1])));
  return Math.abs(r-a[0]-t*(d[0]-a[0]))<1.05 && Math.abs(b-a[2]-t*(d[2]-a[2]))<1.05;
}

function padsOf(prim,matrix) {
  const pos=prim.getAttribute('POSITION'),colour=prim.getAttribute('COLOR_0'),index=prim.getIndices();
  if(!pos || !colour || !index || prim.getMode()!==4 ||
     prim.getMaterial()?.getAlphaMode()==='BLEND' || prim.listTargets().length) return [];
  const colors=colour.getArray(),stride=colour.getElementSize(),indices=index.getArray();
  if(!(colors instanceof Uint8Array) || !colour.getNormalized()) return [];
  const green=new Set();
  for(let i=0;i<colors.length;i+=stride)
    if(needle(colors[i],colors[i+1],colors[i+2])) green.add(i/stride);
  if(green.size<60) return [];
  // All neighbouring faces count, including ones outside this palette.
  // A leaf-coloured wall or sign can never lose a triangle at an edge.
  const joined=new Map();
  for(let i=0;i<indices.length;i+=3) for(let j=0;j<3;j++) {
    const v=indices[i+j];
    if(!green.has(v)) continue;
    let ring=joined.get(v);
    if(!ring) joined.set(v,ring=[]);
    ring.push(i);
  }
  const pads=[];
  for(const start of green) {
    const faces=new Set(),vertices=new Set([start]);
    let valid=true,five=0;
    for(const v of vertices) {
      green.delete(v);
      const ring=joined.get(v);
      if(!ring || (ring.length!==5 && ring.length!==6)) valid=false;
      if(!ring) continue;
      if(ring.length===5) five++;
      for(const face of ring) {
        faces.add(face);
        for(let j=0;j<3;j++) vertices.add(indices[face+j]);
      }
    }
    if(!valid || five!==12 || (vertices.size!==12 && vertices.size!==42) ||
       faces.size!==2*vertices.size-4) continue;
    const box=new Box3(),p=new Vector3();
    for(const v of vertices)
      box.expandByPoint(p.fromArray(pos.getElement(v,[])).applyMatrix4(matrix));
    const extent=box.getSize(new Vector3()),w=Math.max(extent.x,extent.z);
    if(w<.4 || w>14 || extent.y<w*.105 || extent.y>w*.61 ||
       Math.min(extent.x,extent.z)<.5*w) continue;
    pads.push({box,faces});
  }
  return pads;
}

// Each tip grows radial sprays through the middle and shorter upright
// fans at the perimeter. Bound the cards in the existing crown envelope
// even when the orientation of the parent mesh is not axis-aligned.
function fan(pad,out) {
  const centre=pad.box.getCenter(new Vector3()),r=pad.box.getSize(new Vector3()).multiplyScalar(.5);
  const {pos,norm,uv,idx,shade}=out;
  const start=pos.length;
  const angle=centre.x*3.91+centre.y*7.1+centre.z*5.33;
  const count=r.x+r.z<1.65?20:32;
  for(let i=0;i<count;i++) {
    const a=angle+i*2.39996323,c=Math.cos(a),s=Math.sin(a);
    const h=i%3===0,span=h?.49:.38;
    const d=h?.44:.26+.34*((i*7)%17)/16;
    const roll=.57*Math.sin(9.3*i+angle),side=Math.cos(roll)*span,tilt=Math.sin(roll)*span;
    const lift=h?.12:.64+.065*Math.cos(7.*i+angle);
    const level=h?.14*Math.sin(a*3.):.065+.08*Math.cos(i);
    const base=pos.length/3;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const along=d+v*(h?.48:.28);
      const x=c*along-s*u*side,z=s*along+c*u*side,y=level+lift*v+tilt*u;
      const scale=Math.max(1,Math.hypot(x,z),Math.abs(y));
      pos.push(centre.x+r.x*x/scale,centre.y+r.y*y/scale,centre.z+r.z*z/scale);
      const up=.67+y*.72,l=Math.hypot(x,up,z);
      norm.push(x/l,up/l,z/l);
      uv.push((u+1)/2,(v+1)/2);
      shade.push(Math.round(Math.min(255,185+53*y/scale+12*Math.sin(i+angle))));
    }
    // Give both sides the same crown normal as the original avenue trees.
    for(const j of [0,1,2,0,2,3,0,2,1,0,3,2]) idx.push(base+j);
  }
  // The highest tip is occasionally the model's highest point. Preserve
  // all six extrema even when a card misses one of the principal axes.
  const min=pad.box.min.toArray(),max=pad.box.max.toArray();
  for(let j=0;j<3;j++) {
    let lo=Infinity,hi=-Infinity;
    for(let k=start+j;k<pos.length;k+=3) {lo=Math.min(lo,pos[k]);hi=Math.max(hi,pos[k]);}
    const scale=(max[j]-min[j])/(hi-lo);
    for(let k=start+j;k<pos.length;k+=3) pos[k]=min[j]+(pos[k]-lo)*scale;
  }
}

export async function pineDetail(id,bytes,fit,season=packSeason()) {
  if(!id.startsWith('models/heroes/')) return;
  const source=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const head=source.subarray(20,headerEnd(source,source.length));
  if(!head.includes('COLOR_0') || !head.includes('_panel') || head.includes('FittedPineNeedles')) return;
  const doc=await readModel(source,id),root=doc.getRoot(),[scene]=root.listScenes();
  if(root.listScenes().length!==1 || root.listSkins().length || root.listAnimations().length) return;
  fit?.apply(doc);
  const out={pos:[],norm:[],uv:[],idx:[],shade:[]},seen=new Set();
  let removed=0,count=0;
  for(const node of root.listNodes()) {
    const mesh=node.getMesh();
    if(!mesh) continue;
    if(seen.has(mesh)) return;
    seen.add(mesh);
    const basis=new Matrix4().fromArray(node.getWorldMatrix());
    for(const prim of mesh.listPrimitives()) {
      const pads=padsOf(prim,basis);
      if(pads.length<5) continue;
      const skip=new Set();
      for(const pad of pads) {
        for(const face of pad.faces) skip.add(face);
        fan(pad,out);
      }
      const original=prim.getIndices(),indices=original.getArray();
      const keep=indices.filter((_,i)=>!skip.has(i-i%3));
      if(!keep.length) return;
      prim.setIndices(original.clone().setArray(keep));
      removed+=skip.size;count+=pads.length;
    }
  }
  if(!count) return;
  const texture=doc.createTexture('street_twigs').setMimeType('image/png').setImage(await treeTwigs(season));
  const material=doc.createMaterial('FittedPineNeedles').setRoughnessFactor(.85).setMetallicFactor(0)
    .setAlphaMode('MASK').setAlphaCutoff(.3).setBaseColorTexture(texture);
  const set=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(root.listBuffers()[0]);
  const order=new Uint8Array(out.shade.length);
  const sprays={order,bare:order,inner:order,leaf:order.slice().fill(23),shade:out.shade,uv:out.uv};
  const uv=sprayUv(sprays,season,'pine').map((x,i)=>i%2?1-x:x);
  const p=doc.createPrimitive().setMaterial(material)
    .setAttribute('POSITION',set('VEC3',new Float32Array(out.pos)))
    .setAttribute('NORMAL',set('VEC3',new Float32Array(out.norm)))
    .setAttribute('COLOR_0',set('VEC3',leafColor(sprays,'pine',[1,1,1])))
    .setAttribute('TEXCOORD_0',set('VEC2',uv))
    .setIndices(set('SCALAR',new Uint32Array(out.idx)));
  scene.addChild(doc.createNode('FittedPineNeedles').setMesh(doc.createMesh('Pine').addPrimitive(p)));
  for(const ext of root.listExtensionsUsed()) if(ext.extensionName==='EXT_meshopt_compression') ext.dispose();
  const glb=await io.writeBinary(doc);
  return {glb,count,removed,added:out.idx.length/3,replacement:true,entry:{
    sha256:createHash('sha256').update(source).update(glb).digest('hex'),license:'CC-BY-SA-4.0',
    credit:'KO-OP, original landmark pines with street tree needles in their fitted crowns'}};
}
