// National Pension Service headquarters, Jeonju. Ten storeys in the
// Ministry's 2015 opening notice. See audit/regional-landmarks/jeonju-nps.md.
// OpenStreetMap contributors (ODbL), way 702947823. Leave the adjacent
// Investment Management building on its own parcel.
import fs from 'node:fs';
import {parseExact} from './lib/json-merge.mjs';
import {addBox,addStrut,addBlob,addZelkovaTree,addPolyFrustum} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,inset,letters,parapet,prism,rect,toLocal,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=8270,z=191853,ry=-.4743,skirt=-13.5,deck=12.92,eaves=42.04,top=47.18;
const outline=[[-26.82,-6.97],[-22.43,-17.63],[-31.98,-17.63],[-32.37,-43.11],[42.65,-43.11],[42.66,-42.26],
  [57.78,-42.83],[51.47,7.59],[60.84,49.16],[34.94,55.68],[24.38,13.91],[31.12,-17.64],
  [-14.29,-17.63],[-19.66,-4.63],[-17.49,-3.92],[-42.56,77.83],[-68.42,69.36],[-43.35,-12.4]];
const projected=P=>P.map(p=>toWorld(...p,ry).map(t=>+t.toFixed(4)));
// Protect the forecourt as well as the footprint. The boundary
// follows the lawn steps, south walk and pool beside the east wing.
const plan=projected([
  [-70.6,70.49],[-44.5,-14.62],[-33.46,-11.0],[-33.46,-44.4],[53.46,-44.4],[53.98,-43.88],
  [58.98,-43.94],[56.89,-27.22],[56.89,-15.19],[55.75,-15.19],[53.31,4.29],[58.35,5.64],
  [59.37,6.66],[59.74,8.04],[58.28,13.48],[61.14,16.34],[61.51,17.72],[60.15,22.77],
  [63.38,26.0],[63.75,27.38],[63.17,29.53],[64.59,34.82],[64.22,36.2],[60.27,40.15],
  [62.64,50.69],[56.18,52.31],[58.56,61.71],[53.21,63.06],[54.12,66.64],[52.82,68.72],
  [50.06,68.72],[47.57,66.23],[35.21,69.79],[37.65,98.66],[30.25,98.66],[27.03,60.82],
  [11.34,63.87],[2.73,64.05],[-6.54,63.45],[-21.31,60.17],[-32.84,56.07],[-40.31,80.41]
]),coll=[],plat=[];
const facade=civicGlass({seed:702947823,base:[55,99,117],occupancy:.31,rough:.27,metal:.18});
const {b,glass,lit,wrap}=facade;
const white=0xfaf8f2,light=0xe0dfd8,cloud=0xcdd4d9,cream=0xd8cdb5;
const silver=0xaebdc6,steel=0x798186,night=0x243440,slate=0x434e59,iron=0x4f5861;
const stone=0xafa89d,hard=0x8c867f,pale=0xcec7b8;
const moss=0x7c8e56,grass=0x9ca66c,leaf=0x59723d;
const box=(...args)=>addBox(b,...args);
const face=(P,c)=>b.pushQuad(0,...P,c);
const cap=(P,y,h,c)=>prism(b,P,y,h,c,{bottom:true});
const beam=(a,c,r,hex)=>addStrut(b,a,c,r,hex);
const front=(l,r,y,h,v)=>[[l,y,v],[r,y,v],[r,h,v],[l,h,v]];
const pier=(u,v,y,h,r,R,hex,n=10)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,sides:n,hex});
const sign={pushQuad:(_,a,c,d,e)=>lit([a,c,d,e],'white')};

// The upper block spans a glazed double-height hall and an unbroken
// clerestory. Separate the gaps behind the support columns from the glass.
const lobby=rect(-21.67,48.93,-41.76,-17.63),frontLine=-16.9;
prism(b,lobby,skirt,-.15,hard);
wrap(lobby,-.15,8.75,2,{pitch:1.57,floor:31});
cap(inset(lobby,.51),8.75,9.33,white);
wrap(lobby,9.33,deck,1,{pitch:1.56,floor:30});
coll.push({pts:lobby,h:deck});
const tower=rect(-22,55.49,-42.42,frontLine);
const glassTop=eaves-.21;
cap(tower,deck-.45,deck,iron);
coll.push({pts:rect(-22,55.83,-42.82,frontLine+.65),h:eaves+.78,low:deck-.45});
for(let j=0;j<10;j++){
  const u=-21.18+j*8.4;
  pier(u,-16.45,skirt,deck-.16,.281,.241,white);
  coll.push({pts:ellipse(u,-16.45,.28,.28,10),h:deck});
}
for(const i of [0,1,3]){
  const {at,L}=wallFrame(tower[i],tower[(i+1)%4]);
  glass([at(L,deck),at(0,deck),at(0,glassTop),at(L,glassTop)],Math.round(L/1.41),7,3,12);
}
glass(front(35.26,47.86,deck,glassTop,frontLine),8,7,41,11);
cap(tower,glassTop,eaves+.25,steel);
parapet(b,tower,eaves+.25,.53,iron,{t:.24});
for(let i=0;i<7;i++){
  const y=deck+4.16*i;
  box(-21.9,55.57,y,y+.68,-42.81,-42.36,slate);
  box(55.48,55.81,y,y+.63,-42.74,frontLine,slate);
  for(let j=0;j<12;j++){
    const a=-20.55+j*6.43;
    box(a,a+.74,y+.42,y+4.18,-42.62,-42.3,(i+j)%3===1?cloud:steel);
  }
}

