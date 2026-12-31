// Hanam Culture and Art Center. OpenStreetMap contributors (ODbL),
// ways 468784016, 468784018 and 468784017. Keep the large auditorium
// on its own axis, about 62 degrees from the two wings of the court.
// Roof setbacks, steps, openings and finishes are estimates.
import {addBox,addStrut,addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {outward,rect,ellipse,prism,parapet,farBox,toLocal} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=20220,z=2450,ry=-.659,id='hanam-arts-center',name='하남문화예술회관';
const skirt=-7.94,entry=.32,stage=-2.4,top=entry+31.92;
const skin=civicGlass({seed:468784016,base:[44,85,110],occupancy:.27,metal:.227,rough:.283});
const {b,glass,lit,paint,setPixel,entrance}=skin;
const {grade,plane,plat,project,cornerGrade}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[],far=[];
const snow=0xefefee,white=0xe4e4e2,pearl=0xdedcd7,warm=0xcbbfb0,stone=0xb2afa9;
const steel=0x959da2,alloy=0xc0c6ca,iron=0x49545a,dark=0x213742,ink=0x113f72;
const cork=0xc2a684,grass=0x7d934c,slate=0x777c7b,grey=0x949490;
const {sin,cos,PI,hypot,abs,max,min,round,floor}=Math;
const box=(...a)=>addBox(b,...a),rod=(p,q,w,c)=>addStrut(b,p,q,w,c);
const tile=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
const quad=(P,c)=>b.pushQuad(0,...P,c);
const rand=mulberry32(468784017);
const plan=project([[-88,-2],[-63,-46],[-39,-47],[-11,-42],[-7,-43],
  [59,-43],[60.81,-42.58],[63.15,-32.39],[77.58,-32.39],[79.31,-24.91],[79.29,36.8],[73.4,46],[45,58],
  // The drive clips the last parking stripe before the south corner.
  [21.65,57.28],[16.05,58.86],[13,57],
  [-5,54],[-13,47],[-46,46],[-56,36],[-65,21]]);
function solid(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}

// A separate strip above the occupied windows holds the raked stone
// joints. The blue transom and tall foyer glazing use the left half.
for(let j=0;j<240;j++)for(let i=0;i<224;i++){
  const seam=i%16===0||j%10===0,shadow=j%10===1;
  const slab=(floor(j/10)*7+floor(i/16)*11)%13-6;
  const tone=216+slab+(rand()-.5)*9-(seam?39:shadow?7:0);
  setPixel(276+i,84+j,[tone+3,tone+1,tone-2],[0,0,0]);
  const rib=i%14===0,cap=j<56,rail=j%48===0;
  const depth=17*cos(i*.089+j*.014)+21*cos(i*.19-j*.004);
  const col=(i+4)%44<4,bar=rail||rib||j>218;
  const k=cap?33:57+depth+35*(1-j/240)-18*col;
  const glow=bar||cap?0:(col?.13:(j>176?.84:.53))*(.74+.15*cos(i*.132));
  setPixel(8+i,84+j,bar?[62,83,99]:[k-16,k+(cap?36:20),k+(cap?98:39)],
    [glow*161,glow*149,glow*127]);
}

// Rotate construction coordinates once for all four sides, including
// the surfaces the camera and the walking character can touch.
function frame(X,Z,turn){
  const c=cos(turn),s=sin(turn);
  const p=(u,v)=>[X+u*c+v*s,Z-u*s+v*c];
  const xyz=([u,y,v])=>[X+u*c+v*s,y,Z-u*s+v*c];
  const remap={
    pushTri:(m,a,d,e,k)=>b.pushTri(m,xyz(a),xyz(d),xyz(e),k),
    pushQuad:(m,a,d,e,f,k)=>b.pushQuad(m,xyz(a),xyz(d),xyz(e),xyz(f),k)
  };
  const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]].map(xyz);
  const box=(...args)=>addBox(remap,...args);
  const barrier=(a,d,v,w,h,low)=>solid(rect(a,d,v,w).map(t=>p(...t)),h,low);
  function panel(P,w,h){
    const cols=max(1,min(14,round(w/1.56))),rows=max(1,min(24,round(h/.91)));
    paint(P,276,275+16*cols,84,83+10*rows);
  }
  function ashlar(a,d,v,w,y,h,roof=stone,{front=panel,right=panel,left=panel}={}){
    const A=[a,y,v],B=[d,y,v],C=[d,y,w],D=[a,y,w];
    const E=[a,h,v],F=[d,h,v],G=[d,h,w],H=[a,h,w];
    front([D,C,G,H].map(xyz),d-a,h-y);
    right([C,B,F,G].map(xyz),w-v,h-y);
    panel([B,A,E,F].map(xyz),d-a,h-y);
    left([A,D,H,E].map(xyz),w-v,h-y);
    quad([H,G,F,E].map(xyz),roof);
    if(y>skirt)quad([A,B,C,D].map(xyz),warm);
    barrier(a,d,v,w,h,y>skirt?y:undefined);
  }
  function mass(a,d,v,w,y,h,hex){
    const [u,q]=p((a+d)/2,(v+w)/2);
    far.push(farBox(u,q,d-a,w-v,y,h-y,hex,ry,turn));
  }
  function sign(text,u,y,v,h){
    const [x,z]=p(u,v);
    skin.channelLetters(text,{x,y,z,h,dir:[c,-s],hex:ink,weight:.094,track:.254,depth:.022},'sky');
  }
  return {xyz,remap,p,box,front,barrier,ashlar,mass,sign};
}
const main=frame(-46.91,-11.76,1.0795);
const gallery=frame(0,0,0),small=frame(0,0,PI);
function foyer(f,u,v,slot,count=6){
  const {front,box,barrier}=f;
  const paintDoor=entrance({left:3+slot*128,top:37,leaves:count,slot,glow:.82});
  const reach=1.228,L=u-reach*count/2;
  const y=entry,a=L-.888,d=2*u-a;
  glass(front(a,d,y+.019,y+3.68,v+.036),count+2,1,31+slot,7);
  for(let i=0;i<count;i++){
    const p=L+i*reach,q=p+reach,j=i%2?p+.123:q-.123;
    paintDoor(front(p,q,y+.041,y+2.455,v+.065),i);
    quad(front(p+.052,q-.052,y+.046,y+.148,v+.087),iron);
    // Frosted markings on the moving leaves alternate with the clear
    // sidelights. Keep the centre of each leaf clear at eye level.
    for(let k=0;k<6;k++){
      const t=p+.158+k*.182;
      quad(front(t-.047,t+.047,y+1.18,y+1.243,v+.092),white);
    }
    quad(front(p+.049,q-.053,y+1.116,y+1.144,v+.092),steel);
    box(j-.018,j+.018,y+.71,y+1.58,v+.128,v+.165,alloy);
    for(const t of [.768,1.52])box(j-.015,j+.015,y+t-.02,y+t+.02,v+.062,v+.135,steel);
    lit(front(p+.05,q-.05,y+2.524,y+2.676,v+.088),'warm');
  }
  for(let i=0;i<=count;i++){
    const k=L+i*reach;
    box(k-.042,k+.042,y-.015,y+3.714,v+.045,v+.102,iron);
  }
  // Seat the rails on both end jambs, past the fixed sidelights.
  for(const x of [a,d]){
    box(x-.063,x+.063,y-.023,y+3.711,v-.025,v+.132,iron);
    quad(front(x-.026,x+.026,y+.061,y+3.659,v+.144,alloy));
  }
  box(a-.068,d+.068,y+3.641,y+3.723,v+.017,v+.119,steel);
  box(a-.047,d+.047,y+2.421,y+2.502,v+.039,v+.114,steel);
  box(a-.033,d+.033,y+2.697,y+2.744,v+.037,v+.115,alloy);
  for(let i=0;i<3;i++){
    const k=L+(2*i+1)*reach;
    box(k-.396,k+.395,y+2.847,y+2.977,v+.006,v+.073,ink);
    lit(front(k-.278,k+.287,y+2.878,y+2.937,v+.082),'frost');
  }
  barrier(a-.06,d+.06,v-.216,v+.172,y+3.74);
}

