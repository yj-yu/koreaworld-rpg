import {flakes} from './north-pegae-snow.js';
import {workshop} from './north-display-kit.js';
import {stance} from './north-pegae-joints.js';
import {clothes,strip,shell,patch} from './north-pegae-panels.js';
import {binding,pole} from './north-pegae-binding.js';

const ice=0xe9eced,ink=0x203042,safety=0xf75c2a,blue=0x1e486e;

function visor(k,u,h,v){
  const xs=[-.139,-.121,-.097,-.055,-.024,0,.024,.055,.097,.121,.139];
  const layers=[
    [.094,.133,ink],[.103,.151,0x7f1822],[.122,.166,0xde4321],
    [.149,.171,0xff8215],[.175,.168,0xffb32c],[.19,.162,ink],[.204,.142]
  ];
  function point(n,i){
    const x=xs[n],a=x/.139,[y,z]=layers[i];
    const nose=i<3?Math.max(0,.031-Math.abs(x))*(1-i/3):0;
    return [u+x,h+y+nose+(.15-y)*.376*a*a,v+z-.091*a*a];
  }
  for(let j=1;j<layers.length;j++)for(let n=1;n<xs.length;n++){
    const color=n===1||n===10?ink:n===3&&j===5?0xfff6b2:layers[j-1][2];
    k.face(point(n-1,j-1),point(n,j-1),point(n,j),point(n-1,j),color);
  }
}

function anorak(k,turn){
  // Section centres follow the same hip and shoulder line as the arms.
  const edge=Math.abs(turn);
  const x=.257*turn,y=.941-.103*edge,z=-.101-.047*edge;
  const dx=.189*turn,dy=.424-.049*edge,dz=.217+.089*edge;
  let prev;
  for(const [t,w,d,col,cut]of [
    [-.183,.203,.136],[.018,.219,.153,[ink]],[.271,.213,.151,[shell,shell,ice,blue],true],
    [.49,.216,.157,[shell,shell,blue,shell,safety],true],
    [.713,.236,.162,[ice,blue,shell,shell],true],
    [1,.231,.147,[shell,ice,shell,blue,safety],true],
    [1.13,.155,.124,[blue]],[1.236,.113,.12,[ink]]
  ]){
    const next=Array.from({length:10},(_,i)=>{
      const a=(i+.5)*Math.PI/5,r=Math.cos(a),b=-Math.sin(a);
      return [x+t*dx+w*r,y+t*dy-.035*turn*r-.033*b,z+t*dz+d*b];
    });
    if(prev){
      strip(k,prev,next,col,cut);
      const edge=(p,j)=>[p[7][0]+.009*j,p[7][1],p[7][2]+.005];
      k.face(edge(prev,-1),edge(prev,1),edge(next,1),edge(next,-1),ink);
      if(t===.713)k.box(next[7][0],next[7][1],next[7][2]+.014,.018,.044,.016,ice);
    }
    else for(let i=0;i<10;i++)k.face([x,y,z],next[(i+1)%10],next[i],null,ink);
    prev=next;
  }
  const u=x+dx+.048*turn,h=y+dy,v=z+dz+.117;
  k.barrel(u,v,[[h+.034,.099,ink],[h+.139,.135,ink],[h+.184,.154,0x333e4a],
    [h+.23,.151,0xadbabf],[h+.287,.132,ice],[h+.327,.093,ice],[h+.339,.052]],10);
  k.box(u,h+.199,v+.092,.265,.035,.141,ice);
  for(const s of [-1,1]){
    k.box(u+.133*s,h+.146,v+.011,.029,.055,.122,blue);
    k.box(u+.131*s,h+.186,v-.036,.03,.046,.079,patch);
    k.box(u+.057*s,h+.315,v+.014,.023,.013,.081,ink);
  }
  visor(k,u,h,v);
}

export function racer(T,turn){
  const k=workshop(T);
  anorak(k,turn);
  for(const s of [-1,1]){
    const p=stance(turn,s);
    clothes(k,p);
    binding(k,s,patch);
    pole(k,p,patch);
  }
  const mark=k.count;
  flakes(k);
  const g=k.finish();
  g.userData.flecks=mark;
  g.deleteAttribute('uv');g.deleteAttribute('normal');
  return g;
}
