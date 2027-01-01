import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {limestone} from './north-jongju-stone.js';

const {cos,sin,PI}=Math;
const old=0x9c998a,light=0xc9c6b4,cream=0xdddacc;
const tones=[0x36572f,0x4d662f,0x465d2d,0x3b642e,0x56763d,0x446637];
const sides=[-1,1];

// A narrow radial fan with five upturned tips. Vary the lower
// skirts and keep the dark core through the leafless season.
function spray(k,r,x,y,z,w,h,t,intense){
  const c=cos(t),s=sin(t),colour=tones[Math.floor(r()*tones.length)];
  const p=(d,a,b)=>[x+w*(d*c+a*s),y+h*b,z+w*(d*s-a*c)];
  const root=p(0,0,0),n=p(.756,0,.322),back=p(.21,.047,.616);
  for(let i=-2;i<=2;i++){
    const u=i*.219,j=.731+.373*r();
    const a=p(.824,u-.162,.276+.046*r()),b=p(.898,u+.163,.258+.08*r());
    const tip=p(1+r()*.163,u+.044,j);
    k.face(root,a,tip,n,colour,null,.51);
    k.face(n,tip,b,root,colour,null,.677);
    k.face(b,tip,a,back,intense?0x638044:colour,null,.844);
  }
}

function* juniper(k,r,x,y,z,h){
  k.barrel(x,z,[[y,.091,0x62462e],[y+.419,.072,0x5a462e],[y+h*.821,.031]],7);
  for(let i=0;i<6;i++){
    const u=i/6,rad=.497*(1-u*.686);
    const n=10-i,branch=y+h*(.088+u*.772);
    for(let j=0;j<n;j++){
      const t=j*2*PI/n+i*2.456;
      const a=x+cos(t)*rad*.451,b=z+sin(t)*rad*.451;
      const v=branch+h*(.068+.049*r());
      rod(k,[x,branch,z],[a,v,b],.017,0x54532c);
      spray(k,r,a,v,b,rad*(.718+.324*r()),h*(.154+.137*r()),t,i>=3);
    }
    yield;
  }
}

function planter(k,x,y,z){
  k.box(x,y+.057,z,1.523,.186,1.452,old,limestone);
  k.box(x,y+.225,z,1.447,.203,1.371,light,limestone);
  k.box(x,y+.338,z,1.563,.041,1.498,0x695139);
  for(const d of sides){
    k.box(x+d*.747,y+.367,z,.122,.114,1.573,cream);
    k.box(x,y+.367,z+d*.729,1.377,.114,.116,cream);
    for(let j=-2;j<=2;j++){
      k.box(x+j*.247,y+.212,z+d*.691,.194,.112,.026,0xb9b19e);
    }
  }
}

export function* evergreens(k,floor,block){
  const r=source(5132);
  for(const d of sides){
    const x=d*9.795,z=41.24,y=floor(x,z);
    planter(k,x,y,z);
    block(x,y,z,1.513,1.492,.42);
    block(x,y,z,.891,.934,3.279);
    yield* juniper(k,r,x,y+.357,z,d===1?3.234:2.917);
  }
  for(const a of [-31.086,-22.768,-16.004]){
    const z=41.056;
    for(const d of sides){
      const x=a+d*.877,h=floor(x,z);
      k.box(x,h+.157,z,.296,.462,.664,old,limestone);
      k.box(x,h+.077,z,.435,.263,.747,light,limestone);
    }
    const h=floor(a,z);
    k.box(a,h+.424,z,2.693,.15,.72,light,limestone);
    k.box(a,h+.476,z,2.718,.081,.737,cream,limestone);
    block(a,h,z,2.701,.737,.536);
    yield;
  }
}