// The main hall has a taller stage house behind a long glazed corner.
// A perforated roof continues past the left pier. The canopy at street
// level is separate, following the two recessed banks of doors.
{
  const {box,front,ashlar,barrier,xyz,mass,sign}=main;
  ashlar(-26.73,20.54,-27.99,-12.09,skirt,16.92);
  ashlar(-19.51,23.57,-12.135,17.17,skirt,18.976);
  ashlar(-22.43,19.03,17.129,26.892,skirt,16.501);
  ashlar(-18.61,13.18,-27.21,-7.81,16.905,top,grey);
  ashlar(-18.38,15.37,-7.84,5.973,18.942,24.76);
  ashlar(-17.99,15.19,5.923,13.85,18.946,21.472);
  ashlar(17.009,23.59,16.99,26.818,skirt,16.531);
  ashlar(-22.45,-20.34,17.21,28.72,skirt,16.691);
  ashlar(-19.146,-14.96,20.48,28.734,skirt,16.718);
  ashlar(8.97,16.864,20.07,28.751,skirt,19.172);
  ashlar(4.724,11.87,21.08,28.617,skirt,5.24);
  glass(front(-20.33,-19.152,.46,16.5,28.49),1,5,28,3);
  barrier(-20.372,-19.12,26.83,28.511,16.5);
  sign('대극장',-17.01,14.73,28.751,.784);
  paint(front(-14.959,8.974,5.519,16.578,28.185),8,231,84,323);
  barrier(-14.997,9.02,26.81,28.428,16.623,5.464);
  for(let i=0;i<=16;i++){
    const u=-14.947+i*1.493;
    box(u-.069,u+.069,5.414,16.568,28.153,28.363,i%2?steel:iron);
  }
  for(let y of [5.643,13.899,16.534])
    box(-14.964,9.024,y-.071,y+.071,28.15,28.396,alloy);
  paint(front(16.866,23.661,.491,16.546,26.99),8,91,84,323);
  const side=(a,d,y,h,u)=>[[u,y,d],[u,y,a],[u,h,a],[u,h,d]].map(xyz);
  paint(side(9.8,26.992,.48,16.51,23.67),8,161,84,323);
  for(let i=0;i<=11;i++){
    const k=9.818+i*1.557;
    box(23.604,23.81,.45,16.56,k-.047,k+.047,steel);
  }
  for(let i=0;i<=4;i++){
    const k=16.915+i*1.679;
    box(k-.038,k+.038,.481,16.54,26.904,27.162,alloy);
  }
  for(const y of [2.95,5.287,13.43]){
    box(16.89,23.792,y,y+.096,26.951,27.135,steel);
    box(23.598,23.846,y-.011,y+.102,9.724,27.05,alloy);
  }
  barrier(23.45,23.861,9.711,27.156,16.6);
  barrier(16.834,23.829,26.781,27.197,16.61);
  foyer(main,-10.27,26.892,0);
  foyer(main,-.57,26.892,1);
  for(const u of [-14.966,-5.41,4.586]){
    ashlar(u-.236,u+.236,26.725,28.912,skirt,5.431);
  }
  box(-31.033,11.33,4.938,5.463,26.794,32.371,white,0,{bottom:true});
  barrier(-31.069,11.379,26.7,32.416,5.491,4.89);
  box(-31.017,11.372,5.402,5.514,32.33,32.459,steel);
  for(let i=0;i<17;i++){
    const k=-29.761+i*2.48;
    lit(tile(k-.323,k+.323,30.42,30.682,4.918).map(xyz).reverse(),'warm');
  }
  // Thin rectangular crown, post heads and a visible skylight.
  for(const [a,d,v,w] of [[-24.65,15.72,27.31,31.16],[-24.64,15.733,15.57,18.18],
    [-24.657,-20.84,18.09,27.48],[9.86,15.749,18.012,27.47]]){
    const y=19.118+(w+v)*.0027;
    box(a,d,y-.56,y,v,w,white,0,{bottom:true});
    box(a-.026,d+.047,y-.047,y+.061,v-.02,w+.046,steel);
  }
  for(let u of [-21.83,-15.112,-6.63,1.93,10.27]){
    box(u-.156,u+.156,16.34,18.762,27.364,27.696,alloy);
    box(u-.153,u+.153,16.377,18.719,17.739,18.098,steel);
  }
  for(let v of [-4.51,1.2,6.91]){
    glass(side(v-2.57,v+2.57,7.71,13.25,23.61),4,2,13,2);
    box(23.562,23.923,13.26,13.412,v-2.65,v+2.65,slate);
  }
  // The rear service gantry, vents and roof lights stay below the flies.
  for(let j=0;j<5;j++){
    const u=-15.91+j*5.82;
    glass(front(u+4.06,u,4.04,10.24,-28.043),3,2,5+j*4,8);
    glass(front(u+4.1,u,20.92,22.71,-27.248),4,1,19+j*4,6);
    for(let y of [20.98,21.34,21.7,22.06,22.42])
      box(u-.053,u+4.15,y,y+.081,-27.532,-27.212,steel);
    box(u,u+4.03,24.749,25.188,-5.91,-4.2,alloy);
    quad(tile(u+.118,u+3.912,-5.78,-4.32,25.2).map(xyz),slate);
  }
  glass(side(5.72,-9.82,7.48,13.57,-19.553),12,2,1,6);
  for(let j=0;j<12;j++){
    const v=-9.782+j*1.307;
    box(-19.853,-19.51,7.39,13.624,v,v+.089,alloy);
  }
  mass(-26.73,20.54,-27.99,-12.09,skirt,16.92,'#cbcbca');
  mass(-19.51,23.57,-12.09,26.82,skirt,18.97,'#d8d8d4');
  mass(-18.61,13.18,-27.21,-7.81,16.92,top,'#d5d5d2');
  mass(-18.38,15.37,-7.81,5.973,18.97,24.76,'#dedbda');
  mass(-15,9,26.823,28.39,5.42,16.57,'#3b607c');
  mass(-31.033,11.33,27,32.37,4.93,5.46,'#d5d2cb');
}

