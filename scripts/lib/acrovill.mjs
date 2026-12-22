// Acrovill has two similar pairs of slabs. The garden wing is west of
// the taller block on A and south of it on B. The office block to the
// north has its own square grid, two green roof levels and a short plinth.
import { panes } from './dogok-west-glass.mjs';

const white=0xdddccf,shade=0x7f898a,sill=0xb8c4b8,cream=0xd6ccb8;
const louvre=0x51646a,steel=0x78848c,soil=0x71817e;

function homes(kit,box,low,high,rows,seed){
  const {tier,rect,proxy}=kit;
  const sides=tier(rect(...box),low,high,soil);
  proxy(box,low,high,0x82a8a0);
  for(const [i,w] of sides.entries()){
    const {length:l,surface,cap,extrusion:rib}=w;
    panes(kit,w,0,l,low,high,rows,seed+i*3);
    const dy=(high-low)/rows;
    for(let j=1;j<=rows;j++){
      const y=low+j*dy;
      // The dark reveal and the shallow slab edge sit between two
      // courses of glazing. Neither is stitched across a change in height.
      surface(.05,l-.05,y-.43,y-.35,.046,louvre);
      surface(.05,l-.05,y-.35,y,.23,j%4?cream:white);
      cap(.05,l-.05,y,.003,.23,white);
      cap(.05,l-.05,y-.35,.23,.002,shade);
    }
    for(const t of [.24,l-.24])rib(t-.23,t+.23,low,high,-.09,.46,white);
    if(l>22)for(const t of [2.21,l-2.21]){
      rib(t-.53,t+.53,low,high,-.04,.36,sill);
      rib(t-.22,t+.22,low,high,.31,.55,white);
      for(let j=1;j<=rows;j++){
        const y=low+j*dy;
        surface(t-.46,t+.46,y-1.32,y-.48,.57,louvre);
        surface(t-.44,t+.44,y-1.13,y-1.02,.58,shade);
      }
    }
    if(l>14){
      const bays=Math.max(1,Math.round(l/9.45));
      for(let k=1;k<bays;k++){
        const t=l*k/bays;
        rib(t-.091,t+.091,low,high,0,.34,sill);
      }
    }
  }
  return sides;
}

function terrace(kit,a,y,top){
  const {rect,shed,garden,edge}=kit;
  const foot=a?[-26.18,-13.42,-13.11,17.68]:[-20.54,11.18,12.19,25.13];
  const low=homes(kit,foot,kit.base,y,31,5);
  // The side nearest the main tower opens directly onto the setback.
  for(const [i,w] of low.entries())if(i!==(a?1:0))edge(w,0,w.length,y);
  const inset=a?[-23.42,-13.46,-9.21,13.7]:[-16.2,7.69,12.14,21.86];
  const upper=homes(kit,inset,y,top,5,11);
  for(const [i,w] of upper.entries())if(i!==(a?1:0))edge(w,0,w.length,top);
  const room=a?[-21.72,-14.18,-1.8,6.08]:[-8.16,-.71,12.65,20.11];
  shed(room,top,top+5.36);
  for(const plot of a?
    [[-24.94,-21.1,-11.54,-9.88],[-24.89,-21.21,14.46,16.2],
     [-21.24,-15.73,-7.36,-5.41],[-21.38,-15.15,9.48,11.71]]:
    [[-17.69,-11.21,22.28,24.16],[3.56,9.81,22.55,24.27],
     [-14.64,-9.11,16.16,18.36],[.36,6.51,16.16,18.36]]){
    garden(plot,plot[3]>(a?14:22)||plot[2]<-10?y:top);
  }
  // Keep the mechanical hut's vent visible beyond the planted edge.
  const w=kit.sides(rect(...room))[a?3:2];
  w.extrusion(1.22,w.length-1.22,top+1.64,top+2.66,.043,.34,steel,sill);
}