// The dark front is pierced by alternating tall and wide slots. Each
// aperture has four deep returns. Space between the slots stays opaque
// at night, separate from the pattern of lights in the glass behind it.
const courses=[
  'hsvsshvhhsshvv','vhhvhsxhvhsvh','hhvssvhvshvvh','svhvhvhhsvhvs',
  'hhvhhsvshvsvv','hvshshvsshvhh','hsvsshvhsvhsh',
];
function slotRun(x0,x1,v,row,run){
  const rim=v+.59,recess=v+.025;
  const width=[...run].reduce((s,k)=>s+(k==='h'?2:1),0);
  const pitch=(x1-x0)/width,y=deck+row*4.16;
  let x=x0;
  for(const [k,s] of [...run].entries()){
    const d=x+(s==='h'?2:1)*pitch,m=(x+d)/2;
    const w=s==='h'?.355:s==='v'?.198:.238;
    const l=m-(d-x)*w,r=m+(d-x)*w;
    const h=s==='v'?3.14:s==='x'?1.88:1.31;
    const low=y+2.09-h/2,high=low+h;
    const hue=(k+row)%5===0?0x616c75:(row+k)%7===1?0x535e69:0x5b656e;
    face(front(x,l,y,y+4.16,rim),hue);
    face(front(r,d,y,y+4.16,rim),hue);
    face(front(l,r,y,low,rim),hue);
    face(front(l,r,high,y+4.16,rim),hue);
    const opening=front(l,r,low,high,rim),window=front(l,r,low,high,recess);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face([opening[i],opening[j],window[j],window[i]],i===0?steel:slate);
    }
    glass(window,s==='h'?3:1,1,(k*7+row*5)%56,row);
    x=d;
  }
}
for(let i=0;i<7;i++){
  slotRun(-22,35.26,frontLine,i,courses[i]);
  slotRun(47.86,55.49,frontLine,i,i%2?'vs':'h');
}
const fascia=rect(-22,55.49,frontLine,frontLine+.63);
cap(fascia,deck-.31,deck,slate);
cap(fascia,eaves,eaves+.47,iron);
for(const u of [-22,35.23,47.82,55.45])box(u,u+.055,deck,eaves,frontLine,frontLine+.6,slate);

// Projecting winter gardens share a white outer frame. Narrow planters
// are set behind the balustrades, below the white veil over the roof.
const loggia=rect(35.27,47.84,frontLine,-14.37);
coll.push({pts:loggia,h:eaves+.56,low:deck});
// Seat the slabs and jambs behind the glass at different depths. The
// collision boundary stays on the outside face of the curtain wall.
const slabPlan=rect(35.27,47.84,frontLine-.14,-14.37);
for(const u of [35.28,47.38])box(u,u+.44,deck,eaves+.54,frontLine-.074,-14.36,light);
for(let i=0;i<7;i++){
  const y=deck+4.16*i;
  cap(slabPlan,y,y+.33,white);
  box(35.86,47.26,y+.33,y+.88,-15.18,-14.59,light);
  box(36.04,47.12,y+.86,y+1.15,-15.31,-14.68,i%2?leaf:moss);
  for(const u of [38.44,41.55,44.66])box(u-.046,u+.046,y+.33,y+4.16,-15.6,-15.47,white);
  for(const h of [y+.46,y+1.29])box(35.7,47.46,h,h+.07,-14.48,-14.32,silver);
  if(i%3!==1)lit(front(35.91,47.18,y+.17,y+.291,-14.34),'warm');
}
// The pale loggia returns beneath the darker roof trim.
cap(slabPlan,eaves-.09,eaves+.48,white);

// A pale stair core returns down the western end of the roof. The edge
// rises towards both ends. Slits over the winter gardens are open to sky.
const core=rect(-32.03,-21.96,-43.08,-17.62);
prism(b,core,skirt,44.46,white,{roofHex:cloud});
coll.push({pts:core,h:44.46});
for(const u of [-30.3,-28.71,-27.12,-25.53,-23.94]){
  glass(front(u-.44,u+.44,2.7,43.71,-17.59),1,10,37,14);
  box(u-.54,u-.42,2.71,43.81,-17.57,-17.09,light);
}
for(const v of [-40.94,-37.93,-34.92,-31.91,-28.9,-25.89,-22.88,-19.87]){
  const side=[[-32.08,3.57,v-.87],[-32.08,3.57,v+.87],[-32.08,43.54,v+.87],[-32.08,43.54,v-.87]];
  glass(side,2,10,19,18);
  box(-32.88,-32,v< -29.7?1.06:2.06,44.61,v-.99,v-.81,white);
}
for(const y of [4.6,12.92,21.24,29.56,37.88]){
  cap(rect(-32.96,-21.92,-43.18,-16.82),y-.24,y+.07,light);
}
function lift(u){return 44.64+2.54*((u-8.4)/40.8)**2}
function sail(a,d,l,r){
  const y=lift(a),h=lift(d),gap=.48;
  const P=[[a,y,r],[d,h,r],[d,h,l],[a,y,l]],Q=P.map(([x,y,z])=>[x,y-gap,z]);
  face(P,white);
  face([...Q].reverse(),cloud);
  for(let j=0;j<4;j++){
    const k=(j+1)%4;
    face([P[k],P[j],Q[j],Q[k]],j===0?white:light);
  }
  coll.push({pts:rect(a,d,l,r),h:Math.max(y,h),low:Math.min(y,h)-gap});
}
for(let i=0;i<24;i++){
  const a=-32.4+i*3.4,d=-32.4+(i+1)*3.4;
  // Small lights recessed in the lower lip show the upward sweep at night.
  const L=lift(a),R=lift(d);
  lit([[a,L-.36,-14.009],[d,R-.36,-14.009],[d,R-.247,-14.009],[a,L-.247,-14.009]],'sky');
  sail(a,d,-43.34,-29.72);
  if(i<8||i===23)sail(a,d,-29.72,-14.03);
  else{
    sail(a,a+.66,-29.72,-15.28);
    sail(a,d,-15.28,-14.03);
  }
}
for(let i=0;i<=14;i++){
  const u=-5.13+3.4*i;
  box(u-.11,u+.11,eaves+.23,lift(u)-.46,-26.66,-26.42,silver);
}
for(let i=0;i<6;i++){
  const u=-29.06+14.05*i;
  pier(u,-15.66,eaves+.21,lift(u)-.46,.159,.159,white,8);
  coll.push({pts:ellipse(u,-15.66,.18,.18,8),low:eaves+.21,h:lift(u)-.46});
}
for(let j=0;j<3;j++){
  const u=-16.18+20.4*j;
  const curb=rect(u,u+12.43,-39.27,-31.37);
  prism(b,curb,eaves+.21,eaves+1.46,steel,{roofHex:slate});
  coll.push({pts:curb,low:eaves+.21,h:eaves+1.46});
  for(let k=0;k<8;k++)box(u+.57+k*1.46,u+.68+k*1.46,eaves+1.4,eaves+1.61,-38.77,-31.93,silver);
}

// The long halls sit on two different bearings. Their end walls
// continue down the hillside. A playground gate stays open to the lawn.
const west=outline.slice(14),linkW=[outline[0],outline[1],outline[12],outline[13]],
  east=[[54.63,-17.64],...outline.slice(7,12)];
