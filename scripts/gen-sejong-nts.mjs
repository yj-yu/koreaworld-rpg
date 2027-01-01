// Government Complex Sejong II, Building 16, National Tax Service.
// 8-14 Guksecheong-ro. OpenStreetMap contributors (ODbL), way 468747673.
// Preserve the separate block across the street. The construction record
// gives twelve above-ground storeys for this site. Dimensions are estimates.
import {addBox,addStrut,addPolyFrustum,addBlob,addZelkovaTree} from './lib/heritage-park-kit.mjs';
import {farBox,flat,inset,letters,parapet,prism,rect,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=24926,z=119988,ry=.532,top=57.81,skirt=-7.4,deck=17.64;
// Follow the built footprint, including both sets of steps and the
// railings. Stop inside the narrow verge along the north return.
const outline=[
  [-79.18,14.86],[-71.94,14.86],[-71.13,-46.12],[-37.57,-45.99],[-37.93,-19.34],[69.1,-18.93],
  [69.1,22.07],[72.23,22.07],[72.5,22.58],[72.5,28.05],[68.48,28.05],[68.43,31.79],
  [56.03,31.79],[56.03,39.34],[43.2,39.34],[43.2,38.07],[10.83,38.07],[8.24,45.86],
  [8.24,47.94],[-6.13,47.94],[-12.52,41.55],[-16.06,43.02],[-16.06,48.33],[-66.83,49.03],
  [-66.83,39.24],[-72.26,39.22],[-72.1,27.22],[-79.18,27.22]
];
const projected=P=>P.map(p=>toWorld(...p,ry).map(v=>+v.toFixed(4)));
const plan=projected(outline),coll=[],plat=[];
const facade=civicGlass({seed:468747673,base:[45,84,108],occupancy:.29,rough:.23,metal:.18});
const {b,glass,wrap,lit}=facade;
const warm=0xdfcdb0,limestone=0xecdeca,bright=0xf3eada,shadow=0x9d8d7d;
const tin=0xbec8c9,frame=0x718894,steel=0x405667,ink=0x213647,slate=0x56626a;
const copper=0xc87642,clay=0x9a5732,grit=0x938e83,sand=0xc0b7a4,grass=0x667953;
const box=(...p)=>addBox(b,...p),beam=(a,c,w,hex)=>addStrut(b,a,c,w,hex);
const face=(P,c)=>b.pushQuad(0,...P,c);
const front=(a,c,y,h,v)=>[[a,y,v],[c,y,v],[c,h,v],[a,h,v]];
const cap=(P,y,h,hex)=>prism(b,P,y,h,hex,{bottom:true});
const pier=(u,v,y,h,r,c,n=10,capTop=true)=>
  addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:r,y0:y,y1:h,hex:c,sides:n,capTop});
function volume(P,base,roof,rows,pitch,floor){
  prism(b,P,base,base+.29,slate,{bottom:true});
  wrap(P,base+.29,roof-.31,rows,{pitch,floor});
  cap(P,roof-.31,roof,tin);
  coll.push({pts:P,...(base>0?{low:base}:{}),h:roof});
}

// Cut the lower stone cheeks on a bias. The shadow runs up to the
// narrow head of each pier. The glazing remains continuous
// behind each band so it can pick up room lights on either elevation.
function reveals(a,c,low,high,bays,rows){
  const {L,at}=wallFrame(a,c),sx=L/bays,dy=(high-low)/rows;
  for(let j=0;j<rows;j++){
    const y=low+j*dy,h=y+dy;
    const sill=j===0?.89:.49,lintel=j===rows-1?.92:.27;
    for(const [p,q] of [[y,y+sill],[h-lintel,h]]){
      face([at(L,p,.86),at(0,p,.86),at(0,q,.86),at(L,q,.86)],limestone);
      // Consecutive storeys meet inside a solid band. Only build the
      // top and bottom surfaces that can be seen through an opening.
      if(q!==h||j===rows-1)face([at(L,q,.86),at(0,q,.86),at(0,q,0),at(L,q,0)],bright);
      if(p!==y||j===0)face([at(L,p,0),at(0,p,0),at(0,p,.86),at(L,p,.86)],shadow);
    }
    for(let i=0;i<=bays;i++){
      const v=sx*i,d=y+sill,f=h-lintel;
      const point=(off,y,depth)=>at(Math.max(0,Math.min(L,v+off)),y,depth);
      const l=point(-.32,d,.86),r=point(.32,d,.86);
      const L1=point(-.21,f,.86),R1=point(.21,f,.86);
      face([r,l,L1,R1],i%5?limestone:warm);
      face([l,point(-.65,d,.016),point(-.22,f,.016),L1],warm);
      face([point(.62,d,.016),r,R1,point(.23,f,.016)],bright);
    }
  }
}

