import {shaft} from './north-pegae-tube.js';
import {rock} from './north-schoolyard-lights.js';

const wash=0xeeeade,post=0x87ac91,lime=0xcad3be,stone=0xa49985;
const {atan2,hypot,ceil,PI}=Math;

// Set each panel on both ground samples. A whole span may drop a
// metre even though the gate and the school share the same tile.
export function boundary(k,ground,barrier){
  function run([x,z],[a,b],count){
    const dx=a-x,dz=b-z,w=hypot(dx,dz),angle=atan2(dz,dx)*180/PI;
    const n=count??ceil(w/4.96),len=w/n;
    const u=i=>x+dx*i/n,v=i=>z+dz*i/n;
    k.place(x,0,z,angle);
    let h=ground(x,z);
    for(let i=0;i<n;i++){
      const t=ground(u(i+1),v(i+1)),left=len*i,right=left+len;
      for(const f of [-1,1]){
        const at=(l,r,c)=>k.face([left,h+l,.098*f],[right,t+l,.098*f],
          [right,t+r,.098*f],[left,h+r,.098*f],c);
        at(-.318,.193,stone);at(.193,1.223,wash);
        at(1.223,1.311,post);
      }
      k.face([left,h+1.307,.102],[right,t+1.307,.102],
        [right,t+1.307,-.102],[left,h+1.307,-.102],lime);
      k.box(left,h+.633,0,.253,1.638,.257,post);
      k.box(left,h+1.443,0,.289,.079,.294,lime);
      h=t;
    }
    for(let i=0;i<n;i+=2){
      const span=Math.min(2,n-i);
      barrier(u(i+span/2),v(i+span/2),len*span/2,.112,1.764,angle);
    }
    k.place(0,0,0,0);
  }
  const west=[-39.30,70.011],north=[-39.17,-20.94],east=[49.586,-21.17];
  const bend=[50.416,62.778],corner=[34.272,73.423];
  run([-3.611,74.107],west);
  run(west,[-39.241,34.347]);
  run([-39.232,29.545],north);
  run(north,east);
  run(east,bend);
  run(bend,corner);run(corner,[3.611,74.107]);
  for(const [x,z] of [[-39.241,34.347],[-39.232,29.545]]){
    k.box(x,ground(x,z)+.733,z,.516,1.815,.515,post);
    k.box(x,ground(x,z)+1.673,z,.631,.134,.631,wash);
    barrier(x,z,.265,.265,1.725);
  }
  for(const f of [-1,1])gate(k,f,ground,barrier);
}

// The leaves open inward against the gateposts.
function gate(k,f,ground,barrier){
  const x=f*3.452,z=74.062,h=ground(x,z);
  k.place(x,h,z,0);
  k.box(0,.249,0,1.126,1.004,1.187,0xb7aca3,rock);
  k.box(0,1.866,0,.874,2.383,.878,wash);
  k.box(0,.817,0,1.085,.193,1.021,post);
  k.box(0,2.833,0,1.014,.161,1.034,post);
  k.box(0,3.056,0,1.107,.152,1.119,lime);
  k.box(0,1.895,.449,.596,1.581,.044,0x698774);
  k.box(0,1.889,.478,.463,1.467,.024,0xe1debe);
  k.box(0,3.257,0,.544,.238,.574,post);
  k.box(0,3.598,0,.382,.469,.39,0xf7eee2);
  k.box(0,3.846,0,.53,.1,.51,0x465953);
  const tube=0x416974;
  for(const u of [-.164,.164])for(const v of [-.169,.169])k.box(u,3.59,v,.026,.481,.026,tube);
  k.place(0,0,0,0);
  barrier(x,z,.507,.492,3.961);
  const u=f*3.178;
  for(const level of [.372,1.359,1.649]){
    k.box(u,h+level,z-2.014,.076,.091,3.147,tube);
  }
  for(let j=0;j<16;j++){
    const v=z-.481-j*.203;
    shaft(k,[u,h+.339,v],[u,h+1.771,v],j%5?.019:.044,tube);
    if(j%5===0)k.box(u,h+1.748,v,.095,.107,.089,post);
  }
  barrier(u,z-2.043,.069,1.552,1.872);
}