const lowWest=12.74,lowEast=7.88;
prism(b,west,skirt,-4.54,stone);
wrap(west,-4.54,1.62,1,{pitch:1.64,floor:22});
const shell=inset(west,.69);
cap(shell,1.62,lowWest,light);
flat(b,inset(west,-.28),lowWest+.052,white);
parapet(b,shell,lowWest,.37,cream,{t:.2});
coll.push({pts:west,h:1.62},{pts:shell,h:lowWest+.37,low:1.62});
for(const j of [0,1,2]){
  const {at,L}=wallFrame(shell[j],shell[j+1]);
  const n=Math.round(L/2.23);
  for(let i=1;i<n;i++){
    const u=i*L/n;
    face([at(u+.016,1.63,.02),at(u-.016,1.63,.02),at(u-.016,12.73,.02),at(u+.016,12.73,.02)],0xb3afa9);
    if(j!==1&&i%2===1)
      beam(at(u,-10,-.13),at(u,1.66,-.13),.108,silver);
  }
  for(const y of [3.45,5.32,7.19,9.06,10.93])
    face([at(L,y,.02),at(0,y,.02),at(0,y+.029,.02),at(L,y+.029,.02)],0xb8b5ae);
}
const wAir=[[-47.24,54.23],[-43.94,55.26],[-46.69,64.14],[-50.17,63.09]];
prism(b,wAir,lowWest,lowWest+1.36,steel,{roofHex:cloud});
coll.push({pts:wAir,h:lowWest+1.36,low:lowWest});
wrap(linkW,-.6,9.13,2,{pitch:1.6,floor:35});
prism(b,linkW,skirt,-.6,hard);
cap(linkW,9.13,9.67,light);
coll.push({pts:linkW,h:9.67});

// The grass roof follows the bend of the eastern block. The outer band
// stays pale above a recessed ribbon of windows facing the public road.
prism(b,east,skirt,-3.65,hard);
wrap(east,-3.65,lowEast-.87,2,{pitch:1.43,floor:34});
const terrace=inset(east,.36);
cap(terrace,lowEast-.87,lowEast,white);
coll.push({pts:east,h:lowEast-.87},{pts:terrace,low:lowEast-.87,h:lowEast});
flat(b,inset(east,-.4),lowEast+.04,grass);
const mix=(P,Q,t)=>[P[0]+t*(Q[0]-P[0]),P[1]+t*(Q[1]-P[1])];
const xyz=(P,y)=>[P[0],y,P[1]];
for(let i=0;i<9;i++){
  const p=mix(east[1],east[2],(i+1)/12),q=mix(east[4],east[3],(i+1)/12);
  const a=mix(p,q,.26),d=mix(p,q,.675);
  const P=[a,d,[d[0]+.39,d[1]+1.58],[a[0]+.39,a[1]+1.58]];
  const h=lowEast+.19+(.52-Math.abs(i-4)*.12);
  // Wide wooden seats across the roof garden. Each row follows the
  // bend of the walls. Only the leading edge carries a recessed light.
  prism(b,P,lowEast,h,i%2?0xb99170:0xa8805d);
  for(let j=1;j<7;j++){
    const t=j/7;
    const seam=[mix(a,P[3],t),mix(d,P[2],t),mix(d,P[2],t+.012),mix(a,P[3],t+.012)];
    flat(b,seam,h+.012,0x73523b);
  }
  const [l,r]=[.07,.93].map(t=>mix(P[3],P[2],t));
  lit([xyz(l,h-.087),xyz(r,h-.087),xyz(r,h-.046),xyz(l,h-.046)]
    .map(([x,y,z])=>[x,y,z+.014]),'warm');
  coll.push({pts:P,low:lowEast,h});
}
const strip=[[48.98,8.98],[52.4,24.42],[57.94,48.15],[55.74,48.61],[50.35,24.88],[46.99,9.38]];
flat(b,strip,lowEast+.07,cream);
for(let i=0;i<3;i++){
  const u=35.42+i*5.36;
  const P=rect(u,u+4.65,-10.69,2.72);
  prism(b,P,lowEast,lowEast+.55,steel,{roofHex:0x425368});
  for(let j=0;j<7;j++)box(u,u+4.65,lowEast+.55,lowEast+.58,-10.57+j*2.13,-10.52+j*2.13,silver);
  coll.push({pts:P,h:lowEast+.58,low:lowEast});
}
const gardenFace=wallFrame(east[2],east[3]);
{
  const {at,L}=gardenFace;
  const band=(a,d,y,h,D)=>[at(d,y,D),at(a,y,D),at(a,h,D),at(d,h,D)];
  for(const [a,d]of [[0,5.82],[L-5.82,L]]){
    face(band(a,d,-9,lowEast,.85),light);
    for(const u of [a,d])
      face([at(u,-9,.85),at(u,-9,0),at(u,lowEast,0),at(u,lowEast,.85)],cream);
  }
  face(band(5.82,L-5.82,3.37,lowEast,.85),white);
  glass(band(5.79,L-5.79,-6.91,3.36,.48),8,2,31,17);
  for(const v of [-3.05,-2.74,1.88])face(band(5.79,L-5.79,v,v+.09,.495),silver);
  const P=[at(0,0),at(L,0),at(L,0,.86),at(0,0,.86)].map(([x,,z])=>[x,z]);
  coll.push({pts:P,h:lowEast});
}

// Three pairs of doors under the centre of the cantilever. Each has a
// shallow reveal and a lit transom. At ground level the canopy spans
// only the approach, leaving the western side open.
for(let i=0;i<23;i++){
  const u=-20.19+i*3.13;
  box(u-.049,u+.049,-.09,8.67,-17.58,-17.4,silver);
}
for(const u of [5.8,8.2,10.6]){
  box(u-1.17,u+1.17,.89,4.87,-17.58,-17.22,night);
  lit(front(u-1.06,u+1.06,1.03,3.94,-17.2),'lobby');
  lit(front(u-1.06,u+1.06,4.08,4.76,-17.2),'frost');
  box(u-.042,u+.042,1.01,4.05,-17.19,-17.11,silver);
  for(const v of [u-.165,u+.165])beam([v,1.81,-17.06],[v,2.68,-17.06],.031,light);
}
coll.push({pts:rect(4.61,11.79,-17.63,-17.22),h:4.87});
const canopy=rect(-1.22,17.82,-17.32,-9.97);
cap(canopy,5.06,5.66,steel);
cap(inset(canopy,.19),5.59,5.73,white);
coll.push({pts:inset(canopy,.19),low:5.06,h:5.73});
for(const u of [-.39,16.87]){
  pier(u,-10.73,skirt,5.06,.157,.157,steel);
  coll.push({pts:ellipse(u,-10.73,.16,.16,8),h:5.06});
}
for(let k=0;k<9;k++){
  const u=.57+k*1.91;
  lit([[u,5.03,-16.57],[u+.12,5.03,-16.57],[u+.12,5.03,-10.06],[u,5.03,-10.06]],'warm');
  box(u,u+.12,5.73,5.795,-17.31,-10.08,cloud);
}
box(2.13,14.26,5.78,7.58,-11.13,-10.61,slate);
letters(sign,'국민연금공단',{x:8.2,y:6.03,z:-10.54,h:1.21,hex:light,track:.29,weight:.102,depth:.02});
coll.push({pts:rect(2.13,14.26,-11.13,-10.61),low:5.7,h:7.58});

