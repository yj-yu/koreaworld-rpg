import {canopy} from './north-sabong-leaves.js';
import {rod} from './north-moorings.js';
import {source} from './north-kimchaek-kit.js';

const {cos,sin}=Math;
function evergreen(k,x,h,v,r){
  const height=.756+r*.427;
  k.barrel(x,v,[[-.038+h,.066,0x6c5136],[h+.235,.048]],6);
  const P=(i,j)=>{
    const a=i*1.04719755+j*.113,b=(.406-.057*j)*(1+.072*cos(i*2.11+j));
    return [x+cos(a)*b,h+height*(.109+j*.157)+.047*sin(2*a),v+sin(a)*b];
  };
  for(let i=0;i<6;i++){
    for(let j=0;j<5;j++){
      k.face(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),
        [0x375541,0x405f3d,0x4e7242,0x59804a,0x72924c][j],null,.598);
    }
    k.face(P(i,5),P(i+1,5),[x,h+height,v],null,0x86a853);
  }
}
function trunk(k,x,y,z,rng,h,sprays){
  k.barrel(x,z,[[y-.036,.231,0xc4bfa5],[y+.273,.167,0xe9e3cc],
    [y+1.06,.127,0x715a44],[y+1.819,.105,0x66503a],[y+h-.647,.057]],8);
  const seed=rng()*6.28,bias=rng()*.37-.185;
  for(let i=0;i<9;i++){
    const a=seed+i*2.4+rng()*.465,s=sin(a),c=cos(a);
    const l=(1.82-.147*i)*(.71+rng()*.578);
    const d=y+1.573+i*(h-2.381)/9;
    const p=[x+c*l*.484,d+.68,z+s*l*.484];
    const u=x+l*c+bias,v=z+l*s,t=d+.884+rng()*.878;
    rod(k,[x,d,z],p,.048,0x655037);
    rod(k,p,[u,t,v],.028,0x674f3b);
    rod(k,p,[u-.46*s,t+.295,v+.46*c],.022,0x715d47);
    for(const f of [-1,1]){
      const b=u-f*s*.413,e=v+f*c*.413;
      const reach=.242+rng()*.387,H=t+.266+rng()*.341;
      const tip=[b+c*reach,H,e+s*reach];
      rod(k,[u,t,v],tip,.014,0x6e553c);
      const mid=[(tip[0]+u)*.5,(H+t)*.5,(tip[2]+v)*.5];
      rod(k,mid,[tip[0]-.334*s,H+.212,tip[2]+.321*c],.009,0x654e39);
      if(i%2===0)rod(k,tip,[tip[0]+.225*c,H+.314,tip[2]+.3*s],.007,0x554231);
      sprays.push([b,t+.171*rng(),e,1.658+rng()*.739,a+.818*f]);
    }
    sprays.push([p[0],p[1]+.332,p[2],1.895,a+1.44]);
  }
}
function crown(k,x,h,v,w,angle){
  for(let i=0;i<4;i++){
    const a=angle+i*1.613,m=cos(a),n=sin(a);
    const incline=i%2===0?.531:-.222;
    const r=w*.501,t=w*(i===1?.267:.35);
    const point=(d,s)=>[x+d*m*r-s*incline*n,h+s*t+i*.088,v+d*n*r+s*incline*m];
    k.face(point(-1,-1),point(1,-1),point(1,1),point(-1,1),
      i%3===0?0xe1d8bb:0xffffff,canopy,.647);
  }
}
export function* planting(k,{trees,shrubs}){
  const rng=source(61636),sprays=[];
  for(const p of shrubs)evergreen(k,...p,rng());
  for(const p of trees){
    trunk(k,...p,rng,3.84+rng()*1.115,sprays);
    yield;
  }
  let i=0;
  for(const row of sprays){
    crown(k,...row);
    if(++i%32===0)yield;
  }
  return sprays.length*4*6;
}
