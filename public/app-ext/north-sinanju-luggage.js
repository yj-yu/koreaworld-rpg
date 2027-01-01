// Two roadsters and small platform handcarts. The frame of the empty
// cart is visible at the bottom of the photograph of the east wall.
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {frame} from './north-kimchaek-kit.js';

const {PI,sin,cos}=Math;
const sides=[-1,1],tau=2*PI;
const rubber=0x202427,metal=0x838d87,dull=0x4c5250;
const rim=0xb5bab2,spoke=0x949990,rust=0x825a42;

function wheel(k,x,z,r,tyre,n){
  const w=tyre*.475;
  function p(i,d,h){
    const a=i*tau/n;
    return [x+d*cos(a),r+d*sin(a),z+h];
  }
  for(let i=0;i<n;i++){
    const q=i+1,t=r-tyre;
    k.face(p(i,r,-w),p(q,r,-w),p(q,r,w),p(i,r,w),rubber);
    k.face(p(i,t,w),p(q,t,w),p(q,t,-w),p(i,t,-w),dull);
    for(const a of sides){
      const j=a>0?i:q,l=a>0?q:i;
      k.face(p(j,t+.009,w*a),p(j,r,w*a),p(l,r,w*a),p(l,t+.009,w*a),rubber);
      k.face(p(j,t,w*a),p(j,t+.01,w*a),p(l,t+.01,w*a),p(l,t,w*a),rim);
    }
    const s=i%2===0?1:-1,j=i+1.69*s;
    k.face(p(j-.233,.029,s*w*2),p(i-.019,t,0),p(i+.019,t,0),p(j+.233,.029,s*w*2),spoke);
  }
  // The paired flanges take the spoke ends on opposite sides.
  rod(k,[x,r,z-.076],[x,r,z+.076],.021,dull);
  for(let i=0;i<8;i++){
    const hub=(l,h)=>p(l*n/8,.039,h);
    k.face(hub(i,-.06),hub(i+1,-.06),hub(i+1,.06),hub(i,.06),dull);
    for(const s of sides){
      const v=s*.06;
      k.face([x,r,z+v],hub(i+(s<0?1:0),v),hub(i+(s>0?1:0),v),null,metal);
    }
  }
  rod(k,p(2,r-tyre-.027,0),p(2,r-tyre,0),.005,metal);
}

function* roadster(k,color,basket){
  const r=.351;
  const front=[.529,r,0],rear=[-.523,r,0],pedal=[-.118,.303,0];
  wheel(k,front[0],0,r,.026,20);
  wheel(k,rear[0],0,r,.026,20);
  for(const [x,a,b]of [[.529,.981,2.43],[-.523,.638,2.931]]){
    const p=(i,z)=>[x+.373*cos(i),r+.373*sin(i),z];
    for(let i=0;i<9;i++){
      const l=a+(b-a)*i/9,h=a+(b-a)*(i+1)/9;
      k.face(p(l,-.026),p(h,-.026),p(h,.026),p(l,.026),metal);
    }
    for(const d of sides)rod(k,[x,r,.046*d],p(x>0?b:a,.021*d),.005,dull);
  }
  const head=[.375,.849,0],fork=[.423,.673,0],seat=[-.257,.818,0];
  for(const [a,b]of [[seat,pedal],[pedal,fork],[head,fork],[seat,basket?fork:head]])
    rod(k,a,b,.017,color);
  for(const s of sides){
    const a=[rear[0],r,.057*s],b=[front[0],r,.048*s];
    rod(k,a,seat,.012,color);rod(k,a,pedal,.011,color);
    rod(k,b,fork,.013,color);
    rod(k,a,[-.652,.759,.081*s],.008,dull);
    rod(k,a,[-.445,.759,.081*s],.008,dull);
    rod(k,[-.731,.759,.081*s],[-.342,.759,.081*s],.012,metal);
    const j=[-.118+.09*s,.303+.109*s,.104*s];
    rod(k,pedal,j,.014,metal);
    k.box(j[0],j[1],.135*s,.074,.024,.108,rubber);
  }
  for(let i=0;i<4;i++)rod(k,[-.711+i*.117,.759,-.081],[-.711+i*.117,.759,.081],.009,dull);
  k.box(-.739,.669,0,.031,.048,.036,0xb64136);
  rod(k,seat,[-.278,.933,0],.016,metal);
  rings(k,[
    [-.269,.898,0,.116,.055],[-.265,.917,0,.122,.087,rubber],
    [-.273,.954,0,.106,.088,0x453326],[-.287,.961,0,.08,.059,0x594030]
  ],8);
  k.box(-.182,.929,0,.125,.042,.071,0x422e24);
  for(const t of [-.053,.051])rod(k,[-.123,.303+t,.052],[-.53,r+t*.48,.053],.008,dull);
  const ring=(i,r)=>[-.118+r*cos(i*tau/16),.303+r*sin(i*tau/16),.056];
  for(let i=0;i<16;i++){
    k.face(ring(i,.053),ring(i,.081),ring(i+1,.081),ring(i+1,.053),metal);
    if(i%4===0)rod(k,[-.118,.303,.056],ring(i,.061),.008,dull);
  }
  const bar=[.349,1.026,0];
  rod(k,head,bar,.017,metal);
  for(const s of sides){
    const j=[.318,1.051,.212*s];
    rod(k,bar,j,.012,rim);
    rod(k,j,[.192,1.038,.242*s],.018,rubber);
    rod(k,[.211,1.016,.241*s],[.322,.998,.188*s],.007,metal);
  }
  rod(k,[-.363,.357,-.056],[-.448,.005,-.185],.012,dull);
  yield;
  if(!basket)return;
  // Folded steel basket with a small headlamp below.
  k.box(.565,.85,0,.284,.027,.367,dull);
  for(const s of sides){
    const a=.565+.126*s,b=.565+.168*s;
    for(const l of sides){
      rod(k,[a,.85,.16*l],[b,1.081,.2*l],.007,dull);
      rod(k,[a,.85,.16*l],fork,.006,metal);
    }
    for(let j=-2;j<=2;j++){
      rod(k,[a,.852,j*.051],[b,1.08,j*.062],.004,dull);
      rod(k,[.565+.043*j,.852,s*.16],[.565+.054*j,1.08,s*.2],.004,dull);
    }
    for(const y of [.5,1]){
      const h=.85+.231*y,d=.16+y*.04,u=.126+.042*y;
      rod(k,[.565+s*u,h,-d],[.565+s*u,h,d],.007,dull);
      rod(k,[.565-u,h,d*s],[.565+u,h,d*s],.007,dull);
    }
  }
  k.box(.704,.791,0,.092,.071,.089,metal);
  k.box(.751,.791,0,.013,.056,.066,0xf0e8c5);
}

