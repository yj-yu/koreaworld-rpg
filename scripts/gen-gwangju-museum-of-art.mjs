// Gwangju Museum of Art, Jungoe Park. The main galleries and the
// children's block meet along a common return.
// OpenStreetMap contributors (ODbL), ways 105686368 and 468964142.
// Levels, screen spacing and cantilevers estimated from the exterior.
import {addBox,addStrut,addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {outward,rect,ellipse,prism,flat,wallFrame,rib,farBox,letters,lathe} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';

const id='gwangju-museum-of-art',name='광주시립미술관',x=-8146,z=264448,ry=-.063184;
const entry=2.738,upper=entry+10.916,gallery=entry+18.946,top=entry+21.426;
const skirt=-3.74,children=1.692;
const skin=civicGlass({seed:105686368,base:[24,77,100],occupancy:.24,rough:.321,metal:.122});
const {b,paint,lit,setPixel,entrance}=skin;
const {grade,plane,plat,project}=civicGrade(b,ry);
const {min,max,round,floor,sin,cos,PI,ceil}=Math;
const rand=mulberry32(468964142);
const cream=0xd8c6a4,ivory=0xe8e1cf,stone=0xc9c5b7,mortar=0xa4a398;
const white=0xedece8,slate=0x686d71,steel=0x7c858b,silver=0xb3c1c9;
const ink=0x323c43,black=0x202b34,blue=0x386787,honey=0xe79721;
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
// Stop before the separate low building east of the stair. The far end
// of the raised children's wing sits well north of the main court.
const plan=project([[-21.192,45.215],[-21.192,-38.374],[-14.631,-38.374],
  [-14.631,-84.491],[-.456,-84.491],[-.456,-90.543],[5.027,-90.543],
  [5.027,-99.218],[20.494,-99.218],[20.494,-94.401],[44.534,-94.401],
  [44.534,-69.542],[41.485,-69.542],[41.485,-58.362],[25.767,-58.362],[25.767,-44.372],[35.764,-44.372],[35.764,-23.571],[25.767,-23.571],
  [25.767,43.187],[3.469,43.187],[3.469,65.168],[-11.216,65.168],[-11.216,45.215]]);
const south=(u,d,v)=>wallFrame([d,v],[u,v]);
const east=(v,w,u)=>wallFrame([u,v],[u,w]);
const west=(v,w,u)=>wallFrame([u,w],[u,v]);
const north=(u,d,v)=>wallFrame([u,v],[d,v]);
function post(u,v,y,h,r){
  lathe(b,u,v,[[r+.026,y-.056],[r+.026,y+.173],[r,y+.179],[r,h+.063]],white,{sides:16});
  solid(ellipse(u,v,r+.031,r+.031,16),h);
}
function roof(u,d,v,w,y){
  const rows=ceil((w-v)/12);
  for(let i=0;i<rows;i++){
    const p=v+(w-v)*i/rows;
    deck(floorQuad(u,d,p,p+(w-v)/rows,y));
  }
  for(const z of [v,w])box(u-.058,d+.058,y+.002,y+.207,z-.082,z+.082,stone);
  for(const x of [u,d])box(x-.082,x+.082,y+.003,y+.213,v+.084,w-.084,stone);
}

// Reserve the top strip for the shared lamps. A colour sample always
// has a second, independently painted value for its evening light.
const used=new Set();
function dot(x,y,rgb,glow=[0,0,0]){
  const k=x+512*y;
  if(used.has(k))throw Error('Overlapping museum texture at '+[x,y]);
  used.add(k);setPixel(x,y,rgb,glow);
}
function sample(x,y,w,h,fn){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,...fn(i,j));
  return (P,u=1,v=1)=>paint(P,x+1,x+round((w-2)*u),y+1,y+round((h-2)*v));
}
const panel=sample(0,36,250,128,(i,j)=>{
  const x=i%25,y=j%16,u=floor(i/25),v=floor(j/16);
  const a=8*rand()-4+((u*19+v*11)%9)-5*sin(.29*j+.31*i);
  const g=a-(x===0?19:0)-(y===0?18:0)+(y===1?6:0)-4*max(0,cos(i*.49))**3;
  return [[218+g,196+g,154+.96*g]];
});
const deck=sample(261,36,244,96,(i,j)=>{
  const r=(j%16===0?-27:0)+(i%16===0?-26:0)+(i%16===1?4:0)+floor(i/16)%5;
  return [[162+r,166+r,163+r]];
});
const slat=sample(261,140,186,49,(i,j)=>{
  const k=(j%4===0?31:7)+i%21;
  return [[25+k,29+k,32+k]];
});

