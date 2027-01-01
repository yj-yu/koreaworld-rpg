// North Hamgyong and Rason. In the local axes of the main building
// positive Z points into the forecourt. All dimensions are in metres.
import { PI, DEG, TAU, sin, cos, min, max, abs, tint, TEX } from './model-kit.mjs';
import { templeCraft } from './temples.mjs';

const sides=[-1,1],white=0xeeeae4,grey=0xb6b1a7,ink=TEX.station;
const crimson=0x983e32,green=0x34695b,slate=0x636363;
function patch(x,y,w,h){
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const lattice=patch(3,3,57,85),lotus=patch(65,3,120,32),leaf=patch(193,4,59,82);
const sky=patch(3,175,250,78),stone=patch(162,133,90,37);
function panel(m,x,z,w,y,t,uv,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,ink,uv);
}
function pavement(m,x,z,w,d,y,c,spacing=0){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
  m.face([a,y,r],[b,y,r],[b,y,l],[a,y,l],c);
  if(!m.near||!spacing)return;
  for(let v=a+spacing;v<b;v+=spacing)
    m.face([v-.02,y+.016,r],[v+.02,y+.016,r],[v+.02,y+.016,l],[v-.02,y+.016,l],tint(c,.84));
  for(let v=l+spacing;v<r;v+=spacing)
    m.face([a,y+.016,v+.02],[b,y+.016,v+.02],[b,y+.016,v-.02],[a,y+.016,v-.02],tint(c,.83));
}
function deck(m,x,z,w,d,y,c){
  m.box(x,z,w,d,-.6,y-.068,grey,TEX.stone,1.14,.38);
  m.box(x,z,w+.03,d+.03,y-.068,y,c);
  m.tread(x,z,w,d,y);
}
// The lower nosing bridges the graded ground and the bottom step.
function steps(m,x,z,width,n,h,run=.43,dir=1){
  for(let i=0;i<n;i++){
    const y=h*(n-i-1)/n,v=z+dir*run*(i+.5);
    m.box(x,v,width,run,-.45,y,i%2?grey:0xc0b9ad,TEX.stone,1.07,.36);
    m.tread(x,v,width,run,y);
    if(m.near)m.box(x,v+dir*run*.398,width,.08,y-.08,y+.013,0xd8d4c9);
  }
}
function shrub(m,x,z,y,r,c=0x486840){
  if(!m.near)return m.ring(x,z,r,r,y-.16,r*.53,r*.49,y+1.18*r,c,6);
  m.ring(x,z,r*.67,r*.65,y-.16,r,r*.92,y+.48*r,tint(c,.79),9,null);
  m.ring(x,z,r,r*.92,y+.48*r,r*.48,r*.43,y+1.21*r,c,9,tint(c,1.25));
  if(r>.57)m.rect(x,z,r*1.41,r*1.41,y+1.13*r);
}

// At Kaesim the ivory leaves have diagonal muntins, two low carved panels
// and one continuous frame around the four leaves in the centre bay.
const plum=0x683333;
function hallDoors(m,x,z,w,y,leaves){
  const l=x-w/2,r=x+w/2,t=y+2.62,b=y+.698;
  if(!m.near){
    for(let i=0;i<leaves/2;i++)panel(m,l+(2*i+1)*w/leaves,z,2*w/leaves,y,t,lattice,0xe6d5ba);
    return;
  }
  m.box(x,z-.084,w+.29,.118,y-.05,t+.14,0x261f19);
  m.box(x,z-.017,w+.165,.109,y-.02,t+.08,0x3a4843);
  for(const X of [l-.104,r+.104])m.box(X,z+.052,.059,.092,y-.023,t+.121,0xbc875b);
  for(const h of [y,t])m.box(x,z+.079,w+.095,.116,h-.04,h+.044,0xc9c1a5);
  m.box(x,z+.06,w+.292,.14,t+.073,t+.141,0xbb835a);
  const step=w/leaves;
  for(let j=0;j<=leaves;j++){
    const X=l+j*step;
    m.box(X,z+.08,.077,.12,y+.03,t-.03,0xe2dcc9);
    if(j===leaves)break;
    const centre=X+step/2;
    for(let i=0;i<2;i++){
      const low=y+.069+i*.301;
      panel(m,centre,z+.053,step-.101,low,low+.254,patch(66,4,48,29),0x9d896c);
      m.box(centre,z+.094,step-.06,.097,low+.246,low+.304,0xcfc6ae);
    }
    // Bars end at the rebate rather than crossing the leaf stiles. Alternate
    // the weaving depth by one unit of the packed mesh's 2 cm grid.
    const a=X+.025,u=step-.05,v=t-b-.036;
    for(const side of sides){
      const Z=z+(side<0?.071:.095);
      for(let d=.056;d<u+v-.05;d+=.117){
        const left=max(0,d-v),right=min(u,d);
        if(right-left<.057)continue;
        const p=(q,h)=>[a+(side>0?q:u-q),b+d-q+h,Z];
        m.face(p(left,0),p(right,0),p(right,.024),p(left,.024),side>0?0xb0b09a:0xc1c5ae);
      }
    }
    const X1=X+(j%2?.086:step-.086);
    m.box(X1,z+.148,.067,.058,y+1.16,y+1.295,0x45382e);
    for(const k of [0,1]){
      const u=X+(j%2?step-.088:.088),h=y+.923+k*1.023;
      m.box(u,z+.149,.108,.042,h,h+.058,0x635342);
    }
  }
}

