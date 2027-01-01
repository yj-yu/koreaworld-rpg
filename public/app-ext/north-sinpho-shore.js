// Estimate the land side from the opening pictures. A low glazed
// packing hall on one side, a round stair between the two roofs and
// an ochre pavilion in front. No separate interior or simulation.
import { rod } from './north-moorings.js';
import { glass, grate, sign, nets } from './north-sinpho-paint.js';

const plaster=0xeeeae1,white=0xfffcf5,ice=0xc6d8d7,steel=0x687479;
const navy=0x375565,grey=0xa79983,base=2.26;
const {sin,cos,PI}=Math;

function stair(k,block){
  const x=39,z=-34.2;
  k.box(x+1,14.61,z-5.9,14.45,24.92,12.7,plaster);
  block(x+1,z-5.9,14.45,12.7,base,25);
  for(let i=0;i<6;i++){
    const a=PI*(i+.5)/6;
    block(x+cos(a)*3.26,z+sin(a)*3.26,3.59,6.55,base,23,a*180/PI-90);
  }
  for(let i=0;i<14;i++){
    const a=i*PI/14,b=(i+1)*PI/14;
    function point(t,r,h){return [x+cos(t)*r,h,z+sin(t)*r];}
    function band(r,y,u,h,col,tex){
      k.face(point(b,r,y),point(a,r,y),point(a,u,h),point(b,u,h),col,tex,.784);
    }
    for(let j=0;j<6;j++){
      const h=base+j*3.59,r=j===4?7.59:6.68;
      band(6.68,h,6.68,h+3.23,i%4===1?ice:white,glass);
      if(r>6.68)band(6.68,h+3.23,r,h+3.313,grey);
      band(r,h+3.23,r,h+3.59,white);
      if(r>6.68)band(r,h+3.59,6.68,h+3.66,plaster);
    }
    band(6.68,23.8,7.42,24.02,steel);
    band(7.42,24.02,7.42,24.571,white);
    k.face(point(a,7.42,24.571),point(b,7.42,24.571),[x,24.571,z],null,grey);
  }
  k.box(x,26.094,z-1.37,14.55,6.447,3.74,plaster);
  k.front(x,27.063,z+.513,13.801,4.123,white,sign);
  k.box(x,29.341,z-1.37,14.735,.162,3.972,white);
  // Behind the deep visor the doors meet at a pair of steel pulls.
  k.box(x,3.952,-27.776,4.621,3.424,.864,navy);
  for(const s of [-1,1]){
    const a=x+s*.848;
    k.box(a,3.799,-27.304,1.65,3.106,.077,ice,glass);
    k.box(a,2.466,-27.222,1.595,.294,.07,steel);
    for(const h of [3.017,4.131])k.box(a,h,-27.191,1.63,.057,.06,ice);
    k.box(x+s*.179,3.648,-27.119,.037,.832,.039,white);
    for(const h of [3.247,4.053])k.box(x+s*.179,h,-27.177,.037,.047,.131,steel);
    k.box(x+s*1.765,3.853,-27.215,.121,3.236,.167,white);
  }
  k.box(x,5.878,-27.314,5.78,.329,2.612,plaster);
  for(const s of [-1,1]){
    k.box(x+2.57*s,4.035,-26.272,.212,3.567,.206,steel);
    block(x+2.57*s,-26.272,.216,.216,base,3.67);
  }
}

function offices(k,block){
  k.box(72.8,10.956,-43,53.6,17.494,17.47,plaster);
  block(72.8,-43,53.6,17.47,base,17.5);
  for(let j=0;j<4;j++){
    const h=2.26+j*3.929;
    for(const s of [-1,1]){
      const z=-43+8.767*s;
      k.box(72.8,h+2.003,z,52.76,2.786,.09,navy);
      k.box(72.8,h+3.687,z,53.446,.529,1.07,white);
      for(let i=0;i<15;i++){
        const x=48.313+i*3.498;
        k.front(x,h+2.043,z+.062*s,3.06,2.231,(i+j*3)%8<3?ice:white,glass);
        k.box(x,h+.911,z+.107*s,3.232,.112,.338,grey);
      }
    }
    for(let i=0;i<4;i++)k.box(99.619,h+2.05,-49+4.028*i,.141,2.21,3.2,ice,glass);
  }
  k.box(72.8,19.721,-43,54.21,.33,18.176,white);
  for(const x of [52.37,84.76]){
    k.box(x,20.407,-46,6,1.09,3.62,ice);
    k.box(x,20.517,-46,6.3,.82,3.7,white,grate);
  }
  for(const s of [-1,1]){
    const x=72+15.646*s;
    for(let i=0;i<4;i++){
      k.box(x,3.915,-23.479+3.685*i,.15,2.927,3.119,ice,glass);
      k.box(x+.083*s,2.509,-23.479+3.685*i,.366,.204,3.297,steel);
    }
  }
  k.box(72,4.68,-18,31.21,4.949,14.32,navy);
  block(72,-18,31.21,14.32,base,5);
  for(let j=0;j<10;j++){
    const x=58.006+j*3.11;
    k.front(x,3.896,-10.78,2.89,3.184,white,glass);
    k.box(x-1.491,3.994,-10.579,.181,3.627,.523,0x865330);
  }
  k.box(72,6.453,-17.95,31.946,1.789,15.48,0xd49545);
  k.box(72,7.427,-17.95,32.251,.194,15.81,0xffda92);
  for(let j=0;j<31;j++)k.box(57+j,6.441,-10.203,.024,1.781,.04,0xb57238);
}

