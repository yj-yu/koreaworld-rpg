// Static geometry comes from the same room the browser visits. Only
// the hall origin, camera and pose need to move once the game is running.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Document } from '@gltf-transform/core';
import * as T from 'three';
import { mergeGeometries,mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildDome } from '../../../public/places/gocheok-hall.js';
import { CAPACITY } from '../../../public/places/gocheok-seats.js';
import { DECK } from '../../../public/places/gocheok-plan.js';
import { paintDocument,canPaint } from './transport-paint.mjs';
import { toUE } from '../ue-mesh.mjs';
import { append,plan } from './landmark-stands.mjs';
import { hallId,hallInputs } from './hall-inputs.mjs';

const root=new URL('../../../',import.meta.url);

// Read the actual pixels from the source painters. The sealed document
// contains only the public generators and Three. No player canvases.
async function sheets() {
  const images=await paintDocument(add=>{
    // Serve the closed set at the same public URLs as the game. Three
    // belongs to the temporary paint page, outside the game source tree.
    for (const file of hallInputs) add(file.slice('public/'.length),readFileSync(new URL(file,root)));
  },page=>page.evaluate(async()=>{
    const T=await import(new URL('three.module.js',document.baseURI).href);
    const {buildDome}=await import('/places/gocheok-hall.js');
    const room=buildDome(T,{low:false});
    const maps=[];
    try {
      for (const m of room.group.children[0].children) {
        const t=m.material.map;
        if (!t || m.name==='gocheok-seat-numbers') continue;
        if (!t.isCanvasTexture || !t.flipY || t.colorSpace!==T.SRGBColorSpace)
          throw Error('Unexpected dome painting');
        // Some painters choose UV rectangles while drawing (in particular
        // the two scoreboards and the wayfinding atlas). A canvas-free
        // mesh alone would sample just the white corner of that picture.
        const uv=m.geometry.getAttribute('uv'),p=new T.Vector2(),coords=[];
        t.updateMatrix();
        for (let i=0;i<uv.count;i++) {
          p.fromBufferAttribute(uv,i).applyMatrix3(t.matrix);
          coords.push(p.x,1-p.y);
        }
        maps.push([m.name,t.image.toDataURL('image/png').split(',')[1],coords]);
      }
    } finally { room.dispose(); }
    return maps;
  }));
  return new Map(images.map(([key,png,coords])=>[key,{bytes:Buffer.from(png,'base64'),coords}]));
}

// sheet() can make geometry without a canvas backend. This synchronous
// section never yields while the temporary document is installed.
function build() {
  const previous=globalThis.document;
  try {
    globalThis.document={createElement:()=>({getContext:()=>null})};
    return buildDome(T,{low:false});
  } finally {
    if (previous===undefined) delete globalThis.document;
    else globalThis.document=previous;
  }
}

export function domeSeats(room) {
  const group=room.group.children[0];
  const shells=group.children.filter(m=>m.name.startsWith('gocheok-seats-'));
  const frames=group.children.filter(m=>m.name==='gocheok-chair-hardware');
  const badges=group.children.filter(m=>m.name==='gocheok-seat-numbers');
  const count=shells.reduce((n,m)=>n+m.count,0);
  if (frames.length!==shells.length || badges.length!==shells.length || count!==CAPACITY)
    throw Error('Incomplete dome sections');
  const poses=new Float32Array(16*count),paint=new Float32Array(3*count),numbers=new Int16Array(count);
  const matrix=new T.Matrix4(),rot=new T.Quaternion(),centre=new T.Vector3(),size=new T.Vector3();
  const point=new T.Vector3();
  let plate,offset=0;
  for (const [k,m] of shells.entries()) {
    const hardware=frames[k],{position:p,uv}=badges[k].geometry.attributes;
    const src=m.instanceMatrix.array;
    if (m.count!==hardware.count || !src.every((v,i)=>v===hardware.instanceMatrix.array[i]) ||
        p.count!==m.count*4 || uv.count!==p.count) throw Error('Inconsistent dome row');
    poses.set(src,offset*16);
    paint.set(m.instanceColor.array,offset*3);
    for (let i=0;i<m.count;i++) {
      matrix.fromArray(src,16*i).decompose(centre,rot,size);
      // Tags in the browser have fixed physical width even on wider seats.
      matrix.compose(centre,rot,size.set(1,1,1)).invert();
      const j=i*4;
      const x=Math.floor(uv.getX(j)*8),y=Math.floor((1-uv.getY(j))*8);
      numbers[offset+i]=x+8*y;
      if (!plate) plate=Array.from({length:4},(_,n)=>new T.Vector3().fromBufferAttribute(p,j+n).applyMatrix4(matrix));
      for (let n=0;n<4;n++) {
        if (Math.floor(uv.getX(j+n)*8)!==x || Math.floor((1-uv.getY(j+n))*8)!==y ||
            point.fromBufferAttribute(p,j+n).applyMatrix4(matrix).distanceTo(plate[n])>.0001)
          throw Error('Unexpected dome seat tag');
      }
    }
    offset+=m.count;
  }
  const m=shells[0];
  room.tick(0,{x:0,y:500,z:0});
  const far=m.geometry;
  room.tick(0,{x:poses[12],y:poses[13]-DECK,z:poses[14]});
  if (m.geometry===far || !frames[0].visible) throw Error('Missing close mould');
  return {count,poses,paint,numbers,...moulds(m.geometry,frames[0].geometry,far,plate)};
}