// Leave the lawn between the halls open. The footpath bends east at
// the edge of the landing and runs along the inside of the folded wing.
// Station, left edge, right edge, tactile strip, elevation, longitudinal grade.
const ramps=[
  [-17.63,-8.6,21.62,8.2,.96,0],
  [-9.1,-8.6,21.62,8.2,.96,0],
  [-4.91,-8.6,21.62,10.79,.96,-.091],
  [3.12,8.46,22.5,15.2,.22927,-.091],
  [12,16.77,22.05,19.41,-.57881,-.068],
  [31,20.9,26.18,23.54,-1.87081,-.096],
  [64,28.37,33.65,31.01,-5.03881,-.066],
  [94,30.93,36.21,33.57,-7.01881,-.159],
  // The last apron runs into the grass. Its toe sits below the
  // terrain in all three profiles, avoiding a lip at the end.
  [97.6,31.224,36.504,33.864,-7.59121,0],
];
for(let i=0;i<ramps.length-1;i++){
  const [v,a,d,c,y,m]=ramps[i],[k,l,r,q]=ramps[i+1];
  const base=y-m*v;
  const grade=(_,z)=>base+m*z,at=(x,z,dy)=>[x,grade(x,z)+dy,z];
  const P=[[a,v],[d,v],[r,k],[l,k]];
  prism(b,P,skirt,grade,stone);
  face([...P].reverse().map(([x,z])=>at(x,z,0)),pale);
  const [du,dv]=toWorld(0,m,ry);
  plat.push({pts:projected(P),slope:[base,dv,0,du]});
  function strip(a,d,l,r,h,c){
    face([at(a,k,h),at(d,k,h),at(r,v,h),at(l,v,h)],c);
  }
  strip(l+.17,l+.44,a+.17,a+.44,.027,hard);
  strip(r-.44,r-.17,d-.44,d-.17,.027,hard);
  strip(q-.28,q+.28,c-.28,c+.28,.023,0xc9963e);
  for(let j=0;j<4;j++){
    const u=-.225+j*.135;
    strip(q+u,q+u+.034,c+u,c+u+.034,.036,0xe5bd67);
  }
  for(let w=v+.76;w<k-.08;w+=1.52){
    const t=(w-v)/(k-v),left=a+t*(l-a)+.08,right=d+t*(r-d)-.08;
    face([at(left,w+.025,.015),at(right,w+.025,.015),at(right,w,.015),at(left,w,.015)],stone);
  }
  if(i<2||i===ramps.length-2)continue;
  const n=Math.ceil((k-v)/7.4);
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,w=v+t*(k-v),h=grade(0,w);
    for(const u of [a+t*(l-a)+.68,d+t*(r-d)-.68]){
      const curb=rect(u-.12,u+.12,w-.12,w+.12);
      prism(b,curb,h-.15,h+.89,slate,{roofHex:steel});
      lit(front(u-.096,u+.096,h+.61,h+.83,w+.124),'warm');
      coll.push({pts:curb,h:h+.89});
    }
  }
}

// A second approach wraps the west edge of the raised entry. Each
// broad tread has a nosing and a level surface for the game to follow.
function landing(P,y,tint=pale){
  prism(b,P,skirt,y,hard,{roofHex:tint});
  plat.push({pts:projected(P),slope:[y,0,0]});
}
landing([[-14.04,-17.63],[-8.6,-17.63],[-8.6,-9.1],[-16.71,-9.1]],.96);
landing(rect(-16.71,-8.6,-9.1,-4.91),.96);
for(const u of [-13.43,-11.8,-10.17])
  flat(b,rect(u,u+.038,-17.58,-5.03),.973,stone);
// The second flight takes the remaining metre below the broad landing.
// Its handrails follow the actual pitch, including both level returns.
function flight(start,first,n,run,rise){
  for(let i=0;i<n;i++){
    const v=start+run*i,y=first-(i+1)*rise;
    landing(rect(-16.71,-8.6,v,v+run),y,i%2?0xd6cab8:0xd1c5b5);
    flat(b,rect(-16.62,-8.7,v+run-.12,v+run-.025),y+.023,steel);
    for(const u of [-16.43,-8.88]){
      const h=y+1.01;
      if(!(i%2))beam([u,y-.05,v+run*.5],[u,h,v+run*.5],.043,steel);
      beam([u,h+rise*.5,v],[u,h-rise*.5,v+run],.052,silver);
      if(i%3===1)lit(front(u-.152,u+.152,y+.027,y+.11,v+.016),'warm');
    }
  }
  const end=start+n*run;
  for(const u of [-16.43,-8.88]){
    coll.push({pts:rect(u-.075,u+.075,start-.72,end+.72),h:first+1.01});
    for(const [v,h,d] of [[start,first+1.01-rise*.5,-.72],[end,first-n*rise+1.01-rise*.5,.72]]){
      beam([u,h-1.05,v+d],[u,h,v+d],.042,steel);
      beam([u,h,v+d],[u,h,v],.052,silver);
    }
  }
}
flight(-4.91,.96,12,1.02,.143);
landing(rect(-16.71,-8.6,7.33,11.62),-.756);
flight(11.62,-.756,10,.415,.135);
landing(rect(-16.71,-8.6,15.77,17.42),-2.106);
{
  const P=rect(-16.71,-8.6,17.42,22.75);
  const grade=(_,v)=>-2.106-.166*(v-17.42),[du,dv]=toWorld(0,-.166,ry);
  prism(b,P,skirt,grade,stone);
  face([...P].reverse().map(([u,v])=>[u,grade(u,v),v]),pale);
  plat.push({pts:projected(P),slope:[grade(0,0),dv,0,du]});
  for(const v of [17.78,18.56,19.34,20.12,20.9]){
    face(rect(-16.62,-8.69,v,v+.033).reverse().map(([x,z])=>[x,grade(x,z)+.024,z]),stone);
  }
}
for(const u of [-16.5,21.39]){
  box(u-.122,u+.122,.94,1.35,-11.2,-9.21,cream);
  box(u-.168,u+.168,1.35,1.42,-11.2,-9.21,silver);
  coll.push({pts:rect(u-.16,u+.16,-11.2,-9.21),h:1.42});
}


