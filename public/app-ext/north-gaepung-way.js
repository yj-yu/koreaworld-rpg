// The straight section of w239436384 between two irrigated rice
// parcels. Feather the cart tracks into the ordinary 3.2 m lane.
import {sod,flow,track,seeds} from './north-gaepung-print.js';
import {bicycle} from './north-parked-bike.js';
import {rod} from './north-moorings.js';
const {sin,abs,min,max,floor}=Math;
const bank=0xcbaf74,reed=0xa0ae57,mud=0xa68760;
const end=86;
const crossings=[-38,1.64,51];
const section=[[1.574,.111],[1.852,.124],[2.36,.067],[2.78,.183],
  [3.04,.173],[3.328,.053],[4.009,.058],[4.438,.179],
  [4.681,.162],[5.15,.064],[5.532,.026]];
const wave=x=>.04*sin(x/3)+.026*sin(x*.811);
const at=x=>x< -55? -2.016:x< -7?-3.9-.021*(x+55):x<0?-4.918-.154*(x+7):-6-.014*x;

function bankPoint(land,x,z,h){
  return [x,land(x,z)+h,z];
}

function* wheelway(k,land){
  const cross=(x,s)=>bankPoint(land,x,s*1.591,.117);
  for(let u=-end;u<end;u+=4){
    for(let j=0;j<2;j++){
      const x=u+j*2;
      const art=[track[0],track[1]+(1-j)*92,track[2],92];
      k.face(cross(x,-1),cross(x,1),cross(x+2,1),cross(x+2,-1),0xfff6e9,art);
    }
    if((u+end)%24===0)yield;
  }
}
function* ditch(k,land){
  const tone=[mud,bank,reed,bank,mud,0x889d87,0xb59d74,bank,reed,mud];
  let prev;
  for(let x=-end;x<=end;x+=2){
    const row=section.map(([z,h],j)=>bankPoint(land,x,
      z+(j===0?0:wave(x)),h));
    if(prev)for(let j=0;j<row.length-1;j++){
      const v=j===5;
      k.face(prev[j+1],row[j+1],row[j],prev[j],tone[j],v?flow:sod,v?.97:.933);
    }
    prev=row;
    if((x+end)%32===0)yield;
  }
  // On the north side the boundary steps away from the road near
  // the centre of the field. Continue the same verge up to that turn.
  for(let i=-84;i<84;i+=3){
    const a=i,b=i+3;
    const edge=(x,f)=>bankPoint(land,x,-1.59+(at(x)+1.59)*f,f>.95?.041:.116);
    k.face(edge(a,0),edge(b,0),edge(b,.46),edge(a,.46),0xd4b880,sod);
    k.face(edge(a,.46),edge(b,.46),edge(b,1),edge(a,1),0xc6b171,sod);
  }
}
function boards(k,land,x){
  const y=land(x,3.631)+.22;
  for(const s of [-1,1]){
    k.box(x,y-.104,3.643+s*1.182,.944,.123,.251,0x8f795e);
    k.box(x,y-.091,3.643+s*.699,1.467,.19,.21,0x7a6653);
    for(const d of [-.511,.511])k.box(x+d,y-.166,3.643+s*.718,.104,.344,.121,0x554537);
  }
  for(let i=-2;i<=2;i++){
    const a=x+i*.188,h=y+.009*sin(i*9);
    k.box(a,h,3.643,.178,.053,2.16+.087*sin(i+2),i%2?0xa38767:0xa89171);
    for(const s of [-1,1]){
      k.box(a,h+.028,3.643+s*.7,.021,.008,.021,0x57544d);
      rod(k,[a+.029,h+.028,3.123],[a+.045,h+.028,3.776],.003,0x8d725b);
    }
  }
}
function sluice(k,land,block,x){
  const z=3.64,y=land(x,z),stone=0x9b9482,iron=0x735942;
  for(const s of [-1,1]){
    const a=z+.547*s;
    k.box(x,y+.147,a,1.07,.409,.204,stone);
    k.box(x,y+.355,a,.997,.027,.217,0xb8b09b);
    k.box(x,y+.52,a,.067,.344,.075,iron);
    block(x,y,a,1.04,.202,.372);
  }
  k.box(x,y+.615,z,.094,.073,1.296,0x695548);
  for(const h of [.129,.247,.365])k.box(x+.059,y+h,z,.048,.113,1.012,h>.24?0x927158:0x675748);
  k.box(x,y+.638,z,.031,.762,.031,0x62554d);
  rod(k,[x,y+1.005,z],[x+.141,y+1.005,z],.016,iron);
  rod(k,[x+.141,y+.986,z],[x+.141,y+1.073,z],.022,0x423d37);
  block(x,y,z,.096,.986,.65);
}
function* scattered(k,land){
  const random=seeds(7232);
  for(let i=0;i<435;i++){
    const x=random()*152-76;
    const z=i%7===1?random()*2.9-1.45:i%2?1.66+random()*.75:-1.657-random()*.55;
    const h=land(x,z)+(abs(z)<1.606?.124:.131);
    const r=.009+.069*random();
    k.face([x-r,h,z],[x+.029,h+.025,z+r*.19],
      [x+r,h,z+.027],[x,h,z-.55*r],i%3?0x96826d:0xcbad86);
    if(i%95===0)yield;
  }
}
// The harvest photograph has a bicycle parked beside the cut rows.
function parked(k,lip,block){
  const x=-.896,z=-4.129,y=lip(x,z);
  bicycle(k,lip,x,z,0x395147);
  block(x,y,z,1.732,.402,1.068);
  const h=.779+.5*(lip(x-.539,z)+lip(x+.539,z));
  const u=x-.513;
  k.box(u,h+.107,z,.366,.19,.281,0x8e7656);
  k.box(u,h+.176,z,.375,.034,.294,0xb19876);
  for(const s of [-1,1])k.box(u+s*.101,h+.114,z,.029,.212,.301,0x48392d);
  const a=x+.494,b=h+.003;
  k.barrel(a,z,[[b,.071,0x244146],[b+.181,.073,0x678a7f],
    [b+.206,.047,0xb8bba7],[b+.238,.049,0x374c4c]],8);
  k.box(a,b+.242,z,.074,.013,.079,0x415555);
}
export function* path(k,land,block,lip){
  yield* wheelway(k,land);
  yield* ditch(k,land);
  yield* scattered(k,land);
  parked(k,lip,block);
  for(const x of crossings)boards(k,land,x);
  for(const x of [-33.4,4.102,55])sluice(k,land,block,x);
  yield;
}

