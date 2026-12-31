import {source} from './north-kimchaek-kit.js';
import {sides,steel,grey,trim} from './north-myongsasimni-enamel.js';
import {lamp,bloom,grass,bough} from './north-myongsasimni-finish.js';
import {rod} from './north-moorings.js';

const {sin,cos,PI}=Math;
const bark=0x62513b;
function lampPost(k,x,v,dir){
  k.barrel(x,v,[[.064,.316,grey],[.192,.292,grey],[.528,.176,steel],[3.521,.131,steel],
    [8.125,.092,grey],[8.613,.083]],9);
  for(const d of sides){
    rod(k,[x,8.035,v],[x+1.046*d,8.711,v-.25*dir],.042,grey);
    rod(k,[x,8.553,v],[x+2.247*d,8.881,v-.484*dir],.061,steel);
    k.box(x+2.298*d,8.887,v-.467*dir,1.113,.137,.519,grey);
    k.box(x+2.298*d,8.791,v-.467*dir,1.057,.076,.451,trim,lamp);
  }
}
// Point list for both the branching habit and its summer canopy.
function* tree(k,x,z,s,rand,leaf){
  k.barrel(x,z,[[.061,.223,0x514233],[.495,.152,bark],[2.42,.128,bark],[3.467,.09]],7);
  for(let i=0;i<8;i++){
    const t=i*2.397,r=s*(2.165-i*.211+rand()*.212);
    const p=[x,2.605+i*.118,z],y=3.854+s*(i*.278+rand()*.469);
    const a=[x+sin(t)*r*.581,y-.747,z+cos(t)*r*.561];
    const b=[x+sin(t+.126)*r,y,z+cos(t+.126)*r];
    rod(k,p,a,.067,bark);
    rod(k,a,b,.041,bark);
    rod(k,a,[a[0]+.397*cos(t),y+.044,a[2]-.362*sin(t)],.027,bark);
    leaf.push([b,s*(.883+.382*rand())]);
  }
  yield;
}

export function* margin(k,block,leaf){
  const rand=source(802484);
  for(const d of sides){
    for(const x of [36.531,79.567]){
      const u=d*x;
      lampPost(k,u,51.661,d);
      yield;
    }
    for(const q of [33.178,47.241,61.304,75.367]){
      const x=d*q,z=68.122;
      k.box(x,.112,z,2.014,.168,2.219,0xa79078);
      k.box(x,.18,z,1.794,.061,2.036,0x6b553d);
      block(x,0,z,.424,.432,6.513);
      yield* tree(k,x,z,.839+rand()*.292,rand,leaf);
    }
  }
}
function tuft(k,[x,y,z],r,shade,rand){
  const p=[],h=r*.787;
  for(let j=0;j<7;j++){
    const a=2*j*PI/7,w=r*(.751+.446*rand());
    p.push([x+cos(a)*w,y+(.5-rand())*h*.64,z+sin(a)*w]);
  }
  for(let i=0;i<7;i++){
    const a=p[i],b=p[(i+1)%7];
    k.face(b,a,[x+.18*r,y+h,z],null,shade,null,.827);
    k.face(a,b,[x,y-.542*h,z],null,0x4e662e);
    const fringe=([u,t,v],w)=>[x+(u-x)*w,t+.069*h,z+(v-z)*w];
    k.face(fringe(a,.831),fringe(b,.831),fringe(b,1.246),fringe(a,1.231),shade,bough);
    const q=([u,t,v])=>[x+(u-x)*.486,t*.46+y*.54+.602*h,z+(v-z)*.476];
    k.face(a,b,q(b),q(a),shade,bough,.785);
  }
}
const flowers=[0xc69c25,0xe5c536,0xf2b928,0xa94731,0xc16b33,0xc54626];
function* strip(k,d,rand){
  for(let i=0;i<12;i++){
    const x=(35.161+i*4.015)*d;
    k.box(x,.367,51.598,4.028,.304,2.031,i%2?0x69762e:0x687633);
    for(const s of sides){
      k.box(x,.367,51.598+s*1.018,4.019,.215,.209,0x607035);
      for(let j=0;j<4;j++){
        const a=x-2.013+j*1.006,b=a+1.012,v=51.598+s*1.134;
        k.face([a,.329,v],[b,.329,v],[b,.608,v+s*.057],[a,.606,v+s*.044],0x788438,grass);
      }
    }
    yield;
  }
  for(let i=0;i<73;i++){
    const x=(33.491+i*.661)*d,group=Math.floor(i/11)%2;
    for(let j=-1;j<=1;j++){
      const z=51.598+.718*j;
      const y=.459+.056*rand();
      for(let l=0;l<3;l++){
        const u=x+(rand()-.5)*.561,v=z+(rand()-.5)*.585;
        const h=y+.082+.041*rand(),r=.137+.101*rand();
        const c=flowers[group*3+Math.floor(rand()*3)];
        k.face([u-r,h-.053,v],[u,h,v+r],[u+r,h+.063,v],[u,h+.047,v-r],c,bloom);
        k.face([u-r,h-.065,v+.083],[u+r,h-.065,v-.061],
          [u+r,h+.098,v-.021],[u-r,h+.084,v+.111],c,bloom);
      }
    }
    if(i%4===3)yield;
  }
}
export function* foliage(k,leaf){
  const rand=source(17974455);
  for(const [p,r]of leaf){
    tuft(k,p,r,rand()<.5?0x65843f:0x7e9346,rand);
    yield;
  }
  for(const d of sides)yield* strip(k,d,rand);
}
