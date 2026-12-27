// Korea National Oil Corporation, 305 Jongga-ro, Ulsan.
// Wing outlines from OpenStreetMap contributors (ODbL), way 886670381.
// Floor count from the completed project. Heights and finishes estimated.
import {addBox,addStrut,addBlob,addZelkovaTree} from './lib/heritage-park-kit.mjs';
import {farBox,flat,inset,letters,parapet,prism,rect,toWorld,wallFrame,outward} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=205680,z=222066,ry=.2244;
const outline=[[-81.77,12.56],[-68.42,15.18],[-54.34,25.74],[-21.79,14.58],[21.75,14.57],
  [62.78,40.37],[72.25,37.77],[90.74,9.45],[51.04,-13.76],[15.11,-13.74],[4.77,-22.16],
  [-17.9,-12.06],[-21.53,-20.48],[-86.53,-8.2]];
const coll=[],plan=outline.map(p=>toWorld(...p,ry));
const facade=civicGlass({seed:886670381,base:[30,93,148],occupancy:.31,rough:.26,metal:.14});
const {b,lit,wrap,glass}=facade;
// Reserve the last six rows of the atlas for the green glass of the podium.
// Leave mullions and the night map alone so the room lights line up.
for(let y=32;y<104;y++)for(let x=0;x<512;x++){
  if(x%8===0||(y-32)%12===0||(y-32)%12>9)continue;
  const k=(y*512+x)*4;
  const glass=facade.day.data;
  glass[k]+=23;
  glass[k+1]+=8;
  glass[k+2]-=45;
}
const box=(...args)=>addBox(b,...args);
const beam=(p,q,r=.075,c=metal)=>addStrut(b,p,q,r,c);
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const quad=(P,c)=>b.pushQuad(0,...P,c);
const slab=(a,d,y,h,u,v,c)=>addBox(b,a,d,y,h,u,v,c,0,{bottom:true});
const ice=0xdbe2e8,pearl=0xf4f5ef,metal=0x919fac,steel=0x51647b,frost=0xb8ccd1;
const coal=0x233249,blue=0x334b68,teal=0x537e86,stone=0xb6ae9e,terra=0xb25339;
const deck=22.55,eaves=100.85,top=116.3,skirt=-10,pitch=(eaves-deck)/18;

// 18 office courses above the five podium levels. The front is a dark
// rectangle set within a taller, raked glass skin and an offset white frame.
const tower=[[-21.65,14.35],[20.5,14.35],[22,-11.4],[15.1,-13.74],[4.77,-22.16],
  [-17.9,-12.06],[-21.65,-10.85]];
wrap(tower,deck,eaves,18,{pitch:1.47,floor:5});
flat(b,tower,eaves,steel);
coll.push({pts:tower,low:deck,h:eaves});
for(let j=0;j<=18;j++){
  const y=deck+j*pitch;
  box(-21.68,20.5,y-.12,y+.12,14.35,14.58,blue);
  if(j<18)box(-21.68,20.5,y+1.33,y+1.416,14.35,14.48,coal);
}
for(let i=0;i<=29;i++){
  const u=-21.64+i*42.1/29;
  box(u-.057,u+.057,deck,eaves,14.4,14.66,i%5?blue:steel);
}
// Bent return above the recessed bay of the facade.
const fold=[[-11.8,89.4,14.71],[18.5,82.91,14.71],[20.68,85.48,14.71],[-11.8,89.92,14.71]];
quad(fold,frost);
beam(fold[0],fold[1],.13,steel);
beam(fold[1],[18.5,23.04,14.71],.14,ice);
quad([[18.62,22.9,14.75],[20.26,22.9,14.75],[20.7,85.46,14.75],[18.62,82.9,14.75]],metal);
for(let j=0;j<14;j++){
  const y=24+j*pitch;
  lit(front(18.83,19.11,y,y+3.58,14.83),j%4?'shade':'frost');
}
box(-21.8,20.4,deck-.54,deck+.27,14.1,14.92,ice);
box(19.91,21.29,deck-.42,85.53,13.4,15.04,pearl);