// The exhibition wing faces the court. A stone frame opens to the
// sky above the left stair. The upper gallery stands on short piers.
{
  const {ashlar,barrier,front,mass,sign}=gallery;
  ashlar(-1.19,52.414,-38.291,-25.687,skirt,14.418);
  ashlar(-1.223,3.341,-38.003,-23.719,skirt,19.024);
  ashlar(15.47,17.027,-37.811,-30.09,14.409,18.391);
  ashlar(-1.127,17.081,-37.853,-30.041,17.39,entry+18.75);
  ashlar(7.785,37.746,-26.107,-21.912,4.393,9.937);
  ashlar(40.204,52.497,-25.753,-5.012,skirt,5.363);
  ashlar(40.153,50.702,-30.43,-15.832,5.324,10.053);
  // Carry the long bay over the six doors on a deeper beam. Keep
  // both end piers beyond the diagonal approaches to the outer leaves.
  for(let k of [8.38,13.472,26.948,31.295,37.137])
    ashlar(k-.412,k+.412,-23.103,-22.214,skirt,4.404);
  box(13.052,27.366,4.172,4.417,-23.121,-22.188,white,0,{bottom:true});
  barrier(13.05,27.37,-23.125,-22.184,4.422,4.169);
  sign('전시장',10.685,8.908,-21.894,.645);
  glass(front(3.34,7.702,.45,14.291,-24.096),3,5,2,5);
  barrier(3.312,7.746,-25.832,-23.766,14.31);
  for(let i=0;i<22;i++){
    const y=1.027+i*.597;
    box(3.312,7.741,y,y+.108,-24.143,-23.821,i%5?steel:slate);
  }
  for(let i=0;i<4;i++){
    const a=8.596+i*7.176;
    glass(front(a,a+6.722,6.089,8.686,-21.863),5,1,3+i*6,10);
    for(let y of [7.716,8.106])
      box(a-.038,a+6.761,y,y+.052,-21.916,-21.566,alloy);
    for(let j=0;j<6;j++){
      const u=a+j*1.344;
      box(u-.037,u+.037,6.048,8.765,-21.912,-21.763,steel);
    }
    box(a-.067,a+6.793,6.026,6.126,-21.939,-21.64,white);
  }
  glass(front(14.069,39.811,10.259,12.307,-25.635),18,1,25,9);
  box(13.983,39.92,12.259,12.411,-25.657,-25.24,alloy);
  for(let i=0;i<6;i++){
    const a=8.086+i*4.845;
    glass(front(a,a+4.525,.491,3.783,-25.641),3,1,3+i*4,7);
  }
  foyer(gallery,20.21,-25.687,2);
  for(const y of [3.813,7.91,11.835]){
    glass(front(47.11,5.14,y-2.013,y,-38.343),28,1,14,5);
    box(5.068,47.173,y,y+.134,-38.724,-38.283,steel);
  }
  const rear=frame(52.497,0,PI/2);
  glass(rear.front(9.896,33.29,1.18,3.53,.052),16,1,8,9);
  glass(rear.front(26.014,34.703,6.075,11.971,.064),6,2,48,5);
  glass(front(40.624,51.89,.69,3.925,-4.964),8,1,2,5);
  box(40.382,52.29,4.007,4.17,-5.031,-4.533,alloy);
  parapet(b,rect(40.318,52.412,-15.762,-5.152),5.324,.443,white,{t:.169,copeHex:steel});
  barrier(40.294,52.458,-15.78,-5.111,5.807,5.27);
  mass(-1.23,52.411,-38.27,-25.683,skirt,14.414,'#dbd7cf');
  mass(-1.223,3.341,-38.003,-23.719,14.414,19.024,'#dededb');
  mass(3.342,17.081,-37.853,-30.041,17.39,19.07,'#dededb');
  mass(7.78,37.75,-25.67,-21.91,4.393,9.937,'#bdced0');
  mass(40.2,52.497,-25.68,-5.01,skirt,5.363,'#d2d0cb');
}

// Little theatre. From the circle on the east it reads as a square
// glass window and sign. Turn the corner beneath the roof for the doors.
{
  const {ashlar,barrier,mass,front}=gallery;
  ashlar(-2.981,46.89,27.286,48.92,skirt,8.749);
  ashlar(-1.958,11.862,48.864,51.668,skirt,8.873);
  ashlar(11.782,42.104,48.856,49.837,skirt,8.696);
  ashlar(28.023,42.044,49.811,54.591,skirt,8.782);
  ashlar(-1.713,13.717,29.521,49.47,8.723,entry+15.9);
  ashlar(13.674,36.217,28.537,48.396,8.669,11.629);
  ashlar(16.127,34.667,31.571,45.713,11.571,12.018);
  for(let u of [18.5,23.28,28.06]){
    glass(front(u,u+3.21,10.27,11.253,48.445),4,1,21,8);
    box(u-.126,u+3.355,12.008,12.358,33.021,37.241,alloy);
    quad(tile(u,u+3.217,33.13,37.12,12.374),iron);
  }
  glass(front(28.621,41.377,2.041,5.49,54.639),9,1,29,2);
  glass(front(1.21,10.867,2.675,5.141,51.713),7,1,40,6);
  for(let i=0;i<4;i++){
    const u=2.54+i*3.671;
    glass(front(u+3.208,u,.956,3.377,27.237),3,1,34+i*4,4);
    box(u-.041,u+3.248,3.347,3.457,26.858,27.31,steel);
  }
  glass(front(43.674,17.795,4.814,7.512,27.231),18,1,29,7);
  for(let i=0;i<=9;i++){
    const u=17.84+i*2.864;
    box(u-.047,u+.047,4.792,7.602,27.069,27.267,steel);
  }
  foyer(small,-31.87,-27.286,3);
  ashlar(24.82,25.604,24.913,27.404,skirt,4.397);
  ashlar(38.139,38.958,24.889,27.421,skirt,4.401);
  box(24.38,45.941,4.228,4.68,22.941,27.371,white,0,{bottom:true});
  box(24.35,46.002,4.507,4.732,22.896,22.981,steel);
  barrier(24.321,46.026,22.841,27.417,4.788,4.188);
  for(let i=0;i<9;i++){
    const u=25.628+i*2.376;
    lit(tile(u-.28,u+.28,23.689,23.91,4.211).reverse(),'warm');
  }
  const east=frame(46.89,0,PI/2);
  glass(east.front(-43.06,-31.827,.702,8.666,.071),8,4,7,4);
  glass(east.front(-31.798,-27.657,1.82,4.316,.067),3,1,41,4);
  east.ashlar(-49.45,-43.09,-5.321,.324,skirt,8.917);
  east.sign('소극장',-46.106,7.049,.345,.951);
  for(let j=0;j<=8;j++){
    const v=31.859+j*1.399;
    box(46.866,47.029,.682,8.676,v-.038,v+.038,iron);
  }
  mass(-2.981,46.89,27.286,48.92,skirt,8.749,'#d8d6d5');
  mass(-1.713,13.717,29.521,49.47,8.75,16.22,'#d4d1cd');
  mass(13.717,36.217,28.54,48.393,8.75,11.629,'#c2c4c4');
  mass(28.023,42.044,48.93,54.591,skirt,8.782,'#cac9c7');
  mass(24.38,45.941,22.941,27.28,4.228,4.68,'#ecedeb');
}

