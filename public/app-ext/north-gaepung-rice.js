// Stand blades in staggered short runs. A cut lane interrupts
// the north field, leaving room for the parallel rows of cut rice.
import {paddy,sod,stand,stubble,weeds,seeds} from './north-gaepung-print.js';
const {cos,sin,abs,min}=Math;
const plots=[-78,-51,-27,-9,11,34,55,80];
const dy=(x,s)=>s>0?5.42+.004*x:
  x< -56?2.076:x< -8?4.122+.021*(x+54):x<0?5.088+.148*(x+7):6.22+.014*x;
const cut=(x,s,d)=>s<0&&d<16&&x>=-9&&x<=11;
const light=0xe8e8e8;

function ridge(k,land,x,s,depth){
  for(let j=0;j<depth;j+=4){
    const p=(u,h,d)=>{
      const a=x+u,b=s*(dy(a,s)+d);
      return [a,land(a,b)+h,b];
    };
    k.face(p(-.44,.013,j),p(-.44,.013,j+4),p(-.21,.143,j+4),p(-.21,.143,j),0xc4ba72,sod);
    k.face(p(-.21,.143,j),p(-.21,.143,j+4),p(.221,.143,j+4),p(.221,.143,j),0xbb923e,sod);
    k.face(p(.221,.143,j),p(.221,.143,j+4),p(.45,.026,j+4),p(.45,.026,j),0xabb562,sod);
  }
}

export function* plotsOfRice(k,land){
  for(const s of [-1,1]){
    for(let i=0;i<plots.length-1;i++){
      const start=plots[i],end=plots[i+1];
      const point=(x,d)=>{
        const z=(dy(x,s)+d)*s;
        const y=land(x,z)+.044;
        return [x,y,z];
      };
      for(let x=start;x<end;x+=4)for(let d=0;d<48;d+=4){
        const b=min(end,x+4);
        const col=cut(x,s,d)?0xd9c299:i%3===0?0xfbfbfb:i%3===1?light:0xf2f2f2;
        k.face(point(x,d),point(b,d),point(b,d+4),point(x,d+4),col,paddy);
      }
      ridge(k,land,start,s,32);
      yield;
    }
  }
}

function stalk(k,land,x,z,w,h,depth,art,col,twist=0){
  const ya=land(x,z)-.026,yb=land(x+w,z+depth)-.026;
  k.face([x,ya,z],[x+w,yb,z+depth],[x+w+twist,yb+h,z+depth+.031],
    [x+twist,ya+h,z+.017],col,art,.68);
}
export function* clippings(k,land){
  const random=seeds(52468);
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const length=3.13;
      for(let x=-50+random();x<=52;x+=length){
        const z=s*(dy(x,s)+.28+j*.769);
        stalk(k,land,x,z,length,.18+random()*.228,random()*.184,stubble,0xd0ae6b);
      }
    }
    for(let i=0;i<124;i++){
      const x=i*1.21-76+random(),z=s*(1.717+.338*random());
      const w=.24+random()*1.812;
      stalk(k,land,x,z,w,.27+random()*.361,random()*.146,weeds,
        i%5===0?0xac925b:i%2?0x858943:0xb9a457,.184*random()-.128);
    }
    yield;
  }
  for(const z of [2.875,4.55]){
    for(let i=0;i<105;i++){
      const x=i*1.48-76+random(),b=z+random()*.247-.124;
      if(abs(x-2)<4||abs(x+38)<3||abs(x-51)<4)continue;
      const col=i%3?0x99a757:0xcbb36e;
      stalk(k,land,x,b,.554+1.361*random(),.32+random()*.53,.142,weeds,col);
      if(i%3===1)stalk(k,land,x+.813,b-.213,.156,.66,.376,weeds,col);
    }
    yield;
  }
}

export function* ears(k,land,cutOnly){
  const random=seeds(64963);
  for(const s of [-1,1]){
    for(let i=0;i<plots.length-1;i++){
      const start=plots[i],end=plots[i+1];
      const light=i%3===1?0xd6d6d6:i%3===2?0xededed:0xffffff;
      for(let j=0;j<18;j++){
        const d=j<9?.233+.661*j:6.47+(j-9)*2.314;
        const length=j<5?2.425:j<12?3.29:4.58;
        for(let x=start+.46;x<end-.48;x+=length){
          const w=min(length+.081,end-x-.39);
          const z=s*(d+dy(x,s));
          const h=.935+random()*.235;
          if(cut(x,s,d)!==cutOnly)continue;
          stalk(k,land,x,z,w,h,s*.09*sin(x*11),stand,light,.139*cos(x+j));
        }
      }
      // Edge-on views along the avenue of plants need the cross rows.
      for(let j=0;j<7;j++)for(let n=0;n<5;n++){
        const x=start+(.71+j)*(end-start-1.23)/7;
        if(cut(x,s,n*3)!==cutOnly)continue;
        const z=s*(dy(x,s)+.241+n*2.75);
        stalk(k,land,x,z,.117,.981+.141*random(),s*2.867,stand,light,.092);
      }
      yield;
    }
  }
}
