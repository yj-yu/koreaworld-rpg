// The T-shaped guest house at Majon, Hamhung, way 1420038895.
// The west block, the projecting shaft, the wing relief and the
// circular dining room face the water. The unseen rear is estimated.
// Other buildings in this chunk keep the usual northern elevations.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {PI,abs,sin,cos,hypot,max,min,fround}=Math;
const sides=[-1,1],tau=2*PI,plain=5000;
const rgb=n=>[n>>16,n>>8&255,n&255].map(v=>(v/255)**2.2);
const milk=rgb(0xe5e6dd),pearl=rgb(0xf3f3ec),plaster=rgb(0xd3d6cd);
const shadow=rgb(0x8c9592),stone=rgb(0x97968b),plinth=rgb(0x787e79);
const zinc=rgb(0x5a6a68),iron=rgb(0x3b4d4c),black=rgb(0x293f42);
const teal=rgb(0x276554),green=rgb(0x558069),copper=rgb(0x9e8047);
const sea=rgb(0x7fa0a6),glass=rgb(0x536970),gold=rgb(0xe9bd67);
const curtains=[0x8cabb3,0xe4d5b5,0xc0c7bf,0x96a097,0xb3c0bf].map(rgb);
const roof=7.48,crown=17.24,tower=21.17;
const supports=[1,3,5,7,9,11,17];
const hub=20.935,drum=-8.34,radius=8.104,upper=12.201;

function draw(...args){
  const [b,W,D,coll,base,,,box,quad]=args;
  const {pts:p,h,k,hEst}=b;
  if(k!==0||h!==10||!hEst||p.length!==16)return homes(...args);
  const x=62064.0078125,z=-251075.15625;
  if(abs((p[6]+p[8])/2-x)>.16||abs((p[7]+p[9])/2-z)>.16)return homes(...args);
  const dx=p[8]-p[6],dz=p[9]-p[7],length=hypot(dx,dz);
  if(abs(length-60.26)>.17||dz> -55||dx<21)return homes(...args);
  // Reverse the decimetre rounding in the worker. Use the same
  // orientation as the apron at the foot of the doors.
  const a=-68.344823285*PI/180,c=cos(a),s=sin(a),y=6.64;
  const corners=[[-9.21,-52],[-8.56,-24.11],[-30.68,-24.12],[-30.13,0],
    [30.13,0],[29.74,-16.56],[12.25,-16.57],[11.43,-52]];
  for(const [j,[u,v]] of corners.entries()){
    if(abs(p[j*2]-x-u*c+v*s)>.14||abs(p[j*2+1]-z-u*s-v*c)>.14)return homes(...args);
  }
  const at=(u,t,v)=>[fround(x+u*c-v*s),fround(y+t),fround(z+u*s+v*c)];
  function face(B,p,i,j,l,col){
    quad(B,p.map(q=>at(...q)),i*c-l*s,j,l*c+i*s,col,plain);
  }
  const solid=(B,u,t,v,w,H,d,col)=>box(B,...at(u,t,v),w,H,d,col,c,s,plain,true);
  const g={W,D,c,s,at,face,solid,win:0};
  const low=min(-.392,base-y-.16);
  outline(g,low);
  dining(g,low);
  if(D)contacts(g,coll,y);
  return true;
}

