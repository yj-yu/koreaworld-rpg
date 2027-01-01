// Hip and gable caps, exposed rafter tails, high windows, blind
// panels and the balustrade. Work in metres along the front balcony.
import {bay,pitch,front,ridge,slope} from './north-sinhung-form.js';
import {doors,high,low,tiles,lattice,tails,rail} from './north-sinhung-paint.js';
import {rod} from './north-moorings.js';

const signs=[-1,1],ivory=0xf7f2db,pale=0xe1d3ae,sand=0xc9bda3,grey=0x92866a;
const dark=0x24423c,bark=0x685d44,teal=0x306154,white=0xffffff;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const up=([x,y,z],h)=>[x,y+h,z];

// Match the worker's diagonal. Separate normals through the bend in
// the tiles so that the turn of the eave catches the afternoon light.
function skin({face},a,b,c,d,col,[x,y,w,h]){
  face(a,b,c,null,col,[x,y,w,h]);
  face(c,d,a,null,col,[x+w,y+h,-w,-h]);
}

function roof(kit,r,j,end,side){
  const [,,w,run,h]=r,{point,at,apex,y}=slope(r,end,side);
  const line=(a,b,r,c)=>rod(kit,a,b,r,c);
  function rafters(a,b,along){
    const n=Math.max(1,Math.round(along/3.3));
    for(let i=0;i<n;i++){
      const l=mix(a,b,i/n),p=mix(a,b,(i+1)/n);
      kit.face(up(l,-.36),up(p,-.36),up(p,-.063),up(l,-.063),ivory,tails);
    }
    line(a,b,.093,dark);
    line(up(a,-.354),up(b,-.354),.052,bark);
  }
  const e=point(1,0),k=point(1,.36),m=point(1,.67),lip=at(w,h,0);
  const fold=at(w-1.9944,y(.36,1),0);
  const a=([u,b,v])=>[u,b+.065,v];
  if(j<4){
    for(const [l,p]of [[0,.78],[.78,1]]){
      for(const [b,t]of [[0,.36],[.36,.67],[.67,1]])
        skin(kit,a(point(l,b)),a(point(p,b)),a(point(p,t)),a(point(l,t)),white,tiles);
      rafters(at(w*l,y(0,l),run+.036),at(w*p,y(0,p),run+.036),w*(p-l));
      line(up(point(l,1),.47),up(point(p,1),.47),.105,teal);
    }
    skin(kit,a(lip),a(fold),a(k),a(e),white,tiles);
    rafters(at(w+.047,h,0),at(w+.047,y(0,1),run),run);
  }
  const edge=(p,off)=>{
    const q=at(.087,off,0),o=at(0,0,0);
    return p.map((v,i)=>v+q[i]-o[i]);
  };
  const pane=(p,q,r)=>{
    const A=edge(p,0),B=edge(q,0),C=edge(r,0);
    kit.face(A,B,C,null,white,lattice);
    line(A,B,.11,ivory);
  };
  pane(k,fold,m);
  pane(fold,m,apex);
  for(const [p,q]of [[e,k],[k,m],[m,apex]]){
    const b=edge(p,.024),d=edge(q,.024);
    kit.face(b,d,up(d,.336),up(b,.336),ivory);
    line(up(b,.349),up(d,.349),.128,teal);
    line(up(b,-.057),up(d,-.057),.067,dark);
    if(j<4&&p!==e)line(up(b,-.312),up(d,-.312),.102,pale);
  }
  if(j>=4||side<0)return;
  // Raised cap at the end of the main ridge.
  const knob=at(w-.88,apex[1]+.73,0);
  line(up(apex,.089),knob,.235,dark);
  line(knob,at(w-1.23,apex[1]+.842,0),.162,teal);
}

