// Two dispensers, cups and a tray on the folding counter. The left tap
// points diagonally into the tent so the vendor can reach its handle.
import {rod} from './north-moorings.js';

const {sin,cos,PI}=Math;
const white=0xf0eedc,steel=0xb9c4c1,dark=0x525e64,blue=0x375484,ink=0x202938;
const lemon=0xdca335,mint=0x8dbdb3,lime=0x868d40,orange=0xde8023;
const plank=0xad8052,edge=0x7b5439,straw=0xceb282;

function table(kit,x,y,z,w,d,c){
  const {box}=kit;
  box(x,y-.029,z,w,.058,d,c);
  for(const a of [-1,1]){
    const u=x+a*(w*.5-.07),k=d*.5-.057;
    for(const b of [-1,1]){
      rod(kit,[u+b*.016,.013,z-b*k],[u+b*.016,y-.048,z+b*k],.014,dark);
      box(u+b*.016,.019,z-b*k,.087,.038,.063,ink);
    }
    box(u,.25,z,.039,.028,d*.591,steel);
  }
}

function urn(kit,x,z,juice){
  const {barrel,box}=kit;
  barrel(x,z,[[.923,.14,ink],[.985,.15,steel],[1.037,.13,blue],[1.141,.123,dark],
    [1.175,.151,steel],[1.194,.156,juice],[1.407,.151,0xb1c6bc],
    [1.482,.15,dark],[1.504,.165,steel],[1.522,.089,dark],[1.53,.044],
  ],16);
  barrel(x,z,[[1.525,.031,ink],[1.548,.038]],9);
  for(const s of [-1,1]){
    const v=[x+.131*s,1.216,z];
    rod(kit,v,[x+.149*s,1.439,z],.009,steel);
    box(x+.164*s,1.327,z,.026,.134,.025,dark);
  }
  // Slim highlights along both glass drums.
  box(x-.051,1.325,z+.149,.018,.227,.006,0xdce2cc);
  box(x-.028,1.372,z+.153,.007,.151,.006,white);
}

function cups(kit,x,z){
  kit.barrel(x,z,[[.925,.039,steel],[1.062,.049,white],[1.069,.051]],10);
  for(let j=0;j<6;j++){
    const y=1.071+j*.012;
    kit.barrel(x,z,[[y-.006,.048,j===3?mint:white],[y,.053,steel],[y+.005,.054]],10);
  }
}

function fruit(kit,x,y,z){
  const {box,barrel}=kit;
  box(x,y+.013,z,.592,.025,.385,edge);
  for(const s of [-1,1]){
    box(x,y+.049,z+s*.19,.615,.078,.016,plank);
    box(x+s*.297,y+.055,z,.02,.089,.369,straw);
  }
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
    const X=x+(i-2)*.109+.008*cos(i*j),Z=z+.108*(j-1)+.005*sin(i+j);
    const h=y+.097+.009*cos(i*8+j*16);
    const c=[lemon,0xe4b654,orange,0xd67328][(j*7+i)%4];
    barrel(X,Z,[[y+.024,.026,0x9f4a25],[h-.026,.047,c],[h,.048,c],
      [h+.02,.028,lime],[h+.021,.008]],7);
  }
}

export function counter(kit){
  const {box,barrel}=kit;
  table(kit,0,.925,.666,2.47,.614,0xadc5c7);
  box(0,.891,.965,2.475,.063,.036,steel);
  urn(kit,-.417,.584,lemon);
  urn(kit,-.878,.651,0xa35a42);
  rod(kit,[-.337,1.197,.493],[-.176,1.197,.343],.019,dark);
  rod(kit,[-.176,1.213,.343],[-.176,1.158,.343],.021,steel);
  rod(kit,[-.878,1.199,.542],[-.878,1.199,.42],.016,dark);
  box(-.878,1.216,.419,.084,.031,.031,blue);
  box(-.878,1.173,.419,.035,.053,.036,steel);
  for(const x of [.488,.621,.754])cups(kit,x,.511);
  // A dark tray catches spills. Keep the rim clear of the moving cup.
  box(.086,.938,.557,.592,.026,.349,dark);
  box(.086,.954,.557,.55,.007,.311,ink);
  barrel(1.044,.498,[[.926,.083,blue],[1.065,.089,steel],[1.09,.088]],12);
  for(let i=0;i<11;i++){
    const a=i*2*PI/11,h=1.197+.044*cos(9*a);
    rod(kit,[1.044,1.063,.498],[1.044+.102*cos(a),h,.498+.114*sin(a)],.006,i%2?steel:mint);
  }
  fruit(kit,.862,.925,.799);
}

export function stand(kit){
  const {box,barrel}=kit;
  table(kit,3.248,.714,.316,1.53,.618,plank);
  for(let j=0;j<4;j++)box(3.248,.724,.096+.15*j,1.538,.021,.142,j%2?plank:straw);
  fruit(kit,2.886,.735,.339);
  fruit(kit,3.58,.735,.316);
  // Folding chair on the side of the umbrella pole.
  const x=2.604,z=-.467;
  for(const s of [-1,1]){
    const u=x+.183*s;
    rod(kit,[u,.012,z+.19],[u,.424,z-.156],.015,dark);
    rod(kit,[u,.012,z-.19],[u,.424,z+.156],.015,dark);
    rod(kit,[u,.4,z-.165],[u,.812,z-.246],.014,dark);
    box(u,.012,z-.19,.054,.024,.047,ink);
    box(u,.012,z+.19,.054,.024,.047,ink);
  }
  box(x,.416,z,.389,.038,.344,blue);
  box(x,.727,z-.224,.416,.136,.027,blue);
  // Insulated box with a bent carrying handle.
  barrel(3.792,-.543,[[0,.209,ink],[.026,.216,mint],[.433,.237,white],
    [.482,.236,blue],[.522,.239,white],[.53,.14]],14);
  for(const s of [-1,1]){
    rod(kit,[3.792+s*.221,.31,-.543],[3.792+s*.243,.622,-.604],.011,steel);
  }
  rod(kit,[3.549,.622,-.604],[4.035,.622,-.604],.014,dark);
}
