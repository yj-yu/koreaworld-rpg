import {claimKey} from './key-claims.js';
import {Group,Matrix3,Vector3,InterleavedBuffer,BufferGeometry,InterleavedBufferAttribute,Mesh,MeshStandardMaterial,BoxGeometry,CanvasTexture,SRGBColorSpace,PlaneGeometry,MeshBasicMaterial,DoubleSide,PointLight} from 'three';
const T={Group,Matrix3,Vector3,InterleavedBuffer,BufferGeometry,InterleavedBufferAttribute,Mesh,MeshStandardMaterial,BoxGeometry,CanvasTexture,SRGBColorSpace,PlaneGeometry,MeshBasicMaterial,DoubleSide,PointLight};
let runtime;
export async function prepareHall(){
  const lib=await import(/* @vite-ignore */ new URL('palaces/hall.js',document.baseURI).href);
  lib.bind(T,claimKey);
  runtime=lib;
}
export const installHall=(id,model)=>runtime.installHall(id,model);
export const releaseHall=o=>runtime?.releaseHall(o);
export const leaveHall=st=>runtime?.leaveHall(st);
export function hallStep(p,x,z,dt,st,h){return runtime?.hallStep(p,x,z,dt,st,h)??null}