// Cut the court into the terrain without moving the theatre behind
// the site. Use the unaltered vertex at the origin in all terrain modes.
// The lower stage ends in the centre, not at the surrounding streets.
function courtyard(){
  const ref=47*105+24,cells=[];
  // The last strip of paving spans two terrain triangles at each
  // corner. Set back the ground below it, leaving the road alone.
  // Offsets count 10 m cells from the datum. Rises are decimetres.
  const rim=new Map([
    [-5,0,-3],[-5,1,3],[-4,1,-1],[0,4,-2],
    [3,8,4],[3,7,-7],[4,6,-4],[6,3,-5],[7,2,-3],
  ].map(([i,j,h])=>[j*105+i,h]));
  for(let j=-8;j<=8;j++)for(let i=-8;i<=10;i++){
    const k=j*105+i;
    if(k===0)continue;
    if(rim.has(k)){
      cells.push([k,rim.get(k)]);
      continue;
    }
    const [u,v]=toLocal(i*10,j*10,ry);
    if(u< -54||u>74||v< -42||v>45||u>69&&abs(v-9)>24)continue;
    if(u< -28&&v< -22||u< -25&&v>37)continue;
    const cut=u>0&&u<46&&v> -27&&v<16;
    cells.push([k,cut?-44:0]);
  }
  writeLandmarkPads([[20,2,ref,cells]]);
}
courtyard();

// A continuous terrace around Eoul Madang. Paving and collision
// planes meet at the upper and lower landings of each flight.
const a=9.72,d=31.42,v=-13.17,w=2.68,run=5.952;
const western=-40.28,eastern=72.17,north=-28.8,south=35.11;
// The last band between the stone joints and the office panes fits
// staggered granite pavers on the left and the stage boards on the right.
// Keep both unlit so that the warm step lights stand out at night.
const grain=mulberry32(468784018);
for(let j=0;j<48;j++)for(let i=0;i<320;i++){
  const row=floor(j/6),t=i+row%2*5;
  const joint=t%10===0||j%6===0;
  const slab=(floor(t/10)*7+row*13)%23-11;
  const level=193+slab+grain()*12-(joint?27:0);
  setPixel(6+i,328+j,[level+7,level+4,level],[0,0,0]);
}
for(let j=0;j<48;j++)for(let i=0;i<168;i++){
  const board=floor(j/4),join=(i+board*39)%84===0||j%4===0;
  const wave=sin(i*.138+j*3.1)+sin(i*.081+board*17.8);
  const tone=126+((board*67)%25)+wave*3+(grain()-.5)*10-(join?34:0);
  setPixel(337+i,328+j,[tone+6,tone-24,tone-41],[0,0,0]);
}

// Split the visible pavers for texture scale. Keep a single walking
// plane across the full rectangle, without seams at the texture edges.
function paving(left,right,back,front,base=entry,top=base,columns=32){
  const rise=(top-base)/(front-back);
  plane(rect(left,right,back,front),base-rise*back,0,rise);
  const nx=Math.ceil((right-left)/16),nz=Math.ceil((front-back)/2.4);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=k=>left+(right-left)*k/nx,z=k=>back+(front-back)*k/nz;
    const panel=tile(x(i),x(i+1),z(j),z(j+1),base);
    for(const p of panel)p[1]+=rise*(p[2]-back);
    paint(panel,6,5+10*columns,328,375);
  }
}
paving(western,a,north,south);
paving(a,d,north,v);
paving(a,d,w+run,south);
paving(d,eastern,north,south);
// A pale, fine-jointed apron separates the boards from the bank
// of steps. Keep one level walking plane below the whole court.
plane(rect(a,d,v,w),stage);
for(let j=383;j<=457;j++)for(let i=441;i<=508;i++){
  const joint=i%12===0||j%10===0;
  const k=round(2*sin(j*.97+i*.76)+2*cos(i*.37))-(joint?11:0);
  setPixel(i,j,[215+k,218+k,220+k],[6,7,10]);
}
for(let i=0;i<3;i++){
  const u=a+(d-a)*i/3,p=a+(d-a)*(i+1)/3;
  paint(tile(u,p,v,-4.41,stage),444,504,385,455);
  paint(tile(u,p,-4.41,w,stage),444,504,385,445);
}
const corner=3.22;
for(let u of [a,d-corner])paving(u,u+corner,w,w+run);
for(let u of [a+corner-.167,d-corner-.129]){
  box(u,u+.296,stage-.13,entry+.236,w-.032,w+run+.011,stone);
  solid(rect(u,u+.296,w-.032,w+run+.011),entry+.236);
}
const sideL=a+corner+.13,sideR=d-corner-.13;
function seats(u,p){
  const dy=(entry-stage)/16,step=run/16;
  for(let i=0;i<16;i++){
    const k=w+i*step,y=stage+i*dy;
    const tone=i%4===3?stone:cork;
    quad([[u,y,k],[u,y+dy,k],[p,y+dy,k],[p,y,k]],tone);
    quad(tile(u,p,k,k+step,y+dy),i%2===0?warm:pearl);
    if(i%4===3){
      for(let j=u+1;j<p-.24;j+=1.454)
        lit([[j,y+.048,k-.014],[j,y+.108,k-.014],
          [j+.158,y+.108,k-.014],[j+.158,y+.048,k-.014]],'warm');
    }
  }
  plane(rect(u,p,w,w+run),stage-w*2.72/run,0,2.72/run);
}
seats(sideL,sideR);
// Eoul Madang has narrow glazed tiles in horizontal bands. The
// four shades illuminate the lettering wall, leaving the side
// walls in shade. Both patterns fit between the facade textures.
const stageLights=[15.31,17.76,23.06,25.51];
const edgeL=a-.362,edgeR=d+.344;
const bottom=stage-.184,crown=entry+.159;
function ceramic(x,z){
  const joint=x%3===0||z%4===0;
  const band=z>=9&&z<13||z>=22&&z<26;
  const level=(band?181:221)-(joint?14:0)+round(2*sin(x*1.79+z*.37));
  return [level+1,level+1,level];
}
for(let j=467;j<=510;j++)for(let i=310;i<=509;i++){
  const u=edgeL+(edgeR-edgeL)*(i-313)/193;
  const y=crown-(crown-bottom)*(j-469)/39;
  let l=0;
  const fall=.146-y;
  if(fall>0)for(const x of stageLights){
    const spread=.41+fall*.68;
    l+=max(0,1-((x-u)/spread)**2)**2*min(1,fall/.23)*max(0,1-fall/2.87);
  }
  const rgb=ceramic(i,j-469);
  const level=round(22*l*rgb[0]/222);
  setPixel(i,j,rgb,[7+6*level,9+4*level,11+2*level]);
}
// Turn the side pattern a quarter turn in the narrow vertical slot.
for(let j=84;j<=315;j++)for(let i=237;i<=267;i++)
  setPixel(i,j,ceramic(j,round((i-240)*39/24)),[6,8,11]);