// The east stack steps behind a white ladder. Each rail projects beyond
// the glass so the deep returns stay readable from the east approach.
const side=rect(19.9,24.18,-12.1,13.22);
wrap(side,deck,eaves,18,{pitch:1.27,floor:3});
coll.push({pts:side,low:deck,h:eaves});
for(const v of [-12.36,12.89])box(23.49,24.65,deck-1.9,eaves+.2,v,v+.6,pearl);
for(let i=0;i<=9;i++){
  const y=deck+i*2*pitch;
  slab(20.12,24.72,y-.62,y+.29,-12.28,13.38,pearl);
}
for(let i=1;i<17;i++){
  const v=-12.25+i*1.5;
  box(24.18,24.37,deck,eaves,v,v+.126,i%4?metal:ice);
}
box(-22.48,-21.58,deck,99.6,-11.7,-10.4,pearl);
box(-22.48,-21.58,deck-.46,deck+.57,-11.72,14.27,pearl);
for(let i=0;i<14;i++){
  const v=-10.15+i*1.71;
  box(-21.95,-21.65,deck,98.2,v,v+.1,coal);
}
// Folded silver fascia visible high on the shaded west return.
quad([[-22.09,90.1,-11.1],[-22.09,99.4,14.45],[-22.09,104.34,14.45],[-22.09,97.22,-11.1]],ice);
beam([-22.14,90.1,-11.1],[-22.14,99.4,14.45],.164,metal);
for(let j=1;j<6;j++){
  beam([-22.15,90.1+j*1.12,-11.1],[-22.15,99.4+j*.76,14.45],.055,metal);
}
// North elevation. Give both slant faces a rhythm of brushed metal fins.
for(const i of [2,3,4,5]){
  const {at,L}=wallFrame(tower[i],tower[i+1]);
  const n=Math.round(L/1.5);
  for(let j=0;j<n;j++)beam(at(j*L/n,deck,-.17),at(j*L/n,eaves,-.17),.18,j%4?metal:ice);
}

// The mechanical screen is taller at its seaward corner. Its first edge
// is the ridge for the sloping cap in the game collider.
const crown=[[24.65,-12.36],[24.65,13.49],[23.85,15.12],[-21.92,15.12],[-22.48,-11.7],
  [4.77,-22.16],[15.1,-13.74]];
const crest=u=>top-(24.65-u)*.112;
const high=([u,v],drop=0)=>[u,crest(u)-drop,v];
for(let i=0;i<crown.length;i++){
  const a=crown[i],d=crown[(i+1)%crown.length];
  const {at,L}=wallFrame(a,d);
  glass([at(L,eaves),at(0,eaves),high(a),high(d)],Math.max(1,Math.round(L/1.26)),3,i*4,31);
  beam(high(a,.21),high(d,.21),.185,i===2?blue:metal);
  const n=Math.ceil(L/2.88);
  for(let j=0;j<n;j++){
    const p=at(j*L/n,eaves,.19);
    beam(p,[p[0],crest(p[0])-.21,p[2]],.108,i===2?steel:metal);
  }
}
// Ventilation slats trap the shadow of the upper screen. The roof has
// a re-entrant corner at the back, so triangulate from the central plant.
for(let i=0;i<crown.length;i++){
  const a=crown[i],d=crown[(i+1)%crown.length];
  b.pushTri(0,high([0,0]),high(d),high(a),steel);
  const {L,at}=wallFrame(a,d);
  for(let k=0;k<=16;k++){
    const p=f=>{const [u,,v]=at(f,0,.087);return [u,eaves+(crest(u)-eaves)*k/17,v]};
    const A=p(0),D=p(L),raise=P=>[P[0],P[1]+.23,P[2]];
    quad([D,A,raise(A),raise(D)],i===2?coal:steel);
  }
}
coll.push({pts:crown,low:eaves,h:top,fall:[5.2786,47.13]});
for(let i=0;i<8;i++){
  const u=-16+i*4.25;
  for(const v of [-5.8,2.8]){
    const panel=rect(u,u+3.82,v,v+7.12);
    quad(panel.map(p=>high(p,-.03)).reverse(),0x304b66);
    for(let j=1;j<=3;j++)beam(high([u,v+j*1.78],-.05),high([u+3.82,v+j*1.78],-.05),.04,metal);
  }
}
letters(b,'한국석유공사',{x:10,y:102.04,z:15.46,h:1.85,weight:.089,track:.12,depth:.075,hex:pearl});

// Five-storey atrium. A copper-coloured screen stands beside a transparent
// green central bay. Large, staggered fins follow the fold at its right.
const podium=[[-21.79,14.58],[21.75,14.57],[24,8.5],[24,-13.72],[15.11,-13.74],
  [4.77,-22.16],[-17.9,-12.06],[-21.53,-20.48],[-23.5,-19.86],[-23,10]];
