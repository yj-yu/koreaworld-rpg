// The towers seen from the lawn share the rhythm of a low shop block
// and a taller, narrower house above it. The roofs and the first setback
// face opposite ends. Only the ground-level paving follows the terrain.
import { grid } from './saemunan-glass.mjs';
import { disk,fan,landing } from './boramae-roofs.mjs';

const {round,max}=Math;
const stone=0xd4c8b5,light=0xe6ded0,trim=0x776e65;
const steel=0x758083,shadow=0x344d5a,mint=0x8aaaa6,green=0x649380;

function terrace(k,bounds,Y,rows,front,paint){
  const {base}=k.site,dy=(Y-base)/rows;
  for(const [i,w] of k.tier(k.rect(...bounds),base,Y,0x919b88).entries()){
    const {length:l,surface,extrusion:rib}=w;
    grid(k,w,0,l,base,Y,rows,round(l/1.93),i*2,0);
    for(let j=0;j<rows;j++){
      const t=base+dy*j;
      rib(0,l,t,t+dy*.41,-.046,.14,paint,light);
      surface(0,l,t+dy*.41,t+dy*.45,.111,steel);
    }
    const cols=i===2?front:3;
    for(let j=1;j<cols;j++){
      const s=j*l/cols;
      rib(s-.54,s+.54,base,Y,-.063,.31,paint,light,trim);
    }
    rib(0,l,Y-.49,Y,-.052,.31,paint,light);
    k.edge(w,0,l,Y,.71);
  }
  k.proxy(bounds,base,Y,paint);
}

export function omni(k){
  const {roof:y,floors}=k.site;
  const step=30.34,bounds=[-22.12,20.14,-6.83,29.24];
  terrace(k,bounds,step,6,3,stone);
  for(const [l,r] of [[-20.68,-8.1],[1.04,12.37]]){
    const bounds=[l,r,-20.46,-6.83];
    for(const [i,w] of k.tier(k.rect(...bounds),k.site.base,step,stone).entries()){
      if(i===2)continue;
      grid(k,w,0,w.length,k.site.base,step,6,6,2+i,0,true);
    }
    k.proxy(bounds,k.site.base,step,stone);
  }
  for(const l of [-20,-9,3,13.15])k.garden([l,l+5.95,25.32,27.82],step);
  // South core and back court leave a U-shaped opening on the east.
  const plan=[[-20.32,-19.77],[-8.2,-19.77],[-8.2,-3.99],[1.11,-3.99],
    [1.11,-19.77],[12.08,-19.77],[12.08,-4.21],[15.77,-4.21],
    [15.77,22.75],[-20.32,22.75]];
  const rows=floors-8,dy=(y-step)/rows;
  for(const [i,w] of k.tier(plan,step,y,0x898e84).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const front=i===8;
    grid(k,w,0,l,step,y,rows,max(1,round(l/1.96)),1+i,0);
    for(let j=0;j<rows;j++){
      const h=step+dy*j;
      surface(0,l,h,h+dy*.46,.035,light);
      w.cap(.014,l-.014,h+dy*.46,.022,.19,stone);
    }
    if(front){
      rib(.18,5.23,step,y,-.023,.31,light);
      rib(5.2,11.66,step,y,-.044,.17,0xa08774,light);
      grid(k,w,5.88,10.94,step,y,rows,2,9,.198,true);
      for(const u of [11.68,16.32,20.34,33.81,l-.36])
        rib(u-.42,u+.42,step,y,-.072,.27,light,stone);
    }else{
      rib(0,.75,step,y,-.062,.31,stone);
      if(l>20)rib(l*.51,l*.61,step,y,-.032,.28,light);
    }
    k.edge(w,0,l,y,.86);
    rib(-.15,l+.15,y-.84,y,-.094,.38,light,stone,trim);
  }
  k.proxy([-20.32,15.77,-4.21,22.75],step,y,0xaeb5b5);
  for(const [l,r] of [[-20.32,-8.2],[1.11,12.08]])
    k.proxy([l,r,-19.77,-4.21],step,y,0xbebbb1);
  disk(k,7.57,0x79917d,7);
  k.shed([-17.19,-5.17,6.33,18.4],y,y+4.34);
  fan(k,-14.04,-2.38,6.7,7.11);
  k.shed([-.78,12.44,10.28,17.14],y,y+3.72);
  k.box([-18.25,-3.74,6.05,18.91],y+4.34,y+4.67,steel,light);
  for(const x of [-17.8,-10.18]){
    k.box([x,x+.21,-17.54,-8.25],y,y+.47,steel,light);
  }
  const glass=k.strip([15.77,22.75],[-20.32,22.75]);
  for(const u of [2.51,11.47,33.72]){
    glass.extrusion(u-.076,u+.076,step,y,-.06,.61,light,stone);
    glass.surface(u-.037,u+.037,step+.19,y+.71,.633,k.uv('liner'));
    k.box([15.77-u-.077,15.77-u+.077,22.57,23.36],y,y+2.55,light,stone);
  }
  // Thin open fins above the two outer corners of the west wall.
  for(const x of [-19.63,14.13]){
    for(let t=0;t<5;t++){
      const h=y+6.37-.83*t;
      k.box([x-.28,x+.28,19.23-t*1.06,20.29-t*1.06],y,h,light,stone);
    }
  }
}