// In each elevation the first distance runs along the glass. Positive
// depth goes outwards. This also fits every bay of the dining room.
function elevation(g,x,z,c=1,s=0){
  const {W,D,at,face}=g;
  const point=(u,t,d)=>[x+c*u-s*d,t,z+s*u+c*d];
  function band(B,u,t,d,w,h,col){
    const l=u-w/2,r=u+w/2;
    face(B,[point(l,t,d),point(r,t,d),point(r,t+h,d),point(l,t+h,d)],-s,0,c,col);
  }
  function edge(B,u,t,d,w,depth,col){
    const l=u-w/2,r=u+w/2;
    face(B,[point(l,t,d+depth),point(r,t,d+depth),point(r,t,d),point(l,t,d)],0,1,0,col);
  }
  function pane(u,t,width,h,d,seed,divide=false){
    // Glazing is in the wall batch even beyond the close trim range.
    // A separate light slot belongs to each opening.
    const slot=g.win++,l=u-width/2,r=u+width/2;
    const nx=-s*g.c-c*g.s,nz=c*g.c-s*g.s;
    const emit=(i,j)=>W.v(...at(...point(l+width*i,t+h*j,d+.061)),
      nx,0,nz,sea,7020,slot+.176+i*.648,7853.186+j*.661);
    band(W,u,t-.059,d+.024,width+.124,h+.126,black);
    W.q(emit(0,0),emit(1,0),emit(1,1),emit(0,1));
    if(!D)return;
    const col=curtains[seed%5],drop=seed%11===7? .351:.129+.041*(seed%5);
    const w=drop*width;
    if(seed%6!==0){
      for(const k of sides)band(D,u+k*(width-w)*.5,t+.028,d+.092,w,h-.05,col);
    }
    for(const k of sides){
      band(D,u+k*width*.5,t-.068,d+.132,.084,h+.15,milk);
      band(D,u,t+(k>0?h:0)-.039,d+.139,width+.139,.078,pearl);
    }
    if(divide){
      for(const k of sides)band(D,u+k*width*.167,t,d+.139,.058,h,milk);
      band(D,u,t+h*.761,d+.14,width,.056,milk);
    }else band(D,u,t,d+.136,.058,h,plaster);
    edge(D,u,t-.071,d,width+.206,.211,plaster);
    band(D,u,t-.147,d+.211,width+.211,.079,stone);
  }
  return {band,pane,edge,point};
}

// Behind the stairs a pilot can land on the low roof. The dining
// room projects above an open arcade. Raised contacts leave that walk
// clear at ground level, including on the building side of each pier.
function contacts({at,win},coll,y){
  function add(p,h,under,windows=0){
    const pts=new Float32Array(p.length*2),xs=[],zs=[];
    for(const [i,[u,v]] of p.entries()){
      const [x,,z]=at(u,0,v);
      pts[i*2]=x;pts[i*2+1]=z;xs.push(x);zs.push(z);
    }
    const hit={pts,x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),
      top:y+h,k:0,gw:false,win:windows,proceduralFacade:0};
    if(under!=null)Object.assign(hit,{bx:hit.x0,bz:hit.z0,rt:y+under});
    coll.push(hit);
  }
  function slab(l,r,b,f,h,under){
    add([[l,b],[l,f],[r,f],[r,b]],h,under);
  }
  add([[-9.139,-51.816],[-9.139,-24.06],[-30.407,-24.06],[-30.407,-16.61],
    [-30.138,-16.61],[-30.138,.119],[11.717,.119],[11.717,-2.577],
    [14.78,-2.577],[14.78,-13.861],[11.717,-13.861],[11.717,-16.61],
    [11.467,-16.61],[11.467,-51.816]],roof,null,win);
  slab(-25.428,-9.536,-21.233,-2.624,crown,roof-.1);
  slab(-9.729,-6.139,-18.081,-3.014,19.418,roof-.1);
  slab(-9.896,-5.998,-7.068,-2.034,tower,17.89);
  slab(-6.42,1.009,0,1.467,3.516,3.199);
  for(const k of sides){
    const u=-2.708+k*3.411;
    slab(u-.151,u+.151,.972,1.261,3.24);
  }
  const ring=r=>Array.from({length:18},(_,i)=>{
    const a=(i+.5)*tau/18;
    return [hub+r*sin(a),drum+r*cos(a)];
  });
  add(ring(6.489),4.27);
  add(ring(9.377),5.188,4.254);
  add(ring(8.38),upper+.342,4.945);
  for(const j of supports){
    const a=j*tau/18,u=hub+8.227*sin(a),v=drum+8.227*cos(a);
    slab(u-.238,u+.238,v-.238,v+.238,4.274);
  }
}

