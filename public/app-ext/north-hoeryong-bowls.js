// Steel bowl, buckwheat strands, cucumber and pear. The smaller
// dishes sit past the ends of the spoon and the pair of chopsticks.
import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {sill} from './north-hoeryong-pavement.js';
import {booths} from './north-hoeryong-tables.js';
const {sin,cos,PI}=Math;
const metal=0x8c8b86,silver=0xc4c4bd,china=0xe5ebdc,soup=0xbc975f;

function bowl(k){
  // A thin rolled edge around a second, recessed surface.
  rings(k,[[0,0,0,.06,.06],[0,.012,0,.06,.06,metal],
    [0,.029,0,.098,.098,0xddd7c9],[0,.077,0,.135,.135,0x858987],
    [0,.108,0,.144,.144,silver],[0,.111,0,.139,.139,0xf4f0e4],
    [0,.089,0,.132,.132,0xa8a292],[0,.087,0,.131,.131,soup]],16);
  rings(k,[[0,.085,0,.092,.081],[0,.107,0,.083,.075,0x988052],
    [0,.128,0,.054,.055,0xb5925b]],10);
  for(let j=0;j<7;j++){
    const point=i=>{
      const r=.095-.006*j,t=PI*i/7+.609*j;
      return [r*cos(t),.089+.0064*j+.005*cos(t*3+.57*j),r*.92*sin(t)];
    };
    for(let i=0;i<14;i++){
      const a=point(i),b=point(i+1);
      k.face(a,b,[b[0],b[1]+.0034,b[2]],[a[0],a[1]+.0034,a[2]],
        j%2?0xddc188:0xf1d8a7);
    }
  }
  rings(k,[[-.082,.087,.052,.034,.027],[-.082,.097,.052,.031,.024,0xf3edd0],
    [-.082,.1,.052,.014,.012,0xfdf7df],[-.082,.102,.052,.014,.011,0xeca932]],9);
  frame(k,[.016,.135,.005],-16).box(0,0,0,.103,.009,.048,0x915a47);
  for(let j=0;j<3;j++){
    const v=j*.011-.011;
    rod(k,[-.068,.118,.067+v],[.056,.146,-.057+v],.0058,j%2?0x609348:0xb8b95a);
  }
  frame(k,[.025,.152,.009],29).box(0,0,0,.085,.008,.039,0xffecc0);
}

export function* supper(k){
  const [x,z]=booths[0],h=sill+.781;
  const t=97*PI/180;
  const x0=x+.477*sin(t),z0=z-.477*cos(t);
  bowl(frame(k,[x0,h,z0],97));
  yield;
  for(const [u,v,c] of [[-.217,-.12,0x972f21],[-.093,.274,0xc1b6a6]]){
    const a=x0+u,b=z0+v;
    k.barrel(a,b,[[h,.049,china],[h+.032,.082,0xb1b8b8],[h+.039,.082]],10);
    k.barrel(a,b,[[h+.04,.061,c],[h+.041,.061]],8);
  }
  for(let i=0;i<6;i++){
    k.box(x0-.203+.029*sin(i),h+.046,z0-.121+.028*cos(i),.029,.019,.026,i%2?0xb94828:0xe38854);
  }
  const x1=x+.077,v1=z-.217;
  k.barrel(x1,v1,[[h,.036,silver],[h+.111,.042,china],[h+.122,.043]],9);
  k.barrel(x1,v1,[[h+.122,.034,0x605745],[h+.123,.034]],8);
  yield;
}
