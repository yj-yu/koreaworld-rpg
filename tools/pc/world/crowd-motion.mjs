import { surfaces } from './person-format.mjs';

// Use exactly the same rest, UVs, paint, joint weights and triangle
// ordering for a session's KGC1 and the baked actor's compatibility key.
export function encodeRig(encodeMesh,node,prim,person) {
  const finish={getElement(i,out) {
    out[0]=-1-person.finish[i];out[1]=person.shade[i];
    return out;
  }};
  return encodeMesh(node,crowdMotionMesh(prim,person),false,
    {channels:[prim.getAttribute('TEXCOORD_0'),finish]});
}

// Only opaque, rigid head and wrist vertices use this KGC1 channel. High
// bits 10 mark a face, 01 a hand. Old alpha is 1. UV1 owns surface and shade,
// and material roughness is picked independently by the portrait shader.
// Units below are millimetres. Restore once in KoopCrowdMotion.h.
const q=(n,unit,offset,bits)=>Math.min((1<<bits)-1,Math.max(0,Math.round(n/unit)+offset));
function motionBits({kind,blink:[x,y,z],joy:[a,b,c],gaze}) {
  // Eyeballs recede under closing lids. The iris moves sideways.
  if (kind===surfaces.eyes) return q(x,.005,0,10)<<10 | q(gaze,.005,0,10);
  // Eyelashes are part of the eyebrow drawing. Most of their motion is
  // vertical. Include the smaller contraction around a smiling eye.
  if (kind===surfaces.brows)
    return q(x,.0625,32,6)<<16 | q(y,.1,32,6)<<10 | q(-z,.11,0,7)<<3 | q(-c,.26,0,3);
  if (Math.abs(x)+Math.abs(z)>.001)
    return 1<<21 | q(x,.125,20,5)<<16 | q(z,.125,96,7)<<9 |
      q(a,.25,2,2)<<7 | q(b,.25,1,2)<<5 | q(c,.16,10,5);
  return q(a,.1,64,7)<<14 | q(b,.1,64,7)<<7 | q(c,.1,64,7);
}

export function crowdMotionMesh(prim,person) {
  if (!person.motion?.length) return prim;
  const source=prim.getAttribute('COLOR_0'),rgb=source.getArray(),n=source.getCount();
  if (source.getType()!=='VEC3' || rgb.length!==3*n) return prim;
  const rgba=new Float32Array(n*4);
  for (let i=0;i<n;i++) {
    rgba[4*i]=rgb[3*i];
    rgba[4*i+1]=rgb[3*i+1];
    rgba[4*i+2]=rgb[3*i+2];
    rgba[4*i+3]=1;
  }
  for (const move of person.motion) {
    const i=move.vertex;
    if (person.classes[i]!==0 || person.pair[i]!==5*257 || person.share[i]!==1 ||
        person.finish[i]!==move.kind || person.shade[i]!==1) continue;
    rgba[4*i+3]=(0x800000|motionBits(move))/0x1000000;
  }
  for (const {vertex:i,delta:[x,y,z]} of person.gripMotion?.()??[]) {
    const joint=person.pair[i]>>8;
    if (person.classes[i] || (joint!==9 && joint!==13) || person.share[i]!==1 ||
        person.finish[i]!==surfaces.skin) continue;
    rgba[4*i+3]=(0x400000 | q(x,.5,64,7)<<15 | q(y,.5,128,8)<<7 | q(z,.75,64,7))/0x1000000;
  }
  return prim.clone().setAttribute('COLOR_0',source.clone().setType('VEC4').setArray(rgba));
}
