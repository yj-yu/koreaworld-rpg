import {claimKey} from './key-claims.js';
import {Group,BufferAttribute,Matrix3,Vector3,InterleavedBuffer,BufferGeometry,InterleavedBufferAttribute,Mesh,MeshStandardMaterial,BoxGeometry,CanvasTexture,SRGBColorSpace,PlaneGeometry,MeshBasicMaterial,DoubleSide,PointLight} from 'three';
const T={Group,BufferAttribute,Matrix3,Vector3,InterleavedBuffer,BufferGeometry,InterleavedBufferAttribute,Mesh,MeshStandardMaterial,BoxGeometry,CanvasTexture,SRGBColorSpace,PlaneGeometry,MeshBasicMaterial,DoubleSide,PointLight};
// Keep the point-light shader variant stable as streamed rooms come and go.
export const hallLight=new PointLight(0xffebca,0,19,2);
let runtime;
export async function prepareHall(resident){
  const lib=resident??await import(/* @vite-ignore */ new URL('palaces/hall.js',document.baseURI).href);
  lib.bind(T,claimKey,hallLight);
  runtime=lib;
}
export const installHall=(...args)=>runtime.installHall(...args);
export const releaseHall=o=>runtime?.releaseHall(o);
export const leaveHall=st=>{st.hallEye=false;runtime?.leaveHall(st)};
export function hallStep(p,x,z,dt,st,h){return runtime?.hallStep(p,x,z,dt,st,h)??null}
