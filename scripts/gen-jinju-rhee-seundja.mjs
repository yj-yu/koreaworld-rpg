// Rhee Seund Ja Jinju Museum of Art. OpenStreetMap contributors (ODbL),
// way 991630225 includes the ramps. The gallery is much narrower. The
// raised walk goes around three sides and returns through the pilotis.
// Details, section and levels estimated from the VisitKorea photographs.
import {addBox,addStrut,addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {outward,rect,ellipse,prism,flat,inset,wallFrame,rib,farBox,letters,lathe} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';

const id='jinju-rhee-seundja',name='진주시립이성자미술관';
const x=102797,z=265250,ry=.381,entry=1.032,deck=4.182,top=10.842,skirt=-3.154;
const skin=civicGlass({seed:991630225,base:[16,88,83],occupancy:.31,rough:.302,metal:.145});
const {b,paint,lit,setPixel,entrance}=skin;
const {grade,plane,plat,project}=civicGrade(b,ry);
const {max,min,round,floor,PI,cos,sin}=Math;
const rand=mulberry32(991630225);
const ivory=0xeae8e1,white=0xf3f4ef,silver=0xbac1c3,aluminium=0x99a3a5;
const stone=0xc4c0b8,mortar=0x928e88,slate=0x646867,ink=0x353b40;
const dark=0x292e2d,charcoal=0x383a37,bronze=0x6e5446,wood=0x8c6450;
const coll=[],viewColl=[],viewWalls=[],far=[];
const box=(...args)=>addBox(b,...args);
const rod=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(p,c)=>b.pushQuad(0,...p,c);
const floorQuad=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const side=(v,w,y,h,u)=>[[u,y,w],[u,y,v],[u,h,v],[u,h,w]];
const face=({at},a,d,y,h,e)=>[at(d,y,e),at(a,y,e),at(a,h,e),at(d,h,e)];
function solid(pts,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(pts),h,...(low===undefined?{}:{low})});
}
const block=(a,d,v,w,h,low)=>solid(rect(a,d,v,w),h,low);
function mass(a,d,v,w,y,h,c){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,'#'+c.toString(16),ry));
}
// Include the projecting stair and the paved apron, while keeping the
// small riverside shelter starting at z=49.4 and the streets beyond.
const plan=project([[-15.673,-9.867],[-9.58,-24.67],[-5.658,-28.069],[10.987,-28.069],
  [19.879,-30.07],[29.462,-30.07],[29.462,38.266],[-11.348,38.266],
  [-11.348,47.911],[-15.673,47.911]]);

// Pairs of day and night swatches occupy disjoint rectangles in the
// shared glazing atlas. A few shaded rooms open onto the brighter court.
function patch(u,v,n,m,sample){
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const [rgb,night=[0,0,0]]=sample(i,j);
    setPixel(u+i,v+j,rgb,night);
  }
  return (P,cols=1,rows=1)=>paint(P,u,u+round((n-1)*cols),v,v+round((m-1)*rows));
}
const ashlar=patch(0,36,270,96,(i,j)=>{
  const t=i%18,k=j%24,r=floor(i/18),s=floor(j/24);
  const f=(r*37+s*11)%8+2*cos(t*.74)+3*cos((i+j)*1.79);
  const l=f-(t===0?18:0)-(k===0?23:0)+(k===1?5:0);
  return [[220+l,217+l,211+l]];
});
const metalRoof=patch(278,36,224,192,(i,j)=>{
  const s=i%8===0?-49:i%8===1?5:0,g=(floor(i/8)*11)%5+s-(j%48===0?18:0);
  return [[225+g,228+g,227+g]];
});
const boards=patch(0,142,260,144,(i,j)=>{
  const end=(i+27*floor(j/6))%65;
  const f=j%6===0||end===0?-32:(floor(j/6)*19%12)+3*cos(.23*i+j);
  return [[102+f,77+f,65+f]];
});
const turquoise=patch(278,238,224,138,(i,j)=>{
  const u=i/224,t=j/138,d=i%28;
  const fold=sin(17*u-1.5*t)+.56*cos(29*u+2*t);
  const sky=(1-t)*26+8*fold+11*(d<5);
  const dark=d===0||d===27||j===69||j===70;
  const tree=(t>.56+.26*sin(u*9)+.12*fold);
  const q=dark?.19:(d<5?.6:1)*(t<.18?.52:t<.24?1:t<.77?.71:.39);
  const light=(i>105?[174,176,138]:[120,169,169]).map(c=>c*q);
  return [dark?[44,80,83]:[21+.45*sky,97+sky-16*tree,95+sky-28*tree],light];
});
const leaf=entrance({left:0,top:298,leaves:4,slot:2,glow:.92});
const screen=entrance({left:132,top:298,leaves:4,slot:4,glow:.49});
const gallery=entrance({left:3,top:453,leaves:4,slot:5,glow:.77});
const seam=patch(0,344,242,54,(i,j)=>{
  const l=j%6===0?12:24+cos(.38*i)*2+(floor(j/6)*23)%7;
  return [[l+6,l+5,l+4]];
});

