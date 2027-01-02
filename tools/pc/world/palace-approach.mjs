// The player, citizens and offline cook share the same approach fits.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createHash } from 'node:crypto';
import { palaceFloors } from './palace-contact.mjs';
import { planChannel } from './palace-channel.mjs';
import { appendStream,grove } from './palace-stream.mjs';
import { canPaint } from './transport-paint.mjs';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { surfaceAt } from '../surface.mjs';
import { append } from './landmark-stands.mjs';
import { palaces } from './landmarks.mjs';
import { openMap } from './terrain.mjs';
import { readFileSync } from './build-inputs.mjs';

// The shared builder shears each block along both axes. Applying the
// whole matrix here preserves those slopes through glTF TRS conversion.
function paving(blocks) {
  const copies=[],pose=new T.Matrix4(),colour=new T.Color();
  for (let i=0;i<blocks.count;++i) {
    const g=blocks.geometry.clone();
    blocks.getMatrixAt(i,pose);
    blocks.getColorAt(i,colour);
    g.applyMatrix4(pose);
    const rgb=new Float32Array(g.attributes.position.count*3);
    for (let j=0;j<rgb.length;j+=3) colour.toArray(rgb,j);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    copies.push(g);
  }
  const result=new T.Mesh(mergeGeometries(copies),blocks.material);
  result.name=blocks.name;
  result.applyMatrix4(blocks.matrixWorld);
  for (const g of copies) g.dispose();
  return result;
}

export async function fitApproach(id,obj,name) {
  const owners=palaces.filter(({row})=>row.asset===id);
  if (owners.length!==1) throw Error('Ambiguous palace host');
  const {row}=owners[0];
  const map=await openMap();
  try {
    // The north row of pines at Seokjojeon straddles a tile boundary.
    // Use the full-resolution neighbour at the same LOD, once for all
    // fittings. Keep the building and every tree owned by the host tile.
    const surfaces=new Map(),garden=name==='seokjojeon';
    const {x,z}=row,r=garden?row.radius:0;
    const grade=garden?createHash('sha256'):null;
    for (let a=Math.floor((x-r)/size);a<=Math.floor((x+r)/size);++a) {
      for (let b=Math.floor((z-r)/size);b<=Math.floor((z+r)/size);++b) {
        const mesh=await map.mesh(a,b);
        if (grade) grade.update(mesh.pos).update(mesh.idx);
        surfaces.set(a+','+b,surfaceAt(mesh));
      }
    }
    const heightAt=(x,z)=>{
      const sample=surfaces.get(Math.floor(x/size)+','+Math.floor(z/size));
      const y=sample?.(x,z);
      if (!Number.isFinite(y)) throw Error('Missing ground at palace approach');
      return y;
    };
    let layout,origin;
    const floors=palaceFloors(palaces,heightAt,{owner:row.id,obj,collect:v=>{
      layout=v;
      origin={y:obj.matrixWorld.elements[13],hostY:obj.parent.position.y};
    }});
    try { floors.update(new Set([row.tile.join(',')])); }
    finally { floors.close(); }
    obj.updateMatrixWorld(true);
    if (!layout || layout.group.name!=='grounds-'+name) throw Error('Missing palace layout');
    const blocks=obj.getObjectByName('palace-join-'+name);
    const key=createHash('sha256').update(JSON.stringify(obj.children[0].matrixWorld.elements));
    if (name==='deoksu-bridge') {
      if (!blocks?.isInstancedMesh || !blocks.instanceColor || !blocks.count) throw Error('Missing bridge joints');
      key.update(blocks.instanceMatrix.array).update(blocks.instanceColor.array);
    }
    const {group,buckets,pos,colors,labels,channel,trees,patch:{c,s}}=layout;
    const gate=name==='daehanmun' || name==='donhwamun';
    if ((gate || garden)===!!channel) throw Error('Unexpected palace waterway');
    const plan=gate || garden ? null : planChannel(layout,row,heightAt,origin);
    const grounds={trees:grove(layout,row.tile)};
    if (garden) {
      if (!layout.fountainSource) throw Error('Missing garden basin');
      const yaw=row.ry+obj.rotation.y,ca=Math.cos(yaw),sa=Math.sin(yaw);
      layout.grade=(u,v)=>heightAt(x+u*ca+v*sa,z-u*sa+v*ca)-origin.hostY;
      key.update(grade.digest()).update(JSON.stringify([x,z,yaw,origin.hostY]));
      for (const path of ['./palace-museum.mjs','./palace-gallery.mjs','./palace-court.mjs','./palace-jets.mjs','./palace-bronze.mjs','./palace-bowl.mjs','./palace-basin.mjs',
                          './palace-boxwood.mjs','./palace-coping.mjs','../../../public/app-ext/fountains.js',
                          '../../../public/landmarks/shapes.js'])
        key.update(readFileSync(new URL(path,import.meta.url)));
    }
    if (plan) {
      Object.assign(grounds,{channel,axis:[c,s],cut:plan.cut,level:plan.level+origin.y});
      key.update(JSON.stringify(plan.sides));
    }
    if (name==='donhwamun') {
      layout.terrace={yaw:row.ry,base:origin.hostY};
      key.update(JSON.stringify(layout.terrace));
      key.update(readFileSync(new URL('../../../public/palaces/terrace.js',import.meta.url)));
    }
    key.update(JSON.stringify([group.matrixWorld.elements,buckets,pos,colors,labels,trees,layout.fountainSource,grounds,canPaint()]));
    for (const path of ['./palace-approach.mjs','./palace-contact.mjs','./palace-stream.mjs',
                        './palace-channel.mjs','./palace-ponds.mjs','./palace-paving.mjs','./landmark-stands.mjs',
                        '../../../public/palaces/grounds.js','../../../src/landmarks/platforms.js'])
      key.update(readFileSync(new URL(path,import.meta.url)));
    return {
      key:key.digest('hex'),
      async refine(doc,survey) {
        if (!garden) return 0;
        const {detachBowl}=await import('./palace-bowl.mjs');
        const {detachBasin}=await import('./palace-basin.mjs');
        layout.bowl=detachBowl(doc);
        layout.basin=detachBasin(doc);
        const {detachCoping}=await import('./palace-coping.mjs');
        layout.coping=detachCoping(doc);
        const {detachCourt}=await import('./palace-court.mjs');
        layout.court=detachCourt(doc,survey);
        const {detachPortico}=await import('./palace-gallery.mjs');
        layout.portico=detachPortico(doc);
        return layout.portico.removed+layout.bowl.removed+layout.basin.faces.length+layout.coping.removed+layout.court.removed;
      },
      async appendTo(doc,survey) {
        const scene=doc.getRoot().listScenes()[0];
        if (blocks) {
          const mesh=paving(blocks);
          append(doc,scene,mesh);
          mesh.geometry.dispose();
        }
        const names=await appendStream(doc,scene,name,layout,plan,survey);
        return {...grounds,names,...(layout.court?{flight:layout.court.first.flight}:{})};
      }
    };
  } finally { map.restore(); }
}
