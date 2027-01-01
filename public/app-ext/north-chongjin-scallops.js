import {rod} from './north-moorings.js';
import {sides,cream} from './north-chongjin-yard-paint.js';

const top=0x914b3c,rim=0x633630,ivory=0xf9eee1;
const {sin,cos,PI}=Math;
function skirt(k,at,n,h){
  for(let i=0;i<n;i++){
    const m=(i+.5)/n;
    const edge=j=>at(m-cos(j*PI/5)*.5/n,-.042-h*sin(j*PI/5));
    const q=at(m,.006);
    for(let a=0;a<5;a++)k.face(edge(a),edge(a+1),q,null,ivory,null,.824);
  }
}
export function* roof(k){
  const curve=t=>2.512+.307*(1-t*t);
  for(let i=0;i<12;i++){
    const t=i/6-1,u=t+1/6,h=curve(t),l=curve(u),v=1.374*t,z=1.374*u;
    k.face([-1.746,h,v],[-1.746,l,z],[1.746,l,z],[1.746,h,v],i%3?top:0x975547);
    k.face([-1.746,h-.045,v],[1.746,h-.045,v],[1.746,l-.045,z],[-1.746,l-.045,z],rim);
    for(const d of sides){
      const x=d*1.746;
      k.face([x,h-.047,v],[x,l-.047,z],[x,l,z],[x,h,v],rim);
      const r=d*1.461;
      k.face([r,2.379,v],[r,2.379,z],[r,l-.042,z],[r,h-.042,v],cream);
    }
    if(i%4===3)yield;
  }
  for(const d of sides){
    const x=d*1.747,v=d*1.374;
    k.box(0,2.493,v,3.527,.063,.063,rim);
    const front=(t,h)=>[(t-.5)*3.476,2.472+h,v];
    const end=(t,h)=>[x,curve(t*2-1)-.033+h,(t-.5)*2.743];
    skirt(k,front,32,.052);
    skirt(k,end,26,.053);
    yield;
  }
}
export function visor(k){
  // A shallow curved metal hood follows the width of the sliding sash.
  const point=(u,v,h)=>[u,2.134+.188*(1-u*u)+h,v];
  for(let j=0;j<10;j++){
    const a=j*.2-1,b=a+.2;
    k.face(point(a,1.02,0),point(a,1.597,-.072),point(b,1.597,-.072),point(b,1.02,0),cream);
    k.face(point(a,1.597,-.072),point(b,1.597,-.072),point(b,1.597,-.113),point(a,1.597,-.113),ivory);
  }
  for(const d of sides)rod(k,[d*.921,1.944,1.094],[d*.921,2.068,1.51],.018,0x718897);
}