// The central opening is occupied only at the back. The roof bridge
// spans it from the line of stone windows to the blue corner volume.
const mainRoof=53.83,bridge=43.19,shoulder=38.94;
const west=rect(-60.82,-47.32,-18.51,9.04);
const tower=rect(-26.77,54.92,-18.46,16.35);
const link=rect(-47.32,-26.77,-18.51,-9.14);
const span=rect(-47.32,9.6,-18.51,9.04);
volume(west,skirt,mainRoof,14,2.63,6);
volume(link,skirt,bridge,12,2.56,10);
volume(tower,skirt,shoulder,11,2.48,2);
volume(span,bridge,mainRoof,2,2.58,18);
reveals([-47.32,9.04],[-60.82,9.04],deck,bridge,5,6);
reveals([-60.82,9.04],[-60.82,-18.51],deck,mainRoof,11,8);
reveals([9.6,9.04],[-60.82,9.04],bridge,mainRoof,27,2);
reveals([54.92,16.35],[-26.77,16.35],deck,shoulder,30,5);
reveals([54.92,-18.46],[54.92,16.35],deck,shoulder,13,5);
box(-27.62,-26.75,deck,shoulder,-9.19,17.2,warm);
box(-26.94,55.81,shoulder-.22,shoulder+.22,16.34,17.27,bright);
// Only the two corner returns are solid. A continuous strip here
// would cover all eleven recessed bays on each of the eight floors.
box(-61.68,-60.82,deck,mainRoof,-19.36,-18.51,limestone);
box(-61.68,-60.82,deck,mainRoof,9.04,9.89,limestone);
box(-61.68,9.86,mainRoof-.15,mainRoof+.94,8.94,9.94,limestone);
const sign={pushQuad:(_,p,q,r,s)=>lit([p,q,r,s],'white')};
letters(b,'국세청',{x:-25.6,y:53.03,z:9.96,h:1.61,hex:ink,weight:.13,depth:.11});

// Glazed lift along the opening. Keep the slot next to it in shadow.
const lift=rect(-47.26,-41.29,-9.14,10.22);
volume(lift,deck,bridge,6,1.25,26);
for(let i=0;i<=6;i++){
  const u=-47.25+i*.99;
  box(u-.064,u+.064,deck,bridge,10.2,10.33,frame);
}
for(let j=0;j<=6;j++){
  const y=deck+j*(bridge-deck)/6;
  // Return each horizontal band into the outer mullions.
  box(-47.3,-41.25,y-.083,y+.083,10.165,10.41,j%2?tin:steel);
  box(-41.37,-26.69,y-.27,y+.1,-9.23,-8.3,slate);
}
for(let i=0;i<12;i++){
  const u=-40.96+i*1.13;
  box(u,u+.053,bridge-.068,bridge+.01,-8.89,9.08,shadow);
}

// A line of recessed glass runs across the north side before turning
// down to the entrance level. Its thin stone frame continues on both
// sides of the joint, around four rows of windows.
const upstand=rect(-26.77,9.6,-18.46,9.04);
volume(upstand,shoulder,bridge,1,2.45,31);
volume(rect(9.6,54.21,-18.46,10.18),shoulder,41.86,1,2.22,31);
reveals([-60.82,-18.51],[-35.22,-18.51],20.39,bridge,10,5);
reveals([-60.82,-18.51],[9.6,-18.51],bridge,mainRoof,27,2);
reveals([-29.06,-18.61],[54.92,-18.61],deck,shoulder,32,5);
reveals([35.8,-18.46],[54.92,-18.46],.17,deck,7,4);
for(const u of [-35.1,-29.42])box(u-.42,u+.42,20.38,bridge,-19.21,-18.36,warm);
box(-60.96,9.84,mainRoof-.19,mainRoof+.65,-19.27,-18.45,limestone);
box(-60.83,-35.02,19.84,20.63,-19.24,-18.28,limestone);
cap(rect(35.24,55.34,-19.54,-18.43),deck-.55,deck+.33,warm);
letters(b,'국세청',{x:-24.92,y:52.76,z:-19.38,h:1.54,hex:ink,weight:.14,depth:.077,dir:[-1,0]});