// Behind the blue glass at the west end, light diagonal screens meet
// in a broad V. Their reflection breaks over each mullion and floor.
const veil=sample(0,176,245,211,(i,j)=>{
  const u=i/244,t=j/210,d=i%61;
  const strip=Math.abs(u-.5)<.347*max(0,1-1.71*t);
  const seam=t<.591&&Math.abs(Math.abs(u-.5)-.347*(1-1.71*t))<.016;
  const band=d<3||j%30<2,l=5*sin(.042*i+j*.007)+7*cos(.38*i)+15*(d<15);
  const shine=seam?-69:strip?86:0;
  const light=band||seam?4:(strip?34:16)+9*(j<89);
  return [band?[81,125,152]:[33+shine+l,95+.83*shine+l-9*t,145+.13*shine+l-34*t],
    [light,light*1.38,light*1.88]];
});
function hallLight(left,slot){
  return sample(left,201,122,183,(i,j)=>{
    const a=i/122,t=j/183,p=i%20,q=j%30;
    const seam=p<2||q<2||j===181||i>119;
    const reflection=19*sin(a*6+slot)+5*cos(t*17+a*3)+26*(p<6)+6*cos(a*41);
    const spill=(.731+.22*(q<7)+.163*(p<6))*(j<28?.71:j>96?.843:1);
    const baffle=p<7&&((floor(i/20)*3+slot)%6<2);
    const warm=baffle||floor(i/40)%2===0,b=spill*(baffle?.43:1);
    return [seam?[41,61,69]:[30+reflection,75+reflection,85+reflection],
      seam?[4,8,13]:(warm?[159,136,102]:[136,165,177]).map(v=>b*v)];
  });
}
const lobby=hallLight(252,1),foyer=hallLight(382,5);
const doors=slot=>entrance({left:slot*128,top:396,leaves:4,slot,glow:.87,sample:dot});
const mainDoor=doors(0),childDoor=doors(2);

// Leave the middle strip for a single reflection over the whole drum.
// The light from the hall is dimmer at the sides and below the handrail.
const leaves=14,step=8;
for(let i=-2;i<=leaves*step+2;i++)for(let j=0;j<33;j++){
  const a=PI*(i/(leaves*step)-.5),t=j/32;
  const beam=sin(4*a+.96*t),horizon=.633-.104*cos(2*a);
  const reflection=18*cos(2*a+.65)+29*(beam>.81)+11*(beam>.66);
  const sky=43*(1-t)+reflection-22*(t>horizon)+7*(t>.881);
  const shade=.33+.67*cos(a)**2;
  const level=t>.861?.249:t>.642?.421:t>.247?.846:t>.12?1.043:.395;
  const glow=shade*level*(Math.abs(sin(3*a-.235))<.123?.38:1);
  dot(131+i,396+j,[55+sky,87+sky,107+sky],[217*glow,197*glow,157*glow]);
}
const coping=sample(1,441,192,45,(i,j)=>{
  const l=13*cos(.517*i)+7*sin(i*.038+j*.1)-(i%32===0?48:0)-(j>39?24:0);
  const lamp=.13+.67*(1-min(1,min(i,191-i)/41))**1.7;
  return [[179+l,177+l,166+l],[99*lamp,83*lamp,62*lamp]];
});
const wallWash=sample(201,441,298,68,(i,j)=>{
  const g=(i%27===0||j%17===0?-21:0)+4*sin(.47*i+.29*j);
  const beam=max(0,1-Math.hypot((i%99-50)/55,j/73))**1.5;
  return [[221+g,205+g,172+g],[122*beam,94*beam,58*beam]];
});

function finish(f,y,h,style=panel,span=15,e=.019,first=0,last=f.L){
  const n=ceil((last-first)/span);
  for(let i=0;i<n;i++){
    const p=first+(last-first)*i/n,q=first+(last-first)*(i+1)/n;
    style(face(f,p,q,y,h,e),min(1,(q-p)/span));
  }
}
function stoneWing(u,d,v,w,y,h,{faces='sewn',cap=true,low,base=false}={}){
  const P=rect(u,d,v,w);
  prism(b,P,y,h,cream,{bottom:base});
  block(u,d,v,w,h,low);
  const sides={s:south(u,d,w),e:east(v,w,d),w:west(v,w,u),n:north(u,d,v)};
  for(const k of faces)finish(sides[k],y,h);
  if(cap)roof(u,d,v,w,h+.024);
  mass(u,d,v,w,y,h,cream);
  return sides;
}
function lightwell(f,u,d,y,h){
  lit(face(f,u,d,y,h,.047),'shade');
  const edge=(a,c,l,r)=>rib(b,f,a,c,l,r,.035,.127,silver);
  for(const x of [u,d])edge(x-.046,x+.049,y-.086,h+.074);
  for(const t of [y,h])edge(u+.051,d-.048,t-.042,t+.042);
  if(h-y>3)edge(u+.051,d-.048,(y+h)*.5-.046,(y+h)*.5+.046);
}
function curtain(f,y,h,n,r,style=lobby){
  const spans=ceil(n/6);
  for(let i=0;i<spans;i++){
    const a=i*f.L/spans,d=(i+1)*f.L/spans;
    style(face(f,a,d,y,h,.026));
  }
  for(let i=0;i<=n;i++){
    const a=i*f.L/n;
    rib(b,f,a-.058,a+.058,y,h,-.019,.113,steel);
  }
  for(let i=0;i<=r;i++){
    const t=y+(h-y)*i/r;
    rib(b,f,0,f.L,t-.051,t+.063,-.011,.141,silver);
  }
}

