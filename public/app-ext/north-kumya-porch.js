import {dirt} from './north-kumya-paint.js';

const edge=0xb3a086,plaster=0xecdfcf,tile=0xc35b4b;
const ends=[12.25,12.83,13.43,14.02,14.61];

// The stepped row shares an access lane. Bring each threshold down
// to the paving at a different place, clear of the next opening.
export function walk(k,land,a,b,h,r,d,i){
  const c=Math.cos(r),s=Math.sin(r);
  const p=(u,v)=>[u,land(a+u*c-v*s,b+u*s+v*c)-h+.041,v];
  let prev;
  for(let j=0;j<=11;j++){
    const t=j/11,v=d+1.941+t*(ends[i]-1.891);
    const bend=Math.max(0,t-.179);
    const x=bend*(i%2?1:-1)*Math.sin(t*3.09)*1.414;
    const w=.653+.065*Math.cos(i*4+j*5.13)+.174*t*t;
    const row=[x-w-.191,x-w,x+w,x+w+.137].map(u=>p(u,v));
    if(prev)for(let q=0;q<3;q++){
      k.face(prev[q],row[q],row[q+1],prev[q+1],q===1?0xd2b894:edge,dirt);
    }
    prev=row;
  }
}

export function terrace(k,x,h,d,w){
  const z=d+1.017;
  k.box(x,h-.083,d+.531,w,.184,1.06,plaster);
  k.box(x,h+.038,z,w,.192,.138,plaster);
  k.box(x,h+.723,z,w,.118,.118,tile);
  for(const side of [-1,1]){
    const a=x+side*(w/2-.099);
    k.box(a,h,d+.534,.172,.784,1.06,plaster);
  }
  for(let j=-4;j<=4;j++){
    const a=x+j*(w-.48)/8;
    k.front(a,h+.399,z+.033,.131,.567,tile);
    k.front(a,h+.399,z-.021,-.131,.567,0xad5144);
  }
}