// An open well makes the upper gallery a ring. No pane or roof covers
// its centre. Back the overhang with metal ribs and a recessed soffit.
const lo=41.86,hi=55.71,slab=.36,W=9.6,E=55.37,N=-18.67,S=20.79;
const hole=rect(20.63,37.32,-6.68,8.36);
const cube=rect(W,E,N,S);
const walls=[rect(W,E,N,-6.68),rect(W,E,8.36,S),rect(W,20.63,-6.68,8.36),rect(37.32,E,-6.68,8.36)];
for(const P of walls){
  cap(P,lo,lo+slab,tin);
  cap(P,hi-slab,hi,slate);
  coll.push({pts:P,low:lo,h:hi});
}
// Two bands of occupied rooms, a deeper blue screen over the plant
// room and a matching skirt beneath the windows.
wrap(cube,43.19,51.17,2,{pitch:1.57,floor:23});
const inside=hole.slice().reverse();
for(let i=0;i<4;i++){
  const {L,at}=wallFrame(inside[i],inside[(i+1)%4]);
  // Finish the glazing at the two exposed slab edges of the light well.
  glass([at(L,lo+slab),at(0,lo+slab),at(0,hi-slab),at(L,hi-slab)],Math.round(L/1.53),3,i*9,8);
  const f=wallFrame(cube[i],cube[(i+1)%4]);
  const n=Math.round(f.L/1.57);
  for(let j=0;j<n;j++){
    const u=j*f.L/n;
    beam(f.at(u,lo+.33,.065),f.at(u,hi-.1,.065),.079,steel);
  }
  for(const [y,h,c] of [[lo+.29,43.19,0x344f66],[46.79,47.36,steel],
    [51.17,53.23,0x385369],[53.23,hi-.28,0x405c74]]){
    face([f.at(f.L,y,.04),f.at(0,y,.04),f.at(0,h,.04),f.at(f.L,h,.04)],c);
    beam(f.at(0,h,.08),f.at(f.L,h,.08),.075,frame);
  }
}
for(let i=0;i<=31;i++){
  const u=W+.36+i*1.45;
  box(u,u+.071,lo-.086,lo+.007,12.64,S-.075,shadow);
}
parapet(b,cube,hi,.86,tin,{t:.28,copeHex:frame});
parapet(b,inset(hole,.26),hi,.74,frame,{t:.23,copeHex:tin});

// A narrow band at the back carries the mechanical rooms above the
// pale bridge. Access hatches and extract louvres face the service yard.
const plant=rect(-59.12,7.44,-17.32,-4.92);
cap(plant,mainRoof,top-.27,0xc39e7b);
cap(inset(plant,.22),top-.27,top,tin);
coll.push({pts:plant,low:mainRoof,h:top});
for(const u of [-56,-44,-30,-16,1]){
  box(u,u+4.63,54.86,56.58,-17.46,-17.31,ink);
  for(let j=0;j<6;j++)box(u+.067,u+4.563,54.91+j*.26,54.98+j*.26,-17.55,-17.44,frame);
}

// The glazed western gallery stands on two rows of round columns.
// Recess the wall behind them and carry the walking surface beneath.
const gallery=[[-70.63,-45.6],[-38.09,-45.48],[-38.45,-18.83],[-60.82,-18.51],[-60.82,9.04],
  [-47.32,9.04],[-47.32,-9.14],[-26.77,-9.14],[-26.77,16.35],[-16.57,16.35],[-16.57,38.86],[-71.74,38.71]];
const ground=[[-69.15,-44.83],[-38.96,-44.85],[-38.94,-18.72],[-60.82,-18.51],[-60.82,9.04],
  [-47.32,9.04],[-47.32,-9.14],[-26.77,-9.14],[-26.77,16.35],[-26.64,16.35],[-26.64,28.57],[-63.79,28.57],[-63.79,9.18],[-69.43,9.18]];
const soffit=8.03;
volume(ground,skirt,soffit,3,1.68,11);
volume(gallery,soffit,deck,2,1.57,34);
const col=(u,v,y,r=.6)=>{
  // The collar closes the post at the soffit.
  pier(u,v,skirt,y,r,limestone,12,false);
  pier(u,v,y-.43,y,r+.054,frame,12);
  coll.push({pts:rect(u-r,u+r,v-r,v+r),h:y});
};
for(const v of [24.95,36.31]){
  for(let i=0;i<=6;i++){
    const u=-68.64+i*8.18;
    if(v<30&&i>0&&i<6)continue;
    col(u,v,soffit);
  }
}
const westFace=wallFrame(gallery.at(-1),gallery[0]);
for(let i=0;i<=42;i++){
  const t=i*westFace.L/42;
  const fin=(v,d)=>westFace.at(t,v,d);
  face([fin(8.16,.02),fin(8.16,.97),fin(deck,.97),fin(deck,.02)],shadow);
  beam(fin(8.13,.94),fin(deck,.94),.245,warm);
}
for(let j=0;j<=35;j++){
  const u=-71.63+j*1.57;
  box(u-.057,u+.057,8.12,17.46,38.67,39.03,frame);
  box(u-.054,u+.054,18.04,18.12,35.39,39.78,tin);
}
for(const y of [8.42,10.43,13.22,16.74,17.42]){
  box(-71.93,-16.52,y,y+.13,38.65,39.05,steel);
}
for(let j=0;j<5;j++){
  const v=35.48+1.04*j;
  box(-71.9,-16.38,18.16,18.26,v,v+.094,tin);
}
for(let j=0;j<6;j++){
  const u=-66.09+8.15*j;
  for(const v of [31.53,35.11]){
    lit([[u,soffit-.018,v],[u+3.32,soffit-.018,v],[u+3.32,soffit-.018,v+.19],[u,soffit-.018,v+.19]],'warm');
  }
}

