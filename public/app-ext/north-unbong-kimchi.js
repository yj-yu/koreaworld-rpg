import {porcelainJar} from './north-unbong-blue.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const red=0xaf3327,orange=0xee6526,leaf=0xe6b846;
const ivory=0xfff0c1,yellow=0xebd677,lime=0xaebb46;
const {sin,cos,PI}=Math;

function tub(k,x,z,r,h,c,d,food){
  k.barrel(x,z,[[.002,r*.789,c],[h*.34,r*.844,c],
    [h-.043,r*.959,d],[h-.028,r,c],[h,r*.992,d],
    [h,r*.906,c],[h*.673,r*.854,food],[h*.611,r*.7]],16);
}

// Split lengthwise. The stem ends are thickest. On the prepared
// leaves, the pale ribs show through streaks of pepper paste.
function half(k,x,y,z,t,spiced){
  const c=cos(t),s=sin(t);
  const p=(u,v,h)=>[x+c*u-s*v,y+h,z+s*u+c*v];
  for(let j=-2;j<=2;j++){
    const a=.028*j,h=.055-.0052*j*j,l=.087+.018*cos(7.271*j);
    const col=spiced?(j%2?orange:0xe7a036):j%2?yellow:ivory;
    k.face(p(a-.014,l,h),p(a+.014,l,h),p(a*.594+.013,-.121,h*.73),
      p(a*.594-.013,-.121,h*.73),col,null,.83);
    k.face(p(a-.017,l+.037,0),p(a+.017,l+.037,0),p(a+.014,l,h),
      p(a-.014,l,h),spiced?red:lime);
    k.face(p(a*.594-.013,-.121,h*.73),p(a*.594+.013,-.121,h*.73),
      p(a*.73+.014,-.137,0),p(a*.73-.014,-.137,0),spiced?orange:ivory);
    if(!j||j===2)rod(k,p(a,-.097,h+.002),p(.82*a,.076,h+.005),.008,spiced?0xffc75f:ivory);
    if(Math.abs(j)===2){
      const u=a*1.212;
      k.face(p(u,l,h),p(u*1.28,l,0),p(u*.812,-.13,0),p(u*.661,-.121,h*.73),spiced?orange:leaf);
    }
  }
}

export function* board(k){
  // The slats span the slight fall across the packed yard.
  k.box(0,-.071,0,2.946,.137,2.088,0x8b6d4f);
  for(const x of [-1.32,1.32])k.box(x,-.137,0,.114,.16,1.931,0x805a37);
  for(let j=-10;j<=10;j++)k.box(0,-.014,j*.099,2.976,.027,.098,j%2?0xe4bc7c:0xd3a45e);
  for(const x of [-1.381,1.381])k.box(x,.003,0,.058,.009,2.091,0x915333);
  yield* porcelainJar(k);
  tub(k,0,0,.515,.207,red,0xf25d37,0xa92919);
  for(let i=0;i<8;i++){
    const t=i*PI/4;
    half(k,.303*cos(t),.141,.309*sin(t),t+.28,true);
  }
  yield;
  for(let j=0;j<32;j++){
    const x=.179*cos(13.28*j),z=.175*sin(6.91*j);
    const y=.158+.024*cos(4*j);
    k.box(x,y,z,.046,.043,.04,j%5?0xbc3821:leaf);
  }
  // A blue basin of drained cabbage, and a smaller one of radishes.
  tub(k,-.59,.612,.369,.211,0x245394,0x438bc2,ivory);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
    half(k,-.59+.15*i,.149+(1-Math.abs(i*j))*.043,.605+.161*j,.27*i+.22,false);
  for(let j=-1;j<=1;j++)half(k,-.617+.128*j,.248,.613,-.692,false);
  yield;
  tub(k,.765,.661,.292,.188,0x336965,0x6f9490,0xc48c52);
  for(let j=-3;j<=3;j++){
    const u=.765+.149*sin(5*j),v=.661+.13*cos(j*4);
    rings(k,[[u,.113,v,.018,.039],[u+.014,.173,v,.052,.071,ivory],
      [u+.029,.232,v,.047,.051,0xb2cb6a],[u+.011,.257,v,.029,.035,lime]],7);
  }
  for(let j=-4;j<=4;j++){
    const z=.519+.024*j;
    rod(k,[1.218,.022,z],[1.176,.057,z+.186],.009,ivory);
    rod(k,[1.176,.057,z+.186],[1.23+.037*j,.045,z+.411],.011,0x539442);
  }
}
