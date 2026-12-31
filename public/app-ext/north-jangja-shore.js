// Return the granite side wall onto the slope where the two levels
// meet. The west end of the lower quay stops short of the old bank.
import {rock} from './north-jangja-paint.js';
import {high,lip,end,deck,water,side} from './north-jangja-berth.js';
import {turn} from './north-jangja-stone.js';
import {rod} from './north-moorings.js';

const warm=0xc9b9a6,stone=0x746f67;
function boulder(k,x,y,z,w,h,t){
  const tones=[0x655f59,0x968376,0x81776b,0x716553,0xa79583];
  function p(i,l){
    const a=2*Math.PI*(i%5)*.2+t,r=w*(l?.627:1.127);
    return [x+r*Math.cos(a),l?y+(.783+.168*Math.sin(a+t))*h:water-1.71,
      z+.887*r*Math.sin(a)];
  }
  for(let i=0;i<5;i++){
    const c=tones[(i+Math.floor(t))%tones.length];
    k.face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),c,null,.54);
    k.face(p(i+1,1),p(i,1),[x+.051*w,y+.991*h,z],null,c,null,.919);
  }
}
function abutment(k,s){
  const x=49.704*s;
  function run(a,b,h,l){
    const p=(t,y)=>[x,y,t];
    k.face(p(a,h),p(b,l),p(b,-11.1),p(a,-11.1),stone,rock);
    rod(k,p(a,h),p(b,l),.192,warm);
    rod(k,p(a,h-.316),p(b,l-.316),.14,stone);
    k.box(x,h*.5-5.393,a,.496,h+11.177,.416,0x7f7770,rock);
  }
  run(turn,lip,high-.068,high-.068);
  for(let j=0;j<5;j++){
    const v=i=>lip+(end-lip)*i/5,y=i=>high-.061+(deck-high)*i/5;
    run(v(j),v(j+1),y(j),y(j+1));
  }
  k.box(x,deck-1.369,end,.626,3.199,.576,warm,rock);
}
function outfall(k,x){
  const c=water+.472,v=end+.111;
  k.box(x,c,v,1.602,1.434,.337,0x878178,rock);
  const pt=(t,r)=>[x+r*Math.sin(t),c+r*Math.cos(t),v+.19];
  for(let j=0;j<14;j++){
    const a=Math.PI*j/7,b=Math.PI*(j+1)/7;
    k.face(pt(a,.612),pt(b,.612),pt(b,.47),pt(a,.47),warm,rock);
    k.face(pt(a,.474),pt(b,.474),pt(a,0),null,0x202b2c);
  }
  for(let i=-3;i<=3;i++){
    const u=i*.128,h=Math.sqrt(.486**2-u*u);
    k.box(x+u,c,v+.223,.043,2*h,.061,0x4d514f);
  }
}
export function* shore(k,block){
  for(const s of side){
    abutment(k,s);yield;
    block(s*49.689,-10.161,(turn+end)*.5,.435,end-turn,10.566);
    for(let i=0;i<32;i++){
      const j=i%8,d=(i-j)/8;
      const x=(50.036+.756*d)*s,z=(s<0?60.125:49.954)+1.126*j+.376*(d%2);
      boulder(k,x,water-.103,z,.591+.134*Math.cos(i),.931+.326*Math.sin(i),i*.692);
      if(j===7)yield;
    }
  }
  for(const x of [-46.46,-42.84,-36.29,-32.978,48.459])outfall(k,x);
  yield;
  for(let i=0;i<24;i++){
    const x=-49.94+.706*i;
    k.box(x,deck+.037,end,.711,.165,.391,warm);
    boulder(k,x,water-.184,end+1.184+Math.sin(i)*.384,.723,.637+.287*Math.cos(i),i);
    if(i%8===7)yield;
  }
}