// The stone screen is pushed back at the garden corner. A short side
// terrace continues round the return under the high exhibition room.
const W=-19.913,A=-11.958,D=19.89,H=38.244,rear=-37.36;
const porch=30.224,corner=12.347,stepBack=4.237;
const frontRoom=stoneWing(A,D,stepBack,H,upper,gallery,{faces:'sew',base:true,low:upper-.104});
lightwell(frontRoom.s,25.34,26.52,entry+12.834,entry+16.999);
lightwell(frontRoom.s,8.636,10.263,entry+13.452,entry+15.095);
lightwell(frontRoom.e,26.247,28.554,upper+.322,upper+1.487);
lightwell(frontRoom.e,28.811,31.129,upper+.322,upper+1.487);
wallWash(face(frontRoom.e,9.316,24.082,gallery-3.056,gallery-.048,.031));
letters(b,name,{x:D+.097,y:gallery-1.502,z:20.901,h:.971,weight:.116,
  dir:[0,-1],depth:.138,track:.176,hex:0x352c28});
for(let i=0;i<3;i++){
  const v=11.091+4.919*i;
  box(D-.032,D+.271,gallery-.103,gallery+.039,v-.172,v+.172,slate);
  lit(side(v-.116,v+.116,gallery-.075,gallery+.015,D+.278),'warm');
}
const porchCeiling=upper-.061;
prism(b,rect(A+.056,D-.054,stepBack+.036,H-.035),porchCeiling,upper+.029,mortar,{bottom:true});
for(const u of [-9.973,-6.026,-2.079,1.868,5.815,9.762,13.709,17.656]){
  for(const v of [31.73,35.932]){
    lit(floorQuad(u-.146,u+.146,v-.134,v+.134,porchCeiling-.019).reverse(),'warm');
  }
}
for(const u of [-7.84,12.386,19.396])post(u,37.596,entry,upper,.419);
for(const v of [30.861,23.146,14.935,6.725])post(19.389,v,entry,upper,.362);
const glassBox=(u,d,v,w,y,h)=>{
  box(u,d,y,h,v,w,black);block(u-.153,d+.154,v-.155,w+.151,h);
  mass(u,d,v,w,y,h,0x375463);
};
glassBox(A+.053,corner,stepBack-.08,porch,skirt,upper-.031);
curtain(south(A+.063,corner,porch),entry+.057,upper-.097,12,3);
curtain(east(stepBack+.035,porch,corner),entry+.065,upper-.085,12,3,foyer);
const balcony=entry+4.892;
box(12.235,19.024,balcony-.313,balcony,stepBack-.025,30.076,slate);
block(12.229,19.161,stepBack,30.182,balcony+1.293,balcony-.349);
function rail(f,y){
  const n=ceil(f.L/1.77);
  for(let i=0;i<=n;i++){
    const t=f.L*i/n;
    rib(b,f,t-.031,t+.031,y-.061,y+1.047,-.056,.056,steel);
  }
  for(const t of [.167,.426,.665,.891,1.055])
    rod(f.at(0,y+t),f.at(f.L,y+t),t>1?.046:.016,silver);
}
rail(east(stepBack+.074,30.015,18.914),balcony);
rail(south(12.47,18.882,29.988),balcony);
const tower=stoneWing(A+.011,D-.072,-12.026,stepBack,skirt,gallery+1.784,{faces:'en'});
lightwell(tower.e,9.566,11.214,entry+.915,gallery-1.076);
lightwell(tower.e,14.604,16.096,gallery-2.691,gallery-.284);
const clerestory=stoneWing(A+.029,9.434,rear,-12.081,skirt,gallery-.388,{faces:'en'});
curtain(east(-23.081,-12.173,9.471),entry+6.042,gallery-1.144,6,3);
// At the east lawn, a second low recess opens below the windows. Its
// shaded glass and the pair of columns are visible from the terrace.
const garden=1.939,under=entry+3.196,low=-41.472,high=-27.238,innerWall=15.459;
const eastWing=stoneWing(9.439,D,-48.719,-21.921,under,entry+12.611,
  {faces:'sen',base:true,low:under-.057});
for(const [v,w]of [[-48.72,low],[high,-21.919]]){
  const e=stoneWing(9.452,D-.028,v,w,skirt,under-.014,{faces:'sen',cap:false});
  slots(e.e,.419,e.e.L-.362,under-1.119,under-.717,4);
}
glassBox(9.465,innerWall,low-.013,high+.018,skirt,under-.023);
curtain(east(low+.029,high-.038,innerWall),garden+.036,under-.09,8,2,foyer);
for(const v of [-34.193,-32.647])post(19.264,v,garden,under,.191);
for(const v of [-39.248,-37.087,-34.926,-32.765,-30.604,-28.443])
  lit(floorQuad(17.418,17.705,v-.162,v+.162,under-.029).reverse(),'warm');
