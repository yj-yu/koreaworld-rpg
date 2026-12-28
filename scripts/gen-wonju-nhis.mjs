// National Health Insurance Service, 32 Geongang-ro, Wonju.
// Footprint: OpenStreetMap contributors (ODbL), way 469930255.
// All construction details are estimates. See audit/regional-landmarks/wonju-nhis.md.
import {addBox,addStrut,addBlob,addZelkovaTree} from './lib/heritage-park-kit.mjs';
import {farBox,flat,inset,letters,parapet,prism,rect,toWorld} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=88982,z=26836,ry=1.4101,top=115;
// The shed ends just 23 cm from the north wall at z=.5. Step the
// boundary in to z=.42 alongside that wall and follow both entrance
// paths to their last landings on the opposite side.
const outline=[
  [-82.02,10.82],[-62.35,-41.35],[-59.52,-42.41],[-32.23,-44.69],[-2.78,-62.76],[42.16,-74.27],
  [47.4,-70.36],[48.21,-41.98],[47.99,-41.4],[39.72,-41.11],[39.83,-35.5],[34.53,-35.4],
  [34.93,-21.91],[19.66,-21.41],[21.25,-0.21],[62,-0.21],[65.1,0.42],[73.71,0.42],
  [73.71,27.41],[53.71,27.41],[53.71,35.11],[39.29,35.11],[39.29,27.41],[21.91,27.41],
  [21.91,36.61],[11.21,36.61],[11.21,75.71],[-14.21,75.71],[-14.21,40.51],[-29.09,40.51],
  [-29.09,54.28],[-30.88,56.55],[-46.99,56.55],[-46.99,76.71],[-50.08,76.71],[-51.2,76.21],
  [-51.71,75.74],[-51.71,31.61],[-70.71,31.61],[-70.71,23.41],[-64.64,17.34]
];
const plan=outline.map(p=>toWorld(...p,ry)),coll=[];
const facade=civicGlass({seed:469930255,base:[51,135,159],occupancy:.23,rough:.32,metal:.12});
const {b,glass,lit,wrap}=facade;
const box=(...a)=>addBox(b,...a),beam=(p,q,r=.08,c=metal)=>addStrut(b,p,q,r,c);
const slab=(a,d,y,h,u,v,c)=>addBox(b,a,d,y,h,u,v,c,0,{bottom:true});
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const face=(points,c)=>b.pushQuad(0,...points,c);
const white=0xe3e6e6,pearl=0xc6ced4,metal=0x9cabb5,steel=0x647583,slate=0x414954;
const dark=0x203340,basalt=0x54585e,stone=0xb6b3af,teal=0x316479;
const skirt=-7;

// The slab rises through the long two-storey lobby. The east sunshades stop
// short of the continuous strip of blue glass beside the service spine.
const slabPlan=rect(-18,18.5,-21.8,24.5),deck=10.7,eaves=108.1;
prism(b,slabPlan,skirt,1.15,basalt);
wrap(slabPlan,1.15,deck,2,{pitch:1.8,floor:6});
wrap(slabPlan,deck,eaves,24);
flat(b,slabPlan,eaves,metal);
coll.push({pts:slabPlan,h:eaves});
for(let i=0;i<=24;i++){
  const level=deck+i*(eaves-deck)/24,w=i===24?1.26:.98;
  slab(-19,14.6,level-w,level,24.45,25.55,white);
  slab(-19,-17.95,level-w,level,-22.9,24.45,pearl);
  slab(-17.95,14.6,level-w,level,-22.9,-21.72,white);
  slab(18.45,19.25,level-w,level,-21.91,18.6,pearl);
  // A dark horizontal gap beneath each lip, visible from the square.
  face(front(-18,14.55,level-w-.16,level-w,24.56),dark);
  box(-19,14.6,level,level+.11,25.31,25.55,metal);
}
box(16.9,18.96,9.5,109.3,18.55,24.68,pearl);
box(14.6,16.96,9.5,109.2,24.48,24.6,teal);
for(const a of [14.65,15.74,16.86])box(a,a+.08,9.5,109.25,24.6,24.73,metal);
// The mullion ends inside the top projecting band. Both white piers
// rise above the roof surface and finish with a narrow metal coping.
box(-9.2,-9.01,deck,eaves-.12,24.5,25.17,steel);
for(const [u,v] of [[17.85,-11],[17.88,3.4]]){
  box(u,19.47,9.3,eaves+.32,v,v+4.2,white);
  slab(u-.052,19.522,eaves+.29,eaves+.41,v-.052,v+4.252,metal);
}

