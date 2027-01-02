// Original positions, estimated size classes, base and offshore equipment
// from public/nature/wind-farms.js. These are rendering instances only.
// The game's wind farm manager still owns all ground collision volumes.
import {shape} from '../../../public/nature/wind-farms.js';
import {TERRAIN_TILE_SIZE as side} from '../../../src/chunk-format.js';
import {decodeSurfaceTile,sampleTri} from '../../../src/streamer.js';
import {horizonRelief} from './horizon-relief.mjs';
import {windSites} from './wind-block.mjs';

const relief=new WeakMap();
// A distant peak in the optional local terrain pack can differ from the
// game's coarse overview. Match the visible 100 m grid and its diagonal
// until the owning terrain arrives. Never build an 11 km ring of DEMs.
function vista(korea,origin,x,z) {
  if (!relief.has(korea)) relief.set(korea,horizonRelief(origin,korea));
  const landscape=relief.get(korea),cell=100;
  const x0=Math.floor(x/cell)*cell,z0=Math.floor(z/cell)*cell;
  landscape.begin(x0,z0);
  const h=new Float32Array(4),cover=new Uint8Array(4);
  for (let i=0;i<4;i++)
    [h[i],cover[i]]=landscape.point(x0+(i&1)*cell,z0+(i>>1)*cell,1);
  return sampleTri(h,2,2,x0,z0,cell,x,z,cover);
}
const level=(sea,y)=>!Number.isFinite(y)?0:sea?Math.max(0,Math.min(y,1)):y;

// KWR1 layout extension. The base position is always the game's own H().
// Optional last field supplies a separate visual correction in centimetres.
export function tileWindFarms(tx,tz,grids,korea,origin) {
  const ox=tx*side,oz=tz*side;
  const list=windSites(ox,oz,side);
  if (!list) return;
  const decoded=new Map(),rows=[];
  for (const {index,x,z,c,sea,phase} of list.rows) {
    const key=Math.floor(x/side)+','+Math.floor(z/side);
    let g=grids.get(key);
    if (g instanceof ArrayBuffer) {
      if (!decoded.has(g)) decoded.set(g,decodeSurfaceTile(g));
      g=decoded.get(g);
    }
    const y=g?sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover):korea.macroHeightAt(x,z);
    const base=level(sea,y);
    const row=[index,(oz-z)*100,(x-ox)*100,base*100,c,sea,phase,+!!g];
    if (!g && !sea && origin) {
      const model=vista(korea,origin,x,z);
      if (Number.isFinite(model) && Math.abs(model-base)>.01) row.push(model*100);
    }
    rows.push(row);
  }
  return {sizes:list.sizes,rows};
}

// Bake an ordinary neutral pose (80 m tower, 42 m radius) so neither
// bounds nor tiny coplanar faces collapse in an editor import. UV0.x is
// the source part number. The instance material applies PLACE / NORMAL
// to this mesh only, before the same two batches are rendered.
export function windMesh(fine) {
  const {P,N,C,I,K}=shape(fine),uv=[];
  for (let i=0;i<K.length;i++) {
    const j=i*3;
    const x=P[j],y=P[j+1],z=P[j+2],k=K[i];
    if (k===0 && y>0) P[j+1]=y*80;
    if (k===1) P[j+1]=y+80;
    if (k===2) {P[j]=x*42;P[j+1]=y*42+80;P[j+2]=z*42+3.9;}
    if (k===3) {P[j]=x*.22;P[j+1]=y*.22+82.6;P[j+2]=z*.22-5.2;}
    uv.push(k,0);
  }
  return {P,N,C,I,uv};
}

export async function windFarmGroups(parts) {
  const {Document,NodeIO}=await import('@gltf-transform/core');
  const {createHash}=await import('node:crypto');
  const groups=[];
  for (const fine of [false,true]) {
    const id='nature/wind-turbine'+(fine?'-fine':'');
    const {P,N,C,I,uv}=windMesh(fine);
    const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene(id);
    doc.getRoot().setDefaultScene(scene);
    const attr=(kind,data,Type=Float32Array)=>doc.createAccessor()
      .setBuffer(buffer).setType(kind).setArray(Type.from(data));
    const prim=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',P))
      .setAttribute('NORMAL',attr('VEC3',N)).setAttribute('COLOR_0',attr('VEC3',C))
      .setAttribute('TEXCOORD_0',attr('VEC2',uv)).setIndices(attr('SCALAR',I,Uint16Array))
      .setMaterial(doc.createMaterial('det').setMetallicFactor(0).setRoughnessFactor(.73));
    scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim)));
    const bytes=Buffer.from(await new NodeIO().writeBinary(doc));
    const entry={sha256:createHash('sha256').update(bytes).digest('hex'),license:'AGPL-3.0-or-later',
      credit:'KO-OP (yj-yu/koreaworld-rpg), public/nature/wind-farms.js'};
    const variant=await parts(id,'base',entry,'map',bytes);
    const part=variant.parts?.[0];
    if (variant.tier!=='base' || variant.parts?.length!==1 || !part || part.material!=='det' ||
        part.alpha || part.maps || part.recalcNormals || part.twoSided ||
        part.vertices!==P.length/3 || part.indices!==I.length)
      throw Error('Expected one opaque wind turbine with its source normals');
    // A cluster's rest bounds do not describe a sweeping blade. Neither
    // Nanite nor a reduced static LOD should discard the slim blade tips.
    part.nanite=false;
    groups.push({id,category:'prop',variants:[variant]});
  }
  return groups;
}
