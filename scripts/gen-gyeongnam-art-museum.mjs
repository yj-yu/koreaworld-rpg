// Gyeongnam Art Museum on the hillside above Yongji-ro, Changwon.
// OpenStreetMap contributors (ODbL), way 472051909. The glass lantern
// projects beyond the east gallery. The doors lie west of the lantern,
// on the axis of the stair and the avenue of trees below it.
import {BUCKET,addBlob,addBox,addStrut,addZelkovaTree,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,letters,outward,parapet,prism,rect,toWorld,wallFrame,rib} from './lib/modern-kit.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=151140,z=258184,ry=-.619,door=-6.75,entry=7.65,step=1.14;
const skirt=-12.48,deck=15.73,top=26.13;
const projected=P=>P.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
const plan=projected([
  [-62.12,-7.29],[-55.4,-13.6],[49.31,-13.64],[68.88,2.31],[68.91,13.51],[44.27,36.11],[18.6,41.42],
  [3.29,45.25],[-32.48,45.25],[-48.91,44.49],[-62.06,5.34]
]);
const facade=civicGlass({seed:472051909,base:[45,85,104],occupancy:.21,rough:.16,metal:.27});
const {b,day,night,lit,glass,entrance}=facade,coll=[],viewColl=[],viewWalls=[],plat=[];
const marble=0xdeddd8,ivory=0xedeeeb,alabaster=0xf1efe8,ash=0xb9b8b6;
const steel=0x7d8e9a,silver=0xbac6cc,iron=0x4f6473,slate=0x3e5159;
const ink=0x192e40,midnight=0x233d55,grey=0x858787,granite=0xa0a49f;
const bronze=0xa78a64,oak=0x946844;
const box=(...args)=>addBox(b,...args);
const beam=(a,d,r,c)=>addStrut(b,a,d,r,c);
const quad=(P,c)=>b.pushQuad(0,...P,c);
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const back=(a,d,y,h,v)=>front(a,d,y,h,v).reverse();
function solid(pts,h,low){
  viewColl.push(coll.length);
  coll.push({pts,h,low});
}
function block(a,d,p,q,y,h,c,r=c){
  const P=rect(a,d,p,q);
  prism(b,P,y,h,c,{roofHex:r,bottom:y>0});
  solid(P,h,y>0?y:undefined);
}

// Paint narrow solar screens across the gallery. Shadows deepen just
// below each blade. Reflections of tree crowns continue over several
// frames, while the interior light stops at the floor slabs. The bottom
// 240 rows of the two glass maps are reserved for these windows.
const random=mulberry32(472051910);
for(let i=0;i<32;i++){
  const light=[random()<.46,random()<.37,random()<.23],cloud=9*random()-4;
  for(let a=0;a<16;a++)for(let t=0;t<240;t++){
    const u=16*i+a,k=4*((511-t)*512+u),f=Math.floor(t/80);
    const fin=t%10,slat=fin<2,joint=a===0||t%40<2;
    const tree=t<49+24*Math.sin(u*.059)+12*Math.cos(u*.14)+7*Math.cos(u*.289);
    const sky=.29*t+cloud+13*Math.cos(.013*u+.004*t)+7*Math.sin(.037*u-.053*t);
    const blinds=18*(fin===2)+7*(fin===3)-6*(fin===9);
    const tone=light[f]?.63:.073;
    const glow=t%80>69&&a>2&&a<14;
    const reflection=t>191?[83,128,148]:tree?[27,53,61]:[39,76,96];
    for(let channel=0;channel<3;channel++){
      const rgb=reflection[channel]+sky*(tree?.27:1)-blinds;
      day.data[k+channel]=Math.round(joint?[61,79,90][channel]:slat?[144,154,153][channel]+t*.09:Math.max(9,rgb));
      night.data[k+channel]=Math.round(joint||slat?2:t%80<12?5:tone*[241,211,160][channel]*(glow?1.27:.64+fin*.017));
    }
  }
}
function screen(P,a,d,y=0,h=240){
  const u=(16*a+.5)/512,U=(16*d-.5)/512,v=(511.5-y)/512,V=(512.5-h)/512;
  if(!b.pushQuad(BUCKET.WATER,...P,0xffffff))throw Error('Invalid gallery panel');
  facade.uv.push(u,v,U,v,U,V,u,V);
}

// A granite plinth hides the changing ridge at the back. Keep the
// space under the eastern portal open, even on the high terrain mesh.
block(-52.97,-23.15,-10.22,5.37,skirt,21.13,marble,ash);
block(-59.96,-52.79,-5.21,.65,skirt,18.62,slate,grey);
block(-23.15,-15.03,-10.22,7.54,skirt,21.13,ash);
block(-15.03,17,-10.28,entry,skirt,deck,midnight);
block(17,47.75,-10.28,10.94,skirt,deck,slate,steel);
block(-15.03,47.76,-10.28,4.22,deck,21.04,marble,ash);