// Match the same diagonal as the two triangles under the hoof.
// Keep ordinary terrain heights beyond the printed verges.
export function footing(land){
  const left=new Float32Array(end+1),right=new Float32Array(end+1);
  for(let i=0;i<=end;i++){
    const x=2*i-end;
    left[i]=land(x,-1.591)+.117;
    right[i]=land(x,1.591)+.117;
  }
  const lane=(x,z)=>{
    const p=(x+end)*.5,i=min(end-1,max(0,floor(p))),a=p-i,b=.5+z/3.182;
    return a<=b ? left[i]*(1-b)+right[i]*(b-a)+right[i+1]*a
      :left[i]*(1-a)+left[i+1]*(a-b)+right[i+1]*b;
  };
  const lip=(x,z)=>{
    if(abs(x)>end||z< -7.3||z>5.532)return;
    if(abs(z)<=1.591)return lane(x,z);
    if(z<0){
      if(abs(x)>84||z<at(x))return;
      const f=(-z-1.59)/(-at(x)-1.59);
      return land(x,z)+.116-.075*max(0,(f-.46)/.54);
    }
    if(z>2.343&&z<4.952)for(const u of crossings)
      if(abs(x-u)<.481)return land(u,3.643)+(z>2.558&&z<4.735?.249:.177);
    const v=z-wave(x);
    for(let i=1;i<section.length;i++){
      const [u,h]=section[i];
      if(v>u)continue;
      const [w,g]=section[i-1];
      return land(x,z)+g+(h-g)*max(0,(v-w)/(u-w));
    }
  };
  return {lane,lip};
}
