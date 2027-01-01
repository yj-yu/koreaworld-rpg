import { white } from './north-well-forms.js';
import { paving, rock, cast, water } from './north-well-paint.js';

const {sin,cos,PI,abs,hypot,floor}=Math;
const step=i=>.049-.1584*i,span=i=>i<1?1.117:i<3?1.173:1.226;
const level=v=>v<.475 ? .111 : .231;

// Return the same treads as the visible model. All coordinates use
// the local axes of the path. The water inside the ring is below the rim.
export function topAt(kind,u,v){
  if(kind==='lane'){
    if(u>=-1.87&&u<=.802&&v>=-.77&&v<=1.352)return level(v);
    return;
  }
  if(kind==='path'){
    const i=floor(v/.30);
    if(i>=-3&&i<5&&abs(u)<=span(i))return step(i);
    return;
  }
  if(hypot(u,v)<=1.775)return .13;
  if(abs(u)<.214&&v>=1.695&&v<2.494)return .127-(v-1.694)*.232;
}

function slab(g,x,y,z,w,d,h,col,art){
  const a=x-w/2,b=x+w/2,l=z-d/2,t=z+d/2;
  const A=[a,y,t],B=[b,y,t],C=[b,y,l],D=[a,y,l];
  g.face(A,B,C,D,col,art);
  for(const [p,q] of [[A,B],[B,C],[C,D],[D,A]]){
    g.face([p[0],y-h,p[2]],[q[0],y-h,q[2]],q,p,col,art,.83);
  }
}

function field(g){
  const n=40,h=.13;
  const pt=(i,r,y)=>[r*sin(i*PI*2/n),y,r*cos(i*PI*2/n)];
  for(let i=0;i<n;i++){
    g.face(pt(i,.54,h),pt(i,1.775,h),pt(i+1,1.775,h),pt(i+1,.54,h),
      white,[paving[0]+(i%8)*30,paving[1],30,116],.94);
    g.face(pt(i,1.775,-.14),pt(i+1,1.775,-.14),
      pt(i+1,1.775,h),pt(i,1.775,h),0xa99a83,cast);
    if(i===0||i===39)continue;
    const p=[[1.776,h],[1.758,.186],[1.717,.186],[1.681,h]];
    for(let j=0;j<3;j++)g.face(pt(i,...p[j]),pt(i+1,...p[j]),pt(i+1,...p[j+1]),
      pt(i,...p[j+1]),j===1?0xefe5d6:0x938470,cast);
    if(i===1)g.face(...p.map(t=>pt(i,...t)),white,cast);
    if(i===38)g.face(...p.map(t=>pt(i+1,...t)).reverse(),white,cast);
  }
  // The raised edge breaks on the downhill side.
  const base=(x,t,dy)=>[x,.127-.1856*t+dy,1.694+.8*t];
  for(let i=-1;i<2;i++){
    const l=[-.214,-.147,.147][i+1],r=[-.147,.147,.214][i+1];
    const col=i?0xb69f82:0x7b6951;
    const top=i ? .077 : 0;
    g.face(base(l,1,top),base(r,1,top),base(r,0,top),base(l,0,top),col,paving);
    g.face(base(l,1,-.16),base(r,1,-.16),base(r,1,top),base(l,1,top),col,cast);
    g.face(base(l,0,-.18),base(l,1,-.18),base(l,1,top),base(l,0,top),col,cast);
    g.face(base(r,1,-.18),base(r,0,-.18),base(r,0,top),base(r,1,top),col,cast);
  }
  g.face(base(-.09,.91,.004),base(.037,.91,.004),base(.065,.19,.004),
    base(-.041,.19,.004),white,water);
}

export function landing(g,kind){
  if(kind==='field'){field(g);return;}
  if(kind==='lane'){
    for(const x of [-1.202,-.134]){
      const w=x<-.2?1.336:.8;
      slab(g,x,.111,-.1475,w,1.245,.252,0xf6f5e6,cast);
      slab(g,x,.231,.9135,w,.877,.209,0xf7f2e4,paving);
    }
    slab(g,.534,.111,-.1475,.536,1.245,.252,0xf6f4e9,cast);
    slab(g,.534,.231,.9135,.536,.877,.209,0xf7f3ed,paving);
    return;
  }
  for(let i=-3;i<5;i++){
    const y=step(i),s=span(i);
    let p=-s;
    for(let j=0;j<4;j++){
      const q=j===3?s:((j-1)*.5+.088*sin(i*3.47+j*1.5))*s;
      const col=[0xd1c8b1,0xeae4d0,0xf3eee6,0xada899][(2*i+j)&3];
      slab(g,(q+p)/2,y,i*.30+.15,q-p-.002,.3,.231,col,rock);
      p=q;
    }
    for(const d of [-1,1]){
      const h=.03+.082*(1+sin(i*1.735+d));
      slab(g,d*(s+.066),y+h,i*.30+.15,.147,.301,.4,0xb6b8ad,rock);
    }
  }
}