// West return. A narrow service drum separates the staircase grille
// from the exhibition wall. Panel joints turn the corner at the plinth.
for(let i=0;i<28;i++){
  const y=.053+.645*i;
  box(-60.03,-52.84,y,y+.114,.64,.895,i%5?steel:silver);
  box(-60.12,-59.94,y-.023,y+.137,-5.27,.737,steel);
}
box(-60.17,-52.783,18.62,18.91,-5.36,.99,silver);
box(-53.36,-52.83,-4.16,21.29,.92,5.63,ivory);
solid(rect(-53.36,-52.94,.95,5.63),21.29);
box(-53.13,-23.1,.17,.62,5.34,5.645,ash);
for(let j=0;j<19;j++){
  const y=.83+j*1.057;
  quad(front(-52.93,-23.2,y,y+.031,5.386),ash);
}
for(let j=0;j<16;j++){
  const a=-52.07+1.88*j;
  quad(front(a,a+.028,.64,21.1,5.392),0xc7c6c2);
}
for(let j=0;j<7;j++){
  const a=-52.15+j*4.16;
  glass(front(a,a+3.35,-3.47,.09,5.41),3,1,j*3,28);
  box(a-.117,a+3.467,.025,.226,5.349,5.655,ash);
  box(a+1.64,a+1.72,-3.48,.12,5.4,5.54,steel);
}
for(let j=0;j<3;j++){
  const a=-44.96+j*5.95;
  box(a-.11,a+5.66,15.61,18.48,5.362,5.521,slate);
  glass(front(a,a+5.55,15.813,18.31,5.534),3,1,2+j*4,29);
  box(a-.06,a+5.57,15.53,15.79,5.36,5.821,ivory);
}
const name='경남도립미술관';
letters(b,name,{x:-36.32,z:5.48,y:19.046,h:1.369,hex:ink,weight:.105,track:.24,depth:.21});

// Original folded baffles catch the afternoon sun on the blank bay.
// Alternate the direction and depth of each fold, leaving a fine shadow
// between the limestone field and the bronze underside of the return.
box(-47.55,-26.18,3.83,13.31,5.355,5.51,ash);
box(-47.48,-26.25,3.91,13.24,5.502,5.681,ivory);
for(let j=0;j<3;j++)for(let i=0;i<5;i++){
  const u=-44.64+i*3.88,y=5.53+j*3.02;
  const a=(i+j)%2?1.21:-1.21,p=5.691,q=6.18+.17*Math.cos(i*.96+j);
  const A=[u-a,y-.756,p],B=[u+a,y-.519,p],C=[u+a*.64,y+.777,p];
  const D=[u-a*.33,y+.25,q],E=[u-a,y+.562,p];
  const facet=(v,w,k,c)=>a>0?b.pushTri(0,v,w,k,c):b.pushTri(0,v,k,w,c);
  facet(A,B,D,bronze);
  facet(B,C,D,j%2?silver:marble);
  facet(C,E,D,alabaster);
  facet(E,A,D,grey);
}

// Glazed stair tower. Four panels span the front. Two narrow side
// returns continue below the main roof to the plaza. The shadow of each
// landing falls across the panes, with a warm strip at the rail.
const tower=rect(-23.04,-14.97,-1.28,9.93);
prism(b,tower,skirt,top-.29,ink,{roofHex:steel});
solid(tower,top);
for(const [i,p] of tower.entries()){
  const f=wallFrame(p,tower[(i+1)%4]);
  const {at,L}=f;
  const face=(u,d,y,h,r)=>[at(d,y,r),at(u,y,r),at(u,h,r),at(d,h,r)];
  const n=i%2?5:4;
  glass(face(0,L,-2.71,25.786,.041),n,10,i*7,23);
  for(let j=0;j<=n;j++){
    const u=L*j/n;
    rib(b,f,u-.061,u+.061,-2.82,25.91,.031,.192,i%2?steel:silver);
  }
  for(let j=0;j<11;j++){
    const y=-2.71+j*2.842;
    rib(b,f,0,L,y,y+.109,.031,.184,silver);
    if(i===2&&j%2)lit(face(.31,L-.31,y+.166,y+.222,.11),'amber');
  }
}
box(-23.223,-14.832,25.724,top,-1.49,10.147,silver);