prism(b,podium,skirt,-2.75,steel);
wrap(podium,-2.75,deck,5,{pitch:1.49,floor:34});
flat(b,podium,deck,metal);
coll.push({pts:podium,h:deck});
box(-21.94,-9.53,skirt,deck,14.53,15.18,0xbd885d);
for(let j=0;j<36;j++){
  const h=-4.35+j*.742;
  slab(-21.99,-9.49,h,h+.425,15.16,15.37,j%3?0xe8b078:0xd18d57);
}
for(let i=0;i<=19;i++){
  const u=-9.3+i*1.6;
  box(u-.058,u+.058,-2.65,deck-.48,14.61,14.97,teal);
  if(i%3===0)box(u-.13,u+.13,-2.65,deck-.48,14.97,15.55,frost);
}
for(let j=0;j<5;j++){
  const h=1.95+j*4.76;
  box(-9.35,21.75,h,h+.108,14.72,14.9,teal);
}
for(let i=0;i<7;i++){
  const a=16.9+i*.91;
  beam([a,-1,15.74+i*.53],[a+2.7,21.97,15.14],.163,i%2?teal:frost);
}
const door=rect(-3.7,9.7,14.57,16.25);
prism(b,door,skirt,.18,stone);
wrap(door,.18,4.08,1,{pitch:1.24,floor:36});
slab(-3.88,9.88,4.08,4.71,14.58,16.47,pearl);
coll.push({pts:door,h:4.71});
for(const a of [-3.5,-.25,3,6.25]){
  lit(front(a+.12,a+3.13,.23,3.62,16.32),'lobby');
  for(const k of [0,1.64,3.25])box(a+k-.065,a+k+.065,.12,3.91,16.27,16.49,metal);
  box(a+.07,a+3.22,1.27,1.37,16.32,16.43,pearl);
}
slab(-5.36,11.36,4.71,5.28,14.98,22.23,teal);
box(-5.41,11.41,4.68,5.36,22.19,22.43,pearl);
for(const a of [-4.5,-.8,3,6.8,10.5]){
  beam([a,8.34,14.87],[a,5.25,21.88],.064,metal);
  lit([[a,4.68,16.51],[a+.25,4.68,16.51],[a+.25,4.68,21.78],[a,4.68,21.78]],'warm');
}
letters(b,'한국석유공사',{x:3,y:4.78,z:22.44,h:.49,weight:.088,depth:.026,hex:coal});
coll.push({pts:rect(-5.36,11.36,14.98,22.43),low:4.68,h:5.36});

// The western conference rooms step back under the outstretched prow.
// The glass plinth flares to the polygonal corner at the foot of the wing.
const west=[[-68.42,15.18],[-54.34,25.74],[-21.79,14.58],[-21.53,-20.48],[-75.6,-10.26]];
const nose=[[-81.77,12.56],[-68.42,15.18],[-54.34,25.74],[-21.79,14.58],[-21.53,-20.48],[-86.53,-8.2]];
prism(b,west,skirt,-3.6,steel);
wrap(west,-3.6,8.1,2,{pitch:1.45,floor:37});
// The west glazing fans out below the white belt. The low serrated fins
// follow the splay, right through the turn toward the main doors.
const foot=[[-71.4,17.83],[-54.95,29.21],[-21.14,15.21]];
for(let i=0;i<2;i++){
  const frame=wallFrame(west[i],west[i+1]),flared=wallFrame(foot[i],foot[i+1]);
  const panels=Math.round(frame.L/1.67);
  const edge=(at,t)=>[flared.at(flared.L*at,-4.8,-t),frame.at(frame.L*at,8.1,-t)];
  const [a,topA]=edge(0,0),[c,d]=edge(1,0);
  glass([a,c,d,topA],panels,2,2+22*i,36);
  for(let k=0;k<=panels;k++){
    const [lo,hi]=edge(k/panels,.08);
    beam(lo,hi,.078,k%4?steel:metal);
  }
}
for(const i of [0,2]){
  const at=([u,v],y)=>[u,y,v],a=at(west[i],-4.8),c=at(foot[i],-4.8);
  b.pushTri(0,...(i?[c,a]:[a,c]),at(west[i],8.1),steel);
}
coll.push({pts:[...foot,...west.slice(0,3).reverse()],h:8.1});
prism(b,inset(west,.34),8.1,11.45,pearl,{bottom:true});
wrap(west,11.45,14.79,1,{floor:24});
prism(b,west,14.79,17.16,ice,{bottom:true});
wrap(west,17.16,19.23,1,{pitch:1.5,floor:11});
prism(b,west,19.23,21.88,pearl,{roofHex:metal});
parapet(b,nose,21.88,.64,ice,{t:.18});
coll.push({pts:west,h:14.79},{pts:nose,low:14.79,h:21.88});
const fairing=[[-81.77,12.56],[-68.42,15.18],[-75.6,-10.26],[-86.53,-8.2]];
const chine=[20.51,14.78,14.78,20.51];
const lower=fairing.map(([u,v],i)=>[u,chine[i],v]);
quad(lower.slice().reverse(),metal);
flat(b,fairing,21.88,metal);
for(let i=0;i<4;i++){
  const a=fairing[i],d=fairing[(i+1)%4];
  const A=h=>[a[0],h,a[1]],D=h=>[d[0],h,d[1]];
  quad([A(chine[i]),D(chine[(i+1)%4]),D(21.88),A(21.88)],ice);
}
function fins(P,h,H,gap,c){
  const Q=outward(P);
  for(let i=0;i<Q.length;i++){
    const {L,at}=wallFrame(Q[i],Q[(i+1)%Q.length]);
    const count=Math.ceil(L/gap);
    for(let j=0;j<count;j++)beam(at(j*L/count,h,.09),at(j*L/count,H,.09),.11,c);
  }
}
fins(west,-4,8.1,2.58,metal);
for(const i of [0,1]){
  const {at,L}=wallFrame(west[i],west[i+1]);
  for(let j=0;j<Math.floor(L/2);j++)beam(at(j*2,14.8,-.08),at(j*2,21.85,-.08),.049,metal);
}
for(let j=0;j<4;j++){
  const a=-68+j*11;
  box(a,a+8.7,21.88,22.24,-4.4,4.4,ice);
  for(let k=0;k<4;k++)box(a+.29,a+8.41,22.24,22.31,-4.24+k*2.1,-2.27+k*2.1,blue);
}

