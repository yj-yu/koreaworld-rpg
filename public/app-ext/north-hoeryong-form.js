// Individual roof breaks and setbacks are estimates between the two
// cross streets. From west to east, leave the built end block standing.
import {sideDoor} from './north-hoeryong-details.js';
import {grille as fret} from './north-hoeryong-casements.js';
import {wall,sill} from './north-hoeryong-pavement.js';
import {porcelain,slate,lattice,door,moon,curtain,shop,tube} from './north-hoeryong-paint.js';
const sides=[-1,1],grey=0x757678,cream=0xf1eae1,oak=0x4a4641;
const runs=[-129,-109,-83,-59,-34,-10,10,31,55,74,98,115];
export function frontage(deck){
  return runs.slice(1).map((b,j)=>{
    const a=runs[j],u=(a+b)*.5;
    return {a,b,u,style:[2,0,1,0,0,0,2,0,1,0,2][j],w:b-a,h:u===0?sill:deck.at(u,wall)+.17,
      v:wall-(u===0?0:[.23,.6,.19,.77,.41][j%5]),
      rise:[4.58,4.49,4.84,4.5,4.35,4.77][j%6],
      tint:[0xe9d5b7,0xe2ccc4,0xe9e7dc,0xf0dfd3][j%4],
      green:[0x71968e,0x7c9791,0x648681][j%3]};
  });
}

// A shallow tiled roof with lifted hips. The overhang shades the
// frieze, and the two rolled ends follow the line of the ridge.
function roof(k,{a,b,w,u,v,h,rise,green}){
  const top=h+rise,back=v-8.54;
  const front=v+.39,spine=(front+back)/2,hip=2.93;
  const n=Math.ceil(w/4.4);
  for(const z of [front,back]){
    function point(i,t){
      const x=a+hip*t+(w-hip*2*t)*i/n;
      const lift=Math.max(0,1-Math.min(i,n-i))*.13;
      return [x,top+t*(.94+.33*t)+lift,z+t*(spine-z)];
    }
    for(let i=0;i<n;i++){
      for(let j=0;j<3;j++){
        const t=j/3,m=(j+1)/3;
        k.face(point(i,t),point(i+1,t),point(i+1,m),point(i,m),green,slate);
      }
      const l=point(i,0),r=point(i+1,0);
      k.face([l[0],l[1]-.15,z], [r[0],r[1]-.15,z],r,l,0x7b9891,slate);
      const other=z===front?v-.01:back+.45;
      k.face([l[0],l[1]-.15,z],[r[0],r[1]-.15,z],[r[0],top-.17,other],
        [l[0],top-.17,other],0x968875);
    }
  }
  for(const s of sides){
    const edge=u+s*w*.5;
    k.face([edge,top+.13,front],[edge,top+.13,back],
      [edge-s*hip,top+1.4,spine],null,green,slate);
    k.box(edge-s*hip,top+1.47,spine,.28,.21,.31,0x71928a);
  }
  k.box(u,top+1.312,spine,w-hip*2+.49,.197,.25,0x76918c);
}

function grille(k,x,v,h,color,w,style){
  k.front(x,h+2.17,v+.026,w+.18,1.47,0x433f43);
  k.front(x,h+2.17,v+.044,w,1.34,color,style?fret:lattice);
  k.box(x,h+1.454,v+.065,w+.35,.081,.216,0xc1c0bc);
  k.box(x,h+2.912,v+.12,w+.196,.104,.315,cream);
  for(const s of sides)k.box(x+s*(w+.096)*.5,h+2.198,v+.089,.107,1.388,.173,0xaba39b);
}