// Level 27, recessed staff lounge with a planted perimeter and screened plant.
const lounge=rect(-15.6,11.9,-18.6,21.6);
wrap(lounge,eaves,112.6,1,{floor:32});
slab(-16.55,12.85,112.6,113.35,-19.6,22.4,white);
coll.push({pts:lounge,low:eaves,h:113.35});
parapet(b,slabPlan,eaves,.78,pearl,{t:.19});
box(-14,11,113.35,top,-15.6,-5,metal);
coll.push({pts:rect(-14,11,-15.6,-5),low:113.35,h:top});
for(let i=0;i<6;i++)slab(-13.92,10.92,113.49+i*.22,113.6+i*.22,-5.034,-4.86,slate);
for(let i=0;i<4;i++){
  const a=-12+i*6;
  box(a,a+4,113.35,113.87,-1,7,pearl);
  for(let j=0;j<2;j++)box(a+.46,a+3.54,113.87,113.98,-.54+j*4,2.5+j*4,slate);
  box(a,a+5.45,eaves,108.61,22.5,23.8,stone);
  box(a+.12,a+5.33,108.61,109.05,22.6,23.7,0x537751);
}
for(const a of [-15,11]){
  box(a-.06,a+.06,113.35,114.68,18,18.12,steel);
  lit(front(a-.18,a+.18,114.65,top,18.18),'red');
}

// Full-height entrance glazing, suspended canopy, sliding door frames.
for(let i=0;i<=20;i++){
  const a=-18+i*36.5/20;
  // Finish the jambs at the top of the granite doorstep.
  box(a-.051,a+.051,a>-8&&a<5?.81:.65,deck-.95,24.5,24.71,dark);
}
for(let i=0;i<25;i++){
  const v=i===0?-21.87:-21.8+i*1.85;
  box(-18.15,-17.94,-.3,deck-.96,v,v+.09,dark);
}
for(const h of [3.94,6.1,8.3])box(-18,18.5,h,h+.105,24.51,24.7,dark);
box(-8,5,-.3,.81,24.5,26.5,pearl);
box(-8.2,5.2,-.3,.695,26.5,27.1,metal);
for(const a of [-5.5,-1.5,2.5]){
  lit(front(a-1.82,a+1.82,.76,4.16,24.77),'lobby');
  for(const j of [-1.82,0,1.82])box(a+j-.06,a+j+.06,.72,4.17,24.78,24.95,metal);
  for(const j of [-.19,.19])beam([a+j,1.43,25.04],[a+j,2.8,25.04],.043,pearl);
  box(a-1.82,a+1.82,1.13,1.21,24.78,24.94,steel);
}
box(-7.6,4.6,4,4.38,24.58,25.09,pearl);
slab(-9.4,6.4,4.88,5.2,24.6,31.2,slate);
for(let i=0;i<50;i++){
  const a=-9.35+i*.316;
  slab(a,a+.128,4.77,4.88,24.64,31.18,metal);
}
for(const a of [-8,-4,1,5]){
  beam([a,8.84,24.6],[a,5.12,30.55],.065,pearl);
  lit([[a,4.75,25],[a+.16,4.75,25],[a+.16,4.75,30.8],[a,4.75,30.8]],'warm');
}
box(-9.46,6.46,4.75,5.38,31.14,31.36,pearl);
letters(b,'국민건강보험공단',{x:-1.5,y:4.84,z:31.37,h:.47,hex:dark,weight:.083,depth:.028});
coll.push({pts:rect(-9.4,6.4,24.5,31.35),h:5.38,low:4.75});

