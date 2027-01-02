// Inspection starts come from the browser's placed survey frames.
// The CLI only chooses a side to approach from. It has no world coordinates.
import * as T from 'three';
import { approachYaw } from '../../../public/palaces/grounds.js';
import { PONDS,world } from '../../../public/palaces/pond-plan.js';
import { heritageSites,placeHeritage } from '../../../src/landmarks/palace-detail.js';
import { landmarks } from './landmarks.mjs';

const slots=new Map([
  ['deoksu-bridge',13],
  ['changdeok-bridge',-8.85],
  ['okcheongyo',9.5]
]);
const ponds=PONDS.filter(p=>p.bridges.length);
export const walks=[...slots.keys(),...ponds.map(p=>p.id)];

export function startWalk(place) {
  const pond=ponds.find(p=>p.id===place);
  if (pond) {
    // Use the middle crossing when a pavilion has more than one way in.
    const {a,b}=pond.bridges[Math.floor(pond.bridges.length/2)];
    const [u,v]=world(pond,a),[x,z]=world(pond,b);
    const d=Math.hypot(u-x,v-z);
    return facing(x+(x-u)/d,z+(z-v)/d,u,v);
  }
  const side=slots.get(place);
  if (!side) return;
  for (const [host,sites] of Object.entries(heritageSites)) {
    const spec=sites.find(([name])=>name===place);
    if (!spec) continue;
    const row=landmarks.find(r=>r.id===host);
    if (!row) break;
    const base=new T.Group(),frame=placeHeritage(T,new T.Group(),spec);
    base.position.set(row.x,row.y+row.yOff,row.z);
    base.rotation.y=row.ry;
    base.scale.setScalar(row.scale);
    base.add(frame);
    const {x,z}=frame.getWorldPosition(new T.Vector3());
    const a=approachYaw(frame.matrixWorld.elements,place);
    return facing(x+side*Math.sin(a),z+side*Math.cos(a),x,z);
  }
  throw Error('Missing palace survey '+place);
}

function facing(x,z,u,v) {
  const yaw=Math.atan2(x-u,z-v)+Math.PI;
  return {x,z,yaw,onFoot:true};
}