// On the right a terracotta screen wraps a projecting public hall.
// Return the glazing into the west reveal and turn the joints at both
// corners. Keep the front line of columns open underneath the hall.
const orange=rect(33.08,67.93,21.54,31.28);
// The low eastern wing turns the corner at the same height. One
// continuous return leaves no pane inside the first stone reveal.
const eastWing=[[54.92,-18.42],[68.59,-18.42],[68.59,21.54],[33.08,21.54],[33.08,16.35],[54.92,16.35]];
volume(eastWing,skirt,19.98,6,1.6,28);
cap(orange,soffit,19.98,copper);
coll.push({pts:orange,low:soffit,h:19.98});
for(let i=0;i<=4;i++)col(35.19+i*7.62,28.72,soffit);
for(let j=0;j<21;j++){
  const y=soffit+.38+j*.544;
  face(front(33.07,67.94,y,y+.031,31.302),clay);
  if(j%3===0)box(33.08,67.94,y,y+.033,31.3,31.348,0xd7925e);
}
for(let j=0;j<=19;j++){
  const u=33.16+j*1.823;
  face(front(u,u+.028,soffit+.17,19.88,31.335),clay);
}
for(const v of [25.18,28.53]){
  const u=33.045;
  glass([[u,10.01,v-3.28],[u,10.01,v],[u,17.86,v],[u,17.86,v-3.28]],3,2,51,32);
  for(const z of [v-3.32,v-1.66,v])box(32.93,33.03,9.84,17.98,z-.065,z+.065,ink);
}
box(32.84,33.08,9.76,10,21.74,28.71,warm);
box(32.84,33.08,17.79,18.11,21.74,28.71,steel);
for(let j=0;j<4;j++){
  const u=37.43+j*7.67;
  lit([[u,8.014,26.67],[u+3.27,8.014,26.67],[u+3.27,8.014,26.86],[u,8.014,26.86]],'warm');
}

// Three paired doors under the glazed brow. Each pair has a recessed
// rail, a pair of pulls and a transom. The middle seam carries the ground
// reference, at the front of the threshold.
const entry=rect(-16.57,33.08,16.35,21.47);
volume(entry,skirt,17.58,6,1.57,16);
const threshold=.74;
for(let j=-1;j<=1;j++){
  const u=2.4+j*3.25;
  lit(front(u-1.606,u+1.606,threshold,5.57,21.531),'lobby');
  for(const d of [-1,1]){
    const a=u+d*.756;
    glass(front(a-.703,a+.703,.87,3.58,21.586),1,1,33+2*j+(d+1)/2,37);
    box(a-.712,a+.712,1.51,1.611,21.587,21.626,tin);
    box(a-.712,a+.712,threshold,.899,21.59,21.667,steel);
    const t=u+d*.178;
    box(t-.036,t+.036,1.38,2.41,21.68,21.756,sand);
    for(const y of [1.45,2.32])box(t-.035,t+.035,y,y+.051,21.59,21.722,steel);
  }
  box(u-.052,u+.052,threshold,3.66,21.524,21.627,frame);
  box(u-1.58,u+1.58,3.56,3.74,21.48,21.67,tin);
  box(u-1.63,u-1.51,threshold,5.79,21.48,21.69,tin);
}
box(7.16,7.29,threshold,5.79,21.48,21.69,tin);
box(-4.29,9.04,4.05,5.66,21.53,21.73,ink);
letters(sign,'국세청',{x:2.4,y:4.29,z:21.762,h:1.05,hex:bright,weight:.145,depth:.041});
const canopy=rect(-5.98,10.78,21.47,26.84);
cap(canopy,5.78,6.27,tin);
coll.push({pts:canopy,low:5.78,h:6.27});
for(let i=0;i<14;i++){
  const v=21.74+i*.35;
  box(-5.76,10.56,5.699,5.787,v,v+.049,frame);
}
for(let i=0;i<10;i++){
  const u=-4.79+i*1.58;
  lit([[u,5.673,22.14],[u+.106,5.673,22.14],[u+.106,5.673,26.22],[u,5.673,26.22]],'warm');
}
for(const u of [-5.32,10.12]){
  beam([u,6.28,26.36],[u,9.24,21.34],.074,steel);
  col(u,25.77,5.78,.157);
}
for(let i=0;i<=29;i++){
  const u=-16.42+i*1.683;
  if(u<-4||u>9)box(u-.053,u+.053,-2.19,17.44,21.45,21.627,steel);
  else box(u-.053,u+.053,6.37,17.44,21.45,21.627,steel);
}
for(const y of [8.26,12.27,16.35])box(-16.57,33.09,y,y+.13,21.47,21.72,frame);

// Continue the central path to the sidewalk. Short terminal treads
// connect to the lower curb when the coarse terrain is active.
const walk=[[21.46,-8.3,13.1,threshold],[29.32,-8.3,13.1,.19],[33.12,-8.3,13.1,.19],
  [37.06,-6.28,10.63,.073],[45.78,-2.95,7.73,-.15]];