const sideTile=([A,B,C,D])=>paint([D,A,B,C],240,264,94,297);
function edge(u,p,y,h,c,faces){
  gallery.ashlar(u,p,y,h,bottom,crown,c,faces);
}
edge(a-.352,a+.041,v+.021,w-.061,stone,{right:sideTile});
edge(d-.035,d+.363,v+.021,w-.044,stone,{left:sideTile});
edge(edgeL,edgeR,v-.36,v+.021,pearl,{front:P=>paint(P,313,506,469,508)});
for(const u of stageLights){
  box(u-.058,u+.058,.136,.215,v+.007,v+.226,iron);
  box(u-.192,u+.192,.102,.244,v+.187,v+.429,steel);
  lit(tile(u-.159,u+.159,v+.21,v+.401,.098).reverse(),'warm');
}
edge(a-.347,a+corner+.104,w-.061,w+.293,white);
edge(d-corner-.111,d+.366,w-.044,w+.326,white);

// The buried ends of the approaches keep a flush join when a lower
// resolution height field replaces the full terrain tile.
// End the buried edge earlier beyond the colonnade. The grade up to
// the paving stays the same, leaving four seats on the path beyond.
const pathSide=60.67,tip=-31.98,tipHeight=entry+(tip-north)*(entry+3.4)/(north+37.92);
grade(western,pathSide,-37.92,north,[-3.4,-3.4,entry,entry],stone);
grade(pathSide,eastern,tip,north,[tipHeight,tipHeight,entry,entry],stone);
// The path climbs beside the small hall. Both mapped seats need
// level paving even when the lower resolution terrain is loaded.
// Halfway down each side the return starts at the same height as
// the edge of the landing. Its outer corners finish below ground.
const lo=-9.52,hi=-2.48,left=-11.81,right=.84,end=44.71,lip=47.66;
const landing=1.53,foot=-1.43,mid=(landing+foot)/2;
const start=2*left-lo,finish=2*right-hi;
grade(western,start,south,end,[entry,entry,foot,foot],stone);
grade(start,lo,south,end,[entry,entry,landing,foot],stone);
paving(lo,hi,south,end,entry,landing,14);
grade(hi,finish,south,end,[entry,entry,foot,landing],stone);
grade(finish,eastern,south,end,[entry,entry,foot,foot],stone);
grade(left,lo,end,lip,[mid,landing,landing,mid],stone);
paving(lo,hi,end,lip,landing,landing,14);
grade(hi,right,end,lip,[landing,mid,mid,landing],stone);
grade(lo,hi,lip,49.82,[landing,landing,mid,mid],stone);
for(const [x,t] of [[lo,left],[hi,right]])cornerGrade([x,lip,landing],[t,mid],[49.82,mid],stone);
// Three low lights trace the incline along the stone wall.
for(const z of [37.22,40.87,44.33]){
  const y=entry+.376+(landing-entry)*(z-south)/(end-south);
  box(-3.016,-2.973,y-.086,y+.086,z-.201,z+.201,iron);
  lit([[-3.02,y-.037,z-.146],[-3.02,y-.037,z+.146],
    [-3.02,y+.037,z+.146],[-3.02,y+.037,z-.146]],'warm');
}
grade(-51.24,western,-26.32,south,[-1.7,entry,entry,-1.7],stone);
grade(eastern,78.21,-11.18,29.69,[entry,-.934,-.934,entry],grey);
grade(eastern,78.21,-24.34,-11.18,[entry,-1.61,-.934,entry],grey);
grade(eastern,78.21,29.69,south,[entry,-.934,-1.41,entry],grey);
// The two halves of each corner slope have to share the rim of
// the court. Stop short of the roads beyond the clipped corners.
grade(eastern,78.21,north,-24.34,[entry,-1.61,-1.61,entry],grey);
cornerGrade([eastern,north,entry],[75.19,(entry-1.61)/2],[tip,tipHeight],grey);
cornerGrade([eastern,south,entry],[78.21,-1.41],[44.71,-1.43],grey);
cornerGrade([western,south,entry],[-45.76,(entry-1.7)/2],[44.71,-1.43],stone);

// Railings around the sunken performance area. Leave the centre
// of the flight open to the rehearsal floor and the main approach.
function rail(m,n,p,q,y=entry+.16){
  const count=Math.ceil(hypot(p-m,q-n)/2.3);
  for(let i=0;i<=count;i++){
    const u=m+(p-m)*i/count,v=n+(q-n)*i/count;
    box(u-.039,u+.039,y-.021,y+.988,v-.039,v+.039,steel);
  }
  for(let h of [.169,.373,.577,.781,.985])rod([m,y+h,n],[p,y+h,q],h>.9?.042:.023,alloy);
  solid(rect(min(m,p)-.076,max(m,p)+.076,min(n,q)-.076,max(n,q)+.076),y+1.052);
}
rail(a-.134,v-.157,a-.134,w+.131);
rail(d+.134,v-.157,d+.134,w+.131);
rail(a-.067,v-.157,d+.067,v-.157);
for(let k of [a+corner-.024,d-corner+.024]){
  rail(k,w+.129,k,w+run-.047,entry+.236);
  rail(k<a+4?a-.059:d+.052,w+.121,k,w+.121);
}
skin.channelLetters('어울마당',{x:20.41,y:stage+1.46,z:v+.044,h:.581,weight:.106,track:.28,depth:.019,hex:ink},'sky');
// Lay the boards at right angles to the stair. Two contrasting
// lines mark the front edge of the performance floor.
for(let j=0;j<12;j++){
  const u=10.044+j*1.754;
  const [A,B,C,D]=tile(u,u+1.747,v+.174,-4.41,stage+.017);
  paint([B,C,D,A],337,504,328,375);
}
for(const [u,len] of [[10.796,2.25],[14.22,3.62],[17.863,2.86],[23.277,2.86],[26.92,3.62],[30.344,2.25]]){
  quad(tile(u-.049,u+.049,-4.53-len,-4.53,stage+.033),0xf1cf7b);
  if(len>2.5)quad(tile(u-.049,u+.049,-5.956-len,-5.21-len,stage+.033),0xe5bc5f);
}
for(let z of [-4.341,-4.172])
  quad(tile(a+.26,d-.26,z,z+.077,stage+.016),0x6f503e);
