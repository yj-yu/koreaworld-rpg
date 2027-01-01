// Join the two sloping walks and the central steps on the landing.
// The paved part of the forecourt sits on the same level patch of
// the relief tile. Stop before the road embankment starts to rise.
import { lobby, deck } from './north-huichon-form.js';
import { grit, stone, leaves, fern, bush, banner } from './north-huichon-paint.js';
const {abs,cos,sin,PI,ceil}=Math;
const pavement=.064,top=deck+.054,edge=4.012,tread=.364,steps=9;
const half=4.677,left=5.419,end=16.23,rise=(top-pavement)/steps;
const marble=0xe4e4df,grey=0x888b88,cream=0xefede4,sides=[-1,1];
const ramp=u=>top-(u-left)*(top-pavement)/(end-left);

export function floor(u,v){
  const a=abs(u-lobby);
  if(v>=-.02&&v<=edge&&a<=left+.001)return top;
  if(v>=edge&&v<=edge+tread*steps&&a<=half+.016)return top-rise*ceil((v-edge)/tread);
  if(v>=1.472&&v<=3.74&&a>=left&&a<=end)return ramp(a);
  if(v>=0&&v<=30&&u>=-18&&u<=26)return pavement;
  if(v>30&&v<=41&&a<=5.4)return pavement;
}

function paving({face,box},bound){
  function slab(x,z,w,d,t,col,art){
    face([x,t,z+d],[x+w,t,z+d],[x+w,t,z],[x,t,z],col,art);
  }
  for(let i=0;i<8;i++)for(let j=0;j<6;j++){
    const dye=[0xdad7d4,0xe1ddd8,0xe8ded0,0xe8e3dc][(i*19+j*3+i*j)%4];
    slab(-18+5.5*i,j*5,5.5,5,pavement,dye,grit);
  }
  for(let i=0;i<2;i++)slab(lobby-5.4,30+i*5.5,10.8,5.5,pavement,0xe0dcd7,grit);
  for(let i=0;i<4;i++)slab(lobby-left+i*left/2,0,left/2,edge,top,0xfffdf8,stone);
  for(let j=0;j<steps;j++){
    const z=edge+tread*j,y=top-j*rise;
    box(lobby,y-rise/2,z-.015,2*half,rise,.062,grey);
    box(lobby,y-.05,z-.025,2*half,.109,.081,marble,stone);
    if(j===steps-1)continue; // The last riser meets the asphalt.
    for(let i=0;i<8;i++){
      const x=lobby-half+i*half/4,t=y-rise;
      slab(x,z,half/4-.008,tread,t,i%2?0xffffff:0xf3f3f2,stone);
    }
  }
  for(const k of sides){
    const x=lobby+k*(half+.385);
    box(x,(top+.109)/2,5.61,.718,top+.072,3.435,marble,stone);
    box(x,top+.062,5.61,.76,.112,3.489,cream);
    bound(x,5.61,.374,1.735,0,top+.116);
    const a=lobby+left*k,b=lobby+end*k;
    const point=(u,v,h=0)=>[lobby+k*u,ramp(u)+h,v];
    const p=[point(left,3.74),point(end,3.74),point(end,1.472),point(left,1.472)];
    face(...(k>0?p:p.reverse()),marble,stone);
    for(const z of [1.472,3.74]){
      face([a,-.041,z],[b,-.041,z],[b,pavement,z],[a,top,z],grey);
      for(let i=0;i<10;i++){
        const A=left+(end-left)*i/10,B=A+(end-left)*.1-.013;
        const v=z===1.472?z-.16:z;
        face(point(A,v+.16,.119),point(B,v+.16,.119),point(B,v,.119),point(A,v,.119),cream);
        for(const d of [v,v+.16]){
          const C=point(A,d,.119),D=point(B,d,.119);
          face([C[0],0,d],[D[0],0,d],D,C,0xe2e0da,stone);
        }
      }
      const x=lobby+k*(left+end)/2;
      // Keep the sloping wall solid at walking height.
      for(let i=0;i<5;i++){
        const a=(end-left)*.1,q=left+(2*i+1)*a;
        bound(x+k*2*a*(i-2),z+(z===1.472?-.08:.08),a,.076,0,ramp(q-a)+.127);
      }
    }
  }
}

