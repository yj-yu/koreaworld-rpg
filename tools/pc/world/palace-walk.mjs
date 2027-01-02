// Inspection starts come from the browser's placed survey frames.
// The CLI only chooses a side to approach from. It has no world coordinates.
import * as T from 'three';
import { approachYaw } from '../../../public/palaces/grounds.js';
import { TURN,treads } from '../../../public/palaces/terrace.js';
import { PONDS,world } from '../../../public/palaces/pond-plan.js';
import { heritageSites,placeHeritage } from '../../../src/landmarks/palace-detail.js';
import { landmarks,palaceGarden } from './landmarks.mjs';

const slots=new Map([
  ['deoksu-bridge',13],
  ['changdeok-bridge',-8.85],
  ['okcheongyo',9.5],
  ['donhwamun',Math.max(...treads.map(row=>row[3]))+1],
  ['daehanmun-gate',15]
]);
const garden='seokjojeon-garden',basin='seokjojeon-basin';
const ponds=PONDS.filter(p=>p.bridges.length);
export const walks=[...slots.keys(),garden,basin,...ponds.map(p=>p.id)];

export function startWalk(place) {
  const pond=ponds.find(p=>p.id===place);
  if (pond) {
    // Use the middle crossing when a pavilion has more than one way in.
    const {a,b}=pond.bridges[Math.floor(pond.bridges.length/2)];
    const [u,v]=world(pond,a),[x,z]=world(pond,b);
    const d=Math.hypot(u-x,v-z);
    return facing(x+(x-u)/d,z+(z-v)/d,u,v);
  }
  const grounds=place===garden || place===basin;
  const side=slots.get(place);
  if (!grounds && !side) return;
  // The existing daehanmun ID opens the street in a car.
  const name=grounds ? 'seokjojeon' : place==='daehanmun-gate' ? 'daehanmun' : place;
  for (const [host,sites] of Object.entries(heritageSites)) {
    const spec=sites.find(([key])=>key===name);
    if (!spec) continue;
    const row=landmarks.find(r=>r.id===host);
    if (!row) break;
    const base=new T.Group(),frame=placeHeritage(T,new T.Group(),spec);
    base.position.set(row.x,row.y+row.yOff,row.z);
    base.rotation.y=row.ry;
    base.scale.setScalar(row.scale);
    base.add(frame);
    const {x,z}=frame.getWorldPosition(new T.Vector3());
    // Aim down the king's way, which is offset from the survey axes.
    const a=name==='donhwamun' ? TURN : approachYaw(frame.matrixWorld.elements,name);
    if (grounds) {
      // Use the same flat, metre-scale frame as grounds.surround().
      // The model's pivot and depth correction only affect the building.
      const {pool,poolC:[u0,v0],beds}=palaceGarden;
      let u=0,v=Math.max(...beds.filter(b=>b[3]<v0).map(b=>b[3]));
      if (place===basin) {
        const right=Math.max(...pool.map(p=>p[0]));
        const edge=Math.min(...beds.filter(b=>b[2]<v0 && b[3]>v0 && b[0]>u0).map(b=>b[0]));
        if (!(edge>right+1)) throw Error('Missing fountain path');
        u=(right+edge)/2;
        v=Math.max(...pool.map(p=>p[1]));
      }
      if (![u,v].every(Number.isFinite)) throw Error('Missing garden walk');
      const wx=x+Math.cos(a)*u,wz=z-Math.sin(a)*u;
      return {...facing(wx+v*Math.sin(a),wz+v*Math.cos(a),wx,wz),faceLandmark:true};
    }
    return facing(x+side*Math.sin(a),z+side*Math.cos(a),x,z);
  }
  throw Error('Missing palace survey '+place);
}

function facing(x,z,u,v) {
  const yaw=Math.atan2(x-u,z-v)+Math.PI;
  return {x,z,yaw,onFoot:true};
}