// The auditorium folds down toward the south. The first edge is the high
// line of the roof, shared with the collision height field.
const hall=[[-40,-41.8],[-40,22.65],[-44.6,24.1],[-81.1,10.4],[-61.8,-40.8],[-59.4,-41.7]];
const H=u=>22.4+(u+40)*.39;
const onRoof=([u,v],h=0)=>[u,H(u)+h,v];
prism(b,hall,skirt,3.35,basalt);
prism(b,hall,3.35,H,white);
for(let i=1;i<hall.length-1;i++)
  b.pushTri(0,onRoof(hall[0]),onRoof(hall[i+1]),onRoof(hall[i]),pearl);
coll.push({pts:hall,h:22.4,fall:[16.029,41.1]});
// Standing seams and a sunken strip of planting on the auditorium.
for(let j=0;j<=16;j++){
  const v=-38+j*3,west=-61.8-(v+40.8)*19.3/51.2;
  beam(onRoof([west,v],.022),onRoof([-40.1,v],.022),.026,metal);
}
const garden=[[-44,2],[-44,14],[-72,4],[-67,-7]];
face(garden.map(p=>onRoof(p,.06)).reverse(),0x80a154);
for(let i=0;i<4;i++)beam(onRoof(garden[i],.14),onRoof(garden[(i+1)%4],.14),.14,white);
for(let i=0;i<15;i++){
  const a=-45-i*1.57,f=(a+44)/-28;
  beam(onRoof([a,2-9*f],.1),onRoof([a,14-10*f],.1),.046,0x577a43);
}
for(let i=0;i<hall.length;i++){
  const p=hall[i],q=hall[(i+1)%hall.length];
  const at=(f,h,d=.04)=>{
    const dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz);
    return [p[0]+f*dx+d*dz/L,h,p[1]+f*dz-d*dx/L];
  };
  const end=f=>H(at(f,0)[0]);
  beam(at(0,end(0)),at(1,end(1)),.18,white);
  if(i===2||i===3||i===0){
    glass([at(.965,.38),at(.035,.38),at(.035,3.35),at(.965,3.35)],24,1,i*7,9);
    for(let j=1;j<13;j++)beam(at(j/13,.23,.1),at(j/13,3.4,.1),.069,metal);
    for(const j of [.2,.4,.6,.8])beam(at(j,3.4),at(j,end(j)),.036,metal);
    for(const j of [1,2,3,4])beam(at(0,3.4+j*(end(0)-3.4)/5),at(1,3.4+j*(end(1)-3.4)/5),.03,pearl);
  }
  if(i===2)glass([at(.75,5.15,.1),at(.15,7.74,.1),at(.07,9.56,.1),at(.66,6.87,.1)],14,1,6,3);
}

// Rear classrooms, the bent stair core, and a glazed high link. Leave an
// unbroken ground route under the link between the south hall and tower.
const rear=[[-40,-41.8],[-32,-44],[-2.5,-62.1],[42,-73.5],[46.7,-70],[47.5,-42.1],
  [39,-41.8],[39,-36.2],[33.8,-36.1],[34.2,-22.6],[18,-22.1],[16,-20.7],[-17,-20.7],[-17,-33.5],[-40,-33.5]];
prism(b,rear,skirt,1.2,basalt);
wrap(rear,1.2,19.7,4,{pitch:1.82,floor:11});
for(let j=0;j<4;j++)
  prism(b,inset(rear,.27),4.86+j*4.62,5.82+j*4.62,pearl,{top:false});
flat(b,rear,19.7,steel);
parapet(b,rear,19.7,.95,white);
coll.push({pts:rear,h:19.7});
for(const a of [3,16,29]){
  box(a,a+9,19.7,20.23,-54,-42,pearl);
  for(let i=0;i<5;i++)box(a+.38,a+8.62,20.23,20.33,-53.67+i*2.28,-51.55+i*2.28,teal);
}
const link=rect(-40,-18,-32,-9);
slab(-40,-18,11.22,13.1,-32,-9,pearl);
wrap(link,13.1,16.3,1,{floor:22});
slab(-40,-18,16.3,19.87,-32,-9,white);
coll.push({pts:link,low:11.22,h:19.87});
for(let a=-39;a<-18;a+=3)box(a,a+.12,13.05,16.4,-9,-8.85,metal);