// The high slot of the fourth floor is shaded by a long cantilever.
// The lower stone line crosses the roof of the slatted curtain wall
// and continues beyond the building to the freestanding garden pier.
block(-14.98,47.87,-9.35,7.69,14.27,16.16,ivory);
block(47.87,65.34,4.33,7.69,14.27,16.16,ivory);
block(62.85,65.34,4.33,7.69,skirt,14.27,alabaster);
box(62.61,65.58,-3.54,-3.21,4.16,7.92,ash);
for(let j=0;j<30;j++){
  const u=-14.67+2.684*j;
  quad(front(u,u+.026,14.31,16.14,7.701),ash);
}
for(let j=0;j<16;j++){
  const y=-2.68+j*1.068;
  quad(front(62.862,65.333,y,y+.029,7.703),ash);
}
// A white frame running out to the freestanding pier encloses an
// open passage. Stone joints continue under the folded soffit and
// recessed spots light its edge without filling in the gap.
for(let j=0;j<6;j++){
  const a=48.08+2.453*j;
  box(a,a+2.415,14.19,14.291,4.49,7.55,marble);
  if(j%2)continue;
  const u=a+1.21;
  for(const v of [4.92,7.12]){
    box(u-.16,u+.16,14.153,14.24,v-.16,v+.16,iron);
    lit([[u-.109,14.14,v-.109],[u+.109,14.14,v-.109],
      [u+.109,14.14,v+.109],[u-.109,14.14,v+.109]],'warm');
  }
}
viewWalls.push([47.87,62.85,4.33,7.69,14.14,16.16]);
for(let j=0;j<20;j++){
  const h=-6.7+1.069*j;
  for(const [u,k] of [[62.838,-1],[65.351,1]]){
    const a=6.01+k*1.67,d=6.01-k*1.67;
    quad([[u,h,a],[u,h,d],[u,h+.031,d],[u,h+.031,a]],ash);
  }
}
for(let j=0;j<5;j++){
  const v=4.6+j*.691;
  quad([[62.842,-6.7,v],[62.842,-6.7,v+.034],[62.842,14.27,v+.034],[62.842,14.27,v]],ash);
  quad([[65.354,-6.7,v+.034],[65.354,-6.7,v],[65.354,14.27,v],[65.354,14.27,v+.034]],ash);
}
const upper=rect(-15.17,48.62,-11.07,8.71);
prism(b,upper,20.47,20.967,alabaster,{bottom:true,roofHex:ash});
parapet(b,upper,20.967,.22,silver,{t:.144});
solid(upper,21.187,20.47);
glass(front(-14.95,47.74,16.17,20.47,4.26),48,1,1,34);
for(let j=0;j<=24;j++){
  const u=-14.86+2.604*j;
  box(u-.123,u+.123,16.08,20.49,4.23,7.28,j%2?marble:ivory);
  if(j<24){
    const a=u+.142,d=u+2.461;
    quad(front(a,d,16.66,17.97,4.32),steel);
    box(a,d,17.97,18.076,4.266,4.62,alabaster);
    box(u+1.259,u+1.34,16.18,20.48,4.255,4.365,steel);
    if(j%3===0)lit(front(a+.16,d-.16,20.12,20.203,4.29),'lobby');
  }
}
for(let j=0;j<2;j++){
  const u=-12.88+j*33.57,P=rect(u,u+21.6,-8.54,-3.04);
  prism(b,P,20.94,21.674,grey,{roofHex:silver});
  solid(P,21.674,20.94);
  for(let s=0;s<8;s++){
    const a=u+.467+s*2.623;
    box(a,a+2.26,21.654,21.823,-8.24,-3.41,steel);
    for(let f=0;f<9;f++){
      const v=-8.07+.527*f;
      flat(b,rect(a+.09,a+2.17,v,v+.309),21.839,iron);
    }
  }
}
for(let j=0;j<6;j++){
  const u=-49.88+4.05*j;
  box(u,u+3.49,21.123,21.231,-8.6,1.89,steel);
  flat(b,rect(u+.136,u+3.36,-8.38,1.61),21.245,0x6589a3);
  for(let t=0;t<4;t++)box(u,u+3.49,21.231,21.305,-7.3+t*2.42,-7.21+t*2.42,silver);
}
parapet(b,rect(-52.98,-23.19,-10.22,5.379),21.13,.385,marble);

// The rear follows the hill. Deep slots, loading shutters, precast
// panels and a ventilated plant room step up to the roof.
for(const [a,d,V,n] of [[-52.92,-15.07,-10.22,10],[-15,47.69,-10.28,17]]){
  const pitch=(d-a)/n;
  for(let j=0;j<n;j++){
    const u=a+pitch*j;
    if(j%5!==2){
      const y=11.85+.134*(j%3);
      glass(back(u+.56,u+pitch-.39,y,y+2.13,V-.065),2,1,2*j,30);
      box(u+.473,u+pitch-.326,y-.112,y+.031,V-.314,V-.026,ash);
    }
    quad(back(u,u+.038,5.4,20.4,V-.026),grey);
    if(j%3===0)box(u-.071,u+.089,.58,20.64,V-.346,V-.027,steel);
  }
}
for(let j=0;j<3;j++){
  const a=-12.03+j*5.1;
  box(a,a+4.66,3.46,10.15,-10.474,-10.25,iron);
  for(let k=0;k<17;k++){
    const y=4.17+.343*k;
    quad(back(a+.24,a+4.42,y,y+.254,-10.491),grey);
  }
  box(a-.06,a+4.76,10.11,10.46,-12.11,-10.26,steel);
}
solid(rect(-12.1,2.94,-12.11,-10.28),10.46,10.11);
for(let i=0;i<8;i++){
  const v=-9.46+i*2.37;
  const f=wallFrame([47.75,v],[47.75,v+2.27]);
  const {at}=f;
  glass([at(2.2,3.95,.06),at(0,3.95,.06),at(0,13.99,.06),at(2.2,13.99,.06)],2,3,i*4,30);
  rib(b,f,-.021,.097,3.26,14.06,.035,.327,i%2?silver:steel);
}

