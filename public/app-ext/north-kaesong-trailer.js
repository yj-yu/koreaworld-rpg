// The AP view shows a second farm trailer in the distance. This shorter
// version is coupled to the parked tractor to keep the entrance clear.
import {rod} from './north-moorings.js';
import {tractor} from './north-sindo-tractor.js';

const {sin,cos,PI}=Math;
const sides=[-1,1],metal=0x535147,hub=0x7c4932,rubber=0x393532;

function wheel(k,n,u,v,y){
  const point=(d,i,r)=>[u+n*d,y+r*cos(i*n*PI/6),v+r*sin(i*n*PI/6)];
  const strip=[[.734,.292,rubber],[.778,.342,rubber],[.954,.342,0x4a443e],
    [.997,.263,rubber],[1,.19,rubber],[.976,.143,hub],[1.034,.061,0x86452a]];
  for(let i=0;i<12;i++){
    let last;
    for(const [d,r,col] of strip){
      const a=point(d,i,r),b=point(d,i+1,r);
      if(last)k.face(...last,b,a,col);
      else k.face(point(d,i,0),a,b,null,col);
      last=[a,b];
    }
    k.face(point(1.06,i,0),last[1],last[0],null,metal);
  }
}

export function* parked(k,ground,block){
  const x=.207,v=-7.262;
  // Looking down the yard, so the bonnet points towards increasing Z.
  yield* tractor({...k,place:(u,y,w)=>k.place(-u,y,-w,180)},(u,w)=>ground(-u,-w),
    (u,w,...size)=>block(-u,-w,...size),-x,-v,0);
  k.place(0,0,0,0);
  const z=v-4.312,y=ground(x,z);
  k.place(x,y,z,0);
  // An iron tongue, two spring hangers and a single axle.
  for(const n of sides){
    rod(k,[n*.546,.512,1.318],[0,.47+ground(x,v)-y,2.87],.052,metal);
    k.box(n*.548,.58,0,.129,.173,3.595,metal);
    k.box(n*.552,.404,-.229,.149,.13,.886,hub);
    k.box(n*.732,.568,-.232,.103,.124,1.073,0x68533e);
    const h=ground(x+.855*n,z-.232)+.34-y;
    wheel(k,n,0,-.232,h);
  }
  k.box(0,.349,-.232,1.694,.109,.111,metal);
  k.box(0,.722,0,1.824,.122,3.535,0x786749);
  k.box(0,.669,1.647,1.787,.153,.119,0x8f8265);
  for(let j=0;j<8;j++)k.box(0,.779,(j-3.5)*.428,1.698,.034,.416,j%3?0x978569:0x857251);
  yield;
  for(const n of sides){
    for(let i=0;i<4;i++){
      const h=.854+.148*i;
      k.box(n*.881,h,0,.064,.139,3.522,i%2?0x60715a:0x566553);
      k.box(0,h,n*1.734,1.741,.139,.075,i%2?0x576154:0x636a57);
    }
    for(let j=-2;j<=2;j++){
      const p=j*.829;
      k.box(n*.922,1.087,p,.046,.768,.078,metal);
      k.box(n*.946,1.377,p,.04,.052,.074,0x975e44);
      k.box(n*.925,.819,p,.051,.104,.122,0x95705c);
    }
    k.box(n*.694,.814,-1.789,.235,.245,.04,0x91472b);
    k.box(n*.694,.848,-1.822,.198,.085,.061,0x913226);
    k.box(n*.687,1.148,-1.782,.068,.561,.04,metal);
  }
  k.place(0,0,0,0);
  block(x,z,.982,1.821,1.398);
  block(x,z+2.265,.387,.544,.712);
}
