import {rust} from './north-fuel-dials.js';
import {base} from './north-fuel-masts.js';
import {rod} from './north-moorings.js';
const {cos,sin,PI}=Math;
const edge=0x4e4a40,chip=0x9b8b72;
const tones=[0x9d3e32,0x736955,0x304866,0x46564c];

function* drum(k,x,z,i){
  const v=base+.044,p=(a,y,r)=>[x+r*cos(a),v+y,z-r*sin(a)];
  for(let j=0;j<16;j++){
    const a=j*PI/8,b=a+PI/8,r=.287;
    const uv=[rust[0]+rust[2]*j/16,rust[1],rust[2]/16,rust[3]];
    k.face(p(a,-.04,r),p(b,-.04,r),p(b,.843,r),p(a,.843,r),tones[i],uv);
    for(const y of [-.033,.245,.544,.826]){
      const coat=y<0||y>.8?edge:tones[i];
      const ridge=r+(y<0||y>.8?.011:.016);
      k.face(p(a,y-.009,r),p(b,y-.009,r),p(b,y,ridge),p(a,y,ridge),coat);
      k.face(p(a,y,ridge),p(b,y,ridge),p(b,y+.022,r),p(a,y+.022,r),coat);
    }
    k.face(p(a,.83,r),p(b,.83,r),[x,v+.83,z],null,tones[i]);
    if(j%4===3)yield;
  }
  const angle=i*4.85+1.59;
  const [a,b,c]=p(angle,.829,.182);
  k.barrel(a,c,[[b,.067,edge],[b+.011,.065,chip],[b+.032,.039]],8);
  k.box(a,b+.04,c,.019,.019,.054,edge);
  const [u,,w]=p(angle+PI,.22,.218);
  k.barrel(u,w,[[b,.027,edge],[b+.018,.025]],7);
  yield;
}
export function* can(k,x,z,q){
  const col=q?0xad9360:0x6e764b;
  k.box(x,base+.219,z,.308,.437,.177,col);
  for(const t of [-1,1]){
    const a=z+t*.093;
    for(const s of [-1,1]){
      rod(k,[x-.124,base+.221+s*.155,a],[x+.124,base+.221-s*.155,a],.011,col);
    }
    k.box(x,base+.224,a,.12,.042,.021,col);
  }
  for(let j=-1;j<=1;j++){
    const v=z+j*.048;
    rod(k,[x-.036,base+.433,v],[x+.008,base+.518,v],.013,col);
    k.box(x+.064,base+.517,v,.123,.028,.03,col);
    k.box(x+.115,base+.481,v,.03,.076,.03,col);
  }
  k.barrel(x-.098,z,[[base+.411,.04,edge],[base+.473,.04]],9);
  yield;
}
export function* stores(k,{row,col,arch,tiled},block){
  const x=tiled?-1.228:0,z=-row;
  k.place(x,0,z,0);
  for(const s of [-1,1]){
    yield* drum(k,.385*s,-.282,s===1?1:arch?2:0);
    if(tiled||arch)yield* drum(k,.385*s,.343,s===1?0:3);
    else yield* can(k,.361*s,.241,s>0);
  }
  block(x,z,1.411,1.262,base+.931);
  if(tiled){
    yield* can(k,.967,.331,true);yield* can(k,1.342,.288,false);
    block(x+1.147,z+.301,.691,.24,base+.535);
  }
  k.place(0,0,0,0);
}
