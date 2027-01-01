// The outline belongs to OSM w1292285221. The game already supplies
// the walls and pitched roof of this mapped pumping station. The
// colours of the yard and doors come from photographs of a
// Sindo equipment shed. The plinth is modelled on another pump house.
import {tractor} from './north-sindo-tractor.js';
import {rod,ring} from './north-moorings.js';
import {chalk,cane,mud} from './north-sindo-paint.js';

const blue=0x3181ab,edge=0x255777,rail=0x434f56;
const white=0xebe4d6,concrete=0xbbc1b8,reed=0xc2955c;

function panes({box},x,h,z,w,d){
  box(x,h,z,w+.151,d+.17,.118,0xe7e1d3);
  box(x,h,z-.066,w,d,.041,0x376077);
  for(let i=0;i<3;i++){
    const u=x+(i-1)*w/3;
    box(u,h+d*.25,z-.091,w/3-.048,d*.438,.013,0x789cae);
    box(u,h-d*.25,z-.09,w/3-.048,d*.444,.011,0x243d46);
  }
  for(const k of [-.5,-1/6,1/6,.5])box(x+k*w,h,z-.091,.046,d+.016,.061,blue);
  for(const a of [-.5,0,.5])box(x,h+a*d,z-.092,w+.063,.049,.066,blue);
  box(x,h-d*.5-.089,z-.056,w+.28,.097,.331,concrete,chalk);
}

function entrance(kit,x,h0,h1,w){
  const {box}=kit,h=h1-h0,y=(h0+h1)*.5;
  box(x,y,.024,w+.071,h+.035,.159,0x1f3139);
  for(const k of [-1,1]){
    const a=x+k*w*.248;
    box(a,y,-.077,w*.491,h-.073,.08,blue);
    for(let i=0;i<8;i++){
      box(a+(i-3.5)*w*.0587,y,-.132,.044,h-.082,.029,i%2?0x4a95b8:0x3689ab);
    }
    box(a,y-h*.369,-.157,w*.476,h*.202,.036,0x276484);
    for(const b of [-.472,0,.472])box(a,y+h*b,-.169,w*.496,.066,.056,edge);
    for(const b of [-.238,.238])box(a+w*b,y,-.164,.054,h-.069,.066,edge);
    rod(kit,[x+k*.101,y-.159,-.221],[x+k*.101,y+.159,-.221],.023,rail);
    for(const j of [-1,1])box(x+k*.101,y+j*.141,-.196,.056,.052,.077,rail);
    box(x+k*(w*.5+.069),y,-.05,.144,h+.146,.238,white);
  }
  box(x,h1+.037,-.081,w+.367,.123,.32,rail);
  box(x,h1+.124,-.182,w+.618,.061,.622,blue);
}
export function* yard(kit,ground,block){
  kit.place(0,0,11.845,-.371);
  const {box}=kit;
  box(.757,6.362,-.066,21.76,.126,.31,edge);
  box(.757,6.396,-.18,21.83,.064,.158,blue);
  for(let i=0;i<5;i++){
    const x=-9.637+i*5.193;
    box(x,4.311,.061,.237,3.874,.295,white,chalk);
    box(x,2.302,.037,.279,1.335,.347,concrete,chalk);
  }
  for(let j=0;j<2;j++){
    entrance(kit,-7.026+j*5.18,1.641,5.711,4.049);
    yield;
  }
  // A raised plinth and a narrow painted course under the windows.
  box(4.409,2.183,.016,8.039,1.279,.196,0x879193,chalk);
  box(4.409,2.853,-.053,8.029,.092,.208,concrete,chalk);
  box(4.409,2.964,-.061,8.017,.066,.121,0x9c594e);
  for(let j=0;j<3;j++)panes(kit,2.843+j*2.16,4.427,0,1.694,1.782);
  entrance(kit,9.587,2.497,5.206,1.672);
  // Low wall and a rolled screen outside the three windows.
  for(const side of [-1,1]){
    const x=side<0?-9.905:11.286;
    rod(kit,[x,6.386,-.16],[x,2.72,-.16],.048,0x73868c);
    rod(kit,[x,2.72,-.16],[x,2.579,-.363],.052,edge);
    for(let k=0;k<4;k++)box(x,3+k,-.153,.15,.06,.146,edge);
    box(x,2.121,-.36,.348,.851,.476,concrete,chalk);
  }
  kit.place(0,0,0,0);
  const yaw=-3;
  for(let i=0;i<4;i++){
    const u=1.817+i*1.639,v=9.166-i*.086;
    const y=ground(u,v);
    kit.place(u,y,v,yaw);
    box(0,.154,0,1.636,.435,.281,concrete,chalk);
    box(0,.388,0,1.652,.114,.327,white,chalk);
    box(0,.929,.011,1.643,1.106,.104,0xfff2dc,cane);
    for(let j=0;j<23;j++){
      const x=(j-11)*.0699,h=1.146+.137*Math.sin(28*i+17*j);
      const y=.461+h,col=j%2?reed:0xe1bd83;
      // The back of each cane sits against the woven panel.
      kit.front(x,y-.5*h,.068,.048,h,col);
      kit.face([x-.024,.461,.039],[x-.024,.461,.068],[x-.024,y,.068],[x-.024,y,.039],col);
      kit.face([x+.024,.461,.068],[x+.024,.461,.039],[x+.024,y,.039],[x+.024,y,.068],col);
      kit.face([x-.024,y,.068],[x+.024,y,.068],[x+.024,y,.039],[x-.024,y,.039],col);
    }
    for(const f of [.589,1.303])box(0,f,-.067,1.666,.056,.059,0x90683c);
    box(-.803,.91,-.071,.086,1.499,.094,0x8a6945);
    block(u,v,.821,.172,1.626,yaw);
    yield;
  }
  kit.place(0,0,0,0);
  for(let j=0;j<5;j++)for(let i=0;i<13;i++){
    const p=(a,b)=>{
      const x=-10.553+a*1.723+.087*Math.cos(b*4+a*13);
      const z=4.974+b*1.397+.179*Math.sin(a*6.995+b*3.2);
      return [x,ground(x,z)+.056,z];
    };
    kit.face(p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j),i%2?0xebded3:0xe6ded3,mud);
  }
  for(const u of [-7.91,-6.237,-2.731,-.954]){
    for(let i=0;i<6;i++){
      const p=(u,v)=>[u,ground(u,v)+.069,v];
      const x=u+.243*Math.sin(u*.63+i*.248),v=5.03+i*1.074;
      kit.face(p(x-.151,v),p(x+.151,v),p(x+.151,v+1.074),p(x-.151,v+1.074),
        0xa7a59a,mud);
    }
  }
  yield;
  yield* elevations(kit);
  walk(kit,ground);
  cart(kit,ground,block);
  yield* tractor(kit,ground,block);
}

