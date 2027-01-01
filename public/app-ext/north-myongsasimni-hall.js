import {lamp,band,signs,gate,slab,panes,led,poster} from './north-myongsasimni-finish.js';
import {lobby,flights} from './north-myongsasimni-flights.js';
import {grey,glass,blue,trim,steel,ink,marble,sides} from './north-myongsasimni-enamel.js';
import {platformSide} from './north-myongsasimni-return.js';
import {rod} from './north-moorings.js';

function ticket(k,block,d){
  const x=d*15.113;
  k.box(x,1.994,3.471,4.569,4.142,10.85,marble,slab);
  block(x,0,3.476,4.572,10.883,4.13);
  k.box(x,1.846,8.911,4.428,1.811,.135,glass);
  k.box(x,.985,9.092,4.469,.113,.554,0xb1916a);
  k.box(x,.536,8.921,4.433,.796,.192,0x837561);
  k.box(x,3.233,8.996,4.621,.914,.283,blue);
  k.front(x,3.228,9.143,4.511,.735,0xffffff,signs(3));
  for(const s of sides){
    const p=x+s*1.109;
    k.front(p,1.976,8.996,2.041,1.396,0xb4bbbc,panes);
    k.box(p,1.187,9.02,.734,.263,.047,ink);
    k.box(p,1.793,9.003,.191,.209,.055,steel);
    k.box(p+.812*s,1.287,9.146,.239,.424,.166,0x413936);
  }
  k.box(x,4.076,3.444,4.711,.168,10.879,0xa7957a);
  for(let j=0;j<5;j++){
    k.box(16.938*d,5.816,-9+j*4.424,.287,3.742,4.291,0x95a8b4,panes);
  }
}

function* ceiling(k){
  // Folded coffers with bright triangular panels. Allow enough
  // clearance above the two landings for the walking camera.
  for(let j=0;j<9;j++){
    const v=-13+j*2.812;
    for(let i=0;i<5;i++){
      const x=-16.814+6.726*i,w=6.711;
      const A=[x,7.729,v],B=[x+w,7.729,v],C=[x+w,7.729,v+2.795],D=[x,7.729,v+2.795];
      const P=[x+w*.36,8.564,v+1.456];
      k.face(A,B,P,null,0xd1cbbe);
      k.face(B,C,P,null,0xb5afa3);
      k.face(C,D,P,null,0xfffbec,lamp);
      k.face([x,7.728,v],[x+.038,7.728,v],[x+.038,7.728,v+2.776],[x,7.728,v+2.776],steel);
      k.face(D,A,P,null,0xaaa79d);
      k.box(x+.13,7.641,v+.071,.175,.153,.201,grey);
      k.face([x+.068,7.546,v],[x+.181,7.546,v],[x+.181,7.546,v+.145],
        [x+.068,7.546,v+.145],0xfff0cd,lamp);
    }
    yield;
  }
}
export function* hall(k,block,steps){
  k.place(0,0,0,0);
  yield* flights(k,block,steps);
  for(let i=-4;i<4;i++){
    const a=i*4.323,b=a+4.323;
    for(let j=-3;j<3;j++){
      const z=4.49*j;
      k.face([a,lobby,z+4.49],[b,lobby,z+4.49],[b,lobby,z],[a,lobby,z],0xece2cf,slab);
    }
    if(i%2===0)yield;
  }
  for(const d of sides){
    ticket(k,block,d);
    for(let j=-2;j<=2;j++){
      k.box(5.531*d,lobby+.006,j*4.274,.328,.009,3.273,0x9c8368);
    }
    k.box(d*7.887,2.455,-8.833,.708,4.814,.731,steel);
    block(d*7.887,0,-8.833,.708,.731,4.822);
    k.box(d*13.543,2.701,-10.228,4.431,1.338,.131,blue);
    k.box(d*9.136,2.711,-13.012,4.03,4.795,.137,0xd0e0da,gate);
    k.box(d*7.171,2.826,-13.176,.181,5.377,.316,steel);
    k.box(d*16.982,2.157,10.721,.249,4.434,3.653,marble);
    k.front(d*11.692,2.38,-12.976,8.933,3.756,0xc2b196,slab);
    yield;
  }
  k.box(0,4.71,-8.833,16.928,1.523,.626,blue);
  k.front(0,4.735,-8.506,12.311,1.461,0xffffff,band);
  k.box(0,3.917,-8.809,16.922,.112,.859,trim);
  k.box(0,5.553,-8.809,16.922,.172,.851,steel);
  for(let i=-4;i<=4;i++)k.box(i*1.991,5.856,-8.755,.048,.573,.052,steel);
  rod(k,[-8.487,6.141,-8.755],[8.487,6.141,-8.755],.04,0xb1916a);
  k.box(0,6.559,-9.456,14.657,2.194,.284,0x954b31);
  k.box(0,6.997,-9.324,3.972,1.288,.063,ink);
  for(const d of sides){
    k.front(0,7.003+.262*d,-9.279,.086,.095,0xffffff,led);
    k.box(d*10.835,6.417,-10.352,4.723,2.238,.218,ink);
    k.front(d*10.835,6.416,-10.224,4.528,2.058,0xfffdf1,poster);
    k.box(d*5.463,4.611,-13.058,2.619,.483,.122,blue);
    k.front(d*5.463,4.618,-12.971,2.538,.412,0xffffff,signs(2));
    for(const z of [-3.984,3.913])k.box(17.056*d,5.115,z,.186,.24,7.793,trim);
  }
  k.box(0,6.329,12.544,33.879,2.231,.135,0x7896a4,panes);
  yield* ceiling(k);
  yield* platformSide(k);
}
