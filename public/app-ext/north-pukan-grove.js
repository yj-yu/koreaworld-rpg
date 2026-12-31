// Courtyard tree and the crowns visible over the walls. Include the
// forks among the year-round surfaces and put all the leaves at the end.
import {rod} from './north-moorings.js';
import {leaves,bark} from './north-pukan-paint.js';
import {place} from './north-pukan-finish.js';
import {court} from './north-pukan-plots.js';
const {cos,sin}=Math;
const stems=[[-45.64,-2.53,4.41],[-37.97,8.76,4.08],[-29.77,7.91,4.93],
  [-20.95,-3.38,3.42],[-9.47,-5.75,4.64],[-11.66,-9.53,4.38],
  [-3.65,8.85,5.02],[7.85,-6.8,4.01],[15.17,-4.56,3.74],
  [25.49,7.13,4.86],[23.43,11.24,3.73],[30.77,-6.32,4.831]];
const brown=0x644633,shade=0x433529;
function trunk(k,x,h,z){
  const ring=(j,a)=>{
    const [u,y,v,r]=j;
    return [x+u+r*cos(a),h+y,z+v+r*sin(a)];
  };
  const profile=[[0,-.077,0,.139],[.013,.32,.027,.086],[.105,1.28,-.079,.069],
    [.299,1.86,.034,.063],[.509,2.49,.085,.047]];
  for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7,b=(i+1)*2*Math.PI/7;
    for(let j=1;j<profile.length;j++){
      const p=profile[j-1],q=profile[j];
      k.face(ring(p,a),ring(p,b),ring(q,b),ring(q,a),0xd6c6ae,bark);
    }
  }
}
export function* branches(k,hit,ground,y,hold){
  const buds=[];
  function tree(x,h,z,r,n,small){
    const foot=[x,h-.21,z],b=[x+.087,h+r*.39,z-.074];
    const tip=[x+(small?.51:-.12),h+r*.76,z+.087];
    if(small)trunk(k,x,h,z);
    else{
      rod(k,foot,b,.112,shade);
      rod(k,b,tip,.079,brown);
    }
    for(let i=0;i<6;i++){
      const a=i*2.411+n*1.742,d=(i%3+1)*.19+.42;
      const u=small?tip[0]+.24*cos(a):x+d*cos(a);
      const v=z+d*sin(a)*(small?.74:1);
      const t=h+r*(.75+i*.036);
      const p=[u,t,v];
      rod(k,i%2===0?tip:b,p,.032,brown);
      const m=small?.207:.518;
      const q=[u+cos(a-.32)*m,t+.497,v+sin(a-.32)*m];
      rod(k,p,q,.019,shade);
      buds.push([small,q[0],q[1],q[2],a]);
    }
  }
  k.place(0,0,0,0);
  for(const [n,[x,z,h]] of stems.entries()){
    const b=ground(x,z);
    tree(x,b,z,h,n,false);
    hit(x,b-.155,z,.282,.32,2.58);
    yield;
  }
  place(k,court,y);
  tree(-1.219,.037,.99,3.24,1,true);
  k.box(-1.219,.041,.99,.632,.071,.632,0x6d5b42);
  for(const s of [-1,1]){
    k.box(-1.219+s*.326,.111,.99,.089,.134,.746,0xbbbbb4);
    k.box(-1.219,.116,.99+s*.352,.581,.116,.085,0xa79d87);
  }
  hold(-1.219,.01,.99,.734,.747,2.71);
  return buds;
}
export function* crowns(k,buds,y){
  k.place(0,0,0,0);
  for(const [n,[small,x,h,z,a]]of buds.entries()){
    if(small)place(k,court,y);
    for(let j=0;j<6;j++){
      const b=a+j*2.456,u=cos(b),v=sin(b),d=small?.497:1;
      const w=d*(.882+.28*sin(n*3.71+j));
      const r=j===4?0:.528*d,top=h+.191*d;
      const low=top-d*(.522+.71*(j%3)/2);
      const p=(l,t,m)=>[x+u*l+v*m,t,z+v*l-u*m];
      const colour=[0x87ab51,0x80a352,0xa3b659,0x8a9943,0x81984b][(j+n)%5];
      const l=p(r-.454*d,top,-w),q=p(r-.454*d,top,w);
      k.face(p(r+.52*d,low,-w*.81),p(r+.52*d,low,w*.8),q,l,colour,leaves,.524);
      k.face(l,q,p(r-.962*d,top-.318*d,w*.51),p(r-.962*d,top-.318*d,-w*.538),colour,leaves);
    }
    if(n%5===0)yield;
  }
}