// North wing: a graphite mask tapers across white stone. Shape the long
// slot on both faces and return the reveals, keeping the opening clear.
const north=rect(32,73,.6,26.55);
prism(b,north,skirt,8.52,white);
coll.push({pts:north,h:8.52});
for(let i=0;i<9;i++)box(32,73,.42+i*.95,.455+i*.95,26.55,26.59,pearl);
for(let i=1;i<16;i++)box(32+i*2.5,32.042+i*2.5,.1,8.52,26.55,26.58,pearl);
const mask=[[10,9.32],[55,5.4],[73,21.15],[10,21.15]];
const slit=[[30.2,13.7],[60.3,13.7],[63.4,16.4],[33.3,16.4]];
const depth=(p,v)=>[p[0],p[1],v];
for(let i=0;i<4;i++){
  const j=(i+1)%4,a=mask[i],d=mask[j],l=slit[i],r=slit[j];
  const sides=[a,d,r,l];
  face(sides.map(p=>depth(p,26.7)),basalt);
  face(sides.map(p=>depth(p,.5)).reverse(),metal);
  face([depth(a,.5),depth(d,.5),depth(d,26.7),depth(a,26.7)],i===0?slate:white);
  face([depth(l,26.7),depth(r,26.7),depth(r,.5),depth(l,.5)],pearl);
}
const triangle=[[55,5.4],[73,5.4],[73,21.15]];
for(const v of [.51,26.61]){
  const points=triangle.map(p=>depth(p,v));
  b.pushTri(0,...(v<1?points.reverse():points),white);
}
box(72.9,73,8.5,21.12,.58,26.62,white);
for(let i=1;i<=13;i++){
  const u=10+i*4.4;
  const y=u<55?9.32-(u-10)*3.92/45:5.4+(u-55)*15.75/18;
  const lower=u<30.2?21.1:u<33.3?13.7+(u-30.2)*2.7/3.1:13.7;
  if(u>63.4)face(front(u,u+.044,y,21.15,26.739),0x62676c);
  else{
    if(y<lower)face(front(u,u+.044,y,lower,26.739),0x62676c);
    if(u>=33.3)face(front(u,u+.044,16.4,21.15,26.739),0x62676c);
  }
}
for(let i=0;i<5;i++){
  const u=44+i*5.4;
  glass([[u+4.7,1.16,.54],[u,1.16,.54],[u,4.6,.54],[u+4.7,4.6,.54]],3,1,i*4,21);
  box(u-.06,u+4.76,4.6,4.93,.17,.6,pearl);
}
slab(10,73,21.15,21.63,.5,26.72,white);
coll.push({pts:rect(10,73,.5,26.7),h:21.63,low:8.52});
parapet(b,rect(20,72.9,.55,26.62),21.63,.5,pearl,{t:.21});
for(let i=0;i<10;i++){
  const u=23+i*4.86;
  box(u,u+4.42,21.64,21.83,6,18,metal);
  for(let j=0;j<4;j++)box(u+.13,u+4.29,21.83,21.94,6.12+j*2.96,8.91+j*2.96,teal);
}
for(let i=0;i<3;i++){
  const a=36+i*9.66;
  box(a,a+3.1,13.7,16.4,4.6,22,slate);
  lit(front(a+.23,a+2.87,13.92,16.14,22.05),i===1?'sky':'frost');
}
letters(b,'국민건강보험공단',{x:19.65,y:17.88,z:26.72,h:1.58,hex:white,weight:.075,depth:.09,track:.16});