function pave(P,y,ax,az,fill){
  const [dx,dz]=toWorld(ax,az,ry);
  const h=(u,v)=>y+ax*u+az*v;
  plat.push({pts:projected(P),slope:[y,dz,0,dx]});
  prism(b,P,skirt,h,grit);
  const point=([u,v],d=.013)=>[u,h(u,v)+d,v];
  face(P.toReversed().map(p=>point(p)),fill);
  return point;
}
for(let k=0;k<walk.length-1;k++){
  const [v,l,r,y]=walk[k],[w,L,R,h]=walk[k+1],s=(h-y)/(w-v);
  const point=pave([[l,v],[r,v],[R,w],[L,w]],y-s*v,0,s,sand);
  const p=(u,f,d)=>point([l+(L-l)*f+(r-l+(R-r-L+l)*f)*u,v+f*(w-v)],d);
  function strip(a,c,f,F,hex,d=.025){
    face([p(a,f,d),p(a,F,d),p(c,F,d),p(c,f,d)],hex);
  }
  const count=Math.ceil((w-v)/1.11);
  for(let i=0;i<count;i++){
    for(let j=0;j<12;j++){
      const q=.046+j*.075;
      strip(q,q+.073,(i+.008)/count,(i+.985)/count,(i+j)%4?0xc9c6c0:0xbab9b4);
    }
  }
  for(const a of [.026,.961])strip(a,a+.009,0,1,slate,.031);
  for(const a of [2.243,2.37,2.497]){
    face(rect(a,a+.076,v,w).reverse().map(p=>point(p,.047)),0xcba84e);
  }
  if(!k)for(let i=0;i<56;i++){
    const u=i/60+.036;
    strip(u,u+.011,.064,.089,steel,.043);
  }
}

const toe=i=>45.78+.33*i;
for(let i=1;i<=5;i++){
  const v=toe(i-1),w=toe(i),y=-.15-.156*i;
  const step=pave(rect(-2.95,7.73,v,w),y,0,0,sand);
  face(rect(-2.92,7.7,w-.077,w-.018).reverse().map(p=>step(p,.025)),bright);
}

// Keep the western colonnade connected across the natural rise in the
// ground. The top of each step carries the same crossfall as the landing.
// End each run below the lowest of the three terrain samples.
const hill=.034,landing=.19-8.3*hill;
const westCap=(a,c,v,w,y,hex)=>pave(rect(a,c,v,w),y,-hill,0,hex);
const apron=westCap(-66.32,-8.3,29.32,33.12,landing,0xbbb6ae);
westCap(-66.32,-16.57,28.54,29.32,landing,sand);
westCap(-66.32,-16.57,33.12,38.78,landing,sand);
for(let i=0;i<28;i++){
  const u=-66.22+i*2.067;
  face(rect(u,u+2.01,29.56,32.86).reverse().map(p=>apron(p,.031)),i%3?sand:0xb2b4b6);
  if(i<24){
    face(rect(u,u+2.01,33.4,38.36).reverse().map(p=>apron(p,.034)),i%3?0xc8c2b9:0xb7b1a8);
    face(rect(u,u+2.01,38.52,38.67).reverse().map(p=>apron(p,.04)),slate);
  }
}
// The lower landing follows the street, which runs at a slight angle
// to the gallery. Its crossfall is shallower than the upper terrace.
// Keep the five broad steps, then continue under the sidewalk with
// narrow treads where the curb sits lower on the offline terrain.
const stairZ=(u,i)=>i<=4?38.78+.965*i:45.687-u*.01375+.239*(i-5);
const stairH=(u,i)=>{
  const s=Math.min(i,5)/5;
  return (1-s)*(landing-hill*u)+s*(-.467-.0274*u)-Math.max(i-5,0)*.163;
};
for(let i=1;i<=13;i++){
  const left=-66.32,right=-16.57;
  const tread=(u,d)=>[u,stairZ(u,i)-d];
  const slope=stairH(1,i)-stairH(0,i);
  const P=[[left,stairZ(left,i-1)],[right,stairZ(right,i-1)],tread(right,0),tread(left,0)];
  const step=pave(P,stairH(0,i),slope,0,i===5?0xc1b8a9:0xbbbab8);
  face([tread(left,.08),tread(left,.014),tread(right,.014),tread(right,.08)].map(p=>step(p,.023)),grit);
  if(i<=5){
    const n=i===5?3:1;
    for(let j=0;j<n;j++)for(let k=0;k<24;k++){
      const u=left+k*(right-left)/24;
      const p=(t,d)=>step([t,stairZ(t,i-1)+(stairZ(t,i)-stairZ(t,i-1))*(j+d)/n],.031);
      face([p(u+.02,.013),p(u+.02,.898),p(u+2.05,.898),p(u+2.05,.013)],(k+i)%4?0xc4c0b7:0xbab6ad);
    }
  }
}
for(const u of [-63.57,-48.83,-32.39,-18.33]){
  const H=i=>stairH(u,i),Z=i=>stairZ(u,i);
  for(const d of [.46,.97]){
    beam([u,H(0)+d,Z(0)],[u,H(5)+d,Z(4)],.046,tin);
    beam([u,H(5)+d,Z(4)],[u,H(5)+d,Z(5)-.26],.046,tin);
  }
  for(const [v,h] of [[Z(0),H(0)],[Z(2),H(2.5)],[Z(4),H(5)],[Z(5)-.26,H(5)]]){
    box(u-.049,u+.049,h-.23,h+.98,v-.049,v+.049,steel);
    lit(front(u-.039,u+.039,h+.64,h+.83,v+.052),'warm');
    coll.push({pts:rect(u-.06,u+.06,v-.062,v+.062),h:h+1});
  }
}
const headH=landing+hill*66.32;
for(let i=1;i<=13;i++){
  const u=-66.32-.39*i;
  const tread=rect(u,u+.39,28.54,34.84);
  const h=headH-.165*i;
  const step=pave(tread,h,0,0,0xc5bfb7);
  face(rect(u+.022,u+.081,28.58,34.81).reverse().map(p=>step(p,.025)),grit);
}
for(const v of [28.72,34.64]){
  for(const d of [.47,.98])beam([-66.32,headH+d,v],[-71.39,headH+d-2.145,v],.053,tin);
  for(let i=0;i<=13;i+=3){
    const u=-66.32-.39*i,h=headH-.165*i;
    box(u-.051,u+.051,h-.22,h+.98,v-.051,v+.051,steel);
    coll.push({pts:rect(u-.069,u+.069,v-.06,v+.06),h:h+1});
  }
}

