// The cinema entrance opens down the centre aisle. The seats face
// the negative z direction. Keep space between rows for walking.
import {treads,sky} from './north-musan-print.js';

const wine=0x82232d,velvet=0xc03336,oxblood=0x4b2229;
const timber=0x9e6646,amber=0xf6c276,night=0x25232c;
const centre=22.6,spacing=.602;
// Each post ends inside the timber arm pad and the two rails below.
function support(k,x,z){
  const a=x-.033,b=x+.033,f=z+.188,r=z-.188,low=.407,high=.92;
  const paint=0x544049;
  k.front(x,.6635,f,.066,.513,paint,null,.72);
  k.face([b,low,r],[a,low,r],[a,high,r],[b,high,r],paint,null,.72);
  k.face([b,low,f],[b,low,r],[b,high,r],[b,high,f],paint,null,.72);
  k.face([a,low,r],[a,low,f],[a,high,f],[a,high,r],paint,null,.72);
}
function seats(k,block,x,z,i){
  const w=8*spacing;
  k.box(x,.299,z,w,.208,.345,night);
  k.box(x,.443,z+.16,w,.157,.194,oxblood);
  const panel=i%2?0xb53535:velvet;
  for(let j=0;j<9;j++){
    const u=x+(j-4)*spacing;
    support(k,u,z);
    k.box(u,.951,z,.081,.072,.53,0x785242);
    if(j===8)continue;
    const a=u+.042,b=u+spacing-.042,M=u+spacing*.5;
    k.box(M,.589,z-.069,.511,.166,.448,panel);
    // Slightly reclined seat backs with a shaped top and padded lip.
    const A=[a,.537,z+.128],B=[b,.537,z+.128];
    const C=[b,1.307,z+.29],D=[a,1.307,z+.29];
    const E=[a,.537,z+.039],F=[b,.537,z+.039];
    const G=[b,1.307,z+.161],H=[a,1.307,z+.161];
    k.face(A,B,C,D,panel,null,.53);
    k.face(F,E,H,G,velvet,null,.65);
    k.face(B,F,G,C,wine);
    k.face(E,A,D,H,wine);
    const l=[a+.051,1.353,z+.263],r=[b-.051,1.353,z+.263];
    k.face(D,C,r,l,0xdc4a42);
    k.face(G,H,l,r,velvet);
    k.face(C,G,r,null,wine);k.face(H,D,l,null,wine);
    k.front(M,1.119,z+.261,.162,.037,0xe0a688);
  }
  block(x,z,w+.053,.62,1.35);
}

export function* cinema(k,block){
  // A separate set of doors on the right leads to the screen. Only
  // the last stretch at the back has a low ceiling under the balcony.
  k.box(centre,.211,-10.791,16.6,.036,14.72,0x624444);
  k.box(centre,.247,-10.061,1.82,.035,11.319,0x933032);
  k.box(centre,2.18,-17.908,16.87,4.24,.491,night);
  k.box(centre,2.206,-17.515,8.919,3.362,.311,0x121922);
  k.front(centre,2.243,-17.327,8.679,3.086,0xffffff,sky);
  k.box(centre,.32,-16.862,13.86,.28,1.034,timber,treads);
  k.box(centre,.486,-16.941,13.97,.111,.969,0xb78160);
  block(centre,-17.11,16.52,1.497,4.31);
  for(const side of [-1,1]){
    const u=centre+side*8.306;
    k.box(u,2.185,-10.101,.468,4.24,15.948,0xc9af91,treads);
    block(u,-10.101,.47,15.951,4.28);
    k.box(u-side*.185,1.004,-10.108,.24,1.763,15.92,0x8e4a37,treads);
    k.box(u-side*.275,1.937,-10.11,.219,.108,15.92,0xe7bb85);
    for(let j=0;j<8;j++){
      const z=-16.441+1.803*j;
      k.box(u-side*.281,2.881,z,.162,1.94,.109,0x684938);
      if(j%2===0){
        k.box(u-side*.39,2.668,z-.568,.181,.588,.25,0x513736);
        k.box(u-side*.486,2.688,z-.568,.066,.497,.193,0xffdeb1);
      }
    }
    for(let j=0;j<11;j++){
      const x=centre+side*(4.642+j*.304);
      k.box(x,2.188,-17.522+(j%2)*.076,.329,3.817,.377,j%2?wine:0x632130);
    }
    for(const v of [-15,-8.3]){
      k.box(u-side*.539,3.43,v,.57,.857,.606,night);
      k.box(u-side*.841,3.44,v,.056,.714,.464,0x373437);
    }
    k.box(centre+side*.86,.272,-10,.096,.031,11.23,amber);
  }
  yield;
  // Banks of upholstered seats, five cross aisles and small markers
  // on the carpet edge. No text from the posters is put on the screen.
  for(let i=0;i<5;i++){
    const z=-6.507-i*1.816;
    for(const side of [-1,1]){
      seats(k,block,centre+side*(1.276+spacing*4),z,i);
      k.box(centre+side*1.172,.431,z,.181,.47,.429,oxblood);
      k.box(centre+side*1.172,.474,z+.215,.127,.135,.037,amber);
    }
    yield;
  }
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const x=centre+(i-2)*3.22,z=-7.617-j*2.013;
    k.box(x,4.21,z,1.585,.111,.44,0x7e6552);
    k.box(x,4.14,z,1.487,.06,.335,0xffecd1);
  }
  for(const x of [-1,0,1]){
    k.box(centre+x*4.863,2.955,-5.703,2.21,.11,.333,0x756a61);
    k.box(centre+x*4.863,2.888,-5.703,2.111,.069,.27,0xffeed7);
  }
}