// Small gatehouse and granite name stone at the south approach. The roof
// curls down on the garden side. No gate across the drive.
const gate=rect(-47,-38.2,45,51.3);
prism(b,gate,skirt,5.58,stone);
coll.push({pts:gate,h:5.58});
for(let i=1;i<8;i++)box(-47+i*1.1,-46.976+i*1.1,1.05,5.58,51.3,51.33,steel);
for(let i=1;i<5;i++)box(-47,-38.2,1+i*.92,1.025+i*.92,51.3,51.34,steel);
// The side door opens onto a short spur of the sloping pavement.
// Keep the handle and projecting sill above its higher western edge.
lit(front(-46.82,-44.9,1.76,4.35,51.36),'shade');
const lintel=[[-46.82,4.97,51.36],[-44.9,4.35,51.36],[-46.82,4.35,51.36]];
b.pushTri(0,lintel[0],lintel[2],lintel[1],dark);
beam(lintel[0],lintel[1],.069,pearl);
box(-46.87,-46.78,1.46,4.99,51.36,51.48,pearl);
box(-44.97,-44.87,1.46,4.38,51.36,51.48,pearl);
lit(front(-46.72,-45.04,4.09,4.31,51.38),'lobby');
beam([-45.25,2.58,51.48],[-45.25,3.36,51.48],.045,metal);
for(const y of [2.61,3.33])beam([-45.25,y,51.36],[-45.25,y,51.48],.03,metal);
glass(front(-43.5,-39,2.88,3.94,51.36),4,1,6,23);
for(const h of [2.78,3.92])slab(-43.68,-38.82,h,h+.13,51.3,51.57,pearl);
for(let k=0;k<=4;k++){
  const u=-43.52+k*1.13;
  box(u-.045,u+.045,2.88,3.92,51.37,51.45,metal);
}
glass([[-47.02,2.83,45.4],[-47.02,2.83,50.86],[-47.02,4.16,50.86],[-47.02,4.16,45.4]],4,1,11,19);
const hood=[[-49.6,5.58],[-38,5.58],[-37.55,5.49],[-37.14,5.21],[-36.83,4.85],[-34.5,.6]];
for(let i=1;i<hood.length;i++){
  const [a,y]=hood[i-1],[d,h]=hood[i];
  face([[a,y,52.4],[d,h,52.4],[d,h+.57,52.4],[a,y+.57,52.4]],white);
  face([[a,y+.57,52.4],[d,h+.57,52.4],[d,h+.57,44],[a,y+.57,44]],white);
  face([[a,y,44],[d,h,44],[d,h,52.4],[a,y,52.4]],metal);
  face([[a,y+.57,44],[d,h+.57,44],[d,h,44],[a,y,44]],pearl);
}
face([[-49.6,5.58,44],[-49.6,5.58,52.4],[-49.6,6.15,52.4],[-49.6,6.15,44]],pearl);
coll.push({pts:rect(-49.6,-38,44,52.4),h:6.15,low:5.58},
  {pts:[[-38,44],[-38,52.4],[-34.5,52.4],[-34.5,44]],h:6.15,fall:[5,3.5]});
// The granite rests on a plinth inside a low planted strip.
const island=[[-39.89,52.02],[-30.22,52.02],[-30.22,54.57],[-31.22,55.84],[-38.52,55.84],[-39.89,54.95]];
prism(b,island,skirt,1.79,stone,{roofHex:0x625246});
parapet(b,island,1.79,.095,pearl,{t:.14});
coll.push({pts:island,h:2.19});
for(let i=0;i<11;i++)addBlob(b,{x:-38.72+.76*i,y:1.96,z:55.18,
  rx:.62,ry:.26,rz:.39,hex:i%3?0x606d3d:0x515d35,seed:310+i,sub:0});
box(-38.4,-32,skirt,2.17,53,54.28,basalt);
const marker=[[-38.7,2.45],[-38,2.08],[-36.4,1.95],[-33.2,2.03],[-31.66,2.47],
  [-31.46,3.34],[-32.3,3.73],[-35.4,4.03],[-37.8,3.77],[-38.91,3.22]];
