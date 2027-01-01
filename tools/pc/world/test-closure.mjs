// Inspect the actual morphed triangles from five camera positions. An
// outline can close even when the cornea still protrudes through an eyelid.
import assert from 'node:assert/strict';
import { Box3,Vector3 } from 'three';
import { collection } from '../../../public/avatar/collection.js';
import { lookFrom } from '../../../public/people/wardrobe.js';
import { fitPerson } from './person.mjs';
import { applySculpt } from './portrait.mjs';
import { channels,weights } from './expression.mjs';

// Four samples per mm in each direction. More positive camera Z is closer.
const scale=4,width=144*scale,height=34*scale;
const depth=()=>new Float32Array(width*height).fill(-Infinity);
function project(mesh,centre,yaw,tilt,out) {
  const {index,attributes}=mesh.geometry;
  const xyz=new Float32Array(attributes.position.count*3),p=new Vector3();
  const sy=Math.sin(yaw),cy=Math.cos(yaw),st=Math.sin(tilt),ct=Math.cos(tilt);
  for (let i=0;i<attributes.position.count;i++) {
    mesh.getVertexPosition(i,p).sub(centre).multiplyScalar(1000);
    const z=sy*p.x+cy*p.z;
    xyz[3*i]=width/2+scale*(cy*p.x-sy*p.z);
    xyz[3*i+1]=height/2+scale*(ct*p.y-st*z);
    xyz[3*i+2]=ct*z+st*p.y;
  }
  for (let i=0;i<index.count;i+=3) {
    const a=3*index.getX(i),b=3*index.getX(i+1),c=3*index.getX(i+2);
    const x=xyz[a],y=xyz[a+1],z=xyz[a+2];
    const low=Math.max(0,Math.ceil(Math.min(y,xyz[b+1],xyz[c+1])));
    const high=Math.min(height-1,Math.max(y,xyz[b+1],xyz[c+1]));
    if (low>high) continue;
    const left=Math.max(0,Math.ceil(Math.min(x,xyz[b],xyz[c])));
    const right=Math.min(width-1,Math.max(x,xyz[b],xyz[c]));
    const dx=xyz[b]-x,dy=xyz[b+1]-y,ex=xyz[c]-x,ey=xyz[c+1]-y;
    const den=dx*ey-dy*ex;
    if (Math.abs(den)<1e-8) continue;
    for (let j=low;j<=high;j++) for (let k=left;k<=right;k++) {
      const u=((k-x)*ey-(j-y)*ex)/den,v=((j-y)*dx-(k-x)*dy)/den;
      if (u<-.00001 || v<-.00001 || u+v>1.00001) continue;
      const pixel=j*width+k;
      out[pixel]=Math.max(out[pixel],z+u*(xyz[b+2]-z)+v*(xyz[c+2]-z));
    }
  }
}

// The middle of the eyes in the space of the head joint, for a window that
// holds both of them.
const middle=person=>{
  const box=new Box3();
  for (const l of person.rigid) if (l.name==='eyes') box.expandByObject(l.mesh);
  return box.getCenter(new Vector3());
};
function exposed(person,pose,yaw=0,tilt=0) {
  const centre=middle(person),lid=depth(),eye=depth();
  for (const {name,mesh} of person.rigid) {
    if (!['skin','brows','waterline','lips','eyes'].includes(name)) continue;
    for (const [key,i] of Object.entries(mesh.morphTargetDictionary??{})) mesh.morphTargetInfluences[i]=pose[channels.indexOf(key)];
    project(mesh,centre,yaw,tilt,name==='eyes'?eye:lid);
  }
  let visible=0;
  for (let i=0;i<eye.length;i++) if (eye[i]>lid[i]) visible++;
  return visible/(scale*scale);
}

const variants=[{}, {eye:1,tilt:1,fold:-1,underEye:-1}, {eye:-1,tilt:-1,fold:1}];
const views=[[0,0],[.7,.03],[-.77,-.04],[0,.2],[.2,-.23]];
const expressions=[[0,0,0],[.76,.8,.58],[-.94,.32,.6]];
const quality=process.argv.includes('--ultra')?'ultra':'full';
let tested=0;
for (const {label,...base} of collection.slice(0,2)) for (const input of variants) {
  const person=await fitPerson(applySculpt(lookFrom(base,{}),input),quality);
  try {
    const areas=[0,.25,.5,.75,.94,1].map(k=>exposed(person,weights(k)));
    assert.ok(areas[0]>60 && areas[2]>0 && areas.every((a,i)=>!i || a<=areas[i-1]+.5),
      JSON.stringify({label,input,areas}));
    for (const pose of expressions) for (const [yaw,tilt] of views) {
      const mm2=exposed(person,weights(1,...pose),yaw,tilt);
      assert.equal(mm2,0,JSON.stringify({label,input,pose,yaw,tilt,mm2}));
      tested++;
    }
  } finally {person.dispose();}
}
assert.equal(tested,90);
console.log('[PASS]',quality,tested,'closed views at 0.25 mm and monotonic blinks');
