// PC-only geometry from the original browser factories and their artwork.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document,NodeIO } from '@gltf-transform/core';
import { PNG } from 'pngjs';
import { canPaint,paintDocument } from './transport-paint.mjs';
import { displaySites,displaySources } from './display-sites.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
// Read only the original grade under stationary displays. openMap installs
// and restores its local fetch just as in the region worker. No map data
// from unrelated places or any bridge to Node is exposed to the generated scenery.
export async function displayTerrain(rows,allowed) {
  const tiles={};
  if (!rows.some(s=>s.terrain)) return tiles;
  const {openMap}=await import('./terrain.mjs');
  const map=await openMap(),local=globalThis.fetch;
  try {
    globalThis.fetch=(url,...args)=>{
      if (!allowed.includes(String(url))) throw Error('Untracked scenery terrain '+String(url));
      return local(url,...args);
    };
    await map.korea.enableNorth();
    for (const row of rows) if (row.terrain) {
      const [tx,tz]=row.placement,key=tx+'_'+tz;
      if (tiles[key]) continue;
      const value=await map.korea.north.terrain(tx,tz);
      if (value?.heights?.length!==105*105 || value.cover.length!==105*105)
        throw Error('Missing scenery terrain '+key);
      const pack=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
      tiles[key]={heights:pack(value.heights),cover:pack(value.cover)};
    }
    return tiles;
  } finally { map.restore(); }
}

