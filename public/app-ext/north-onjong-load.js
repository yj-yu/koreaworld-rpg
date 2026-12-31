// New furniture, rolled floor coverings and bedding tied in cloth.
import {sides} from './north-onjong-plots.js';
import {pine} from './north-onjong-paint.js';
import {rings} from './north-arm-poses.js';
import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const beam=0xceb28d,strap=0xffe6c7,leaf=0x57613e,ebony=0x4d3d32;

function parcel(k,x,y,z,tone,r){
  rings(k,[[x,y,z,r*.74,r*.608],[x,y+.081,z,r,r*.825,tone],
    [x,y+r*.63,z+.028,r*.92,r*.829,tone],
    [x,y+r*.95,z-.018,r*.267,r*.239,tone]],9);
  for(const s of sides){
    const p=[x+r*.219*s,y+r*.844,z-.014];
    rod(k,p,[x+r*.212*s,y+r*1.158,z+.032],.059,tone);
    k.face([x+s*.093,y+r,z],[x-s*.049,y+r,z],
      [x+r*.428*s,y+r*1.177,z+.108],null,tone);
  }
}

function cabinet(k){
  k.box(-.128,2.248,-2.877,1.408,1.933,.747,0xb4763f,pine);
  k.box(-.128,3.231,-2.877,1.51,.133,.838,0x844829);
  for(const s of sides){
    const x=-.128+s*.349;
    k.box(x,2.302,-3.249,.618,1.723,.072,0xda8941,pine);
    k.box(-.128+s*.088,2.225,-3.318,.047,.185,.071,ebony);
  }
  for(const x of [-.665,.391])k.box(x,2.267,-2.881,.078,2.11,.889,strap);
}

function mats(k){
  for(let i=0;i<3;i++){
    const x=.746,z=-1.162-i*.318,top=2.588+i*.163;
    const q=frame(k,[x,1.236,z],0,.024,.069);
    const h=top-1.236;
    rings(q,[[0,0,0,.163,.163],[0,h-.04,0,.163,.163,0xd4b279],
      [0,h,0,.161,.161,0xffd898],[0,h+.012,0,.056,.056,0xb97748]],10);
    for(const b of [.71,1.215])rings(q,
      [[0,b,0,.169,.169],[0,b+.058,0,.169,.169,0x793b2f]],10);
  }
}

export function* load(k){
  for(const s of sides){
    for(let j=0;j<4;j++)k.box(1.161*s,1.331+j*.184,-1.479,.086,.169,4.269,
      j%2?leaf:0x616c4f);
    for(let i=0;i<5;i++)k.box(1.218*s,1.572,.594-i*1.026,.069,.832,.087,0x393d32);
    k.box(1.16*s,1.996,-1.479,.126,.067,4.358,0x78805a);
    k.box(.933*s,.929,-3.613,.196,.108,.05,0xb52622);
  }
  k.box(0,1.61,-3.581,2.353,.704,.09,leaf);
  k.box(0,1.983,.628,2.362,1.495,.086,beam,pine);
  cabinet(k);yield;
  mats(k);
  k.box(-.258,1.572,-1.626,1.24,.605,1.585,0xa47545,pine);
  parcel(k,-.314,1.886,-1.693,0xbe5253,.602);
  parcel(k,-.623,1.26,-.177,0x50a59e,.523);
  parcel(k,.41,1.26,-.09,0xdea833,.582);
  yield;
}