// The two side bays carry two intermediate brackets each. The wider centre
// bay has three. All dimensions here are estimates from the courtyard view.
function hallFrieze(m,xs,z,y){
  for(let i=1;i<xs.length;i++){
    const a=xs[i-1],b=xs[i],n=i===2?4:3,u=(b-a)/n;
    for(let j=0;j<n;j++){
      const x=a+(j+.5)*u;
      panel(m,x,z+.232,u-.03,y,y+.321,lotus,0xc1a489);
      panel(m,x,z+.235,u-.055,y+.396,y+.84,leaf,0x937452);
      if(!j)continue;
      const X=a+j*u;
      for(let k=0;k<3;k++){
        const w=.296+.182*k,h=y+.322+.198*k;
        m.box(X,z+.374,w,.224,h,h+.172,k%2?0x78503b:0x4e5442);
        m.beam([X,h+.048,z+.26],[X,h+.187,z+.704+.159*k],.159,0x724331);
        panel(m,X,z+.743+.159*k,.159,h+.107,h+.276,patch(199,6,24,23),0xdfb990);
      }
      for(const s of sides){
        m.beam([X,y+.473,z+.447],[X+s*.408,y+.851,z+.574],.102,0xad8356);
        m.box(X+s*.27,z+.576,.132,.492,y+.766,y+.947,0x5f553b);
      }
    }
  }
  for(const t of [y-.042,y+.319,y+.895]){
    m.box(0,z+.207,12.56,.21,t,t+.066,0x945e3e);
  }
}

// Courses meet the hip at progressively shorter lengths. Interpolate
// the same six segments and fold as the shared paljak roof.
function frontTiles(m,w,d,y,h){
  const inset=min(w*.245,d*.25);
  const point=(x,v)=>{
    const t=abs(x)*3/(w/2-inset*min(1,v/.49)),i=min(2,Math.floor(t));
    const a=((i+1-t)*i**4+(t-i)*(i+1)**4)/81;
    return [x,y+h*(v*(.58+.42*v)+(.22-.113*v)*a),d/2*(1-v)];
  };
  const ridge=w/2-inset;
  for(let i=0;i<48;i++){
    const x=w*((i+.5)/48-.5),a=point(x,0),X=x*.916;
    const t=min(1,(w/2-abs(x))/(inset-abs(x-X)));
    const b=point(x+(X-x)*t,.49*t);
    const joints=[[a,b]];
    if(abs(X)<ridge-.1)joints.push([b,point(X,1)]);
    for(const [u,v] of joints){
      const left=([x,y,z])=>[x-.067,y+.026,z];
      const cap=([x,y,z])=>[x,y+.099,z];
      const right=([x,y,z])=>[x+.067,y+.026,z];
      m.face(left(u),left(v),cap(v),cap(u),0x878575);
      m.face(cap(u),cap(v),right(v),right(u),0x9a9986);
    }
    const [,top,z]=a;
    m.beam([x,top-.104,z-.225],[x,top-.144,z+.105],.149,0x565748,6);
    panel(m,x,z+.121,.151,top-.218,top-.078,patch(199,6,24,23),0xd4c294);
    m.beam([x*.716,y-.827,z*.685],[x,top-.328,z],.117,0x684631);
    panel(m,x,z+.022,.122,top-.402,top-.282,patch(65,3,24,29),0xc59672);
  }
}
// The small white hall next to Daeungjeon has a single peaked roof.
function smallRoof(m,w,d,y,h){
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    const W=(k%2?d:w)/2,D=(k%2?w:d)/2,n=m.near?8:4;
    const e=u=>[W*u,y+.263*u**4,D],b=u=>[W*u*.46,y+h*.36+.12*u*u,D*.46],tip=[0,y+h,0];
    for(let j=0;j<n;j++){
      const u=2*j/n-1,v=2*(j+1)/n-1,a=e(u),c=e(v);
      if(!m.near){m.tri(a,c,tip,slate,TEX.tile);continue;}
      m.face(a,c,b(v),b(u),slate,TEX.tile);
      m.tri(b(u),b(v),tip,0x74756f,TEX.tile);
      const lower=([x,y,z])=>[x,y-.167,z];
      m.face(lower(a),lower(c),c,a,0x46443b);
      m.face([u*W*.5,y-.49,D*.46],[v*W*.5,y-.49,D*.46],lower(c),lower(a),0x63523a);
      m.beam([u*W*.5,y-.538,D*.46],lower(a),.088,0xa99b7a);
    }
    if(m.near){
      m.beam(e(1),b(1),.16,0x8a8a78);
      m.beam(b(1),tip,.142,0x838675);
    }
  });
  if(m.near)m.ring(0,0,.21,.21,y+h-.07,.11,.11,y+h+.185,0x524d40,8);
}
function eaves(m,w,d,y,h,c,principal=false){
  templeCraft.roof(m,w,d,y,h,{color:c});
  if(!m.near)return;
  for(const s of sides){
    const n=principal&&s>0?0:Math.round(w/(s<0 ? .7 : h>2.5 ? .42 : .59));
    for(let i=0;i<n;i++){
      const v=(i+.5)*2/n-1,x=v*w/2,t=y+h*.22*v**4;
      m.beam([x*.78,y-.71,s*d*.365],[x,t-.28,s*d*.5],.101,0xcab996);
      m.beam([x,t-.24,s*d*.478],[x,t-.24,s*(d*.5+.07)],.115,tint(c,.84),6);
    }
    for(const k of sides){
      const t=y+h*.22,u=w*.5*k,v=d*.5*s;
      m.disc(u,v,.095,t-.19,t+.23,0x5b534b,6);
      m.disc(u,v,.135,t+.2,t+.27,0xb59e72,6);
    }
    const a=w*.5-min(w*.245,d*.25);
    m.box(s*a,0,.17,.27,y+h*1.095,y+h*1.085+.28,0x4c5055);
    m.beam([s*(a-.35),y+h*1.08,0],[s*(a+.095),y+h*1.1+.25,0],.118,0x6f716b);
  }
  if(principal)frontTiles(m,w,d,y,h);
}
function bracket(m,x,z,y,s){
  m.box(x,z,.6,.52,y,y+.24,crimson);
  m.box(x,z,.94,.48,y+.22,y+.41,green);
  if(s<0&&y<3.7)return;
  for(let j=0;j<3;j++){
    const w=.81+.35*j,t=y+.38+.181*j;
    m.box(x,z+s*(.22+.1*j),.217,.93+.26*j,t,t+.17,j%2?0x844033:0x45816f);
    m.box(x,z+s*.14,w,.36,t+.045,t+.14,0xcc9766);
    for(const k of sides)m.box(x+k*(w*.5-.12),z+s*.28,.175,.48,t+.02,t+.2,green);
  }
  panel(m,x,z+s*1.17,.192,y+.48,y+.898,leaf);
}
function colonnade(m,W,D,floor,eave,xs,principal=false){
  const upper=eave-.94,post=principal?plum:0x873f33;
  m.box(0,0,W+.51,D+.52,upper+.35,eave-.24,0x6c5742);
  for(const s of sides){
    const z=s*D*.5;
    m.box(0,z,W+.51,.38,upper-.11,upper+.52,green);
    m.box(0,z,W+.36,.47,upper+.39,upper+.58,crimson);
    if(m.near&&principal&&s>0)hallFrieze(m,xs,z,upper-.714);
    else if(m.near)for(let i=1;i<xs.length;i++){
      const a=xs[i-1],b=xs[i];
      panel(m,(a+b)/2,z+s*.224,b-a,upper+.02,upper+.41,lotus);
    }
    m.box(s*W*.5,0,.38,D+.35,upper-.14,upper+.46,green);
    for(const x of xs){
      if(!m.near){
        for(const k of sides)m.face([x-.199,floor,z-k*.2],[x+.199,floor,z+k*.2],
          [x+.199,upper,z+k*.2],[x-.199,upper,z-k*.2],post);
        continue;
      }
      m.disc(x,z,.296,floor,floor+.18,0xa19786,6);
      m.ring(x,z,.217,.217,floor+.18,.192,.192,upper-.11,post,8);
      m.disc(x,z,.23,upper-.44,upper-.14,principal?0x655444:green,6);
      bracket(m,x,z,upper-.26,s);
    }
  }
}

