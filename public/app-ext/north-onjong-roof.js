// The two ridges meet over each entrance. The short ridge
// runs back until it meets the slope of the longer roof.
import {sides,eaves} from './north-onjong-plots.js';

export const crest=eaves+2.233,peak=eaves+1.846;
const plaster=0xfff5e4,trim=0xf8edd6;
function slope(face,x,w,s,z,tile){
  const a=[x-w,eaves,s*z],b=[x+w,eaves,s*z];
  const c=[x+w,crest,0],d=[x-w,crest,0];
  face(s<0?[b,a,d,c]:[a,b,c,d],tile);
}

function gate(m,x,z,tile,peach){
  const {face}=m,v=z+1.447,w=4.354,h=peak;
  const r=(z+.639)*(crest-h)/(crest-eaves);
  for(const s of sides){
    const a=[x+s*w,eaves+.021,v],b=[x+s*w,eaves+.021,z];
    const c=[x,h,r],d=[x,h,v];
    face(s>0?[a,b,c,d]:[b,a,d,c],tile);
  }
  face([[x-w,eaves,v],[x+w,eaves,v],[x,h,v]],trim);
  face([[x-w+.631,eaves+.109,v+.014],[x+w-.631,eaves+.109,v+.014],
    [x,h-.198,v+.014]],peach);
}

export function roof(m,x,w,z,s,tile,peach){
  const {face,block}=m;
  const e=z+.639,h=w+.364;
  const mid=x+s*.365;
  for(const t of sides)slope(face,mid,h,t,e,tile);
  for(const t of sides){
    const edge=mid+t*h;
    const strip=[[edge,eaves,e],[edge,eaves,-e],[edge,crest,0]];
    face(t>0?strip:strip.reverse(),plaster);
  }
  gate(m,x,z,tile,peach);
  const u=x+.643*s*w;
  block(u,eaves+1.257,-2.936,.612,1.377,.658,0xac5b48);
}