grade(innerWall+.024,22.638,low-.039,high+.039,garden,stone);
grade(22.638,35.461,low-.039,high+.039,[garden,.183,.183,garden],stone);
for(const [v,w,p,q]of [[low-2.753,low-.039,.367,garden],[high+.039,high+3.127,garden,.367]]){
  grade(D-.071,22.638,v,w,[p,p,q,q],stone);
  grade(22.638,35.461,v,w,[p,.183,.183,q],stone);
  if(w>high){
    quad(front(D-.071,22.638,skirt,q,w),mortar);
    quad([[22.638,skirt,w],[35.461,skirt,w],[35.461,.183,w],[22.638,q,w]],mortar);
  }
}
// The grass rises through the end of the ramp. Stop the slate
// inlays on the exposed paving and follow its fall at both edges.
const gardenLevel=u=>garden-max(0,u-22.638)*(garden-.183)/12.823;
for(let j=0;j<8;j++){
  const u=16.353+j*1.309;
  for(const s of [-1,1]){
    const z=-35.691+s*.193;
    const slab=floorQuad(u-.152,u+.153,z-.143,z+.148,0);
    quad(slab.map(([x,,v])=>[x,gardenLevel(x)+.018,v]),slate);
  }
}
lightwell(eastWing.e,10.226,10.977,entry+5.724,entry+8.063);
lightwell(eastWing.e,12.018,13.607,entry+8.164,entry+9.721);
function slots(f,a,d,y,h,n){
  for(let i=0;i<n;i++){
    const s=a+(d-a)*i/n;
    lit(face(f,s,s+.328,y,h,.049),'shade');
  }
}
slots(clerestory.e,.543,23.651,gallery-2.617,gallery-1.985,13);
// Slim stainless guards and shaded plant grilles above the studios.
for(const [a,v]of [[-7.482,-23.514],[-.673,-23.514],[-6.114,-32.681]]){
  const y=gallery-.343;
  box(a,a+4.328,y,y+.833,v,v+3.468,silver);
  slat(front(a+.181,a+4.171,y+.112,y+.721,v+3.502));
  for(let i=0;i<7;i++){
    const t=v+.175+.473*i;
    box(a+.104,a+4.219,y+.824,y+.987,t,t+.052,slate);
  }
}
const lift=rect(-8.517,5.32,-11.561,-.821);
prism(b,lift,gallery+1.775,top,stone);
solid(lift,top,gallery+1.722);
slat(front(-8.202,5.022,gallery+2.042,top-.123,-.785));
for(const u of [-8.511,-4.081,.349,5.307])box(u-.042,u+.042,gallery+1.826,top-.054,-11.508,-.712,silver);
mass(-8.517,5.32,-11.561,-.821,gallery+1.679,top,stone);

// A blue blade stands proud of both the front wall and the west glazing.
// Three white window hoods turn out from the screen above the car park.
const tip=44.47,blueTop=entry+20.027,axis=A-.21;
glassBox(W,axis,rear+.014,tip,skirt,blueTop);
roof(W,axis,rear+.014,tip,blueTop+.027);
const short=south(W,axis,tip);
veil(face(short,0,short.L,entry-1.872,blueTop-.582,.024));
const long=west(rear+.021,tip,W);
for(let i=0;i<7;i++){
  const s=i*long.L/7;
  veil(face(long,s,s+long.L/7,entry-1.872,blueTop-.582,.022));
}
for(const f of [long,short]){
  const n=f===long?28:2;
  for(let i=0;i<=n;i++){
    const u=f.L*i/n;
    rib(b,f,u-.038,u+.038,entry-1.901,blueTop-.527,.016,.103,steel);
  }
  for(let i=0;i<=7;i++){
    const y=entry-1.872+i*(blueTop-entry+1.29)/7;
    rib(b,f,0,f.L,y-.054,y+.056,.018,.162,silver);
  }
  rib(b,f,0,f.L,blueTop-.528,blueTop-.019,-.016,.144,ivory);
}
for(const s of [4.513,27.974,51.611]){
  rib(b,long,s,s+.837,entry-1.418,blueTop-.278,.124,.269,ink);
  slat(face(long,s+.021,s+.811,entry-1.385,blueTop-.315,.284));
}
for(const [a,d]of [[9.057,17.528],[31.044,39.431],[53.86,72.392]]){
  rib(b,long,a,d,entry+9.866,entry+11.914,.122,1.477,ivory);
  lit(face(long,a+.277,d-.239,entry+10.042,entry+11.733,1.507),'shade');
  const n=ceil((d-a)/2.2);
  for(let i=1;i<n;i++){
    const t=a+(d-a)*i/n;
    rib(b,long,t-.033,t+.033,entry+10.028,entry+11.765,1.486,1.533,steel);
  }
  viewWalls.push([W-1.615,W,-d+tip,-a+tip,entry+9.815,entry+11.984]);
}
box(axis-.074,A+.214,skirt,top-.429,porch+.021,tip+.166,ivory);
block(axis-.073,A+.276,porch,tip+.208,top-.42);
finish(east(porch+.04,tip+.155,A+.214),entry-.043,top-.44,panel,14.28);
box(axis-.115,A+.247,top-.417,top-.328,porch,tip+.198,slate);
slat(side(porch+.031,33.337,entry+.318,upper-.119,A+.261));