function sanctuary(m,width,depth,top,shaft,rise,bays,principal=false){
  const W=width-2.51,D=depth-2.85,wall=top+shaft,eave=wall+1.27;
  const xs=bays===3?[-W/2,-W*.191,W*.191,W/2]:Array.from({length:bays+1},(_,i)=>W*(i/bays-.5));
  deck(m,0,0,width-.52,depth-.28,top,0xb6ac9b);
  steps(m,0,(depth-.28)/2,principal?3.36:2.38,Math.round(top/.17),top);
  // Keep a continuous passage between each outer post and the recessed
  // doors. The stairs still end at the same point on the stone platform.
  const porch=principal?0:bays===1?.55:1.42,front=D/2-porch;
  m.box(0,-porch/2,W-.19,D-.29-porch,top,wall+.74,principal?0x502b29:0xdad3be);
  m.rect(0,-porch/2,W+.21,D+.04-porch,eave);
  colonnade(m,W,D,top,eave,xs,principal);
  if(porch){
    for(const x of xs)m.rect(x,D/2,.46,.46,eave);
    if(m.near){
      pavement(m,0,front+porch*.54,W,porch+.21,top+.024,0x886646);
      for(let z=.21;z<porch;z+=.204){
        pavement(m,0,front+z,W,.032,top+.044,0x4b372a);
      }
      m.box(0,front,W,.127,top+.098,top+.225,0x663626);
      for(const x of xs)m.box(x,front,.148,.159,top+.081,wall+.373,0x773627);
    }
  }
  for(let i=1;i<xs.length;i++){
    const w=xs[i]-xs[i-1],x=(xs[i-1]+xs[i])/2;
    if(principal)hallDoors(m,x,D/2-.036,w*(i===2?.743:.54),top+.095,i===2?4:2);
    else{
      const b=w*.64;
      panel(m,x,front+.009,b,top+.16,wall-.21,lattice,0xb3b897);
      if(m.near){
        for(const k of sides)m.box(x+k*b*.5,front+.05,.098,.12,top+.105,wall-.16,0x6c5941);
        m.box(x,front+.062,b+.18,.13,top+.077,top+.18,0xb3a68e);
        m.box(x,front+.047,b+.22,.11,wall-.26,wall-.13,0x75553f);
        m.box(x,front+.107,.137,.108,top+.93,top+1.04,0x795937);
      }
    }
    if(m.near){
      m.box(x,-D/2,w-.33,.14,top+.09,top+.25,crimson);
      panel(m,x,-D/2-.082,w*.53,top+1.11,wall-.3,lattice,0xaaa58d);
    }
  }
  for(const s of sides){
    if(!m.near)continue;
    for(let k=0;k<3;k++)m.box(s*W*.49,-porch/2,.19,D-porch,top+.14+k*shaft*.42,top+.27+k*shaft*.42,principal?plum:crimson);
    m.box(s*W*.49,0,.17,.18,top,wall,principal?plum:crimson);
    if(porch&&bays>1)m.frame(s*(W/2+.036),-.726,-s*PI/2,()=>{
      m.box(0,.026,1.021,.09,top+.651,top+1.695,0x5b3f2b);
      panel(m,0,.09,.899,top+.744,top+1.609,lattice,0xb4ba98);
    });
  }
  if(principal){
    m.box(0,D/2+1.163,1.88,.153,wall-.066,wall+.683,0x713c2a);
    panel(m,0,D/2+1.26,1.835,wall-.036,wall+.651,patch(65,38,121,47));
    if(m.near)for(const k of sides)m.box(k*.637,D/2+.786,.126,.837,wall+.39,wall+.71,0x59432a);
  }
  if(bays===1)smallRoof(m,width+.48,depth+.63,eave,rise);
  else eaves(m,width+.48,depth+.63,eave,rise,principal?0x817e72:slate,principal);
}
function courtRail(m,x,z,w){
  m.box(x,z,w,.18,.81,.97,0x803c30);
  m.box(x,z,w,.18,1.39,1.49,crimson);
  m.rect(x,z,w,.15,1.46);
  if(!m.near)return;
  const n=Math.ceil(w/.45);
  for(let i=0;i<=n;i++)m.box(x+w*(i/n-.5),z,.095,.103,.92,1.41,i%4?0xd7c6ad:crimson);
}
function courtPavilion(m){
  const floor=.68;
  deck(m,0,0,17.12,8.84,floor,0xb99c75);
  pavement(m,0,0,16.89,8.65,floor+.019,0xa77e54,.87);
  colonnade(m,15.22,7.37,floor,5.25,[-7.61,-2.81,2.81,7.61]);
  for(const s of sides){
    steps(m,0,s*4.42,4.71,4,floor,.41,s);
    for(const k of sides)courtRail(m,k*5.29,s*4.07,5.44);
    m.frame(s*8.01,0,PI/2,()=>courtRail(m,0,0,8.08));
    for(let i=-4;i<=4;i++)m.box(i*1.88,s*1.86,.165,3.8,4.26,4.59,0x81513d);
  }
  m.rect(0,0,18.01,9.39,8.49,4.07);
  for(const x of [-7.61,-2.81,2.81,7.61])for(const s of sides)m.rect(x,s*3.68,.49,.49,4.69);
  eaves(m,20.21,11.91,5.25,2.81,0x67655b);
}
function hallBank(m,s){
  const l=1.849*s,r=7.43*s;
  const rim=(t,v)=>[l+(r-l)*t,.687-.739*v+(v===1?.018*sin(t*17):0),4.144+2.33*v];
  const n=m.near?9:1;
  for(let i=0;i<n;i++){
    const t=i/n,u=(i+1)/n;
    m.face(rim(t,0),rim(u,0),rim(u,1),rim(t,1),tint(0x759046,1+.048*cos(i*5+s)));
    if(m.near){
      const x=l+(r-l)*(t+u)*.5;
      m.box(x,6.48,abs(r-l)/n-.021,.129,-.18,.056+.019*sin(i*3),i%2?0xb3a68c:0xc7b899);
    }
  }
  for(const x of [l,r])m.tri([x,-.2,4.144],[x,.687,4.144],[x,-.05,6.474],0x6b713d);
  m.rect((l+r)/2,5.309,abs(r-l),2.33,.694);
  const u=6.29*s;
  if(!m.near){
    m.beam([u,.323,4.794],[u,1.45,4.823],.122,0x65503a);
    m.foliage(()=>m.ring(u,4.87,.86,.72,.774,.384,.335,1.588,0x5b763c,5));
    return;
  }
  const x=1.772*s;
  m.beam([x,1.059,4.146],[x,.056,6.754],.194,0xc3b599);
  m.box(x,6.741,.21,.228,-.147,.261,0xc9c1a9);
  m.rect(x,5.425,.21,2.77,1.13);
  // The shrubs sit at the ends of the turf bank, leaving the raised lawn open.
  for(let i=-1;i<=1;i++)m.beam([u,.431,4.792],[u+.36*i,1.213,4.78+.14*i],.083,0x65503a);
  m.foliage(()=>{
    for(let j=0;j<8;j++){
      const a=j*2.391+s,t=j?1.061+.188*sin(a*1.52):1.469;
      const X=u+(j?.482:0)*cos(a),Z=4.884+(j?.415:0)*sin(a);
      const c=tint(0x59723d,.938+.147*cos(a));
      m.ring(X,Z,.26,.22,t-.361,.44,.385,t,tint(c,.814),5,null,a);
      m.ring(X,Z,.44,.385,t,.221,.204,t+.28,c,5,tint(c,1.19),a);
    }
  });
}
function courtNotice(m){
  const x=-2.38,z=6.87;
  m.box(x,z,1.286,.498,-.184,.138,0x38665a);
  m.box(x,z,.957,.187,.138,1.195,0x43685c);
  m.rect(x,z,1.306,.52,1.275);
  if(!m.near)return;
  m.box(x,z,1.083,.236,.401,1.207,0xeee3cd);
  m.box(x,z,1.236,.374,1.207,1.266,0x2e6557);
  m.box(x,z+.193,1.192,.054,1.202,1.246,0x985239);
  m.box(x,z,.076,.243,1.266,1.315,0x516865);
  for(const s of sides)m.box(x+s*.526,z,.055,.284,.137,1.237,0x287257);
  m.box(-1.615,6.434,.173,.153,.02,1.042,0xe4dcc5);
  m.box(-1.615,6.434,.202,.179,1.042,1.091,0xd5c6b0);
  m.rect(-1.615,6.434,.224,.209,1.09);
  for(let i=0;i<5;i++){
    const t=.867-i*.134;
    m.face([-1.644,t,6.533],[-1.581,t,6.533],[-1.589,t+.056,6.533],[-1.631,t+.08,6.533],0x995445);
  }
  // Indicate the lines of the notice without transcribing an uncertain text.
  for(let j=0;j<7;j++){
    const w=j?.867-.086*sin(j*4):.361,y=1.038-j*.088;
    m.face([x-w/2,y,z+.149],[x+w/2,y,z+.149],[x+w/2,y+.027,z+.149],[x-w/2,y+.027,z+.149],j?0x998b78:0x8c4934);
  }
}
export function kaesimTemple(m){
  // Pale aggregate in the open yard runs to uneven margins at the trees.
  if(m.near){
    const boundary=(i,j)=>{
      const left=i===0,right=i===10,end=j===23;
      const x=-20.6+i*3.9+(left||right ? .63*sin(j*2.17+i):0);
      const z=-3.3+j*2.154+(end ? .88*sin(i*2.73):0);
      return [x,-.112,z];
    };
    for(let j=0;j<23;j++)for(let i=0;i<10;i++){
      const c=tint(0xebd7b0,.986+.014*sin(i*8.72-j*1.71));
      m.face(boundary(i,j+1),boundary(i+1,j+1),boundary(i+1,j),boundary(i,j),c,ink,stone);
    }
  }else pavement(m,-1.11,21.84,38.98,50.3,-.112,0xd4c096);
  sanctuary(m,14.41,8.62,1.02,3.52,2.94,3,true);
  m.frame(-14.64,15.81,-90.73*DEG,()=>sanctuary(m,14.52,8.7,.34,2.14,1.89,4));
  m.frame(10.55,14.2,77.65*DEG,()=>sanctuary(m,14.51,9.57,.51,2.43,2.16,4));
  m.frame(10.82,1.16,-.042,()=>sanctuary(m,4.77,4.26,.34,1.91,1.24,1));
  m.frame(-.34,35.95,6.54*DEG,()=>courtPavilion(m));
  for(const s of sides)hallBank(m,s);
  courtNotice(m);
  for(const [x,z,h,a]of [[-20,-1,10,7],[-12,-7,9,61],[2,-10,11,75],[8,-7,7,39],[19,2,9,102],[22,21,8,96],
    [-22,26,9,147],[20,35,8,37],[-17,39,7,64],[-7.9,-13.6,13.2,35],[-3.6,-9.9,11.7,18],[6.8,-14.8,12.3,59],[13,-8.5,11.8,63]])
    templeCraft.gardenPine(m,x,z,-.14,h,a);
}