// Runs in the same closed painter used for trams and district signs.
// Return one static layer at a time, with no scene, collider or saves.
async function captureDisplay({row,tile}) {
  const T=await import(new URL('three.module.js',document.baseURI).href);
  const {createScenery}=await import(new URL(row.module,document.baseURI).href);
  const scene=new T.Scene();
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const terrain=async (x,z)=>{
    if (!tile || x!==row.placement[0] || z!==row.placement[1]) throw Error('Check display grade '+row.id);
    return {heights:new Float32Array(bytes(tile.heights).buffer),cover:bytes(tile.cover)};
  };
  const pack=a=>{
    const data=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
    if (data.toBase64) return data.toBase64();
    let s='';
    for (let i=0;i<data.length;i+=32768) s+=String.fromCharCode(...data.subarray(i,i+32768));
    return btoa(s);
  };
  function sheet(map) {
    const {image}=map,w=image.width,h=image.height;
    if (!Number.isInteger(w) || !Number.isInteger(h) || w<1 || h<1 || w*h>1048576 ||
        map.colorSpace!==T.SRGBColorSpace || map.wrapS!==T.ClampToEdgeWrapping || map.wrapT!==T.ClampToEdgeWrapping ||
        map.channel || map.premultiplyAlpha || map.rotation || map.repeat.x!==1 || map.repeat.y!==1 ||
        map.offset.x || map.offset.y) throw Error('Check display texture '+row.id);
    const pixels=image.getContext?image.getContext('2d').getImageData(0,0,w,h).data:image.data;
    if (pixels?.length!==4*w*h || pixels.BYTES_PER_ELEMENT!==1) throw Error('Invalid artwork '+row.id);
    return {w,h,rgba:pack(pixels)};
  }
  function part(mesh,cut,end,name=mesh.name) {
    const m=mesh.material,g=mesh.geometry;
    const circuit=mesh.name==='KP practice streets' && row.id==='exhibits/onsong-park/0';
    const count=mesh.isInstancedMesh?mesh.count:1,tri=g.index?.count??g.attributes.position.count;
    if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.morphTargetInfluences || !mesh.name.startsWith('KP ') ||
        !(circuit ? m?.isMeshStandardMaterial : m?.isMeshLambertMaterial) || !m.vertexColors || !m.visible || m.transparent || m.opacity!==1 ||
        m.alphaMap || m.normalMap || m.emissiveMap || m.emissive.getHex() || m.side===T.BackSide ||
        Object.hasOwn(m,'onBeforeCompile') || !g.attributes.color || !g.attributes.normal && !m.flatShading ||
        g.groups.length || g.drawRange.start!==0 || g.drawRange.count<tri ||
        !Number.isSafeInteger(count) || count<1 || count>16 || tri%3 || tri*count>360000)
      throw Error('Review display mesh '+row.id+' '+mesh.name);
    // Expand only the packed flat-shaded kits. They deliberately weld
    // unlike face normals to save indices in the shared WebGL geometry.
    const flat=m.flatShading,shape=flat && g.index?g.toNonIndexed():g;
    if (flat) shape.computeVertexNormals();
    const {position:p,normal:n,color:c,uv:q}=shape.attributes;
    // Split only on an observed draw-range boundary. Retain original
    // corner order and normals. Each side keeps only vertices it uses.
    const split=cut!==undefined,used=[],byIndex=new Map(),subset=[];
    if (split) {
      if (flat || !shape.index || !(cut>=0 && cut<end && end<=tri) || cut%3 || end%3)
        throw Error('Unexpected foliage cut '+row.id);
      for (let i=cut;i<end;i++) {
        const id=shape.index.getX(i);
        if (!byIndex.has(id)) { byIndex.set(id,used.length);used.push(id); }
        subset.push(byIndex.get(id));
      }
    }
    const points=split?used.length:p.count,ni=split?subset.length:tri;
    const nv=points*count;
    if (!nv || nv>360000 || p.itemSize!==3 || c.itemSize!==3 || n.itemSize!==3 || c.count!==p.count || n.count!==p.count ||
        m.map && (q?.count!==p.count || q.itemSize!==2)) throw Error('Incomplete display attributes '+row.id);
    const xyz=new Float32Array(3*nv),norm=new Float32Array(3*nv),rgb=new Float32Array(3*nv);
    const uv=m.map && new Float32Array(2*nv),index=new Uint32Array(ni*count);
    const pos=new T.Vector3(),dir=new T.Vector3(),tint=new T.Color(),ink=new T.Color(),instance=new T.Matrix4();
    const anchor=new T.Vector3(...row.anchor);
    for (let k=0;k<count;k++) {
      const tr=mesh.matrixWorld.clone();
      tint.copy(m.color);
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(k,instance);
        tr.multiply(instance);
        if (mesh.instanceColor) { mesh.getColorAt(k,ink);tint.multiply(ink); }
      }
      if (!(tr.determinant()>0)) throw Error('Reflected or singular display '+row.id);
      const rot=new T.Matrix3().getNormalMatrix(tr);
      for (let local=0;local<points;local++) {
        const i=split?used[local]:local,j=k*points+local;
        // Cancel the national offset in double precision before packing.
        pos.fromBufferAttribute(p,i).applyMatrix4(tr).sub(anchor).toArray(xyz,3*j);
        dir.fromBufferAttribute(n,i).applyNormalMatrix(rot).toArray(norm,3*j);
        ink.fromBufferAttribute(c,i).multiply(tint).toArray(rgb,3*j);
        if (uv) { uv[2*j]=q.getX(i); uv[2*j+1]=m.map.flipY?1-q.getY(i):q.getY(i); }
      }
      for (let i=0;i<ni;i++) index[k*ni+i]=k*points+(split?subset[i]:shape.index?shape.index.getX(i):i);
    }
    if (shape!==g) shape.dispose();
    if (m.alphaHash && mesh.name!=='KP Kuju stonework') throw Error('Unknown display coverage');
    return {name,xyz:pack(xyz),norm:pack(norm),rgb:pack(rgb),uv:uv&&pack(uv),index:pack(index),
      sheet:m.map&&sheet(m.map),two:m.side===T.DoubleSide,cut:m.alphaHash ? .5 : m.alphaTest,
      rough:circuit?m.roughness:undefined};
  }
  const view=createScenery({T,scene,sites:[row.site],terrain});
  try {
    await view.ready;
    const gate=row.id==='exhibits/kuju-yard/0',turn=row.id==='exhibits/hoeryong-walk-street/0';
    if (gate || turn) {
      // Capture the original leafless prefix and the complete summer
      // canopy separately. Live play controls the cut and seasonal tint.
      const find=name=>scene.children.find(m=>m.name===name);
      const tree=find(gate?'KP Kuju stonework':'KP Hoeryong willows');
      const pier=turn && find('KP Hoeryong piers');
      if (!tree || turn && !pier || scene.children.length!==(turn?2:1) ||
          typeof view.watch!=='function' || Object.keys(view).some(k=>!['ready','watch','surface','dispose'].includes(k)))
        throw Error('Review seasonal display '+row.id);
      scene.updateMatrixWorld(true);
      view.watch(()=>({k:'bare'}));
      const bare=tree.geometry.drawRange.count;
      view.watch(()=>({k:'summer'}));
      const full=tree.geometry.index.count;
      if (tree.geometry.drawRange.count!==full || tree.material.color.getHex()!==0xffffff)
        throw Error('Unexpected summer canopy');
      return [...(turn?[part(pier)]:[]),part(tree,0,bare),part(tree,bare,full,gate?'KP Kuju leaves':'KP Hoeryong crowns')];
    }
    if (row.id==='exhibits/onsong-park/0') {
      // Never freeze the live driver into a parked car.
      const ground=scene.children.find(m=>m.name==='KP practice streets');
      if (!ground || scene.children.length!==2 || !scene.children.some(m=>m.name==='KP practice kart') ||
          Object.keys(view).some(k=>!['ready','frame','dispose'].includes(k)))
        throw Error('Review practice park');
      scene.updateMatrixWorld(true);
      return [part(ground)];
    }
    if (Object.keys(view).some(key=>!['ready','dispose','surface'].includes(key)))
      throw Error('Cannot freeze an active scene '+row.id);
    scene.updateMatrixWorld(true);
    const meshes=[];
    scene.traverseVisible(obj=>{if (obj!==scene && !obj.isGroup) meshes.push(part(obj));});
    if (!meshes.length || meshes.length>8) throw Error('Missing or oversized display '+row.id);
    return meshes;
  } finally { view.dispose(); }
}