function hall(k,block){
  k.box(-4.1,6.704,-41,57.8,9.144,17.99,plaster);
  block(-4.1,-41,57.8,18,base,9.23);
  k.box(-4.1,11.434,-41,58.12,.46,18.491,white);
  for(const s of [1,-1]){
    const z=-41+9*s;
    for(let i=0;i<10;i++){
      const x=-30.022+5.762*i;
      k.box(x,8.845,z,5.396,2.03,.286,steel);
      k.front(x,8.865,z+.174*s,5.244,1.946,white,glass);
      k.box(x,7.855,z+.1*s,5.627,.201,.5,white);
      if(i%3===2)k.box(x,4.312,z,4.16,4.128,.128,ice,grate);
    }
  }
  for(let i=0;i<3;i++){
    const x=-18.498+17.286*i;
    k.box(x,6.416,-31.568,4.732,.215,.884,ice);
    k.box(x,6.089,-31.738,4.741,.167,.508,steel);
    for(const s of [-1,1]){
      k.box(x+2.106*s,4.37,-31.719,.227,4.241,.381,grey);
      k.box(x+2.113*s,2.707,-31.505,.231,.885,.183,0xdd9a31);
    }
  }
  k.box(-4.1,6.734,-30.947,57.86,.238,2.502,white);
  k.box(-4.1,6.535,-29.708,57.936,.335,.179,steel);
  for(let i=0;i<=10;i++){
    const x=-32.346+5.65*i;
    k.box(x,4.514,-30.2,.27,4.504,.27,plaster);
    block(x,-30.2,.278,.278,base,4.56);
  }
  for(const x of [-31,-6.87,22]){
    k.box(x,12.161,-42,3.377,1.066,3.23,ice);
    k.box(x,12.764,-42,3.671,.152,3.58,white);
  }
}

function racks(k,x,z,block){
  const y=2.048+(12-z)*.0053;
  block(x,z,3.851,1.931,y,1.681);
  for(const d of [-1,1]){
    for(const s of [-1,1])k.box(x+1.77*d,y+.794,z+.836*s,.099,1.738,.1,steel);
    for(const h of [.242,.974,1.622])k.box(x,y+h,z+.833*d,3.678,.103,.133,steel);
  }
  for(let j=0;j<2;j++){
    const h=y+.31+j*.697;
    for(let i=0;i<3;i++){
      const u=x-1.145+i*1.153;
      k.box(u,h+.237,z,1.076,.479,1.468,(i+j)%3?white:0xb8c8e6,nets);
      for(const d of [-1,1])k.box(u+.281*d,h+.226,z,.044,.515,1.497,0xc8b991);
    }
  }
  for(const s of [-1,1])rod(k,[x-1.718,y+.399,z+.87*s],[x+1.716,y+1.621,z+.87*s],.021,steel);
}

// Windswept evergreens beyond the orange trim of the packing yard.
function shelter(k,x,z,seed,block){
  const ground=2.048+.0053*(12-z);
  const scale=.927+.224*cos(seed*4.2);
  const profile=[[0,.16,0x594631],[1.918,.124,0x7e6240],[3.743,.061]];
  k.box(x,ground+.19,z,3.973,.376,4.47,grey);
  k.box(x,ground+.376,z,3.777,.081,4.292,0x534e3a);
  k.barrel(x,z,profile.map(([h,r,c])=>[ground+h*scale,r,c]),7);
  block(x,z,3.97,4.47,ground,.526);
  for(let i=0;i<7;i++){
    const t=seed+i*2.319,r=(i===6 ? .41 : 1.088+.324*sin(t))*scale;
    const a=x+cos(t)*r,b=z+sin(t)*r,h=ground+(1.856+.411*i)*scale;
    rod(k,[x,h-.63,z],[a,h+.12,b],.057,0x71604a);
    const c=[0x3f613e,0x516b37,0x45613d,0x636e41][i%4];
    function tip(j,f){
      const w=cos(j*PI*2/7+t),d=sin(j*PI*2/7+t);
      const m=scale*((f ? .75 : 1.076)+.234*w*d);
      return [a+m*w,h+(f ? .425 : .185*d*w),b+m*d];
    }
    for(let j=0;j<7;j++){
      k.face(tip(j,0),tip(j+1,0),tip(j+1,1),tip(j,1),c,null,.612);
      k.face(tip(j,1),tip(j+1,1),[a-.256,h+1.114*scale,b],null,c);
      k.face(tip(j+1,0),tip(j,0),[a,h-.397,b],null,0x354733);
    }
  }
}

export function* yard(k,block){
  hall(k,block);yield;
  stair(k,block);yield;
  offices(k,block);yield;
  for(let j=0;j<6;j++){
    shelter(k,94.9+1.42*sin(j),-23.7+5.474*j,j*1.62,block);
    if(j===2)yield;
  }
  for(const x of [13.2,17.5,62.3])racks(k,x,-12.78+(x>20?15:0),block);
}
