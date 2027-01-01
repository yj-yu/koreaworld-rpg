import {source} from './north-kimchaek-kit.js';
import {dirt} from './north-kumya-paint.js';

const {sin,cos}=Math;
const ochre=0xa5855f,earth=0x82634d;
const runs=[[1,-22.951,33.742],[-1,-14.132,25.812]];
const ground=(x,v)=>.048+.013*sin(x*31+v*.781);

function patch(k,land,r,x,z,width,depth,col){
  const p=(u,v)=>[u,land(u,v)+ground(u,v)+.008,v];
  let l=p(x,z-depth),right=l;
  for(let i=1;i<=5;i++){
    const y=i*1.96+z;
    const t=width*sin(i*.617);
    const a=z-depth+i*depth*.408;
    const q=p(x-t*(.857+.28*r()),a),w=p(x+t,a+.032*sin(y));
    k.face(l,q,w,i>1?right:null,col);
    l=q;right=w;
  }
}
export function* borders(k,land){
  const r=source(599);
  for(const [s,first,end]of runs){
    let back;
    const n=Math.ceil((end-first)/.663);
    for(let j=0;j<=n;j++){
      const v=first+(end-first)*j/n;
      const inner=s===1?4.56-.025*v*.19:4.58+.035*Math.max(0,v-20);
      const row=[inner,5.074,5.691+r()*.07,6.185+r()*.212].map((u,i)=>{
        const x=s*(u+.059*sin(v*.468));
        return [x,land(x,v)+(i===3?.035:ground(x,v)),v];
      });
      if(back)for(let i=0;i<3;i++){
        const a=back[i],b=row[i],u=back[i+1],w=row[i+1];
        k.face(a,s>0?b:u,w,s>0?u:b,i===1?0x938458:0xb09b71,dirt);
      }
      back=row;
      if(j%21===0)yield;
    }
    for(let i=0;i<n;i++){
      const z=first+(end-first)*r(),x=s*(4.925+.87*r());
      patch(k,land,r,x,z,.034+r()*.17,.092+r()*.51,i%3?ochre:earth);
      if(i%19===0)yield;
    }
  }
}

function tuft(k,x,h,z,r,height){
  const a=6.28*r(),grey=0xc1c0b3;
  for(let j=0;j<5;j++){
    const t=a+j*2.385,c=cos(t),s=sin(t);
    const w=.013+r()*.035,d=(.22+r()*.92)*height;
    const rise=height*(.56+.58*r());
    const pt=(v,f,q)=>[x+d*c*f+v*s,h+q*rise,z+d*s*f-v*c];
    const left=pt(-w,0,0),right=pt(w,0,0);
    const l=pt(-w*.84,.374,.85),u=pt(w*.84,.374,.85);
    k.face(left,right,u,l,j%2?grey:0xffffff,null,.6);
    k.face(l,u,pt(0,1,.619+r()*.71),null,grey);
  }
}
export function* shoots(k,land){
  const r=source(4135);
  for(const [side,start,end]of runs){
    const n=Math.ceil((end-start)*1.32);
    for(let i=0;i<n;i++){
      const v=start+(end-start)*(i+r())/n;
      if(side>0?v>1.36&&v<3.285:v>4.739&&v<6.65)continue;
      const x=side*(4.923+r()*.887);
      tuft(k,x,land(x,v)+.029,v,r,.139+r()*.309);
      if(i%9===0)yield;
    }
  }
}