// Grazing light reveals the cut-out letters and stone joints at dusk.
const frieze=patch(271,390,234,96,(i,j)=>{
  const groove=i%26===0||j%24===0;
  const r=Math.hypot((i%78-39)/1.42,j*.67);
  const a=(groove?.52:1)*(1-min(1,r/64))**1.6;
  const k=(groove?-22:0)+floor(i/26)%6+cos(.27*i-.861*j)*1.94;
  return [[220+k,217+k,211+k],[116*a,106*a,95*a]];
});
const tread=patch(3,413,186,28,(i,j)=>{
  const d=min(i,185-i),strip=j>=24;
  const l=(1-min(d/57,1))**1.49;
  const k=strip?213:165+sin(.3*i)*4+cos(.5*j);
  const g=strip?.44:1;
  return [[k+4,k+1,k-4],[5+g*(14+l*65),6+g*(13+l*51),7+g*(12+l*39)]];
});

// Set the upright joints back from the silver roof edges. The two
// thin strips on the long gallery are windows, not expansion joints.
const west=-11.704,east=10.961,heel=-5.319,rear=-19.572;
const garden=-2.806,end=34.158,corner=-.149,office=6.413;
const head=-4.503,returnZ=-1.657,fold=1.782;
const crown=10.567,base=4.564;
const outline=[[west,fold],[heel,-11.326],[heel,rear],[east,rear],[east,returnZ],
  [office,returnZ],[office,head],[corner,head],[garden,fold],[garden,end],[west,end]];
// Include the curtain wall caps as the camera rises past the door.
solid(inset(outline,.211),top,base-.185);
function cladding(f,start,last){
  const n=max(1,round((last-start)/14));
  for(let i=0;i<n;i++){
    const a=start+(last-start)*i/n,d=a+(last-start)/n;
    ashlar(face(f,a,d,base,crown,0),min(15,round((d-a)/1.037))/15);
  }
}
function galleryDoor(f,a,d){
  const y=deck+.022,h=deck+2.491,w=(d-a)/4;
  for(let j=0;j<4;j++){
    const s=a+w*j;
    gallery(face(f,s,s+w,y,h,.184),j);
    rib(b,f,s-.037,s+.037,y,h,.107,.245,silver);
    if(j===1||j===2){
      const u=j===1?s+w-.115:s+.115;
      rib(b,f,u-.023,u+.024,y+.691,y+1.235,.175,.306,aluminium);
    }
  }
  rib(b,f,d-.036,d+.034,y,h,.097,.249,silver);
  rib(b,f,a,d,h,h+.215,-.029,.294,slate);
  lit(face(f,a+.374,d-.362,h+.064,h+.132,.301),'warm');
  for(const t of [y+.067,y+.943])rib(b,f,a,d,t-.024,t+.026,.151,.225,aluminium);
  block(east,east+.323,rear+a-.045,rear+d+.041,h+.218,deck);
}
function curtain(f,a,d,n,onWalk){
  const w=(d-a)/n;
  const sill=onWalk?deck+2.491:base;
  if(onWalk)galleryDoor(f,a,d);
  turquoise(face(f,a,d,sill,crown,.013),min(n,8)/8);
  for(const y of onWalk?[base+2.718,crown-.073]:[base+.09,base+2.276,base+2.718,crown-.073]){
    rib(b,f,a,d,y-.041,y+.037,-.021,.113,silver,{ends:false});
  }
  for(let i=0;i<=n;i++){
    const u=a+w*i;
    rib(b,f,u-.036,u+.037,sill+.011,crown-.028,-.042,.149,i===0||i===n?aluminium:silver);
    for(const y of onWalk?[base+2.718]:[base+2.275,base+2.718]){
      if(i%2===0)rib(b,f,u-.074,u+.076,y-.062,y+.065,.131,.202,aluminium);
    }
  }
}
outline.forEach((p,i)=>{
  const q=outline[(i+1)%outline.length],f=wallFrame(p,q),w=f.L;
  const openings={
    2:[[2.108,5.294,3],[10.549,11.331,1]],
    3:[[3.223,7.679,4]],
    5:[[0,w,3]],6:[[0,w,6]],7:[[0,w,6]],
    8:[[9.638,10.473,1],[23.682,24.514,1]],
    10:[[4.507,5.21,1],[23.673,25.114,2]],
  };
  let a=0;
  for(const [s,t,n] of openings[i]||[]){
    if(s<a||s>=t||t>w)throw Error('Opening exceeds wall '+i);
    if(s>a)cladding(f,a,s);
    curtain(f,s,t,n,i===3);
    a=t;
  }
  if(i===8){
    frieze(face(f,a,w,base,crown,0));
    for(const k of [1,3,5]){
      const t=a+(w-a)*k/6;
      rib(b,f,t-.139,t+.14,crown-.214,crown-.077,.026,.351,aluminium);
      lit([f.at(t+.113,crown-.221,.113),f.at(t-.113,crown-.221,.113),
        f.at(t-.113,crown-.221,.325),f.at(t+.113,crown-.221,.325)],'warm');
    }
  }else if(w>a)cladding(f,a,w);
  rib(b,f,0,w,crown,top,-.177,.112,aluminium,{ends:false});
  rib(b,f,0,w,crown-.068,crown-.005,-.069,.067,slate,{ends:false});
  rib(b,f,0,w,base-.148,base,-.083,.127,ivory,{ends:false});
  for(let j=1;j<w/5.1;j++){
    const s=w*j/Math.ceil(w/5.1);
    if(i===5||i===6||i===7||i===8&&s>20)continue;
    rib(b,f,s-.118,s+.119,crown-.731,crown-.576,-.022,.144,silver);
    lit(face(f,s-.075,s+.076,crown-.699,crown-.611,.151),'warm');
  }
});
letters(b,name,{x:garden+.086,z:30.003,y:9.28,h:.567,weight:.126,depth:.092,
  dir:[0,-1],track:.116,hex:0x2a383f});