// The exposed base of the gallery can be more than one storey
// high in the coarser terrain. Vent grilles and band courses continue
// below the public floor so the wall does not end in a blank box.
for(let j=0;j<10;j++){
  const a=17.6+2.941*j;
  box(a,a+2.34,-4.16,-1.11,10.922,11.057,steel);
  for(let t=0;t<11;t++){
    const y=-3.96+t*.252;
    quad(front(a+.13,a+2.21,y,y+.153,11.072),slate);
  }
  box(a-.081,a+2.42,-1.12,-.987,10.91,11.17,ash);
}
for(let i=0;i<8;i++){
  const v=-9.24+i*2.37;
  const f=wallFrame([47.75,v],[47.75,v+1.88]);
  rib(b,f,-.097,1.964,3.511,3.812,.038,.32,ash);
  for(let k=0;k<9;k++){
    const y=-5.34+.99*k;
    quad([[47.777,y,v+2.16],[47.777,y,v],[47.777,y+.028,v],[47.777,y+.028,v+2.16]],iron);
  }
}

// Each projecting sun blade has a dark underside and a bright leading
// edge. Split each course at the gallery corner and at the entrance.
for(const [a,d,v,y,n] of [[-14.941,1.895,entry,5.72,11],[16.92,47.57,10.94,-.11,21]]){
  const h=14.32;
  screen(front(a,d,y,h,v+.051),0,n);
  for(let i=0;i<=n;i++){
    const u=a+(d-a)*i/n;
    box(u-.032,u+.032,y,h,v+.039,v+.172,i%5===0?iron:silver);
  }
  const strips=n===11?16:27;
  for(let j=0;j<strips;j++){
    const k=y+.22+(h-y-.29)*j/strips;
    const q=v+.357+(j%4===0?.188:0);
    const A=[a,k,v+.127],D=[d,k,v+.127],C=[d,k-.093,q],B=[a,k-.093,q];
    quad([B,C,D,A],j%4?steel:silver);
    quad([A,D,C,B].map(([u,h,z])=>[u,h-.04,z]),iron);
    quad(front(a,d,k-.133,k-.093,q),j%4?iron:silver);
  }
  box(a,d,y-.29,y+.015,v+.014,v+.256,steel);
}
viewWalls.push([-14.94,1.896,entry,entry+.545,5.41,14.32],[16.92,47.58,10.94,11.48,-.41,14.32]);

// Tapered and tilted glass enclosure in front of the gallery. The
// survey bends back on the right, so use the footprint's actual corners
// for the ribs. A round cone would cut across the avenue on the left.
const lantern=[[1.96,7.65],[1.98,8.59],[2.37,10.07],[7.49,14.89],[13.3,16.68],
  [17.07,16.42],[18.43,15.67],[18.85,14.74],[18.45,13.76],[16.91,11.75],[16.9,10.97]];
