import {hood,vent} from './north-munak-metal.js';
import {wood,lime} from './north-munak-swatch.js';
import {ranges} from './north-munak-rows.js';

const stone=0xa59a84,trim=0xe3ddc6,coal=0x354343;
const slate=0x56574c,steel=0x727470,sides=[-1,1];
function door(k,x,i){
  const z=2.698;
  const color=i%2?0x4e545f:0x455956;
  k.box(x,.351,z+.152,1.823,.174,.648,stone);
  k.box(x,.423,z+.201,1.871,.068,.649,0xc7bdab);
  k.front(x,1.424,z,1.233,1.887,color);
  for(const d of sides){
    k.box(x+d*.636,1.497,z,.042,2.046,.048,steel);
    k.box(x-.558,1.591+d*.537,z,.067,.131,.077,steel);
  }
  k.front(x,2.372,z+.012,1.314,.074,steel);
  for(let j=0;j<3;j++){
    k.front(x-.437+j*.438,1.413,z+.014,.014,1.782,steel);
    k.front(x-.396+j*.391,2.505,z+.021,.042,.266,steel);
  }
  k.box(x+.464,1.411,z+.041,.067,.195,.063,coal);
  k.box(x+.458,1.428,z+.085,.022,.117,.044,0xb7aa78);
  if(i!==2)hood(k,x+.465,1.369,z+.021);
  for(let j=0;j<10;j++){
    const p=a=>[x+.067*Math.sin(a),2.733+.071*Math.cos(a),2.697];
    k.face(p((j+1)*.62832),p(j*.62832),[x,2.733,2.697],null,0x814f42);
  }
}
function shutter(k,x){
  const z=2.678;
  for(const d of sides){
    k.box(x+d*.824,1.526,z,.076,1.363,.072,trim);
    const a=x+d*.439;
    k.front(a,1.514,z+.011,.753,.058,0x776055);
    k.front(a,1.278,z+.024,.031,.842,0x735948);
    k.front(a,1.247,z-.021,.65,.644,d>0?0xb7b4a3:0x747c7a);
  }
  k.box(x,1.529,z+.02,.07,1.29,.048,0x806756);
  k.box(x,.818,z-.027,1.841,.11,.297,trim);
  k.box(x,2.189,z-.032,1.861,.093,.221,0x827663);
}
function dryingDeck(k){
  const x=-6.752;
  k.box(x,3.041,3.626,6.69,.145,2.27,0xd4c8ab,lime);
  k.box(x,3.111,4.719,6.74,.117,.17,trim);
  for(let i=-5;i<=5;i++)k.box(x+i*.639,2.941,3.663,.111,.143,2.342,stone);
  for(const d of sides){
    k.box(x+3.253*d,1.662,4.563,.121,2.568,.159,brown);
    k.box(x+3.253*d,.349,4.563,.302,.597,.329,stone);
  }
  k.box(x,3.183,3.749,6.472,.057,1.758,0xd3c3a7,wood);
}
const brown=0x725341;
function eave(k,x){
  for(let i=0;i<16;i++){
    const a=x+(i-7.5)*.338;
    k.box(a,3.018,2.852,.109,.09,.671,brown);
    const z=3.148;
    k.face([a-.169,3.211,z],[a,3.072,z],[a+.169,3.211,z],null,slate);
    k.face([a-.169,3.211,z],[a+.169,3.211,z],[a+.169,3.328,z-.248],[a-.169,3.328,z-.248],0x736b60);
  }
}
export function* porch(k,block){
  for(let i=1;i<=4;i++){
    const u=(i-2)*ranges[1][4]/5;
    door(k,u,i);
    if(i%2===0)for(const d of sides)shutter(k,u+d*1.854);
    yield;
  }
  for(let i=-2;i<=3;i++){
    eave(k,(i-.5)*5.408);
    yield;
  }
  dryingDeck(k);vent(k);
  for(const d of sides)block(-6.752+3.253*d,.219,4.563,.302,.329,2.798);
}
