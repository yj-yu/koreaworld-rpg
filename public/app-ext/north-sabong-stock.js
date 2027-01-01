// One side of each display has stock at the front. The second
// rank sits behind the customer side, under the high strip light.
import {lamp,wood} from './north-sabong-prints.js';

const pale=0xe7dec3,red=0xb14636,green=0x357061,blue=0x396988;
const tones=[red,0xce9c44,green,blue,pale];
const caps=[0xb4c8bf,0xddc8a3,0xa4c5b7,0xddd8c8];
function bottle(k,x,y,z,i){
  const glass=i%3===0?0x315944:0x86502b;
  const label=i%4>1?0xe1c893:0xf0e6c6;
  k.barrel(x,z,[[y,.055,glass],[y+.046,.063,label],[y+.117,.063,glass],
    [y+.171,.062,glass],[y+.225,.026,glass],[y+.282,.024,red],
    [y+.305,.027]],6);
  k.front(x,y+.081,z+.064,.07,.032,i%2===0?red:blue);
}
function cartons(k,x,h,z,n){
  for(let j=0;j<3;j++){
    const count=4-j;
    for(let i=0;i<count;i++){
      const u=x+(i-(count-1)*.5)*.234,y=h+.099+j*.198;
      k.box(u,y,z,.224,.189,.263,tones[(j+n)%4]);
      k.front(u,y,z+.135,.175,.101,0xf3e1a2);
      k.front(u,y+.004,z+.14,.109,.035,0xa4322a);
    }
  }
}
export function groceries(k,x,i){
  for(const d of [-1,1]){
    k.box(x+d*.693,1.175,4.873,.062,1.014,.553,pale);
    k.box(x,1.213+.448*d,4.868,1.575,.088,.574,0xf6ebd1,wood);
  }
  if(i%2===0){
    for(let j=-3;j<=3;j++)bottle(k,x+j*.169,.809,5.03,i+j+6);
    for(let j=0;j<3;j++){
      const u=x+(j-1)*.4;
      k.barrel(u,4.873,[[1.705,.063,green],[1.79,.142,0xd0b070],[1.881,.155]],7);
    }
  }else cartons(k,x,.809,4.916,i);
  for(let j=0;j<3;j++){
    k.box(x+(j-1)*.394,1.538,5.171,.323,.152,.018,pale);
    k.front(x+(j-1)*.394,1.544,5.193,.186,.018,red);
  }
}
function flask(k,x,h,z,i){
  const tone=tones[i%4];
  k.barrel(x,z,[[h,.091,0x51423a],[h+.045,.103,tone],
    [h+.31,.106,tone],[h+.354,.079,pale],[h+.441,.079]],8);
  k.box(x+.127,h+.239,z,.073,.021,.038,pale);
  k.box(x+.142,h+.162,z,.023,.186,.038,pale);
  k.box(x+.123,h+.081,z,.063,.023,.038,pale);
}
export function counter(k,x,i){
  k.box(x,.813,4.946,1.747,.352,.798,0xf5ebd3,wood);
  k.box(x,1.029,4.984,1.784,.086,.866,0x958265);
  k.box(x,2.244,5.403,1.628,.042,.091,pale,lamp);
  if(i%3===1){
    for(let j=-1;j<=1;j++)flask(k,x+.418*j,1.072,5,j+i);
  }else if(i%3===0){
    for(let j=0;j<3;j++){
      const u=x+(j-1)*.491;
      const edge=caps[j],h=1.072+j*.047;
      k.barrel(u,5.026,[[1.072,.097,pale],[h+.147,.212,blue],
        [h+.168,.217,edge],[h+.178,.194]],9);
    }
  }else{
    for(const f of [-1,1])for(let t=0;t<5;t++){
      k.box(x+f*.342+.017*(t%2),1.12+.094*t,5.024,.575,.093,.444,tones[(i+t+f)%5]);
    }
  }
}
