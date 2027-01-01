// Whitewash stops at the first forks. The bent uprights carry the
// long rectangular luminaires over the grass strip by the pavement.
import {rod} from './north-moorings.js';
import {leaves,guide,crossing,warm} from './north-hoeryong-paint.js';
const {sin,cos,PI}=Math;
const silt=0xe5deca,ink=0x263e5d,metal=0x8a8780,iron=0x646a70;
const lights=[-125,-90,-55,-19,16,52,87,114];

function arrows(k,x,y,z){
  k.place(x,y,z,90);
  for(const d of [-1,1])k.box(.521*d,1.43,-.034,.041,2.89,.046,silt);
  for(let j=0;j<3;j++){
    const h=2.674-j*.46;
    k.box(-.092,h,.028,1.126,.435,.052,silt);
    k.face([.465,h-.217,.053],[.722,h,.053],[.465,h+.217,.053],null,silt);
    k.face([.429,h-.192,.065],[.674,h,.065],[.429,h+.192,.065],null,ink);
    k.front(-.085,h,.064,1.094,.406,0xf1f1ed,[guide[0],guide[1]+29*j,72,27]);
  }
  k.place(0,0,0,0);
}

function light(k,block,u,v,h){
  k.box(u,h+.47,v,.309,.94,.309,0xaca69a);
  k.box(u,h+4.573,v,.135,7.546,.135,metal);
  const shape=[[0,8.25],[.19,8.448],[.63,8.592],[1.22,8.641],[1.97,8.602]];
  for(let i=1;i<shape.length;i++){
    const [a,b]=shape[i-1],[c,d]=shape[i];
    rod(k,[u,h+b,v+a],[u,h+d,v+c],.043,metal);
  }
  k.box(u,h+8.509,v+2.261,.322,.171,1.173,iron);
  k.box(u,h+8.391,v+2.303,.299,.086,1.064,0xfffaea,warm);
  block(u,h,v,.31,.31,7);
}

function flag(k,u,v,h){
  k.box(u,h+.976,v,.028,1.958,.028,0x6e8c83);
  const p=(x,y)=>[u-x*.473,h+1.923-y*.608-x*.224,v+.19*sin(x*3.3)+y*.079];
  for(let i=0;i<3;i++){
    const a=i/3,b=(i+1)/3;
    k.face(p(a,1),p(b,1),p(b,0),p(a,0),i===1?0xa72831:0xd64239,null,.785);
  }
}
export function* posts(k,deck,block){
  const v=-7.939;
  for(const u of lights)light(k,block,u,v,deck.at(u,v));
  for(let u=-120;u<=119;u+=15)flag(k,u,v,deck.at(u,v));
  yield;
  for(const x of [-128.72,108.53]){
    const h=deck.at(x,v);
    arrows(k,x,h,v);
    block(x,h,v,.121,1.24,2.819);
    const u=x+2.19,y=deck.at(u,v);
    k.place(u,y,v,90);
    k.box(0,1.36,0,.053,2.753,.053,metal);
    k.box(0,2.468,.087,.684,.684,.082,ink,crossing);
    k.front(0,2.468,.141,.681,.681,0xffffff,crossing);
    k.place(0,0,0,0);
    block(u,y,v,.135,.126,2.82);
  }
}

export function* trunks(k,deck,block){
  const crowns=[];
  for(let j=0;j<32;j++){
    const x=-123+j*7.643+.23*sin(j*5.31),v=-8.103+.054*sin(j*3.49);
    if(lights.some(u=>Math.abs(x-u)<1.075)||x>107&&x<112)continue;
    const h=deck.at(x,v),s=.94+.14*cos(1.165*j);
    const a=[x,h,v],b=[x+.092*cos(j),h+.75*s,v+.035];
    const c=[x+.192*sin(j),h+1.32*s,v+.027];
    rod(k,a,b,.084,0xdad6c0);rod(k,b,c,.074,0x675541);
    block(x,h,v,.185,.179,2.22);
    for(let i=0;i<3;i++){
      const t=PI*2*i/3+j*1.672;
      const u=c[0]+cos(t)*.457,d=c[2]+sin(t)*.46;
      const p=[u,h+1.69*s,d],q=[u+.332*sin(t),h+2.384*s,d+.226*cos(t)];
      rod(k,c,p,.046,0x564336);
      rod(k,p,q,.028,0x604932);
      crowns.push([q[0],q[1]+.438*s,q[2],t,s]);
    }
    if(j%5===0)yield;
  }
  return crowns;
}

export function* canopy(k,crowns){
  for(const [i,[x,y,z,t,s]]of crowns.entries()){
    const green=i%3===0?0x5a863b:i%3===1?0x609443:0x7c9345;
    for(const a of [t,t+1.645]){
      const p=(u,v)=>[x+cos(a)*u-v*.18,y+s*v,z+sin(a)*u+v*.274];
      k.face(p(-1.02,-1.162),p(1.02,-1.162),p(1.02,1.162),p(-1.02,1.162),green,leaves,.559);
    }
    if(i%26===0)yield;
  }
}
