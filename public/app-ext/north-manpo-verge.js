import { sides, rear, front, track } from './north-manpo-parts.js';

const {sin,cos}=Math;
const dry=[0x867044,0xb6a16a,0x928758,0xb6aa79,0x897e5d];
const grit=[0x9e8d74,0x817568,0x837965,0xb7a991,0x71665b];

// A pair of fading herringbone tracks behind each rear wheel.
// Keep the markings within the locally flat part of the bank.
function marks(k,z,lead){
  for(let i=0;i<20;i++){
    const x=rear-.107-.168*i;
    if(i>11&&sin(i+lead)>.48)continue;
    const d=.009*cos(lead+i*.83)+z;
    for(const s of sides){
      if(i>14&&s<0)continue;
      const a=d+s*.015,b=d+s*.106,y=.009;
      const light=i>9||cos(i*3+lead)>.2;
      k.face([x,y,a],[x-.045,y,a],[x-.105,y,b],[x-.055,y,b],
        light?0x9a8768:0x7f6d52,null,.84);
    }
  }
}
function weed(k,x,z,i){
  const h=.076+.093*cos(6.72*i)**2;
  const col=dry[i%dry.length];
  for(let j=0;j<5;j++){
    const a=2.41*j+i*2,c=cos(a),s=sin(a);
    const u=x+.035*c,v=z+.035*s;
    const r=.047+.095*sin(i+j)**2;
    const top=h*(1.13-.145*j);
    const w=.009+j*.001;
    k.face([u-w*s,-.012,v+w*c],[u+w*s,-.012,v-w*c],
      [u+r*c+.024,top,v+r*s],null,col,null,.42);
  }
}
function chip(k,x,z,i){
  const r=.016+.049*sin(2.62*i)**2;
  const tip=[x+r*.19,.43*r,z+r*.18],col=grit[i%grit.length];
  const pts=[[x-.87*r,-.006,z+.54*r],[x-.64*r,-.006,z-.59*r],
    [x+.47*r,-.006,z-.39*r],[x+.88*r,-.006,z+.45*r]];
  for(let j=0;j<4;j++)k.face(pts[j],pts[(j+1)%4],tip,null,col,null,.79);
}

export function* rut(k){
  for(const s of sides){
    for(const v of sides)marks(k,s*(track+.156*v),v+s*.612);
    for(let i=0;i<46;i++){
      const x=-5.33+i*.193+.077*sin(1.7*i);
      const z=s*(1.681+.302*cos(i*6.9)+.214*sin(i*.87));
      if(i%5!==1)chip(k,x,z,i);
      if(i%9<4&&(s>0||i%4!==1))weed(k,x,z+s*.113,i);
    }
    for(const x of [front,rear]){
      for(let j=0;j<7;j++)chip(k,x-.187+.075*j,s*(1.272+.08*cos(j*3.5)),j);
    }
    yield;
  }
}
