import {cell} from './north-kumgol-paint.js';
import {bulb} from './north-kumgol-glass.js';

// Panels face out over the footway, below a single white globe.
const main=[[7.22,-6.203,0],[28.78,5.14,180],[62.778,-6.086,0],
  [78.991,5.92,180],[99.51,-6.273,0],[128.204,5.75,180],[159.628,-6.212,0]];
const side=[[29.281,-16.04,-90],[29.256,-54.4,-90],[30.026,-81.31,-90],
  [29.021,-121.39,-90],[30.4,-154.1,-90],[28.89,22.373,-90],
  [40.861,-28.051,90],[40.931,-63.45,90],[40.827,-93.11,90],
  [41.72,-139.03,90],[39.221,28.494,90],[66.926,16.817,-90],
  [66.971,-49.484,-90],[66.686,-85.05,-90],[67.611,-127.223,-90]];
const iron=0x475e5c,brass=0xb68e55;

function light(k){
  const tint=[bulb[0]+bulb[2]/2,bulb[1]+bulb[3]/2,0,0];
  const ring=(i,y,r)=>{
    const a=(i%8)*Math.PI*.25;
    return [r*Math.cos(a),y,r*Math.sin(a)];
  };
  const arc=[[4.44,.129],[4.573,.26],[4.74,.275],[4.865,.176],[4.905,.063]];
  for(let i=0;i<8;i++){
    for(let j=0;j<4;j++){
      const p=arc[j],q=arc[j+1];
      k.face(ring(i,...p),ring(i+1,...p),ring(i+1,...q),ring(i,...q),0xefe8c5,tint);
    }
    k.face([0,4.91,0],ring(i,...arc[4]),ring(i+1,...arc[4]),null,0xefe8c5,tint);
  }
}
export function* poles(k,read,block){
  for(const [x,z,a]of [...main,...side]){
    const h=read(x,z);
    k.place(x,h,z,a);
    k.box(0,.149,0,.451,.546,.454,0xa9a597);
    k.barrel(0,0,[
      [.391,.163,iron],[.823,.148,brass],[.904,.154,iron],
      [1.051,.087,iron],[4.252,.058,brass],[4.386,.111,iron],[4.467,.185]
    ],7);
    k.box(0,3.735,.377,.062,.072,.851,iron);
    k.box(0,3.951,.404,.058,.417,.057,iron);
    k.face([-.536,3.748,.989],[.536,3.748,.989],[.536,4.224,.09],[-.536,4.224,.09],
      0xffffff,cell);
    light(k);
    block(x,h,z,.438,.438,4.906);
    yield;
  }
}