// A glazed entrance with metal jambs, pull bars and a row of transoms.
function glassDoors(m,x,z,w,y,h,count){
  panel(m,x,z,w,y,y+h,sky,0x7a8f96);
  if(!m.near)return;
  for(let i=0;i<=count;i++){
    const u=x+w*(i/count-.5);
    m.box(u,z+.083,.092,.142,y,y+h,0xbcc5c7);
    if(!i||i===count)continue;
    if(i%2===1)for(const s of sides){
      m.box(u+s*.124,z+.223,.043,.061,y+.72,y+1.44,0xe6d8bb);
      for(const t of [.73,1.43])m.box(u+s*.124,z+.162,.051,.133,y+t,y+t+.059,0xd9d3c7);
    }
  }
  for(const t of [.05,h-.62,h-.1])m.box(x,z+.07,w,.142,y+t,y+t+.087,0xc9cdcc);
}
function cornice(m,x,z,w,y){
  m.box(x,z,w,.79,y,y+.34,0xb3ab9e);
  m.box(x,z,w+.24,.99,y+.33,y+.53,white);
  if(!m.near)return;
  for(let i=0;i<w/1.07;i++){
    const u=x+w*((i+.5)/Math.ceil(w/1.07)-.5);
    m.box(u,z+.19,.36,.52,y-.26,y+.04,0xd3cab8);
  }
}
function archWindow(m,x,z,r,spring,base){
  const n=m.near?18:9;
  const point=(i,d,v)=>[x+cos(i*PI/n)*d,spring+sin(i*PI/n)*d,z+v];
  const inset=patch(4,175,238,76);
  panel(m,x,z,2*r,base,spring,inset,0x9ea7a3);
  for(let i=0;i<n;i++){
    m.tri([x,spring,z],point(i,r,0),point(i+1,r,0),tint(0x738889,1+.12*cos(i*.3)));
    m.face(point(i,r,.18),point(i,r+.28,.18),point(i+1,r+.28,.18),point(i+1,r,.18),i%2?0xe5ddd0:0xf2ebdf);
    m.face(point(i,r,-.11),point(i,r,.18),point(i+1,r,.18),point(i+1,r,-.11),0xaca89d);
    if(m.near){
      m.beam(point(i,r-.13,.086),point(i+1,r-.13,.086),.089,0xc0c1b7);
      if(i%3===0)m.beam([x,spring,z+.084],point(i,r-.14,.084),.065,0xb5b6af);
    }
  }
  m.box(x,z+.127,2*r+.42,.32,spring-.14,spring+.03,white);
  for(const s of sides)m.box(x+s*(r+.14),z+.058,.28,.25,base,spring,white);
  if(!m.near)return;
  for(let i=-2;i<=2;i++)m.box(x+i*r*.326,z+.081,.09,.105,base,spring,0xb2b6b1);
  for(const y of [base+.09,base+(spring-base)*.64])m.box(x,z+.095,2*r,.12,y,y+.143,0xd5d4c9);
  m.box(x,z+.183,.38,.26,spring+r-.08,spring+r+.38,0xdfdacb);
}
function libraryWing(m){
  m.box(0,0,16.12,28.3,-.63,10.51,0xd1cdc3,TEX.stone,2.4,1.47);
  m.rect(0,0,16.12,28.3,10.51);
  m.box(0,0,16.28,28.58,10.42,10.8,0xc6c3bb);
  for(const s of sides){
    const z=s*14.33;
    for(let i=0;i<4;i++){
      const x=3.91*(i-1.5);
      panel(m,x,z,3.05,1.08,7.64,sky,0x959f9e);
      if(!m.near)continue;
      m.box(x,z+.132*s,3.14,.23,6.38,6.56,white);
      m.box(x,z+.111*s,3.31,.21,1.03,1.21,0xc7c1b3);
      for(const k of sides)m.box(x+k*.55,z+.06*s,.089,.112,1.15,7.63,0x9ba498);
    }
    for(let i=-2;i<=2;i++){
      const x=i*3.91;
      m.box(x,z,.57,.73,.21,9.55,white);
      if(!m.near)continue;
      m.box(x,z,.85,.94,.14,.71,grey);
      m.box(x,z,.86,.96,8.83,9.29,0xe6e2d6);
    }
    m.box(0,z,16.24,.45,.03,.93,0xbeb7ab);
    m.box(0,z,16.31,.66,7.58,7.97,0xe8e4dd);
  }
  cornice(m,0,14.47,16.13,9.43);
  if(m.near)for(let i=-6;i<=6;i++)m.box(i*1.18,14.206,.62,.102,8.38,8.63,0x8a8477);
}
function gardenLamp(m,x,z){
  if(!m.near)return;
  m.disc(x,z,.2,-.34,.26,0x5f5b55,8);
  m.disc(x,z,.081,.2,2.93,0x454745,7);
  m.rect(x,z,.32,.32,2.88);
  for(const i of [-1,0,1]){
    const t=i?2.52:2.94;
    if(i)m.beam([x,2.16,z],[x+i*.47,t,z],.073,0x555852);
    m.ring(x+i*.47,z,.088,.088,t,.194,.194,t+.214,0xe7dbb8,7,null);
    m.ring(x+i*.47,z,.194,.194,t+.214,.06,.06,t+.398,0xfff3d7,7);
  }
}
export function chongjinLibrary(m){
  // The main portal is set back between the tall piers facing the square.
  m.box(0,-.73,23.48,27.08,-.64,12.39,0xd2cbbb,TEX.stone,2.1,1.28);
  m.rect(0,-.73,23.48,27.08,12.39);
  m.box(0,-.66,23.8,27.42,12.24,12.54,0xe0ddd6);
  for(const s of sides){
    m.frame(s*19.71,0,0,()=>libraryWing(m));
    m.frame(s*27.77,0,-s*PI/2,()=>{
      for(let j=-3;j<=3;j++){
        const u=3.82*j;
        panel(m,u,.056,2.58,1.24,7.73,sky,0x97a5a5);
        m.box(u,.102,2.79,.23,5.91,6.1,white);
      }
      cornice(m,0,.14,28.02,9.31);
    });
    m.box(s*11.13,13.49,1.74,3.11,-.55,13.46,0xd5cfc4,TEX.stone,1.5,1.25);
    m.rect(s*11.13,13.49,1.74,3.11,13.46);
    m.box(s*11.13,13.52,2.02,3.4,-.29,.76,0xa8a49a);
    m.box(s*11.13,13.48,2.01,3.42,13.4,13.67,white);
    archWindow(m,s*5.89,13.26,2.38,8.33,1.06);
    m.box(s*6.55,13.01,7.32,.64,-.3,1.01,grey);
    for(const j of [3.04,8.84])m.box(s*j,13.21,.53,.86,.92,10.83,0xeae4d8);
    m.rect(s*6.62,13.12,7.4,.75,10.97);
  }
  archWindow(m,0,13.16,2.48,8.33,5.06);
  glassDoors(m,0,12.953,5.48,.85,2.91,6);
  m.box(0,13.08,5.84,.53,3.74,5.09,0xddd9d0);
  panel(m,0,13.37,5.72,3.94,4.96,patch(3,94,250,34));
  m.box(0,13.24,6.08,1.08,5.07,5.25,white);
  m.rect(0,13.24,6.08,1.08,5.25,3.74);
  cornice(m,0,13.32,20.74,11.19);
  m.box(0,12.71,10.44,2.14,11.73,14.25,0xd3cabc);
  m.box(0,12.72,10.85,2.52,14.25,14.58,white);
  for(let j=-5;j<=5;j++){
    m.box(j*.92,13.839,.51,.22,12.18,13.96,0x92918b);
    if(m.near)m.box(j*.92,13.98,.29,.13,12.36,13.85,0xc0bbae);
  }
  for(let i=-2;i<=2;i++)panel(m,i*4.47,-14.34,3.41,1.28,9.81,sky,0xbdbbb4);
  deck(m,0,15.51,20.48,5.42,.85,0xc9c6be);
  pavement(m,0,15.76,20.24,4.85,.871,0xcfccc4,1.17);
  steps(m,0,18.22,19.64,5,.85,.48);
  pavement(m,0,25.45,62.5,21.84,-.117,0xbfb9aa,2.4);
  for(const s of sides){
    const x=20.24*s;
    m.box(x,26.24,15.28,8.14,-.33,.04,0xb9b2a1);
    m.box(x,26.24,14.78,7.68,.03,.092,0x738041);
    for(const j of [-2,0,2])shrub(m,x+j*2.42,28.53,.09,.97,0x395639);
    for(const j of [-1,1])shrub(m,x+j*2.54,24.76,.09,1.23,0x2a4935);
    gardenLamp(m,s*11.67,25.04);
    gardenLamp(m,s*29.47,25.04);
  }
}

