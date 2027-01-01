import {rod} from './north-moorings.js';
import {brick,rough,weave} from './north-musu-grain.js';

const {sin,cos}=Math;

export function* apron(k){
  // A drain-side apron darker under the eaves. It peters out at the lane.
  const edge=[-5.374,-3.837,-2.081,-.381,1.004,2.268,3.718,5.153];
  const tones=[0xb6b0a2,0xc0b9a7,0xb7b3a3,0xc2beae,0xb7b39e,0xaea695];
  for(let i=0;i<7;i++){
    const x=edge[i],u=edge[i+1]-.014;
    for(let j=0;j<3;j++){
      const a=j*1.131,b=j===2?3.393+.063*sin(i*5):a+1.12;
      const tint=j<2&&i>3?0x8b8275:tones[(i+j)%6];
      k.face([x,.008,b],[u,.008,b],[u,.008,a],[x,.008,a],tint,rough);
    }
    k.box((x+u)/2,.008,3.473,u-x,.021,.114,0x8c8577,brick);
    yield;
  }
  for(let i=0;i<60;i++){
    const x=-5.23+i*.168,z=3.598+.166*cos(i*1.43),d=.017*(1+.63*cos(i*4));
    k.face([x-d,.006,z],[x,.006,z+d],[x+d,.006,z-d],null,0x6c6152);
  }
  // Chips broken off the stool and the split logs, clear of the turn.
  for(let i=0;i<19;i++){
    k.place(3.924+.854*sin(i*12),.016,2.547+.233*cos(8*i),i*56);
    k.box(0,0,0,.087+.041*sin(i*8),.012,.027,i%2?0xb99965:0x957241);
  }
  k.place(0,0,0,0);
}

// A weighted sheet keeps rain and melting snow off the winter stock.
// Its vertices are a suffix of the workshop, so weather needs no third mesh.
export function* cover(k){
  const nx=30,nz=13;
  const fold=(i,j)=>{
    const a=i/nx,b=j/nz;
    const along=i===0||i===nx,across=j===0||j===nz;
    const tuck=.5+.5*sin(i*4+j*17);
    const y=along||across?.121+.048*tuck:.341+.016*cos(i*4.7+j*.136)+.012*sin(j*3);
    return [-3.606+a*2.983+(along?.025*cos(j*11):0),y,1.013+b*1.247+(across?.033*sin(i):0)];
  };
  for(let i=0;i<nx;i++){
    for(let j=0;j<nz;j++){
      const a=fold(i,j),b=fold(i+1,j),c=fold(i+1,j+1),d=fold(i,j+1);
      const tone=i%5===0?0x979d95:0x7f8e89;
      k.face(d,c,b,null,tone,weave);
      k.face(b,a,d,null,tone,weave);
    }
    if(i%3===0)yield;
  }
  for(const i of [4,22,27]){
    for(let j=0;j<nz;j++){
      const p=fold(i,j),q=fold(i,j+1);
      p[1]+=.006;q[1]+=.006;
      rod(k,p,q,.006,0xb6a779);
    }
    for(const j of [0,nz]){
      const [x,y,z]=fold(i,j);
      k.box(x,y+.019,z,.198,.047,.09,0xa77860,brick);
    }
  }
}