// The original high shell has a curved front and injected ribs. Project
// each enamel tag onto the front, avoiding a second coplanar surface.
function moulds(shell,frame,far,plate) {
  const width=plate[1].x-plate[0].x,height=plate[2].y-plate[1].y;
  const centre=plate[0].clone().lerp(plate[2],.5);
  if (!(width>0 && height>0 && Math.abs(centre.x)<.0001)) throw Error('Invalid plate extent');
  function tagged(g,x=0) {
    const p=g.attributes.position;
    const uv=new T.Float32BufferAttribute(new Float32Array(p.count*2),2);
    if (x) for (let i=0;i<p.count;++i) uv.setX(i,x);
    g.setAttribute('uv',uv);
    g.computeVertexNormals();
    return g;
  }
  const make=(g,name)=>{
    const model=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.47}),1);
    model.name=name;
    return model;
  };
  // At middle distance retain the curved shell and use the browser's
  // low support silhouettes instead of the hinge, holder and fasteners.
  const supports=far.clone(), indices=[];
  const q=far.attributes.position;
  for (let i=0;i<q.count;i+=4) {
    const y=[0,1,2,3].map(n=>q.getY(i+n));
    if (Math.min(...y)<.3 || (Math.min(...y)>.59 && Math.max(...y)<.7))
      indices.push(...far.index.array.subarray(i*1.5,i*1.5+6));
  }
  supports.setIndex(indices);
  const middle=mergeGeometries([shell,mergeVertices(supports)]);
  const high=mergeGeometries([tagged(shell),tagged(frame,-1)]);
  const {position:p,uv}=high.attributes;
  let min=Infinity,max=-Infinity;
  for (let i=0;i<shell.attributes.position.count;i+=4) {
    if (p.getX(i+1)<=plate[0].x || p.getX(i)>=plate[1].x ||
        p.getY(i)>plate[0].y || p.getY(i+2)<plate[2].y ||
        p.getZ(i+2)<centre.z-.05) continue;
    min=Math.min(min,p.getX(i));
    max=Math.max(max,p.getX(i+1));
    for (let j=i;j<i+4;j++)
      uv.setXY(j,8+(p.getX(j)-centre.x)/width,.5+(p.getY(j)-centre.y)/height);
  }
  if (!(min<=plate[0].x && max>=plate[1].x)) throw Error('Dome plate outside the shell');
  return {seats:make(high,'gocheok-chair'),
    levels:[make(tagged(middle),'gocheok-middle'),make(tagged(far),'gocheok-far')]};
}