function bayFront(kit,i){
  const {box,front:pane}=kit;
  const u=bay(i);
  box(u,.214,49.16,.931,.423,.931,sand);
  box(u,.621,49.16,.796,.398,.788,pale);
  box(u,3.769,49.16,.871,.167,.837,pale);
  box(u,4.065,49.16,1.03,.399,1.155,sand);
  for(const y of [5.04,9.92,10.267])box(u,y,48.197,.914,.189,.636,sand);
  box(u,5.184,49.778,.274,.889,.302,sand);
  box(u,5.626,49.778,.317,.105,.316,ivory);
  // Paired stepped arms and a shorter bracket facing the street.
  for(const side of signs){
    const a=[u,10.17,48.45],b=[u+.68*side,10.69,48.493];
    rod(kit,a,b,.095,pale);
    box(b[0],10.73,b[2],.427,.118,.396,ivory);
    box(u+.44*side,10.815,48.39,1.02,.144,.491,sand);
  }
  rod(kit,[u,10.08,48.13],[u,10.893,49.263],.177,pale);
  box(u,10.978,49.061,.51,.19,.709,pale);
  if(i===9)return;
  const x=bay(i+.5),z=front(x);
  const door=i===1||i===4||i===7;
  for(const side of signs){
    const a=x+1.523*side;
    box(a,7.48,z+.198,.183,4.748,.284,pale);
    box(a,7.48,z+.344,.108,4.748,.066,ivory);
    box(x+1.673*side,2.177,z+.271,.165,3.855,.283,sand);
  }
  pane(x,7.5,z+.235,2.89,4.456,white,high);
  box(x,5.204,z+.264,3.243,.21,.543,ivory);
  box(x,9.829,z+.242,3.42,.238,.47,pale);
  box(x,9.967,z+.194,3.643,.105,.531,ivory);
  pane(x,1.91,z+.259,3.183,3.773,door?white:0xe3e4dd,door?doors:low);
  if(door)for(const k of signs)box(x+.247*k,1.438,z+.36,.057,.505,.096,0xc7a66a);
  box(x,4.04,z+.359,3.71,.181,.81,pale);
  box(x,5.58,49.796,pitch,.11,.195,pale);
  pane(x,5.224,49.82,pitch-.112,.702,white,rail);
}

// Window openings on both stepped corners follow the shortened
// segments in the game tile. The apron below each sill is recessed.
function returns(kit){
  const rows=[
    [-51.11,38.98,-34.94,39.07],[-34.88,39.57,-30.02,47.62],
    [10.51,47.74,15.29,40.34],[15.29,40.34,32.97,40.37],
    [32.97,40.37,33.82,4.05],[-51.79,15.47,-51.11,38.98]
  ];
  for(const [u,v,x,z]of rows){
    const len=Math.hypot(x-u,z-v),n=Math.round(len/4.25),w=len/n;
    kit.place(u,0,v,Math.atan2(z-v,x-u)*180/Math.PI);
    const {front,box}=kit;
    for(let i=0;i<=n;i++){
      box(i*w,6.261,.234,.262,4.151,.216,sand);
      if(i===n)continue;
      const m=(i+.5)*w;
      const lowW=Math.min(w*.68,2.65),highW=Math.min(w*.62,2.33);
      front(m,1.99,.249,lowW+.13,2.728,0xe2e8df,low);
      front(m,6.244,.249,highW+.127,2.963,ivory,high);
      box(m,4.643,.261,highW+.459,.175,.432,pale);
      box(m,7.857,.248,highW+.48,.166,.388,ivory);
    }
    box(len/2,4.231,.251,len+.31,.168,.379,pale);
    box(len/2,8.193,.221,len+.416,.271,.441,sand);
    box(len/2,8.4,.236,len+.504,.126,.532,pale);
  }
  kit.place(0,0,0,0);
}

export function* joinery(kit){
  returns(kit);
  yield;
  for(const [j,r]of ridge.entries())for(const end of signs){
    for(const side of signs)roof(kit,r,j,end,side);
    yield;
  }
  for(let i=0;i<=9;i++){
    bayFront(kit,i);
    if(i%3===0)yield;
  }
  kit.box(-9.758,10.981,48.113,40.85,.317,.892,grey);
  kit.box(-9.758,11.173,48.287,41.204,.132,1.13,pale);
}