// The grid across the low western roof follows the aerial view. Break
// the glass at the access aisles and keep the overhanging edge open.
const curb=(P,y,h,c)=>{
  cap(P,y,h,c);
  coll.push({pts:P,low:y,h});
};
for(const [u,w,v,V] of [[-69.81,-56.42,11.51,36.37],[-54.76,-18.43,21.84,36.37]]){
  const width=w-u,n=Math.ceil(width/3.07),m=Math.ceil((V-v)/2.74);
  curb(rect(u,w,v,V),deck,deck+.55,steel);
  for(let i=0;i<n;i++){
    const a=u+i*width/n,c=u+(i+1)*width/n;
    for(let j=0;j<m;j++){
      const s=v+(V-v)*j/m,t=v+(V-v)*(j+1)/m;
      flat(b,rect(a+.091,c-.091,s+.09,t-.09),deck+.579,(i+j)%5?0x566e7a:0x617e8c);
    }
    box(a-.041,a+.041,deck+.55,deck+.72,v,V,tin);
  }
  for(let j=0;j<=m;j++){
    const z=v+(V-v)*j/m;
    box(u,w,deck+.546,deck+.628,z-.061,z+.061,tin);
  }
}
for(let i=0;i<=6;i++){
  const u=-69.84+8.54*i;
  beam([u,deck,36.12],[u,deck+1.18,37.84],.053,frame);
}
const roofLawn=rect(-69.17,-39.74,-43.98,-20.67);
flat(b,roofLawn,deck+.036,grass);
parapet(b,roofLawn,deck,.33,warm,{t:.24});
curb(rect(-68.22,-40.95,-37.87,-26.17),deck,deck+.17,sand);
for(let i=0;i<4;i++){
  const u=-67.35+i*6.62,base=rect(u,u+5.33,-36.61,-27.44);
  curb(base,deck+.17,19.15,frame);
  for(const v of [-34.19,-29.87]){
    pier(u+2.68,v,19.15,19.49,1.83,tin,12);
    pier(u+2.68,v,19.49,19.56,1.59,ink,12);
    for(let j=-2;j<=2;j++){
      const dx=Math.sqrt(1.59**2-(j*.54)**2);
      box(u+2.68-dx,u+2.68+dx,19.56,19.63,v+j*.54-.054,v+j*.54+.054,tin);
    }
  }
  coll.push({pts:base,low:19.15,h:19.63});
}
for(const u of [-52.27,-24.57,-1.11]){
  const P=rect(u,u+6.81,-1.92,5.66);
  curb(P,mainRoof,54.37,slate);
  for(let i=0;i<4;i++){
    const a=u+.12+1.68*i;
    flat(b,rect(a,a+1.52,-1.82,5.49),54.406,0x50758a);
  }
}
for(const v of [-13.83,11.72]){
  for(let j=0;j<9;j++){
    const u=11.09+4.75*j;
    flat(b,rect(u,u+4.59,v,v+5.29),hi+.032,j%3?0x809194:0x8b9598);
  }
}
const copperRoof=rect(33.29,67.72,21.75,31.05);
parapet(b,copperRoof,19.98,.5,copper,{t:.28,copeHex:sand});
flat(b,inset(copperRoof,-.54),20.01,0xa5a5a0);
for(let i=0;i<8;i++){
  const u=37.25+i*3.83;
  box(u,u+.076,19.99,20.12,22.52,30.18,slate);
}