// A stair visible from the central lawn reaches the planted roof. Its
// exact run and the walking route across the roof are approximations.
// Leave a gap in the parapet at the upper landing and give each remaining
// section a narrow outline. The lawn inside it stays open.
const greenY=lowEast+.04;
plat.push({pts:projected(east),slope:[greenY,0,0]});
for(let i=0;i<terrace.length;i++){
  const P=terrace[i],Q=terrace[(i+1)%terrace.length];
  const interp=z=>mix(P,Q,(z-P[1])/(Q[1]-P[1]));
  const runs=i===4?[[P,interp(10.59)],[interp(7.49),Q]]:[[P,Q]];
  for(const [a,d] of runs){
    const f=wallFrame(a,d);
    const wall=[a,d,f.at(f.L,0,-.41).filter((_,j)=>j!==1),f.at(0,0,-.41).filter((_,j)=>j!==1)];
    prism(b,wall,lowEast,greenY+.94,light,{roofHex:white});
    coll.push({pts:wall,low:lowEast,h:greenY+.94});
  }
}
const start=-9.11,count=40,going=.415,rise=.174,end=start+count*going;
const left=22.94,right=25.38;
landing(rect(21.62,25.38,-14.42,start),.96);
const run=rect(left,right,start,end),[sx,sz]=toWorld(0,rise/going,ry);
const [ox,oz]=toWorld(0,-start,ry);
plat.push({pts:projected(run),slope:[.96+rise,sz,oz,sx,ox,rise]});
// The top landing meets the oblique wing exactly. Keep a single
// walking surface at the seam.
const border=v=>[east[4][0]+(east[5][0]-east[4][0])*(v-east[4][1])/(east[5][1]-east[4][1]),v];
const topStep=[[left,end],border(end),border(10.59),[left,10.59]];
prism(b,topStep,greenY-.36,greenY,cream,{roofHex:light,bottom:true});
plat.push({pts:projected(topStep),slope:[greenY,0,0]});
coll.push({pts:topStep,low:greenY-.36,h:greenY});
for(let i=0;i<count;i++){
  const z=start+i*going,y=.96+(i+1)*rise;
  box(left,right,y-.63,y,z,z+going,cream);
  flat(b,rect(left+.06,right-.06,z+.018,z+.094),y+.012,steel);
  if(i%5===0)lit([[23.47,y-.129,z-.01],[23.47,y-.07,z-.01],[24.83,y-.07,z-.01],[24.83,y-.129,z-.01]],'warm');
  // A walker on the previous tread can touch the next solid .35 m
  // ahead. Keep its top below the .50 m shin probe, even at full stride.
  if(i%2===0){
    const low=i<12?skirt:y-.63;
    coll.push({pts:rect(left,right,z,z+going*2),low,h:y});
  }
}
for(const u of [left+.076,right-.076]){
  for(let i=0;i<=count;i+=4){
    const z=start+i*going,y=.96+i*rise;
    beam([u,y-.19,z],[u,y+1.19,z],.046,steel);
  }
  for(const h of [.51,.86,1.22])
    beam([u,.96+h,start],[u,greenY+h,end],.047,silver);
  // A full-height wall along the rail would close off the passage
  // beneath the stair. Follow the supports in short sections instead.
  for(let i=0;i<count;i+=4){
    const z=start+i*going,y=.96+i*rise;
    coll.push({pts:rect(u-.057,u+.057,z,z+4*going),low:y-.23,h:y+4*rise+1.22});
  }
}
for(const [z,y] of [[-6.18,1.62],[-.95,3.66],[4.31,5.94],[8.97,7.85]]){
  box(23.97,24.38,skirt,y,z-.37,z+.37,hard);
  coll.push({pts:rect(23.97,24.38,z-.37,z+.37),h:y});
}
for(const [a,d,h] of [[21.69,25.39,-14.41],[22.94,24.94,10.48]]){
  const y=h<0?.96:greenY;
  box(a,d,y,y+1.03,h-.067,h+.067,cream);
  coll.push({pts:rect(a,d,h-.067,h+.067),low:y,h:y+1.03});
}

// A short flight under the high stair links the sloped approach to
// the glass hall. Its lower door, paving and lamps are interpretations.
// Fit the first landing to both the diagonal edge and the crossfall.
{
  const a=1.42,d=3.06,westEdge=v=>21.62+.88*(v+4.91)/8.03;
  const height=v=>.96-.091*(v+4.91),start=22.94,run=.392;
  const left=[[westEdge(a),a],[start,a],[start,d],[westEdge(d),d]];
  const grade=(_,v)=>height(v);
  const [sx,sz]=toWorld(0,-.091,ry);
  prism(b,left,skirt,grade,hard);
  face(left.slice().reverse().map(([u,v])=>[u,height(v),v]),pale);
  plat.push({pts:projected(left),slope:[height(0),sz,0,sx]});
  // Allow for the .15 m crossfall of the sloped landing. The first
  // riser stays under .20 m across the full width, even at its high end.
  const head=height(2.24),first=.119,rise=.1574,drop=first+5*rise,threshold=head-drop;
  for(let i=0;i<6;i++){
    const u=start+i*run,y=head-first-i*rise;
    landing(rect(u,u+run,a,d),y,i%2?cream:light);
    flat(b,rect(u+run-.092,u+run-.024,a+.01,d-.01),y+.016,slate);
  }
  const end=start+6*run;
  const landingEdge=rect(end,26.54,a,d);
  landing(landingEdge,threshold,pale);
  for(const v of [a+.06,d-.06]){
    const y=head+1.02;
    beam([start-.28,y,v],[start,y,v],.041,steel);
    beam([start,y,v],[end,y-drop,v],.043,silver);
    beam([end,y-drop,v],[end+.22,y-drop,v],.041,steel);
    for(const [u,h] of [[start-.28,y],[end+.22,y-drop]])beam([u,h-1.11,v],[u,h,v],.043,steel);
    coll.push({pts:rect(start-.32,end+.27,v-.053,v+.053),h:y+.04});
  }
  // The concrete reveals meet the skewed wall, without projecting
  // into the clear path of the automatic door.
  const edge=v=>24.38+6.74*(13.91-v)/31.55;
  const door=[[26.54,a],[edge(a),a],[edge(d),d],[26.54,d]];
  cap(door,skirt,threshold+3.28,slate);
  coll.push({pts:door,h:threshold+3.28});
  const pane=(l,r,y,h,x)=>[[x,y,l],[x,y,r],[x,h,r],[x,h,l]];
  for(const v of [a+.094,2.27])lit(pane(v,v+.72,threshold+.06,threshold+2.58,26.515),'lobby');
  lit(pane(a+.094,d-.094,threshold+2.67,threshold+2.96,26.51),'frost');
  for(const v of [2.16,2.32])beam([26.46,threshold+.86,v],[26.46,threshold+1.64,v],.021,silver);
  lit(pane(a+.36,d-.36,threshold+3.03,threshold+3.12,26.513),'warm');
}