// The main hall is two storeys. The western block adds three rows
// of balconies and a projecting, square lift head above them.
function outline(g,low){
  const {W,D,solid}=g;
  const mass=(x,v,w,d,t,h,col)=>solid(W,x,t,v,w,h-t,d,col);
  mass(-9.21,-8.306,41.854,16.612,low,roof,plaster);
  mass(-19.526,-20.332,21.762,7.451,low,roof,plaster);
  mass(1.164,-34.209,20.606,35.213,low,roof,plaster);
  mass(13.21,-8.218,3.14,11.28,low,roof-.067,milk);
  const front=elevation(g,0,0);
  for(const t of [0,3.469]){
    front.band(W,-9.21,t-.046,.11,41.889,.377,t?stone:plinth);
    front.band(W,-9.21,t+.236,.261,41.932,.31,milk);
    for(let i=0;i<12;i++){
      if(!t&&(i===7||i===8))continue;
      const u=-28.37+3.421*i;
      front.pane(u,t+.988,2.616,1.992,.024,i+(t?13:0),true);
      if(D)front.band(D,u-1.594,t+.516,.233,.233,2.968,milk);
    }
  }
  front.band(W,-9.21,6.925,.26,41.887,.562,milk);
  // Recessed paired entrance. A continuous eyebrow links both doors.
  solid(W,-2.708,3.199,.727,7.412,.317,1.51,plaster);
  front.band(W,-2.708,.151,.26,6.462,2.909,iron);
  for(let i=0;i<6;i++){
    const u=-5.358+i*1.06;
    front.band(W,u,.18,.294,.962,2.752,i%3===0?glass:sea);
    if(D){
      front.band(D,u,2.444,.33,1.053,.062,milk);
      front.band(D,u,.218,.334,.969,.2,shadow);
      if(i>0&&i<5)solid(D,u+(i%2? .384:-.384),.987,.417,.045,.614,.046,copper);
    }
  }
  for(const k of sides)solid(W,-2.708+3.411*k,.048,1.119,.309,3.202,.277,milk);
  const west=elevation(g,-30.143,-12,0,1);
  const east=elevation(g,11.468,-34,0,-1);
  const end=elevation(g,1.166,-51.816,-1);
  const wing=elevation(g,-19.526,-24.06,-1);
  const inner=elevation(g,-9.14,-37.902,0,1);
  for(let j=0;j<2;j++){
    const t=1.215+j*3.467;
    for(let i=0;i<6;i++){
      west.pane(-9.323+3.714*i,t,1.914,1.669,i>1?0:.274,4*j+i);
      wing.pane(-8.858+3.542*i,t,1.714,1.669,.038,13*j+i);
    }
    for(let i=0;i<5;i++)end.pane((i-2)*3.711,t,2.486,1.661,.034,3*j+i,true);
    for(let i=0;i<9;i++)east.pane((i-4)*3.827,t,1.832,1.641,.031,19*j+i);
    for(let i=0;i<7;i++)inner.pane((i-3)*3.79,t,1.988,1.641,.028,11*j+i);
  }
  mass(-16.805,-12.733,14.368,16.143,6.814,16.967,milk);
  mass(-7.956,-10.55,3.581,15.069,7.412,19.418,plaster);
  mass(-7.956,-4.524,3.822,4.914,17.89,tower,milk);
  mass(-7.957,-4.536,3.947,5.05,tower-.143,tower,pearl);
  const top=elevation(g,-16.805,-4.648);
  const back=elevation(g,-16.805,-20.813,-1);
  const endWest=elevation(g,-23.99,-12.737,0,1);
  const endEast=elevation(g,-9.617,-12.739,0,-1);
  for(let j=0;j<3;j++){
    const t=7.421+j*3.178;
    for(let i=0;i<4;i++){
      const u=(i-1.5)*3.197;
      top.pane(u,t+.75,2.128,1.75,.051,13*j+i);
      back.pane(u,t+.758,1.914,1.618,.048,11*j+i);
      endWest.pane((i-1.5)*3.59,t+.75,1.924,1.784,.065,9*j+i);
    }
    endEast.pane(6.084,t+.912,1.916,1.31,.058,8+j);
    solid(W,-16.999,t,-3.953,15.256,.188,1.46,stone);
    solid(W,-16.999,t+.18,-3.298,15.256,.634,.175,plaster);
    solid(W,-24.68,t,-12.12,1.445,.191,17.93,stone);
    solid(W,-25.327,t+.18,-12.12,.166,.634,17.93,plaster);
    if(!D)continue;
    for(const [frame,w,n]of [[top,15.217,13],[endWest,17.294,15]]){
      frame.band(D,0,t+.849,1.531,w,.141,pearl);
      frame.edge(D,0,t+.981,1.377,w,.169,milk);
      for(let i=0;i<=n;i++)frame.band(D,w*(i/n-.5),t+.713,1.439,.093,.273,milk);
    }
    for(const i of [-2,0,2]){
      solid(D,-16.809+3.392*i,t+.209,-4.073,.263,2.965,.975,milk);
      solid(D,-24.524,t+.201,-12.314+3.744*i,.861,2.976,.254,plaster);
    }
  }
  mass(-16.885,-11.929,17.09,18.611,16.924,crown,pearl);
  // The top parapet projects over the last return. A narrow slot of
  // shade separates its coping from the weathered concrete below.
  const coping=elevation(g,-16.885,-2.604);
  const corner=elevation(g,-25.451,-11.929,0,1);
  for(const [rim,w] of [[coping,17.098],[corner,18.622]]){
    rim.band(W,0,16.612,.017,w,.571,plaster);
    rim.edge(W,0,16.611,-.864,w,.891,stone);
    if(!D)continue;
    rim.band(D,0,17.101,.052,w,.039,shadow);
    rim.band(D,0,17.173,.092,w,.103,pearl);
    rim.edge(D,0,17.279,-.184,w,.279,milk);
    for(let j=0;j<5;j++)rim.band(D,(j-2)*w/5,16.621,.054,.042,.478,stone);
  }
  if(D){
    const shaft=elevation(g,-7.956,-3.001);
    for(let j=0;j<4;j++)shaft.band(D,0,8.171+j*2.64,.045,3.591,.035,shadow);
    for(const k of sides){
      shaft.band(D,1.601*k,7.564,.051,.046,10.34,pearl);
      solid(D,-7.954+1.827*k,17.821,-2.641,.19,1.114,1.267,milk);
    }
    crest(g);
  }
}

