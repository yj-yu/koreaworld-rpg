import fs from 'node:fs';
import {MeshoptDecoder as dec} from 'meshoptimizer';
import * as T from 'three';
await dec.ready;
const dirs={gwanghwamun:[0,.42,0,0],heungnyemun:[0,1.2,.3,Math.PI],donhwamun:[-4.86,-7.08,-3.33,Math.PI/2],injeongmun:[3.1,-4.52,6.43,Math.PI/2],honghwamun:[0,0,0,0],daehanmun:[0,.25,0,0],junghwamun:[0,0,0,0],'changdeok-bridge':[6.8,-.76,-2.2,.24],okcheongyo:[0,.28,0,0],'deoksu-bridge':[0,1.19,0,1.571]};
for(const f of fs.readdirSync('public/models/khs')){
 if(!f.endsWith('.glb'))continue;
 const name=f.slice(0,-4),b=fs.readFileSync('public/models/khs/'+f),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),buffers=[];
 for(const view of j.bufferViews){
  let e=view.extensions?.EXT_meshopt_compression;
  if(!e)continue;
  let buf=new Uint8Array(e.count*e.byteStride);
  dec.decodeGltfBuffer(buf,e.count,e.byteStride,bin.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),e.mode,e.filter);
  buffers.push(buf);
 }
 const arr=id=>{const ac=j.accessors[id],v=j.bufferViews[ac.bufferView],B=buffers[ac.bufferView],type=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[ac.componentType];return new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new type(B.buffer,ac.byteOffset||0,ac.count*(v.byteStride||type.BYTES_PER_ELEMENT)/type.BYTES_PER_ELEMENT), (v.byteStride||type.BYTES_PER_ELEMENT)/type.BYTES_PER_ELEMENT),ac.type==='VEC3'?3:1,0)};
 let hits=new Set(),tris=0,tex=0;
 for(const node of j.nodes){
 if(node.mesh==null)continue;
 for(const p of j.meshes[node.mesh].primitives){
 const mat=j.materials[p.material];if(mat.pbrMetallicRoughness.baseColorTexture)tex++;
 tris+=j.accessors[p.indices].count/3;
 if(!dirs[name])continue;
 const g=new T.BufferGeometry();g.setAttribute('position',arr(p.attributes.POSITION));g.setIndex(new T.BufferAttribute(arr(p.indices).data.array,1));
 const obj=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));obj.position.fromArray(node.translation);obj.scale.fromArray(node.scale);obj.updateMatrixWorld();
 const [x,y,z,a]=dirs[name],d=new T.Vector3(-Math.sin(a),0,-Math.cos(a));
 for(const h of [.45,1.55])for(const t of [-.4,0,.4]){
 const o=new T.Vector3(x+t*Math.cos(a),y+h,z-t*Math.sin(a)).addScaledVector(d,-11);
 const hit=new T.Raycaster(o,d,0,22).intersectObject(obj)[0];if(hit)hits.add(mat.name+'@'+h+':'+(hit.distance-11).toFixed(1));
 }
 }}
 if(hits.size)process.exitCode=1;
 console.log(name,tris,tex,[...hits].join(' '));
}
