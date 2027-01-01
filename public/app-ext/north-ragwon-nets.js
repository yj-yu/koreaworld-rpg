import {rod} from './north-moorings.js';

const rope=0x2e3735,cord=0x636556,edge=0x45534d;
const {cos,sin,PI}=Math;

export function* lantern(k){
  // The grip on the head ring is the moving origin shared by both
  // wrists. Leave space between shelves, with the fine twine in relief.
  const n=10,r=.232;
  function p(i,j,delta=0){
    const t=2*PI*i/n;
    return [r*cos(t),-.314*j+delta,r*sin(t)];
  }
  for(let j=0;j<5;j++){
    for(let i=0;i<n;i++){
      const a=p(i,j),b=p(i+1,j);
      k.face(a,b,p(i+1,j,.027),p(i,j,.027),j?edge:0x9d7736);
      if(j){
        k.face(b,a,[0,a[1]-.047,0],null,0x46504a);
        k.face(a,p(i+.131,j),p(i+.121,j-1),p(i,j-1),cord);
        for(const d of [1,-1]){
          k.face(a,p(i+.058,j),p(i+.06+d,j-1),p(i+d,j-1),rope);
        }
      }else rod(k,a,b,.014,rope);
    }
    if(j){
      // A few overlapping shells above the base of the rack.
      for(let s=0;s<5;s++){
        const a=j*1.198+s*PI*.4,y=-j*.314+.034+.032*sin(a*2);
        const x=.111*cos(a),z=.111*sin(a);
        const c=s%3?0x835e45:0xc48b61;
        for(let i=0;i<6;i++){
          const q=t=>[x+.117*cos(t*PI/3),y+.02*sin(a+t),z+.106*sin(t*PI/3)];
          k.face(q(i),q(i+1),[x,y+.044,z],null,c);
        }
      }
    }
    yield;
  }
  for(const s of [-1,1]){
    rod(k,[s*.182,0,-.113],[s*.182,0,.113],.019,0xc39356);
    rod(k,[s*.182,0,0],[s*.082,-.076,0],.009,rope);
  }
}

export function float(k){
  k.barrel(0,0,[[-.163,.077,0x242727],[-.121,.142,0x232323],
    [-.03,.173,0x383c39],[.07,.158,0x434541],[.148,.096,0x474843],[.156,.038]],8);
  k.box(0,.166,0,.087,.047,.066,0x1e272a);
}
