import {rod} from './north-moorings.js';

const ochre=0xc99745,gold=0xf1d185,grain=0xffe5a3;
const pine=0x365d52,stem=0xb9c58c;

// The photographs show decorated panels. The individual images
// are indistinct. Use a sheaf of rice for the relief.
function rice(k,x,y,a,f){
  const p=(u,v,lift=0)=>{
    const t=v*.51;
    return [x+Math.cos(a)*u+Math.sin(a)*t,y+Math.cos(a)*t-Math.sin(a)*u,6.419+lift];
  };
  rod(k,p(0,-1.48),p(0,.98),.014,gold);
  for(const s of [-1,1]){
    const t=s*.096;
    k.face(p(0,-.47,.016),p(t,-.145),p(t*1.55,.376),p(t*.301,.039),stem);
    for(let j=0;j<5;j++){
      const m=.139*j+s*.028+.274,l=.019+.003*j;
      k.face(p(0,m,.009),p(.84*t,m+.071,l),p(t,m+.218,l),
        p(.243*t,m+.144,.019),(j+f)%2?grain:gold);
    }
  }
}

export function panel(k,x,mirror){
  k.box(x,2.328,6.276,3.832,4.298,.16,0xe5d8bd);
  k.front(x,2.346,6.363,3.55,4.043,ochre);
  k.front(x,2.346,6.367,3.429,3.921,0xf5e8c4);
  k.front(x,2.346,6.374,3.217,3.719,pine);
  const p=(u,v,z)=>[x+mirror*u,v,z];
  // Hills seen across the fields.
  for(let i=0;i<11;i++){
    const u=(i-5.5)*.291,h=t=>2.41+Math.cos(t*2.21+1.973)*.382+.431*Math.sin(t*4);
    k.face(p(u,.502,6.38),p(u+.293,.502,6.38),p(u+.293,h(u+.293),6.38),p(u,h(u),6.38),
      i%3?0x669178:0x699580,null,.686);
    const v=t=>1.828+.34*Math.sin(t*2.287);
    k.face(p(u,.502,6.389),p(u+.293,.502,6.389),p(u+.293,v(u+.293),6.389),p(u,v(u),6.389),
      i%4?0x998644:0x908440,null,.842);
  }
  for(let i=-2;i<=2;i++)rice(k,x+i*.333,2.186+.063*Math.cos(i),.357*i,i);
  for(let i=0;i<3;i++){
    const y=1.711+i*.075;
    rod(k,[x-.476,y,6.474],[x+.481,y+.042,6.474],.033,i===1?0xe57d4b:0xb6452b);
  }
}
