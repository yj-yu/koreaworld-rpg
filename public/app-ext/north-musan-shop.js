// The six shelves at the back carry the repeated lines of stock.
// Products on the counters can be seen from above and from both aisles.
import {groceries,aisle,seed} from './north-musan-print.js';

const white=0xf2eddd,steel=0x89969b,shelf=0xcdbf9e;
function counter(k,block,x,z,w){
  k.box(x,.585,z,w,.811,.94,0x967553);
  k.box(x,.592,z,w-.04,.622,.97,0x81b5b9);
  k.box(x,1.029,z,w+.112,.112,1.068,white);
  for(const s of [-1,1]){
    k.box(x+s*(w/2-.109),.592,z,.131,.666,.987,steel);
    k.box(x+s*(w/4),.592,z,.057,.654,.984,white);
  }
  block(x,z,w+.1,1.03,1.1);
}
function stock(k,block,x,z,w){
  k.box(x,1.337,z,w,2.3,.583,shelf);
  k.front(x,1.323,z+.315,w-.05,2.07,0xffffff,groceries);
  for(let i=0;i<4;i++)k.box(x,.298+i*.687,z+.133,w,.07,.749,white);
  for(const sign of [-1,1])k.box(x+sign*(w/2-.047),1.335,z,.088,2.312,1,steel);
  block(x,z,w,.944,2.46);
}

// A fluted shoulder, narrow neck and rim. Some bottles are shown in
// front of their cartons so the rows stay deep without a full grid.
function bottle(k,x,z,tall,base){
  const paint=tall?0x26744e:0xe9b52e;
  const t=tall?.424:.334;
  const r=tall?.057:.078;
  k.barrel(x,z,[[base,r*.84,paint],[base+.027,r,paint],[base+t*.664,r,paint],
    [base+t*.79,.032,paint],[base+t*.92,.032,tall?0xe4ce87:0xa8412c],[base+t,.042]],6);
  // Three printed faces follow the hexagonal bottle, with no free
  // edges sticking past its shoulders when seen from the side.
  // Include a small allowance for quantization across the entire plot.
  const point=(i,h)=>[x-(r+.0034)*Math.cos(i*Math.PI/3),base+h*t,
    z+(r+.0034)*Math.sin(i*Math.PI/3)];
  for(let i=0;i<3;i++){
    const art=[seed[0]+i*seed[2]/3,seed[1],seed[2]/3,seed[3]];
    k.face(point(i,.24),point(i+1,.24),point(i+1,.544),point(i,.544),0xffffff,art);
  }
}
function crate(k,x,z,tall){
  const cardboard=tall?0x608b72:0xc79c51;
  k.box(x,1.195,z,.926,.212,.325,cardboard);
  k.front(x,1.189,z+.171,.369,.14,0xffffff,seed);
  for(let j=0;j<5;j++)bottle(k,x+(j-2)*.176,z,tall,1.275);
}
function table(k,block,x,z){
  counter(k,block,x,z,4.962);
  for(const side of [-1,1])crate(k,x+1.771*side,z-.175,side>0);
  for(let i=-5;i<=5;i++){
    bottle(k,x+i*.202,z+.267,i>0,1.087);
    if(i%2===0)k.box(x+i*.207,1.299,z-.104,.374,.409,.27,i>0?0x739355:0xdab858);
  }
}

function soaps(k,x,z){
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const u=x+.581*side+i*side*.316;
      k.box(u,1.25,z,.299,.33,.499,i%2?0x73959e:0xa9b583);
      k.front(u,1.258,z+.261,.26,.151,white);
      k.box(u,1.415,z-.119,.24,.069,.2,0xebe1cd);
      k.box(u,1.171,z+.353,.287,.154,.156,i%2?0xbb7684:0xebc062);
    }
  }
  k.box(x-.04,1.345,z-.067,.736,.526,.43,0xb3c6b7);
  k.front(x-.034,1.359,z+.159,.54,.164,white);
  k.box(x,2.433,z,1.628,.536,.713,0x37808e);
  k.front(x,2.433,z+.37,1.591,.51,0xffffff,aisle);
  k.place(x,2.433,z,180);
  k.front(0,0,.369,1.596,.51,0xffffff,aisle);
  k.place(0,0,0,0);
  for(const v of [-1,1])k.box(x+v*.631,2.862,z,.037,.351,.043,steel);
}

export function* shop(k,block){
  // Columns line up with the projecting window bay. Leave the long
  // aisle from the doors to the back shelves free for both directions.
  k.box(-13.75,1.568,-18.196,44.32,2.836,.187,white);
  for(const z of [-4,-10.02,-15.986]){
    for(const x of [-32.92,-24.85,-16.778,-8.715,-.645,7.425]){
      k.box(x,2.941,z,2.584,.102,.447,steel);
      k.box(x,2.878,z,2.431,.055,.32,0xfff9e6);
    }
    k.box(-14.07,2.927,z-.814,44,.187,.179,white);
  }
  for(const x of [-25.067,-16.917,-8.894,6.801]){
    for(const z of [-14.891,-4.76]){
      k.box(x,1.597,z,.476,2.856,.47,white);
      k.box(x,.446,z,.504,.516,.505,0x7798a0);
      k.box(x,2.796,z,.694,.358,.674,steel);
      block(x,z,.493,.493,2.934);
    }
  }
  yield;
  for(let j=0;j<6;j++)stock(k,block,-32.629+7.31*j,-17.58,6.93);
  for(const x of [-30.364,-22.23,-14.172,-6.084]){
    counter(k,block,x,-12.457,4.972);
    k.box(x,1.439,-12.457,4.848,.692,.779,0x84694d);
    k.front(x,1.458,-12.049,4.8,.685,0xffffff,groceries);
    k.place(x,0,-12.457,180);
    k.front(0,1.458,.41,4.8,.685,0xffffff,groceries);
    k.place(0,0,0,0);
  }
  yield;
  counter(k,block,-6.15,-6.46,4.785);
  soaps(k,-6.15,-6.46);
  yield;
  table(k,block,3.542,-6.475);
  yield;
  counter(k,block,3.541,-12.46,4.962);
  for(let i=-2;i<=2;i++)crate(k,3.541+i*.941,-12.377,i>0);
  yield;
}
