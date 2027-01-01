import {axles} from './north-sokhyon-wheels.js';
import {paint,hot,trim,deep,ink,rubber,pearl,flag} from './north-sokhyon-paint.js';

export const doors=[-4.57,-.861,4.564];
const {PI,sin,cos}=Math;
const arch=.641;

export function skirts(k){
  // Panels run up to the wheel cutouts. Each tyre has a dark
  // well, a rolled lip and the shadow of the liner behind it.
  k.box(.012,.704,0,10.496,.408,1.644,deep);
  k.box(-.11,.962,0,10.48,.098,2.363,ink);
  for(const f of [-1,1]){
    const z=f*1.246;
    for(const x of axles){
      const foot=.492;
      const archPoint=(a,r,u)=>[x+cos(a)*r,foot+sin(a)*r,u*f];
      for(let i=0;i<12;i++){
        const a=i*PI/12,b=(i+1)*PI/12;
        const A=(r,u)=>archPoint(a,r,u),B=(r,u)=>archPoint(b,r,u);
        const p=A(arch,1.242),q=B(arch,1.242);
        k.face(p,q,[q[0],1.259,z],[p[0],1.259,z],paint);
        k.face(A(.568,1.234),B(.568,1.234),q,p,pearl);
        k.face(A(.566,.755),B(.566,.755),B(.568,1.234),A(.568,1.234),rubber);
      }
      k.box(x,.346,.783*f,1.294,.219,.056,deep);
      k.box(x-.579,.362,z*.881,.041,.419,.286,rubber);
      for(const d of [-1,1])k.box(x+d*.605,.387,z,.073,.214,.026,pearl);
    }
    const panel=(l,r)=>{
      const w=r-l;
      if(w<.005)return;
      const x=(r+l)/2;
      k.box(x,.469,f*1.205,w,.422,.078,hot);
      k.box(x,.972,f*1.205,w,.588,.078,paint);
      k.box(x,.306,f*1.206,w,.027,.089,trim);
      if(w>.22){
        k.box(l+.016,.492,z,.014,.357,.006,trim);
        k.box(l+.082,.326,z,.084,.044,.012,0xf3a430);
      }
      if(w>.72)k.box(x,.604,z,.116,.036,.013,deep);
    };
    let a=-5.319;
    for(const [b,n] of (f>0?[[doors[0],.609],[axles[0],arch],[doors[1],.649],
      [axles[1],arch],[doors[2],.55]]:[[axles[0],arch],[axles[1],arch]])){
      if(b-n-a>2.128){
        const w=(b-n-a)/3;
        for(let j=0;j<3;j++)panel(a+j*w,a+(j+1)*w);
      }else panel(a,b-n);
      a=b+n;
    }
    panel(a,5.177);
    // The curbside bands end at each door jamb.
    const belt=(l,r)=>{
      const x=(l+r)/2,w=r-l;
      k.box(x,1.331,f*1.207,w,.151,.079,hot);
      k.box(x,1.47,f*1.207,w,.132,.079,paint);
      k.box(x,1.557,f*1.206,w,.066,.074,deep);
    };
    if(f>0){
      belt(-5.32,-5.178);
      belt(-3.962,-1.507);
      belt(-.215,4.015);
      belt(5.113,5.182);
    }else belt(-5.32,5.182);
    const h=f===1?1.247:-1.247;
    k.front(-2.894,1.333,h,.248,.141,0xffffff,f>0?flag:[287,5,-85,52]);
  }
}
