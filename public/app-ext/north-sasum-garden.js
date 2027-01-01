import {grove,crown} from './north-sasum-grove.js';
import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {spray} from './north-sasum-sprig.js';
import {level,edge,run} from './north-sasum-yard.js';

const {cos,sin}=Math,wood=0x5e4936;
const woods=[
  [-21.04,-6.272,8.71],[-15.12,-19.53,7.36],[-10.26,-14.543,9.934],
  [-6.49,-12.67,7.353],[-3.841,-16.268,8.647],[1.697,-12.185,10.117],
  [6.411,-15.352,8.135],[12.81,-11.653,9.294],[17.314,-10.832,7.671],
  [20.672,-6.958,9.885],[18.62,-.411,7.483],[23.33,4.491,7.009],
  [16.075,10.746,6.861],[21.81,15.559,7.462],[26.682,20.047,8.813],
  [11.319,13.586,2.263],[12.432,11.922,2.986],[13.029,9.064,2.564],
  [-10.521,10.237,2.627],[-10.976,12.193,2.184],[-9.925,14.311,3.318]
];

export function* garden(k,ground,block){
  const rnd=source(38564),tops=[];
  for(const [i,[x,z,h]]of woods.entries()){
    const y=i<15?ground(x,z):level;
    const a=rnd()*6.28,d=h*.0123;
    const X=x+cos(a)*h*.026,Z=z+sin(a)*h*.026;
    const H=y+h*.419;
    rod(k,[x,y-.071,z],[X,H,Z],d,wood);
    if(i<15)k.barrel(x,z,[[y-.12,d*1.73,0x534233],
      [y+.33,d*1.316,0x746251],[y+h*.214,d*.82]],7);
    block(x,y-.151,z,d*2.18,d*2.18,h*.47);
    for(let j=0;j<8;j++){
      const w=2.777*j+a,b=h*(.241-.023*j);
      const u=X+b*cos(w),v=Z+b*sin(w),high=H+(.121+j*.059)*h;
      const knee=[X+(u-X)*.592,H-.052*h+j*.036*h,Z+(v-Z)*.592];
      rod(k,[X,H,Z],knee,d*.55,wood);
      rod(k,knee,[u,high,v],d*.331,0x765d43);
      if(i<15)for(const side of [-1,1]){
        const tip=w+side*1.43,r=h*(.082+.015*cos(w));
        const A=[.56*knee[0]+.44*u,.56*knee[1]+.44*high,.56*knee[2]+.44*v];
        const F=[A[0]+cos(tip)*r,high+.144*r,A[2]+sin(tip)*r];
        k.face([A[0],A[1]-.323*d,A[2]],[A[0],A[1]+.323*d,A[2]],F,null,wood);
      }
      tops.push([u,high,v,h*(.318+.23*rnd()),w,i]);
    }
    if(i%4===3)yield;
  }
  const tips=yield* grove(k,ground,block);
  const from=k.count;
  yield* crown(k,tips);
  for(const [j,[x,y,z,w,t,i]]of tops.entries()){
    const col=i%4===0?0xbbc4a7:i%4===1?0x8f9d7c:0xe6eac0;
    for(let j=0;j<9;j++){
      const a=t+2.39*j,r=(.169+.021*j)*w,h=.744*w;
      spray(k,x+cos(a)*r,y-h*(.625-.041*j),z+sin(a)*r,w*.811,h,a+.43,col);
    }
    if(j%12===11)yield;
  }
  for(let j=0;j<345;j++){
    const u=-9.89+rnd()*30.771;
    const side=j%2===1,near=side?edge+.32+rnd()*2.38:21.19+rnd()*2.88;
    if(Math.abs(u-run)<(side?1.744:3.061))continue;
    const a=j*2.392,y=ground(u,near),h=rnd()**2*(side?1.322:1.063)+.117;
    for(const d of [0,1.042,2.095]){
      spray(k,u,y-.048,near,h*1.211,h,a+d,0xc6c99e,h<.487);
    }
    if(j%58===0)yield;
  }
  return from;
}
