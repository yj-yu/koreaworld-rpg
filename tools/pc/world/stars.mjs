// The live Three.js star buffer owns the catalogue, planet ephemeris,
// urban light pollution and cloud fade. Transfer the fixed rows once.
import { join } from 'node:path';
import { EXT_K } from '../../../public/lib/star-sky.js';
import { publishFrame } from './protocol.mjs';

// Serialized by the development player. No imports inside this function.
export function installStars() {
  let mesh,source,revision=0,count=0;
  function fill(out,first,last) {
    const {position,color,aV}=source;
    for (let i=first;i<last;i++) {
      const k=7*(i-first);
      out[k]=position.getX(i);out[k+1]=position.getY(i);out[k+2]=position.getZ(i);
      out[k+3]=aV.getX(i);
      out[k+4]=color.getX(i);out[k+5]=color.getY(i);out[k+6]=color.getZ(i);
    }
  }
  globalThis.__koopStarTable=id=>{
    if (!source || revision!==id) return;
    const table=new Float32Array(7*count);
    fill(table,0,count);
    const bytes=new Uint8Array(table.buffer);
    let raw='';
    for (let i=0;i<bytes.length;i+=8192) raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(raw);
  };
  globalThis.__koopStars=scene=>{
    if (!scene) return;
    if (mesh?.parent!==scene) mesh=scene.children.find(child=>child.name==='star-sky');
    if (!mesh?.visible) return;
    const a=mesh.geometry?.attributes,u=mesh.material?.uniforms;
    if (!a?.position || !a.color || !a.aV || a.position.itemSize!==3 ||
        a.color.itemSize!==3 || a.aV.itemSize!==1 || a.position.count!==a.color.count ||
        a.position.count!==a.aV.count || a.position.count<=5 || a.position.count>4101 ||
        !u?.uN || !u.uT || !(u.uK?.value>0)) return;
    if (source!==a) {
      revision=(revision+1)>>>0 || 1;
      count=a.position.count-5;
      source=a;
    }
    // The first three rows take J2000 equatorial coordinates to east,
    // up and south. The last column is just the browser camera.
    const e=mesh.matrixWorld.elements,r=Math.hypot(e[0],e[1],e[2]);
    if (!(r>=1000 && r<=50000)) return;
    const frame=[r,u.uN.value,u.uK.value,u.uT.value];
    for (let i=0;i<3;i++) frame.push(e[i]/r,e[i+4]/r,e[i+8]/r);
    const planets=[];
    fill(planets,count,count+5);
    return {revision,count,frame:frame.concat(planets)};
  };
}

function valid({revision:id,count,frame:v}) {
  if (!(Number.isInteger(id) && id>0 && id<=0xffffffff && Number.isInteger(count) &&
      count>0 && count<=4096 && Array.isArray(v) && v.length===48 && v.every(Number.isFinite) &&
      v[0]>=1000 && v[0]<=50000 && Math.abs(v[1])<=12 && v[2]>0 && v[2]<=1 &&
      v[3]>=0 && v[3]<=10000)) return false;
  const dot=(a,b)=>v[a]*v[b]+v[a+1]*v[b+1]+v[a+2]*v[b+2];
  for (let i=4;i<13;i+=3) {
    if (Math.abs(dot(i,i)-1)>.0001) return false;
    for (let j=4;j<i;j+=3) if (Math.abs(dot(i,j))>.0001) return false;
  }
  for (let i=13;i<v.length;i+=7) {
    if (Math.abs(dot(i,i)-1)>.0001 || !(Math.abs(v[i+3])<=20 || v[i+3]===99)) return false;
    for (let j=i+4;j<i+7;j++) if (v[j]<0 || v[j]>1) return false;
  }
  return true;
}

export function starSession(folder,session) {
  let current=0,rows=0,pending,failed=0;
  async function capture({revision,count},read) {
    const raw=await read(revision);
    const size=28*count;
    if (typeof raw!=='string' || raw.length!==4*Math.ceil(size/3)) throw Error('Unexpected star table');
    const data=Buffer.alloc(16+size);
    data.write('BSC1');data.writeUInt32LE(session,4);
    data.writeUInt32LE(revision,8);data.writeUInt32LE(count,12);
    if (data.write(raw,16,'base64')!==size) throw Error('Incomplete star table');
    await publishFrame(join(folder,'Stars.bsc'),data);
    current=revision;
    rows=count;
  }

  return {
    request(record,read) {
      if (!record || pending || current===record.revision || failed===record.revision || !valid(record)) return;
      pending=capture(record,read).catch(error=>{
        failed=record.revision;
        console.warn('별 목록 생략 / Skipping star catalogue',error.message);
      }).finally(()=>{pending=undefined;});
      return pending;
    },
    block(record) {
      if (!record || !current || current!==record.revision || rows!==record.count || !valid(record)) return;
      const data=Buffer.alloc(204);
      data.writeUInt32LE(current);
      data.writeUInt32LE(rows,4);
      data.writeFloatLE(EXT_K,8);
      record.frame.forEach((v,i)=>data.writeFloatLE(v,12+4*i));
      return data;
    },
    close(){return pending;}
  };
}
