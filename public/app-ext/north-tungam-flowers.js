// White, cupped flowers with yellow centres and the round seed
// capsules beside them. Flat petals take over up the hill.
import {bud} from './north-tungam-shoot.js';
import {plots} from './north-tungam-rows.js';
import {seed} from './north-tungam-paint.js';
import {crown,row} from './north-tungam-hedge.js';

const {sin,cos,abs}=Math;
function flower(k,x,y,z,r,a){
  const at=(u,v,p)=>[x+cos(a)*u*r,y+v*r+sin(a)*u*r,z+p*r-.217*v*r];
  for(let i=0;i<5;i++){
    const t=i*1.256637061;
    const rim=b=>at(cos(t+b),sin(t+b),.429);
    const side=d=>at(.34*cos(t+d),.34*sin(t+d),.076);
    k.face(side(-.61),rim(-.473),rim(.473),side(.61),i%2?0xfffce2:0xf5efd4,null,.89);
    k.face(at(0,0,.58),side(-.63),side(.63),null,0xffc330);
  }
}
function seedHead(k,x,y,z){
  const p=[x,y+.022,z],q=[x,y-.023,z];
  for(let i=0;i<5;i++){
    const side=a=>[x+.024*sin(a),y,z+.024*cos(a)];
    const a=side(i*1.256637),b=side((i+1)*1.256637);
    k.face(b,a,p,null,i%2?0x99a341:0xb8a44f);
    k.face(a,b,q,null,0x74662d);
  }
}

export function* flowers(k,read){
  const r=seed(801);
  for(const [i,a,b]of plots()){
    if(i>=10)return;
    let n=0;
    for(let x=a+.501;x<b-.56;x+=1.289+1.078*r()){
      const v=row(x,i),w=.462*r();
      const y=read(x,v)+crown(x,i)+.037-w*w*.626;
      if(i===0&&abs(x)<11){
        for(let j=0;j<2;j++){
          seedHead(k,x-.103+j*.037,y+.018*j,v+w-.039*j);
        }
        for(let j=0;j<3;j++){
          flower(k,x+.097*j,y+.036*j,v+w,.031+.01*r(),r()*.216);
        }
      }else{
        k.front(x,y,v+w,.091,.084,0xfffcf3,bud);
        k.front(x-.117,y+.044,v+w-.077,.067,.069,0xfffcee,bud);
      }
      if(++n%15===0)yield;
    }
  }
}
