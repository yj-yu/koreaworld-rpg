// Outdoor sites are built by the web places manager after streaming. Feed
// those exact builders the original collision window, never new stair rules.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Document,NodeIO } from '@gltf-transform/core';
import * as T from 'three';
import { build as memorial } from '../../../public/places/hyochang-park-build.js';
import { yardRows,yardFiles } from './yard-sites.mjs';
import { manifest } from './terrain.mjs';
import { openGround } from './ground.mjs';
import { paintDocument } from './transport-paint.mjs';
import { append } from './landmark-stands.mjs';

async function paintYard(id) {
  const png=await paintDocument(add=>{
    for (const file of yardFiles(id)) add(file.slice(7),readFileSync(new URL('../../../'+file,import.meta.url)));
  },page=>page.evaluate(async id=>{
    const T=await import('./three.module.js');
    // Repaint at 1024 texels per quadrant in this isolated offline page.
    // The painter still owns every glyph, clipping path, margin and UV.
    const prototype=HTMLCanvasElement.prototype,get=prototype.getContext,seen=new WeakSet();
    prototype.getContext=function(kind,...args) {
      if (kind!=='2d' || seen.has(this)) return get.call(this,kind,...args);
      seen.add(this);
      const size=this.width;
      this.width=this.height=4096;
      const pen=get.call(this,kind,...args);
      pen.scale(4096/size,4096/size);
      return pen;
    };
    try {
      const {picture}=await import('./places/'+id+'-art.js');
      return picture(T,false).image.toDataURL('image/png').split(',')[1];
    } finally { prototype.getContext=get; }
  },id));
  return Buffer.from(png,'base64');
}

async function layout({id,x,z}) {
  const map=await openGround();
  try {
    await map.load(x,z);
    const K={THREE:T,low:false,coll:()=>map.collider,g:{heightAt:map.heightAt},
      ground(u,v,y) {
        const h=map.heightAt(u,v),surface=map.surfaceAt(u,v,(y??h)+1.2,1.2);
        return Number.isFinite(surface)?surface:h;
      }};
    const {S,P}=memorial(K);
    return [
      S.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.86}),'place-'+id),
      P.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,alphaTest:.5,side:T.DoubleSide}),'place-'+id+'-fence')
    ];
  } finally { map.close(); }
}

export async function yardModel(id,paint) {
  const {row}=yardRows(manifest.origin).find(s=>s.row.id===id);
  const meshes=await layout(row);
  const doc=new Document(),scene=doc.createScene(id),buffer=doc.createBuffer();
  const day=paint ? doc.createTexture().setMimeType('image/png').setImage(await paintYard(id)) : null;
  for (const mesh of meshes) {
    mesh.position.set(-row.x,0,-row.z);
    const node=append(doc,scene,mesh),prim=node.getMesh().listPrimitives()[0];
    const m=mesh.material,mat=prim.getMaterial().setName(mesh.name).setDoubleSided(m.side===T.DoubleSide);
    const uv=prim.getAttribute('TEXCOORD_0').getArray();
    for (let i=1;i<uv.length;i+=2) uv[i]=1-uv[i];
    if (day) {
      mat.setBaseColorTexture(day).getBaseColorTextureInfo().setWrapS(33071).setWrapT(33071);
      if (m.alphaTest) mat.setAlphaMode('MASK').setAlphaCutoff(m.alphaTest);
    } else if (m.alphaTest) {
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