// Flashing around the stepped north end and the chamfer above the hall.
const roofY=top-.061;
for(const [a,d,v,w] of [[west,garden,fold,end],[heel,east,rear,-11.326],
    [office,east,head,returnZ]]){
  metalRoof(floorQuad(a,d,v,w,roofY));
}
// Follow the visible fold in the roof rather than extending the wall
// to the river walk's corner. The walkway widens towards the north.
const bend=west+(heel-west)*(fold-head)/(fold+11.326);
metalRoof([[bend,roofY,head],[east,roofY,head],[east,roofY,-11.326],[heel,roofY,-11.326]]);
metalRoof([[west,roofY,fold],[garden,roofY,fold],[corner,roofY,head],[bend,roofY,head]]);
// An unbroken strip of light runs along the soffit of the glass hinge.
flat(b,outline,base-.164,ivory,{up:false});
for(let i=5;i<=7;i++){
  const f=wallFrame(outline[i],outline[i+1]);
  lit(face(f,.128,f.L-.128,base-.125,base-.079,.133),'warm');
}
mass(west,garden,fold,end,skirt,top,ivory);
far.push(farBox(-4.377,-4.52,8.073,14.471,skirt,top-skirt,'#eae8e1',ry,-.396));
mass(heel,east,rear,head,deck,top,ivory);
mass(office,east,head,returnZ,skirt,top,stone);
mass(garden,office,head-.292,head+.196,base,crown,0x428284);
mass(garden-.228,garden+.098,head,fold,base,crown,0x437f7f);

// The void under the gallery is a public route. Leave both ends open
// between the two ground floor walls and stop the ceiling at the stair.
const left=[[west,fold],[heel,-11.326],[heel,rear],[corner,rear],
  [corner,head],[garden,fold],[garden,end],[west,end]];
