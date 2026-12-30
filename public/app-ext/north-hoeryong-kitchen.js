// A lever press over a recessed cooking pot. The removable handle,
// pestle and strands are fitted when the kitchen opens.
import {pine,porcelain,menu,tube} from './north-hoeryong-paint.js';
import {sill} from './north-hoeryong-pavement.js';
import {rod} from './north-moorings.js';
export const stove=-22.421,hinge=-.354,fulcrum=1.495,die=1.107,water=.924;
const wood=0xb1885c,dark=0x6d4b32,iron=0x505052,steel=0xa4a6a5,china=0xe2e1cf;
const sides=[-1,1];

function worktop(k,x,v,h){
  k.box(x,h+.393,v,5.672,.77,.713,0x944b31);
  for(let i=-2;i<=2;i++){
    const u=x+1.1*i;
    k.front(u,h+.428,v+.364,1.091,.61,0xd3986c,pine);
    k.front(u,h+.428,v+.372,.866,.456,0xbb815c,pine);
    k.box(u,h+.656,v+.394,.496,.041,.071,0x704326);
  }
  k.box(x,h+.081,v+.362,5.718,.161,.05,0x674730);
  k.box(x,h+.781,v,5.884,.085,.803,0xe5d5c1,porcelain);
  k.box(x,h+.828,v,5.889,.022,.806,0xd6cab6);
}

function press(k){
  k.barrel(0,stove,[[sill+.84,.244,iron],[sill+.901,.251,steel],[sill+.921,.248]],18);
  k.barrel(0,stove,[[sill+.921,.24,0x252730],[sill+.924,.238]],18);
  for(const s of sides){
    const u=.359*s;
    for(const d of sides)k.box(u,sill+.974,stove+.102*d,.073,.284,.069,wood,pine);
    k.box(u,sill+.949,stove,.073,.093,.28,dark,pine);
    k.box(s*.317,sill+1.18,stove,.443,.145,.191,wood,pine);
    k.box(s*.415,sill+1.184,stove,.028,.152,.201,iron);
  }
  k.barrel(0,stove,[[sill+die,.121,dark],[sill+1.128,.139,wood],
    [sill+1.267,.148,dark],[sill+1.285,.151]],16);
  k.barrel(0,stove,[[sill+1.285,.092,0x3a2d23],[sill+1.288,.098]],12);
  for(const d of sides){
    k.box(hinge,sill+1.41,stove+.073*d,.092,.331,.045,dark,pine);
    k.box(hinge,sill+fulcrum,stove+.098*d,.053,.044,.016,steel);
  }
  rod(k,[hinge,sill+fulcrum,stove-.12],[hinge,sill+fulcrum,stove+.12],.018,iron);
}

export function* kitchen(k,block){
  const y=sill,v=stove;
  worktop(k,0,v,y);
  press(k);
  for(const d of sides){
    const x=2.764*d;
    k.box(x,y+.379,v-.969,.164,.736,1.196,dark,pine);
    k.box(x,y+.786,v-.969,.232,.076,1.196,wood);
    k.box(x,y+1.631,v,.126,3.229,.134,0x804327,pine);
    k.box(x,y+1.028,v,.181,.459,.172,0xb88059,pine);
    k.box(x,y+2.651,v,.291,.136,.188,0x6a3827);
    block(x,y,v-.943,.243,1.364,3.33);
  }
  k.box(0,y+2.754,v,5.961,.17,.218,0x8b512a,pine);
  k.box(0,y+2.85,v,6.16,.067,.322,0x52372c);
  k.box(0,y+2.623,v,1.623,.077,.155,china,tube);
  k.box(1.917,y+1.858,v-.194,.777,.987,.094,wood);
  k.front(1.917,y+1.857,v-.135,.754,.949,0xffffff,menu);
  for(const x of [1.61,2.22])k.box(x,y+2.531,v-.185,.013,.409,.013,iron);
  block(0,y,v,5.908,.814,2.88);
  block(0,y,v-1.82,5.741,.512,1.94);
  yield;
  for(let j=0;j<3;j++){
    const h=y+.84+j*.054;
    k.barrel(-1.532,v,[[h,.075,steel],[h+.062,.119,china],[h+.085,.138]],12);
    k.barrel(-1.192,v-.058,[[h,.072,steel],[h+.054,.128,steel],[h+.092,.138]],12);
  }
  k.barrel(-1.041,v+.153,[[y+.84,.066,0x9d8858],[y+1.015,.079]],9);
  for(let i=-4;i<=4;i++){
    const x=-1.041+i*.011,z=v+(i%2?.128:.181);
    rod(k,[x,y+.991,z],[x+i*.019,y+1.127+.022*Math.cos(i*1.71),z],.0058,steel);
  }
  k.box(0,y+.46,v-1.831,5.45,.92,.49,0x979385);
  k.box(0,y+1.637,v-1.853,5.45,.106,.459,0x714534,pine);
  for(let i=-3;i<=3;i++){
    const x=.712*i;
    k.box(x,y+1.306,v-1.845,.077,.617,.364,dark);
    k.barrel(x+.237,v-1.886,[[y+1.683,.088,0x38332b],[y+1.782,.114,0x624636],
      [y+1.942,.078,0x573324],[y+1.982,.102]],8);
    k.box(x+.247,y+1.792,v-1.767,.087,.111,.064,i%2?0xcd7e52:china);
    if(i%3===0)yield;
  }
}
