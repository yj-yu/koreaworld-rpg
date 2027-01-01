import {rod} from './north-moorings.js';
import {wood,rough,flecks,paint,weave} from './north-musu-grain.js';

const charcoal=0x403b3a,dust=0x292526,steel=0x758085,stave=0x916743;
const {sin,cos,PI}=Math;

function press(k,x,z){
  // Portable mould in the 2018 photograph. A turned sleeve, raised
  // plunger and two worn ends of the T bar.
  k.barrel(x,z,[[.023,.122,dust],[.038,.132,steel],[.05,.129,charcoal],
    [.147,.129,steel],[.157,.136,dust],[.176,.136,0x817466],[.18,.092]],18);
  k.barrel(x,z,[[.18,.065,0xa37855],[.205,.056,charcoal],[.213,.035,0x634535],
    [.245,.025,0x6a4a32],[.603,.02,iron],[.694,.015,0x847167],[1.08,.014]],12);
  for(const side of [-1,1]){
    k.box(x+.137*side,.134,z,.089,.022,.115,0x463d35,paint);
    k.box(x+.156*side,.149,z,.037,.011,.095,0x827970);
    rod(k,[x,.944,z],[x+.12*side,1.077,z],.007,steel);
    k.box(x+.134*side,1.082,z,.101,.035,.038,0x514336,wood);
  }
  k.box(x,1.083,z,.327,.024,.028,0x938b7a);
  k.barrel(x,z,[[1.068,.026,iron],[1.107,.026]],9);
}
const iron=0x423930;

function* powder(k){
  const n=20;
  const point=(j,i)=>{
    const a=i*2*PI/n;
    const u=(1+.13*cos(5*a+j)+.08*cos(7*a-j))*(1-j*.22);
    const y=[.009,.09,.177,.274,.347][j]+(j?.026*cos(a*8+j):0);
    return [.052+.643*cos(a)*u,y,2.349-.509*sin(a)*u];
  };
  for(let i=0;i<n;i++){
    for(let j=0;j<4;j++){
      const a=point(j,i),b=point(j,i+1),c=point(j+1,i+1),d=point(j+1,i);
      k.face(a,b,c,null,0x413938,flecks);
      k.face(a,c,d,null,0x363032,flecks);
    }
    k.face(point(4,i),point(4,i+1),[.063,.365,2.321],null,dust,flecks);
    if(i%5===0)yield;
  }
  for(let i=0;i<43;i++){
    const a=i*2.916,r=.68+.094*cos(31*i),size=.02+.039*(1+sin(a*8))/2;
    k.box(.052+cos(a)*r,.011,2.325+sin(a)*r*.806,size,size*.66,size*.9,0x383337,flecks);
  }
  // Blade first into the pile, with the upper shoulders still visible.
  rod(k,[.109,.279,2.397],[.58,1.274,2.473],.019,stave);
  rod(k,[.109,.279,2.397],[.205,.483,2.411],.025,steel);
  const a=[.058,.19,2.288],b=[.058,.19,2.494],c=[.176,.412,2.494],d=[.176,.412,2.288];
  k.face(a,b,c,d,0x5b6466,paint);
  k.face(d,c,b,a,0x717774,paint);
  for(const z of [2.281,2.497])rod(k,[.058,.19,z],[.176,.413,z],.012,iron);
  rod(k,[.54,1.195,2.469],[.58,1.278,2.474],.023,0x604e36);
}

function sack(k,x,z,h,col,thread){
  const tau=PI*2;
  const rows=[[.012,.161],[.112,.236],[.62,.218],[.831,.171],[.91,.046],[1,.089]];
  const point=(i,j)=>{
    const [v,r]=rows[j],a=i*tau/10,f=r*(1+.15*cos(a*5)+.08*sin(j+a*2));
    return [x+f*cos(a)+.055*v,v*h,z-.881*f*sin(a)+v*v*.026];
  };
  for(let i=0;i<10;i++){
    for(let j=0;j<5;j++){
      const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
      k.face(a,b,c,null,col,weave,.79);
      k.face(a,c,d,null,col,weave,.82);
    }
    k.face(point(i,5),point(i+1,5),[x+.051,h*.957,z],null,0x645446);
  }
  k.barrel(x+.05,z+.022,[[h*.902,.066,thread],[h*.939,.063]],11);
  for(const t of [-1,1])rod(k,[x+.057,h*.917,z+.076],[x+.055+t*.053,h*.759,z+.174],.006,thread);
}

export function* tools(k,block){
  // Leave a clean passage around the drying frames, beside the store.
  k.box(.042,.009,2.266,1.238,.011,1.135,0x60544b,rough);
  yield* powder(k);
  block(.055,2.339,.627,.492,.356);
  block(.374,2.433,.257,.109,1.296);
  k.box(-.103,.013,1.315,.494,.026,.437,0x765e4b,wood);
  press(k,-.102,1.303);
  block(-.103,1.31,.196,.156,1.107);
  yield;
  for(const [x,z,h,col,thread]of [
    [1.394,.566,.866,0xcebb9a,0x6e3435],[1.943,.582,.736,0xc4bfac,0x36656a],
    [1.75,1.012,.602,0xb88957,0x724031],[2.227,1.151,.732,0xa19a86,0x68523a]
  ]){
    sack(k,x,z,h,col,thread);
    block(x+.016,z,.226,.191,h);
    yield;
  }
  // An enamel basin with a chipped rim and a low cone of mixing soil.
  const x=2.759,z=1.459;
  k.barrel(x,z,[[.026,.171,0x384349],[.046,.197,0x367889],[.183,.297,0x2f586f],
    [.201,.308,0x243a40],[.219,.306,0x446d87],[.227,.288,0xd6cbb3],[.206,.275,0xeaddc4],
    [.127,.23,0x8a4e36],[.138,.217,0xb16b4a],[.174,.122,0x985639],[.188,.051]],22);
  for(let i=0;i<12;i++){
    const v=i*.524;
    k.box(x+.15*cos(v),.16,z+.15*sin(v),.038,.037,.032,0xa86440);
  }
  block(x,z,.271,.272,.227);
}