for(let k of [a+.12,d-.12]){
  box(k-.063,k+.063,stage-.01,entry+.055,-12.937,-12.534,steel);
  lit([[k-.063,stage+.31,-12.506],[k+.063,stage+.31,-12.506],[k+.063,entry-.121,-12.506],
    [k-.063,entry-.121,-12.506]],'warm');
}

// A perforated canopy bridges the open end of the square. Each bay
// has a pair of silver piers and cross beams rather than glazing.
{
  const cross=(u,p,v,w,y,h,c)=>box(u,p,y,h,v,w,c,0,{bottom:true});
  for(let u of [49.478,57.617]){
    const m=u<50;
    const end=m?-25.784:-34.121;
    cross(u-1.772,u+1.684,end,44.039,11.458,12.147,m?pearl:white);
    cross(u-1.832,u+1.739,end-.05,44.097,12.098,12.204,steel);
    for(let i=0;i<11;i++){
      const v=-32.3+i*7.412;
      if(m&&v< -25.68)continue;
      // Keep the pier over the exhibition roof on that roof.
      const foot=m&&v< -5?(v< -15.84?10.017:5.323):skirt;
      prism(b,ellipse(u,v,.228,.228,10),foot,11.526,i%2?alloy:steel,{top:false});
      cross(u-.247,u+.247,v-.247,v+.247,11.174,11.527,iron);
      // Steel seats under the beam, with a short collar on each post.
      cross(u-.596,u+.596,v-.304,v+.304,11.327,11.489,alloy);
      prism(b,ellipse(u,v,.262,.262,10),11.083,11.196,slate,{bottom:true});
      const y=max(foot,entry);
      box(u-.274,u+.274,y-.041,y+.472,v-.274,v+.274,steel);
      solid(rect(u-.281,u+.281,v-.281,v+.281),11.567,foot<entry?undefined:foot);
    }
  }
  for(let i=0;i<=30;i++){
    const v=-32.363+i*2.472;
    cross(51.121,55.92,v-.142,v+.142,11.527,12.104,i%3?alloy:white);
    for(let u of [51.286,55.702])
      cross(u-.133,u+.133,v-.184,v+.184,11.512,11.868,steel);
    if(i%3===0)lit(tile(51.503,55.535,v-.092,v+.092,11.501).reverse(),'warm');
  }
  for(let v of [-34.133,42.103]){
    cross(51.129,55.896,v,v+1.947,11.464,12.171,pearl);
  }
  solid(rect(47.573,59.418,-34.246,44.161),12.253,11.158);
  // Deep portal at the south end of the walk.
  for(let v of [26.987,35.179]){
    box(55.482,56.043,skirt,10.498,v-.214,v+.214,iron);
    solid(rect(55.414,56.102,v-.26,v+.26),10.531);
  }
  cross(55.403,56.135,26.777,35.393,10.277,10.714,iron);
  solid(rect(55.36,56.18,26.71,35.471),10.783,10.214);
  gallery.mass(47.65,59.36,-34.128,44.037,11.45,12.22,'#d3d3d3');
  for(let x of [49.478,57.617])for(let j=0;j<=10;j+=2){
    const v=-32.3+j*7.412;
    if(x<50&&v< -4.71)continue;
    gallery.mass(x-.22,x+.22,v-.22,v+.22,entry,11.451,'#b6b8b9');
  }
}

// The east paving has a round insert in alternating dark and pale
// stone. Use original radial inlays in the colours of the square.
function inlays(){
  const n=48,step=.388,centre=.616;
  const point=(r,t)=>[66.18+r*cos(t),entry+.026,9.16+r*sin(t)];
  // Vary the tesserae, keeping the same radial divisions so that
  // adjacent rings meet exactly along every chord.
  const pale=[snow,white,0xe8e8e5,0xdcdcd6],charcoal=[iron,0x37414a,0x454d54,0x545b61];
  for(let j=0;j<15;j++){
    const r=centre+j*step;
    for(let i=0;i<n;i++){
      const t=i*2*PI/n,k=(i+1)*2*PI/n;
      const tone=(j%2? pale:charcoal)[(i*3+j+floor(i/5))%4];
      const blue=i<15?0x4c9aca:i<23?0xcba651:0x6086aa;
      const accent=j===13?blue:j===11&&i%12===6?0x4d85a6:tone;
      quad([point(r,t),point(r,k),point(r+step,k),point(r+step,t)],accent);
    }
  }
  for(let i=0;i<n;i++)
    b.pushTri(0,point(0,0),point(centre,(i+1)*2*PI/n),point(centre,i*2*PI/n),i%2?0xb67855:0xb37852);
}
inlays();
for(let v of [10.934,17.763]){
  quad(tile(-16.15,46.701,v,v+.121,entry+.018),stone);
  for(let u of [-11.983,-3.13,5.723,14.576,23.429,32.282,41.135])
    quad(tile(u,u+.079,v+.147,v+3.16,entry+.017),stone);
}
// The main doors look out on a spreading pine. Keep the bent trunks
// inside the stone beds and the low tiers of needles above the path.
const bark=0x604739,branch=0x715643;
const leaf=[0x395c3d,0x4a713d,0x376143,0x547449,0x4b6034,0x657c42];
let seed=468784017;
function foliage([x,y,z],rx,ry,rz,midHex){
  addBlob(b,{x,y,z,rx,ry,rz,midHex,sub:0,jit:.17,seed:seed++,skyBias:.22});
}
function redPine(u,v,scale,turn){
  const point=(x,y,z)=>[u+scale*(x*cos(turn)+z*sin(turn)),entry+.49+scale*y,
    v+scale*(z*cos(turn)-x*sin(turn))];
  const trunk=[point(0,-.07,0),point(-.198,1.77,.04),point(.212,2.87,-.15),
    point(.064,4.19,.128),point(-.329,4.933,.083),point(.061,5.647,-.177)];
  for(let i=1;i<trunk.length;i++)
    rod(trunk[i-1],trunk[i],(.253-i*.033)*scale,i<4?bark:branch);
  // A pair of darker boughs on the sheltered side, then the longer
  // branches, each forking near a flattened cloud of needles.
  for(let j=0;j<10;j++){
    const theta=j*2.399+rand()*.31,h=3.172+j*.246;
    const r=(j<3?2.31:3.478-j*.232)*(.891+rand()*.196);
    const tip=(n,t,k)=>point(cos(theta+t)*r*n,k,sin(theta+t)*r*n);
    const elbow=tip(.558,.18,h-.577);
    const foot=trunk[j<2?1:j<6?2:3];
    rod(foot,elbow,scale*(.117-j*.005),bark);
    for(let side of [-1,1]){
      const end=tip(side<0?1:.86,side*.226,h+side*.153);
      rod(elbow,end,.063*scale,branch);
      const size=(.736+rand()*.311)*scale;
      foliage(end,size,size*.517,size*.897,leaf[(j+(side<0?0:2))%5]);
    }
    foliage(tip(.774,.06,h+.253),scale*.93,scale*.468,scale*.823,leaf[1+j%5]);
  }
  foliage(trunk[5],scale*1.273,scale*.651,scale*.987,leaf[1]);
  solid(ellipse(u,v,.532,.514,8),entry+.49+scale*5.72);
  solid(ellipse(u,v,3.411*scale,3.316*scale,10),entry+.49+6.266*scale,entry+.49+2.41*scale);
}
for(let k of [-7.461,.986]){
  box(k-1.371,k+1.37,entry-.04,entry+.374,-8.3,4.79,white);
  box(k-1.178,k+1.178,entry+.334,entry+.451,-8.13,4.621,grass);
  // Narrow coping and returns above a shadow line.
  for(let s of [-1,1]){
    const e=k+s*1.286;
    box(e-.131,e+.131,entry+.328,entry+.488,-8.334,4.81,stone);
    const w=s<0?-8.236:4.691;
    box(k-1.154,k+1.154,entry+.309,entry+.483,w-.128,w+.131,stone);
  }
  for(let j=0;j<19;j++){
    const z=-7.644+j*.648,side=j%2===0?-1:1;
    const c=leaf[(j+2)%6],s=.517+rand()*.173;
    foliage([k+side*.534,entry+.632,z],s,.279+rand()*.254,s*.948,c);
    if(j%2===0)foliage([k+.545,entry+.553,z+.14],.54,.293,.693,grass);
  }
  solid(rect(k-1.417,k+1.418,-8.366,4.849),entry+1.107);
}
redPine(-7.461,1.14,1.145,.471);
redPine(.986,-3.18,.852,2.317);

