// Read the grids in scripts/lib/residential-shell.mjs and gen-yongho-w.mjs. IDs,
// floor counts, wall lengths, daylight and lit windows all stay in the GLB.
// A new building using the same atlas needs no second placement or ID list.
import { createHash } from 'node:crypto';
import { Document,getBounds,NodeIO } from '@gltf-transform/core';
import { Vector3,Matrix4 } from 'three';
import { PNG } from 'pngjs';
import { readModel } from '../gltf.mjs';
import { headerEnd } from '../hero-images.mjs';

function windowGrid(mat) {
  const texture=mat.getBaseColorTexture();
  if (!mat.getEmissiveTexture() || texture?.getMimeType()!=='image/png' ||
      !['512,512','256,256'].includes(String(texture.getSize()))) return;
  const {data,width,height}=PNG.sync.read(Buffer.from(texture.getImage()));
  const band=width===512 ? 2 : 1;
  const [red,green,blue]=band===2 ? [207,209,207] : [60,88,116];
  const frame=(x,y)=>{
    const i=4*(y*width+x);
    return data[i]===red && data[i+1]===green && data[i+2]===blue;
  };
  // Locate the actual painted bands. The beacon and lobby sample single
  // texels elsewhere in this image and must never acquire window frames.
  let pitch=band;
  if (!frame(0,height-1) || frame(1,height-1-band)) return;
  while (pitch<height && !frame(1,height-1-pitch)) pitch++;
  if (pitch<3 || pitch>16) return;
  let rows=0;
  for (let bottom=height;bottom>=pitch;bottom-=pitch) {
    if (!frame(1,bottom-1) || !frame(1,bottom-band) || frame(1,bottom-1-band)) break;
    for (let x=0;x<width;x++) if (frame(x,bottom-1-band)!==(x%4===0)) return;
    rows++;
  }
  if (rows<4) return;
  return {width,height,pitch,rows,band};
}

