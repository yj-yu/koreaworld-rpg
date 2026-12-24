// The body of somebody on a bicycle: one of the realistic people (public/people)
// on their own joints, fingers included, so that the pose of the browser's rider
// carries over as it is. One KAM1 model, see KoopActivity.h.
//
// Simplified on purpose: the face holds still, hair follows the head only and
// cloth keeps its colour but not its weave.
import { Matrix4,Quaternion,Vector3 } from 'three';
import { checkPerson,kit,fitPerson } from './person.mjs';
import { MeshoptSimplifier } from '../../../public/lib/meshopt_simplifier.js';

// Triangles a part may keep. Five riders share one frame with everything else.
const MOST={skin:2600,lips:160,waterline:120,eyes:180,brows:260,cloth:3400,prop:1400};
const weight=[.15,.15,.15,1.2,1.2,1.2];

function part(l) {
  const n=l.colours.length/3,moves=!l.rigid,geometry=l.mesh.geometry;
  return {name:l.name,index:l.index,colours:l.colours,n,
    position:moves?l.position:geometry.attributes.position.array,normal:moves?l.normal:geometry.attributes.normal.array,
    skin:moves?i=>l.own[i]*4:null,joints:l.joints,weights:l.weights};
}

const SHELL=[20,14,.97,.34,.35]; // the closed hair of passer.mjs, whose reasons apply here too
// joints: the names of the browser's joints in the order it sends them, without dots. KAM1 has room for 64,
// so the toes go with the foot and the root, which moves no point, stays out (activity-source.mjs).
export async function fitRider(raw,joints) {
  const look=checkPerson(structuredClone(raw));
  if (!Array.isArray(joints) || !joints.length || joints.length>64) throw Error('Unknown rider joint');
  const {parts}=await kit(),{bones,kinds,slots}=await parts.harvest(look),person=await fitPerson(look,'rider');
  try {
    const place=bones.map(b=>joints.indexOf(b.name.replace('.','').replace('Toe','Foot').replace('Root','Body'))),head=bones.findIndex(b=>b.name==='Head');
    if (head<0 || place.includes(-1)) throw Error('Unknown rider joint');
    const {bindP,bindQ}=bones[head],turn=new Quaternion(...bindQ),v=new Vector3();
    const home=new Matrix4().compose(new Vector3(...bindP),turn,new Vector3(1,1,1));
    const rows=[],index=[],seen=new Map();
    const list=[...person.body,...person.rigid].map(part);
    if (kinds.hair) {
      const m=parts.shell(kinds.hair,...SHELL),ink=slots[kinds.hair.slot[0]].uHair,n=m.position.length/3;
      const all=Uint8Array.from({length:n*4},(_,i)=>i%4?0:head),full=Uint8Array.from({length:n*4},(_,i)=>i%4?0:255);
      list.push({name:'hair',index:m.index,n,position:m.position,normal:m.normal,joints:all,weights:full,skin:i=>i*4,
        colours:Float32Array.from({length:n*3},(_,i)=>ink[i%3]*.75)});
    }
    for (const l of list) {
      const at=new Float32Array(l.n*6),position=Float32Array.from(l.position);
      for (let i=0;i<l.n;i++) for (let c=0;c<3;c++) { at[i*6+c]=l.normal[i*3+c];at[i*6+3+c]=Math.sqrt(l.colours[i*3+c]); }
      const most=MOST[l.name],kept=most && l.index.length>most*3 ?
        MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(l.index),position,3,at,6,weight,null,most*3,1)[0] : l.index;
      seen.clear();
      for (const i of kept) {
        const pair=[];
        if (l.skin) for (let k=0,o=l.skin(i);k<4;k++) pair.push(place[l.joints[o+k]],l.weights[o+k]);
        else pair.push(place[head],255,0,0,0,0,0,0);
        const key=[...[0,1,2].flatMap(c=>[Math.round(position[i*3+c]*1e5),Math.round(l.normal[i*3+c]*50),Math.round(l.colours[i*3+c]*200)]),...pair].join();
        if (!seen.has(key)) {
          seen.set(key,rows.length);
          const p=v.fromArray(position,i*3),q=l.skin?p.toArray():p.applyMatrix4(home).toArray();
          const n=v.fromArray(l.normal,i*3);
          if (!l.skin) n.applyQuaternion(turn);
          rows.push([...q,...n.normalize().toArray(),...l.colours.subarray(i*3,i*3+3),pair]);
        }
        index.push(seen.get(key));
      }
    }
    const stride=14,bytes=Buffer.alloc(32+4*(stride*rows.length+index.length));
    [0x314d414b,rows.length,index.length,joints.length,0,1,stride,0].forEach((x,i)=>bytes.writeUInt32LE(x,i*4));
    let at=32;
    for (const row of rows) {
      const pair=row.pop(),sum=pair[1]+pair[3]+pair[5]+pair[7];
      for (const x of row) at=bytes.writeFloatLE(x,at);
      for (let k=0;k<4;k++) at=bytes.writeUInt8(pair[k*2+1]?pair[k*2]:0,at);
      for (let k=0;k<4;k++) at=bytes.writeFloatLE(pair[k*2+1]/sum,at);
    }
    for (const i of index) at=bytes.writeUInt32LE(i,at);
    return bytes;
  } finally { person.dispose(); }
}
