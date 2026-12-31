// The mapped courtyard is level here. A seam and a shallow taper
// join the raised sidewalk at the end of the row of shops.
import {render} from './north-kowon-print.js';
export const top=z=>.022+.06*Math.max(0,Math.min(1,(z+25.087)/7));
export function* lane(k,block){
  k.place(0,0,0,0);
  const x=-.334,w=1.558;
  for(let j=0;j<8;j++){
    const a=-18.087-j*1.75,b=a-1.75;
    for(let i=-1;i<=1;i++){
      const l=x+w*(i-.5),r=l+w;
      const y=top(a),h=top(b);
      const c=[0xb6ad9c,0xa69e91,0xb8ad9e,0xbdb4a5][(i*5+13*j+9)%4];
      k.face([l,y,a],[r,y,a],[r,h,b],[l,h,b],c,render);
    }
    const u=x+w*1.5+.183;
    k.box(u,.012,b+.875,.347,.082,1.747,0x8d8272,render);
    if(j===1||j===5){
      k.box(u,.055,b+.98,.303,.023,.721,0x4a4542);
      for(let n=0;n<12;n++)k.box(u,.071,b+.661+.057*n,.274,.01,.022,0x79766f);
    }
    yield;
  }
  // The two sides are visible between the back walls and the rail.
  for(const d of [-1,1]){
    k.box(x+d*2.349,.013,-29.987,.048,.047,4.191,0x938a79);
  }
  for(const a of [-8.788,8.461]){
    k.place(a,.016,-39.264,0);
    for(const d of [-1,1]){
      k.box(.764*d,.195,0,.178,.429,.508,0x98938b);
      k.box(.764*d,.565,-.203,.063,.575,.07,0x5e675e);
    }
    for(let i=-1;i<=1;i++)k.box(0,.438,.173*i,1.996,.049,.155,0x936646,render);
    for(const y of [.613,.792])k.box(0,y,-.159,1.998,.137,.042,0x986c51,render);
    block(a,0,-39.264,1.993,.505,.88);
    yield;
  }
}