// The browser paints the lamps white and lays a large additive halo over
// each bank. Partition those same quads into two disjoint opaque draws so
// only the inset lenses light up. Keep their support, bezel and suspension.
export function roofParts(roof) {
  const {position:p,color:c}=roof.geometry.attributes,src=roof.geometry.index;
  if (p.count%4 || src.count!==p.count/4*6 || p.count!==c.count) throw Error('Invalid roof panels');
  const frames=[],lenses=[];
  const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),rim=new T.Color(0xa9c9ec);
  for (let i=0;i<p.count;i+=4) {
    const white=c.getX(i)===1 && c.getY(i)===1 && c.getZ(i)===1;
    const lamp=white && i>=4 && Math.abs(c.getX(i-4)-rim.r)<1e-5 &&
      Math.abs(c.getY(i-4)-rim.g)<1e-5 && Math.abs(c.getZ(i-4)-rim.b)<1e-5;
    if (lamp) {
      a.fromBufferAttribute(p,i);
      b.fromBufferAttribute(p,i+1).sub(a);
      d.fromBufferAttribute(p,i+3).sub(a);
      if (b.cross(d).y>=0) throw Error('Inverted lamp face');
    }
    (lamp?lenses:frames).push(i);
  }
  if (!lenses.length || !frames.length) throw Error('Incomplete roof');
  function part(name,rows) {
    const geometry=new T.BufferGeometry(),indices=new Uint32Array(rows.length*6);
    for (const [key,attr] of [['position',p],['color',c]]) {
      const data=new Float32Array(12*rows.length);
      rows.forEach((i,j)=>data.set(attr.array.subarray(3*i,3*i+12),12*j));
      geometry.setAttribute(key,new T.BufferAttribute(data,3));
    }
    for (const [j,i] of rows.entries()) for (let k=0;k<6;k++) {
      const corner=src.getX(i/4*6+k)-i;
      if (corner<0 || corner>3) throw Error('Shared roof topology');
      indices[6*j+k]=j*4+corner;
    }
    geometry.setIndex(new T.BufferAttribute(indices,1));
    const mesh=new T.Mesh(geometry,roof.material);
    mesh.applyMatrix4(roof.matrix);
    mesh.name=name;
    return mesh;
  }
  return [part(roof.name,frames),part('gocheok-lenses',lenses)];
}

// Group adjacent luminous faces into eight broad beams.
function banks(m) {
  const p=m.geometry.attributes.position,at=i=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrix);
  if (!p.count || p.count%4) throw Error('Invalid roof light grid');
  const centre=new T.Vector3(),lights=[];
  for (let i=0;i<p.count;i+=4) {
    const a=at(i),b=at(i+1),c=at(i+2);
    const normal=b.sub(a).cross(at(i+3).sub(a));
    const position=a.lerp(c,.5);
    if (!(normal.y<0)) throw Error('Unexpected roof lamp direction');
    centre.add(position);
    lights.push({position,normal});
  }
  centre.divideScalar(lights.length);
  const sectors=Array.from({length:8},()=>({at:new T.Vector3(),direction:new T.Vector3(),weight:0}));
  for (const {position,normal} of lights) {
    const yaw=Math.atan2(position.z-centre.z,position.x-centre.x);
    const bin=sectors[(Math.round(yaw*4/Math.PI)+8)%8],area=normal.length();
    bin.at.addScaledVector(position,area);
    bin.weight+=area;
    bin.direction.add(normal);
  }
  return sectors.map(({at,direction,weight})=>{
    if (!(weight>0 && direction.length()>0)) throw Error('Empty roof light sector');
    at.divideScalar(weight);
    direction.normalize();
    return {at:toUE(at.x,at.y,at.z),aim:[-direction.z,direction.x,direction.y]};
  });
}

// Estimated PBR response. Keep the field paint, colour variation under
// the stands, net opacity, roof lamps and broadcast boards in the source.
const finishes=new Map([
  ['gocheok-turf',[.83,0]],['gocheok-mound',[.9,0]],['gocheok-diamond',[.72,0]],
  ['gocheok-fibres',[.76,0]],['gocheok-concrete',[.82,.01]],['gocheok-backstop',[.55,.04]],
  ['gocheok-grandstand',[.57,.14]],['gocheok-boards',[.39,.08]],
  ['gocheok-vault',[.46,.29]],['gocheok-lenses',[.18,.03]],['gocheok-floodlights',[.23,0]],
]);