// The younger trees along the pavement have smaller, upright crowns.
// Three timber legs and a low slatted seat share the edge of each bed.
function streetTree(u,v,s,slats=true){
  const y=entry,oak=0x876440;
  box(u-1.036,u+1.036,y-.139,y+.095,v-1.027,v+1.027,grey);
  box(u-.889,u+.889,y+.084,y+.119,v-.882,v+.884,0x78674a);
  const foot=[u,y+.095,v],fork=[u+.103,y+2.733*s,v-.127];
  rod(foot,fork,.153,bark);
  rod(fork,[u-.144,y+5.483*s,v+.091],.092,branch);
  for(let j=0;j<3;j++){
    const angle=.21+j*PI*2/3;
    const p=(radius,h)=>[u+radius*cos(angle),y+h,v+radius*sin(angle)];
    const joint=p(.297,1.49);
    rod(p(.884,.083),p(.25,1.666),.063,oak);
    rod(joint,[u+.045,y+1.493,v-.073],.051,branch);
  }
  for(let j=0;j<6;j++){
    const a=j*2.401,r=(1.229-j*.087)*s;
    const end=[u+r*cos(a),y+(3.625+j*.36)*s,v+r*sin(a)];
    const start=j<3?fork:[u+.014,y+3.632*s,v-.064];
    rod(start,end,.074,branch);
    const k=.663+.187*rand();
    foliage(end,k*s,k*s*1.568,k*s*.927,j%2?leaf[5]:0x729040);
    foliage([end[0]-.118,y+(4.178+j*.338)*s,end[2]+.166],.77*s,.731*s,.63*s,0x84a145);
  }
  foliage([u-.121,y+5.817*s,v],.819*s,1.016*s,.765*s,0x729744);
  if(slats){
    for(const t of [-.779,.779])
      box(u+t-.077,u+t+.077,y-.058,y+.421,v+1.062,v+1.416,iron);
    for(let j=0;j<4;j++){
      const k=v+1.016+j*.119;
      box(u-1.038,u+1.038,y+.417,y+.494,k,k+.097,oak,0,{bottom:true});
    }
  }
  solid(rect(u-1.049,u+1.049,v-1.039,v+(slats?1.487:1.039)),y+(slats?.512:.122));
  solid(ellipse(u,v,.666,.655,8),y+2.746*s,y+.482);
  solid(ellipse(u,v,1.914*s,1.917*s,9),y+6.79*s,y+2.57*s);
}
// Two mapped seats were inside the estimated planting beds. Set
// those beds back and use the mapped seats in place of the slats.
const eastSeats=[[66.24,-13.61,1.187,true],[66.33,-24.43,1.058,false]];
for(const tree of [[1.718,23.264,.966],[10.846,23.256,1.142],[22.131,22.127,.897],
  [66.712,-2.753,.973],...eastSeats.map(([u,v,s])=>[u,v+1.34,s,false]),[66.69,32.182,1.073]])
  streetTree(...tree);

for(const [u,v] of [[-13.71,23.829],[-6.48,23.829],[17.441,22.54],[6.201,-17.541],[35.778,-17.541]]){
  box(u-1.849,u+1.849,entry-.01,entry+.384,v-.288,v+.288,steel);
  for(let j=0;j<5;j++){
    const k=v-.404+j*.165;
    box(u-1.945,u+1.945,entry+.382,entry+.461,k,k+.147,0x976740);
  }
  solid(rect(u-1.958,u+1.958,v-.432,v+.438),entry+.466);
}

// These benches are on the raised plaza. The ground layer will
// leave the plaza clear, so seat them on the paving in this model.
// Positions follow data/grounds/points.json.gz (OpenStreetMap via
// Overture Maps). Backs and finishes are estimated. Keep the ends
// off the sloping returns and leave the diagonal to the doors open.
function plazaBench(u,v,yaw,back=true,base=entry){
  const seat=frame(u,v,yaw);
  const oak=0xa57345;
  for(const x of [-.62,.62])
    seat.box(x-.085,x+.085,base-.026,base+.394,-.282,.201,iron);
  for(let i=-1;i<=1;i++){
    const z=i*.151;
    seat.box(-.85,.85,base+.387,base+.45,z-.069,z+.069,
      i===0?oak:0x996841,0,{bottom:true});
  }
  if(back){
    seat.box(-.847,.847,base+.382,base+.865,-.294,-.235,oak,0,{bottom:true});
    for(const h of [.552,.712])quad(seat.front(-.845,.845,base+h,base+h+.013,-.233),0x563a24);
  }
  seat.barrier(-.855,.855,-.3,.227,base+(back?.867:.453));
}
for(const [u,v,yaw] of [
  [-26.58,17.3,1.0795],[-28.13,20.91,1.0795],
  [-11.04,-16.74,1.494],[-10.04,-12.52,1.494],
  [-8.78,-24.56,2.279],[-16.26,-27.91,2.267],
  [66.76,-17.18,PI/2],[66.85,-27.64,PI/2],
  [71.36,-23.65,-PI/2],[71.61,-12.71,-PI/2],
  [71.63,-16.28,-PI/2],[71.62,-27.36,-PI/2]
])plazaBench(u,v,yaw);
for(const [u,v,,back] of eastSeats)plazaBench(u,v,PI,back);
plazaBench(-8.22,46.72,PI,false,landing);
plazaBench(-4.25,46.93,PI,false,landing);
plazaBench(-5.23,-22.26,2.267,false);
{
  const seat=frame(-12.45,-26.53,2.267);
  seat.box(-.73,.73,entry-.02,entry+.45,-.242,.242,stone);
  seat.barrier(-.74,.74,-.25,.25,entry+.452);
}