const splits=[];
for(let j=0;j<lantern.length-1;j++){
  const [a,v]=lantern[j],[d,w]=lantern[j+1],n=Math.ceil(Math.hypot(d-a,w-v)/1.46);
  for(let i=0;i<n;i++)splits.push([a+(d-a)*i/n,v+(w-v)*i/n]);
}
splits.push(lantern.at(-1));
// Reserve a separate strip above the high slot for the lantern.
// A reflected tree line bends round the return. Colour stretches in
// the same direction as the ribs, with the two landings visible at dusk.
const panes=splits.length-1;
for(let x=0;x<336;x++)for(let y=0;y<56;y++){
  const u=x/336*panes,t=y/55,tile=Math.floor(u),a=u-tile;
  const k=4*((90-y)*512+164+x);
  const w=(x+.57*y+Math.sin(.45*u)*12)*.052;
  const trees=.29+.057*Math.sin(w*3)+.16*Math.cos(1.3*w)+.055*Math.sin(x*.67);
  const belt=tile===12||tile===13||tile===18;
  const fin=a<.067||a>.953;
  const reflection=t<trees?[32,53,61]:t<.5+.06*Math.cos(w)?[45,83,107]:[59,107,139];
  const tint=belt?[119,147,165]:reflection;
  const shade=17*Math.cos(tile*.76)+9*Math.sin(w*3.7)+24*t+42*(Math.cos(w*2.77)>.958);
  const floor=y%19;
  const glow=fin||belt||floor<2?.034:floor===16?.94:.1+.29*(Math.cos(u*.68)>.06);
  for(let i=0;i<3;i++){
    day.data[k+i]=Math.min(253,Math.max(12,Math.round((fin?103:tint[i])+shade)));
    night.data[k+i]=Math.round(glow*(tile%7===1?[226,197,138]:[121,175,215])[i]);
  }
}
function reflector(P,j,p,q){
  const u=(164.5+335*j/panes)/512,U=(164.5+335*(j+1)/panes)/512;
  const lo=(90.5-p*55)/512,hi=(90.5-q*55)/512;
  if(!b.pushQuad(BUCKET.WATER,...P,0xffffff))throw Error('Invalid lantern bay');
  facade.uv.push(u,lo,U,lo,U,hi,u,hi);
}
const frame=([u,v],t,r=0)=>[
  u+(11.88-u)*.221*t+r*(u-10.66)*.12,
  .6+t*(12.43+.119*(10.85-u)),
  v+(4.52-v)*.227*t+r*(v-6.31)*.112
];
const base=[...lantern,[16.9,7.14],[2.1,7.14]];
prism(b,base,skirt,.61,granite);
solid(base,14.11);
for(let j=0;j<splits.length;j++){
  const a=splits[j],d=splits[j+1];
  beam(frame(a,0,.077),frame(a,1,.077),.042,j%3?silver:steel);
  if(!d)break;
  for(let i=0;i<8;i++){
    const y=i/8,h=(i+1)/8;
    const P=(p,q,r)=>[frame(a,p,r),frame(d,p,r),frame(d,q,r),frame(a,q,r)];
    reflector(P(y,h,0),j,y,h);
    quad(P(y,y+.008,.081),i%2?silver:iron);
    quad(P(h-.004,h,.08),steel);
    if(i===2||i===5)quad(P(y+.022,y+.026,.097),ash);
  }
  beam(frame(a,1,.077),frame(d,1,.077),.072,silver);
  const ridge=[11.14,14.53,7.618];
  const A=frame(a,1),D=frame(d,1);
  b.pushTri(0,A,D,ridge,steel);
  if(j%2===0)beam(A,ridge,.038,silver);
}
// Inside the bend, the faceted back of the lantern is visible only
// through the small gap between the last rib and the upper gallery.
const flank=splits.at(-1);
for(let j=0;j<8;j++){
  const a=j/8,h=(j+1)/8;
  const p=frame(flank,a),q=frame(flank,h);
  const P=[17.09,p[1],7.41],Q=[17.09,q[1],7.41];
  glass([p,P,Q,q],2,1,31,23+j);
  beam(p,P,.04,steel);
}

// Doors with a frosted band at waist height and independent transoms.
// The canopy stays high enough for a full-length view down the stair.
const glazing=entrance({left:36,top:36,leaves:6,slot:3,glow:.83});
for(let i=0;i<3;i++){
  const u=door+(i-1)*3.29;
  for(const d of [-1,1]){
    const a=u+.738*d,k=u+.189*d,t=u+1.497*d;
    glazing(front(a-.687,a+.687,step+.09,4.19,entry+.048),2*i+(d>0?1:0));
    box(a-.695,a+.695,step,step+.132,entry+.01,entry+.106,steel);
    box(a-.697,a+.697,step+1.051,step+1.156,entry+.028,entry+.113,silver);
    box(k-.035,k+.035,step+.536,3.03,entry+.183,entry+.256,ivory);
    for(const y of [step+.624,2.92])box(k-.047,k+.047,y,y+.074,entry+.033,entry+.219,steel);
    box(t-.051,t+.051,step-.08,4.78,entry+.013,entry+.223,steel);
  }
  lit(front(u-1.42,u+1.42,4.246,4.72,entry+.042),'lobby');
  box(u-.246,u+.246,4.11,4.292,entry+.037,entry+.304,slate);
}
for(const [a,d] of [[-14.914,-11.672],[-1.832,1.89]]){
  glass(front(a,d,.22,4.73,entry+.043),3,1,a< -4?41:44,31);
  for(let j=0;j<=3;j++){
    const u=a+(d-a)*j/3;
    box(u-.045,u+.045,.94,4.88,entry+.038,entry+.137,steel);
  }
}
// Clear the overhead door sensor and recessed lights, including
// the automatic lift when the camera shortens beneath the canopy.
viewWalls.push([-14.92,1.89,entry,entry+.26,.6,4.91],
  [-14.92,1.89,entry,entry+.347,4.11,4.91],[-15,1.88,7.47,11.986,4.87-.1,5.415]);