// The children's entrance is in the southeast recess of the north wing.
const join=-48.777,turn=-70.812,back=-83.154,outer=43.45;
stoneWing(-13.351,9.416,join,rear-.027,skirt,entry+14.142,{faces:'w'});
const childRoom=stoneWing(-13.387,19.797,back,join-.038,skirt,entry+14.983,{faces:'wen'});
stoneWing(1.268,18.946,-89.452,back-.029,skirt,entry+10.66,{faces:'wen'});
stoneWing(6.241,19.009,-97.902,-89.497,skirt,entry+9.644,{faces:'wen'});
stoneWing(19.868,outer,-92.717,turn,skirt,entry+12.358,{faces:'en'});
const alcove=south(20.236,30.122,turn);
curtain(alcove,children+.015,children+7.342,5,3,foyer);
const childWall=south(30.239,outer,turn);
finish(childWall,children+.007,entry+12.352);
finish(south(19.881,30.206,turn),children+7.435,entry+12.349);
// Light stone fins flank the recessed square grilles. Stop the fins
// inside the wall collision line, including the lip under each grille.
for(let i=0;i<5;i++){
  const u=31.282+2.631*i,pitch=.211;
  const sill=children+2.437,head=sill+18*pitch,w=3*pitch;
  for(const s of [-1,1]){
    const x=u+s*(w+.112);
    box(x-.088,x+.088,children+.032,head+.241,turn+.011,turn+.204,stone);
    box(x-.094,x+.094,children+.015,children+.493,turn+.035,turn+.213,mortar);
  }
  box(u-w-.021,u+w+.021,children+.012,sill-.072,turn+.013,turn+.111,stone);
  box(u-w-.017,u+w+.017,sill-.099,sill-.012,turn+.029,turn+.218,silver);
  box(u-w-.019,u+w+.019,head+.023,head+.236,turn+.028,turn+.198,stone);
  slat(front(u-w,u+w,sill,head,turn+.057));
  for(let j=-3;j<=3;j++){
    const x=u+j*pitch;
    box(x-.016,x+.016,sill-.024,head+.039,turn+.042,turn+.169,ink);
  }
  for(let j=0;j<=18;j++){
    const y=sill+j*pitch;
    box(u-w-.013,u+w+.013,y-.018,y+.018,turn+.051,turn+.185,slate);
  }
}
block(19.899,outer,turn-.024,turn+.221,entry+12.368);
lightwell(childRoom.e,14.485,15.701,children+2.677,entry+12.412);
lightwell(childRoom.w,23.585,26.188,children+5.683,entry+12.318);
for(const f of [childRoom.w,childRoom.n]){
  curtain(f,children+7.085,children+9.155,15,1);
  slots(f,1.705,f.L-1,entry+13.085,entry+13.514,18);
}
for(const [a,d]of [[-11.994,-2.689],[2.516,10.337]]){
  box(a,d,entry+14.964,entry+16.552,-67.733,-62.498,silver);
  slat(front(a+.195,d-.178,entry+15.237,entry+16.439,-62.453));
  for(let i=0;i<3;i++){
    const t=a+(d-a)*(i+.5)/3;
    lathe(b,t,-65.118,[[1.062,entry+16.473],[1.062,entry+16.801],[.948,entry+16.857],[.024,entry+16.857]],
      [silver,slate,steel],{sides:12});
  }
}

// The revolving door is set between two narrow leaves. The centre of
// the drum projects through the line of the vestibule mullions.
function vestibule(u,w,v,y,t,glass){
  box(u-w,u+w,y-.063,y+3.24,v,v+t,steel);
  block(u-w-.115,u+w+.115,v,v+t+.224,y+3.38);
  for(const s of [-1,1]){
    const f=s<0?west(v,v+t,u-w):east(v,v+t,u+w);
    glass(face(f,0,f.L,y+.097,y+3.036,.038),s<0?0:3);
  }
  for(let i=0;i<4;i++){
    const a=u-w+i*w*.5,d=a+w*.5;
    glass(front(a+.024,d-.024,y+.091,y+2.737,v+t+.04),i);
    box(a-.042,a+.043,y,y+3.097,v+t+.009,v+t+.111,silver);
    for(const s of [1,-1]){
      const x=s>0?d-.164:a+.164;
      box(x-.022,x+.022,y+.736,y+1.565,v+t+.079,v+t+.167,slate);
      for(const a of [.823,1.47])box(x-.017,x+.017,y+a-.026,y+a+.026,v+t+.026,v+t+.091,steel);
    }
  }
  box(u+w-.052,u+w+.036,y,y+3.169,v+t+.014,v+t+.112,silver);
  slat(front(u-w+.061,u+w-.068,y+2.801,y+3.173,v+t+.126));
  lit(front(u-w+.056,u+w-.046,y+3.193,y+3.236,v+t+.144),'warm');
  box(u-w-.129,u+w+.129,y+3.258,y+3.409,v-.054,v+t+.461,ivory);
  // At a high pitch the camera can graze a lamp on the outer fascia.
  const reach=glass===childDoor?.578:.526;
  viewWalls.push([u-w-.176,u+w+.174,v,v+t+reach,y+3.205,y+3.462]);
}
const door=-1.896,lip=porch+2.078;
vestibule(door,3.717,porch-.022,entry,2.1,mainDoor);
const drum=1.669;
function curved(i,y,r){
  const a=PI*(i/leaves-.5);
  return [door+r*sin(a),y,lip+r*cos(a)];
}
for(let i=0;i<leaves;i++){
  const pane=(r,y,h)=>[curved(i,y,r),curved(i+1,y,r),curved(i+1,h,r),curved(i,h,r)];
  const start=131+step*i;
  paint(pane(drum,entry+.003,entry+2.552),start,start+step,397,427);
  quad(pane(drum+.017,entry-.012,entry+.126),silver);
  quad(pane(drum+.021,entry+2.544,entry+2.856),slate);
  lit(pane(drum+.031,entry+2.829,entry+2.888),'warm');
  quad(pane(drum+.028,entry+2.882,entry+2.935),ink);
  if(i%3===1)rod(curved(i,entry+.051,drum+.016),curved(i,entry+2.691,drum+.016),.033,silver);
}
for(const s of [-1,1]){
  const x=door+s*.172;
  box(x-.023,x+.023,entry+.732,entry+1.512,lip+1.704,lip+1.751,steel);
  for(const y of [entry+.817,entry+1.428])
    box(x-.017,x+.017,y-.022,y+.022,lip+1.621,lip+1.71,silver);
}
prism(b,ellipse(door,lip,1.774,1.774,28),entry+2.899,entry+3.117,silver,{bottom:true});
solid(ellipse(door,lip,1.769,1.769,28),entry+3.158);

