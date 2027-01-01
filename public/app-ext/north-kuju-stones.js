// A pair of low stones is visible beside the approach in the south
// view. Their caps and relief are fitted to the scale of the vault.
import {rosette,bars,trail} from './north-kuju-grit.js';

const {sin,cos}=Math;
const edge=0x948977;

function base(k){
  k.box(0,.069,0,1.786,.083,.931,edge);
  k.box(0,.152,0,1.751,.084,.907,0xb4a591);
  k.box(0,.354,0,1.63,.32,.844,0x938a80);
  k.box(0,.526,0,1.72,.087,.901,0xc1b3a0);
  k.box(0,.584,0,1.689,.041,.88,0xaba08e);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,r=i%2?.816:.423;
    function point(x,y,z){return [x*cos(a)-z*sin(a),y,z*cos(a)+x*sin(a)];}
    for(let n=i%2?-1:-2;n<=(i%2?1:2);n++){
      const x=n*(i%2?.256:.317),w=i%2?.119:.144,v=r+.018;
      k.face(point(x-w,.214,v),point(x+w,.214,v),point(x+w,.481,v),point(x-w,.481,v),
        n%2?0xafa499:0xd4ccbf,n%2?bars:rosette,.812);
      for(const j of [-1,1]){
        const u=x+w*j;
        k.face(point(u,.214,v),point(u+.011*j,.194,r),point(u+.011*j,.483,r),point(u,.481,v),edge);
      }
    }
  }
  for(const x of [-.66,.66])k.box(x,.608,0,.072,.013,.085,0x60523d);
}

export function* approach(k,block){
  for(const n of [-1,1]){
    const x=n*6.185,z=9.712+n*.03;
    k.place(x,0,z,0);
    base(k);
    block(x,z,.89,.47,.61);
    yield;
  }
  for(const n of [0,180]){
    k.place(0,0,0,n);
    // The existing granite threshold ends at 7.72 m. Keep the flat
    // track inside the oval kerb, level with the grass across the cut.
    for(let j=0;j<13;j++){
      const point=(s,h)=>[s*(1.915+.126*sin(h*1.66+s*.24)),.086,7.706+h*1.32];
      k.face(point(-1,j+1),point(1,j+1),point(1,j),point(-1,j),0xfff8eb,trail);
    }
  }
  k.place(0,0,0,0);
}
