import {source} from './north-kimchaek-kit.js';
import {height} from './north-kowon-walk.js';
import {spray} from './north-kowon-leaves.js';

const {cos,sin,PI}=Math;
const hues=[0x445c2b,0x475f2d,0x526932,0x576e35,0x66803b,0x748d43];

function bough(k,ax,ay,az,x,y,z,r,t,colour){
  const a=Math.atan2(z-az,x-ax),u=cos(a),v=sin(a);
  const span=Math.hypot(x-ax,z-az),length=Math.hypot(span,y-ay);
  function side(i,top){
    const d=i*2*PI/5,w=cos(d)*(top?t:r),l=sin(d)*(top?t:r);
    const h=l*(y-ay)/length;
    return [(top?x:ax)-w*v+h*u,(top?y:ay)-l*span/length,(top?z:az)+w*u+h*v];
  }
  for(let i=0;i<5;i++)k.face(side(i,0),side(i+1,0),side(i+1,1),side(i,1),colour);
}
export function* trees(k,read,block){
  const rand=source(394881),grove=[];
  for(const [j,x]of [-79.7,-61.8,-43.6,-27.8,-9.142,15.413,36.108,52.51,80.143,106.51].entries()){
    const z=-7.795+rand()*.31,y=read(x,z)+height(z)+.001;
    const crowns=[];grove.push({x,y,z,crowns});
    block(x,y-.06,z,.823,.886,4.21);
    k.place(x,y,z,0);
    k.box(0,.005,0,1.31,.053,1.223,0x735d40);
    for(const d of [-1,1]){
      k.box(.675*d,.048,0,.123,.128,1.333,0xb5aa94);
      k.box(0,.047,.639*d,1.29,.127,.117,0xbab19e);
    }
    const h=7.37+rand()*1.674,r=1+rand()*.196;
    k.barrel(0,0,[[-.081,.243,0x9b8b7a],[.146,.189,0xe1e0d2],[.968,.15,0xd3d0be],
      [1.194,.14,0x77614d],[2.051,.113,0x6c5845],[4.671,.069,0x786352],[h-.619,.016]],8);
    for(let i=0;i<8;i++){
      const t=2.4*i+j*3.77,p=i/8,d=(2.077-p)*r;
      const x=d*cos(t),z=d*sin(t),y=3.845+(h-3.915)*p+.44*rand();
      const a=2.213+2.767*p,b=a+(y-a)*.494;
      bough(k,0,a,0,x*.58,b,z*.58,.088,.058,0x715e4a);
      bough(k,x*.58,b,z*.58,x,y,z,.061,.022,0x7a6748);
      bough(k,x*.58,b,z*.58,x*.889+z*.324,y+.38,z*.889-x*.324,.049,.014,0x79674d);
      crowns.push([x,y,z,1.282+.493*rand(),p]);
    }
    crowns.push([0,h-.19,0,1.714,.99]);
    yield;
  }
  return grove;
}
export function* branches(k,grove){
  const rand=source(39734);
  for(const q of grove){
    k.place(q.x,q.y,q.z,0);
    for(const [x,y,z,r,t]of q.crowns){
      const lo=[x,y-.638*r,z],hi=[x+.162,y+.763*r,z],start=rand()*PI;
      const col=hues[Math.floor(t*4+rand()*1.981)];
      let first,prev;
      for(let i=0;i<=8;i++){
        const a=start+i*PI*.25,c=cos(a),s=sin(a);
        const d=r*(.613+rand()*.329);
        const mid=i===8?first:[x+c*d,y+(.32-rand()*.552)*r,z+s*d];
        if(i===0)first=mid;
        else{
          k.face(lo,prev,mid,null,hues[1],null,.727);
          k.face(hi,mid,prev,null,col);
          const u=x+c*r,v=z+s*r;
          const p=(w,h,q)=>[u-c*w*r-s*q*r,y+h*r,v-s*w*r+c*q*r];
          k.face(p(.646,-.21,-.29),p(.689,-.14,.331),p(-.082,.486,.52),p(.034,.452,-.51),col,spray,.761);
          k.face(p(.57,.114,-.457),p(.55,.123,.389),p(-.102,-.398,.501),p(-.098,-.291,-.529),hues[2],spray);
        }
        prev=mid;
      }
      yield;
    }
  }
}
