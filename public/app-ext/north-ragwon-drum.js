import {pebble,view,clad} from './north-ragwon-paint.js';
const {cos,sin,sqrt,PI}=Math;
const R=14.38,end=R*cos(PI*.25);
const pearl=0xe7e3dd,joint=0x9c9e9d;

// The straight, glazed entrance cuts across the drum. Above it the
// fascia carries on round and the last roof panels are translucent.
export function* drum(k,block){
  const polar=(i,h,r=R)=>[r*sin(i*PI/20),h,r*cos(i*PI/20)];
  for(let i=0;i<40;i++){
    const j=i+1;
    function band(y,h,r,c,print){
      k.face(polar(i,y,r),polar(j,y,r),polar(j,h,r),polar(i,h,r),c,print,.93);
    }
    band(7.76,8.886,R+.176,pearl,clad);
    band(8.886,8.98,R+.213,joint);
    band(8.521,8.98,R-.178,0xc5bfae);
    k.face(polar(i,8.98,R+.213),polar(j,8.98,R+.213),polar(j,8.98,R-.178),polar(i,8.98,R-.178),pearl);
    const skylight=i<5||i>=35;
    const base=x=>[R*sin(x*PI/20),8.526,end];
    if(skylight){
      const underside=t=>[R*sin(t*PI/20),7.76,end];
      const e=underside(i),f=underside(j);
      k.face(polar(i,7.76,R+.176),polar(j,7.76,R+.176),polar(j,7.76,R-.556),polar(i,7.76,R-.556),pearl);
      k.face(e,f,[0,7.76,0],null,0xbdbec0);
      band(7.76,8.56,R-.556,0xc7ccc6);
      const a=polar(i,8.526),b=polar(j,8.526);
      k.face(a,b,i===4?base(i):base(j),i===4||i===35?null:base(i),i%2?0x72b5b5:0x86c6c2);
      if(i!==4){
        const p=base(j),n=b[2]-p[2];
        k.box(b[0],8.203,p[2]+n/2,.167,.781,n,pearl);
        if(i!==3&&i!==35){
          const x=(a[0]+b[0])*.5,h=(a[2]+b[2])*.5-end;
          k.box(x,8.073,end+h/2,.142,.537,h,pearl);
        }
      }
      k.face(base(i),base(j),[0,8.526,0],null,0xe4ddc9,pebble);
    }else{
      k.face(polar(i,7.76,R+.176),polar(j,7.76,R+.176),[0,7.76,0],null,0xbdbec0);
      k.face(polar(i,8.526),polar(j,8.526),[0,8.526,0],null,0xe4ddc9,pebble);
      band(-1.573,.394,R,0x9a958d,pebble);
      band(.394,7.76,R,pearl,clad);
      for(let a=1;a<5;a++)band(1.55*a,1.55*a+.046,R+.024,joint);
      if(i%3===2)for(const y of [1.121,4.843])band(y,y+1.846,R+.041,pearl,view);
      const [x,,z]=polar(i+.5,0,R-.143);
      block(x,-.163,z,2.279,.363,8.229,-(i+.5)*9);
    }
    if(i%5===4)yield;
  }
  k.box(0,8.931,-1.23,10.334,.849,4.612,0xb6b7bc);
  k.box(0,9.391,-1.23,10.518,.189,4.829,0x898c90);
  k.box(-4.212,9.529,-2.189,2.093,1.915,2.588,0xdbdae1);
  k.box(-4.212,10.578,-2.189,2.217,.184,2.738,0x838688);
  for(const s of [-1,1])for(let j=0;j<4;j++){
    const x=(j+.58)*2.28*s;
    k.barrel(x,-5.315,[[8.497,.174,0x75757a],[8.873,.185],[8.932,.405,0xa6a9aa],[9.021,.392]],6);
  }
}