// Enter the eastern colonnade between the curtain wall and the line of
// columns. Carry the entrance crossfall through the corner and let the
// last step descend below the offline terrain.
const turnX=13.1,endX=66.46,near=22.58,farV=27.54;
const fall=.55/(29.32-21.46),eastRise=.011;
const atEast=(u,v)=>threshold+(21.46-v)*fall+(u-turnX)*eastRise;
const fore=pave(rect(turnX,endX,near,farV),atEast(0,0),eastRise,-fall,0xbcb9af);
for(let j=0;j<26;j++){
  const u=turnX+.04+j*2.05;
  for(let k=0;k<3;k++){
    const v=near+.071+1.62*k;
    face(rect(u,u+2.009,v,v+1.573).reverse().map(p=>fore(p,.037)),k===1?sand:0xc9c2b6);
  }
}
for(let i=1;i<=14;i++){
  const u=endX+.39*(i-1);
  const tread=pave(rect(u,u+.39,near,farV),atEast(endX,0)-i*.16,0,-fall,0xb6b1a9);
  face(rect(u+.31,u+.38,near,farV).reverse().map(p=>tread(p,.033)),grit);
}
for(const v of [near+.19,farV-.19]){
  const h=atEast(endX,v);
  for(let j=0;j<=14;j+=2){
    const u=endX+j*.39,y=h-.16*j;
    box(u-.053,u+.053,y-.17,y+.91,v-.053,v+.053,steel);
    coll.push({pts:rect(u-.066,u+.066,v-.064,v+.064),h:y+.92});
  }
  beam([endX,h+.88,v],[endX+.39*14,h+.88-.16*14,v],.049,sand);
}

// Keep the gate marker and planted strips out of the three entrance
// lanes. The plaque follows the vertical lettering at the roadside.
const marker=rect(15.63,17.37,32.57,33.36);
prism(b,marker,skirt,6.11,limestone);
coll.push({pts:marker,h:6.11});
cap(inset(marker,.18),5.83,6.16,tin);
for(const [i,c] of [...'국세청'].entries()){
  letters(b,c,{x:16.52,y:4.42-i*1.25,z:33.392,h:1.004,hex:ink,weight:.128,depth:.093});
}
lit(front(15.47,17.53,5.69,5.82,33.386),'warm');
for(const u of [15.74,17.12])box(u,u+.093,.35,1.48,33.35,33.41,frame);
const bed=(u,U,v,V,y,x,z,seed)=>{
  const P=rect(u,U,v,V);
  prism(b,P,skirt,y,grit,{roofHex:grass});
  parapet(b,P,y,.244,limestone,{t:.18,copeHex:sand});
  coll.push({pts:P,h:y+.244});
  addZelkovaTree(b,{x,z,y,scale:1.15,seed,detail:'low'});
  coll.push({pts:rect(x-.32,x+.32,z-.34,z+.34),h:y+5.54});
  for(let i=0;i<7;i++){
    addBlob(b,{x:u+1.32+i*(U-u-2.64)/6,z:V-1.28-.33*(i%2),y:y+.49,rx:1.13,ry:.88,rz:.93,
      seed:seed+i,hex:(seed+i)%3?0x546843:0x7a8c51,sub:0});
  }
};
bed(19.14,31.84,31.38,37.56,.471,24.84,33.54,71);
bed(43.71,55.52,31.96,38.83,.63,50.18,34.21,79);
bed(-78.67,-72.63,15.37,26.71,1.79,-75.59,22.37,45);
for(const u of [-6.26,-4.39,9.01,10.84]){
  const y=.19-.56*(.19-.073)/3.94;
  pier(u,33.68,y,y+.94,.163,steel,8);
  pier(u,33.68,y+.91,y+1.02,.149,tin,8);
  lit(front(u-.103,u+.103,y+.67,y+.83,33.85),'warm');
  coll.push({pts:rect(u-.172,u+.172,33.51,33.85),h:y+1.02});
}

// The pair of open grids in front of the gallery are see-through at
// walking height. Align their plinths with the stair dividers and
// leave the three passages and the length of the colonnade open.
for(const u of [-48.83,-32.39]){
  const v=36.02,y=landing-u*hill,h=7.73;
  const P=rect(u-1.024,u+1.024,v-.978,v+.978);
  prism(b,P,y-.116,y+.159,slate,{roofHex:tin});
  coll.push({pts:P,h});
  // Recess the lamps behind the screen. They stay inside its base.
  for(const d of [-.36,.36]){
    const x=u+d;
    lit(front(x-.037,x+.037,y+.28,h-.25,v+.28),'lobby');
    lit([[x+.28,y+.28,v+.36],[x+.28,y+.28,v-.36],[x+.28,y+.39,v-.36],[x+.28,y+.39,v+.36]],'warm');
  }
  const cage=rect(u-.94,u+.94,v-.91,v+.91);
  for(let k=0;k<4;k++){
    const [a,d]=cage[k];
    box(a-.048,a+.048,y+.159,h,d-.048,d+.048,steel);
    const {at,L}=wallFrame(cage[k],cage[(k+1)%4]);
    for(let j=1;j<8;j++){
      const s=L*j/8;
      face([at(s+.018,y+.16,0),at(s-.018,y+.16,0),at(s-.018,h,0),at(s+.018,h,0)],steel);
    }
    for(let i=0;i<=19;i++){
      const t=y+.26+(h-y-.31)*i/19;
      face([at(L,t,.02),at(0,t,.02),at(0,t+.043,.02),at(L,t+.043,.02)],i%3?frame:steel);
    }
    beam(at(0,y+.19,-.049),at(L,h-.14,-.049),.039,steel);
    lit([at(L-.21,y+.22,-.23),at(.21,y+.22,-.23),at(.21,y+.33,-.23),at(L-.21,y+.33,-.23)],'warm');
  }
}