// East hall. Carry the high frame over the sheltered end of the terrace,
// leaving a through route between the outer pier and the auditorium wall.
const east=[[21.75,14.57],[58.16,37.46],[65.3,34.1],[78.71,2.42],[51.04,-13.76],[23.7,-13.74]];
const eastCap=[[21.75,14.57],[62.78,40.37],[72.25,37.77],[90.74,9.45],[51.04,-13.76],[23.7,-13.74]];
const pier=[[70.36,38.28],[72.25,37.77],[90.74,9.45],[88.97,8.41]];
const atPier=(u,i)=>pier[i].map((n,k)=>n+(pier[3-i][k]-n)*u);
const support=(a,c)=>[atPier(a,0),atPier(a,1),atPier(c,1),atPier(c,0)];
prism(b,east,skirt,-3.41,steel);
wrap(east,-3.41,16.28,4,{floor:34,pitch:1.46});
fins(east,-4,16.5,2.4,teal);
for(const pts of [support(0,.15),support(.88,1)]){
  prism(b,pts,skirt,16.28,ice);
  coll.push({pts,h:16.28});
}
const rail=wallFrame(pier[1],pier[2]);
for(let i=0;i<=19;i++){
  const u=i*rail.L/19;
  beam(rail.at(u,16.3,-.092),rail.at(u,22.14,-.092),.05,metal);
}
for(let i=0;i<3;i++){
  const s=.24+i*.235,[u,v]=atPier(s,0);
  lit([[u-1.28,16.23,v-.81],[u+1.28,16.23,v+.81],[u+1.12,16.23,v+1.06],[u-1.44,16.23,v-.56]],'warm');
}
prism(b,eastCap,16.28,17.96,ice,{bottom:true});
wrap(eastCap,17.96,19.76,1,{floor:28});
prism(b,eastCap,19.76,22.17,pearl,{roofHex:metal});
parapet(b,eastCap,22.17,.57,ice,{t:.21});
coll.push({pts:east,h:16.28},{pts:eastCap,low:16.28,h:22.17});
const copper=[[51.02,33.34],[58.29,37.91],[65.71,34.33],[78.12,5.05],[60,10]];
prism(b,copper,skirt,15.16,terra);
coll.push({pts:copper,h:15.16});
const ribs=outward(copper);
for(let i=0;i<ribs.length;i++){
  const {L,at}=wallFrame(ribs[i],ribs[(i+1)%ribs.length]);
  for(let j=.5;j<L;j+=.78)beam(at(j,0,.06),at(j,15.16,.06),.076,j%3<1?0xcd7859:0x924630);
}
const prow=wallFrame(eastCap[0],eastCap[1]);
const panel=(f,g,y,h,d)=>[prow.at(f,y,-d),prow.at(g,y,-d),prow.at(g,h,-d),prow.at(f,h,-d)];
quad(panel(23,48,16.26,21.85,.18),ice);
for(let i=0;i<10;i++){
  const u=23.4+i*2.41;
  quad(panel(u,u+.044,16.26,21.84,.225),metal);
}
for(let i=0;i<7;i++){
  const u=1.8+i*2.31;
  beam(prow.at(u,-3,-.44),prow.at(u,18.91,-.44),.146,frost);
  quad(panel(u+.21,u+2.11,6.8,7.31,.46),steel);
}
const collector=rect(35,55,-6,8);
prism(b,collector,22.17,23.29,ice);
coll.push({pts:collector,low:22.17,h:23.29});
for(let i=0;i<4;i++){
  const a=36+i*4.64;
  for(let j=0;j<3;j++)box(a,a+4,23.29,23.46,-5+j*4.24,-1.3+j*4.24,steel);
}
for(let i=0;i<4;i++){
  const v=11+i*3.18;
  box(55,72,22.17,22.53,v,v+2.93,blue);
  for(let j=0;j<6;j++)box(55+j*2.82,55.1+j*2.82,22.53,22.59,v,v+2.9,metal);
}