// The circular mark and spread wings are estimated from the oblique
// beach views. Edge faces keep the gilt strokes legible from the steps.
function crest({D,face,solid}){
  function stroke(a,b,w,d,col){
    const x=b[0]-a[0],y=b[1]-a[1],len=hypot(x,y),u=w*.5*y/len,v=-w*.5*x/len;
    const p=(q,k)=>[q[0]+k*u-7.956,q[1]+19.504+k*v,d];
    const A=p(a,1),B=p(b,1),C=p(b,-1),F=p(a,-1);
    const rear=q=>[q[0],q[1],-2.09];
    face(D,[A,B,C,F],0,0,1,col);
    face(D,[rear(A),rear(B),B,A],y/len,-x/len,0,copper);
    face(D,[F,C,rear(C),rear(F)],-y/len,x/len,0,copper);
  }
  const at=i=>[.684*cos(i*tau/24),.684*sin(i*tau/24)];
  for(let i=0;i<24;i++)stroke(at(i),at(i+1),.072,-1.969,copper);
  for(const k of sides){
    const path=[[0,-.101],[.221,.123],[.534,.165],[.826,.346],[1.184,.397]];
    for(let j=0;j<4;j++){
      const q=i=>[k*path[i][0],path[i][1]];
      stroke(q(j),q(j+1),.14-.016*j,-1.88,gold);
      if(j<3)stroke([k*(.182+j*.193),.085*j-.021],[k*(.617+j*.175),.121*j+.001],.077,-1.905,copper);
    }
  }
  stroke([-.343,-.261],[.352,-.252],.062,-1.926,gold);
  solid(D,-9.049,tower,-3.454,.067,1.719,.065,zinc);
}

// Radial pleats. Each bay alternates a raised seam and a low eave.
// Use the real face normal at each pitch, including the return underneath.
function fold({W,at,c:dirX,s:dirZ},A,B,C,col){
  let [x,y,z]=A,[l,m,n]=B,[p,q,r]=C;
  l-=x;m-=y;n-=z;p-=x;q-=y;r-=z;
  const u=m*r-n*q,v=n*p-l*r,w=l*q-m*p,f=hypot(u,v,w);
  const point=a=>W.v(...at(...a),(u*dirX-w*dirZ)/f,v/f,(u*dirZ+w*dirX)/f,col,plain);
  W.t(point(A),point(B),point(C));
}