// A shallow honey-coloured canopy has a round nose and a narrowing
// tail. The two leaning braces meet a single shoe clear of the doors.
const canopy=entry+3.996;
const hood=ellipse(door,35.396,4.667,4.758,44).map(([u,v])=>
  [door+(u-door)*(1-.062*(v-35.396))+.116*(v-35.396),v]);
const ring=t=>hood.map(([u,v])=>[door+(u-door)*t,35.396+(v-35.396)*t]);
const edge=ring(.937),inner=ring(.711);
for(let i=0;i<hood.length;i++){
  const p=(P,j,y)=>[P[j][0],y,P[j][1]],k=(i+1)%hood.length;
  const band=(a,c,y,h)=>[p(a,k,y),p(a,i,y),p(c,i,h),p(c,k,h)];
  quad(band(edge,hood,canopy,canopy+.576),i%3===0?0xeaa128:honey);
  lit(band(hood,hood,canopy+.578,canopy+.628),'amber');
  quad(band(hood,hood,canopy+.631,canopy+.724),0xffb52f);
  quad(band(inner,edge,canopy-.136,canopy),0xcb7017);
}
flat(b,hood,canopy+.724,0xf2c778);
flat(b,inner,canopy-.136,0xf29c25,{up:false});
solid(hood,canopy+.791,canopy-.23);
for(let i=0;i<11;i++){
  const [u,v]=ring(.606)[i*4];
  lit(floorQuad(u-.087,u+.087,v-.09,v+.097,canopy-.154).reverse(),'warm');
}
const shoe=[1.222,entry,37.481];
for(const p of [[.983,canopy+.016,35.322],[1.057,canopy+.081,38.481]])
  rod(shoe,p,.108,silver);
box(1.013,1.447,entry-.042,entry+.228,37.199,37.738,slate);
solid([[.829,35.115],[1.143,35.115],[1.495,37.162],[1.495,37.801],
  [1.217,38.631],[.911,38.647],[.993,37.291]],canopy+.095);
vestibule(25.345,3.477,turn-.035,children,1.898,childDoor);
// The three small lamps sit in the front edge of the children's
// canopy. Brace the sign above them and light only the letter faces.
for(const x of [23.036,25.345,27.654]){
  box(x-.284,x+.284,children+3.273,children+3.393,turn+2.297,turn+2.335,steel);
  lit(front(x-.226,x+.226,children+3.306,children+3.35,turn+2.347),'warm');
}
for(const x of [23.036,27.654]){
  rod([x,children+3.425,turn+1.339],[x,children+4.113,turn+1.869],.047,silver);
  box(x-.092,x+.092,children+3.328,children+4.335,turn+1.812,turn+1.927,slate);
  box(x-.148,x+.148,children+3.395,children+3.461,turn+1.269,turn+2.123,steel);
}
box(22.416,28.274,children+3.514,children+4.608,turn+1.889,turn+1.982,steel);
quad(front(22.477,28.213,children+3.568,children+4.554,turn+1.995),black);
// Fit the display type to the shallow single-line housing. Give each
// bend a single face so neighbouring strokes cannot shadow each other.
// The tighter final consonants use thinner rails than the upper letters.
const childName='어린이갤러리';
for(let i=0;i<childName.length;i++){
  const ch=childName[i],x=25.345+(i-2.5)*.768;
  const at=(u,v)=>[x+.033*(u-10),children+4.061+.034*(v-11),turn+2.071];
  const rim=(p,q)=>{
    const back=([x,y])=>[x,y,turn+1.986];
    quad([p,back(p),back(q),q],steel);
  };
  function bar(u,v,d,h){
    const p=[at(u,v),at(d,v),at(d,h),at(u,h)];
    lit(p,'white');
    for(let j=0;j<4;j++)rim(p[j],p[(j+1)%4]);
  }
  function rieul(u,v,d,h,t){
    const m=(v+h-t)/2;
    for(const y of [v,m,h-t])bar(u,y,d,y+t);
    bar(u,v+t,u+t,m);
    bar(d-t,m+t,d,h-t);
  }
  if(ch==='어'||ch==='이'){
    const ring=(a,t)=>at(6.2+(5.96-t)*cos(a),11+(8.03-t)*sin(a));
    for(let j=0;j<24;j++){
      const a=j*PI/12,d=(j+1)*PI/12;
      const p=ring(a,0),q=ring(d,0),r=ring(d,2.2),s=ring(a,2.2);
      lit([p,q,r,s],'white');
      rim(p,q);rim(r,s);
    }
  }
  if(ch==='린'){
    rieul(.3,8.41,12.7,21.21,2.01);
    bar(16.7,6.9,19.1,22);
    bar(2.7,0,19.5,2.28);bar(2.7,2.28,5,6.37);
  }else if(ch==='갤'){
    bar(.3,19.18,9.56,21.4);bar(7.34,11.49,9.56,19.18);
    bar(11.92,10.98,14.07,21.79);bar(17.35,10.46,19.52,22);
    bar(14.07,15.22,17.35,17.36);
    rieul(2.08,0,19.52,9.02,1.83);
  }else{
    if(ch==='러'||ch==='리')rieul(.39,2.25,12.31,19.75,2.24);
    bar(16.87,0,19.27,22);
    if(ch==='어'||ch==='러')bar(13.07,9.83,16.87,12.17);
  }
}
viewWalls.push([22.365,28.325,turn+1.246,turn+2.153,children+3.373,children+4.661]);

