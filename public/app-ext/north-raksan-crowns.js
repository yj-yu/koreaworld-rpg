import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const ink=[417,5,55,54];
export function* leafPrint(g){
  g.clearRect(414,2,61,61);
  const r=source(4295);
  const tones=['#88826b','#aca88a','#cdcdad','#e8e7c7','#f2f0d9'];
  for(let i=0;i<48;i++){
    const a=i*2.4,d=Math.sqrt(r())*19;
    const x=445+Math.cos(a)*d,y=32+Math.sin(a)*d;
    for(let j=0;j<9;j++){
      const top=j%4<2;
      g.fillStyle=tones[(i%2)+(top?2:0)+(r()<.5?1:0)];
      g.beginPath();g.ellipse(x+(r()-.5)*10,y+(r()-.5)*9+(top?-1.67:1.84),
        1.34+r()*1.253,.937+r()*1.313,3.142*r(),0,6.284);g.fill();
    }
    if(i%18===0)yield;
  }
}

const stands=[
  [-88,59.8,10.6,1.6],
  [-66.6,45.9,8.2,2.1],
  [-64.3,30.4,7.73,2.2],
  [-40.4,39.92,5.15,2.37],
  [-49.7,19.09,5.98,2.22],
  [-34,28.03,14.67,1.63],
  [-28,34.7,10.6,1.49],
  [-12.2,19.3,6.82,2.64],
  [17.2,16.86,7.56,2.84],
  [24,21.21,13.26,1.81],
  [44.4,21.4,14.25,1.86],
  [60.25,20.7,8.74,2.46],
  [50.43,-1.63,8.4,2.38],
  [64,1,6.32,1.98],
  [16,-22.1,7.41,2.08],
  [1.2,-25.1,6.61,1.56],
  [-18,-15,5.5,2.3],
  [-90,7,9.4,2.18],
  [78,-46,7.24,1.84],
  [-55.5,-8,9.56,2.26]
];
function crown(k,x,y,z,d,a){
  for(const b of [a,a+1.63,a-.77]){
    const c=d*Math.cos(b),s=d*Math.sin(b);
    const h=b<a?.278:.736,e=b<a?.73:.341;
    const p=(u,v)=>[x+c*u-v*s*e,y+d*v*h,z+s*u+v*c*e];
    k.face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),b>a?0xf5f1d4:0xf4fbf9,ink,.731);
  }
}
export function* trees(k,floor,block){
  const r=source(821),tips=[];
  for(const [id,[x,z,h,w]]of stands.entries()){
    const y=floor(x,z),tall=h>10;
    const base=y+h*(tall?.37:.306),top=y+h;
    const tilt=.637*(r()-.5);
    k.barrel(x,z,[[y-.17,.173,0x655445],[y+.54,.146,id%3?0x695849:0xdad3be],
      [base,.094,0x594a3d],[top-.62,.043,0x4d3c33]],6);
    block(x,y,z,.268,.268,base-y+.112);
    for(let j=0;j<15;j++){
      const a=r()*.666+2.396*j,t=(j+.25)/15;
      const spread=w*(tall?1-t*.72:Math.sin(.711+t*2.065))*(r()*.31+.648);
      const q=x+Math.cos(a)*spread+tilt,b=z+Math.sin(a)*spread;
      const l=base+(h+y-base)*t;
      const A=[x,l-h*.19,z],B=[q,l+r()*.694,b];
      rod(k,A,B,.031+r()*.023,0x644d3b);
      tips.push([...B,w*(.461+r()*.262),a]);
      if(!(j%3))tips.push([x,l,z,w*.769,a+.56]);
    }
    yield;
  }
  const stamp=k.count;
  for(const [j,p]of tips.entries()){
    crown(k,...p);
    if(j%24===0)yield;
  }
  return stamp;
}