function cart(k,full){
  const paint=full?0x445d55:0x4a5654;
  const axle=[-.075,.319];
  for(const s of sides)wheel(k,axle[0],s*.504,axle[1],.054,16);
  rod(k,[-.075,.319,-.538],[-.075,.319,.538],.039,dull);
  for(let i=-2;i<=2;i++)k.box(0,.49,.163*i,1.362,.069,.154,i%2?0xa6865e:0x937452);
  for(const s of sides){
    const z=.417*s;
    k.box(.012,.42,z,1.422,.099,.061,paint);
    for(const y of [.557,.812]){
      k.box(.012,y,z,1.411,.041,.043,paint);
      k.box(.696*s,y,0,.039,.041,.846,paint);
    }
    for(let i=-2;i<=2;i++){
      k.box(.35*i,.679,z,.028,.281,.036,paint);
      if(s===1&&i!==0)k.box(.351*i,.484,z+.028,.072,.025,.019,rust);
    }
    rod(k,[.629,.424,z],[1.56,.661,z*.694],.026,paint);
    rod(k,[1.56,.661,z*.694],[1.826,.707,z*.694],.031,rubber);
    k.box(-.085,.371,z,.278,.093,.063,dull);
    rod(k,[-.638,.426,z],[-.688,.01,z],.021,paint);
  }
  if(!full)return;
  for(const [i,x] of [-.398,.198].entries()){
    const t=i?.509:.345,h=.526+t/2;
    k.box(x,h,0,.568,t,.666,i?0xb19b70:0xc3a87e);
    for(const s of sides){
      k.box(x+s*.157,h,0,.023,t+.009,.678,0xcac0a5);
      k.box(x,h,.194*s,.576,t+.016,.022,0x947340);
    }
    k.box(x,h,.34,.161,.111,.012,0xe5dac1);
    for(const z of sides)k.box(x,2*h-.526+.012,.204*z,.516,.015,.037,0xb0926b);
    for(let i=-1;i<=1;i++)k.box(x,h+.023*i,.347,.124,.007,.004,0x4b4737);
  }
}

export function* luggage({kit,ground,block}){
  for(const [i,[u,v,a]] of [[-13.61,5.68,4],[10.11,5.674,162]].entries()){
    const y=ground(u,v);
    yield* roadster(frame(kit,[u,y,v],a),i?0x374752:0x394f46,!i);
    block(u,v,1.019,.26,y,y+1.099,a);
    yield;
  }
  for(const [u,v,a,full]of [[-8.813,6.628,3,true],[20.937,10.557,163,false]]){
    const y=ground(u,v)+(v>8?.027:0);
    cart(frame(kit,[u,y,v],a),full);
    block(u+.51*cos(a*PI/180),v+.51*sin(a*PI/180),1.281,.583,y,y+(full?1.043:.847),a);
    yield;
  }
}