// Sitting terraces on the eastern roof. A stone route from the stair
// leads around the last bed. Its paving ends at the outside parapet.
const turn=[[24.26,8.07],[32.94,8.07],[46.68,5.42],[48.05,5.43],[49.15,9.97],
  [47.13,10.52],[46.09,7.62],[33.28,10.03],[24.26,10.03]];
flat(b,turn,greenY+.034,cream);
for(const [a,d] of [[turn[0],turn[1]],[turn[1],turn[2]],[turn[3],turn[4]],
  [turn[6],turn[7]],[turn[7],turn[8]],[strip[0],strip[1]],[strip[1],strip[2]],
  [strip[3],strip[4]],[strip[4],strip[5]]]){
  beam(xyz(a,greenY+.037),xyz(d,greenY+.037),.036,stone);
}
for(let j=0;j<6;j++){
  const v=10.8+6.79*j,u=49.42+.232*(v-10.8);
  const shade=rect(u-.146,u+.146,v-.126,v+.126);
  coll.push({pts:shade,h:greenY+.77,low:greenY});
  prism(b,shade,greenY,greenY+.77,slate,{roofHex:steel});
  for(const f of [-1,1])lit(front(u-.114*f,u+.114*f,greenY+.49,greenY+.7,v+.128*f),'warm');
}
for(let j=0;j<4;j++){
  const a=mix(east[4],east[3],.147+j*.201);
  const [x,z]=[a[0]+4.05,a[1]-.88],h=greenY+.5;
  const bowl=ellipse(x,z,2.31,2.29,12);
  prism(b,bowl,greenY,h,stone,{roofHex:moss});
  annularSeat(x,z,h);
  addZelkovaTree(b,{x,z,y:h,detail:'low',scale:.73+.06*(j%2),seed:156+j});
  coll.push({pts:bowl,low:greenY,h:h+.11});
  coll.push({pts:ellipse(x,z,.27,.27,8),low:h,h:h+2.59});
}
function annularSeat(x,z,y){
  const p=ellipse(x,z,2.37,2.37,12),q=ellipse(x,z,1.81,1.81,12);
  flat(b,p,y+.09,0xa17152,{holes:[q]});
  for(let i=0;i<12;i++){
    const j=(i+1)%12;
    face([xyz(p[j],y-.11),xyz(p[i],y-.11),xyz(p[i],y+.09),xyz(p[j],y+.09)],0x896551);
    beam(xyz(p[i],y+.086),xyz(q[i],y+.086),.018,iron);
  }
}

// The wide garden window looks across a shallow pool at the foot of
// the east hall. The pool sits below entry level, on the surveyed grade.
const waterline=-3.09;
const pond=[[38.45,55.95],[54.96,51.794],[56.85,59.264],[40.34,63.42]];
prism(b,pond,skirt,waterline,hard,{roofHex:0x467879});
parapet(b,pond,waterline,.19,stone,{t:.4,copeHex:cream});
coll.push({pts:pond,h:waterline+.19});
for(let i=0;i<6;i++){
  const [x,z]=mix(mix(pond[0],pond[3],.53),mix(pond[1],pond[2],.53),.132+i*.143);
  const H=waterline+.022;
  flat(b,ellipse(x,z,.9,.83,14),H,0x6c9a97,{holes:[ellipse(x,z,.76,.71,14)]});
  pier(x,z,H-.04,H+.084,.18,.15,iron,8);
  lit(rect(x-.114,x+.114,z-.114,z+.114).reverse().map(p=>xyz(p,H+.089)),'sky');
}

// Planters on the shoulders of the landing. Their foundations extend
// down to the lawn, keeping the trunks on the paving through a tile swap.
for(const [j,[x,z,y,r]] of [[-5.17,-.61,1.08,1.84],[4.46,4.29,.71,1.92],
  [10.39,11.56,.02,1.76],[12.96,19.14,-.59,1.75],[14.89,26.53,-1.22,1.68]].entries()){
  const P=ellipse(x,z,r,r,12);
  prism(b,P,skirt,y,hard,{roofHex:grass});
  parapet(b,P,y,.14,pale,{t:.28,copeHex:white});
  addZelkovaTree(b,{x,z,y,scale:.89+.063*(j%3),seed:200+j,detail:'low'});
  coll.push({pts:P,h:y+.14});
  coll.push({pts:ellipse(x,z,.29,.29,8),h:y+3.05});
  for(let i=0;i<5;i++){
    const a=.45+1.2566*i;
    addBlob(b,{x:x+.58*r*Math.cos(a),z:z+.58*r*Math.sin(a),y:y+.26,
      rx:.6,ry:.42,rz:.57,hex:(j+i)%4===0?0x8a7245:0x546447,seed:15+j*5+i,sub:0});
  }
}

// The cross path curves around the end of the open field. It shares a
// sloping edge with the eastern approach. The west end turns down again
// and merges with the grass in front of the hall.
const bend=7.47/33,edge=v=>20.9+(v-31)*bend;
const cross=[[edge(57.38),57.38],[20.4,59.4],[11.23,61.18],[2.75,61.36],
  [-6.4,60.77],[-14.57,59.15],[-21,57.52],[-26.69,55.5],[-31.1,53.47]];