function plantLevel(kit,outline,y){
  const {site:{h,landing:[x,z],wing},block,proxy,volume,edge,plant,rect}=kit;
  for(const w of kit.sides(rect(...outline))){
    edge(w,0,w.length,y,1.45);
    w.surface(0,w.length,y+.59,y+1.29,.059,kit.uv('vent'));
    const n=Math.ceil(w.length/2.1);
    for(let j=0;j<=n;j++){
      const t=w.length*j/n;
      w.extrusion(t-.07,t+.07,y,y+2.34,-.17,.092,white);
    }
    w.extrusion(0,w.length,y+2.21,y+2.39,-.14,.19,white);
  }
  const a=wing==='A';
  const room=[x-6.29,x+6.29,z-5.72,z+5.72];
  kit.shed(room,y,h-1.11);
  proxy(room,y,h,white,0);
  const pad=kit.helipad(x,z,14.83,14.54,h-1.12,h,0x709177,{turn:!a});
  volume(rect(...pad.slice(0,4)),h-1.12,h,0);
  for(const side of [-1,1]){
    const u=a?x:x+11.49*side,v=a?z+11.54*side:z;
    const w=a?10.22:5.21,d=a?4.96:9.11;
    plant(u,v,w,d,y,2.13);
    volume(rect(u-w/2,u+w/2,v-d/2,v+d/2),y,y+2.194);
  }
  for(let j=0;j<6;j++){
    const u=x+(j-2.5)*2.15;
    block(u-.34,u+.34,z+6.12,z+7.03,y,y+1.34,steel,white);
    volume(rect(u-.34,u+.34,z+6.12,z+7.03),y,y+1.34);
  }
}

export function acrovill(kit){
  const {site:{wing},base}=kit;
  const a=wing==='A',roof=150.31,dy=(roof-base)/44;
  const outline=a?[-13.7,9.16,-17.24,17.91]:[-19.99,15.43,-10.29,12.38];
  const walls=homes(kit,outline,base,roof,44,a?1:8);
  const low=base+31*dy,high=base+36*dy;
  terrace(kit,a,low,high);
  for(const i of a?[1,3]:[0,2]){
    const w=walls[i],{length:l,extrusion:rib,surface}=w;
    const bottom=i===(a?3:2)?high:base,mid=l/2;
    rib(mid-3.46,mid+3.46,bottom,roof+2.24,.03,.66,white);
    const rows=Math.round((roof-bottom)/dy);
    for(let j=0;j<rows;j++){
      const y=bottom+j*dy;
      surface(mid-1,mid+1,y+.55,y+2.49,.68,kit.uv('reveal',.16,.35,.47,.32));
      rib(mid-3.46,mid+3.46,y+.01,y+.14,.61,.705,shade);
    }
    for(const t of [-2.94,2.94])rib(mid+t-.14,mid+t+.14,bottom,roof+2.47,.41,.84,sill);
    kit.nameplate(w,mid,roof+.22,.92,1.78,wing);
  }
  plantLevel(kit,outline,roof);
}

export function acrotel(kit){
  const {site:{landing:[x,z],h},base,rect,tier,edge,shed,proxy,volume}=kit;
  const outline=[-11.93,14.46,-25.27,16.97],roof=121.58;
  const walls=tier(rect(...outline),base,roof,0x848689);
  proxy(outline,base,roof,0xb4b5b0);
  for(const [i,w] of walls.entries()){
    const {length:l,extrusion:rib,cap,surface}=w;
    const bays=Math.round(l/kit.pitch),dx=l/bays;
    panes(kit,w,0,l,base,roof,30,3*i);
    for(let j=0;j<=bays;j++){
      const t=dx*j;
      rib(t-.14,t+.14,base,roof,-.01,.32,white);
    }
    for(let j=1;j<=30;j++){
      const y=base+j*(roof-base)/30;
      rib(.04,l-.04,y-.69,y,.02,.24,cream,white,shade);
      surface(.04,l-.04,y-.11,y,.26,white);
      cap(.04,l-.04,y-.71,.31,.01,shade);
    }
    for(const t of [.54,l-.54])rib(t-.31,t+.31,base,roof+.36,-.04,.54,white);
    if(i%2){
      const mid=dx*7;
      rib(mid-1.83,mid+1.83,base,roof+.15,.01,.58,cream);
      panes(kit,w,mid-1.36,mid+1.36,base,roof,30,1,true,.6);
    }
    edge(w,0,l,roof,1.16);
  }
  const core=[x-6.41,x+6.41,-19.74,z+5.76];
  shed(core,roof,h-1.24);
  proxy(core,roof,h,0xd7d3c8,0);
  kit.box([x-4.69,x+4.69,-18.16,-6.06],h-1.24,h-.97,cream,0x44877c);
  const pad=kit.helipad(x,z,13.26,13.44,h-1.25,h,0x599379,{ringMark:false});
  volume(rect(...pad.slice(0,4)),h-1.25,h,0);
  kit.plant(1.81,11.86,11.71,3.82,roof,1.55);
  volume(rect(-4.045,7.665,9.95,13.77),roof,roof+1.614);
}