// Tile the plinth and wall in short sections so the courses keep their
// size around different spans and continue through the end bays.
function shell(k,block,run){
  const {a,v,u,w,h,rise,tint}=run,r=v-8.08;
  const room=u===0;
  const n=Math.ceil(w/3.41);
  if(!room){
    k.box(u,h+1.65,r+4,w-.021,5.03,8,0xcac1b4);
    block(u,h-.85,r+4.04,w,8.12,5.56);
  }
  const full=h+rise-.166;
  for(let j=0;j<n;j++){
    const x=a+w*(j+.5)/n;
    if(!room||Math.abs(x)>3.3){
      k.front(x,h-.111,v,w/n,1.264,grey,porcelain,.79);
      k.front(x,(h+.521+full)*.5,v,w/n,full-h-.521,tint,porcelain,.81);
    }else{
      k.front(x,(full+h+3.49)*.5,v,w/n,full-h-3.49,tint,porcelain,.93);
    }
    k.front(x,(h-.56+full)*.5,r-.031,w/n,full-h+.56,tint,porcelain,.78);
    k.front(x,h+2.24,r-.061,1.57,1.34,0x858d8c,curtain);
  }
  for(const s of sides){
    const e=u+s*(w/2-.009);
    k.face([e,h-.85,v],[e,h-.85,r],[e,full,r],[e,full,v],tint,porcelain,.68);
  }
  k.box(u,full-.069,v+.041,w-.02,.13,.246,0xd1cebf);
  k.box(u,full-.26,v+.072,w-.015,.11,.306,0x8b594e);
  k.front(u,full-.64,v+.021,w,.058,0x9c7972);
  k.front(u,full-.81,v+.019,w,.057,0xa77976);
  k.box(u,h+rise-.234,r+4.05,w-.03,.141,8.19,0xaba999);
  for(const s of sides){
    const x=u+s*(w*.5-.23);
    k.box(x,h+1.75,v+.043,.37,4.4,.152,cream,porcelain);
    k.box(x,h-.081,v+.067,.46,1.26,.237,grey);
    grille(k,u+s*(w*.258+1.34),v,h,0xe6e4d2,Math.min(4.28,w*.231),run.style);
  }
}

function portico(k,block,run){
  const {v,u,h}=run,main=u===0;
  const z=v+1.41,top=h+3.629;
  if(!main){
    k.box(u,h-.364,v+.671,6.58,.74,1.52,grey);
    block(u,h-.63,v+.733,6.58,1.444,.688);
    k.front(u,h+1.48,v+.041,3.49,2.97,oak);
    k.front(u,h+1.46,v+.073,3.29,2.86,0xc1c6c0,door);
    k.front(u,h+3.209,v+.069,3.36,.437,0x909a89,lattice);
  }
  k.box(u,top+.136,z-.652,7.55,.35,1.918,cream);
  k.box(u,top+.408,z-.553,7.83,.263,2.221,0xf1e8cf);
  k.front(u,top+.302,z+.569,7.816,.092,0x9a6164);
  k.box(u,top+.59,z-.5,7.94,.146,2.3,0x638484,slate);
  for(let i=0;i<3;i++){
    const a=u-3.98+i*2.65,b=a+2.65;
    k.face([a,top+.661,z+.64],[b,top+.661,z+.64],[b,top+1.025,v-.13],
      [a,top+1.025,v-.13],0x9ab2a5,slate);
  }
  k.box(u,top-.064,z-.482,1.53,.081,.195,0xfff9ed,tube);
  if(main){
    k.box(u,top+.306,z+.695,2.87,.853,.186,0x662c28);
    k.front(u,top+.315,z+.8,2.81,.78,0xffffff,shop);
  }
  for(const s of sides){
    const x=u+3.256*s;
    k.box(x,h+1.711,v+.173,.934,3.559,.38,0xb68679,porcelain);
    k.front(x,h+1.983,v+.377,.878,.89,0xe7e1d9,moon);
    k.box(x,h+.076,v+.158,1.034,.684,.48,grey);
    for(const d of [1.334,3.175]){
      const x=u+s*d;
      k.barrel(x,z-.306,[[h-.044,.225,0xb4a99e],[h+.24,.225,grey],
        [h+.27,.191,cream],[top-.223,.163,0xc8b8a6],[top-.14,.245,cream],[top,.245]],main?12:8);
      block(x,h-.32,z-.306,.396,.42,3.89);
    }
  }
}

export function* outlets(k,block,bays){
  for(const bay of bays){
    shell(k,block,bay);
    yield;
    roof(k,bay);
    yield;
    if(bay.style)sideDoor(k,block,bay);
    else portico(k,block,bay);
    yield;
  }
}