const right=rect(office,east,rear,returnZ);
for(const P of [left,right]){
  solid(P,base);
  prism(b,P,skirt,base-.139,stone,{top:false});
}
mass(heel,corner,rear,fold,skirt,base,stone);
const soffit=base-.186;
for(const [i,P] of [left,right].entries()){
  P.forEach((p,j)=>{
    const f=wallFrame(p,P[(j+1)%P.length]);
    rib(b,f,0,f.L,entry-.928,entry+.299,-.008,.039,mortar,{ends:false});
    if(i===0&&j>=3&&j<=4||i===1&&j===3)return;
    rib(b,f,0,f.L,deck-1.576,deck-.948,-.016,.067,ink,{ends:false});
    rib(b,f,0,f.L,deck-.919,base-.164,-.009,.154,white,{ends:false});
    for(let k=1;k<f.L/1.414;k++){
      const a=k*1.414;
      quad(face(f,a-.022,a+.019,entry+.313,deck-1.615,.012),mortar);
    }
  });
}
function shop(f,a,d,open){
  const y=entry+.028,h=soffit-.021,t=y+2.455;
  // A wall at the glass alone would allow the camera to enter the
  // mullions and the lamp over each door, especially at the slant.
  function projection(s,t,depth,low,high){
    const P=[[s,0],[t,0],[t,depth],[s,depth]].map(([x,e])=>{
      const [u,,v]=f.at(x,0,e);
      return [u,v];
    });
    solid(P,high,low);
  }
  projection(a-.032,d+.032,.163,entry,h);
  if(open){
    projection((a+d)/2-.176,(a+d)/2+.176,.253,y+.624,y+1.218);
    // Allow for the last upward shift of the boom under a lintel.
    projection(a-.208,d+.218,.568,t-.024,t+.405);
  }
  const n=4;
  for(let i=0;i<n;i++){
    const u=a+(d-a)*i/n,q=u+(d-a)/n;
    (open?leaf:screen)(face(f,u,q,y,t,.056),i);
    turquoise(face(f,u,q,t,h,.041),1/8,.194);
    for(const s of i===0?[u,q]:[q])rib(b,f,s-.027,s+.027,y,h,.031,.132,aluminium);
    if(open&&(i===1||i===2)){
      const k=i===1?q-.142:u+.142;
      rib(b,f,k-.023,k+.025,y+.637,y+1.198,.122,.252,silver);
      for(const v of [y+.68,y+1.159])rib(b,f,k-.022,k+.021,v-.016,v+.017,.055,.157,silver);
    }
  }
  for(const v of [y+.063,y+.945,t,h-.093]){
    rib(b,f,a,d,v-.035,v+.043,.029,.155,v>t?ink:silver);
  }
  if(open){
    rib(b,f,a-.101,d+.109,t+.112,t+.316,.047,.452,charcoal);
    lit(face(f,a+.074,d-.082,t+.173,t+.264,.458),'warm');
  }
}
shop(wallFrame([corner,head],[garden,fold]),.052,6.721,true);
shop(wallFrame([garden,fold],[garden,end]),.066,4.835,false);
const long=wallFrame([corner,rear],[corner,head]);
shop(long,1.184,5.762,false);
shop(long,5.973,10.712,true);
shop(long,10.89,long.L-.383,false);
const short=wallFrame([office,returnZ],[office,rear]);
shop(short,4.109,9.583,false);
for(const [a,d] of [[.148,3.942],[9.749,short.L-.179]]){
  quad(face(short,a,d,entry+.039,soffit,.043),ivory);
  rib(b,short,a,d,entry-.041,entry+.153,.028,.086,slate);
}
for(let j=0;j<2;j++){
  const u=office-.089,v=-13.829-j*1.084;
  box(u-.079,u+.061,entry+.011,entry+2.345,v-.527,v+.523,slate);
  lit(side(v-.427,v+.438,entry+.963,entry+2.181,u-.087).reverse(),'shade');
  box(u-.171,u-.041,entry+.828,entry+1.018,v-.477,v-.413,silver);
}
for(const u of [1.017,5.371]){
  for(const v of [-5.333,-9.727,-14.073,-18.421]){
    const r=.203;
    lathe(b,u,v,[[r+.043,entry-.086],[r+.043,entry+.193],[r,entry+.222],
      [r,soffit+.059]],[aluminium,silver,white],{sides:14});
    solid(ellipse(u,v,r+.025,r+.025,16),soffit+.031);
  }
}
// Round downlights between the white columns. Bring the diffuser
// back into the bezel so its edge is hidden from shallow angles.
function downlight(u,v,warm){
  const y=soffit-.042,r=.103;
  lathe(b,u,v,[[r,y],[.11,y-.026],[.135,y-.026],[.143,y-.018],[.143,soffit+.008]],
    [bronze,silver,aluminium,dark],{sides:12});
  const rim=i=>[u+r*cos(i*PI/6),y,v+r*sin(i*PI/6)];
  for(let i=0;i<12;i+=2){
    lit([[u,y,v],rim(i),rim(i+1),rim(i+2)],warm?'warm':'white');
  }
}
// Narrow planks run towards the stairs, across the ceiling slats.
// Keep the pools on the timber directly under their lamps. Crop
// the outer bays so the boards stay the same width at the walls.
function timber(warm){
  const top=warm?406:459;
  patch(200,top,64,48,(i,j)=>{
    const line=i%4===0,strip=floor(i/4);
    const joint=(j+strip*13)%48===0;
    const tint=(strip*17)%11+3*cos(.17*j+strip)+2*sin(i+1.4*j);
    const tone=tint-(line?31:joint?14:0);
    const g=(line?.34:1)*max(0,1-((i-31.5)/30)**2-((j-23.5)/22)**2)**2;
    const light=warm?[8+82*g,6+51*g,6+30*g]:[8+54*g,6+48*g,6+42*g];
    return [[85+tone,61+tone,49+tone],light];
  });
  return (a,d,v,w)=>{
    const crop=d-a<1.2?16:0;
    paint(floorQuad(a,d,v,w,entry+.013),200+crop,263-crop,top,top+47);
  };
}
const coolFloor=timber(false),warmFloor=timber(true);
const spans=[corner,1.017,3.194,5.371,office];
for(let i=0;i<5;i++){
  const v=rear+(head-rear)*i/5,w=rear+(head-rear)*(i+1)/5;
  for(let j=0;j<3;j++){
    const a=v+(w-v)*j/3,d=v+(w-v)*(j+1)/3;
    seam(floorQuad(corner,office,a,d,soffit).reverse());
  }
  for(let j=0;j<spans.length-1;j++){
    const a=spans[j],d=spans[j+1];
    downlight((a+d)/2,(v+w)/2,i%2===1);
    (i%2?warmFloor:coolFloor)(a,d,v,w);
  }
}
// Trace the lowest lamp, including its bezel, when the camera tilts up.
viewWalls.push([corner,office,rear,head,soffit-.187,base+.074]);