block(-15.01,1.88,7.47,11.91,4.909,5.394,marble);
box(-14.98,1.86,5.329,5.415,11.91,11.985,silver);
for(let j=0;j<14;j++){
  const u=-14.83+1.191*j;
  flat(b,rect(u,u+1.149,7.81,11.79),4.892,j%2?oak:bronze,{up:false});
  if(j%2===0)lit([[u+.21,4.87,11.41],[u+.21,4.87,8.14],[u+.282,4.87,8.14],[u+.282,4.87,11.41]],'warm');
}
for(const u of [-13.96,.436]){
  const P=ellipse(u,11.26,.216,.216,16);
  prism(b,P,-1.34,4.94,silver);
  solid(P,4.94);
  prism(b,ellipse(u,11.26,.324,.324,16),.54,1.473,grey);
}
for(const [u,d] of [[-14.82,-11.94],[-1.46,1.64]]){
  box(u,d,4.714,4.938,entry+.08,entry+.34,iron);
  lit(front(u+.05,d-.05,4.75,4.806,entry+.349),'warm');
}

// The avenue is lower than the entrance by very different amounts on
// the three terrain meshes. Keep the same stone and slope for each
// flight. The lowest treads end below the valley on every mesh, so the
// ground can meet any flight without leaving a vertical curb.
const left=-15.43,right=1.93,start=20.01,run=.359,rise=.177,steps=13,landing=1.49;
const length=run*steps,drop=rise*steps,stride=length+landing;
function platform(Q,y,dx=0,dz=0){
  const [a,d]=toWorld(dx,dz,ry);
  plat.push({pts:projected(Q),slope:[y,d,0,a]});
}
function paving(P,y,c=granite){
  const Q=outward(P);
  prism(b,Q,skirt,y,grey,{roofHex:c});
  platform(Q,y);
}
paving(rect(left,right,7.39,start),step,0xbfc2be);
for(let j=0;j<11;j++){
  const v=7.79+j*1.074;
  flat(b,rect(left,right,v,v+.032),step+.013,grey);
  for(let i=0;i<8;i++){
    const u=left+.82+2.172*i+(j%2)*1.086;
    flat(b,rect(u,u+.025,v,v+1.047),step+.013,grey);
  }
}
for(const [i,u] of [-10.04,door,-3.46].entries()){
  flat(b,rect(u-1.415,u+1.415,7.81,9.02),step+.024,slate);
  for(let j=0;j<9;j++){
    const t=7.93+.122*j;
    flat(b,rect(u-1.29,u+1.29,t,t+.04),step+.038,i===1?steel:grey);
  }
}
for(let j=0;j<4;j++){
  const t=door-.16+j*.09;
  flat(b,rect(t,t+.054,9.4,start),step+.037,0xe3b649);
}
const markers=(p,v,h)=>{
  for(let j=0;j<30;j++){
    const u=left+.37+.567*j;
    flat(b,rect(u,u+.281,v,v+.164),h+.031,p?0xe1b554:alabaster);
  }
};
for(let f=0;f<4;f++){
  const v=start+f*stride,h=step-drop*f;
  const grade=-rise/run;
  platform(rect(left,right,v,v+length),h-grade*v,0,grade);
  if(f<3)paving(rect(left,right,v+length,v+stride),h-drop,0xb9bdb9);
  markers(f===0,v-.296,h);
  for(let i=0;i<steps;i++){
    const z=v+i*run,Y=h-i*rise;
    box(left,right,skirt,Y,z,z+run,i%2?0xb4b6b3:0xbabcb8);
    const t=z+run;
    quad(front(left,right,Y-.071,Y,t+.012),ash);
    flat(b,rect(left,right,t-.061,t-.026),Y+.012,grey);
    if(i%3===0){
      lit(front(left,left+.379,Y-.124,Y-.086,t+.017),'warm');
      lit(front(right-.379,right,Y-.124,Y-.086,t+.017),'warm');
    }
  }
  for(const u of [left-.259,right+.259]){
    const pts=rect(u-.254,u+.254,v,v+length);
    const y=z=>h+.216+grade*(z-v);
    prism(b,pts,skirt,(x,z)=>y(z),ash);
    quad([...pts].reverse().map(([x,z])=>[x,y(z),z]),marble);
    // Independent low sections below the rail leave the centre clear
    // even where the hillside buries half a flight.
    for(let j=0;j<4;j++){
      const z=v+length*j/4;
      box(u-.032,u+.032,y(z)-.03,y(z)+.865,z-.034,z+.034,steel);
      coll.push({pts:rect(u-.25,u+.25,z,z+length/4),h:y(z)+.91});
    }
    for(const k of [.36,.846]){
      beam([u,y(v)+k,v],[u,y(v+length)+k,v+length],.046,k>.7?silver:iron);
      if(f<3)beam([u,y(v+length)+k,v+length],[u,y(v+length)+k,v+stride],.046,k>.7?silver:iron);
    }
    if(f<3){
      const z=v+length;
      const P=rect(u-.254,u+.254,z,v+stride);
      prism(b,P,skirt,y(z),grey,{roofHex:marble});
      box(u-.037,u+.037,y(z),y(z)+.872,z-.04,z+.04,steel);
      coll.push({pts:P,h:y(z)+.91});
    }
  }
}