for(let i=1;i<cross.length;i++){
  const [a,v]=cross[i],[d,w]=cross[i-1];
  const m=a< -21?.047:.031,gz=-.096-.031*bend;
  const base=-1.87081+31*.096-.031*edge(0)+(m-.031)*21;
  const grade=(u,z)=>base+m*u+gz*z,at=(p,h)=>xyz(p,grade(...p)+h);
  const vertices=width=>[[a,v-width],[i===1?edge(w-width):d,w-width],
    [i===1?edge(w+width):d,w+width],[a,v+width]];
  const P=vertices(1.63);
  prism(b,P,skirt,grade,hard);
  face([...P].reverse().map(p=>at(p,.01)),stone);
  face(vertices(1.38).reverse().map(p=>at(p,.026)),pale);
  for(let j=0;j<6;j++){
    const t=(j+.5)/6;
    const strip=[[t,0],[t,1],[t+.009,1],[t+.009,0]].map(([k,s])=>mix(P[3*s],P[1+s],k));
    face(strip.map(p=>at(p,.04)),0xb8b2a6);
  }
  const [dx,dz]=toWorld(m,gz,ry);
  plat.push({pts:projected(P),slope:[base,dz,0,dx]});
}

// Folded panels and two rows of short roof lights over the western hall.
const longHall=wallFrame(west[0],west[1]);
{
  const {at,L}=longHall;
  for(let j=0;j<46;j++){
    const u=.56+j*(L-1.12)/45;
    face([at(u,lowWest+.074,-.22),at(u+.053,lowWest+.074,-.22),
      at(u+.053,lowWest+.074,-26.65),at(u,lowWest+.074,-26.65)],cloud);
  }
  for(const a of [5.06,10.74,16.42,22.1,27.78,33.46,39.14]){
    for(const d of [-6.55,-20.44]){
      const P=[[a,d-.69],[a+3.6,d-.69],[a+3.6,d+.69],[a,d+.69]];
      const foot=P.map(([u,t])=>at(u,0,t).filter((_,i)=>i!==1));
      const y=lowWest+.19;
      prism(b,foot,lowWest,y,steel);
      coll.push({pts:foot,h:y+.37,low:lowWest});
      for(const side of [-1,1]){
        const p=[at(a,y,d+side*.69),at(a+3.6,y,d+side*.69),at(a+3.6,y+.37,d),at(a,y+.37,d)];
        glass(side>0?[...p].reverse():p,3,1,19,22);
      }
      beam(at(a,y+.385,d),at(a+3.6,y+.385,d),.045,silver);
    }
  }
  for(const u of [2.39,12.71,23.03,33.35,43.67,53.99,64.31,74.63,83.08]){
    beam(at(u,1.67,.63),at(u,lowWest+.53,.63),.058,white);
    beam(at(u,lowWest+.48,.63),at(u,lowWest+.48,-1.26),.057,white);
    const p=at(u,1.67,.63);
    coll.push({pts:ellipse(p[0],p[2],.076,.076,6),low:1.64,h:lowWest+.53});
  }
  for(let i=0;i<27;i++){
    const u=2.36+i*3.09,y=1.53;
    if(i%5!==1)lit([at(u+1.69,y,.51),at(u,y,.51),at(u,y+.073,.51),at(u+1.69,y+.073,.51)],'warm');
    beam(at(u,.91,.31),at(u,1.56,.54),.044,steel);
  }
}

// Low planted plinths take up the change of level under the western hall.
// Keep a break at the end of the path across the lawn. The narrow ribs
// run all the way to the soffit with a row of amber lights below.
function planting(P,y,colour=0x656b42){
  prism(b,P,skirt,y,0x716e62,{roofHex:colour});
  flat(b,P,y+.014,stone,{holes:[inset(P,-.14)]});
  coll.push({pts:P,h:y+.014});
}
function tuft([x,z],y,scale,seed){
  addBlob(b,{x,z,y:y+.31*scale,rx:.73*scale,ry:.56*scale,rz:.68*scale,
    hex:[0x728047,0x526039,0x837e4d,0x4c6647,0x9d663d][seed%5],seed,sub:0});
}
{
  const {at}=longHall;
  const wallPt=(u,v)=>at(u,0,v).filter((_,i)=>i!==1);
  for(const [j,[a,d,y]] of [
    [6.9,13.7,-.93],[13.74,20.54,-1.48],[20.58,27.38,-2.08],
    [27.42,34.22,-2.64],[34.26,41.06,-3.25],[41.1,47.9,-3.94],[47.94,54.74,-4.71],
    [65.2,72,-5.95],[72.04,78.84,-6.09],[78.88,84.94,-5.76],
  ].entries()){
    const P=[wallPt(a,.15),wallPt(a,1.85),wallPt(d,1.85),wallPt(d,.15)];
    planting(P,y);
    for(let k=0;k<5;k++){
      const u=a+(d-a)*(.1+k*.2);
      tuft(wallPt(u,1.04+(k%2)*.21),y,.76+.17*((j+k)%3),17*j+k);
    }
    const ledge=h=>[at(d,h,.061),at(a,h,.061),at(a,h+.07,.061),at(d,h+.07,.061)];
    face(ledge(y+1.23),steel);
    if(j%2===1)lit(ledge(y+.71),'warm');
  }
  for(const y of [-6.45,-5.58,-4.72]){
    face([at(85.21,y,.012),at(46,y,.012),at(46,y+.041,.012),at(85.21,y+.041,.012)],slate);
  }
}