// Raised riverside walk. The outer rail on the west side returns along
// the stone coping rather than crossing the public stairs.
function rail(p,q,y,h=y,sections=1){
  const f=wallFrame(p,q),n=Math.ceil(f.L/1.716);
  const pt=(s,v)=>f.at(f.L*s,y+(h-y)*s+v);
  for(let j=0;j<=n;j++){
    const [u,t,v]=pt((j+.046)/(n+.092),0);
    box(u-.034,u+.034,t-.053,t+1.061,v-.035,v+.036,aluminium);
  }
  for(const k of [.216,.464,.717,1.038])rod(pt(0,k),pt(1,k),k>1?.042:.023,k>1?white:silver);
  for(let j=0;j<sections;j++){
    const a=j/sections,d=(j+1)/sections;
    const outline=[[a,-.067],[d,-.067],[d,.067],[a,.067]]
      .map(([s,b])=>{const [u,,v]=f.at(f.L*s,0,b);return [u,v]});
    solid(outline,max(pt(a,0)[1],pt(d,0)[1])+1.092);
  }
}
// The gallery projects over a recessed dark grille. A narrow maintenance
// rail follows this ledge. It remains part of the wall at walking height.
for(const [p,q] of [[[garden,6.889],[garden,end]],[[garden,end],[west,end]]]){
  const f=wallFrame(p,q);
  rib(b,f,.018,f.L-.019,deck-1.632,deck-.994,-.024,.236,charcoal);
  rib(b,f,.025,f.L-.029,deck-.977,deck-.621,.035,.421,ivory);
  for(let i=.09;i<f.L-.1;i+=.217){
    quad(face(f,i,i+.072,deck-1.601,deck-1.035,.246),slate);
  }
  for(let j=0;j<3;j++){
    const y=deck-.434+j*.251;
    rod(f.at(.057,y,.347),f.at(f.L-.067,y,.347),.022,aluminium);
  }
  for(let u=.192;u<f.L;u+=1.512){
    const [x,y,z]=f.at(u,deck-.643,.347);
    box(x-.03,x+.03,y,y+.782,z-.03,z+.03,aluminium);
  }
  const [a,,v]=f.at(.018,deck,.442),[d,,w]=f.at(f.L-.019,deck,.442);
  block(min(a,d)-.027,max(a,d)+.034,min(v,w)-.033,max(v,w)+.032,deck+.188,deck-1.673);
}
function walk(P){
  prism(b,P,skirt,deck-.967,stone,{top:false});
  prism(b,P,deck-.967,deck,ivory,{top:false});
  flat(b,P,deck,bronze);
  plane(P,deck);
}
const bank=-15.254,lip=38.276,back=-27.713,flank=20.107,turn=-9.77,outer=15.553;
const rearStep=-19.769,rise=.175,run=.313,count=18,landing=rearStep-count*run;
const westWalk=[[bank,-9.628],[-9.225,-24.276],[heel,-24.276],[heel,-11.326],
  [west,fold],[west,lip],[bank,lip]];
const eastWalk=[[east,-24.524],[flank,-24.524],[flank,turn],[east,turn]];
const northWalk=[[heel,back],[east,back],[east,rear],[office,rear],[office,landing],
  [corner,landing],[corner,rear],[heel,rear]];