// A flight of low terraces wraps the basement corner. A planted
// bed and the return to the tower are separated by a kerb.
paving(rect(-24.79,left,5.245,start),step,0xbfc2be);
const grade=.464;
const westToe=-47.08;
const westSlope=rect(westToe,-24.79,5.25,start);
const atWest=u=>step+grade*(u+24.79);
prism(b,westSlope,skirt,atWest,ash);
quad([...westSlope].reverse().map(([u,v])=>[u,atWest(u),v]),granite);
platform(westSlope,step+24.79*grade,grade);
for(let j=0;j<46;j++){
  const u=westToe+j*.486;
  quad([[u,atWest(u)+.019,start],[u+.033,atWest(u+.033)+.019,start],
    [u+.033,atWest(u+.033)+.019,5.38],[u,atWest(u)+.019,5.38]],grey);
}
for(let j=0;j<5;j++){
  const a=left-5.27,v=start+4.49*j,h=step+.354-j*1.72;
  const P=rect(a,left-.513,v,v+4.49);
  prism(b,P,skirt+.065,h,grey,{roofHex:0x5f713e});
  parapet(b,P,h,.138,ash);
  coll.push({pts:P,h:h+.28});
  if(j%2===0){
    addZelkovaTree(b,{x:a+2.21,y:h-.026,z:v+2.1,seed:131+j,scale:1.09-.046*j,detail:'low'});
    coll.push({pts:ellipse(a+2.21,v+2.1,.227,.227,8),h:h+7.38});
  }
  for(let t=0;t<6;t++)addBlob(b,{x:a+.57+(t%3)*1.51,z:v+.65+Math.floor(t/3)*3.08,y:h+.172,
    rx:.86,ry:.477,rz:.645,hex:t%2?0x628147:0x798e51,sub:0,seed:51+2*t+j});
}

// The promenade bends round the glass lantern to the sculpture lawn.
// A sloping side meets the hillside in the same way as the stair.
paving([[right,7.44],[17.02,7.44],[17.02,10.82],[21.77,10.82],[21.77,start],[right,start]],step,0xbfafa2);
const from=21.77,to=39.72,eastGrade=.398,turn=start+(to-from)*eastGrade/.487;
function apron(P,y,dx,dz){
  const Q=outward(P),height=(u,v)=>y+dx*u+dz*v;
  prism(b,Q,skirt,height,ash);
  const points=[...Q].reverse().map(([a,d])=>[a,height(a,d),d]);
  for(let j=1;j<points.length-1;j++)b.pushTri(0,points[0],points[j],points[j+1],granite);
  platform(Q,y,dx,dz);
}
// The two planes share a diagonal. Close the outer return from the
// last planter to the ground, with no vertical wall across the path.
const gardenSide=left-5.27,westEnd=start+22.82;
const join=start+(-24.79-westToe)*grade/.513;
apron([[westToe,start],[-24.79,start],[westToe,join]],step+24.79*grade,grade,0);
apron([[-24.79,start],[gardenSide,start],[gardenSide,westEnd],[westToe,westEnd],[westToe,join]],step+start*.513,0,-.513);
apron([[from,10.82],[to,10.82],[to,turn],[from,start]],step+from*eastGrade,-eastGrade,0);
apron([[right,start],[from,start],[to,turn],[16.39,35.74],[right,35.74]],step+start*.487,0,-.487);
for(let i=0;i<18;i++){
  const u=right+.41+i*1.065;
  flat(b,rect(u,u+.035,11.17,start-.03),step+.014,grey);
}

