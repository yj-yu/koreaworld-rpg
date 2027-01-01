import {soot} from './north-chongjin-yard-paint.js';

// The track mesh ends at the angled ballast shoulder. Run a line of
// service covers, a drain and loose aggregate along the toe of each kerb.
function verge(k,p,q,j,d,i,land){
  function at(t,shift,h){
    const x=p[0]+t*(q[0]-p[0]),z=p[j]+(q[j]-p[j])*t+shift*d;
    return [x,land(x,z)+h,z];
  }
  const strip=(a,b,x,y,h,t,col,uv)=>{
    k.face(at(a,x,h),at(b,x,h),at(b,y,t),at(a,y,t),col,uv);
  };
  strip(0,1,-.028,1.289,.038,.036,0x776656,soot);
  strip(0,1,.196,.385,.045,.045,0x484138);
  strip(0,1,.384,.437,.059,.055,0x9d9281);
  for(let a=0;a<4;a++){
    const v=a*.25+.008,u=v+.238;
    strip(v,u,-.026,.196,.075,.074,(a+i)%3?0xbab8a8:0xafa691);
    strip(v,u,.196,.205,.074,.037,0x807668);
    if(a===3&&i%2)for(let s=0;s<4;s++){
      strip(v+s*.058,v+s*.058+.015,.17,.416,.08,.068,0x7d766a);
    }
  }
}
export function drainage(k,p,q,i,island,land){
  verge(k,p,q,1,-1,i,land);
  if(island)verge(k,p,q,2,1,i,land);
}
