// A low tarpaulin shelter. Separate poles support the
// ridge, sagging sheet, gable lashings and patched back wall.
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {frame} from './north-kimchaek-kit.js';

const wood=0x725033,twine=0xb09362,hemp=0xaf9b75;
const {sin,cos}=Math,sides=[-1,1];

function canvas(k){
  const point=(j,i)=>{
    const t=j/5,v=i/4;
    return [1.94*t,1.697-.73*Math.abs(t)-.119*(1-v*v)+.021*cos(i+j*7),
      1.32*v+.016*sin(j+3*i)];
  };
  for(let j=-5;j<5;j++){
    const cream=j===2||j===-4?0xb1a389:0xc4b69c;
    for(let i=-4;i<4;i++){
      const a=point(j,i),b=point(j+1,i),c=point(j+1,i+1),d=point(j,i+1);
      const col=i===-2&&j===3||i===1&&j===-4?0x7f7c67:cream;
      k.face(a,d,c,null,col,null,.878);
      k.face(a,c,b,null,col,null,.951);
    }
    const a=point(j,-4),b=point(j+1,-4);
    k.face(a,b,[b[0],.071,b[2]],[a[0],.038,a[2]],j%2?0x70655a:0x827563);
    const e=point(j,4),f=point(j+1,4),v=[e[0],e[1]-.107,e[2]+.011];
    k.face(e,f,[f[0],f[1]-.105,f[2]+.011],v,0x847764);
  }
  for(const n of sides){
    for(let i=-4;i<4;i++){
      const p=j=>point(n*5,j);
      const a=p(i),b=p(i+1),f=[n*1.908,.052,b[2]],g=[n*1.942,.038,a[2]];
      if(n>0&&i>=2)continue;
      k.face(a,b,g,null,i===-1?0x806958:0x938671);
      k.face(g,b,f,null,0x847764);
    }
    for(const j of [0,4]){
      const [x,y,z]=point(j*n,4);
      rod(k,[x,y-.039,z],[x+.071*n,y+.132,z+.027],.013,twine);
    }
  }
}

function sack(k,x,y,z,seed){
  const pink=seed%3===0;
  const a=pink?0xc99d9a:0xb4b1a3,b=pink?0xd9b4aa:0xd3d1be;
  const yaw=sin(seed*5)*24,h=.737+.073*cos(seed*3),v=.094*sin(seed);
  const q=frame(k,[x,y,z],yaw);
  rings(q,[[0,-.016,0,.159,.164],[0,.071,.004,.223,.186,a],
    [0,.26,-.009,.204,.213,b],[v*.36,.399,.011,.216,.196,b],
    [v*.72,h-.119,.018,.138,.155,a],[v,h-.025,0,.05,.057,b],
    [v,h,0,.04,.047,0x855d39],[v+.012,h+.069,.029,.091,.097,b]],8);
  q.face([-.107,.143,.195],[.108,.143,.195],[.094,.334,.217],[-.089,.334,.217],pink?0xb4584e:0x778776);
  q.box(0,.222,.208,.147,.017,.004,0xd6c09f);
  q.box(.01,.269,.216,.091,.016,.004,0xe1d6ad);
  rod(q,[v,h,0],[v+.164,h-.127,.118],.009,twine);
}

export function* yard(k,ground,block){
  const u=-3.519,v=-6.013,y=ground(u,v);
  const q=frame(k,[u,y,v]);
  for(const z of [-1.202,1.214]){
    for(const n of sides){
      const x=n*1.807;
      rod(q,[x,-.115,z],[x*.989,1.084,z],.051,wood);
      rod(q,[x,.995,z],[0,1.636,z],.039,hemp);
    }
    rod(q,[.011,-.119,z],[.037,1.708,z],.049,wood);
  }
  rod(q,[0,1.616,-1.21],[.011,1.631,1.21],.055,wood);
  for(const n of sides)block(u+n*1.849,v,.108,1.299,1.029);
  block(u,v-1.209,1.809,.109,1.599);
  block(u,v+.935,.115,.375,1.729);
  block(u,v,1.859,1.231,1.485);
  yield;
  canvas(q);
  q.box(.058,.046,.008,3.705,.094,2.48,0x79644e);
  q.box(.834,.358,.783,1.232,.061,.392,0x97704c);
  for(const n of sides)q.box(.834+n*.489,.209,.783,.093,.292,.344,wood);
  yield;
  for(let i=0;i<7;i++){
    const x=-5.879+i*.47,z=-4.14+.103*sin(i*7);
    sack(k,x,ground(x,z),z,i);
    if(i===3)yield;
  }
  block(-4.468,-4.14,1.648,.314,.878);
  for(let j=0;j<3;j++){
    const x=-4.86+j*.492;
    sack(k,x,y+.104,v-.382,j+4);
    sack(k,x,y+.104,v+.169,j+9);
  }
}