for(const p of [westWalk,eastWalk,northWalk])walk(p);
// On the upper circuit we add low, inward-facing lights for play
// at night. The trim and lens sit inside the existing rail profile.
const coping=patch(134,454,58,19,(i,j)=>{
  const r=1-Math.abs(i-28.5)/28.5;
  const g=r*r*(1-j/27);
  const k=94+min(i,57-i,4)*6+sin(.61*i+.344*j)*5;
  return [[k+13,k+8,k],[5+127*g,5+87*g,6+46*g]];
});
function guides(p,q){
  const f=wallFrame(q,p),n=Math.ceil(f.L/1.716);
  for(let j=1;j<n;j+=2){
    const s=f.L*(j+.046)/(n+.092);
    rib(b,f,s-.118,s+.118,deck+.056,deck+.18,.011,.056,slate);
    lit(face(f,s-.087,s+.087,deck+.087,deck+.143,.064),'warm');
    const at=(t,r)=>f.at(s+t,deck+.025,r);
    coping([at(.681,.097),at(-.681,.097),at(-.681,.009),at(.681,.009)]);
  }
}
for(const [p,q] of [
  [[bank,lip],[bank,-9.628]],[[bank,-9.628],[-9.225,-24.276]],
  [[-9.225,-24.276],[heel,-24.276]],[[heel,-24.276],[heel,back]],
  [[heel,back],[east,back]],[[east,back],[east,-24.524]],
  [[east,-24.524],[flank,-24.524]],[[flank,-24.524],[flank,turn]],
  [[west,lip],[west,end]],[[east,turn],[outer,turn]],
]){
  // Only the short return against the gallery faces the wall.
  rail(p,q,deck);
  if(p[0]!==west)guides(p,q);
}
// The gallery folds towards the river between the two ends.
// Cut the planks at each change of direction on either side.
function elevated(v,w,left,right){
  const width=z=>right(z)-left(z)-.218;
  const cols=Math.ceil(max(width(v),width(w))/5.2);
  const rows=Math.ceil((w-v)/3.456);
  function at(i,j){
    const z=v+(w-v)*i/rows;
    return [left(z)+.105+width(z)*j/cols,deck+.014,z];
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    boards([at(i+1,j),at(i+1,j+1),at(i,j+1),at(i,j)]);
  }
}
const riverEdge=v=>v>=-9.628?bank:bank+(-9.628-v)*(-9.225-bank)/(24.276-9.628);
const galleryEdge=v=>v<=-11.326?heel:v>=fold?west:heel+(west-heel)*(v+11.326)/(fold+11.326);
const breaks=[-24.276+.113,-11.326,-9.628,fold,lip-.124];
for(let j=1;j<breaks.length;j++){
  elevated(breaks[j-1],breaks[j],riverEdge,galleryEdge);
}
for(const [a,d,v,w] of [[east,flank,-24.524,turn],[heel,east,back,landing],
    [heel,corner,landing,rear],[office,east,landing,rear]]){
  elevated(v+.113,w-.124,()=>a,()=>d);
}
for(const u of [corner+.068,office-.072]){
  rail([u,rear],[u,landing],deck);
}
// At the far end of the gallery the through route climbs to the same
// landing as the ramp. The nosings and game steps use the same pitch.
for(let i=0;i<count;i++){
  const y=entry+rise*i,h=y+rise,v=rearStep-i*run;
  quad(front(corner,office,y,h,v),slate);
  grade(corner,office,v-run,v,h,i%3?stone:0xbab9b3);
  tread(floorQuad(corner,office,v-run,v,h+.013));
  for(const u of [corner+.383,office-.368]){
    if(i%3===1)lit(front(u-.157,u+.158,y+.068,h-.046,v+.013),'warm');
  }
}
for(const u of [corner+.079,office-.081]){
  const s=u<2?1:-1;
  for(let j=0;j<5;j++){
    const v=rearStep-.114-j*1.353;
    const h=entry+.149+(rearStep-v)*rise/run;
    rod([u,h-.124,v],[u,h+.922,v],.042,aluminium);
  }
  rod([u+s*.022,entry+1.096,rearStep],[u+s*.022,deck+.94,landing],.061,silver);
  for(let j=0;j<5;j++){
    const v=rearStep-.498-j*1.108,w=v-.849;
    const a=entry+.377+(rearStep-v)*rise/run,h=a+rise*(v-w)/run;
    const p=u+s*.094;
    const lamp=[[p,a,v],[p,h,w],[p,h+.052,w],[p,a+.052,v]];
    lit(s===1?lamp:lamp.reverse(),'warm');
  }
}
// A longer stair along the river descends in the opposite direction.
for(let i=0;i<23;i++){
  const h=deck-.176*i,w=lip+.31*i;
  grade(bank,west,w,w+.31,h,stone);
  quad(front(bank,west,h-.176,h,w+.31),slate);
  tread(floorQuad(bank,west,w,w+.31,h+.013));
  // Close the triangle from the sloping stringer to the tread nose.
  for(const u of [bank,west]){
    const p=[[u,h,w],[u,h-.176,w+.31],[u,h,w+.31]];
    b.pushTri(0,...(u===bank?p:p.reverse()),mortar);
  }
}
for(const u of [bank,west]){
  rail([u,lip],[u,lip+7.13],deck,.134,6);
  for(const [v,w,y,h] of [[lip,lip+7.13,deck,.134],[lip+7.13,47.615,.134,-.791]]){
    const q=[[u,skirt,v],[u,skirt,w],[u,h,w],[u,y,v]];
    quad(u===bank?q:q.reverse(),mortar);
  }
}
grade(bank,west,lip+7.13,47.615,[.134,.134,-.791,-.791],stone);