// The public terrace crosses a hollow in the site. Close the exposed outer
// faces and let the same sloping plates carry people across the hollow.
const plat=[];
const projected=P=>P.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
function terrace(P,base,fall,colour){
  const y=v=>base+fall*v;
  prism(b,P,skirt,(_,v)=>y(v),stone);
  const [du,dv]=toWorld(0,fall,ry);
  quad(outward(P).map(([u,v])=>[u,y(v),v]).reverse(),colour);
  plat.push({pts:projected(P),slope:[base,dv,0,du]});
}
terrace(rect(-7.9,11.9,16.2,26),.32,0,0xc7c2b7);
terrace([[-7.9,26],[11.9,26],[6,47],[-2.5,47]],.32,0,0xb9b9b4);
terrace(rect(-2.5,6,47,69),3.14,-.06,0xa6a4a1);
for(let i=0;i<10;i++){
  const v=47.75+i*2.1,y=3.14-.06*v+.018;
  quad([[-2.45,y,v],[-2.45,y-.007,v+.12],[5.95,y-.007,v+.12],[5.95,y,v]],steel);
}
for(const v of [17.1,19,20.9,22.8,24.7])box(-7.86,11.86,.32,.341,v,v+.059,metal);
for(const a of [-3,8.7]){
  const k=a<0?-1:1;
  for(let j=0;j<4;j++){
    const v=17.3+j*2.61;
    box(a+1.08*k,a+1.6*k,.32,.35,v,v+2.58,steel);
  }
}
for(const side of [-1,1]){
  const post=(s,h)=>[2+side*(9.46-5.61*s),h,26+20.94*s];
  for(const h of [.83,1.37])beam(post(0,h),post(1,h),.044,steel);
  for(let i=0;i<=9;i++)beam(post(i/9,.28),post(i/9,1.39),.058,metal);
  const ends=[post(0,0),post(1,0)];
  coll.push({pts:[...ends.map(([u,,v])=>[u-.05,v]),...ends.reverse().map(([u,,v])=>[u+.05,v])],h:1.39});
}
for(const a of [-6.75,10.12]){
  box(a-.38,a+.38,-3,1.41,23.26,23.99,coal);
  lit(front(a-.325,a+.325,1.08,1.24,24.01),'warm');
  coll.push({pts:rect(a-.38,a+.38,23.26,23.99),h:1.41});
}

