import {pine,straw,plank} from './north-pujon-paint.js';
import {rod} from './north-moorings.js';
import {side} from './north-pujon-track.js';
const {PI,sin,cos}=Math;
const tau=PI*2;

function fir(k,block,g,x,z,h,near){
  const y=g(x,z),r=.013*h;
  k.barrel(x,z,[[y-.23,r*1.2,0x574531],[y+h*.338,r,0x785f44],
    [y+.811*h,r*.44,0x54422e]],near?7:5);
  block(x,y-.2,z,r*2.22,r*2.22,h+.19);
  const n=near?8:5;
  for(let j=0;j<5;j++){
    const top=h*(.587+.112*j);
    const base=h*(.153+.163*j);
    const s=h*(.17-.027*j);
    const tone=[0x294333,0x304731,0x405a38,0x364f3d,0x48623a][j];
    function at(i,w,b){
      const a=tau*i/n+j*2.773+.463*x;
      return [x+w*cos(a),y+b,z+w*sin(a)];
    }
    for(let i=0;i<n;i++){
      const a=at(i,s*(.853+.133*sin(i*7+j)),base+.022*h*cos(i+j));
      const b=at(i+1,s*(.853+.133*sin((i+1)*7+j)),base+.022*h*cos(i+1+j));
      const apex=at(0,0,top);
      k.face(a,b,apex,null,tone,null,.536);
      if(!near&&i%2)continue;
      const l=at(i-.791,s*1.146,base-.052*h),r=at(i+.793,s*1.146,base-.021*h);
      k.face(l,r,at(i+.681,s*.243,top),at(i-.784,s*.266,top),0x9bb488,pine);
    }
  }
}

export function* skyline(k,block,g){
  const rows=[[-107,19,-9],[-83,-24,32],[-34,-25,0],[-12,-39,15],[36,-31,6],[92,-29,14]];
  for(const [x,z,t]of rows)for(let i=0;i<3;i++){
    const a=x+4.09*i+.923*sin(t+i*9.37),b=z+2.814*sin(t+i*4);
    fir(k,block,g,a,b,8.756+2.779*cos(i*5.139+t),true);
    yield;
  }
  for(let i=0;i<24;i++){
    const t=Math.floor(i/4),j=i%4;
    const x=-76+27.314*t+3.135*j+.974*sin(3.78*i);
    const z=-55.14+6.952*sin(2.176*t)+2.644*cos(6.93*i);
    fir(k,block,g,x,z,10.547+3.622*cos(i*3.82),false);
    if(i%4===3)yield;
  }
}

// A cap of short thatch bundled around a central stake.
function hay(k,g,block,x,z,r){
  const y=g(x,z),p=(i,h,w)=>{
    const a=i*tau/12;
    return [x+w*r*cos(a),y+r*h+r*.034*cos(3.92*i),z+w*r*sin(a)];
  };
  let prev;
  for(const [h,w]of [[-.231,.872],[.578,.991],[1.006,.782],[1.35,.451],[1.537,.079]]){
    const row=[];
    for(let i=0;i<12;i++)row.push(p(i,h,w+.037*cos(i*11)));
    if(prev)for(let i=0;i<12;i++){
      const j=(i+1)%12;
      k.face(prev[i],prev[j],row[j],row[i],i%3?0xefd299:0xffe393,straw,.81);
    }
    prev=row;
  }
  for(let i=0;i<12;i++)k.face(prev[i],prev[(i+1)%12],[x,y+r*1.555,z],null,0xa78a46);
  k.box(x,y+r*.986,z,.129,r*1.637,.119,0x604127);
  block(x,y-.202,z,1.678*r,1.691*r,1.62*r+.117);
}

export function* stores(k,g,block){
  for(const p of [[-1.019,-.719,2.034],[3.403,-1.041,1.48],[-17.483,-1.256,1.317]]){
    hay(k,g,block,...p);yield;
  }
  const x=-1.038,z=.578,h=g(x,z);
  for(const s of side){
    const p=x+.356*s;
    rod(k,[p,h-.117,z+1.348],[p,h+2.586,z+.124],.049,0x745137);
  }
  for(let i=0;i<8;i++){
    const d=.196+i*.307;
    k.box(x,h+d,z+1.311-.453*d,.779,.069,.082,0xd3b186,plank);
  }
  block(x,h-.145,z+.85,.792,1.13,2.854);
}
