import {maize,seeds,pepper} from './north-chilbo-print.js';
import {seed} from './north-chilbo-paint.js';

// Tapered cobs and peppers on a straw mat. The end cuts are much
// lighter on the cobs whose stalks face the edge of the veranda.
function harvest(k,x,y,z,red,t,rand){
  const l=(red?.149:.229)*(.891+rand()*.286),r=(red?.021:.036)*(.85+rand()*.34);
  const c=Math.cos(t),s=Math.sin(t),n=red?4:6;
  const tip=red?0:.726;
  const hue=red?(rand()<.5?0xcc2917:0xe9481d):rand()<.45?0xffdc99:0xffefcb;
  function at(i,a){
    const u=i*Math.PI*2/n+t,d=(a-.5)*l;
    const h=(a?tip:1)*r,v=h*Math.cos(u);
    return [x+c*d+v*s,y+r+Math.sin(u)*h+a*(red?.023:.009),z-s*d+v*c];
  }
  const m=at(0,0),b=at(0,1);
  for(let i=0;i<n;i++){
    k.face(at(i,0),at(i+1,0),at(i+1,1),red?null:at(i,1),hue,red?null:seeds,.898);
    if(i>0&&i<n-1){
      k.face(m,at(i+1,0),at(i,0),null,red?0x6f7133:0xffe3ab);
      if(!red)k.face(b,at(i,1),at(i+1,1),null,0xe6942b);
    }
  }
}
export function* racks(k,q){
  const {x,y,z,d,n,sign,w}=q;
  if(![7,9,11,12,17,19].includes(n))return;
  const rand=seed(n*7151);
  for(const red of [false,true]){
    const span=w*.421,h=red?.043:.066;
    const u=x-sign*w*(red?.237:.718);
    k.place(u,y,z+d+.871,0);
    k.box(0,.028,0,span,.035,1.102,0xc59a60);
    k.box(0,.04+h*.5,0,span-.067,h,1.036,red?0xb5351e:0xd9a43e);
    const l=(span-.069)/2;
    const at=(a,b)=>[a*l,.041+h,b*.52];
    k.face(at(-1,1),at(1,1),at(1,-1),at(-1,-1),0xffffff,red?pepper:maize);
    for(let i=0;i<7;i++){
      for(let j=0;j<3;j++){
        const a=(i-3+rand()*.745-.184)*span/7.94,b=(j-1)*.327+.194*(rand()-.5);
        harvest(k,a,.019+h+rand()*.019,b,red,rand()*6.282,rand);
      }
    }
    yield;
  }
}