export function parkSquare(k){
  const {roof:y,floors}=k.site;
  const step=32.86,crest=y-12.1;
  terrace(k,[-24.21,12.52,-20.77,21.52],step,6,2,0xc7c3ae);
  const bounds=[-22.66,11.56,-18.63,18.63];
  for(const [i,w] of k.tier(k.rect(...bounds),step,crest,green).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const front=i===2;
    const rows=floors-11,dy=(crest-step)/rows;
    grid(k,w,0,l,step,crest,rows,18,14+i,0);
    for(let j=0;j<rows;j++){
      const t=step+dy*j;
      surface(0,l,t,t+.84,.043,mint);
      surface(0,l,t+.81,t+.91,.068,shadow);
    }
    const strips=front?[0,.18,.32,.5,.68,.82,1]:[0,.35,.65,1];
    for(const t of strips){
      const a=t*l,u=front&&t>.2&&t<.8?.48:.16;
      rib(a-u,a+u,step,crest,-.026,.43,t===.5?stone:light,light,steel);
    }
    rib(0,l,crest-.51,crest,-.041,.3,mint,light);
  }
  k.proxy(bounds,step,crest,0x64999b);
  const upper=[-22.03,10.93,-17.47,16.92];
  for(const [i,w] of k.tier(k.rect(...upper),crest,y,green).entries()){
    const {length:l,extrusion:rib}=w;
    grid(k,w,0,l,crest,y,3,15,3+i,0);
    for(const t of [.01,.24,.39,.61,.76,.99]){
      const a=l*t;
      rib(a-.47,a+.47,crest,y,-.04,.22,stone);
    }
    rib(0,l,y-.83,y,-.05,.36,light,stone);
    k.edge(w,0,l,y,.88);
  }
  k.proxy(upper,crest,y,0x79a3a4);
  // The smaller crown cuts back from the two end bays. Keep its top
  // well below the landing on the opposite side of the equipment court.
  const cornice=k.strip([10.93,16.92],[-22.03,16.92]);
  for(const sign of [-1,1]){
    const shoulder=sign>0?0:cornice.length;
    for(let j=0;j<14;j++){
      const u=shoulder+(j+.5)*.49*sign,top=y+.16+(j+1)*.258;
      const [x,,z]=cornice.p(u,y);
      k.box([x-.245,x+.245,z-3.57,z-.09],y,top,0xc9c6c2,light);
    }
  }
  k.box([-15.17,4.07,13.35,16.83],y,y+3.772,0xc9c6c2,light);
  for(let j=0;j<6;j++){
    const u=11.27+j*1.97;
    cornice.surface(u,u+1.82,y+.13,y+3.63,-.064,0x608f93);
  }
  landing(k,12.88,17.28,green,true);
  k.shed([-4.15,6.76,-11.64,11.39],y,y+4.12);
  k.box([-3.3,5.93,-10.03,9.89],y+4.12,y+4.56,steel,0x838478);
  for(const t of [-12.54,12.54])fan(k,-12.39,t,8.16,4.11);
}