// Two runs of eight steps meet on a landing. Continue the lower paving
// below all three sampled ground profiles so the last exposed rise stays
// walkable. Keep the centre of the mapped stairs open at u=-2.
const right=24.63,edgeZ=36.647,toe=5.138;
const westKerb=-9.549,eastKerb=3.046,head=43.038;
const going=.346,rise=.16,mid=head+8*going,restart=mid+3.981,foot=restart+8*going;
const apron=entry-16*rise;
const down=(a,b)=>[a,a,b,b];
grade(A+.138,19.864,30.141,41.334,entry,stone);
grade(A+.146,right+.075,41.334,head,entry,stone);
grade(12.361,19.864,stepBack+.01,30.141,entry,stone);
for(const v of [31.66,33.27,34.88,36.49,38.1,39.71,41.32,42.93]){
  const end=v>41.35?2.883:19.747;
  quad(floorQuad(A+.243,end,v-.018,v+.018,entry+.008),mortar);
}
for(const x of [-10.588,-8.832,-7.076,-5.32,-3.564,-1.808,-.052,1.704,3.46,5.216,6.972,
  8.728,10.484,12.24,13.996,15.752,17.508,19.264])
  quad(floorQuad(x-.015,x+.015,30.559,x>3.2?41.296:42.986,entry+.01),mortar);
for(const [n,v]of [[0,head],[8,restart]]){
  for(let j=0;j<8;j++){
    const a=v+j*going,d=a+going,y=entry-(n+j+1)*rise;
    plane(rect(westKerb,eastKerb,a,d),y);
    coping(floorQuad(westKerb,eastKerb,a,d,y));
    quad(front(westKerb,eastKerb,y,y+rise,a),mortar);
    quad(front(westKerb,eastKerb,y+rise-.028,y+rise+.002,a+.009),ivory);
  }
}
grade(westKerb,eastKerb,mid,restart,entry-8*rise,stone);
grade(westKerb,eastKerb,foot,64.974,down(apron,-1.014),stone);
for(const u of [westKerb,eastKerb]){
  const side=[[u,skirt,foot],[u,skirt,64.974],[u,-1.014,64.974],[u,apron,foot]];
  quad(u===westKerb?side:side.reverse(),mortar);
}
for(const [v,w]of [[head,mid],[mid,restart],[restart,foot],[foot,55.125]]){
  const y=v===head?entry:v===foot?apron:entry-8*rise;
  const h=w===mid?entry-8*rise:w===foot?apron:w>foot?apron-.271:y;
  for(const s of [-1,1]){
    const a=s<0?westKerb-.286:eastKerb,d=a+.286;
    const H=(x,z)=>y+.833+(h-y)*(z-v)/(w-v);
    const P=rect(a,d,v,w);
    prism(b,P,skirt,H,stone);
    quad([[a,h+.833,w],[d,h+.833,w],[d,y+.833,v],[a,y+.833,v]],ivory);
    block(a,d,v,w,y+.859);
    const x=(a+d)*.5;
    rod([x,y+1.033,v],[x,h+1.033,w],.043,silver);
    for(const t of [.078,.927]){
      const z=v+(w-v)*t,m=H(x,z);
      rod([x,m-.029,z],[x,m+.197,z],.027,slate);
      const f=s<0?east(z-.102,z+.102,d):west(z-.102,z+.102,a);
      lit(face(f,0,f.L,m-.404,m-.327,.012),'warm');
    }
  }
}
box(A+.164,westKerb-.297,skirt,entry-.021,41.332,head,stone);
block(A+.158,westKerb-.297,41.33,head,entry);
box(3.359,right+.076,skirt,entry-.016,head-.192,head-.008,stone);
block(3.359,right+.076,head-.192,head-.006,entry);
const lipWall=south(3.549,right-.176,head-.149);
rail(lipWall,entry);
block(3.535,right-.151,head-.241,head-.068,entry+1.095);