function dining(g,low){
  const {W,D,face}=g,n=18,half=PI/n;
  const at=(a,r,t)=>[hub+sin(a)*r,t,drum+cos(a)*r];
  const apex=upper+.594,lantern=[hub,apex,drum];
  for(let j=0;j<n;j++){
    const a=j*2*half,c=cos(a),s=sin(a);
    const frame=elevation(g,hub,drum,c,-s);
    function arc(B,r,b,t,col){
      frame.band(B,0,b,r*cos(half),2*r*sin(half),t-b,col);
    }
    function ring(B,r,l,t,col){
      frame.edge(B,0,t,l*cos(half),2*r*sin(half),(r-l)*cos(half),col);
    }
    // Each deck has a deeper shadow band just inside the concrete lip.
    arc(W,6.441,low,4.264,shadow);
    arc(W,6.487,low-.027,.524,stone);
    arc(W,9.281,4.25,4.51,zinc);
    arc(W,9.377,4.49,5.197,milk);
    arc(W,radius,4.947,upper,plaster);
    arc(W,radius+.078,8.095,8.672,milk);
    arc(W,radius+.173,upper-.307,upper+.172,pearl);
    const lo=a-half,hi=a+half;
    function deck(r,l,t,col,y){
      const p=at(lo,r,t),q=at(hi,r,t),v=at(hi,l,t),w=at(lo,l,t);
      face(W,y>0?[p,q,v,w]:[w,v,q,p],0,y,0,col);
    }
    deck(9.377,8.078,4.953,milk,1);
    deck(9.381,8.629,5.188,pearl,1);
    deck(9.285,6.312,4.272,shadow,-1);
    if(j<12||j>15){
      frame.pane(0,.856,1.857,2.744,6.441*cos(half),j);
      frame.pane(0,5.72,2.397,2.145,radius*cos(half),j+1,true);
      frame.pane(0,9.105,2.397,2.144,radius*cos(half),j+2,true);
    }
    if(D){
      arc(D,9.449,4.842,4.961,shadow);
      arc(D,9.465,5.157,5.272,pearl);
      arc(D,radius+.141,8.336,8.401,stone);
      arc(D,radius+.156,11.494,11.582,zinc);
      frame.band(D,-1.296,5.441,radius*cos(half)+.185,.216,6.485,milk);
      // A slim guard runs round the terrace.
      ring(D,9.232,9.086,5.552,pearl);
      arc(D,9.237,5.463,5.552,milk);
      for(let k=-1;k<=1;k++)frame.band(D,k*.967,5.142,9.173*cos(half),.09,.371,plaster);
    }
    // The roof has a serrated rim with two pitches per fold.
    const blade=i=>at(lo+i*half/3,9.024,upper+.167+(i%2? .304:0));
    for(let i=0;i<6;i++){
      const f=blade(i),r=blade(i+1);
      fold(g,f,r,lantern,i%2?teal:green);
      const down=p=>[p[0],p[1]-.143,p[2]];
      fold(g,down(r),down(f),down(lantern),zinc);
      const ax=a+(i-2.5)*half/3;
      face(W,[down(f),down(r),r,f],sin(ax),0,cos(ax),i%2?teal:green);
    }
    if(!supports.includes(j))continue;
    // Splay the supports at the foot. Return both sides so they read
    // from under the balcony as well as from the sand.
    const post=(i,k,t)=>frame.point(i*.174,t,8.442+.168*k-.176*t);
    for(const k of sides){
      const l=post(-1,k,low),h=post(1,k,low);
      const u=post(-1,k,4.313),v=post(1,k,4.313);
      face(W,k>0?[l,h,v,u]:[h,l,u,v],k*s*.985,k*.173,k*c*.985,k>0?milk:stone);
      const p=post(k,-1,low),q=post(k,1,low),w=post(k,1,4.313),f=post(k,-1,4.313);
      face(W,k>0?[q,p,f,w]:[p,q,w,f],c*k,0,-s*k,plaster);
    }
  }
}
