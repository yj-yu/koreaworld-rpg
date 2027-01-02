// The web landmark manager seats each house, street fixture or sloping
// compound on arrival. Run its correction on the source GLB before Unreal
// conversion. Physics, the model pivot and the tile placement stay intact.
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { make } from '../../../public/props/landmark-ground.js';
import { fitsLandmark,tilt } from './landmark-fit-inputs.mjs';
export { fitsLandmark };
import { approachHeight } from '../../../src/landmarks/ground-reference.js';
import { decodeSurfaceTile,sampleTri } from '../../../src/streamer.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { readModel } from '../gltf.mjs';
import { surfaceAt } from '../surface.mjs';
import { readFileSync } from './build-inputs.mjs';
import { openMap } from './terrain.mjs';

const fitting=make(THREE);
const sha=()=>createHash('sha256');
const bytes=arr=>Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);

function outlines(site) {
  if (!site.collF) return site.coll;
  const key=site.collG || site.id;
  if (!/^[a-z0-9_-]+$/.test(key)) throw Error('Invalid landmark outline '+key);
  const file=new URL('../../../public/data/lm-coll/'+key+'.json',import.meta.url);
  const data=JSON.parse(readFileSync(file));
  const coll=site.collG ? data[site.id] : data;
  if (!Array.isArray(coll)) throw Error('Missing landmark outline '+site.id);
  return coll;
}

function primitives(doc) {
  const root=doc.getRoot(),rows=[];
  if (root.listScenes().length!==1 || root.listAnimations().length || root.listSkins().length)
    throw Error('Ground fitting requires a static landmark');
  root.listScenes()[0].traverse(node=>{
    for (const prim of node.getMesh()?.listPrimitives()??[])
      rows.push({prim,matrix:new THREE.Matrix4().fromArray(node.getWorldMatrix())});
  });
  return rows;
}
function topology(rows) {
  // A complete detail tier can change paint without moving a single
  // vertex. Never use a source vertex index on a different model.
  const hash=sha();
  for (const {prim,matrix} of rows) {
    const pos=prim.getAttribute('POSITION'),idx=prim.getIndices();
    hash.update(JSON.stringify([matrix.elements,pos.getCount(),pos.getComponentType(),
      pos.getNormalized(),idx?.getCount()]));
    hash.update(bytes(pos.getArray()));
    if (idx) hash.update(bytes(idx.getArray()));
  }
  return hash.digest('hex');
}

// Keep normalized mesh data and its node transform separate, as in
// GLTFLoader. Rounding the polygon coordinates after the KWM conversion
// can put a foundation corner on the wrong side of a village outline.
function sourceMesh({prim,matrix}) {
  const pos=prim.getAttribute('POSITION'),n=pos.getCount(),xyz=new Float32Array(n*3),v=[];
  for (let i=0;i<n;i++) xyz.set(pos.getElement(i,v),3*i);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  const index=prim.getIndices();
  if (index) geo.setIndex(new THREE.BufferAttribute(index.getArray(),1));
  const mesh=new THREE.Mesh(geo);
  matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
  return mesh;
}

const tileAt=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
function terrain(map) {
  const grids=new Map();
  return async (e,fit,hash)=>{
    const cells=new Set();
    // Let the source choose rotated corners and centroids. A building or
    // lamp beyond its owner tile must read that neighbour's real height.
    const collect=(x,z)=>{cells.add(tileAt(x,z));return 0;};
    for (const polygon of fit.coll) fitting.lowGround(e,polygon,collect);
    for (const key of cells) {
      if (!grids.has(key)) {
        const [tx,tz]=key.split(',').map(Number);
        const raw=await map.ground(tx,tz),grid=decodeSurfaceTile(raw);
        if (grid.tx!==tx || grid.tz!==tz) throw Error('Wrong landmark terrain '+key);
        grids.set(key,{grid,digest:sha().update(new Uint8Array(raw)).digest('hex')});
      }
      hash.update(key).update(grids.get(key).digest);
    }
    return (x,z)=>{
      const {grid:g}=grids.get(tileAt(x,z));
      return sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover);
    };
  };
}

function result(id,key,hash,local) {
  return {
    hash,
    // Bind before splitting heritage materials or replacing a planter.
    // Keep the source node transform, indices, normals and paint channels.
    apply(doc) {
      const rows=primitives(doc);
      if (topology(rows)!==key) throw Error('Changed fitted topology '+id);
      for (const [i,{prim}] of rows.entries()) {
        const attr=prim.getAttribute('POSITION').clone();
        prim.setAttribute('POSITION',attr.setArray(local[i].slice()).setNormalized(false));
      }
    },
  };
}

async function prepare(entry,source,anchor,getTerrain) {
  const {site,row}=entry,id=row.asset;
  const e={...site,...row,coll:outlines(site),fitTilt:tilt(site)};
  const inputs=primitives(await readModel(source,id)),key=topology(inputs);
  const meshes=inputs.map(sourceMesh);
  try {
    const fit=fitting.prepare(e,meshes);
    if (!fit) throw Error('Missing ground fitting data '+id);
    const hash=sha().update(JSON.stringify([key,row.id,row.x,row.z,row.ry,row.scale,anchor]));
    const heightAt=await getTerrain(e,fit,hash);
    // No footprint list is supplied. The renderer may not alter collision.
    fit.conform(e,heightAt,anchor,null,anchor);
    const local=[];
    for (const mesh of meshes) {
      const xyz=mesh.geometry.attributes.position.array;
      if (!xyz.every(Number.isFinite)) throw Error('Invalid fitted vertex '+id);
      hash.update(bytes(xyz));
      local.push(xyz);
    }
    return result(id,key,hash.digest('hex'),local);
  } finally {
    for (const mesh of meshes) {mesh.geometry.dispose();mesh.material.dispose();}
  }
}

// All current fitted models have one site. Resolving a future shared mesh
// requires separate site variants, since these corrections are geographic.
export async function landmarkFits(sites,read,open=openMap) {
  const selected=new Map(),owners=new Set(),out=new Map();
  for (const entry of sites) {
    const {site,row}=entry;
    if (!fitsLandmark(site)) continue;
    if (owners.has(row.asset) || sites.some(p=>p!==entry && p.row.asset===row.asset))
      throw Error('Shared fitted landmark '+row.asset);
    owners.add(row.asset);
    const k=row.tile.join(',');
    if (!selected.has(k)) selected.set(k,[]);
    selected.get(k).push(entry);
  }
  if (!selected.size) return out;
  const map=await open();
  try {
    const getTerrain=terrain(map);
    for (const entries of selected.values()) {
      // placements() uses this same triangle mesh, including any stream
      // edge corrections. The model's origin is never raised or lowered.
      const sample=surfaceAt(await map.mesh(...entries[0].row.tile));
      for (const entry of entries) {
        const {row}=entry;
        const live=row.fixed ? null : approachHeight(row,sample);
        const anchor=(live??row.y)+row.yOff;
        const fit=await prepare(entry,read(row.asset),anchor,getTerrain);
        out.set(row.asset,fit);
      }
    }
  } finally {map.restore();}
  return out;
}