// East terrace and a return ramp towards the lawn. A raised kerb keeps
// the path separate from the columns of the overhang.
grade(19.864,right-.087,edgeZ,41.334,entry,stone);
grade(20.17,right-.087,toe,edgeZ,down(-1.14,entry),stone);
box(19.861,20.17,skirt,entry+.074,stepBack+.006,edgeZ,stone);
block(19.858,20.172,stepBack+.004,edgeZ,entry+.074);
rail(east(stepBack+.114,edgeZ-.037,20.043),entry+.074);
viewWalls.push([19.82,20.27,stepBack+.008,edgeZ,entry+.031,entry+1.197]);
const slope=(entry+1.14)/(edgeZ-toe);
const F=(x,z)=>min(entry,entry+(z-edgeZ)*slope);
for(const s of [toe,edgeZ]){
  const t=s===toe?edgeZ:41.316;
  prism(b,rect(right-.084,right+.103,s,t),skirt,F,stone);
  const y=F(right,s),h=F(right,t);
  quad([[right-.084,h,t],[right+.103,h,t],[right+.103,y,s],[right-.084,y,s]],ivory);
}

grade(20.154,33.148,turn+.169,-65.238,children,stone);
grade(20.154,33.148,-65.238,-58.43,down(children,.242),stone);
grade(33.148,41.392,turn+.169,-65.238,[children,.273,.273,children],stone);
grade(33.148,41.392,-65.238,-58.43,[children,.273,.132,.242],stone);

// Two small trees grow out of the landing beside the upper flight.
// The light-coloured branches split just above the stone cheeks.
const leavesByHeight=[0x40673d,0x547c3a,0x638b44,0x779745,0x95ad50];
for(const s of [-1,1]){
  const x=s<0?westKerb-.186:eastKerb+.17,z=mid+.626,y=entry-8*rise;
  box(x-.138,x+.138,y+.829,y+.887,z-.37,z+.356,slate);
  const centre=[x-.139*s,y+2.422,z-.044];
  rod([x,y+.812,z],centre,.078,0x655641);
  for(let j=0;j<9;j++){
    const a=2*PI*j*.382,r=(j<7?.942:.424)*(.82+rand()*.264);
    const q=[x+cos(a)*r,y+3.148+j*.211,z+sin(a)*r];
    rod(centre,q,j<7?.034:.048,0x716044);
    addBlob(b,{x:q[0],y:q[1],z:q[2],rx:.749,ry:.519,rz:.825,jit:.218,
      sub:1,hex:leavesByHeight[floor(j/2)],seed:447+j+57*s});
    for(let i=0;i<2;i++){
      const t=a+(i?1:-1)*.644,p=[q[0]+.684*cos(t),q[1]+.271,q[2]+.607*sin(t)];
      rod(q,p,.021,0x67583f);
      addBlob(b,{x:p[0],y:p[1],z:p[2],rx:.474,ry:.376,rz:.458,sub:0,
        hex:leavesByHeight[min(4,1+floor(j/2))],seed:784+j*9+i+136*s});
    }
  }
  block(x-.132,x+.132,z-.174,z+.127,y+3.006);
  viewWalls.push([x-2.089,x+2.071,z-2.072,z+2.177,y+2.392,y+5.759]);
}

// Return the steel rail round the outside corner and follow the ramp
// grade. Leave the toe open on both sides where it meets the lawn.
for(let i=0;i<18;i++){
  const v=11.263+i*1.852;
  const u=right+.016,y=F(u,v);
  rod([u,y-.042,v],[u,y+1.104,v],.034,silver);
  if(i<17){
    for(const t of [.147,.36,.572,.793,1.059])
      rod([u,y+t,v],[u,F(u,v+1.852)+t,v+1.852],t>1?.049:.018,steel);
    block(u-.058,u+.052,v,v+1.852,F(u,v+1.852)+1.111);
  }
}
for(const [v,w]of [[19.99,21.168],[23.283,24.461]]){
  box(v,w,skirt,entry-.013,42.816,42.852,slate);
}
await writeOffice({id,name,title:'Gwangju Museum of Art',gu:'광주 북구',
  x,z,ry,top,deck:entry,dem:51.72,groundOffset:[0,0,0],plan,coll,plat,viewColl,viewWalls,
  treeRadius:18.517,treeOffset:[0,0],excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),far,radius:107,...skin,packColors:true,shareVertices:true,repeatedPixels:true,glassShadow:true,
  notes:'West curtain, cantilevered galleries, two stair flights and the separate children\'s entrance generated by scripts/gen-gwangju-museum-of-art.mjs. OpenStreetMap contributors (ODbL), ways 105686368 and 468964142. Levels and details estimated. See audit/regional-landmarks/gwangju-museum-of-art.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-5.722,28.693,20.742,'현관'],[14.602,25.537,19.371,'테라스'],
  [-3.083,49.611,12.218,'계단'],[-4.951,-26.084,20.601,'전시실'],
  [14.013,-33.389,14.968,'동쪽'],[2.881,-57.436,19.245,'별관'],
  [3.439,-78.338,18.431,'북쪽'],[28.961,-78.277,19.678,'어린이갤러리']
]);
