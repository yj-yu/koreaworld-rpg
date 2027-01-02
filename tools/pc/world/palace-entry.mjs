// Use the original room builder on the disposable KHS copy. Its cutter
// works in metres in model space and interpolates the scan's contact
// colours, UVs and normals. Never slice the browser GLB or the base tier.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stageHall,hallText } from '../../../public/palaces/hall.js';
import { toUE } from '../ue-mesh.mjs';
import { append } from './landmark-stands.mjs';
import { canPaint,paintDocument } from './transport-paint.mjs';
import { readFileSync } from './build-inputs.mjs';

// Keep the native captions in the offline catalogue. Frames contain
// flags only. The browser collapses whitespace before dictionary lookup.
export function entranceText(id) {
  const ko=hallText(id);
  const lexicon=JSON.parse(readFileSync(new URL('../../../public/i18n/en.json',import.meta.url)));
  const en={};
  for (const [name,value] of Object.entries(ko)) {
    const key=value.trim().replace(/\s+/g,' ');
    const translated=lexicon[key]??(key.endsWith(' O') && lexicon[key.slice(0,-2)] ?
      lexicon[key.slice(0,-2)]+' O':undefined);
    if (!translated) throw Error('Missing hall caption '+id+' '+name);
    en[name]=translated;
  }
  return {ko,en};
}

const channels={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'};

export function mountEntrance(node,prim,material) {
  const g=new T.BufferGeometry();
  for (const [slot,key] of Object.entries(channels)) {
    const attr=prim.getAttribute(slot);
    if (attr) g.setAttribute(key,new T.BufferAttribute(attr.getArray(),attr.getElementSize(),attr.getNormalized()));
  }
  g.setIndex(new T.BufferAttribute(prim.getIndices().getArray(),1));
  g.computeBoundingBox();
  const mesh=new T.Mesh(g,material);
  mesh.matrixAutoUpdate=false;
  mesh.matrix.fromArray(node.getWorldMatrix());
  return mesh;
}

function slice(doc,name,mesh,material) {
  const g=mesh.geometry,p=g.getAttribute('position');
  const prim=doc.createPrimitive().setMaterial(material);
  if (g.index || !p.count || p.count%3) throw Error('Empty doorway cut');
  for (const [key,value] of Object.entries(channels)) {
    const a=g.getAttribute(value),n=a.itemSize;
    const data=new Float32Array(a.count*n);
    for (let i=0;i<a.count;++i) {
      data[n*i]=a.getX(i);data[n*i+1]=a.getY(i);
      if (n===3) data[n*i+2]=a.getZ(i);
    }
    // The original smooth normals can straddle a hard corner after
    // interpolation. Repair only a backwards average on a cut triangle.
    // Each slice owns its three corners, so no neighbour changes.
    if (key==='NORMAL') {
      const a=new T.Vector3(),b=a.clone(),face=a.clone(),average=a.clone();
      for (let i=0;i<p.count;i+=3) {
        a.fromBufferAttribute(p,i);
        face.fromBufferAttribute(p,i+1).sub(a).cross(b.fromBufferAttribute(p,i+2).sub(a));
        average.set(0,0,0);
        for (let j=i;j<i+3;++j) average.add(b.fromArray(data,j*3).normalize());
        if (face.dot(average)>0) continue;
        if (!face.lengthSq()) throw Error('Collapsed doorway cut');
        face.normalize();
        for (let j=i;j<i+3;++j) face.toArray(data,j*3);
      }
    }
    prim.setAttribute(key,doc.createAccessor().setType(n===3?'VEC3':'VEC2').setArray(data));
  }
  // The web cutter emits the leaf in its closed pose. The rest pose
  // therefore works unchanged in the art inspector and on older clients.
  prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from({length:p.count},(_,i)=>i)));
  doc.getRoot().listScenes()[0].addChild(doc.createNode(name).setMesh(doc.createMesh().addPrimitive(prim)));
}