// Approach from the plaza. Leave a clear strip between the retaining
// walls and the planted edge of the courtyard.
const foot=19.642,courtEnd=23.362,outerEnd=37.843;
grade(outer,flank,turn,foot,[deck,deck,entry,entry],bronze);
grade(outer,flank,foot,courtEnd,entry,stone);
for(const u of [outer,flank]){
  const side=u===outer?1:-1;
  rail([u,turn],[u,foot],deck,entry,10);
  const p=[[u,skirt,turn],[u,skirt,foot],[u,entry,foot],[u,deck,turn]];
  quad(side>0?p:p.reverse(),ivory);
  for(const s of [1,-1])rod([u+s*.071,deck+.022,turn],[u+s*.071,entry+.022,foot],.114,ivory);
  for(let i=0;i<8;i++){
    const v=turn+1.534+i*3.654,y=deck+(entry-deck)*(v-turn)/(foot-turn);
    const p=side*.121+u;
    box(p-.081,p+.084,y+.059,y+.313,v-.224,v+.226,slate);
    const panel=[[p,y+.11,v+.136],[p,y+.11,v-.136],[p,y+.252,v-.136],[p,y+.252,v+.136]];
    const light=panel.map(([u,h,z])=>[u+.093*side,h,z]);
    lit(side>0?light:light.reverse(),'warm');
  }
}
for(let i=0;i<9;i++){
  const t0=i/9,t1=(i+1)/9;
  const y=deck+(entry-deck)*t0+.012,h=deck+(entry-deck)*t1+.012;
  const v=turn+(foot-turn)*t0,w=turn+(foot-turn)*t1;
  boards([[outer+.113,h,w],[flank-.116,h,w],[flank-.116,y,v],[outer+.113,y,v]]);
}
grade(corner,office,rearStep,head,entry,bronze);
grade(garden,outer,head,courtEnd,entry,bronze);
grade(east,outer,turn,head,entry,bronze);
grade(garden,flank,courtEnd,outerEnd,[entry,entry,-.684,-.684],stone);
const tail=entry-(entry+.684)*(end-courtEnd)/(outerEnd-courtEnd);
grade(west,garden,end,outerEnd,[tail,tail,-.684,-.684],stone);
// The slabs meet the same grade on either side of the ramp toe.
// Flare the edge into the lawn so that the slab has no open underside.
const edge=29.112,border=-1.062,heelY=.523;
grade(flank,edge,-24.524,turn,[.212,border,border,heelY],stone);
grade(flank,edge,turn,foot,[heelY,border,border,entry],stone);
grade(flank,edge,foot,courtEnd,[entry,border,border,entry],stone);
grade(flank,edge,courtEnd,outerEnd,[entry,border,border,-.684],stone);
grade(flank,edge,-29.731,-24.524,[border,border,border,.212],stone);
quad([[flank,skirt,-29.731],[flank,skirt,-24.524],[flank,.212,-24.524],[flank,border,-29.731]],mortar);
quad(floorQuad(corner,office,rearStep,rear,entry+.013),dark);
for(const [a,d,v,w,n] of [[garden,outer,head,courtEnd,8],[east,outer,turn,head,2]]){
  for(let i=0;i<n;i++){
    const p=v+(w-v)*i/n,q=v+(w-v)*(i+1)/n;
    for(let j=0;j<2;j++){
      const u=a+(d-a)*j/2;
      boards(floorQuad(u,u+(d-a)/2,p,q,entry+.013));
    }
  }
}
for(let i=0;i<8;i++){
  const v=head+1.463+i*3.371;
  quad(floorQuad(garden,outer,v,v+.146,entry+.022),silver);
  if(i>1&&i<6)quad(floorQuad(garden,garden+1.881,v+.149,v+.364,entry+.024),0xdcb262);
}
for(let j=0;j<8;j++){
  const u=garden+1.104+j*2.991;
  quad([[u,-.659,outerEnd],[u+.237,-.659,outerEnd],[u+.237,entry+.025,courtEnd],
    [u,entry+.025,courtEnd]],slate);
}
mass(outer,flank,turn,foot,skirt,2.595,stone);
mass(east,flank,-24.524,turn,skirt,deck,ivory);
mass(bank,west,-9.628,lip,skirt,deck,stone);
mass(heel,east,back,rear,skirt,deck,ivory);

