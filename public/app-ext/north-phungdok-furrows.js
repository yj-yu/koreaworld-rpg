import {ditch,leafRows,stubble} from './north-phungdok-plants.js';
import {blades} from './north-phungdok-paint.js';
import {source} from './north-kimchaek-kit.js';

// Small, separate plots on the field side of the main road.
// Each ridge has a pair of sloping flanks and its own walking profile.
const lots=[[-98,-61.4,8.56,12],[-58,-19,12.55,14],[-16,18,12.29,12],
  [20.3,44.8,12.14,9]];
const dirt=[26,137,49,39],dx=3.34,dz=1.691;

function grade(add,a,b,c,d){
  const w=b[0]-a[0],depth=d[2]-a[2];
  add(a[0],b[0],a[2],d[2],(h,x)=>{
    const u=(x-a[0])/w,v=h/depth;
    return u>v?a[1]*(1-u)+b[1]*(u-v)+c[1]*v:a[1]*(1-v)+c[1]*u+d[1]*(v-u);
  });
}
export function* furrows(k,read,add){
  const plants=[];
  k.place(0,0,0,0);
  for(const [j,[l,r,z,n]]of lots.entries()){
    const m=Math.ceil((r-l)/dx);
    let last;
    for(let i=0;i<=m;i++){
      const stripe=[],x=l+(r-l)*i/m;
      for(let a=0;a<=n*2;a++){
        const d=z+a*dz*.5;
        stripe.push([x,read(x,d)+(a%2?.155:.057),d]);
      }
      if(i)for(let a=0;a<2*n;a++){
        const A=last[a],B=stripe[a],C=stripe[a+1],D=last[a+1];
        k.face(A,B,C,D,a%2?0x9a785c:0xb48e6c,dirt);
        grade(add,A,B,C,D);
        if(a%2)plants.push([j,A,B]);
      }
      last=stripe;
      if(i%4===2)yield;
    }
    // A sunken channel between stone shoulders runs along each headland.
    // Leave breaks opposite the paths and stop before the asphalt.
    let prev;
    for(let i=0;i<=m;i++){
      const x=l+(r-l)*i/m;
      const row=[[-1.61,.067],[-1.47,.162],[-1.271,.16],
        [-1.154,.056],[-.512,.055],[-.432,.16],[-.219,.161],[-.118,.066]]
        .map(([v,h])=>[x,read(x,z+v)+h,z+v]);
      if(prev)for(let a=0;a<7;a++){
        const A=prev[a],B=row[a],C=row[a+1],D=prev[a+1];
        k.face(A,B,C,D,a===3?0xd4dfbd:a%2?0xc1b6a2:0x887e6d,a===3?ditch:null);
        grade(add,A,B,C,D);
      }
      prev=row;
    }
    yield;
  }
  return plants;
}
export function* greens(k,plants){
  const r=source(77526);
  let n=0;
  for(const [j,[x,h,z],[u,b]]of plants){
    const ink=j===0?blades:j===3?stubble:leafRows;
    const s=(j===0?1.67:j===3?.76:.658)*(.85+r()*.21);
    for(const d of [-1,1]){
      k.face([x,h-.094,z+.041*d],[u,b-.094,z+.041*d],
        [u,b+s,z+d*.551],[x,h+s,z+d*.551],0xfffdda,ink,.633);
    }
    const q=r()*.62+.2,a=h*(1-q)+b*q,p=x+(u-x)*q;
    k.face([p,a-.114,z-.566],[p,a-.114,z+.566],[p-.14,a+s*.871,z+.68],
      [p-.14,a+s*.871,z-.68],0xfffddf,ink,.624);
    if(++n%43===0)yield;
  }
}
