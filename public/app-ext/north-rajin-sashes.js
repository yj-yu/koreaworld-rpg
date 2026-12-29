// Window frames and painted cloth share the packed, near mesh. Only
// the solid walls, window slots, roof and contacts stay in the chunk.
import {bulb} from './north-rajin-paint.js';
import {flat,sill,storey,bays,piers,pilaster,landings} from './north-rajin-form.js';
const {cos,sin,PI}=Math,sides=[-1,1];
const white=0xf4f6ec,steel=0x58858c,mint=0x46dfd0,foot=0x13777e;
const pale=0xffedcc,lime=0xffffe8,grey=0x92857b;
const fabric=[0xecbee5,0xf1d9ce,0x89b5bc,0xb9e1da,0xf4daaa,0xe4dbc4];

export function* sashes(k,row){
  const {front}=k;
  const block=(x,y,z,w,h,d,c)=>k.box(x,y+h/2,z,w,h,d,c);
  for(const s of sides){
    for(const v of [-3.84,0,3.84])
      block(24.464*s,.12,v,.147,4.214,.362,mint);
    block(24.528*s,3.676,0,.124,.231,8.929,mint);
    block(24.31*s,4.791,0,.317,.125,9.62,white);
  }
  block(0,4.59,-4.66,49,.21,.228,white);
  for(let i=-6;i<=6;i++){
    const x=i*3.57;
    front(x,2.478,-4.799,-2.46,1.626,white);
    front(x,2.4935,-4.935,-.096,1.527,steel);
  }
  for(const [x,w,base,top] of bays){
    const bar=(u,y,w,h)=>{
      front(u,y+h/2,4.671,w,h,white);
      front(u,y+h/2,4.441,-w,h,white);
    };
    for(const d of sides)bar(x+d*(w/2-.053),base,.114,top-base);
    const y=base?top-.843:2.457;
    bar(x,y,w,.102);
    if(base){
      block(x,base-.089,4.731,w+.252,.111,.292,white);
      bar(x,base,w,.077);
      for(const s of sides)bar(x+s*w*.221,base,.091,y-base);
      for(const s of sides)front(x+s*.39,(y+top)*.5,4.685,.073,top-y,steel);
    }
    bar(x,top-.072,w,.073);
  }
  yield;
  for(const x of piers){
    const [w,high]=pilaster(x);
    block(x,-.064,4.836,w+.112,.652,.562,foot);
    block(x,high-.1,4.82,w+.061,.131,.52,white);
  }
  for(const [x,w,y] of [[-18.74,10.546,6.06],[-9.46,7.16,5.439],
    [7.422,25.285,4.934],[22.175,3.821,4.256]]){
    block(x,y+.125,4.792,w,.077,.197,white);
  }
  yield;
  const a=row.angle*PI/180,dx=flat.x-row.x,dz=flat.z-row.z;
  k.place(dx*cos(a)+dz*sin(a),flat.y-row.y,dz*cos(a)-dx*sin(a),flat.angle-row.angle);
  for(const [sign,v,level] of landings){
    const h=level-flat.y;
    for(const d of sides){
      block(sign*8.881,h+.063,v+d*.59,.071,1.98,1.089,0x355454);
      block(sign*8.939,h+.924,v+d*.169,.037,.344,.058,0xb9b393);
      block(sign*8.956,h+1.317,v+d*.616,.042,.617,.889,0x48686d);
    }
    block(sign*8.711,h-.362,v,1.206,.36,2.971,0x9a9a90);
    k.box(sign*9.421,h+2.207,v,.21,.104,.521,pale,bulb);
    for(const d of sides){
      block(sign*8.773,h+.015,v+1.302*d,.163,2.234,.088,0xc7bda1);
      block(sign*9.231,h+2.061,v+1.413*d,1.273,.213,.081,0x7f725f);
    }
  }
  yield;
  const panel=(x,y,z,w,h,c)=>front(x,y+h/2,z,w,h,c);
  for(let j=0;j<7;j++){
    const h=sill+j*storey;
    // Stairwell and bedroom sash on the downhill gable.
    panel(0,h-.546,-23.499,-2.048,1.798,lime);
    for(const s of sides){
      panel(s*.333,h-.49,-23.69,-.071,1.717,pale);
      panel(s*4.36,h+.102,-23.492,-1.69,1.581,pale);
      panel(s*4.441,h+.152,-23.698,-.095,1.471,lime);
    }
    for(const s of sides){
      panel(s*5.69,h+.054,23.528,1.604,1.653,lime);
      panel(s*5.535,h+.081,23.73,.071,1.591,pale);
      const u=(j*5+(s>0?2:0))%6;
      panel(s*2.957,h-.08,23.752,.405,1.828,fabric[u]);
      panel(s*1.528,h+.121,23.775,.116,1.653,grey);
      if(j===2&&s===1){
        block(1.396,h+.36,24.875,1.45,.693,.118,0xb2786e);
        block(1.396,h+.467,24.95,1.461,.085,.061,0xe4ad96);
      }
    }
    block(0,h+.821,24.774,7.386,.089,.233,lime);
  }
  // Basement vents on the downhill end. The short iron bars sit
  // between two plaster reveals below the seven occupied storeys.
  for(let i=-2;i<=2;i++){
    const u=i*2.911;
    panel(u,-1.613,-23.425,-1.871,.849,0xb5ad9d);
    panel(u,-1.512,-23.474,-1.693,.645,0x374747);
    for(let j=-3;j<=3;j++)panel(u+j*.211,-1.523,-23.512,-.043,.674,grey);
    block(u,-1.675,-23.512,1.962,.098,.238,0xcac2b1);
  }
  yield;
  for(const sign of sides){
    // The frame, sash and fabric are thin planes. Keep box geometry
    // for the returns and projecting galleries only.
    const textile=(x,y,z,w,h,colour)=>{
      const a=z+sign*w/2,b=z-sign*w/2;
      k.face([x,y,a],[x,y,b],[x,y+h,b],[x,y+h,a],colour);
    };
    // The two downpipes turn down below the eaves. Break up the long
    // run of painted concrete with short ventilation louvres.
    for(const [v,base] of [[-15.926,-2.559],[15.926,-.156]]){
      const u=sign*7.97;
      block(u,base,v,.119,22.346-base,.116,0x796a5b);
      for(let i=0;i<7;i++)block(u,1.837+storey*i,v,.151,.069,.17,0x554e46);
      block(u,base,v,.151,.464,.171,0x48453e);
    }
    for(let i=-3;i<=3;i++){
      const v=i*6.37;
      if(!landings.some(([d,u])=>d===sign&&u===v)){
        const h=v< -16?-1.58:v< -5?-.962:v<4?-.412:v<12?.306:1.38;
        const w=sign*(i===3?8.981:7.893);
        for(const t of sides){
          const u=v+t*1.131;
          textile(w,h,u,1.472,.626,0xafaa97);
          textile(w+.054*sign,h+.06,u,1.322,.493,0x424644);
          for(let j=0;j<3;j++)textile(w+.108*sign,h+.141+j*.147,u,1.345,.051,0x81827c);
        }
      }
      for(let j=0;j<7;j++){
        const y=sill+j*storey;
        for(const s of sides){
          const z=v+s*1.376;
          const key=(i+3)*7+j+(s+1)*3+(sign+1);
          const x=sign*7.937;
          textile(x-sign*.124,y-.096,z,1.986,1.657,pale);
          textile(x+sign*.097,y-.081,z+.21,.109,1.614,lime);
          if(key%4)textile(x+sign*.073,y+.026,z-.62,.465,1.41,fabric[key%6]);
          if(key%5===1)textile(x+sign*.168,y+1.098,z,1.739,.083,lime);
        }
      }
      yield;
    }
  }
  k.place(0,0,0,0);
}