// The retaining wall below the reflecting pool was over two metres high
// from the lawn. Break it into two planted shelves and a lit stone edge.
{
  const ledge=(t,k)=>[40.34+16.51*t+1.89*k,63.42-4.156*t+7.47*k];
  for(const [j,[a,d,l,r,y,n]] of [
    [.004,.923,0,.225,-3.56,12],[.047,.676,.225,.445,-4.32,8],
  ].entries()){
    planting([ledge(a,l),ledge(d,l),ledge(d,r),ledge(a,r)],y);
    for(let i=0;i<n;i++){
      const s=a+(i+.5)*(d-a)/n;
      tuft(ledge(s,(l+r)/2),y,.86+.16*((i+2*j)%3),i+21*j);
    }
  }
  for(let i=0;i<7;i++){
    const t=.033+i*.132,a=ledge(t,.226),d=ledge(t+.082,.226);
    lit([xyz(a,-3.74),xyz(d,-3.74),xyz(d,-3.68),xyz(a,-3.68)],'warm');
  }
  const edge=wallFrame(pond[2],pond[3]);
  for(let i=0;i<=14;i++){
    const u=i*edge.L/14;
    beam(edge.at(u,-3.62,.012),edge.at(u,-2.97,.012),.018,cream);
  }
  for(const [a,d]of [[pond[0],pond[3]],[pond[2],pond[1]]]){
    for(let i=0;i<=7;i++){
      const [x,z]=mix(a,d,i/7);
      beam([x,-6.92,z],[x,-2.903,z],.021,stone);
    }
  }
}
for(const [i,[x,z,y,k]] of [
  [16.8,35,-2.09,.92],[18.8,43,-2.96,.79],[20.6,50,-3.62,.96],
  [39.02,66,-4.94,.78],[51.44,66.32,-3.72,.81],
  [56.97,8.04,.27,.89],[58.74,17.72,-.14,1.1],[60.98,27.38,-.49,.84],[61.82,34.82,-.63,.83],
].entries()){
  const P=ellipse(x,z,1.67,1.67,12);
  planting(P,y,grass);
  coll.push({pts:ellipse(x,z,.39*k,.39*k,8),h:y+3.26*k});
  addZelkovaTree(b,{x,z,y,scale:k,seed:860+i,detail:'low'});
}
// The 2 km overview slopes up to the south east. In both DEMs the
// entrance stands above the lawn. Shape only the inside of this parcel
// on the existing 10 m grid. The terrain reader applies rows in order.
// One row joins the coarser surroundings, then the second replaces its
// heights when the elevation tile is present. Reference points are
// outside the grading along the north edge. Heights are estimates.
function gardenGrade(u,v){
  const grade=v< -17.63?.029*(-17.63-v):
    v<31?-.047*(v+17.63):v<64?-2.28561-.096*(v-31):-5.45361-.071*(v-64);
  const flank=Math.max(0,Math.min(1,(v+13)/39));
  return grade+flank*(.031*Math.min(0,u-edge(v))+.016*Math.min(0,u+21));
}
function grounds(){
  const file='public/data/korea-atlas.json',atlas=parseExact(fs.readFileSync(file,'utf8'));
  const clamp=t=>Math.max(0,Math.min(1,t));
  const overview=[],detailed=[],lawn=[];
  const north=8641,rear=8748;
  for(let i=17;i<=37;i++)for(let j=78;j<=99;j++){
    const ax=8000+(i-2)*10,az=191000+(j-2)*10;
    const [u,v]=toLocal(ax-x,az-z,ry);
    const northGap=v+55,westGap=u+66,eastGap=65.2-u,southGap=191980-az;
    const t=clamp(Math.min(westGap/30,eastGap/22,northGap/32,(135-v)/35,
      southGap/24,(u+127-v)/45));
    if(!t)continue;
    const q=j*105+i;
    const cross=clamp((-u-17)/15)*clamp((v-31)/13);
    const south=clamp((v-74)/14)*clamp((53-u)/10)*clamp((u-8)/14);
    const y=gardenGrade(u,v)+.19*cross;
    const smooth=(u-8.2)*.053+(v+17.63)*.017;
    const pool=clamp((u-40)/7)*clamp((70-u)/16)*clamp((v-25)/17)*clamp((82-v)/22);
    // Stop the southern fall before the two-node border of the tile.
    const fall=Math.max(.35-southGap*.295,Math.max(t,.96*pool)*(4.5+y+.08*south*clamp((39-u)/9)-smooth));
    overview.push([q-north,Math.round(10*(1.5+smooth+fall))]);
    // The higher resolution ground follows the fall line across the
    // parcel. Blend the paving into the raised shoulders of the halls.
    const slope=v< -15?-.026*(v+15):v<0?-.05*(v+15):
      v<70?-.75-.091*v:-7.12-.048*(v-70);
    const east=clamp((u-8)/38),west=clamp((-u-17)/35);
    const native=slope+east*(2.05-clamp((v+10)/78)*1.03+clamp((-v-20)/23)*2.01)
      +west*(2.17-2.46*clamp(v/76));
    const local=t*(y+.473*south)+(1-t)*(native-1.9*west*clamp((v-67)/30));
    detailed.push([q-rear,Math.round(10*(local-1.8))]);
    if(v>5&&v<93&&u>Math.max(-31,-16-.3*v)&&u<edge(v)-3)lawn.push([q-north,2]);
  }
  const rows=[[8,191,north,overview,0,[],[],null,lawn],[8,191,rear,detailed,1]];
  for(const row of rows){
    // parseExact retains each existing number as a raw JSON token.
    const key=JSON.stringify(row.slice(0,3));
    const i=atlas.cfg.pads.findIndex(a=>JSON.stringify(a.slice(0,3))===key);
    atlas.cfg.pads[i<0?atlas.cfg.pads.length:i]=row;
  }
  fs.writeFileSync(file,JSON.stringify(atlas));
}
grounds();

const far=[
  farBox(15.22,-29.45,79.71,26.21,skirt,eaves-skirt,'#525c65',ry),
  farBox(-27.16,-30.21,10.41,25.86,skirt,44.46-skirt,'#e1e5e3',ry),
  farBox(8.4,-28.68,81.6,29.31,eaves,top-eaves,'#eef2ef',ry),
  farBox(-42.96,32.91,27.78,86.32,skirt,lowWest-skirt,'#d3c9b8',ry,.298),
  farBox(41.32,-3.15,24.17,30.77,skirt,lowEast-skirt,'#9aa6aa',ry,.16),
  farBox(42.54,31.72,27.01,43.41,skirt,lowEast-skirt,'#aab29c',ry,-.236),
];
await writeOffice({id:'jeonju-nps',name:'국민연금공단 본부',title:'National Pension Service Headquarters, Jeonju',
  gu:'전북 전주시',x,z,top,deck,dem:34.07,ry,groundOffset:[...toWorld(8.2,-17.63,ry),0],
  treeOffset:toWorld(6,30,ry),treeRadius:51,plan,excludeYards:true,coll,plat,far,walls:[0,2,0,2,2,2],radius:119,...facade,glassShadow:true,
  notes:'Original model and window maps by scripts/gen-jeonju-nps.mjs. Footprint from OpenStreetMap contributors (ODbL), way 702947823. Heights, exterior details and landscaping estimated. See audit/regional-landmarks/jeonju-nps.md.'});