// A single atlas. Render the same Korean text, layout and notice of
// interpretation as the browser. No live document in a player session.
async function exhibition(boards) {
  if (!canPaint()) return;
  const [data]=await paintDocument(add=>{
    add('palaces/hall.js',readFileSync(new URL('../../../public/palaces/hall.js',import.meta.url)));
  },page=>page.evaluate(async recipes=>{
    const {paintExhibition}=await import('/palaces/hall.js');
    const images=recipes.map(({title,lines})=>paintExhibition(title,lines));
    const atlas=document.createElement('canvas'),g=atlas.getContext('2d');
    const {width,height}=images[0];
    atlas.width=width*images.length;atlas.height=height;
    // As for the gate labels, omit the boards on a host without Hangul.
    if (paintExhibition('가',[]).toDataURL()===paintExhibition('한',[]).toDataURL()) return [];
    images.forEach((img,i)=>g.drawImage(img,width*i,0));
    return [atlas.toDataURL().split(',')[1]];
  },boards.map(({title,lines})=>({title,lines}))));
  if (data) return Buffer.from(data,'base64');
}

export function cutEntrance(doc,model,mounted,order) {
  const boards=[],stage=stageHall('seokjojeon',model,boards);
  const {leaves,light}=stage;
  const scans=new Map();
  let removed=0;
  for (const [o,{prim,index}] of mounted) {
    scans.set(o.material,prim.getMaterial());
    if (o.geometry.index===index) continue;
    const keep=o.geometry.index;
    if (!keep.count || keep.count>=index.count) throw Error('Missing entrance frame');
    removed+=(index.count-keep.count)/3;
    prim.setIndices(prim.getIndices().clone().setArray(keep.array));
  }
  if (!removed || leaves.length!==2 || boards.length!==3) throw Error('Missing vestibule');
  const chunks=new Map();
  for (const [parent,key] of [[model,'reveal'],[leaves[0],'left'],[leaves[1],'right']]) {
    let count=0;
    for (const mesh of parent.children) {
      if (!mesh.isMesh || mounted.has(mesh)) continue;
      const material=scans.get(mesh.material);
      if (material) {
        const name='palace-door-'+key+'-seokjojeon';
        slice(doc,name,mesh,material);
        order.push(material);
        ++count;
      } else if (parent===model && mesh.material.isMeshStandardMaterial) {
        const m=mesh.material;
        if (!chunks.has(m)) chunks.set(m,[]);
        mesh.updateMatrix();
        chunks.get(m).push(mesh.geometry.clone().applyMatrix4(mesh.matrix));
      }
    }
    if (count!==1) throw Error('Unexpected entrance section '+key);
  }
  const pose=model.matrixWorld.clone(),point=o=>toUE(...o.position.clone().applyMatrix4(pose).toArray());
  const entrance={hinges:leaves.map(point),lamp:point(light),reach:light.distance*100,removed};
  return async shell=>{
    const scene=shell.getRoot().listScenes()[0],names=[];
    function batch(key,rows,m,image) {
      const geometry=mergeGeometries(rows);
      const mesh=new T.Mesh(geometry,m);
      mesh.name='palace-entry-'+key+'-seokjojeon';
      mesh.applyMatrix4(pose);
      const node=append(shell,scene,mesh);
      const material=node.getMesh().listPrimitives()[0].getMaterial();
      material.setBaseColorFactor([...m.color.toArray(),1]);
      if (image) material.setBaseColorTexture(shell.createTexture(mesh.name).setMimeType('image/png').setImage(image));
      names.push(mesh.name);
      for (const g of rows) g.dispose();
      geometry.dispose();m.dispose();
    }
    for (const [m,rows] of chunks) batch(m.metalness?'brass':m.roughness>.75?'stone':'wood',rows,m);
    const paint=await exhibition(boards);
    if (paint) {
      const rows=boards.map(({mesh},i)=>{
        mesh.updateMatrix();
        const g=mesh.geometry.clone().applyMatrix4(mesh.matrix),uv=g.getAttribute('uv');
        for (let k=0;k<uv.count;++k) uv.setXY(k,(i+uv.getX(k))/boards.length,1-uv.getY(k));
        return g;
      });
      batch('panels',rows,new T.MeshStandardMaterial({roughness:.76}),paint);
    }
    for (const {mesh} of boards) mesh.material.dispose();
    return {...entrance,names};
  };
}
