// A and B step out towards a curved corner. The taller end slab follows
// the road. Storeys above the shop block use the local floor count.
import { grid } from './saemunan-glass.mjs';
import { fan,landing } from './boramae-roofs.mjs';
import { solarRoof,duoRoof } from './mangu-roofs.mjs';

const {max,min,round,sin,cos,PI}=Math;
const ivory=0xe2e2d9,blue=0x87989f,limestone=0xc8cfcb,pier=0xd4d2c4;
const shadow=0x435766,steel=0x5c747e;

function bay(k,w,y,h,n,i,style){
  const {length:l,extrusion:rib,surface}=w;
  const curve=style==='curve',spine=style==='spine',duo=style==='duo';
  grid(k,w,0,l,y,h,n,max(1,round(l/(spine?2.11:1.59))),i,0,spine);
  const coat=duo?pier:ivory;
  if(curve){
    for(let j=0;j<n;j++){
      const z=y+j*(h-y)/n;
      surface(0,l,z,z+.55,.034,limestone);
    }
  }else{
    const width=spine?.78:duo?.48:.31;
    for(const a of [0,l-width])rib(a,a+width,y,h,-.1,.22,coat,ivory,steel);
    const dt=(h-y)/n;
    for(let j=0;j<n;j++){
      const z=y+j*dt;
      surface(0,l,z,z+dt*(duo?.31:spine?.36:.2),.044,coat);
    }
    if(l>11){
      const dx=spine?l*.14:duo?1.35:.55;
      const u=l/2;
      rib(u-dx,u+dx,y,h,-.09,.4,spine?limestone:coat,ivory,blue);
      if(duo||spine)grid(k,w,u-dx*.49,u+dx*.49,y,h,n,1,i,.416,true);
    }
    if(l>20){
      for(const t of [.25,.75]){
        const d=l*t;
        rib(d-.44,d+.44,y,h,-.06,.26,limestone,ivory,steel);
        surface(d-.15,d+.15,y,h,.27,blue);
      }
    }
  }
  if(!duo){
    const level=y+(h-y)*Math.floor(n/2)/n;
    surface(0,l,level-.26,level+1.35,.064,shadow);
    for(const z of [level-.42,level+1.21])rib(-.035,l+.035,z,z+.32,-.04,.38,ivory,ivory,steel);
  }
  surface(0,l,h-.52,h,.057,coat);
  k.edge(w,0,l,h,duo?1.03:.78);
}

function twin(){
  const ring=[[-19.5,13.54],[-14.42,13.54],[-14.42,5.05],[-7.66,5.05],
    [-7.66,-3.91],[.54,-3.91],[.54,-14.02],[10.92,-14.02],
    [10.92,-22.06],[22.33,-22.06],[22.33,-3.9],[24.11,-3.9]];
  for(let j=0;j<=6;j++){
    const a=PI*j/12;
    ring.push([19.32+4.79*cos(a),19.92+4.79*sin(a)]);
  }
  ring.push([-3.88,24.71],[-3.88,19.81],[-19.5,19.81]);
  return ring;
}

function baseWing(k,plan,y,top,rows,front){
  for(const [i,w]of k.tier(plan,y,top,blue).entries()){
    const {length:l,extrusion:rib,surface}=w;
    grid(k,w,0,l,y,top,rows,max(1,round(l/2.31)),i,0);
    for(let j=1;j<rows;j++){
      const h=y+(top-y)*j/rows;
      surface(0,l,h-.38,h+.09,.047,steel);
    }
    const n=l<4?1:round(l/4.31);
    for(let j=0;j<n;j++){
      const t=l*(j+.5)/n;
      rib(t-.31,t+.31,y,top,-.031,.39,i===front?ivory:limestone,ivory,blue);
    }
    rib(0,l,top-.57,top,-.03,.47,ivory,ivory,steel);
  }
}

export function amco(k,top){
  const {wing,roof:h,floors}=k.site;
  if(wing==='C'){
    const retail=[[-21.56,-17.28],[24.91,-17.28],[24.91,-.46],[21,1.35],
      [21,21.2],[-21.56,21.2]];
    const high=49.64;
    baseWing(k,retail,top,high,6,4);
    const plan=[[-16.33,-8.71],[.18,-8.71],[.18,-13.7],[14.11,-13.7],
      [14.11,-16.9],[23.63,-16.9],[23.63,16.36],[-13.72,16.36],
      [-13.72,9.34],[-16.33,9.34]];
    for(const [i,w]of k.tier(plan,high,h,limestone).entries()){
      bay(k,w,high,h,floors-12,i+2,i===6?'front':'spine');
    }
    k.proxy([-22,23,-17,21],8.36,high,blue);
    k.proxy([-15,23,-11,16],high,h,ivory);
    fan(k,16.8,-9.18,7.28,5.07);
    fan(k,-9.82,-2.7,6.54,6.2);
    k.shed([13.12,20.34,-3.38,11.09],h,h+3.43);
    landing(k,14.37,14.37,0x767f77,true);
  }else{
    for(const [i,w]of k.tier(twin(),top,h,ivory).entries()){
      bay(k,w,top,h,floors-6,i+3,i>=12&&i<18?'curve':i===11||i===18?'front':'spine');
    }
    k.proxy([-19,23,-5,21],8.11,top,blue);
    k.proxy([-5,24,-5,24],top,h,limestone);
    k.proxy([9,22,-22,-5],top,h,ivory);
    k.proxy([-15,-5,6,19],top,h,ivory);
    solarRoof(k);
  }
}

export function duotris(k,top){
  const {landings,roof:y}=k.site;
  // Each square roof sits over its own shaft. The two towers share the
  // arcade below. Leave a view of the sky between the upper floors.
  for(const [lift,[x,z]]of landings.entries()){
    const a=x-12.73,b=x+12.73,n=z-12.78,s=z+12.78;
    const box=[a,b,n,s];
    const ring=[[a,n],[x-4.42,n],[x-4.42,n-.93],[x+4.42,n-.93],
      [x+4.42,n],[b,n],[b,s],[x+4.42,s],[x+4.42,s+.93],
      [x-4.42,s+.93],[x-4.42,s],[a,s]];
    for(const [i,w]of k.tier(ring,top,y,blue).entries()){
      if(w.length>2)bay(k,w,top,y,k.site.floors-5,i+lift*4,'duo');
      else w.surface(0,w.length,top,y,0,steel);
      if(i===5||i===11){
        for(let j=0;j<9;j++){
          const h=top+(y-top)*j/9;
          w.extrusion(.49,w.length-.49,h,h+.29,-.047,.33,ivory,ivory,shadow);
        }
      }
    }
    k.proxy(box,8.32,y,ivory);
    duoRoof(k,x,z,lift);
  }
}