// Each sloping shoulder has its own normal. All mullions and sills in a
// tower share a single material and mesh, even on facades with many floors.
function rails(bounds) {
  const points=[],normals=[],colors=[],indices=[];
  function face(a,b,c,d,shade) {
    const start=points.length/3;
    const normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    for (const p of [a,b,c,d]) {
      points.push(...p.toArray());
      normals.push(...normal.toArray());
      colors.push(.51*shade,.57*shade,.61*shade);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function rail(a,b,front,half,depth) {
    const side=b.clone().sub(a).normalize().cross(front);
    // Keep even corner highlights inside the original bounding box.
    for (const p of [a,b]) for (const k of [0,1,2]) {
      const n=front.getComponent(k),v=p.getComponent(k),margin=Math.abs(side.getComponent(k))*half;
      if (v-margin<bounds.min[k] || v+margin>bounds.max[k]) return;
      if (Math.abs(n)>1e-7)
        depth=Math.min(depth,((n>0?bounds.max[k]-v:v-bounds.min[k])-margin)/Math.abs(n));
    }
    if (depth<.012) return;
    const edge=(p,t,h)=>p.clone().addScaledVector(side,half*t).addScaledVector(front,h);
    const profile=[[-1,0],[-.72,depth],[.72,depth],[1,0]];
    for (let i=0;i<3;i++) {
      const l=profile[i],r=profile[i+1];
      face(edge(a,...l),edge(a,...r),edge(b,...r),edge(b,...l),i===1?1:.48);
    }
  }
  function append(doc) {
    if (!indices.length) return false;
    const buffer=doc.getRoot().listBuffers()[0];
    const attribute=(type,data)=>doc.createAccessor().setType(type).setBuffer(buffer).setArray(data);
    const name='Window frames (estimated)';
    const mesh=doc.createMesh(name).addPrimitive(doc.createPrimitive()
      .setMaterial(doc.createMaterial(name).setRoughnessFactor(.33).setMetallicFactor(.64))
      .setAttribute('POSITION',attribute('VEC3',Float32Array.from(points)))
      .setAttribute('NORMAL',attribute('VEC3',Float32Array.from(normals)))
      .setAttribute('COLOR_0',attribute('VEC3',Float32Array.from(colors)))
      .setIndices(attribute('SCALAR',Uint32Array.from(indices))));
    doc.getRoot().listScenes()[0].addChild(doc.createNode(name).setMesh(mesh));
    return true;
  }
  return {rail,append};
}

function decorate(node,prim,grid,rail) {
  const pos=prim.getAttribute('POSITION'),uv=prim.getAttribute('TEXCOORD_0'),idx=prim.getIndices();
  if (!uv || !idx || pos.getCount()%4 || idx.getCount()!==pos.getCount()*1.5) return;
  const transform=new Matrix4().fromArray(node.getWorldMatrix());
  const point=i=>new Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(transform);
  const {width,height,pitch,rows,band}=grid;
  for (let i=0;i<pos.getCount();i+=4) {
    if ([0,1,2,0,2,3].some((n,j)=>idx.getScalar(i*1.5+j)!==i+n)) continue;
    const [l,bottom]=uv.getElement(i,[]),[r,top]=uv.getElement(i+2,[]);
    const bays=(r-l)*width/4;
    if (!Number.isInteger(bays) || bays<1 || l<0 || r>1 || !Number.isInteger(l*width/4) ||
        bottom*height!==height-.5 || top*height!==height-rows*pitch+.5 ||
        uv.getElement(i+1,[]).some((v,k)=>v!==[l,top][k]) ||
        uv.getElement(i+3,[]).some((v,k)=>v!==[r,bottom][k])) continue;
    const a=point(i),up=point(i+1).sub(a),across=point(i+3).sub(a);
    if (up.y<rows*1.7 || up.y>rows*6 || Math.hypot(up.x,up.z)>.001 ||
        Math.abs(across.y)>.001 || across.length()<bays*.4 ||
        point(i+2).distanceTo(a.clone().add(across).add(up))>.001) continue;
    const front=up.clone().cross(across).normalize();
    const at=(x,y)=>a.clone().addScaledVector(across,x).addScaledVector(up,y);
    for (let col=0;col<bays;col++) {
      const x=(col*4+.5)/(bays*4);
      rail(at(x,0),at(x,1),front,.039,.052);
    }
    for (let row=0;row<rows;row++) {
      const y=Math.max(.064/up.y,(row*pitch+(band-1)/2)/(pitch*rows-1));
      rail(at(0,y),at(1,y),front,.062,.082);
    }
  }
}

export async function landmarkDetail(id,bytes) {
  if (!id.startsWith('models/heroes/')) return;
  const b=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const head=b.subarray(20,headerEnd(b,b.length)),name=id.slice(id.lastIndexOf('/')+1)+'_water';
  // Cheap negative path for the rest of the national catalogue.
  if (!head.includes(name) || !head.includes('emissiveTexture') || head.includes('"uri"')) return;
  const doc=await readModel(b,id),root=doc.getRoot(),[scene]=root.listScenes();
  if (root.listExtensionsUsed().length || root.listScenes().length!==1 || root.listAnimations().length) return;
  const bounds=getBounds(scene),frames=rails(bounds);
  for (const node of root.listNodes()) for (const prim of node.getMesh()?.listPrimitives()??[]) {
    const mat=prim.getMaterial();
    if (mat?.getName()!==name) continue;
    const grid=windowGrid(mat);
    if (grid) decorate(node,prim,grid,frames.rail);
  }
  // Encode only the extra mesh. The complete tier references the original
  // parts in World.json, including their exact daylight and evening maps.
  const addition=new Document(),target=addition.createScene();
  addition.createBuffer();
  if (!frames.append(addition)) return;
  const check=getBounds(target);
  if (check.min.some((v,i)=>!(v>=bounds.min[i])) || check.max.some((v,i)=>!(v<=bounds.max[i])))
    throw Error('Window frames changed the source bounds');
  const glb=await new NodeIO().writeBinary(addition);
  return {glb,entry:{sha256:createHash('sha256').update(b).update(glb).digest('hex'),license:'CC-BY-SA-4.0',
    credit:'KO-OP (yj-yu/koreaworld-rpg), estimated frames on the original residential facade'}};
}