// The stairs overlook two curved planting beds on the east side.
// Keep the terrace between the gallery glazing and the beds wide
// enough to approach every entrance without crossing a handrail.
const beds=[
  [[5.06,21.48],[7.29,21.12],[8.91,21.31],[9.57,21.82],[9.62,24.48],
    [8.1,24.29],[6.6,24.42],[5.01,24.86],[4.87,22.36]],
  [[5.01,24.86],[6.6,24.42],[8.1,24.29],[9.62,24.48],[9.84,27.27],
    [9.53,28.83],[7.33,29.76],[6.06,29.63],[5.31,28.47]],
];
for(const [i,p] of beds.entries()){
  const P=outward(p),y=i?.242:1.016;
  prism(b,P,skirt,y,granite,{roofHex:0x697848});
  parapet(b,P,y,.119,ash,{t:.132,copeHex:marble});
  coll.push({pts:P,h:y+.29});
  const u=i?7.55:6.62,v=i?26.74:22.72;
  addZelkovaTree(b,{x:u,z:v,y:y-.047,scale:i?1.17:.954,seed:472+i,detail:'low'});
  coll.push({pts:ellipse(u,v,.36,.36,8),h:y+7.53});
  for(let k=0;k<11;k++){
    const q=k*Math.PI*2/11;
    addBlob(b,{x:7.32+Math.cos(q)*1.63,z:v+Math.sin(q)*(i?1.83:1.047),
      y:y+.154,rx:.592,ry:.31+.098*Math.cos(k*3),rz:.51,
      hex:[0x697e40,0x95924e,0x547548,0x727c44][k%4],sub:0,seed:128+k+i*21});
  }
}
// Follow the bend of the glass with a pair of narrow stone inlays.
// Stop at the return, away from the line of the gallery windows.
for(const r of [.48,.647]){
  const offset=([u,v],a)=>[u+(u-10.44)*.105*a,step+.029,v+(v-6.18)*.105*a];
  for(let i=1;i<lantern.length-1;i++){
    const a=lantern[i],d=lantern[i+1];
    quad([offset(a,r),offset(d,r),offset(d,r+.066),offset(a,r+.066)].reverse(),iron);
  }
}
// Break the broad stone approach into staggered courses. Avoid
// repeated coplanar cover on the meeting edges of the two slopes.
for(let j=1;j<=13;j++){
  const v=5.61+j*1.014;
  flat(b,rect(-24.72,left-.05,v,v+.029),step+.018,grey);
  const a=westToe,d=-24.813;
  quad([[a,atWest(a)+.013,v],[a,atWest(a)+.013,v+.031],
    [d,atWest(d)+.013,v+.031],[d,atWest(d)+.013,v]],grey);
}
for(let j=0;j<10;j++){
  const a=-24.46+j*.925;
  flat(b,rect(a,a+.031,10.12,start-.13),step+.014,grey);
}
for(let i=1;i<=38;i++){
  const a=from+i*.453,d=a+.038;
  const h=u=>step-eastGrade*(u-from)+.023;
  quad([[a,h(a),11.16],[a,h(a),start],[d,h(d),start],[d,h(d),11.16]],grey);
}
for(let i=0;i<18;i++){
  const v=start+.362+i*.74,t=v+.035;
  const h=v=>step-.487*(v-start)+.018;
  quad([[right,h(v),v],[right,h(t),t],[from,h(t),t],[from,h(v),v]],grey);
}

// A low relief of the lantern, tower and portal keeps the silhouette
// legible on the approach from the provincial government complex.
const far=[
  farBox(-38.06,-2.425,29.82,15.59,skirt,21.37-skirt,'#dbd9d4',ry),
  farBox(-56.39,-2.28,7.14,5.86,skirt,18.82-skirt,'#778c98',ry),
  farBox(-19.07,-.23,8.03,20.15,skirt,top-skirt,'#557c93',ry),
  farBox(.98,-1.315,32.03,17.93,skirt,deck-skirt,'#526d7a',ry),
  farBox(32.37,.33,30.75,21.22,skirt,deck-skirt,'#627b8b',ry),
  farBox(10.48,12.18,14.33,7.41,.06,12.12,'#628699',ry,-.221),
  farBox(16.36,-2.95,62.79,14.51,deck,5.23,'#a3a9aa',ry),
  farBox(16.71,-1.18,63.79,19.78,20.47,.65,'#e3e2de',ry),
  farBox(25.14,6.01,80.32,3.36,14.27,1.89,'#eeeae4',ry),
  farBox(64.095,6.01,2.49,3.36,skirt,14.27-skirt,'#e7e6df',ry),
];
await writeOffice({id:'gyeongnam-art-museum',name,title:'Gyeongnam Art Museum',gu:'경남 창원시 의창구',
  x,z,ry,deck,top,dem:64.86,groundOffset:[...toWorld(door,entry,ry),0],
  plan,coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),
  radius:82,treeRadius:25.17,treeOffset:toWorld(-6.75,21.53,ry),excludeYards:true,preserveYardRows:true,
  ...facade,glassShadow:true,shareVertices:true,
  notes:'Original model and window maps by scripts/gen-gyeongnam-art-museum.mjs. OpenStreetMap contributors (ODbL), way 472051909. Heights, screen details, stone relief and landscaping estimated. See audit/regional-landmarks/gyeongnam-art-museum.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-46.21,-2.73,15.56,'서쪽'],[-27.81,-1.93,15.87,'승강기'],
  [-5.61,-2.1,14.67,'전시실'],[15.4,1.29,18.81,'유리벽'],[36.78,1.41,17.91,'동쪽'],
  [55.6,6.16,13.36,'문틀'],[-32.41,13.41,15.65,'경사로'],
  [36.83,39.95,2.98,'남쪽 숲길'],[54.48,27.42,3.42,'동관 앞길'],
  [65.45,28.23,5.14,'동관 모퉁이'],[67.12,16.85,5.65,'동관 보도'],
  [66.4,-5.77,5.91,'동쪽 보도'],[66.26,-15.85,3.08,'북측 보도'],[54.17,-9.6,2.91,'북측 모퉁이'],
]);