// The dry deck stops at the tree beds. A break on the pilotis axis
// connects the striped stone plaza with the covered timber floor.
function bed(a,d,v,w){
  const y=entry+.234;
  box(a,d,entry-.131,y,v,w,stone);
  quad(floorQuad(a+.114,d-.116,v+.109,w-.111,y+.012),0x789547);
  block(a,d,v,w,y);
}
const green=[0x3d7046,0x4d7a46,0x588f43,0x729739,0x8bac4b];
function elm(u,v,n,h){
  const y=entry+h,w=(n<3?.944:.687)+rand()*.184;
  rod([u,entry+.112,v],[u-.125,y+.049,v+.121],.117,bronze);
  block(u-.148,u+.148,v-.148,v+.148,y+.916);
  for(let j=0;j<6;j++){
    const t=2*PI*j/5+.721*n,r=j===5?.1:(1.09+rand()*.483)*w;
    const p=[u+r*cos(t),y+(j===5?1.351:rand()*.924),v+r*sin(t)];
    rod([u-.078,y-1.332+rand()*.646,v+.059],p,.054,wood);
    addBlob(b,{x:p[0],y:p[1]+.052,z:p[2],rx:1.104*w,ry:.912*w,rz:1.028*w,
      sub:1,hex:green[(j+3*n)%5],seed:792+j+7*n,jit:.24});
    for(const s of [-1,1]){
      const a=t+s*.985,q=[p[0]+w*.781*cos(a),p[1]+.238+rand()*.481,p[2]+w*.721*sin(a)];
      rod([p[0]-.21*cos(t),p[1]-.374,p[2]-.22*sin(t)],q,.027,bronze);
      addBlob(b,{x:q[0],y:q[1]+.028,z:q[2],rx:.711*w,ry:.538*w,rz:.649*w,
        sub:0,hex:green[2+floor(3*rand())],seed:13*n+2*j+s+155});
    }
  }
  viewWalls.push([u-2.256*w,u+2.275*w,v-2.261*w,v+2.206*w,y-.846*w,y+2.136*w]);
}
function hedge(u,v,n){
  addBlob(b,{x:u,y:entry+.49,z:v,rx:.436+rand()*.231,ry:.351+rand()*.17,
    rz:.452+rand()*.166,sub:0,hex:green[n%4],seed:8831+n});
}
bed(-2.719,1.166,21.156,23.241);
bed(5.224,14.824,21.153,23.231);
bed(13.249,14.813,-.788,20.848);
for(const [i,[u,v,h]] of [[-.832,22.24,3.804],[6.927,22.148,3.517],
  [11.434,22.336,3.724],[14.072,16.585,3.072],[14.085,10.813,3.296],
  [14.019,5.629,2.985],[14.015,1.124,3.182]].entries())elm(u,v,i,h);
for(let j=0;j<16;j++)hedge(14.114+rand()*.234,1.226+j*1.195,j);
for(let j=0;j<4;j++)hedge(-2.128+j*.864,22.404,25+j);
for(let j=0;j<7;j++)hedge(6.244+j*1.222,22.691,32+j);
for(const u of [-.711,7.19,10.619]){
  const v=20.923,y=entry+.463;
  for(const i of [-1,1]){
    const x=u+i*.739;
    box(x-.068,x+.069,entry-.083,y,v-.238,v+.193,ink);
    box(x-.056,x+.058,y-.202,y+.375,v+.112,v+.216,ink);
  }
  for(let i=0;i<4;i++){
    const z=v-.329+i*.143;
    box(u-1.06,u+1.06,y-.057,y+.014,z,z+.119,wood);
    if(i<2)box(u-1.057,u+1.057,y+.154+i*.146,y+.279+i*.146,v+.09,v+.138,wood);
  }
  block(u-1.063,u+1.061,v-.333,v+.217,y+.476);
  lit(front(u-.748,u+.749,y-.129,y-.082,v+.242),'warm');
}
// Slim steel marker and a backlit entrance panel. Keep clear of the
// middle path and leave tree trunks outside the walking corridor.
box(12.536,13.111,entry-.174,entry+1.703,22.994,23.217,silver);
lit(front(12.589,13.062,entry+.719,entry+1.503,23.229),'frost');
for(let j=0;j<4;j++){
  const h=entry+1.369-j*.104;
  quad(front(12.661,13.013-j*.034,h,h+.033,23.243),ink);
}
block(12.49,13.15,22.939,23.267,entry+1.71);

await writeOffice({id,name,title:'Rhee Seund Ja Jinju Museum of Art',gu:'경남 진주시',
  x,z,ry,top,deck:entry,dem:21.15,groundOffset:[0,0,0],plan,coll,plat,viewColl,viewWalls,
  treeRadius:14.293,treeOffset:[0,0],excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),far,radius:53,...skin,packColors:true,shareVertices:true,repeatedPixels:true,glassShadow:true,
  notes:'Glazed corner galleries, open pilotis, court, ramp and elevated walk generated by scripts/gen-jinju-rhee-seundja.mjs. OpenStreetMap contributors (ODbL), way 991630225. Section and cladding estimated. See audit/regional-landmarks/jinju-rhee-seundja.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-5.761,12.234,13.851,'전시동'],[-8.623,28.243,11.392,'남측'],
  [11.905,12.745,13.247,'마당'],[15.695,-3.239,9.755,'경사로'],
  [-5.818,-16.275,13.698,'서측'],[11.025,-17.566,14.27,'북측']
]);