function cart(kit,ground,block){
  const x=5.038,z=7.519,y=ground(x,z)+.063;
  const rust=0x91493b,wood=0x9b7953;
  kit.place(x,y,z,0);
  const {box}=kit;
  for(const k of [-1,1]){
    const w=.473*k,h=.331+ground(x,z+w)-ground(x,z);
    ring(kit,-.069,h,w,.296,.048);
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8;
      rod(kit,[-.069,h,w],[-.069+.296*Math.cos(a),h+.296*Math.sin(a),w],.009,rail);
    }
    box(-.069,h,w,.084,.084,.171,rust);
    box(-.05,.463,k*.361,1.487,.092,.061,rust);
    for(const u of [-.766,.668])box(u,.704,k*.376,.069,.472,.066,rust);
    box(-.049,.841,k*.375,1.49,.147,.066,wood);
    box(-.049,.648,k*.375,1.49,.117,.065,wood);
    box(-.582,.259,k*.279,.053,.541,.048,rail);
    rod(kit,[.517,.488,k*.333],[1.85,.831,k*.279],.034,rust);
    rod(kit,[1.841,.831,k*.279],[2.138,.907,k*.262],.035,rail);
  }
  for(let i=0;i<6;i++)box(-.047,.517,(i-2.5)*.121,1.447,.047,.117,i%2?wood:0xbb9267);
  for(const k of [-1,1])for(const h of [.841,.648])
    box(k*.715-.049,h,0,.055,.129,.694,wood);
  box(-.069,.347,0,.063,.064,.855,rail);
  block(x-.054,z,.759,.512,1.028);
  for(const k of [-1,1])block(x+1.412,z+.288*k,.737,.061,1.039);
  kit.place(0,0,0,0);
}

// Continue the concrete course around the three unseen walls.
// Tall lights and gable vents are estimates within the mapped shell.
function* elevations(kit){
  const {box,front}=kit;
  for(const [u,v,a,w,n] of [[1.032,23.61,179.866,21.3,7],
    [-9.94,17.79,-91.32,11.213,3],[11.778,17.728,88.764,11.353,3]]){
    kit.place(u,0,v,a);
    box(0,2.06,.022,w,1.566,.16,0x889193,chalk);
    front(0,2.933,-.081,w,.076,0x9c594e);
    box(0,6.332,-.022,w,.114,.191,edge);
    for(let j=0;j<n;j++){
      const x=(j+.5-n*.5)*(w-.728)/n;
      front(x,4.617,-.074,2.054,1.512,blue);
      for(const k of [-1,1]){
        front(x+.474*k,4.857,-.101,.896,.881,0x638397);
        front(x+.474*k,4.144,-.101,.896,.412,0x29435a);
      }
      box(x,3.811,-.081,2.251,.097,.253,white);
    }
    if(n===3){
      box(0,7.217,-.018,1.741,.866,.188,edge);
      for(let j=0;j<6;j++)box(0,6.923+j*.117,-.113,1.602,.072,.106,0x5489a4);
      for(const k of [-1,1])rod(kit,[0,8.601,-.067],[k*5.63,6.536,-.067],.059,blue);
    }
    yield;
  }
  kit.place(0,0,0,0);
}

// A narrow service walk joins the three sides of the plinth.
function walk({face},ground){
  const p=(x,z)=>[x,ground(x,z)+.063,z];
  function paving(x,z,u,v,n,m){
    const at=(i,j)=>p(x+(u-x)*i/n,z+(v-z)*j/m);
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const tone=(i+j)%3?0xbbb8ad:0xc5c1b9;
      face(at(i,j+1),at(i+1,j+1),at(i+1,j),at(i,j),tone,chalk,.943);
    }
  }
  paving(-11.974,11.582,-9.56,25.701,1,9);
  paving(-9.56,23.334,11.457,25.701,14,1);
  paving(11.457,11.582,13.635,25.701,1,9);
}