for(let i=0;i<marker.length;i++){
  const a=marker[i],d=marker[(i+1)%marker.length];
  b.pushTri(0,[-35,2.86,54.45],depth(a,54.45),depth(d,54.45),pearl);
  b.pushTri(0,[-35,2.86,52.8],depth(d,52.8),depth(a,52.8),metal);
  face([depth(a,52.8),depth(d,52.8),depth(d,54.45),depth(a,54.45)],stone);
}
letters(b,'국민건강보험',{x:-35.2,y:2.60,z:54.46,h:.7,hex:dark,depth:.06,weight:.09});
coll.push({pts:rect(-38.9,-31.5,52.8,54.45),h:4.03});
for(const a of [-48.7,-45.7]){
  lit(front(a-.24,a+.24,5.69,5.83,52.42),'warm');
}

// Elevation tiles put the gatehouse walk about one metre above the
// forecourt. Rise westwards from the doors. The last strip tapers into
// the verge, so a player can also step on from the offline terrain.
const grade=(u,v)=>{
  const rise=.104+.018*v+.020*Math.max(0,-u-4.5)+.005*Math.max(0,v-40);
  // The two walks reach the verge separately. Lower the broad centre
  // apron from 64 m and the short uphill approach from 68 m.
  return rise-(u< -40?.143*Math.max(0,v-68):.105*Math.max(0,v-64));
};
const plat=[];
const rotated=P=>P.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
for(const [a,d,v,h] of [[-8,5,26.5,.81],[-8.2,5.2,27.1,.695]])
  plat.push({pts:rotated(rect(a,d,24.5,v)),h});
function paving(a,d,u,v,c,dy=0){
  // Split paving and inlays at each change in gradient. The renderer
  // and the collision query then use precisely the same planar faces.
  if(a< -4.5&&d> -4.5){
    paving(a,-4.5,u,v,c,dy);
    return paving(-4.5,d,u,v,c,dy);
  }
  for(const k of [40,a< -40?68:64])if(u<k&&v>k){
    paving(a,d,u,k,c,dy);
    return paving(a,d,k,v,c,dy);
  }
  if(!dy){
    // Keep the edges closed when the full elevation tile arrives. Walking
    // surfaces use world axes, even though the collision walls take ry.
    const P=rect(a,d,u,v);
    prism(b,P,-2,grade,stone);
    const y=grade(a,u),du=(grade(d,u)-y)/(d-a),dv=(grade(a,v)-y)/(v-u);
    const [dx,dz]=toWorld(du,dv,ry);
    plat.push({pts:rotated(P),slope:[y-du*a-dv*u,dz,0,dx]});
  }
  const point=(l,k)=>[l,grade(l,k)+dy,k];
  face([point(a,v),point(d,v),point(d,u),point(a,u)],c);
}
paving(-13.5,10.5,25,75,0xb4b0a8);
for(const a of [-13,-9,6,10])paving(a,a+.215,25,75,slate,.02);
for(let i=0;i<13;i++){
  const v=27+i*3.84;
  paving(-13.5,10.5,v,v+.135,0x828488,.015);
}
paving(-2.27,-1.73,27.2,75,0xcd9f43,.034);
paving(-4.35,.35,27.2,27.78,0xd3a846,.038);
paving(-51,-47.7,36.5,76,0xbdb7a9);
paving(-49.78,-49.32,36.5,76,0xd0a043,.025);
paving(-47.7,-44.3,51.3,54.47,0xbdb7a9);
paving(-49.32,-45.58,52.8,53.26,0xd0a043,.025);
paving(-46.05,-45.58,51.48,52.8,0xd0a043,.025);
for(const u of [-47.61,-46.51,-45.41,-44.36])paving(u,u+.038,51.31,54.4,slate,.014);
paving(-47.7,-13.5,36.5,39.8,0xbab8b4);
paving(-49.4,-2.2,37.98,38.44,0xd0a043,.034);
for(let i=0;i<9;i++)paving(-46+i*3.7,-45.82+i*3.7,36.5,39.8,slate,.02);

