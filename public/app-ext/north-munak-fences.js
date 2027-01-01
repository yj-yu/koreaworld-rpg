import {lime} from './north-munak-swatch.js';

const dark=0x435b5c,mint=0x8abfb8,pale=0xe2e6d9,cap=0x5c8078;
const front=13.402;
function diamond(k,x,y,len){
  const z=front+.126;
  // Two rows of matching triangles face the fields. Leave a thin
  // strip of the backing visible between adjacent sections.
  const top=y+.909;
  const n=Math.round(len/.857),w=(len-.066)/n;
  for(let i=0;i<n;i++){
    const a=x-len*.5+.033+i*w;
    const b=a+w*.5;
    k.face([b,top-.181,z],[b+w*.446,top,z],[b,top+.181,z],
      [b-w*.446,top,z],i%2?mint:pale);
    for(const d of [-1,1]){
      const v=b+d*w*.5;
      const shade=i%2?pale:mint;
      for(const s of [-1,1]){
        const h=top+s*.216;
        const c=v-d*.023,r=c-d*w*.41;
        const u=d===s?c:r,t=d===s?r:c;
        k.face([u,h,z],[t,h,z],[c,top+s*.039,z],null,shade);
      }
    }
  }
}
function capTile(k,x,y,w){
  const z=front+.201,a=x-w/2,b=x+w/2;
  k.face([a,y,z],[b,y,z],[b,y+.073,z],[a,y+.073,z],cap);
  k.face([a,y,z],[x,y-.068,z],[b,y,z],null,cap);
  k.face([a,y+.073,z],[b,y+.073,z],[b,y+.101,z-.186],[a,y+.101,z-.186],mint);
}
function panel(k,x,y,w){
  k.box(x,y+.49,front,w,1.854,.213,0xf1fff8,lime);
  k.box(x,y+.19,front,w,.431,.253,mint);
  k.front(x,y+.918,front+.114,w,.492,dark);
  diamond(k,x,y,w);
  k.box(x,y+1.429,front,w,.108,.344,cap);
  const n=Math.ceil(w/.372),d=w/n;
  for(let i=0;i<n;i++)capTile(k,x-w*.5+d*(i+.5),y+1.372,d*.926);
}
function post(k,x,y){
  k.box(x,y+.723,front,.466,2.048,.433,0xf5fffd,lime);
  k.box(x,y+.144,front,.533,.586,.552,0x92bcb1);
  k.box(x,y+1.697,front,.544,.158,.521,mint);
  k.box(x,y+1.814,front,.61,.097,.591,cap);
  k.box(x,y+1.896,front,.443,.073,.372,mint);
}
export function* fences(k,land,block){
  for(const [a,b,n] of [[-22.8,-8.91,4],[-4.59,10.13,4],[13.45,22.34,3]]){
    const w=(b-a)/n;
    for(let j=0;j<n;j++){
      const x=a+(j+.5)*w,h=land(x,front);
      panel(k,x,h,w);
      block(x,h,front,w,.26,1.55);
      yield;
    }
    for(const x of [a,b]){
      const h=land(x,front);
      post(k,x,h);
      block(x,h,front,.539,.53,1.926);
    }
  }
}
