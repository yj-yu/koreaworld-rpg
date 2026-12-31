import {tiles,stone,glint,flowers,notice} from './north-changgwang-art.js';
import {shops} from './north-changgwang-plan.js';

const {min,max,hypot,atan2,PI,round}=Math;
const dark=0x3c322b,frame=0x886448,sand=0xd4c1ae;
const sea=[0x8fcbb8,0x75a9ae,0x448678,0x548281,0xde925b];
const enamel=[0xdbccb9,0xc5ac96,0xede3d1,0xcab8a4];

// Set the glass behind a two-stage bevel. Vertical facets are visibly
// longer than the clipped corners on the green panels.
export function octagon(k,x,y,z,w,h,lit){
  const ring=[[.61,-1],[1,-.46],[1,.46],[.61,1],[-.61,1],[-1,.46],[-1,-.46],[-.61,-1]];
  let edge;
  for(const [s,d,col]of [[1,0],[.949,.147,0xdfd8ce],[.897,.157,0xf4eddf],
    [.841,.081,0xb6a591],[.803,.075,0xf4e6d6],[.763,.027,0x4b4137]]){
    const p=ring.map(([a,b])=>[x+w*s*a,y+h*s*b,z+d]);
    if(edge)for(let i=0;i<8;i++){
      const j=(i+1)%8;
      k.face(edge[i],edge[j],p[j],p[i],col);
    }
    edge=p;
  }
  for(let i=1;i<7;i++){
    k.face(edge[0],edge[i],edge[i+1],null,0x26292d);
    if(lit){
      const glow=j=>[edge[j][0],edge[j][1],z+.049];
      lit.face(glow(0),glow(i),glow(i+1),null,0x755042);
    }
  }
}

function portal(k,x,l,w,h,seed){
  const half=w/2;
  k.front(x,(l+h)/2,.201,w,h-l,dark);
  for(const d of [-1,1]){
    const c=x+d*half*.5;
    k.front(c,(l+h)/2,.214,half-.114,h-l-.171,0x696563,glint,.81);
    k.box(x+d*(half+.124),(l+h)/2,.363,.338,h-l+.22,.332,sand,stone);
    const a=x+d*.106;
    k.front(a,(h+l)*.5,.278,.067,h-l,dark);
    k.box(a,l+1.111,.303,.031,.438,.108,0xe2be80);
  }
  k.box(x,h+.186,.326,w+.714,.466,.484,sand,stone);
  k.front(x,h+.2,.575,w,.217,sea[seed%5]);
}

export function* shopfronts(k,floor){
  for(let j=1;j<shops.length-1;j++){
    const [a,b,kind]=shops[j];
    const [c,d]=shops[j+1];
    if(!kind||kind===4)continue;
    const w=hypot(c-a,d-b),x=(a+c)*.5,z=(b+d)*.5;
    const h=floor(x,z+.5),low=min(h,floor(a,b+.3),floor(c,d+.3))-.08;
    k.place(x,0,z,atan2(d-b,c-a)*180/PI);
    const cap=enamel[j%4];
    for(const s of [-1,1]){
      k.box(s*(w*.5-.262),(4.87+low)/2,.271,.43,4.87-low,.37,cap,stone);
    }
    for(let i=0;i<4;i++){
      const dw=w/4;
      k.front(dw*(i-1.5),5.911,.148,dw-.022,1.585,cap,stone);
    }
    k.box(0,4.764,.298,w,.214,.348,cap);
    k.front(0,5.019,.274,w-.31,.313,0xf2e8da,flowers);
    if(kind===2){
      k.front(0,(low+4.597)/2,.184,w-.921,4.597-low,0xffffff,tiles);
      portal(k,0,low,2.03,max(3.67,h+2.449),j);
      if(w>4.58)k.front(-w*.328,h+1.54,.256,.612,.822,0xf6ead9,notice);
    }else if(kind===3){
      const n=round(w/3.5);
      for(let i=0;i<n;i++){
        const x=w*((i+.5)/n-.5);
        k.front(x,(low+4.523)*.5,.172,w/n-.013,4.539-low,0xffffff,tiles);
        if(i===(n>>1))portal(k,x,low,2.037,max(3.98,h+2.397),j);
        else octagon(k,x,(h+4.618)/2,.205,min(1.084,w/n*.292),min(1.598,(4.256-h)*.429));
      }
    }else{
      const n=max(2,round(w/1.41)),dw=(w-.959)/n;
      k.front(0,(low+4.384)*.5,.185,w-.918,4.384-low,dark);
      for(let q=0;q<n;q++){
        const t=(q+.5-n*.5)*dw;
        k.front(t,(h+4.499)*.5,.203,dw-.094,3.867-h,q%3?0x6c6a6a:0x7e776d,glint,.838);
        k.front(t,3.599,.266,dw-.024,.089,frame);
      }
      k.front(0,h+.251,.229,w-.92,.558,cap,stone);
      k.front(0,4.383,.254,w-.873,.213,sea[j%5]);
    }
    if(j%4===1)yield;
  }
  k.place(0,0,0,0);
}