// On approach the joints and parallel ridges show where the tactile
// strip meets a turn. They stay below the height of the entrance step.
for(let v=37.68;v<75;v+=1.26){
  paving(-51,-47.7,v,v+.031,0x75736f,.012);
  paving(-49.78,-49.32,v,v+.024,0x9c7138,.034);
}
for(const delta of [-.15,-.05,.05,.15]){
  const u=-49.55+delta;
  paving(u-.019,u+.019,36.56,75.94,0xe5b34e,.041);
  paving(-49.23,-2.38,38.18+delta,38.22+delta,0xe5b34e,.045);
  paving(-2.018+delta,-1.982+delta,27.53,74.94,0xe5b34e,.046);
}
for(const [u,v] of [[-49.55,53.03],[-49.55,38.21],[-2,38.21]]){
  paving(u-.33,u+.33,v-.33,v+.33,0xb78935,.049);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const x=u+.128*i,z=v+.128*j;
    paving(x-.034,x+.034,z-.034,z+.034,0xefd174,.057);
  }
}

let seed=1226;
function bed(a,d,v,trees){
  const base=grade(a,v),y=base+.43,P=rect(a,d,v-1.9,v+1.9);
  prism(b,P,-3,y,stone,{roofHex:0x504437});
  parapet(b,P,y,.15,pearl,{t:.24});
  coll.push({pts:P,h:+(y+.99).toFixed(3)});
  for(let i=a+1;i<d-.3;i+=1.36){
    addBlob(b,{x:i,y:y+.42,z:v+.66,rx:.91,ry:.57,rz:.89,hex:seed%3?0x486839:0x638344,sub:0,seed:seed++});
    addBlob(b,{x:i,y:y+.38,z:v-.67,rx:.97,ry:.54,rz:.92,hex:0x365c46,sub:0,seed:seed++});
  }
  for(const u of trees)addZelkovaTree(b,{x:u,z:v,y,scale:.84+.07*(seed%4),seed:seed++,detail:'low'});
}
bed(-37,-29.8,50,[-32]);
bed(-24.5,-17.3,33.5,[-20.5]);
bed(14,21.2,34,[18]);
bed(40,53,32.5,[43,50]);
bed(-70,-59,29,[-67,-61.8]);
for(const a of [-12.2,9.3])for(const v of [33,43.2,53.4,63]){
  const h=grade(a,v);
  box(a-.16,a+.16,-2,h+.84,v-.16,v+.16,slate);
  for(const side of [-1,1]){
    const points=front(a-.162,a+.162,h+.635,h+.76,v+.165*side);
    lit(side===1?points:points.reverse(),'warm');
  }
  coll.push({pts:rect(a-.16,a+.16,v-.16,v+.16),h:+(h+.84).toFixed(3)});
}

const far=[
  farBox(.25,1.35,36.5,46.3,skirt,eaves-skirt,'#48809a',ry),
  farBox(-1.7,1.5,29.4,41.8,eaves,top-eaves,'#bccad2',ry),
  farBox(41.5,13.6,63,26.2,8.5,13.1,'#747781',ry),
  farBox(52.5,13.6,41,26,skirt,15.5,'#dfe1e3',ry),
  farBox(-55,-10,31,55,skirt,22,'#d8dfe2',ry,-.32),
  farBox(1,-43,79,31,skirt,27,'#93adba',ry,.29),
];
await writeOffice({id:'wonju-nhis',name:'국민건강보험공단 본부',title:'National Health Insurance Service Headquarters, Wonju',
  gu:'강원 원주시',x,z,top,deck,dem:174.22,ry,plat,treeRadius:26,plan,excludeYards:true,coll,far,walls:[2,10,0,0,0,2],radius:92,
  ...facade,glassShadow:true,
  notes:'Original geometry and textures by scripts/gen-wonju-nhis.mjs. Footprint from OpenStreetMap contributors (ODbL), way 469930255. Dimensions, exterior and lighting estimated. See audit/regional-landmarks/wonju-nhis.md.'});