// Three art locations follow the same survey. Only the positions
// are mapped. The arch, folded metal and pier relief are new designs.
// Set the feet of the arch either side of the crossing.
{
  const arch=frame(64.005,10.655,Math.atan2(-2.67,1.75));
  const r=hypot(.875,1.335),spring=entry+1.984;
  const face=0x317b8c,edge=0xa8ced1;
  for(const p of [-r,r]){
    arch.box(p-.21,p+.21,entry-.061,entry+.192,-.231,.231,slate);
    arch.barrier(p-.224,p+.224,-.239,.239,spring+.143);
  }
  const section=(a,h)=>{
    const point=(t,w)=>arch.xyz([(r+t)*cos(a),h+(1.284+t)*sin(a),w]);
    return [point(.123,.154),point(-.123,.154),point(-.123,-.154),point(.123,-.154)];
  };
  // An inlaid light strip between the two metal edges stays visible
  // from both approaches. Split the skin along the strip to avoid
  // drawing a second face over it.
  function band(A,B,C,D){
    const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
    const l=mix(A,D,.371),m=mix(B,C,.371),p=mix(A,D,.629),q=mix(B,C,.629);
    quad([A,B,m,l],face);
    lit([l,m,q,p],'warm');
    quad([p,q,C,D],face);
  }
  let prev=section(0,entry+.16);
  for(let i=0;i<=15;i++){
    const a=min(i,14)*PI/14;
    const next=section(a,i===15?entry+.16:spring);
    const [A,B,C,D]=prev,[E,F,G,H]=next;
    band(A,E,F,B);
    band(C,G,H,D);
    quad([A,D,H,E],edge);
    if(i>=5&&i<=10)lit([B,F,G,C],'warm');
    else quad([B,F,G,C],alloy);
    if(i>0&&i<15){
      const t=(i-1)*PI/14;
      const x=(p,w)=>(r+w)*cos(p),y=(p,w)=>spring+(1.284+w)*sin(p);
      arch.barrier(min(x(a,-.135),x(a,.135)),max(x(t,-.135),x(t,.135)),
        -.17,.17,max(y(a,.136),y(t,.136)),min(y(a,-.14),y(t,-.14)));
    }
    prev=next;
  }
}

// Opposed folds pick up the light under the canopy. Each sheet
// turns back at its head and the centre line stays clear.
for(const [u,s,h] of [[52.76,1,2.71],[55.24,-1,3.38]]){
  const fold=frame(u,-1.97,s*.346);
  fold.box(-.368,.368,entry-.061,entry+.254,-.379,.379,slate);
  fold.box(-.133,.133,entry+.226,entry+h,-.137,.137,0xad562e);
  for(const k of [-1,1]){
    const a=fold.xyz([-.298*k,entry+.226,.228*s*k]);
    const d=fold.xyz([.271*k,entry+h-.162,.153*s*k]);
    rod(a,d,.084,k===s?alloy:0xd58d4a);
    rod(d,fold.xyz([0,entry+h-.056,0]),.077,steel);
    const lens=fold.front(-.037,.037,entry+.31,entry+h-.115,.141*k);
    lit(k>0?lens:lens.reverse(),'warm');
  }
  fold.barrier(-.387,.387,-.389,.389,entry+h+.019);
}
// A narrow bronze panel wraps the base of the gallery pier.
box(48.947,49.346,entry+.545,entry+2.113,11.987,12.357,iron,0,{bottom:true});
for(let j=0;j<7;j++){
  const m=entry+.621+j*.201,w=.058+.061*(.5+.5*sin(j*1.03));
  box(48.933-j*.009,48.97,m,m+.151,12.172-w,12.172+w,j%2?0xb76f34:0xe3bc7e,0,{bottom:true});
  lit([[48.942,m,12.013],[48.942,m,12.037],[48.942,m+.151,12.037],[48.942,m+.151,12.013]],'warm');
}
solid(rect(48.866,49.348,11.983,12.361),entry+2.12);

// Short curved heads light the terrace, one on each side of the walk.
function lamp(u,v,s){
  const h=entry+4.078;
  prism(b,ellipse(u,v,.176,.176,8),entry-.116,entry+.387,iron);
  prism(b,ellipse(u,v,.074,.074,8),entry+.343,h,steel);
  const point=(dx,dy)=>[u+s*dx,h+dy,v];
  rod(point(0,-.438),point(.226,.139),.064,iron);
  rod(point(.226,.139),point(.527,.16),.056,iron);
  rod(point(.527,.16),point(.719,-.067),.047,slate);
  const x=u+.719*s;
  prism(b,ellipse(x,v,.223,.223,8),h-.168,h-.063,0x406a89,{bottom:true});
  const shade=ellipse(x,v,.164,.164,8);
  for(let j=0;j<shade.length;j++){
    const [a,z]=shade[j],[d,w]=shade[(j+1)%shade.length];
    lit([[d,h-.335,w],[a,h-.335,z],[a,h-.166,z],[d,h-.166,w]],'warm');
  }
  prism(b,ellipse(x,v,.174,.174,8),h-.381,h-.331,slate,{bottom:true});
  solid(rect(u-.183,u+.183,v-.183,v+.183),h+.056);
  solid(rect(min(x,u)-.241,max(x,u)+.241,v-.236,v+.236),h+.229,h-.455);
}
for(let [u,v,s] of [[5.893,-10.49,1],[5.881,5.351,1],[36.876,4.38,-1],
  [36.889,-10.492,-1],[-14.061,21.984,1],[60.922,-6.798,1]])
  lamp(u,v,s);

await writeOffice({id,name,title:'Hanam Culture and Art Center',gu:'경기 하남시',
  x,z,ry,top,deck:entry,dem:27,groundOffset:[0,0,0],plan,coll,plat,viewColl,viewWalls,
  treeOffset:[0,0],treeRadius:35.22,far,excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  walls:far.map(()=>0),radius:106,...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Main auditorium, exhibition gallery, small theatre, lower court and east colonnade generated by scripts/gen-hanam-arts-center.mjs. OpenStreetMap contributors (ODbL), ways 468784016, 468784017 and 468784018. Approximate levels, facade, lighting, paving and openings. See audit/regional-landmarks/hanam-arts-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-47,-13,38.53,'대극장'],[-17,11,26.67,'진입로'],[23,36,27.66,'소극장'],
  [30,-24,28.7,'전시장'],[53,-11,23.47,'회랑'],[61,18,24.86,'광장']
]);
