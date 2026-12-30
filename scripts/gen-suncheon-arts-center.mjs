// Suncheon Culture and Arts Center, Samsan-ro. OpenStreetMap contributors
// (ODbL), way 471949053. The stage house backs onto the parking lot.
// The stone courses, height, skylights and entrance details are estimated.
import {BUCKET,addBox,addStrut,addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {outward,rect,ellipse,prism,flat,parapet,farBox,letters} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=44760,z=288020,ry=-2.923,id='suncheon-arts-center',name='순천문화예술회관';
const skirt=-6.549,entry=1.642,court=.372,top=29.41;
const skin=civicGlass({seed:471949053,base:[43,76,86],occupancy:.31,metal:.208,rough:.289});
const {b,glass,lit,paint,setPixel,entrance}=skin;
// Keep the diagonal of each verge exactly on the two walking
// planes. Cut the same pattern of pavers around a triangular return.
function paveTriangle(_bucket,a,d,e){
  if(!b.pushTri(BUCKET.WATER,a,d,e,0xffffff))return false;
  const x=min(a[0],d[0],e[0]),z=min(a[2],d[2],e[2]);
  const width=max(a[0],d[0],e[0])-x,length=max(a[2],d[2],e[2])-z;
  const turn=length>width;
  const columns=min(10,max(1,round(max(width,length)/.6)));
  const rows=min(4,max(1,round(min(width,length)/.5)));
  for(const [u,,v] of [a,d,e]){
    const i=(u-x)/width,j=(v-z)/length;
    skin.uv.push((7.5+(turn?j:i)*(16*columns-2))/512,(321.5+(turn?i:j)*(12*rows))/512);
  }
  return true;
}
const {grade,plane,plat,project,cornerGrade}=civicGrade({pushTri:paveTriangle},ry);
const {sin,cos,PI,hypot,min,max,round,floor,ceil,abs}=Math;
const coll=[],viewColl=[],viewWalls=[],far=[];
const white=0xe1e1df,cream=0xd9d6ce,ivory=0xe7e6e1,limestone=0xc4c3bb,stone=0xbab9b3;
const alloy=0xb4b9ba,flint=0x878887,lead=0x6e7679,iron=0x49545c,dark=0x25333a,ink=0x172731;
const roof=0x5d9081,ridge=0x91b8c8,teal=0x3f7385,grass=0x778943,leaf=0x4c6c3b;
const rand=mulberry32(471949053);
const box=(...a)=>addBox(b,...a),rod=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(p,c)=>b.pushQuad(0,...p,c);
const tile=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
const face=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const side=(v,w,y,h,u)=>[[u,y,w],[u,y,v],[u,h,v],[u,h,w]];
const plan=project([[-26.21,-32.81],[21.706,-32.81],[21.719,9.47],
  [23.769,9.47],[23.77,34.73],[-26.219,34.73]]);
function solid(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
const barrier=(a,d,v,w,h,low)=>solid(rect(a,d,v,w),h,low);
function mass(a,d,v,w,y,h,c='#d5d4d0'){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}

// The foyer reflects one continuous sky between the piers. Long dark
// bands indicate the balcony and the recessed doors. Keep the lower
// section of the atlas free for the side and rear windows.
for(let j=0;j<208;j++)for(let i=0;i<248;i++){
  const cap=j<23,rail=j%42<2,slat=i%16===0;
  const height=j/208,wing=sin(i*.064+j*.0037);
  const sky=83+wing*19+cos(i*.154-j*.007)*11+52*(1-height)+
    (j>62&&j<93?28:0)+((i+46+floor(j*.18))%68<14?21:0);
  const level=j>113?sky*(.69+.17*cos(i*.381)):sky;
  const glow=cap||rail||slat?0:(j>152?.68:.21)*(.782+.147*cos(.168*i+j*.014));
  setPixel(7+i,86+j,rail||slat?[32,43,51]:[level-22,level+2,level+16],
    [glow*207,glow*177,glow*122]);
}
for(let j=0;j<228;j++)for(let i=0;i<228;i++){
  const seam=i%12===0||j%12===0;
  const block=(floor(i/12)*19+floor(j/12)*13)%14;
  const k=202+block+rand()*7-(seam?37:0);
  setPixel(274+i,82+j,[k+4,k+3,k+1],[0,0,0]);
}
function panel(P,w,h){
  const cols=min(19,max(1,round(w/1.019))),rows=min(19,max(1,round(h/1.036)));
  paint(P,274,273+cols*12,82,81+rows*12);
}
function ashlar(a,d,v,w,y,h,c=stone){
  panel(face(a,d,y,h,w),d-a,h-y);
  panel(face(d,a,y,h,v),d-a,h-y);
  panel(side(v,w,y,h,d),w-v,h-y);
  panel(side(w,v,y,h,a),w-v,h-y);
  quad(tile(a,d,v,w,h),c);
  if(y>skirt)quad(tile(a,d,v,w,y).reverse(),limestone);
  barrier(a,d,v,w,h,y>skirt?y:undefined);
}
function curb(a,d,v,w,y,h,c,edge){
  box(a,d,y,h,v,w,c);
  if(edge)box(a-.021,d+.028,h-.043,h+.068,v-.025,w+.027,edge);
  barrier(a-.032,d+.034,v-.035,w+.041,h+(edge?.071:0));
}

// Fly tower, backstage alley and the lower green roof over the stalls.
// Break the walls into bays at the expansion joints and use the same
// terraces for the distant profile. The high box sits to the west.
{
  ashlar(-20.907,20.762,-27.467,-11.626,skirt,12.726,roof);
  ashlar(-12.387,20.538,-27.571,-7.572,12.693,28.417,roof);
  ashlar(-17.462,20.469,-11.642,8.807,skirt,19.114,roof);
  ashlar(-14.284,20.371,8.74,17.787,skirt,18.741,roof);
  const flies=rect(-12.361,20.521,-27.504,-7.601);
  parapet(b,flies,28.398,.738,white,{t:.235,copeHex:lead});
  barrier(-12.362,20.527,-27.523,-7.595,29.221,28.349);
  // Raised ventilator, roof hatch and light grey ribs up either end.
  box(15.187,19.061,28.399,top-.119,-25.263,-22.361,white);
  box(15.138,19.141,top-.127,top,-25.344,-22.295,lead);
  glass(face(15.622,18.687,28.574,29.189,-22.317),3,1,53,6);
  barrier(15.131,19.147,-25.346,-22.291,top,28.386);
  for(let u of [-11.807,-6.721,11.331,19.917]){
    box(u-.127,u+.127,12.64,28.556,-27.764,-27.51,limestone);
    barrier(u-.131,u+.131,-27.781,-27.51,28.559,12.624);
  }
  const joint=[-25.986,-19.329,-12.613,-8.18];
  for(let v of joint){
    box(-12.721,-12.344,12.712,28.512,v-.219,v+.219,white);
    box(-12.754,-12.707,12.916,28.437,v-.042,v+.042,lead);
    barrier(-12.761,-12.32,v-.224,v+.224,28.523,12.699);
  }
  for(let u of [-19.762,-11.289,-3.083,5.122,13.38]){
    glass(face(u+5.722,u,7.433,9.768,-27.513),5,1,3,6);
    box(u-.113,u+5.836,7.312,7.516,-27.765,-27.349,flint);
    barrier(u-.115,u+5.842,-27.769,-27.327,9.774,7.289);
  }
  for(let v of [-26.289,-21.398,-16.518,-12.031]){
    box(-21.041,-20.886,skirt,12.821,v-.091,v+.091,flint);
    barrier(-21.052,-20.861,v-.106,v+.106,12.823);
  }
  for(let u of [-8.736,-1.662,5.473]){
    box(u-2.593,u+2.602,.052,5.723,-27.778,-27.432,lead);
    barrier(u-2.605,u+2.612,-27.883,-27.397,5.771);
    for(let j=0;j<19;j++){
      const h=.398+j*.267;
      quad(face(u+2.447,u-2.443,h,h+.224,-27.813),j%3?alloy:limestone);
    }
    quad(face(u+.216,u-.216,3.021,3.87,-27.831),dark);
    for(let h of [2.454,3.798])
      box(u-2.478,u+2.461,h,h+.042,-27.874,-27.767,iron);
  }
  for(let v of [-22.691,-14.321,-5.951,2.479,10.899]){
    box(20.296,20.784,4.303,7.354,v-2.824,v+2.829,lead,0,{bottom:true});
    glass(side(v-2.768,v+2.767,4.372,7.331,20.804),4,1,41,3);
    box(20.356,20.939,7.303,7.552,v-2.832,v+2.84,stone);
    barrier(20.315,20.947,v-2.839,v+2.847,7.56,4.354);
  }
  mass(-20.92,20.78,-27.49,-11.603,skirt,12.726);
  mass(-12.373,20.541,-27.556,-7.559,12.708,29.14);
  mass(15.15,19.09,-25.32,-22.354,28.91,top,'#aeb6ba');
  mass(-17.46,20.47,-11.653,17.776,skirt,19.124);
}

// Five faceted piers stand between the stairs and the band of small
// windows. Each has a low square plinth and two flared stone capitals.
const piers=[-11.24,-5.32,.6,6.52,12.44],line=25.176,lintel=14.416;
function octagon(x,z,r,k){
  return [[x-r+k,z-r],[x+r-k,z-r],[x+r,z-r+k],[x+r,z+r-k],
    [x+r-k,z+r],[x-r+k,z+r],[x-r,z+r-k],[x-r,z-r+k]];
}
function pier(u){
  const profile=[
    [entry-.037,.786,.085,stone],[entry+.239,.786,.085,limestone],[entry+.32,.663,.09,white],
    [entry+.571,.659,.09,limestone],[entry+.633,.566,.143,cream],
    [12.226,.531,.132,ivory],[12.301,.584,.139,lead],
    [12.391,.756,.112,limestone],[12.827,.756,.112,white],[12.889,.559,.112,stone],
    [13.132,.555,.117,cream],[13.429,.898,.23,white],[13.558,.898,.23,stone],
    [13.618,.692,.13,limestone],[13.967,.693,.13,ivory],[14.256,.986,.117,white],
    [lintel+.043,.986,.117,limestone]
  ];
  const ring=([y,r,k])=>octagon(u,line,r,k).map(([x,z])=>[x,y,z]);
  for(let j=1;j<profile.length;j++){
    const A=ring(profile[j-1]),B=ring(profile[j]);
    for(let i=0;i<8;i++){
      const q=(i+1)%8;
      quad([A[q],A[i],B[i],B[q]],profile[j][3]);
    }
  }
  solid(octagon(u,line,.795,.082),entry+.662);
  solid(octagon(u,line,.588,.122),12.382,entry+.592);
  solid(octagon(u,line,1.012,.103),lintel+.048,12.283);
  for(let s of [-1,1]){
    const t=u+s*.36;
    rod([t,entry+.767,line+.568],[t,12.171,line+.533],.013,limestone);
  }
  mass(u-.593,u+.593,line-.608,line+.608,entry,lintel+.069,'#d9d7d2');
}
for(let u of piers)pier(u);

ashlar(-12.311,13.498,17.667,26.295,lintel,19.619);
mass(-12.322,13.507,17.686,26.319,lintel,19.639);
for(let i=0;i<4;i++){
  const u=piers[i]+2.96;
  for(let dx of [-1.17,0,1.17]){
    const a=u+dx-.226,d=a+.452;
    box(a-.071,d+.071,16.101,17.697,26.261,26.352,lead);
    glass(face(a,d,16.146,17.66,26.378),1,1,8+i*9+(dx>0?4:1),5);
    box(a-.046,d+.046,16.853,16.916,26.348,26.423,iron);
  }
}
barrier(-10.073,11.393,26.246,26.441,17.71,16.084);
for(let j=0;j<12;j++){
  const u=-10.544+j*2.039;
  box(u-.124,u+.124,14.276,14.448,19.602,24.292,lead,0,{bottom:true});
  lit(tile(u-.078,u+.078,19.683,24.11,14.263).reverse(),'warm');
}
barrier(-10.72,12.129,19.583,24.317,14.437,14.249);

// Short returns fold around the east corner. The uneven silhouette
// exposes more of the dark stair glazing when approached from the alley.
{
  ashlar(-20.835,-17.426,-.873,10.186,skirt,12.995,roof);
  const P=[[-20.854,8.546],[-14.21,8.546],[-14.21,17.63]];
  for(let i=4;i>=0;i--){
    const u=-20.854+i*1.311,v=11.666+i*1.491;
    P.push([u,v]);
    if(i)P.push([u,v-1.491]);
  }
  prism(b,P,skirt,13.018,lead,{roofHex:roof});
  solid(P,13.018);
  for(let i=0;i<5;i++){
    const a=-20.854+i*1.311,d=a+1.311,v=11.666+i*1.491;
    glass(face(a,d,.672,11.977,v+.048),2,4,i*5,1);
    glass(side(v,v-1.511,.668,11.956,a-.049),2,4,i*5+2,1);
    for(let j=0;j<4;j++){
      const y=1.741+j*2.733;
      box(a-.058,d+.017,y,y+.079,v-.013,v+.129,dark);
      box(a-.132,a+.023,y-.009,y+.072,v-1.506,v+.14,dark);
    }
    box(a-.083,a-.026,.463,11.797,v-.084,v+.085,iron);
    box(a-.147,d+.072,11.91,13.439,v-.062,v+.112,white,0,{bottom:true});
    box(a-.143,a+.092,11.901,13.418,v-1.51,v+.139,cream,0,{bottom:true});
    barrier(a-.152,d+.077,v-1.514,v+.142,13.44);
  }
  for(let j=0;j<3;j++){
    for(let v of [1.002,3.394,4.429,8.661])
      glass(side(v+.436,v,1.222+j*3.643,3.103+j*3.643,-20.878),1,1,j+5,5);
  }
  // The bridge over the service drive joins the rear hall and stair.
  ashlar(-20.671,-17.412,-11.714,-.807,6.779,10.526,roof);
  box(-20.807,-20.634,6.701,6.983,-11.665,-.828,stone);
  barrier(-20.823,-20.351,-11.716,-.81,10.538,6.672);
  glass(side(-1.155,-11.67,.44,6.267,-17.514),7,2,53,4);
  for(let j=0;j<=7;j++){
    const q=-11.673+j*1.501;
    box(-17.672,-17.437,.356,6.444,q-.053,q+.053,iron);
  }
  barrier(-17.677,-17.389,-11.73,-1.048,6.45);
  mass(-20.884,-17.453,-1.032,11.68,skirt,13.293);
  mass(-20.716,-17.42,-11.712,-.836,6.741,10.489);
  mass(-19.456,-14.139,8.344,14.396,skirt,13.403,'#586974');
}

// Rounded stair tower beside the flag court. Dark vertical slots end
// in a radial stone head, under a low metal cap and a raised skylight.
{
  ashlar(-16.216,-10.357,15.713,23.189,skirt,18.672);
  ashlar(-10.423,-5.837,17.634,19.273,skirt,14.491);
  ashlar(13.453,19.613,17.57,23.418,skirt,18.574);
  ashlar(17.385,21.079,16.037,21.607,skirt,17.296);
  glass(face(18.191,19.509,.617,16.972,23.462),1,6,28,2);
  glass(face(19.628,20.994,1.01,16.569,21.654),2,6,32,4);
  glass(side(16.314,21.571,1.005,16.514,21.122),4,6,41,4);
  for(let j=0;j<=6;j++){
    const y=1.012+j*2.584;
    box(18.148,19.634,y,y+.073,23.39,23.581,iron);
    box(19.576,21.146,y+.017,y+.096,21.542,21.715,iron);
    box(21.052,21.176,y+.009,y+.085,16.288,21.711,iron);
  }
  barrier(18.097,19.657,23.293,23.601,17.02);
  barrier(19.548,21.183,16.163,21.73,16.692);
  const u=-14.122,v=22.789,n=36;
  const ring=(i,r,h)=>[u+r*cos(i*PI*2/n),h,v+r*sin(i*PI*2/n)];
  const cylinder=(i,r,y,h)=>[ring(i+1,r,y),ring(i,r,y),ring(i,r,h),ring(i+1,r,h)];
  const stripe=new Set([2,3,10,11,18,19]);
  prism(b,ellipse(u,v,2.467,2.467,n),skirt,18.739,limestone);
  for(let i=0;i<n;i++){
    if(stripe.has(i)){
      glass(cylinder(i,2.495,3.361,16.289),1,5,4+i,3);
      for(let y of [3.443,7.687,12.71,15.124,16.141])
        quad(cylinder(i,2.554,y,y+.084),ink);
      quad(cylinder(i,2.639,16.223,16.526),alloy);
      for(let k of [i,i+1])if(!stripe.has(k-1)||!stripe.has(k))
        rod(ring(k,2.511,3.309),ring(k,2.511,16.382),.073,stone);
    }else panel(cylinder(i,2.501,.23,18.764),.43,18.54);
    // Slope from the outside of the cap to the crown.
    quad([ring(i,2.52,18.781),ring(i,1.417,19.281),
      ring(i+1,1.417,19.281),ring(i+1,2.52,18.781)],i%3===0?lead:iron);
    if(i%2===0)rod(ring(i,2.508,18.807),ring(i,1.428,19.306),.034,alloy);
  }
  prism(b,ellipse(u,v,1.523,1.523,n),19.216,19.374,alloy,{roofHex:flint});
  solid(ellipse(u,v,2.588,2.588,20),19.385);
  mass(-16.171,-5.861,16.331,23.182,skirt,14.494);
  mass(-16.434,-11.791,20.633,25.187,skirt,19.354);
  mass(13.486,19.628,17.711,23.346,skirt,18.591);
  mass(19.59,21.069,16.1,21.6,skirt,17.298,'#62737d');
}

// Recessed lobby. The two outer bays have fixed windows beside the
// doors. Put the bronze shadow lines behind the wide transom rails.
const axis=3.56;
{
  const a=-5.861,d=13.49,v=17.787;
  paint(face(a,d,entry-.015,lintel+.015,v+.037),7,254,86,293);
  for(let i=0;i<=16;i++){
    const x=a+(d-a)*i/16;
    box(x-.034,x+.034,entry-.009,lintel+.03,v+.019,v+.126,iron);
  }
  for(let j=0;j<=5;j++){
    const y=entry+(lintel-entry)*j/5;
    box(a-.021,d+.023,y-.039,y+.051,v+.084,v+.152,dark);
    quad(face(a,d,y+.017,y+.039,v+.159),alloy);
  }
  barrier(a-.052,d+.057,v-.027,v+.166,lintel+.052);
  for(let [slot,u] of [axis-5.92,axis,axis+5.92].entries()){
    const pane=entrance({left:4+slot*128,top:38,leaves:4,slot,glow:.87});
    const w=1.176,lo=u-w*2,hi=u+w*2;
    for(let i=0;i<4;i++){
      const p=lo+i*w,q=p+w,k=i%2?p+.12:q-.12;
      pane(face(p,q,entry+.011,entry+2.412,v+.158),i);
      quad(face(p+.021,q-.021,entry+.017,entry+.131,v+.181),lead);
      box(k-.014,k+.014,entry+.741,entry+1.636,v+.224,v+.252,alloy);
      for(let h of [.812,1.577])box(k-.014,k+.014,entry+h-.014,entry+h+.014,v+.15,v+.232,lead);
      quad(face(p,q,entry+1.117,entry+1.184,v+.18),0x728f93);
      for(let j=0;j<4;j++){
        const x=p+.19+j*.264;
        quad(face(x-.061,x+.061,entry+1.137,entry+1.162,v+.19),white);
      }
      lit(face(p+.114,q-.114,entry+2.614,entry+2.713,v+.163),'warm');
    }
    for(let j=0;j<=4;j++){
      const x=lo+j*w;
      box(x-.039,x+.039,entry-.01,entry+2.896,v+.117,v+.198,dark);
      quad(face(x-.019,x+.023,entry+.034,entry+2.812,v+.203),alloy);
    }
    box(lo-.051,hi+.051,entry+2.38,entry+2.567,v+.057,v+.235,iron,0,{bottom:true});
    box(lo-.053,hi+.053,entry+2.809,entry+2.929,v+.11,v+.236,lead,0,{bottom:true});
    barrier(lo-.057,hi+.057,v-.036,v+.243,entry+2.936);
  }
  box(-10.381,-5.813,4.487,6.819,19.23,19.894,limestone,0,{bottom:true});
  for(let u of [-9.796,-7.087]){
    glass(face(u,u+.816,entry+.971,entry+1.784,19.326),1,1,15,3);
    box(u-.043,u+.858,entry+.904,entry+.99,19.198,19.462,lead);
  }
  for(let [x,z] of [[-9.329,19.946],[-6.643,19.946]]){
    box(x-.137,x+.137,4.699,5.946,z-.103,z+.184,iron,0,{bottom:true});
    for(let h of [4.847,5.478]){
      lit(face(x-.072,x+.072,h,h+.332,z+.193),'warm');
      box(x-.149,x+.149,h-.053,h-.007,z-.041,z+.242,alloy);
    }
    barrier(x-.157,x+.157,z-.118,z+.249,5.952,4.684);
  }
  for(let j=0;j<9;j++){
    const u=-10.251+j*.517;
    quad(face(u,u+.036,4.497,6.811,19.91),stone);
  }
  barrier(-10.394,-5.787,19.112,19.921,6.837,4.476);
}

// Curved covered walk. The eaves are lower than the heads of the
// doors so the player and the camera need the full arch clearance.
{
  const spring=entry+2.207,r=2.405,n=18,a=17.952,d=27.153;
  function arch(i,v,t=0){
    const phi=PI*i/n;
    return [axis-(r+t)*cos(phi),spring+(r+t)*sin(phi),v];
  }
  for(let i=0;i<n;i++){
    const A=arch(i,a),B=arch(i+1,a),C=arch(i+1,d),D=arch(i,d);
    quad([A,D,C,B],i%3===0?0x52636b:0x65767d);
    quad([arch(i,a,-.064),arch(i+1,a,-.064),arch(i+1,d,-.064),arch(i,d,-.064)],dark);
    quad([arch(i,d,-.087),arch(i+1,d,-.087),arch(i+1,d,.023),arch(i,d,.023)],alloy);
    for(let v of [a+.113,20.983,23.959,d-.068])
      rod(arch(i,v,.011),arch(i+1,v,.011),.054,alloy);
    if(i%2===0)rod(arch(i,a,.003),arch(i,d,.003),.043,lead);
    barrier(A[0]-.073,B[0]+.073,a-.026,d+.041,max(A[1],B[1])+.089,min(A[1],B[1])-.137);
  }
  // Slender ribs and a pair of light strips make the vault legible
  // from the top step and illuminate the path between the posts.
  for(let v of [18.063,20.983,23.959,27.012]){
    for(let j=0;j<n;j++)rod(arch(j,v,-.092),arch(j+1,v,-.092),.037,alloy);
  }
  for(let j of [5,13]){
    const [x,y]=arch(j,a,-.152);
    box(x-.073,x+.073,y-.018,y+.114,a+.072,d-.034,iron,0,{bottom:true});
    for(let v of [18.421,21.253,24.284])
      lit(tile(x-.059,x+.059,v,v+2.386,y-.029).reverse(),'warm');
    barrier(x-.082,x+.082,a+.057,d-.019,y+.12,y-.042);
  }
  for(let s of [-1,1]){
    const x=axis+s*r;
    box(x-.078,x+.078,spring-.089,spring+.101,a,d+.096,lead,0,{bottom:true});
    lit(tile(x-.064,x+.064,a+.18,d-.178,spring-.101).reverse(),'warm');
    barrier(x-.087,x+.087,a-.007,d+.104,spring+.114,spring-.109);
    // Suspend the middle of the arch to keep the cross aisle clear.
    for(const v of [20.983,23.959]){
      rod([x,spring+.046,v],[x,lintel-.063,v],.028,lead);
      box(x-.086,x+.086,lintel-.134,lintel+.012,v-.078,v+.078,iron,0,{bottom:true});
      barrier(x-.088,x+.088,v-.083,v+.085,lintel+.017,spring+.019);
    }
    for(let v of [18.473,25.957]){
      box(x-.075,x+.075,entry-.018,spring+.073,v-.076,v+.076,alloy);
      box(x-.102,x+.102,entry-.023,entry+.191,v-.107,v+.107,lead);
      barrier(x-.109,x+.109,v-.113,v+.115,spring+.084);
    }
  }
  mass(axis-r,axis+r,a,d,spring+.117,spring+1.145,'#607179');
  mass(axis-1.916,axis+1.916,a,d,spring+1.121,spring+2.251,'#718187');
}


// Suspended cloth at the two side entrances. These original arc and
// wave designs leave the centre bay and the view across the runner open.
function cloth(u,left,red){
  const a=u-1.991,d=u+1.991,z=25.416,y=4.956,h=10.337;
  const base=red?[136,35,58]:[30,50,77],edge=red?[47,40,65]:[21,39,61];
  const shine=red?[252,193,112]:[249,142,81],light=[237,221,180];
  for(let j=0;j<=88;j++)for(let i=0;i<=72;i++){
    const s=i/72,t=j/88,f=sin(31*s+t*.52)+cos(47*s-t*.736);
    const wave=.553+.161*cos(s*4.1+t*.211)+s*.151;
    const arc=hypot((s-.522)*.816,t-(red?.454:.371));
    const dot=hypot((s-(red?.321:.672))*.816,t-(red?.316:.231));
    let rgb=base;
    if(t>.806)rgb=edge;
    for(let k=0;k<6;k++){
      if(abs(t-wave+.032*k)<(k===0?.026:.009))rgb=k%2?shine:light;
    }
    if(abs(arc-.262)<.011||abs(arc-.29)<.007||dot<.078)rgb=shine;
    if(t<.032||t>.953||abs(t-.826)<.007)rgb=light;
    if(t>.885&&t<.901&&s>.228&&s<.772&&sin(s*64+.21)>.18)rgb=shine;
    const v=(.918+.083*f)*(.936+.102*(1-t));
    const pool=max(0,1-.82*(2*s-1)**2-((t-.42)/.69)**2);
    setPixel(left+i,314+j,rgb.map(n=>n*v),rgb.map(n=>n*v*(.24+.21*t+.5*pool)));
  }
  const at=(i,top,offset=0)=>{
    const s=i/12,l=2*s-1;
    return [a+s*(d-a),(top?h:y)-(1-l*l)*(top?.188:.124),
      z+.048*sin(i*2.521)+.089*(1-l*l)*(top?.42:1)+offset];
  };
  for(let i=0;i<12;i++){
    const j=i+1;
    paint([at(i,0),at(j,0),at(j,1),at(i,1)],left+i*6,left+j*6,314,402);
    quad([at(j,0,-.022),at(i,0,-.022),at(i,1,-.022),at(j,1,-.022)],red?0x743849:0x354353);
    for(let high of [0,1])rod(at(i,high),at(j,high),.021,limestone);
  }
  for(let [p,bay] of [[0,u-2.96],[12,u+2.96]]){
    for(let high of [0,1])rod(at(p,high),[bay,(high?h:y)+.089,z],.024,iron);
  }
  barrier(a-.054,d+.054,z-.116,z+.163,h+.046,y-.162);
}
cloth(-2.36,173,false);
cloth(9.48,391,true);

// Pavilion roof. Continue each of seven horizontal courses around
// both hips. Leave the middle open for the blue clerestory.
{
  const a=-13.926,d=16.694,v=-8.242,w=28.137,base=19.708,run=4.228;
  const rim=k=>rect(a+k,d-k,v+k,w-k);
  const point=([x,z],y)=>[x,y,z];
  function band(q,r,y,h,hex){
    const A=rim(q),B=rim(r);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad([point(A[j],y),point(A[i],y),point(B[i],h),point(B[j],h)],hex);
    }
  }
  function frame(k,t,y,h,hex){
    const [A,B,C,D]=rim(k);
    for(let [u,x,z,l] of [
      [A[0],B[0],A[1],A[1]+t],[D[0],C[0],C[1]-t,C[1]],
      [A[0],A[0]+t,A[1]+t,D[1]-t],[B[0]-t,B[0],B[1]+t,C[1]-t]
    ]){
      if(hex)box(u,x,y,h,z,l,hex,0,{bottom:true});
      barrier(u-.005,x+.007,z-.007,l+.009,h+.013,y-.017);
    }
  }
  frame(.183,run+.31,19.246,base,stone);
  frame(.011,.482,base-.287,base+.033,white);
  band(run+.49,.263,19.271,base-.197,limestone);
  const span=run/7,rise=.324;
  for(let i=0;i<7;i++){
    const k=i*span,y=base+i*rise;
    band(k,k,y-.06,y+.087,i%2?limestone:flint);
    band(k,k+span,y+.087,y+rise+.034,i%2?0xd3d1cb:ivory);
    band(k-.027,k+.083,y+.081,y+.114,white);
    frame(k-.031,span+.075,y-.069,y+rise+.061);
  }
  for(let [i,p] of rim(0).entries())
    rod(point(p,base+.139),point(rim(run)[i],base+rise*7+.112),.136,white);
  frame(run-.124,.341,base+rise*7-.032,base+rise*7+.289,flint);
  frame(run-.156,.397,base+rise*7+.286,base+rise*7+.389,limestone);
  frame(run+.027,.142,19.218,base+rise*7+.236,stone);
  // A shallow green return closes the roof between the clerestory
  // and the internal faces of the stepped eaves.
  box(a+run,d-run,18.696,19.158,v+run,w-run,roof);
  barrier(a+run,d-run,v+run,w-run,19.169,18.67);
  for(let i=0;i<30;i++){
    const x=-13.11+i*1.007;
    box(x-.073,x+.073,19.044,19.279,25.913,27.851,i%2?white:cream,0,{bottom:true});
  }
  barrier(-13.217,16.201,25.896,27.864,19.283,19.035);
  for(let s of [-1,1]){
    const x=s===1?d-1.146:a+1.146;
    for(let j=0;j<30;j++){
      const z=-6.887+j*1.099;
      box(x-.907,x+.907,19.06,19.287,z-.076,z+.076,cream,0,{bottom:true});
    }
    barrier(x-.918,x+.921,-6.975,25.089,19.305,19.052);
  }
  // Low pitched roof and the glazed vertical band beneath the eaves.
  const l=-8.621,r=9.252,m=(l+r)/2,h=20.966,crest=22.357;
  const lo=-6.181,hi=16.744;
  box(l,r,18.701,h,lo,hi,roof);
  glass(side(hi,lo,19.146,h,l-.048),17,1,33,2);
  glass(side(lo,hi,19.156,h,r+.047),17,1,18,4);
  for(let [z,u,x] of [[hi,l,r],[lo,r,l]]){
    const at=z===hi?z+.04:z-.04;
    glass(face(u,x,19.101,h,at),12,1,2,5);
    b.pushTri(0,[u,h,z],[x,h,z],[m,crest,z],limestone);
  }
  for(let [u,x,p,q] of [[l,m,h,crest],[m,r,crest,h]]){
    const A=[u,p,hi+.137],B=[x,q,hi+.137],C=[x,q,lo-.134],D=[u,p,lo-.134];
    quad([A,B,C,D],0x60a1bd);
    for(let j=0;j<=16;j++){
      const z=hi+.139-(hi-lo+.268)*j/16;
      rod([u,p+.009,z],[x,q+.009,z],j%4?.032:.062,ridge);
    }
  }
  box(m-.128,m+.126,crest-.022,crest+.116,lo-.153,hi+.162,teal);
  for(let i=0;i<12;i++){
    const u=l+i*(r-l)/12,t=u+(r-l)/12;
    const y=k=>crest-(crest-h)*abs(k-m)/(m-l);
    barrier(u-.086,t+.079,lo-.168,hi+.177,max(y(u),y(t))+.127,18.692);
  }
  mass(a,d,v,w,19.23,20.23,'#c9c9c4');
  mass(a+1.8,d-1.8,v+1.81,w-1.79,20.15,21.351,'#dddcd7');
  mass(a+3.4,d-3.38,v+3.38,w-3.38,21.3,22.19,'#c3c2bd');
  mass(l,r,lo,hi,22.154,22.484,'#76a8bd');
}


// Seven risers drop to the street forecourt. Each visible nose is a
// half step from the walking plane. Extend the ramp into the existing
// terrain to meet both quality levels and the offline height field.
const foot=29.51,head=26.63,lo=-11.311,hi=14.476;
{
  const delta=(entry-court)/7,tread=(foot-head)/7;
  for(let j=0;j<7;j++){
    const a=head+j*tread,d=a+tread,y=entry-j*delta,v=d-tread/2;
    if(j===0)quad(tile(lo,hi,a,v,y),cream);
    quad(face(lo,hi,y-delta,y,v),stone);
    quad(tile(lo,hi,v,j===6?foot:v+tread,y-delta),j%2?cream:limestone);
    quad(tile(lo,hi,v-.061,v,y+.009),flint);
    for(let x of [-3.774,.611,6.511,10.803]){
      for(let k=-1;k<=1;k++){
        const u=x+k*.241;
        lit(face(u-.073,u+.073,y-.132,y-.091,v+.007),'warm');
      }
    }
    for(let u of [lo,hi]){
      const s=u===hi?1:-1;
      quad(side(s===1?a:d,s===1?d:a,skirt,y-.004,u),stone);
    }
  }
  plane(rect(lo,hi,head,foot),entry+head*delta/tread,0,-delta/tread);
  // Large joints and small specks in the light paving stones.
  for(let j=0;j<49;j++)for(let i=0;i<159;i++){
    const seam=i%16===0||j%12===0;
    const k=183+6*cos(floor(i/16)*11+floor(j/12)*9)+rand()*13-(seam?29:0);
    setPixel(7+i,321+j,[k+2,k+1,k-1],[0,0,0]);
  }
  // Two downlights are recessed into the west planter. Split off the
  // narrow strip of paving within reach and rotate its UVs into a spare
  // part of the atlas. The same stone joints continue across the cut.
  function lightPath([a,d,t,r],j){
    const left=7+j*58;
    const edge=a[0]+36*(d[0]-a[0])/158;
    for(let i=0;i<=36;i++)for(let k=0;k<=48;k++){
      const u=a[0]+(edge-a[0])*i/36,v=r[2]+(a[2]-r[2])*k/48;
      const p=4*(512*(321+k)+7+i),rgb=skin.day.data.subarray(p,p+3);
      let power=0;
      for(const z of lamps){
        const f=max(0,1-((u-wall)/1.446)**2-((v-z)/.642)**2);
        power+=f*f*rgb[0]*.724*min(1,(edge-u)/.08);
      }
      setPixel(left+48-k,375+i,rgb,[power,.792*power,.536*power]);
    }
    const p=[edge,a[1],a[2]],q=[edge,r[1],r[2]];
    paint([p,q,r,a],left,left+48,375,411);
    paint([p,d,t,q],43,165,321,369);
  }
  function paving(u,d,v,w,y,t=y,light){
    const rise=(t-y)/(w-v);
    plane(rect(u,d,v,w),y-rise*v,0,rise);
    const m=max(1,round((d-u)/6)),n=max(1,round((w-v)/2));
    const x=i=>u+i*(d-u)/m,z=j=>v+j*(w-v)/n;
    for(let i=0;i<m;i++)for(let j=0;j<n;j++){
      const panel=tile(x(i),x(i+1),z(j),z(j+1),y);
      for(const p of panel)p[1]+=rise*(p[2]-v);
      if(light)light(panel,j);
      else paint(panel,7,165,321,369);
    }
  }
  paving(lo,hi,17.622,head,entry);
  // Drop below the fast height field before the existing kerb.
  // In the western bays its road surface begins farther inland.
  const verge=30.596,edge=34.573,low=-1.997;
  paving(-20.287,20.76,foot,verge,court);
  // Raise the west return just clear of the offline hillside.
  // Level out beside the stairs, before the three planters.
  const west=.532;
  const wall=-17.579-.728,lamps=[23.854,25.245];
  for(const v of lamps){
    quad(side(v-.187,v+.187,.706,.881,wall-.012).reverse(),iron);
    lit(side(v-.147,v+.147,.779,.824,wall-.038).reverse(),'warm');
  }
  paving(-20.287,lo,23.042,head,west,court,lightPath);
  paving(-20.287,lo,head,foot,court);
  paving(hi,20.76,23.396,foot,court);
  paving(-20.287,20.76,verge,edge,court,low);
  grade(-24.833,-20.287,23.042,head,[-1.846,west,court,-1.846],flint);
  grade(-24.833,-20.287,head,verge,[-1.846,court,court,-1.846],flint);
  grade(20.76,23.646,23.396,verge,[court,-1.128,-1.128,court],flint);
  grade(-24.833,-20.287,verge,edge,[-1.846,court,low,-1.846],flint);
  grade(20.76,23.646,verge,edge,[court,-1.128,-1.128,low],flint);
  // Return the side paths behind the stair cheeks. At this corner
  // the fast terrain mesh drops sooner than the full height field.
  grade(-20.287,-15.993,20.042,23.042,[-2.733,-2.733,west,west],flint);
  cornerGrade([-20.287,23.042,west],[-24.833,-1.846],[20.042,-2.733],flint);
  grade(19.746,20.76,21.396,23.396,[-1.128,-1.128,court,court],flint);
  cornerGrade([20.76,23.396,court],[23.646,-1.128],[21.396,-1.128],flint);
  // Red runner, brass edges and two drain grilles.
  quad(tile(axis-1.083,axis+1.083,17.918,26.526,entry+.019),0x95343a);
  for(let s of [-1,1]){
    const u=axis+s*1.067;
    quad(tile(u-.017,u+.017,17.931,26.512,entry+.026),0xdcbd87);
    const x=axis+s*1.447;
    quad(tile(x-.092,x+.092,21.191,25.384,entry+.017),dark);
    for(let j=0;j<32;j++){
      const v=21.207+j*.131;
      quad(tile(x-.081,x+.081,v,v+.056,entry+.027),lead);
    }
  }
  for(let [x,z] of [[lo,23.012],[hi,23.379]]){
    const s=x===lo?1:-1;
    quad(side(s>0?head:z,s>0?z:head,skirt,entry,x),limestone);
  }
  mass(lo,hi,17.812,head,skirt,entry,'#bebdbb');
  mass(lo,hi,head,foot,skirt,(entry+court)/2,'#aaa9a5');
}
// Use the facade stone on the curved planter walls. The face
// nearest the stair catches a thin line of light below the coping.
function planter(path,h){
  const P=outward(path);
  for(let i=0;i<P.length;i++){
    const [x,z]=P[i],[u,v]=P[(i+1)%P.length];
    panel([[u,skirt,v],[x,skirt,z],[x,h-.069,z],[u,h-.069,v]],hypot(x-u,z-v),h-skirt);
    quad([[u,h-.069,v],[x,h-.069,z],[x,h,z],[u,h,v]],ivory);
  }
  flat(b,P,h,flint);
}
// Vary the individual leaf colours within the soft outline of
// each shrub. Use the matte stone draw to avoid a row of sharp
// reflections across the planting in front of the inscription.
const sprout=mulberry32(471949054);
const canopy={pushIndexedMesh(bucket,pos,norm,color,indices){
  for(let i=0;i<color.length;i+=3){
    const tone=.52+.63*sprout();
    for(let j=i;j<i+3;j++)color[j]*=tone;
  }
  return b.pushIndexedMesh(bucket,pos,norm,color,indices);
}};
function shrub(x,y,z,rx,ry,rz,n,seed){
  const sub=n>8||z>23&&rx>.5?1:0;
  addBlob(canopy,{x,y,z,rx,ry,rz,sub,midHex:0x729835,
    sunHex:0xa1bc44,shadeHex:0x3d6129,seed,jit:.116});
  for(let j=0;j<n;j++){
    const t=j*2.4+.52*sprout(),c=cos(t),s=sin(t);
    const r=.22+.61*sprout(),k=Math.sqrt(1-r*r);
    const u=x+c*rx*r,v=z+s*rz*r,h=y+ry*k;
    const root=[x+(u-x)*.73,y+(h-y)*.67,z+(v-z)*.73];
    const w=.038+.034*sprout();
    const tip=[u+c*w*.84,h+w*.59,v+s*w*.84];
    const p=[u-s*w,h-.018,v+c*w],q=[u+s*w,h-.018,v-c*w];
    quad([root,p,tip,q],j%2?0x91b04d:0xaac758);
  }
}
function hedge(u,v,w,h,r){
  // Clip to a round end in front of each retaining wall.
  const path=[[u-r,v],[u+r,v]];
  for(let i=0;i<=8;i++)path.push([u+r*cos(i*PI/8),w+r*sin(i*PI/8)]);
  planter(path,h);
  solid(path,h+.55);
  const n=ceil((w-v)/.812);
  for(let i=0;i<=n;i++){
    const z=v+i*(w-v)/n;
    shrub(u,h+.178,z,r*.944,.338+rand()*.126,.666,5,607+i);
  }
}
hedge(-11.197,24.447,28.9,entry+.417,.771);
hedge(-5.243,25.729,28.834,entry+.426,.724);
hedge(14.756,23.377,28.511,entry+.359,.681);
hedge(-17.579,15.531,25.484,1.142,.728);
hedge(19.886,23.557,26.99,1.294,.823);
for(let k=0;k<3;k++){
  const u=-16.056+1.567*k,v=29.268;
  curb(u-.167,u+.167,v-.163,v+.161,skirt,court+.673,lead,alloy);
  prism(b,ellipse(u,v,.06,.06,8),court+.651,9.647-k*.367,alloy);
  barrier(u-.079,u+.079,v-.088,v+.081,9.718,court+.612);
}
for(let u of [-.813,.613,6.522,7.957]){
  curb(u-.643,u+.643,30.073,30.852,skirt,court+.379,0x6f533f,0x90745e);
  for(let j=0;j<3;j++)shrub(u-.402+j*.401,court+.579,30.471,.332,.297,.426,6,8014+j);
  barrier(u-.69,u+.69,30.018,30.891,court+.879);
}
// The name is cut into a boulder with a pointed eastern end. Give
// the cut face a planar centre and a rough, bevelled perimeter.
{
  const x=17.142,y=1.773,v=26.678;
  const stone=[ [1.585,.28],[1.265,.628],[.612,.876],[.039,.947],
    [-.417,.864],[-1.133,.666],[-1.551,.398],[-1.665,.167],
    [-1.589,-.092],[-1.155,-.561],[-.859,-.737],[-.471,-.864],
    [.498,-.826],[1.193,-.741],[1.486,-.609],[1.609,-.361],[1.652,.038] ];
  const cut=stone.map(([u,h])=>[x+.844*u,y+.827*h,v]);
  const lip=stone.map(([u,h])=>[x+.957*u,y+.951*h,v-.038-.06*rand()]);
  const mid=stone.map(([u,h])=>[x+u,y+h,v-.203-.189*rand()]);
  const back=stone.map(([u,h])=>[x+.806*u,y+.814*h,v-.761-.143*rand()]);
  for(let j=0;j<49;j++)for(let i=0;i<133;i++){
    const lines=.19*cos(i*.38+sin(j*.15))+.173*sin(i*.96+j*.081);
    const pit=rand()<.06?24:0;
    const k=132+43*rand()-pit+lines*(66-j)+j*.257;
    // Light from the two low lamps falls off towards the crown.
    const beam=t=>Math.exp(-(((i-t)/33)**2));
    const glow=27+113*Math.exp(-(((j-29)/18.6)**2))*(beam(34)+beam(98))*(.81+k/837);
    setPixel(253+i,315+j,[k+4,k+2,k-5],[glow,.856*glow,.662*glow]);
  }
  function granite(p,q,r){
    if(!b.pushTri(1,p,q,r,0xffffff))throw Error('Degenerate stone face');
    // Leave room for the irregular outer lip, including the east tip.
    for(let [u,h] of [p,q,r])skin.uv.push((319.5+39*(u-x))/512,(339.5-24*(h-y))/512);
  }
  for(let i=0;i<stone.length;i++){
    const j=(i+1)%stone.length;
    granite([x,y,v],cut[i],cut[j]);
    granite(cut[i],lip[i],lip[j]);
    granite(cut[i],lip[j],cut[j]);
    for(let [a,d] of [[lip,mid],[mid,back]])
      quad([a[i],d[i],d[j],a[j]],i%2?0x94938b:0x878883);
    b.pushTri(0,[x,y,v-1.011],back[j],back[i],flint);
  }
  letters(b,name,{x,y:y-.139,z:v,h:.268,depth:.017,hex:0x293239,weight:.089});
  solid(octagon(x,26.234,1.693,.243).map(([u,z])=>[u,26.178+(z-26.234)*.322]),2.736);
  for(let [u,k,r] of [[-.86,26.101,.469],[.624,26.138,.528]]){
    addBlob(b,{x:x+u,y:.754,z:k,rx:r*1.428,ry:r,rz:r*1.017,hex:flint,sub:1,
      shadeHex:iron,sunHex:limestone,seed:round(k*100)});
  }
  // Groundcover in front of the two feet. One trailing shoot climbs
  // onto the lower left corner, clear of the carved name.
  const bed=octagon(x,26.416,2.153,.35).map(([u,z])=>[u,26.417+(z-26.416)*.676]);
  prism(b,bed,skirt,.62,limestone,{roofHex:0x6a6046});
  solid(bed,1.078);
  for(let i=0;i<10;i++){
    const u=x-1.787+i*.395;
    shrub(u,.762+rand()*.093,27.39+.117*sin(i),.432,.269+rand()*.06,.486,14,4871+i);
  }
  let p=[x-1.113,.893,27.217];
  for(let j=0;j<8;j++){
    const q=[x-1.111+j*.048+.028*sin(j*.72),.948+.072*j,26.832-j*.013];
    rod(p,q,.011,leaf);
    addBlob(b,{x:q[0]+(j%2?-.038:.045),y:q[1],z:q[2],rx:.061,ry:.058,rz:.022,
      hex:j%2?leaf:grass,sunHex:0xb9bf4c,sub:0,seed:371+j});
    p=q;
  }
  for(let s of [-1,1]){
    const u=x+s*1.598;
    box(u-.091,u+.091,.591,1.044,26.947,27.121,iron);
    lit(tile(u-.074,u+.074,26.957,27.107,1.051),'warm');
  }
}

// Cypress beside the sign and loose crowns shading the stair wing.
function cypress(x,z,ground,h,r){
  const top=h+ground;
  rod([x,ground-.731,z],[x+.06,top-.347,z-.073],.092,0x5b4531);
  solid(ellipse(x,z,.145,.145,8),top-.19);
  for(let j=0;j<4;j++){
    const y=ground+h*(.328+j*.176);
    for(let i=0;i<4;i++){
      const angle=1.585*i+j*.442,R=r*(.58-j*.092);
      const u=x+R*cos(angle),v=z+R*sin(angle);
      rod([x,y-.527,z],[u,y,v],.041,0x614533);
      addBlob(b,{x:u,y:y+rand()*.217,z:v,rx:r*.599,ry:.639+rand()*.264,rz:r*.589,
        hex:i%2?0x355532:0x3a5b3b,shadeHex:0x21382a,sunHex:0x71944e,sub:0,seed:432+j*71+i});
    }
  }
  addBlob(b,{x,y:top-.233,z,rx:r*.623,ry:.689,rz:r*.576,sub:1,hex:leaf,sunHex:0x6f944d,seed:327});
  solid(ellipse(x,z,r*1.244,r*1.244,10),top+.614,ground+h*.309-.564);
}
cypress(15.462,24.971,.473,3.17,.667);
cypress(19.267,24.577,.468,3.59,.723);
hedge(-22.014,1.583,11.727,.771,.731);
for(let [u,v,h] of [[-22.7,13.829,4.06],[-20.667,16.267,4.432],[-19.523,19.602,5.06]]){
  const bed=ellipse(u,v,1.142,.992,12);
  prism(b,bed,skirt,.615,stone,{roofHex:grass});
  solid(bed,.638);
  rod([u,.526,v],[u+.179,h-.374,v+.084],.136,0x73553d);
  solid(ellipse(u,v,.235,.234,8),h);
  for(let j=0;j<6;j++){
    const phi=j*PI/3;
    const x=u+1.142*cos(phi),z=v+.926*sin(phi),y=h+.481*sin(2.579*j);
    rod([u+.094,2.178,v],[x,y,z],.059,0x69513b);
    addBlob(b,{x,y,z,rx:1.178,ry:.895,rz:1.107,hex:j%3?0x4a773a:leaf,
      shadeHex:0x274532,sunHex:0x84a94b,seed:589+7*j+round(v*17),sub:1});
  }
  addBlob(b,{x:u,y:h+.737,z:v,rx:1.62,ry:1.204,rz:1.513,hex:leaf,sunHex:0x8ba74c,seed:77,sub:1});
  solid(ellipse(u,v,2.521,2.262,10),h+2.071,h-1.335);
}

await writeOffice({id,name,title:'Suncheon Culture and Arts Center',gu:'전남 순천시',
  x,z,ry,top,deck:entry,dem:23.1,groundOffset:[0,0,0],plan,coll,plat,viewColl,viewWalls,
  treeOffset:[0,0],treeRadius:21.47,far,excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),radius:61,...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Stone portico, round stair, fly tower, barrel canopy and stepped forecourt generated by scripts/gen-suncheon-arts-center.mjs. OpenStreetMap contributors (ODbL), way 471949053. Estimated height, openings, lighting and landscaping. See audit/regional-landmarks/suncheon-arts-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-10,-16,15.73,'무대'],[10,-16,15.67,'후문'],[-12,12,14.93,'계단탑'],
  [12,11,14.53,'객석'],[-12,25,10.117,'화단'],[1,24,11.265,'정문'],[13,24,10.76,'광장']
]);
