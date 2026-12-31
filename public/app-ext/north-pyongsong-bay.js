import {grit} from './north-pyongsong-paint.js';
import {source} from './north-kimchaek-kit.js';

const {cos,sin,min,abs,round,max}=Math;

function patina(x,z,rows,edge){
  let light=1-min(.19,max(0,(1.7-edge)*.083));
  for(const [u,v,a,l] of rows){
    const t=a*Math.PI/180,c=cos(t),s=sin(t);
    const w=abs((x-u)*c+(z-v)*s);
    const d=abs((z-v)*c-(x-u)*s);
    const soft=min(1,min(l+.38-d,1.633-w)*1.21);
    light-=max(0,soft)*.37;
    if(d<l+.436&&abs(w-1.081)<.286)light-=.082;
  }
  const seam=abs(sin((x+.028*z)*3.21+sin(z*.47)*.294));
  return light+sin(.847*z+.53*x)*.028-.043*seam;
}

export function* bay(k,ground,rows){
  const random=source(30547);
  const edge=(u,v)=>{
    const ew=12.26+.46*sin(v*1.79)+.57*cos(v*3.11+u)-abs(u);
    const ns=13.61+.59*cos(u*.86)+.328*sin(u*2.13)-abs(v+1);
    return min(ew,ns);
  };
  const p=(u,v)=>[u,ground(u,v)+min(.036,edge(u,v)*.081),v];
  for(let u=-14;u<14;u++){
    for(let v=-16;v<14;v++){
      const a=p(u,v),b=p(u+1,v),c=p(u+1,v+1),d=p(u,v+1);
      const e=edge(u+.5,v+.5);
      if(e<-1.62)continue;
      const w=random()>.5?41:-41;
      const tile=[grit[0]+random()*179+(w<0?41:0),grit[1]+random()*31,w,38];
      const f=patina(u+.5,v+.5,rows,e);
      const shade=min(255,round((253+random()*6)*f));
      k.face(a,b,c,d,shade*65793,tile);
    }
    yield;
  }
  for(let i=0;i<570;i++){
    const u=random()*24-12,v=random()*26-14;
    const x=random()*.052+.013,z=random()*.045+.008,h=(x+z)*.193+p(u,v)[1]+.006;
    const top=[u,h,v],a=p(u-x,v),b=p(u+x*.561,v-z),c=p(u+x,v+z);
    k.face(a,b,top,null,0x787268);
    k.face(b,c,top,null,0x998e81);
    k.face(c,a,top,null,i%3?0xbbb19e:0xe5d9c5);
    if(i%49===0)yield;
  }
}