// Three tilted stone fins, with a scribed horizontal joint and a
// metal inlay. The outer corners of the upper faces lean inwards.
for(const [u,v,w,h,lift] of [[-46.24,36.67,1.29,2.87,.23],[-42.46,34.35,1.26,3.5,-.26],[-38.21,36.69,1.69,3.83,.27]]){
  const y=landing-u*hill;
  const A=u-w*.5,B=u+w*.5;
  const P=rect(A-.15,B+.15,v-.56,v+.56);
  prism(b,P,y-.12,y+.12,slate);
  const point=(t,d,s)=>[A+w*t+lift*d,y+.1+d*(h+t*lift),v+s];
  const panel=(t,d)=>point(t,d,.429);
  for(const d of [-.414,.414]){
    face([point(0,0,d),point(1,0,d),point(1,1,d),point(0,1,d)],limestone);
  }
  for(const t of [0,1]){
    face([point(t,0,.414),point(t,0,-.414),point(t,1,-.414),point(t,1,.414)],warm);
  }
  face([point(0,1,.414),point(1,1,.414),point(1,1,-.414),point(0,1,-.414)],bright);
  for(const d of [.26,.51,.76]){
    face([panel(0,d),panel(1,d),panel(1,d+.008),panel(0,d+.008)],shadow);
  }
  beam(panel(.24,.2),panel(.55,.82),.053,frame);
  coll.push({pts:P,h:y+h+.1+Math.max(0,lift)});
}

// Continue the opaque finish around the return of the western gallery.
// The lower entrance and the strip below the coping remain glazed.
for(const [a,c] of [[gallery[0],gallery[1]],[gallery[1],gallery[2]]]){
  const {L,at}=wallFrame(a,c);
  const n=Math.ceil(L/2.46);
  for(let j=0;j<n;j++){
    const l=L*j/n,r=L*(j+1)/n;
    for(let k=0;k<7;k++){
      const y=3.38+k*1.872,h=y+1.851,t=.22+.057*(j%3);
      face([at(r-.012,y,t),at(l+.012,y,t),at(l+.012,h,t),at(r-.012,h,t)],
        (j+3*k)%7?limestone:warm);
    }
    const p=at(l,3.32,.19),q=at(l,16.49,.19);
    beam(p,q,.037,shadow);
  }
  for(const y of [3.29,16.54])beam(at(0,y,.225),at(L,y,.225),.15,tin);
}

// The dark corner on the northern elevation interrupts two rows of
// glass. Six inset openings pick up the lights behind the outer screen.
box(29.82,37.36,43.11,51.18,N-.37,N-.13,ink);
for(let k=0;k<2;k++){
  for(let j=0;j<3;j++){
    const u=31.05+j*1.97,y=44.24+3.67*k;
    glass([[u,y,N-.39],[u,y+1.94,N-.39],[u+.92,y+1.94,N-.39],[u+.92,y,N-.39]],1,1,51+j,17+k);
    box(u-.09,u+1.01,y-.114,y+.02,N-.58,N-.36,frame);
  }
}
for(let j=0;j<11;j++){
  const u=11.32+1.39*j;
  box(u,u+.083,43.15,51.16,N-.45,N-.19,steel);
}
for(const y of [43.08,47.17,51.09])box(11.17,26.06,y,y+.11,N-.57,N-.19,tin);
const far=[
  farBox(-25.84,-11.12,66.56,12.4,mainRoof,top-mainRoof,'#c39e7b',ry),
  farBox(-25.61,-4.71,70.42,27.55,skirt,mainRoof-skirt,'#cbbfa9',ry),
  farBox(14.08,-1.04,81.69,34.81,skirt,shoulder-skirt,'#c6baa8',ry),
  farBox(32.485,1.06,45.77,39.46,lo,hi-lo,'#576e86',ry),
  farBox(-44.03,10.18,55.12,57.18,skirt,deck-skirt,'#76858b',ry),
  farBox(50.61,25.01,34.96,12.54,soffit,19.98-soffit,'#c87a4d',ry),
];
await writeOffice({id:'sejong-nts',name:'정부세종2청사 국세청동',title:'National Tax Service, Government Complex Sejong II',
  gu:'세종특별자치시',x,z,top,deck,dem:18.18,ry,groundOffset:[...toWorld(2.4,21.73,ry),0],
  treeOffset:toWorld(0,28.8,ry),treeRadius:74.8,plan,excludeYards:true,coll,plat,far,walls:[0,0,2,2,2,0],radius:92,...facade,glassShadow:true,shareVertices:true,
  notes:'Original model and facade textures generated by scripts/gen-sejong-nts.mjs. Site footprint from OpenStreetMap contributors (ODbL), way 468747673. Estimated height, facade details, paving and roof equipment. See audit/regional-landmarks/sejong-nts.md.'});
