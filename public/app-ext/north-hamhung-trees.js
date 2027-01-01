import {rod} from './north-moorings.js';
import {source} from './north-kimchaek-kit.js';
import {cluster} from './north-hamhung-leaves.js';

const {sin,cos,PI}=Math;
const bark=0x675843,dark=0x4d4338,chalk=0xddd9c6;

function* pollard(k,x,y,z,rand,crowns,young){
  const r=young?.067:.202+rand()*.079;
  const h=young?1.865:2.328+rand()*.581;
  const end=young?.63:1.482;
  k.barrel(x,z,[[y-.164,r*1.46,chalk],[y+.177,r*1.01,chalk],
    [y+.561,r*.911,dark],[y+.736,r*.947,bark],[y+h*.78,r*.793,dark],
    [y+h,r*.984,bark],[y+h+.251,r*.64,0x987b55]],young?6:9);
  const start=[x,y+h,z],spin=rand()*PI;
  for(let j=0;j<(young?3:5);j++){
    const a=spin+j*2.397,horizontal=end*(.542+rand()*.434);
    const X=x+cos(a)*horizontal,Z=z+sin(a)*horizontal;
    const Y=y+h+end*(.43+rand()*.5);
    const elbow=[X,Y,Z];
    rod(k,start,elbow,r*.339,j%2?dark:bark);
    for(const s of [-1,1]){
      const b=a+.67*s,g=end*(.396+rand()*.312);
      const top=[X+cos(b)*g,Y+end*(.74+rand()*.734),Z+sin(b)*g];
      rod(k,elbow,top,r*.129,dark);
      const tip=[top[0]+.21*s,top[1]+.565*end,top[2]-.15*s];
      const twig=[top[0]-.466*s,top[1]+.375*end,top[2]+.209*s];
      rod(k,top,tip,.011,bark);rod(k,top,twig,.008,bark);
      if(!young){
        const spur=[twig[0]+.112,twig[1]+.235+rand()*.503,twig[2]-.214*s];
        rod(k,twig,spur,.008,dark);
        rod(k,tip,[tip[0]+.243*s,tip[1]+rand()*.542,tip[2]+.171],.007,bark);
      }
      crowns.push([top,end*(.933+rand()*.41),b,j%2]);
    }
    yield;
  }
}
export function* stems(k,{block,ground}){
  const crowns=[],rand=source(878103);
  for(const x of [-31,-22.2,-14.93,-7.164,7.151,15.31,23.161,31.05]){
    const z=11.78+rand()*.163,y=ground(x,z);
    block(x,z,.519,.53,y+2.71);
    yield* pollard(k,x,y,z,rand,crowns,false);
    if(x< -8||x>8){
      const u=x-Math.sign(x)*4.18,b=ground(u,z);
      block(u,z,.188,.191,b+1.934);
      yield* pollard(k,u,b,z,rand,crowns,true);
    }
  }
  return crowns;
}
export function* crowns(k,groups){
  const paint=[0x538342,0x6b943e,0x5b8844,0x62844d];
  for(const [[x,y,z],r,b,j]of groups){
    for(let i=0;i<4;i++){
      const u=x+cos(i*2.4)*r*.236,v=z+sin(i*2.4)*r*.235;
      const a=b+i*1.752,w=r*(.524+.113*j);
      const l=w*cos(a),t=w*sin(a),d=r*.249*(i%3-1);
      const h=y+r*.256*(i%2);
      k.face([u-l,h-r*.435,v-t],[u+l,h-r*.435,v+t],
        [u+l+d,h+r*.658,v+t-d],[u-l+d,h+r*.658,v-t-d],
        paint[(i+j)%4],cluster[(i+j)%2],.622);
    }
    yield;
  }
}