function fixed(doc,scene,m,images) {
  const name=m.name||'gocheok-fibres';
  const [roughness,metalness]=finishes.get(name);
  const source=m.material;
  const model=new T.Mesh(m.geometry,new T.MeshStandardMaterial({roughness,metalness}));
  model.name=name;
  model.applyMatrix4(m.matrix);
  const node=append(doc,scene,model);
  const prim=node.getMesh().listPrimitives()[0], mat=prim.getMaterial();
  mat.setDoubleSided(source.side===T.DoubleSide);
  if (name==='gocheok-lenses') mat.setEmissiveFactor([5.1,5.6,6]);
  // Lumen and bloom respond to the actual faces. Leave a faint source
  // halo for grazing angles without hiding the gaps between the lamps.
  if (source.transparent) mat.setAlphaMode('BLEND')
    .setBaseColorFactor([1,1,1,source.opacity*(name==='gocheok-floodlights' ? .085 : 1)]);
  if (source.map) {
    const image=images.get(m.name);
    if (!image) throw Error('Missing original painting '+name);
    const map=doc.createTexture().setMimeType('image/png').setImage(image.bytes);
    const wrap=t=>t===T.RepeatWrapping?10497:33071;
    const setup=info=>info.setWrapS(wrap(source.map.wrapS)).setWrapT(wrap(source.map.wrapT));
    mat.setBaseColorTexture(map);
    setup(mat.getBaseColorTextureInfo());
    const uv=prim.getAttribute('TEXCOORD_0'),{coords}=image;
    if (coords.length!==uv.getCount()*2 || !coords.every(Number.isFinite) ||
        !coords.some((value,i)=>value!==coords[i%2])) throw Error('Invalid painted UVs '+name);
    uv.setArray(new Float32Array(coords));
    if (name==='gocheok-floodlights' || name==='gocheok-boards') {
      mat.setEmissiveTexture(map).setEmissiveFactor(name==='gocheok-floodlights'?[1,1,1]:[.28,.28,.28]);
      setup(mat.getEmissiveTextureInfo());
    }
  }
}

export function domeModel(images) {
  const room=build(),group=room.group.children[0];
  try {
    group.updateMatrixWorld(true);
    const doc=new Document(),scene=doc.createScene();
    const roof=group.getObjectByName('gocheok-vault'),[vault,lamps]=roofParts(roof);
    for (const mesh of group.children) {
      if (mesh.isInstancedMesh || mesh.name==='gocheok-seat-numbers') continue;
      if (mesh===roof) {
        fixed(doc,scene,vault,images);
        fixed(doc,scene,lamps,images);
      } else fixed(doc,scene,mesh,images);
    }
    if (scene.listChildren().length!==finishes.size) throw Error('Incomplete field');
    const detail=domeSeats(room);
    append(doc,scene,detail.seats);
    return {doc,bytes:plan(detail),floods:banks(lamps)};
  } finally { room.dispose(); }
}

// The room is not an outdoor placement. Both tiers share every static
// part. The detail tier adds just one reusable mould and its KST2 plan.
export async function domeGroup(parts,cache,writePlan,exterior) {
  if (!canPaint()) return;
  const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
  const rules=[...hallInputs,...['hall-inputs','landmark-stands','landmark-dome','transport-paint']
    .map(name=>'tools/pc/world/'+name+'.mjs')];
  const entry={
    sha256:sha([exterior,...rules.map(f=>sha(readFileSync(new URL(f,root))))].join('/')),
    license:'CC-BY-SA-4.0',credit:'KO-OP (yj-yu/koreaworld-rpg), Gocheok tour and estimated seating',
  };
  let base=cache.get(hallId,'base',entry);
  let detail=base && cache.frames(hallId,base);
  const reused=!!detail;
  if (!detail) {
    const {doc,bytes,floods}=domeModel(await sheets());
    base=await parts(hallId,'base',entry,'prop',null,doc);
    base.floods=floods;
    const shell=base.parts.pop();
    if (shell.sourceNode!=='gocheok-chair') throw Error('Unknown dome mould');
    shell.nanite=false;
    shell.seatPlan=sha(bytes);
    writePlan(shell.seatPlan,bytes);
    detail={...base,tier:'detail',sourceHash:sha([base.sourceHash,shell.hash,shell.seatPlan].join('/')),
      baseHash:base.sourceHash,parts:[...base.parts,shell]};
  }
  return {group:{id:hallId,category:'prop',variants:[detail,base]},
    reused:reused ? [...detail.parts,...base.parts] : base.parts};
}
