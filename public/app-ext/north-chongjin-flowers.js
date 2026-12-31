import {source} from './north-kimchaek-kit.js';
import {around} from './north-chongjin-circle.js';
import {petals,leaf} from './north-chongjin-beds.js';

const {PI,cos,sin}=Math;
function head(k,x,y,z,r,col,a){
  const w=.069+.038*r(),tilt=.007+r()*.044;
  const petal=(n,d,h)=>{
    const t=a+n*PI*.5;
    return [x+w*d*cos(t),y+h+tilt*d*sin(t),z+w*d*sin(t)];
  };
  const cup=[x,y-.052,z],eye=[x,y+.017,z];
  for(let i=0;i<4;i++){
    const b=petal(i,.571,.004),c=petal(i+1,.571,.004);
    const tip=petal(i+.48,1.163,.042+r()*.039);
    k.face(b,c,eye,null,0xffd989);
    k.face(b,c,tip,null,0xffeeec,col,.664);
    k.face(cup,b,c,null,0xdfb58c,col);
  }
}
function tuft(k,x,y,z,r,col){
  const turn=r()*PI,h=.224+r()*.091;
  const at=(a,d,height)=>[x+cos(a)*d,y+height,z+sin(a)*d];
  for(let i=0;i<5;i++){
    const a=turn+i*PI*.4,v=h*(.79+r()*.22);
    k.face(at(a-.526,.135,-.046),at(a+.526,.135,-.046),at(a,.274,v),
      null,0xecd369,leaf,.52);
    k.face(at(a-.55,.084,-.047),at(a+.55,.084,-.047),at(a,.128,v+.051),
      null,0xcced9a,leaf,.46);
  }
  for(let j=0;j<3;j++){
    const a=turn+j*2*PI/3;
    const [u,,v]=at(a,.125+.04*r(),0),p=h+.064+r()*.141;
    for(const t of [a,a+PI*.5]){
      const dx=cos(t)*.008,dz=sin(t)*.008;
      const l=[u-dx,y+p-.035,v-dz],b=[u+dx,y+p-.035,v+dz];
      const q=[u*.44+x*.56,y-.018,v*.44+z*.56];
      const w=[q[0]+dx*3,q[1],q[2]+dz*3];
      k.face(q,w,b,null,0x617e38);
      k.face(q,b,l,null,0x617e38);
    }
    head(k,u,y+p,v,r,col,a);
  }
}
export function* flowers(k,read){
  // Split the borders at the same four openings as the hedges.
  // Only triangles follow this point, so there is one index per vertex.
  const start=k.count,r=source(197716);
  for(let j=0;j<4;j++){
    for(let i=0;i<26;i++){
      const a=j*PI/2+.247+.0431*i;
      for(const f of [.735,.926]){
        const [x,z]=around(a+(r()-.5)*.018,f+r()*.013);
        tuft(k,x,read(x,z),z,r,petals[(j+Math.floor(i/4)+(f<.8?1:0))%3]);
      }
      if(i%4===0)yield;
    }
  }
  return k.count-start;
}