async function withDisplays(rows,accept) {
  const dir=join(root,'public');
  const {modules,terrain}=displaySources(dir,rows);
  const tiles=await displayTerrain(rows,terrain);
  return paintDocument(add=>{
    for (const name of modules) add(name,readFileSync(join(dir,name)));
  },async page=>{
    const out=[];
    for (const row of rows) {
      const tile=tiles[row.placement.slice(0,2).join('_')];
      const meshes=await page.evaluate(captureDisplay,{row,tile:row.terrain?tile:undefined});
      out.push(await accept(row,meshes));
    }
    return out;
  });
}

function model(meshes) {
  const doc=new Document(),scene=doc.createScene(),buffer=doc.createBuffer();
  function attr(type,data) {
    const bytes=Buffer.from(data,'base64'),store=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
    const values=type==='SCALAR'?new Uint32Array(store):new Float32Array(store);
    return doc.createAccessor().setBuffer(buffer).setType(type).setArray(values);
  }
  doc.getRoot().setDefaultScene(scene);
  for (const m of meshes) {
    const material=doc.createMaterial(m.name).setDoubleSided(m.two).setMetallicFactor(0).setRoughnessFactor(m.rough??.76);
    const prim=doc.createPrimitive().setMaterial(material)
      .setAttribute('POSITION',attr('VEC3',m.xyz)).setAttribute('NORMAL',attr('VEC3',m.norm))
      .setAttribute('COLOR_0',attr('VEC3',m.rgb)).setIndices(attr('SCALAR',m.index));
    if (m.sheet) {
      const {w:width,h:height,rgba}=m.sheet;
      const image=PNG.sync.write({width,height,data:Buffer.from(rgba,'base64')});
      const paint=doc.createTexture(m.name).setMimeType('image/png').setImage(image);
      material.setBaseColorTexture(paint);
      material.getBaseColorTextureInfo().setWrapS(33071).setWrapT(33071);
      prim.setAttribute('TEXCOORD_0',attr('VEC2',m.uv));
    }
    if (m.cut) {
      if (!m.sheet || !(m.cut>0 && m.cut<=1)) throw Error('Missing display cutout');
      material.setAlphaMode('MASK').setAlphaCutoff(m.cut);
    }
    scene.addChild(doc.createNode(m.name).setMesh(doc.createMesh(m.name).addPrimitive(prim)));
  }
  return new NodeIO().writeBinary(doc);
}

export async function cookDisplays(rows=displaySites()) {
  if (!rows.length || !canPaint()) return [];
  return withDisplays(rows,async (row,meshes)=>{
    const glb=Buffer.from(await model(meshes));
    const entry={sha256:createHash('sha256').update(glb).digest('hex'),license:'AGPL-3.0',
      credit:'KO-OP, public/'+row.module};
    return {id:row.id,placement:row.placement,glb,entry};
  });
}