// Tumangang. The May 2025 rebuild has a continuous glazed frontage. The
// projecting roof is highest at the centre and sweeps up again at the tips.
function sweep(m){
  const underside=x=>abs(x)<=25.8 ? 14.92-4.26*(abs(x)/25.8)**1.88
    :10.66+5.48*((abs(x)-25.8)/23.9)**1.06;
  const edge=x=>22.08-.83*(abs(x)/49.7)**2;
  const n=m.near?86:28;
  for(let i=0;i<n;i++){
    const u=99.4*(i/n-.5),v=99.4*((i+1)/n-.5),a=underside(u),b=underside(v);
    const z=edge(u),q=edge(v);
    m.face([u,a,z],[v,b,q],[v,16.61,q],[u,16.61,z],i%2?0xd7d6d0:0xe2e0db);
    m.face([u,a,z],[u,a-.35,12.17],[v,b-.35,12.17],[v,b,q],0xc6c4bc);
    m.face([u,a-.35,12.17],[v,b-.35,12.17],[v,18.71,12.17],[u,18.71,12.17],0xd3d2cf);
    m.face([u,16.6,z],[v,16.6,q],[v,17.06,q],[u,17.06,z],0x405266);
    m.face([u,17.06,z],[v,17.06,q],[v,18.72,q],[u,18.72,z],white);
    m.face([u,18.72,z],[v,18.72,q],[v,18.72,12.14],[u,18.72,12.14],0xc8caca);
    if(m.near){
      m.beam([u,a-.065,z],[v,b-.065,q],.141,0xadb7b8);
      m.beam([u,16.72,z+.04],[v,16.72,q+.04],.12,0xe8eceb);
      if(i%2===0){
        m.beam([u,a,z+.035],[u,16.58,z+.035],.043,0xa5a3a0);
        m.beam([u,17.15,z+.027],[u,18.71,z+.027],.046,0xacaeaa);
        m.beam([u,a-.36,12.18],[u,a-.03,z],.062,0x8d8f8c);
      }
    }
  }
  for(const s of sides){
    const u=49.7*s;
    m.face([u,15.79,12.17],[u,16.14,edge(u)],[u,18.72,edge(u)],[u,18.72,12.17],0xc8c9c4);
    const x=s*25.8;
    m.box(x,17.68,4.31,5.44,-.48,.78,0x535353);
    m.box(x,17.68,4.01,5.23,.76,10.85,white,TEX.stone,1.6,1.27);
    m.box(x,17.62,3.39,5.71,9.1,11.17,0xe4e6e6);
    m.rect(x,17.68,4.22,5.28,10.85);
    m.box(x,20.365,2.6,.19,5.74,8.04,0x383d47);
    if(m.near){
      m.box(x,20.333,.67,.114,1.88,5.11,0x233341);
      panel(m,x,20.414,.57,1.95,5.01,sky,0x7f8283);
      for(let j=0;j<5;j++){
        m.box(x-.85,20.491,.36,.041,7.48-j*.288,7.582-j*.288,j%3?0x649383:0xd49167);
        m.box(x+.16,20.491,1.1+.24*sin(j*6),.043,7.48-j*.288,7.571-j*.288,0x7e938e);
      }
    }
  }
  m.rect(0,17.07,99.38,9.79,18.72,10.26);
}
function entrance(m,x,main){
  const y=main ? .68 : .51,w=main?6.22:2.92,wide=main?11.94:5.01;
  deck(m,x,15.42,wide,2.71,y,0xd6d3c9);
  steps(m,x,16.775,wide,main?4:3,y,.438);
  glassDoors(m,x,14.34,w,y,main?2.84:2.61,main?6:2);
  for(const s of sides){
    const u=x+s*(w*.5+.24);
    m.box(u,14.45,.37,.79,y,y+2.91,0xedece9);
    m.rect(u,14.45,.37,.79,y+2.91);
  }
  m.box(x,14.63,w+1.1,1.16,y+2.81,y+3.08,white);
  m.rect(x,14.63,w+1.1,1.16,y+3.08,y+2.81);
  if(main){
    m.box(0,14.34,6.8,.27,3.79,4.92,0x2d3339);
    panel(m,0,14.51,5.08,3.83,4.89,patch(3,133,153,37));
    if(m.near)for(const s of sides){
      m.box(s*8.41,14.82,7.82,1.58,5.03,5.17,0x96a4a7);
      for(let j=0;j<5;j++){
        const u=s*(5.11+j*1.67);
        m.beam([u,5.11,15.6],[u,5.93,14.15],.086,0x8a8f90);
      }
    }
  }else if(m.near){
    m.box(x,15.11,6.6,1.84,5.29,5.42,0x9eaaaa);
    for(const u of [-2.96,0,2.96])m.beam([x+u,5.32,15.97],[x+u,5.86,14.21],.097,0x8e9395);
  }
}