function* planting(kit,bound){
  const {box,barrel,front,place}=kit;
  const bloom=[];
  function spray(x,y,z,w,h,angle,tint,art){
    for(let j=0;j<3;j++){
      place(x,y,z,angle+60*j);
      front(0,h*.5,0,w,h,tint,art);
    }
    place(0,0,0,0);
  }
  let n=0;
  for(const k of sides){
    for(const [i,[u,v,h,r,col]]of [
      [5.05,3.58,1.55,.383,0x7c4841],[4.31,3.354,1.325,.31,0x875649],
      [3.57,3.143,1.213,.296,0x659490],[2.9,3.399,.954,.297,0xcaa869],
      [2.202,3.64,.766,.27,0xd6bd8e],[1.571,3.42,.697,.246,0xc49a68]
    ].entries()){
      const x=lobby+k*u,t=top+r*1.486;
      barrel(x,v,[[top,r*.68,col],[t-.126,r*.95,0x5f4034],[t-.092,r*1.04,col],
        [t,r*1.1,0x644336],[t+.012,r*.85]],10);
      bound(x,v,r,r,top,t+.34);
      for(let j=0;j<5;j++){
        const p=PI*2*j/5+n;
        const f=x+r*.87*cos(p),g=v+r*.87*sin(p);
        spray(f,t,g,r*(2.34-j*.123),h*(1-j*.089),n*9,0xf2eddd,i<3?fern:leaves);
        if(i>=3&&j%2)bloom.push([f,t+h*(.96-j*.09),g,i]);
      }
      n++;
    }
    const x=lobby+k*6.4;
    box(x,.4,5.61,1.9,.75,1.95,marble,stone);
    box(x,.804,5.61,2,.17,2.07,cream);
    box(x,.898,5.61,1.83,.044,1.898,0x685942);
    bound(x,5.61,1,1.034,0,1.36);
    hedge(x,.904,5.61,1.06,.715);
    for(let i=0;i<6;i++){
      const x=lobby+k*(8.45+i*1.61),z=5.63+.18*sin(i);
      hedge(x,.05,z,.98,.7+.22*sin(4*i));
      bound(x,z,.65,.65,0,.761);
    }
    yield;
  }
  function hedge(x,y,z,r,h){
    const green=0x596534;
    barrel(x,z,[[y,.58*r,0x424c27],[y+.28*h,.95*r,green],[y+.675*h,.83*r,0x687843],[y+.86*h,.46*r]],9);
    for(let j=0;j<8;j++){
      const a=PI*j/4;
      spray(x+.706*r*cos(a),y+.217*h,z+.706*r*sin(a),.913*r,.831*h,11*j,0xf8edcb,bush);
    }
  }
  return ()=>{
    for(const [x,y,z,i]of bloom)for(let k=0;k<5;k++){
      const a=x+cos(k*1.4)*.15,b=z+sin(k*1.4)*.17,t=y+.085*cos(k*3+i);
      const red=i===4?0xf4de77:0xb52c31;
      barrel(a,b,[[t-.039,.039,red],[t+.032,.068,0xf89877],[t+.061,.027]],5);
    }
  };
}

function standard({barrel,face},bound){
  const x=lobby-8.61,z=7.89;
  barrel(x,z,[[pavement,.246,grey],[.236,.207,marble],[.333,.059,0xaab3bc],
    [11.29,.033,0xd5b565],[11.36,.066,0xd5b565],[11.43,.01]],9);
  bound(x,z,.173,.173,0,11.43);
  // The cloth hangs close to the pole in the photograph. Let the
  // folds get deeper away from the luff.
  function hem(u,t){
    const k=sin(u*PI*4.6+t*.71);
    return [x-u*(.591+.187*t)-.16*u*k,11.072-t*1.28-u*1.696+.076*k*u,z+.177*k*u+.029];
  }
  for(let i=0;i<18;i++)for(let j=0;j<3;j++){
    const u=i/18,v=(i+1)/18,h=j/3,b=(j+1)/3;
    const tile=[banner[0]+4*(i+1),banner[1]+j*12,-4,12];
    // A folded patch is not planar. Each triangle has its own normal.
    const [l,t,w,d]=tile;
    const A=hem(v,b),B=hem(u,b),C=hem(u,h),D=hem(v,h);
    face(A,B,C,null,0xffffff,tile);
    face(C,D,A,null,0xffffff,[l+w,t+d,-w,-d]);
  }
}

export function* forecourt(kit,bound){
  paving(kit,bound);
  standard(kit,bound);
  yield;
  return yield* planting(kit,bound);
}
