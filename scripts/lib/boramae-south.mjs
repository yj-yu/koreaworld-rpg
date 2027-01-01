// On the park side of Shervill the two points face the running track.
// A lower glazed link between them makes the notch visible from the pond.
import { grid } from './saemunan-glass.mjs';
import { disk,fan,landing } from './boramae-roofs.mjs';

const stone=0xd4d2c9,white=0xe3e1d9,steel=0x648287,ink=0x234a54;
const green=0x639383,iron=0x424f5f;
const {max,round}=Math;

function shervillWing(k,x,north){
  const {base,roof:y,floors}=k.site;
  const rows=floors-2;
  const plan=[[x-12.63,-11.21],[x+12.63,-11.21],[x+12.63,11.46],
    [x,24.29],[x-12.63,11.46]];
  const panels=k.tier(plan,base,y,green);
  k.proxy([x-12.63,x+12.63,-11.21,16.05],base,y,0x427475);
  k.proxy([x-6.31,x+6.31,16.05,21.61],base,y,0x568988);
  for(const [i,w] of panels.entries()){
    const {length:l,extrusion:rib,surface}=w;
    const point=i===2||i===3,back=i===0;
    const bays=point?10:13;
    grid(k,w,0,l,base,y,rows,bays,(north?13:4)+i,0);
    const b=l/bays;
    for(let j=0;j<bays;j++){
      const u=b*j;
      if(j%5===0)rib(u-.079,u+.079,base,y,-.033,.156,steel,white);
      else surface(u-.044,u+.044,base,y,.023,ink);
    }
    if(back)rib(l*.34,l*.66,base,y,-.081,.29,stone,white);
    if(!point&&!back)rib(l*.32,l*.41,base,y,-.032,.33,white,stone);
    if(point){
      // A narrow stack of vent lights interrupts both balcony ribbons.
      for(let j=0;j<rows;j++){
        const t=base+(y-base)*j/rows;
        const u=i===2?l*.63:l*.37;
        surface(u-.38,u+.38,t+.61,t+1.35,.039,0x93a495);
        surface(u-.38,u+.38,t+1.4,t+2.12,.039,0x628482);
      }
    }
    for(let j=1;j<rows;j++){
      const t=base+(y-base)*j/rows;
      surface(0,l,t-.41,t+.15,.044,ink);
      surface(0,l,t-.16,t+.143,.072,point?white:steel);
      if(point)w.cap(-.05,l+.05,t+.143,.025,.32,white);
    }
    rib(-.043,l+.043,y-.96,y,-.03,.28,steel,white);
    k.edge(w,0,l,y,.77);
  }
  k.shed([x-8.16,x+8.16,-9.49,1.35],y,y+6.74);
  k.box([x-8.48,x+8.48,-9.93,1.74],y+6.74,y+7.25,steel,white);
  k.proxy([x-8.16,x+8.16,-9.49,1.35],y,y+7.25,stone,0);
  // Projecting vent hoods and the sun screen on each service block.
  k.box([x-5.96,x+6.12,-8.3,-3.77],y+7.25,y+7.66,steel,0xb6babc);
  const front=k.strip([x+8.16,1.35],[x-8.16,1.35]);
  for(let i=0;i<10;i++){
    const u=1.12+i*1.54;
    front.extrusion(u-.066,u+.066,y+.15,y+6.74,.024,.29,stone,white);
  }
  if(north){
    for(const u of [x-4,x+4])fan(k,u,7.27,6.2,5.97);
    k.shed([x-4.4,x+4.4,11.61,15.69],y,y+3.61);
  }else landing(k,13.37,13.83,green,true);
}

export function shervill(k){
  const {base,roof:y,floors}=k.site;
  const top=y-(y-base)*6/(floors-2);
  const link=[-16.29,-1.44,-10.74,8.67];
  for(const w of k.tier(k.rect(...link),base,top,0x829e93)){
    if(Math.abs(w.dx)<.5)continue;
    const {length:l,extrusion:rib}=w;
    grid(k,w,0,l,base,top,floors-8,9,8,0);
    for(let j=0;j<9;j++)rib(l*j/9-.06,l*j/9+.06,base,top,-.057,.23,ink);
    for(let j=1;j<floors-8;j+=2){
      const t=base+(top-base)*j/(floors-8);
      w.surface(0,l,t-.19,t+.14,.051,steel);
    }
    rib(0,l,top-1.26,top,-.062,.31,ink,white);
    k.edge(w,0,l,top,.9);
  }
  k.proxy(link,base,top,0x345e68);
  k.shed([-12.77,-5.23,-6.24,2.7],top,top+2.61);
  shervillWing(k,-28.92,true);
  shervillWing(k,11.19,false);
}

// The Lotte apartment block has a paler stone frame with three recessed
// balcony stacks. The elevated north disk is visible above the parapet.
export function lotte(k){
  const {base,roof:y,floors}=k.site;
  const rows=floors-2,step=(y-base)/rows;
  const plan=[[-28.43,-22.82],[13.62,-22.82],[13.62,11.69],[9.76,11.69],
    [9.76,17.81],[-24.15,17.81],[-24.15,11.69],[-28.43,11.69]];
  for(const [i,w] of k.tier(plan,base,y,0x6c887a).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const front=i===4;
    const n=front?15:max(2,round(l/2.12));
    grid(k,w,0,l,base,y,rows,n,i+7,0,!front&&i!==0);
    if(front){
      for(const t of [0,2,5.67,9.33,13,15]){
        const u=l*t/15;
        rib(u-.43,u+.43,base,y,-.056,.32,white,stone);
      }
      for(let j=0;j<rows;j++){
        const b=base+step*j;
        surface(l*2/15,l*13/15,b,b+.81,.055,iron);
        rib(0,l,b+.66,b+1.17,.011,.24,stone,white,steel);
      }
    }else{
      const cols=max(1,round(l/10));
      for(let j=0;j<=cols;j++){
        const u=l*j/cols;
        rib(u-.24,u+.24,base,y,-.062,.27,stone,white);
      }
    }
    rib(-.16,l+.16,y-1.42,y,-.073,.38,white,stone);
    k.edge(w,0,l,y,.96);
  }
  k.proxy([-28.43,13.62,-22.82,11.69],base,y,0xb3aea4);
  k.proxy([-24.15,9.76,11.69,17.81],base,y,0xc4bbae);
  disk(k,7.41,0x55786d,9);
  // A shallow arched cap sits above the park-facing stone spandrel.
  const front=k.strip([9.76,17.81],[-24.15,17.81]);
  const half=front.length/2;
  front.extrusion(-.51,front.length+.51,y-2.58,y-.11,-.28,.51,white,stone,steel);
  for(let j=-9;j<10;j++){
    const u=half+j*.77,top=y+.33+1.73*Math.sqrt(1-(j/9.54)**2);
    const [X,,Z]=front.p(u,y);
    k.box([X-.385,X+.385,Z-.71,Z+.032],y,top,white,stone);
  }
  k.shed([-11.82,.24,-8.28,2.82],y,y+4.12);
  k.box([-10.27,-1.15,-7.26,1.79],y+4.12,y+4.42,steel,iron);
  for(const x of [-5.71,6.22])for(const z of [-14.39,8.28])fan(k,x,z,8.32,4.54);
  k.shed([4.72,10.33,-6.48,3.44],y,y+3.81);
}
