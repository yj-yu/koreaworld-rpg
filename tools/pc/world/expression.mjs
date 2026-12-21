// Facial motion is evaluated locally. The fitted identity, controls and
// gameplay never depend on the frequency at which the view is drawn.
import { BufferGeometry,Float32BufferAttribute,BufferAttribute } from 'three';

export const channels=Object.freeze(['LidHalf','Blink','Look','Joy','BrowUp']);
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));

// The two lid samples follow a curved cornea. A single linear displacement
// from fully open to closed would cut across the eye halfway through.
export function weights(blink=0,look=0,joy=0,brow=0) {
  const lid=clamp(blink+.105*joy*(1-blink));
  return [1-Math.abs(2*lid-1),Math.max(0,2*lid-1),Math.max(-1,Math.min(1,look)),clamp(joy),clamp(brow)];
}

// Time since the local portrait became visible, in seconds. The isolated
// double blink and short gaze shifts avoid a fixed mechanical interval.
export function expression(seconds) {
  if (!(seconds>=0 && Number.isFinite(seconds))) return weights();
  const t=seconds%18;
  let blink=0;
  for (const at of [1.85,5.93,9.12,9.53,14.27,17.16]) {
    const u=t-at;
    if (u>=0 && u<.244) blink=ease(u/.079)*(1-ease((u-.098)/.146));
  }
  const hold=(a,b,rise,fall)=>ease((t-a)/rise)*(1-ease((t-b)/fall));
  const gaze=.71*hold(2.91,3.83,.083,.098)-.92*hold(6.03,7.54,.075,.096)+.48*hold(11.45,12.39,.1,.08);
  const joy=.42*hold(2.06,4.48,.69,.99)+.58*hold(9.86,13.15,1.43,1.22);
  const brow=.38*hold(2.36,2.77,.24,.37)+.31*hold(8.82,9.67,.18,.56)+.19*hold(13.05,13.87,.35,.35);
  return weights(blink,gaze,joy,brow);
}

function target(g,key,p) {
  const origin=g.attributes.position.array, norm=g.attributes.normal.array;
  const newPose=new BufferGeometry();
  newPose.setAttribute('position',new BufferAttribute(p,3));
  newPose.setIndex(g.index);
  newPose.computeVertexNormals();
  const n=newPose.attributes.normal.array;
  for(let i=0;i<p.length;i++) {
    p[i]-=origin[i];
    n[i]-=norm[i];
  }
  const position=new Float32BufferAttribute(p,3), normal=new Float32BufferAttribute(n,3);
  position.name=normal.name=key;
  (g.morphAttributes.position??=[]).push(position);
  (g.morphAttributes.normal??=[]).push(normal);
  g.morphTargetsRelative=true;
  newPose.dispose();
}

// Samples contain the same vertex order as the rest surface. No new
// material slots or draw calls. All coordinates on the CPU are metres.
export function motionTargets(g,name,arcs,centre,mouth) {
  const pos=g.attributes.position.array;
  for(const [key,layers] of arcs) {
    const p=pos.slice();
    for(const {start,xyz} of layers) p.set(xyz,start);
    target(g,key,p);
  }
  if (name!=='skin' && name!=='lips' && name!=='brows') return;
  const smile=pos.slice(),lift=pos.slice();
  for(let i=0;i<pos.length;i+=3) {
    const x=pos[i]*1000,y=pos[i+1]*1000,z=pos[i+2]*1000;
    if (z< -37 || Math.abs(x)>75 || y>63 || y< -117) continue;
    const a=Math.abs(x), side=Math.sign(x), front=ease((z+37)/32);
    const bell=(u,v,rx,ry)=>front*Math.exp(-(((a-u)/rx)**2+((y-v)/ry)**2));
    // Raise the commissures, lift the malar pad and relax the jaw.
    const corner=bell(mouth,-67,18,15)*ease(a/16);
    const cheek=bell(43,-35,23,22);
    const lower=bell(0,-79,30,13);
    smile[i]+=.001*side*(2.57*corner+.71*cheek);
    smile[i+1]+=.001*(4.35*corner+1.75*cheek-.25*lower);
    smile[i+2]+=.001*(1.07*cheek-1.58*corner-.49*lower);
    if (name!=='lips') {
      const brow=bell(centre,23,28,12)*ease((y-8)/9);
      lift[i+1]+=.001*(x>0?3.4:2.55)*brow;
      lift[i+2]-=.00053*brow;
    }
  }
  target(g,'Joy',smile);
  if (name!=='lips') target(g,'BrowUp',lift);
}

export function driveFace(root,values) {
  for(const m of root.children) if(m.morphTargetDictionary) {
    const indices=m.morphTargetDictionary;
    for(let j=0;j<channels.length;j++) {
      const index=indices[channels[j]];
      if (index!==undefined) m.morphTargetInfluences[index]=values[j];
    }
  }
}
