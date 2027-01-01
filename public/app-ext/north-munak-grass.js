import {source} from './north-kimchaek-kit.js';
import {path,blades,reed,foliage} from './north-munak-swatch.js';

const {cos,sin,PI}=Math;
export function clump(k,x,h,z,w,y,a,c,art){
  for(let j=0;j<2;j++){
    const u=cos(a)*w*.5,v=sin(a)*w*.5;
    k.face([x-u,h,z-v],[x+u,h,z+v],[x+u,h+y,z+v],[x-u,h+y,z-v],c,art,.59);
    a+=PI*.5;
  }
}
// Keep the irregular fringes away from the lane. Each blade crosses
// a second plane, leaving a little exposed ground beneath the herd.
export function* meadow(k,land){
  const r=source(9276);
  for(let j=0;j<22;j++){
    const z=15.327+.833*j;
    for(let i=0;i<19;i++){
      const a=r()*PI,b=z+r()*.861;
      const x=-3.81+.692*i+r()*.65+(j%3===0?.18:0);
      const c=i%4===1?0xe1cd96:0xffffe6;
      const l=.191+r()*.237;
      const edge=j===0||j===21||i===0||i===18;
      const y=land(x,b)-.011;
      clump(k,x,y,b,.609+r()*.438,edge?l*1.55:l,a,c,r()<.094?reed:blades);
      if(r()<.228)clump(k,x+.159,y,b-.174,.381,l*.63,a-.9,0xc4c37c,foliage);
    }
    yield;
  }
}
export function* turf(k,land,paths){
  const grid=[];
  const r=source(524);
  for(let j=0;j<8;j++){
    const z=14.871+j*2.493;
    const p=(i,j)=>{
      const a=-4.36+i*2.718,b=z+j*2.493;
      return [a,land(a,b)+.051,b];
    };
    if(!j)grid.push(Array.from({length:6},(_,i)=>p(i,0)[1]));
    grid.push(Array.from({length:6},(_,i)=>p(i,1)[1]));
    for(let i=0;i<5;i++){
      const c=r()<.19?0xb1b060:0x91b258;
      k.face(p(i,1),p(i+1,1),p(i+1,0),p(i,0),c,path);
    }
    yield;
  }
  function read(u,v){
    const x=(u+4.36)/2.718,z=(v-14.871)/2.493;
    if(x<0||z<0||x>5||z>8)return;
    const i=Math.min(4,Math.floor(x)),j=Math.min(7,Math.floor(z));
    const a=grid[j],b=grid[j+1],p=x-i,q=z-j;
    const l=a[i+1],r=b[i];
    return p+q<1?a[i]*(1-p-q)+p*l+q*r:(1-p)*r+(1-q)*l+(p+q-1)*b[i+1];
  }
  paths.push(read);
  return read;
}
