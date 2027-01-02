// Outdoor sites are built by the web places manager after streaming. Feed
// those exact builders the original collision window, never new stair rules.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Document,NodeIO } from '@gltf-transform/core';
import * as T from 'three';
import { build as memorial } from '../../../public/places/hyochang-park-build.js';
import { yardFiles,yardWalls } from './yard-sites.mjs';
import { locations } from './landmarks.mjs';
import { openGround } from './ground.mjs';
import { paintDocument } from './transport-paint.mjs';
import { append } from './landmark-stands.mjs';
import { monastery,greenway } from './yard-parts.mjs';

async function paintYard(id) {
  const png=await paintDocument(add=>{
    for (const file of yardFiles(id)) add(file.slice(7),readFileSync(new URL('../../../'+file,import.meta.url)));
  },page=>page.evaluate(async id=>{
    // Resolve the closed set served by paintDocument on this page.
    // These modules do not live next to the Node converter.
    const source=path=>import(new URL(path,document.baseURI).href);
    const T=await source('three.module.js');
    // Repaint square atlases in this isolated offline page. The painter
    // owns every glyph, clipping path, margin and UV. Leave the narrow
    // repeating brook tile at its original resolution.
    const prototype=HTMLCanvasElement.prototype,get=prototype.getContext,seen=new WeakSet();
    prototype.getContext=function(kind,...args) {
      if (kind!=='2d' || seen.has(this) || this.width!==this.height) return get.call(this,kind,...args);
      seen.add(this);
      const size=this.width;
      const target=id==='hyochang-park'?4096:2048;
      this.width=this.height=target;
      const pen=get.call(this,kind,...args);
      pen.scale(target/size,target/size);
      return pen;
    };
    try {
      const bytes=t=>t.image.toDataURL('image/png').split(',')[1];
      if (id==='forest-park') {
        const {materials}=await source('places/forest-park-build.js');
        const {still,water}=materials(T);
        return {day:bytes(still.map),light:bytes(still.emissiveMap),water:bytes(water.map)};
      }
      const art=await source('places/'+id+'-art.js');
      if (id==='bongeunsa-yard') {
        const {map,glow}=art.pictures(T,false);
        return {day:bytes(map),light:bytes(glow)};
      }
      return {day:bytes(art.picture(T,false))};
    } finally { prototype.getContext=get; }
  },id));
  return Object.fromEntries(Object.entries(png).map(([k,v])=>[k,Buffer.from(v,'base64')]));
}

async function layout(row) {
  const {id,x,z}=row;
  const map=await openGround({yardLayout:true});
  try {
    await map.load(x,z);
    map.collider.addExtra(yardWalls(row,locations));
    const K={THREE:T,low:false,coll:()=>map.collider,g:{heightAt:map.heightAt},
      ground(u,v,y) {
        const h=map.heightAt(u,v),surface=map.surfaceAt(u,v,(y??h)+1.2,1.2);
        return Number.isFinite(surface)?surface:h;
      }};
    if (id==='bongeunsa-yard') return monastery(K);
    if (id==='forest-park') return greenway(K);
    const {S,P}=memorial(K);
    return [
      S.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.86}),'place-'+id),
      P.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,alphaTest:.5,side:T.DoubleSide}),'place-'+id+'-fence')
    ];
  } finally { map.close(); }
}

export async function yardModel(id,paint) {
  const {row}=locations.find(s=>s.site.yard && s.row.id===id);
  const meshes=await layout(row);
  const doc=new Document(),scene=doc.createScene(id),buffer=doc.createBuffer();
  const maps={};
  if (paint) for (const [name,bytes] of Object.entries(await paintYard(id)))
    maps[name]=doc.createTexture().setMimeType('image/png').setImage(bytes);
  for (const mesh of meshes) {
    const {yardSlot,mats,ramp}=mesh.userData;
    const local=yardSlot>=1 && yardSlot<=4,brook=yardSlot===6;
    if (!local) mesh.position.set(-row.x,0,-row.z);
    const node=append(doc,scene,mesh),prim=node.getMesh().listPrimitives()[0];
    const m=mesh.material,mat=prim.getMaterial().setName(mesh.name).setDoubleSided(m.side===T.DoubleSide);
    if (yardSlot) mat.setExtras({yardSlot});
    const uv=prim.getAttribute('TEXCOORD_0').getArray();
    for (let i=1;i<uv.length;i+=2) uv[i]=1-uv[i];
    if (mats) prim.setAttribute('TEXCOORD_1',doc.createAccessor().setType('VEC2').setArray(mats));
    if (brook) mat.setAlphaMode('BLEND').setBaseColorFactor([1,1,1,m.opacity]);
    if (maps.day) {
      const wrap=brook ? 10497 : 33071;
      mat.setBaseColorTexture(brook ? maps.water : maps.day).getBaseColorTextureInfo().setWrapS(wrap).setWrapT(wrap);
      if (ramp) {
        mat.setExtras({...mat.getExtras(),lampRamp:ramp});
        mat.setEmissiveTexture(maps.light).getEmissiveTextureInfo().setWrapS(33071).setWrapT(33071);
      }
      if (m.alphaTest) mat.setAlphaMode('MASK').setAlphaCutoff(m.alphaTest);
    } else if (m.alphaTest) {
      mat.setEmissiveFactor([0,0,0]);
      // Leave a sightline through the railings on a canvasless build.
      mat.setAlphaMode('BLEND').setBaseColorFactor([1,1,1,.18]);
    }
    mesh.geometry.dispose();
    m.dispose();
  }
  for (const accessor of doc.getRoot().listAccessors()) accessor.setBuffer(buffer);
  const glb=await new NodeIO().writeBinary(doc);
  return {glb,entry:{sha256:createHash('sha256').update(glb).digest('hex'),license:'CC-BY-SA-4.0',
    credit:'KO-OP (yj-yu/koreaworld-rpg), public/places/'+id+'.js'}};
}