function terminal(m){
  const w=86.88;
  m.box(0,-.08,w,28.32,-.47,17.31,0xe4e4df,TEX.stone,2.1,1.8);
  m.rect(0,-.08,w,28.32,17.31);
  m.box(0,-.47,w+.28,27.88,17.31,17.58,0xcaced1);
  m.box(0,-12.36,55.4,1.28,17.56,18.11,white);
  // Keep the neutral outline of the raised coping above the glazed wall.
  m.box(0,14.93,8.16,3.47,17.49,19.42,0xd9d9d4);
  m.box(0,14.93,7.29,3.06,19.42,20.36,white);
  panel(m,0,14.161,w,8.18,17.12,sky);
  panel(m,0,14.194,w-3.72,5.96,6.71,sky,0x5a6164);
  panel(m,0,14.211,49.21,1.51,4.86,sky,0x706f74);
  m.box(0,14.21,w,.32,.01,.51,0x656668);
  for(const s of sides){
    for(const i of [16.61,19.73])m.box(i*s,14.26,.78,.28,1.48,4.87,white);
    for(const x of [28.04,40.53])panel(m,s*x,14.21,1.6,1.55,6.48,sky,0x686f74);
    for(let i=0;i<6;i++)m.box(s*41.59,14.23,3.61,.13,9.05+i*1.08,9.53+i*1.08,i%2?0xbbc6c7:0xe2e1dc);
    entrance(m,s*35.58,false);
    m.frame(s*43.44,0,-s*PI/2,()=>{
      panel(m,0,.061,27.77,8.19,16.81,sky);
      for(let j=-3;j<=3;j++){
        const u=j*3.68;
        panel(m,u,.093,3.12,1.73,5.87,sky,0x969eaa);
        m.box(u,.122,3.22,.22,4.92,5.08,white);
      }
    });
    m.box(0,s*14.21,w+.22,.58,7.69,8.14,white);
  }
  if(m.near){
    for(let i=-21;i<=21;i++){
      const x=i*2.02;
      m.box(x,14.216,.059,.073,8.18,17.18,0x657681);
      if(abs(x)>4.14)m.box(x,14.24,.047,.05,.58,7.72,0xbcbdb9);
    }
    for(let j=1;j<=5;j++)m.box(0,14.211,w,.082,8.21+j*1.49,8.25+j*1.49,0x515f69);
    for(const y of [9.57,12.82,16.04])m.box(0,-14.27,w,.24,y,y+.16,0x85969e);
  }
  panel(m,0,-14.34,w-.61,8.23,16.92,sky,0x909fa8);
  for(let i=-4;i<=4;i++){
    const u=9.41*i;
    panel(m,u,-14.349,7.73,1.29,4.77,sky,0xa0a6a6);
    if(i%3===0)m.frame(u,-14.39,PI,()=>glassDoors(m,0,.012,5.94,.54,3.3,6));
  }
  entrance(m,0,true);
  sweep(m);
}
function eastAnnex(m){
  m.box(0,0,59.08,13.76,-.58,5.75,0xe1e1dc,TEX.stone,1.52,1.33);
  m.rect(0,0,59.08,13.76,5.75);
  for(const s of sides){
    const z=s*7.36;
    m.face([-30.01,5.76,z],[30.01,5.76,z],[30.01,6.71,0],[-30.01,6.71,0],0x4a7292);
    m.box(0,z,60.14,.31,5.42,5.79,0x42678e);
    for(let j=-7;j<=7;j++)if(j){
      panel(m,3.84*j,s*6.94,2.84,1.42,4.41,sky,0x879198);
      if(m.near)m.box(3.84*j,s*7,.096,.143,1.42,4.4,white);
    }
    m.tri([s*29.51,5.69,-7.3],[s*29.51,5.69,7.3],[s*29.51,6.71,0],white);
  }
  m.box(0,7.67,8.82,1.77,3.83,4.23,white);
  glassDoors(m,0,6.95,4.9,.34,3.24,4);
  deck(m,0,7.81,8.28,1.83,.34,0xc4c2bd);
  steps(m,0,8.725,8.28,2,.34);
}
function bench(m,x,z){
  for(const s of sides)m.box(x+s*.87,z,.14,.57,.53,.95,0x565e62);
  for(let j=-1;j<=1;j++)m.box(x,z+j*.22,2.54,.192,.93,1.019,0xac8052);
  m.box(x,z+.296,2.54,.127,1.11,1.51,0xa57647);
  for(const s of sides)m.box(x+s*.87,z+.3,.084,.14,.92,1.48,0x565e62);
  m.rect(x,z,2.52,.67,1.49);
}
function platform(m){
  // Roof way 1568665853 spans the passenger apron and the nearest mapped
  // rail at local Z -37.6. Both bearing lines stand well inside the apron.
  const a=-163.7,b=202.42,z=-28.08;
  deck(m,17,-24.56,348,20.24,.54,0xb3b5b2);
  for(const x of [-55,55,142.2])steps(m,x,-14.44,7.68,3,.54,.52);
  for(const s of sides){
    m.frame(17+s*174,-24.56,-s*PI/2,()=>steps(m,0,0,8.82,3,.54,.52));
    const v=z+s*13.82;
    m.face([a,6.48,v],[b,6.48,v],[b,7.51,z],[a,7.51,z],0x43769b);
    m.box((a+b)/2,v,b-a,.33,6.04,6.52,0x3b6290);
    m.box((a+b)/2,z+s*5.46,b-a,.38,5.74,6.91,0x78838b);
    m.tri([s>0?b:a,6.41,z-13.78],[s>0?b:a,6.41,z+13.78],[s>0?b:a,7.51,z],0x4b7497);
  }
  m.rect((a+b)/2,z,b-a,27.72,7.52,5.74);
  if(m.near)pavement(m,17,-24.2,347.81,18.68,.559,0xc1c1bb,2.56);
  m.box(17,-34.03,347.8,.37,.546,.584,0xf0bf4a);
  m.box(17,-34.44,347.8,.091,.546,.582,0xefe5c5);
  for(let i=0;i<=24;i++){
    const x=a+3.44+i*(b-a-6.88)/24;
    for(const v of [-22.62,-32.74]){
      m.box(x,v,.45,.51,.51,6.34,0xd0d4d3);
      m.rect(x,v,.45,.51,6.34);
      if(m.near){
        m.box(x,v,.68,.69,.54,1.13,0x868b8c);
        m.box(x,v,.49,.56,1.24,1.4,0x455d72);
        for(const s of sides)m.beam([x,v===-22.62?4.3:4.7,v],[x,6.14,v+4.38*s],.155,0x8e989f);
      }
    }
    m.box(x,z,.26,27.47,5.86,6.31,0x7f8c94);
    if(!m.near)continue;
    for(const s of sides){
      m.beam([x,7.32,z],[x,6.33,z+s*13.7],.178,white);
      if(i<24)for(let j=1;j<=6;j++){
        const u=x+(b-a-6.88)/24*j/7;
        m.beam([u,7.53,z],[u,6.52,z+s*13.74],.081,0x6997b3);
      }
    }
    if(i%3===1){
      // Keep seating clear of both stair openings in the platform edge.
      const seat=abs(x+55)<6?x-7:x;
      bench(m,seat,-15.86);
      for(const s of sides)m.box(x+1.32*s,-22.55,.091,.11,4.78,6.01,0x41484e);
      m.box(x,-22.55,3.87,.154,3.84,4.81,0x323a45);
      panel(m,x,-22.447,3.51,3.91,4.74,patch(3,133,153,37));
      m.frame(x,-22.55,PI,()=>panel(m,0,.101,3.51,3.91,4.74,patch(3,133,153,37)));
    }
  }
}
export function tumangangStation(m){
  terminal(m);
  m.frame(101.09,.62,-.31*DEG,()=>eastAnnex(m));
  platform(m);
  pavement(m,0,17.51,88.18,7.05,-.114,0xd2cec4,2.34);
  for(const s of sides){
    pavement(m,s*27.15,29.23,34.28,7.72,-.117,0xc0beb3,2.34);
    // Red paving borders and newly planted trees frame the open apron.
    const bed=s*22.1;
    m.box(bed,32.87,18.96,4.92,-.36,-.081,0xb9ae9f);
    m.tread(bed,32.87,18.96,4.92,-.081);
    pavement(m,bed,32.87,18.69,4.69,-.058,0xa36758);
    pavement(m,bed,32.87,17.9,4.1,-.039,0x908269);
    if(m.near)for(let j=-3;j<=3;j++){
      const u=bed+j*2.38;
      m.box(u,33.21,.037,3.14,-.04,-.017,0x91866f);
    }
    for(const x of [14.65,20.94,29.15,42.55]){
      const u=x*s;
      m.disc(u,31.33,.43,-.26,.021,0x88785f,10);
      m.beam([u,-.21,31.33],[u+.08,2.13,31.33],.091,0x694c34,5);
      m.rect(u,31.33,.18,.18,2.1);
      if(m.near)for(let i=0;i<5;i++){
        const a=i*TAU/5,t=2.92+.72*sin(i*3.3+x);
        const p=[u+.61*cos(a),t,31.33+.61*sin(a)];
        m.beam([u+.04,1.27,31.33],p,.058,0x73593c,4);
        m.ring(p[0],p[2],.38,.35,t-.214,.14,.18,t+.39,0x769348,6);
      }
    }
  }
}