// Two angular lawns flank the approach. Return the inner concrete wall
// down into the west courtyard, as both terrain resolutions expose it.
const garden=[[-53,29.7],[-34.6,29.7],[-10.4,63.5],[-21.6,63.5]];
const verge=v=>2.52-v*.034;
prism(b,garden,skirt,(_,v)=>verge(v),metal);
quad(garden.map(([u,v])=>[u,verge(v),v]).reverse(),0x6e8859);
coll.push({pts:garden,h:verge(29.7),fall:[1.1492,33.8]});
for(let i=0;i<4;i++){
  const a=garden[i],d=garden[(i+1)%4];
  beam([a[0],verge(a[1]),a[1]],[d[0],verge(d[1]),d[1]],.21,ice);
}
for(let i=0;i<9;i++){
  const v=31.4+i*3.62,u=-48.13+i*3.33;
  const y=verge(v);
  box(u-.14,u+.14,y-.11,y+.77,v-.14,v+.14,0x5b4d3b);
  addBlob(b,{x:u,y:y+1.65,z:v,rx:.93,ry:1.47,rz:.89,hex:i%2?0x345939:0x416c4f,seed:908+i,sub:1});
}
for(const [a,v,h] of [[-25,30,1.1],[-17,39.2,.92],[15.7,29,2.1],[20.7,37,2.88]]){
  const P=rect(a-3.35,a+3.35,v-1.72,v+1.72);
  prism(b,P,skirt,h,stone,{roofHex:0x5b5848});
  parapet(b,P,h,.14,ice,{t:.18});
  coll.push({pts:P,h:h+.75});
  for(let i=-2;i<=2;i++)
    addBlob(b,{x:a+i*1.12,y:h+.36,z:v,rx:1.12,ry:.62,rz:1.37,hex:i===1?0x739050:0x4a7145,seed:i+9,sub:0});
  addZelkovaTree(b,{x:a,y:h,z:v,scale:.87,detail:'low',seed:Math.round((a+30)*13)});
}

// The terrace stands several metres above the west path on detailed
// terrain. Carry the drainage courses below both possible ground levels.
for(const i of [1,3]){
  const f=wallFrame(garden[i],garden[(i+1)%4]),n=Math.round(f.L/2.75);
  const edge=(s,drop,out)=>{
    const [u,,v]=f.at(s,0,out);
    return [u,verge(v)-drop,v];
  };
  const panel=(a,d,lo,hi,out)=>[edge(d,lo,out),edge(a,lo,out),edge(a,hi,out),edge(d,hi,out)];
  for(let j=0;j<n;j++){
    const a=j*f.L/n,d=(j+1)*f.L/n;
    quad(panel(a+.019,d-.019,.86,.11,.032),j%3?0xd6d6cc:0xcacbc5);
    quad(panel(a+.019,d-.019,4.81,.899,.031),0xb7b7ae);
    beam(edge(a,4.86,.056),edge(a,.14,.056),.044,steel);
    if(i===3){
      // Recessed grilles face the service road. The short white jambs
      // interrupt the horizontal drain instead of running through it.
      quad(panel(a+.18,d-.18,3.71,1.13,.057),coal);
      for(let k=0;k<8;k++){
        const drop=1.27+k*.31;
        quad(panel(a+.21,d-.21,drop+.078,drop,.078),k%2?steel:metal);
      }
      beam(edge(a+.15,3.71,.093),edge(a+.15,1.09,.093),.083,ice);
      beam(edge(d-.15,3.71,.093),edge(d-.15,1.09,.093),.083,ice);
      beam(edge(a,3.98,.08),edge(d,3.98,.08),.11,steel);
    }
    if(j%3===1){
      quad(panel(a+.49,d-.49,.76,.34,.073),coal);
      lit(panel(a+.56,d-.56,.64,.48,.089),'warm');
    }
  }
}

// Near and skyline meshes share the same local axes. Sample the entry,
// where the ground differs from the east pier by almost three storeys.
const groundOffset=[...toWorld(3,16.25,ry),0];
const far=[
  farBox(.75,1.2,45.7,27.5,skirt,eaves-skirt,'#41658c',ry),
  farBox(1.1,1.2,46.4,27.6,eaves,top-eaves,'#42566f',ry),
  farBox(23.3,.3,2.35,26.4,deck,eaves-deck,'#c2ced8',ry),
  farBox(-49,1,57,28,skirt,21.88-skirt,'#b8c6ce',ry,.24),
  farBox(49,11,54,30,skirt,22.17-skirt,'#90a6a9',ry,-.55),
];
await writeOffice({id:'ulsan-knoc',name:'한국석유공사 본사',title:'Korea National Oil Corporation Headquarters, Ulsan',
  gu:'울산 중구',x,z,top,deck,dem:51.08,ry,groundOffset,plat,treeRadius:23,plan,coll,far,walls:[2,10,0,2,2],radius:99,
  ...facade,glassShadow:true,
  notes:'Original geometry and textures by scripts/gen-ulsan-knoc.mjs. Footprint from OpenStreetMap contributors (ODbL), way 886670381. Dimensions, exterior and lighting estimated. See audit/regional-landmarks/ulsan-knoc.md.'});
