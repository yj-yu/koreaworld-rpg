// The open forecourt follows the two slope triangles of every 10 m
// ground cell. Clip them to the paving joints rather than covering
// hillside, back lane or the strip along the central road.
import {step,bulb,lamp} from './north-rajin-paint.js';
import {rod} from './north-moorings.js';
const {floor,ceil,min,max,abs,cos,sin,PI}=Math;
const stone=0xb2ada1,dark=0x626760,glaze=0x505f65;

function cut(polygon,axis,edge,d){
  const out=[];
  let last=polygon.at(-1);
  for(const p of polygon){
    const lo=(last[axis]-edge)*d,hi=(p[axis]-edge)*d;
    if(lo*hi<0){
      const t=lo/(lo-hi);
      out.push(last.map((a,i)=>a+(p[i]-a)*t));
    }
    if(hi>=0)out.push(p);
    last=p;
  }
  return out;
}

function tile(k,p){
  const x=p.map(q=>q[0]),z=p.map(q=>q[2]);
  const step=4.24;
  for(let i=max(-7,floor(min(...x)/step));i<min(7,ceil(max(...x)/step));i++){
    const band=cut(cut(p,0,i*step+.013,1),0,(i+1)*step-.013,-1);
    for(let j=max(0,floor((min(...z)-18)/step));j<min(9,ceil((max(...z)-18)/step));j++){
      const q=cut(cut(band,2,18+step*j+.013,1),2,18+step*(j+1)-.013,-1);
      const colour=[0xc2bdaf,0xbeb8ad,0xc1bbaf,0xbfb9ab][(i*7+j*j)&3];
      for(let t=2;t<q.length;t++){
        const a=q[0],b=q[t-1],c=q[t];
        const area=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
        if(abs(area)>.032)k.face(a,b,c,null,colour);
      }
    }
  }
}

export function* paving(k,site,land){
  const {x,z,angle}=site,a=angle*PI/180,c=cos(a),s=sin(a);
  const vertex=(i,j)=>{
    const dx=(floor(x/10)+i)*10-x,dz=(floor(z/10)+j)*10-z;
    const u=dx*c+dz*s,v=dz*c-dx*s;
    return [u,land(u,v)+.034,v];
  };
  for(let i=-4;i<4;i++){
    for(let j=-6;j<1;j++){
      const a=vertex(i,j),b=vertex(i,j+1),c=vertex(i+1,j),d=vertex(i+1,j+1);
      tile(k,[a,b,c]);tile(k,[d,c,b]);
    }
    yield;
  }
  k.box(0,.04,11.127,59.32,.079,13.731,stone);
  k.box(0,.068,12.19,59.35,.039,6.329,0x868484);
  for(let i=-9;i<=9;i++){
    k.box(i*3.12,.081,6.817,3.116,.071,4.127,0xe6e4dc,step);
    k.box(i*3.12,.074,16.854,3.106,.062,2.214,0xeceae2,step);
    for(const v of [8.964,15.465])
      k.box(i*3.12,.083,v,3.085,.106,.166,0xc2b9aa);
  }
  for(let i=-22;i<=22;i++){
    const u=i*1.306;
    k.box(u,.107,7.389,1.293,.046,.295,0x8b8280);
    if(i%7===1){
      k.box(u,.152,7.39,.644,.054,.312,dark);
      for(let j=-4;j<=4;j++)k.box(u+j*.067,.186,7.39,.035,.022,.256,0x303b3d);
    }
  }
}

// Globe cluster and a separate pair of double floodlights. The forms
// follow the two different poles visible across the apron.
export function* lighting(k,block){
  const blue=0x13619e,white=0xe2e6df,metal=0x748388;
  for(const [x,z,t]of [[-26.38,8.146,8.24],[9.114,16.147,10.86]]){
    const tall=x>0;
    k.barrel(x,z,[[.06,.242,stone],[.43,.236,stone],[.53,.178,dark],
      [1.14,.149,tall?metal:blue],[1.24,.102,white],[t,.064]],9);
    block(x,z,.453,.453,t);
    if(tall){
      for(const h of [t-1.25,t-.114]){
        k.box(x,h,z,2.184,.087,.074,glaze);
        for(const d of [-1,1]){
          const u=x+d*.765;
          k.box(u,h+.309,z,.622,.497,.316,glaze);
          k.box(u,h+.317,z+.16,.557,.431,.077,metal);
          k.front(u,h+.303,z+.212,.471,.319,0xffffff,lamp);
          for(const s of [-1,1])k.box(u+s*.333,h+.154,z,.048,.37,.092,metal);
          k.box(u,h+.562,z+.119,.663,.049,.542,dark);
        }
      }
      for(let i=0;i<7;i++)k.box(x-.11,7.811+i*.291,z,.351,.034,.067,metal);
    }else{
      k.barrel(x,z,[[t-.93,.114,blue],[t-.731,.43,blue],[t-.492,.524,dark],[t-.411,.398]],10);
      for(let i=0;i<7;i++){
        const a=2*PI*i/7,u=x+.704*cos(a),v=z+.704*sin(a);
        rod(k,[x,t-.774,z],[u,t-.431,v],.035,metal);
        k.barrel(u,v,[[t-.504,.103,dark],[t-.32,.117,white],[t-.1,.226,white],
          [t+.087,.189,white],[t+.189,.103]],8);
        k.front(u,t-.094,v+.23,.221,.264,0xffebbc,bulb);
      }
      k.barrel(x,z,[[t-.57,.14,blue],[t+.418,.076,0xaf5443],
        [t+.581,.192,0xb13c37],[t+.749,.041]],8);
    }
    yield;
  }
}
