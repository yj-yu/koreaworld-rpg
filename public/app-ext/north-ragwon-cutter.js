// Stations along the keel, half beam at the rail, freeboard.
// The sheer rises towards a closed foredeck over a narrow stem.
import {rod,ring} from './north-moorings.js';
const orange=0xd95b2d,white=0xf5f3e4,tar=0x313a42,oak=0x785437;
export const stations=[[-5.62,.996,1.279],[-5.085,1.236,1.175],[-4,1.393,1.066],
  [-2.1,1.483,1.032],[-.5,1.508,1.042],[1.5,1.482,1.098],[3.35,1.344,1.193],
  [4.417,1.062,1.326],[5.446,.694,1.555],[6.167,.252,1.708],[6.539,.051,1.764]];
export const planks=.48;
const painted=[0x354349,tar,0xc3c7c2,white,orange,0xe27a41,orange,white,0x839394];

function section([x,d,y],s){
  const t=x>4?(x-4)*.39:0,z=s*d;
  return [[x-t,-.528,0],[x-t,-.231,z*.592],[x-t*.67,.194,z*.764],
    [x-t*.548,.272,z*.799],[x,y-.211,z*.972],[x,y-.066,z],
    [x,y+.011,z*1.012],[x,y+.011,z*.918],[x,y-.216,z*.917],
    [x-t*.282,planks,z*.789]];
}
function link(k,p,q){
  for(let j=0;j<painted.length;j++){
    k.face(p[j],q[j],q[j+1],p[j+1],painted[j],null,j===3?.663:.889);
  }
}
function end(k,item){
  const left=section(item,1),right=section(item,-1);
  for(let i=2;i<=6;i++)k.face(left[i-1],right[i-1],right[i],left[i],painted[i-1]);
  k.face(left[0],left[1],right[1],null,tar);
}
function deck(k,a,b,i){
  const p=section(a,1),q=section(b,1),r=section(a,-1),t=section(b,-1);
  k.face(p[9],q[9],t[9],r[9],i%2?0x878d88:0x929489);
  if(i<2||i>=6){
    k.face(p[7],q[7],t[7],r[7],i>3?0xe47132:0xce6937);
    if(i===1)k.face(q[9],t[9],t[7],q[7],white);
    if(i===6)k.face(p[9],r[9],r[7],p[7],white);
    return;
  }
  for(const v of [p,r])rod(k,v[8],v[9],.042,white);
}

export function* cutter(k){
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    for(const s of [1,-1])link(k,section(a,s),section(b,s));
    deck(k,a,b,i-1);
    if(i%3===0)yield;
  }
  end(k,stations[0]);end(k,stations.at(-1));
  k.box(-4.48,1.169,0,.726,.134,1.211,oak);
  k.box(-4.48,1.263,0,.814,.068,1.287,0xbda682);
  for(const x of [-3.21,.938,2.79]){
    k.box(x,.686,0,.235,.4,1.976,white);
    k.box(x,.912,0,.347,.094,2.198,0xa47c50);
  }
  for(const x of [-4.91,4.37]){
    for(const s of [-1,1]){
      const q=x<0?1.236:1.11;
      k.box(x,1.47,q*s,.041,.712,.051,tar);
      rod(k,[x,1.697,q*s],[x,1.431,1.285*s],.029,0xb59264);
      ring(k,x,1.125,1.299*s,.313,.082);
    }
    yield;
  }
  ring(k,-3.92,1.494,-.615,.296,.087,true);
  for(const x of [-4.915,4.975]){
    k.barrel(x,.227,[[1.217,.095,tar],[1.76,.083]],7);
    k.box(x,1.721,.228,.455,.068,.091,tar);
  }
  k.box(4.067,1.38,.274,1.022,.134,.813,0x9d542d);
  k.box(4.066,1.488,.274,1.074,.098,.852,0xd67942);
  // A steering post with a little shield at the stern.
  k.box(-3.59,1.092,.752,.49,1.25,.572,0xe5e8df);
  k.box(-3.59,1.773,.752,.59,.126,.654,tar);
  k.box(-3.606,1.807,.578,.145,.062,.335,0xb6d6cc);
  for(const s of [-1,1]){
    rod(k,[-3.808,1.798,.752+s*.294],[-3.72,2.106,.752+s*.294],.023,white);
    k.box(-3.788,1.939,.752+s*.269,.057,.241,.052,tar);
  }
  k.box(-3.762,1.987,.752,.059,.263,.497,0x567783);
  yield;
}

export function* equipment(k){
  // The long spar follows the bright line above the crew in the photograph.
  for(const x of [-3.2,2.78]){
    rod(k,[x,.914,1.011],[x,3.57,1.068],.027,0xbab8aa);
    rod(k,[x,1.12,.531],[x,2.126,1.045],.021,tar);
    rod(k,[x,3.41,1.068],[x-1.22,1.076,1.228],.014,0x87705d);
  }
  rod(k,[-3.551,3.522,1.068],[3.119,3.522,1.068],.034,white);
  rod(k,[-3.2,3.553,1.068],[-5.11,1.21,.642],.011,oak);
  rod(k,[2.78,3.553,1.068],[5.762,1.697,.383],.011,oak);
  yield;
  for(let j=0;j<4;j++){
    const x=-2.683+.788*j;
    const z=.711;
    k.box(x,.537,z,.691,.128,.619,0x345556);
    for(const s of [-1,1]){
      k.box(x,.716,z+s*.281,.693,.259,.062,0x3c8087);
      k.box(x+.309*s,.716,z,.072,.281,.543,0x4a8388);
      k.box(x,.85,z+s*.278,.724,.049,.081,0x589496);
      for(let n=-1;n<=1;n++)k.box(x+n*.168,.71,z+s*.313,.027,.238,.034,0x245960);
    }
    for(const s of [-1,0,1]){
      k.barrel(x+s*.142,z+.071*s,[[.62,.106,0xcc996c],[.764,.117,0xcf9a64],[.85,.057]],6);
    }
    yield;
  }
}
