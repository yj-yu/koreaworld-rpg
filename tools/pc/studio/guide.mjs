// The editor stores combed guide surfaces. Recreate only the selected
// hairstyle, using precisely the production material row and generator.
import { BufferGeometry,BufferAttribute,Color } from 'three';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { weave } from '../world/locks.mjs';

export function inflate(text) {
  let bytes;
  if(Uint8Array.fromBase64) bytes=Uint8Array.fromBase64(text);
  else {
    const binary=atob(text);
    bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
  }
  return gunzipSync(bytes);
}

export function strands({points,indices,level,lined,width,repeat,tint,matrix,packed}) {
  const g=new BufferGeometry();
  const raw=inflate(packed);
  const buffer=raw.buffer;
  let cursor=raw.byteOffset;
  if((8*points+indices+width)*4!==raw.byteLength) throw Error('Damaged hair guide');
  for(const [name,size] of [['position',3],['normal',3],['uv',2]]) {
    g.setAttribute(name,new BufferAttribute(new Float32Array(buffer,cursor,points*size),size));
    cursor+=points*size*4;
  }
  g.setIndex(new BufferAttribute(new Uint32Array(buffer,cursor,indices),1));
  const data=new Uint8Array(buffer,cursor+4*indices,4*width);
  const material={color:new Color().fromArray(tint),map:{image:{data,width},repeat:{x:repeat}}};
  const result=weave({geometry:g,material,add(){}},level,lined);
  g.dispose();
  if(!result) throw Error('Missing hair flow');
  result.matrix.fromArray(matrix);
  result.matrixAutoUpdate=false;
  result.matrixWorldNeedsUpdate=true;
  return result;
}
