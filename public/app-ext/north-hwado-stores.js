// The long light strips on the far side of the farm track are an
// estimate of the stores. Only the middle north bay is open.
import {side,roof,door,beam,mud} from './north-hwado-paint.js';
import {stacks} from './north-hwado-load.js';
import {barrow} from './north-hwado-barrow.js';

const timber=0x725a43,dark=0x514132,stone=0x86816f,ash=0xb1a393;
const shades=[0xd8d6c6,0xf0eee5,0xc4c9c3,0xf4f1e3,0xe0decd,0xd2cfc1];
const walls=[0xb6a78d,0xbeb198,0x877766,0x968775,0xb7ad9e,0xa69b87];
const signs=[-1,1];

function gable(k,n,d,h,color){
  const z=d*n;
  k.face([-6.8*n,3.719,z],[6.8*n,3.719,z],[0,h-.085,z],null,color,side);
  k.front(0,4.382,z+n*.074,1.97,.736,dark);
  for(const x of [-.74,-.37,0,.37,.74])
    k.front(x,4.38,z+n*.085,.089,.76,ash);
}

// A rough concrete curb, lapped boards, vents below the eaves and
// two leaves of the heavy door. The corrugations run down the pitch.
function shell(k,d,i,open){
  const paint=walls[i],top=shades[i],h=5.884+.178*(i%3);
  for(const n of signs){
    k.box(n*6.65,1.925,0,.306,3.802,2*d,paint,side);
    k.box(n*6.704,.239,0,.393,.417,2*d+.397,stone,mud);
    k.box(n*6.812,3.556,0,.127,.131,2*d+.248,timber);
    for(let j=0;j<6;j++){
      const l=-d+(2*j+1)*d/6;
      k.box(n*6.838,1.937,l,.112,3.555,.154,dark);
    }
    for(let j=0;j<4;j++){
      const a=-d-.498+(2*d+.996)*j/4,b=a+d*.5+.249;
      k.face([n*7.47,3.672,a],[n*7.47,3.672,b],
        [0,h,b],[0,h,a],top,roof);
    }
    k.box(n*7.41,3.616,0,.116,.161,2*d+1.055,ash);
    const z=n*d;
    gable(k,n,d,h,paint);
    for(const a of signs){
      k.front(a*4.754,1.937,z,4.127,3.706,paint,side);
      k.box(a*2.776,1.894,z,.193,3.802,.359,dark);
      k.box(a*6.694,1.894,z,.213,3.802,.367,timber);
    }
    k.box(0,3.682,z,13.53,.244,.357,dark);
    if(n===1&&open){
      for(const m of signs){
        k.box(m*4.291,1.719,z+.133,2.895,3.309,.144,ash,door);
        k.front(m*3.114,1.584,z+.239,.139,.337,dark);
      }
      k.box(0,3.487,z+.419,6.549,.123,1.193,stone);
      k.box(0,3.293,z+.211,11.937,.093,.113,timber);
    }else{
      k.front(0,1.862,z,5.491,3.612,ash,door);
      k.front(0,1.816,z+n*.056,.143,3.415,dark);
      k.front(0,1.562,z+n*.062,1.124,.179,stone);
    }
  }
  k.box(0,h-.053,0,.364,.131,2*d+1.028,ash);
}

function* inside(k,block,x,z,d){
  const at=(u,v,w,l,h)=>block(x+u,z+v,w,l,h);
  at(0,-d,13.6,.264,5.88);
  k.box(0,.07,0,13.42,.068,d*2,0x9c8d78,mud);
  for(const n of signs){
    at(6.655*n,0,.396,d*2,3.68);
    at(n*4.58,d,4.023,.454,3.84);
    for(const a of [-.589,0,.585]){
      const v=a*d;
      k.box(4.864*n,1.927,v,.217,3.697,.247,timber,beam);
      k.box(3.286*n,3.675,v,6.721,.186,.189,dark);
      k.face([4.92*n,2.604,v],[4.92*n,2.881,v],
        [3.67*n,3.62,v],[3.218*n,3.62,v],timber,beam);
      yield* stacks(k,at,n,v,a>0);
    }
  }
}

export function* stores(k,block){
  for(const [i,[x,z,d]] of [
    [-108,-89,20],[-5.85,-87,18.7],[96,-86.7,18.43],
    [-111,93.5,21.41],[-1.7,96.66,19.68],[103.43,91.42,20.59]
  ].entries()){
    k.place(x,0,z,0);
    shell(k,d,i,i===1);
    if(i===1)yield* inside(k,block,x,z,d);
    else block(x,z,13.749,2*d+.339,5.8);
    yield;
  }
  barrow(k,block);
}
