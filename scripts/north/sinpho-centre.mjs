// Sinpho Stadium, OSM w217572374. The two end curves have different
// outlines. The finishing straight and the 23-tier backdrop face each
// other along the long sides. +X runs north-east, +Z faces the street.
import { TEX, PI, TAU, sin, cos, abs, max, min, hypot, round, mix, tint } from './model-kit.mjs';

const sides=[-1,1],white=0xffffff,limestone=0xe9e4d3,cap=0xf4f0e3;
const chalk=0xf9f0cc,slab=0xc6c4b7,grey=0xa6a395,lead=0x71776f;
const celadon=0x8fb4af,deep=0x49716e,iron=0x374a4c,blue=0x577884,amber=0xcda572;
const half=49.6,inner=46.2,upper=59.4,outer=60.8,gap=5.43,foot=.082;
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const region=(cell,l,t,r,b)=>[cell,[uv(l,b),uv(r,b),uv(r,t),uv(l,t)]];
const name=region(TEX.ivy,4,4,252,59),grille=region(TEX.ivy,4,68,252,116);
const booth=region(TEX.ivy,4,124,126,250),door=region(TEX.ivy,132,124,210,250);
const lamp=region(TEX.ivy,218,126,250,199),blind=region(TEX.ivy,218,209,250,250);
const masonry=region(TEX.arch,4,4,252,126),bench=region(TEX.arch,4,132,252,188);
const face=region(TEX.arch,4,193,252,251),sand=region(TEX.dorm,4,4,126,126);
const clay=region(TEX.dorm,4,132,252,205),tile=region(TEX.dorm,132,4,252,124);

function floor(m,x,z,w,d,y,c,map=[]){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
  m.face([a,y,r],[b,y,r],[b,y,l],[a,y,l],c,...map);
}
function wall(m,x,z,w,lo,hi,c,map=[]){
  const a=x-w/2,b=x+w/2;
  m.face([a,lo,z],[b,lo,z],[b,hi,z],[a,hi,z],c,...map);
}
function repeat(m,x,z,w,y,h,c,map,dx=5){
  const n=m.near?max(1,round(w/dx)):1;
  for(let i=0;i<n;i++)wall(m,x+w*((i+.5)/n-.5),z,w/n,y,h,c,m.near?map:[]);
}
function deck(m,x,z,w,d,y,c,tex=tile){
  m.tread(x,z,w,d,y);
  for(const s of sides){
    if(y<.4)wall(m,x,z+s*d*.5,w,-.31,y,grey);
    m.frame(x+s*w*.5,z,PI/2,()=>wall(m,0,0,d,-.31,y,slab));
  }
  if(!m.near)return floor(m,x,z,w,d,y,tint(c,.875));
  const a=max(1,round(w/5)),b=max(1,round(d/5));
  for(let i=0;i<a;i++)for(let j=0;j<b;j++)
    floor(m,x+w*((i+.5)/a-.5),z+d*((j+.5)/b-.5),w/a,d/b,y,c,tex);
}
function arc(m,x,z,r,thick,a,b,n,y,c){
  const p=(i,l)=>[x+l*cos(a+i*(b-a)/n),y,z+l*sin(a+i*(b-a)/n)];
  const d=thick/2;
  for(let i=0;i<n;i++)m.face(p(i,r-d),p(i+1,r-d),p(i+1,r+d),p(i,r+d),c);
}
function post(m,x,z,w,lo,hi,c){m.box(x,z,w,w,lo,hi,c);}
function span(m,a,b,draw){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  m.frame((a[0]+b[0])*.5,(a[1]+b[1])*.5,Math.atan2(dz,dx),()=>draw(hypot(dx,dz)));
}
// Horizontal caps include the projecting fascia. The camera can cross
// them vertically without ever meeting a supporting column edge.
function shadow(m,x,z,w,d,lo,hi){
  m.rect(x,z,w,d,hi,lo-.094);
}
// Six dusty lanes and a chalked earth pitch. A 36.5 m inner bend and
// two 84.39 m straights give a nominal 400 m lap at a 0.30 m offset.
function track(m){
  const r=36.5,a=42.195,lane=1.22,b=r+6*lane,n=m.near?32:14;
  for(const s of sides){
    const p=(i,R)=>[s*(a+R*cos(i*PI/n-PI/2)),.055,R*sin(i*PI/n-PI/2)];
    for(let i=0;i<n;i++){
      m.face(p(i,r),p(i+1,r),p(i+1,b),p(i,b),m.near?white:0xbd9b78,...(m.near?clay:[]));
    }
    if(!m.near){
      floor(m,0,s*(r+b)*.5,2*a,b-r,.055,0xbd9b78);
      continue;
    }
    for(let i=0;i<9;i++)floor(m,2*a*((i+.5)/9-.5),s*(r+b)*.5,2*a/9,b-r,.055,white,clay);
    for(let j=0;j<=6;j++){
      const R=r+lane*j;
      floor(m,0,s*R,2*a,j===6?.136:.085,.079,0xf1d7ac);
      arc(m,s*a,0,R,j===6?.136:.085,s<0?PI/2:-PI/2,s<0?PI*1.5:PI/2,n,.079,0xf1d7ac);
    }
    floor(m,s*(a-.26),s*(b+r)*.5,.141,b-r,.096,chalk);
    for(let i=0;i<6;i++){
      const z=s*(r+(i+.5)*lane);
      floor(m,-s*(a-.41-i*3.82),z,.15,lane,.096,chalk);
      if(s===1){
        const u=5+i*41.3;
        m.frame(a-1.16,z,-PI/2,()=>floor(m,0,0,.86,1,.102,white,region(TEX.dorm,u,211,u+39,251)));
      }
    }
  }
}

function goal(m,s){
  m.frame(52.5*s,0,-s*PI/2,()=>{
    const x=3.66,h=2.54;
    for(const t of sides){
      post(m,t*x,0,.131,.052,h+.06,cap);
      m.rect(t*x,0,.15,.18,h+.1);
      if(!m.near)continue;
      m.beam([t*x,.115,1.94],[t*x,h-.04,.74],.064,grey);
      m.beam([t*x,h,.74],[t*x,h,0],.074,cap);
      m.beam([t*x,.12,.03],[t*x,.12,1.94],.078,grey);
      m.rect(t*x,1,.095,1.9,h);
      for(let i=1;i<=3;i++){
        const y=.064+i*.605;
        m.face([t*x,y,0],[t*x,y,1.94-i*.298],[t*x,y+.026,1.94-i*.298],[t*x,y+.026,0],0xcccbc2);
      }
    }
    m.box(0,0,2*x+.13,.132,h-.06,h+.06,cap);
    m.rect(0,0,2*x+.15,.19,h+.1,h-.33);
    if(!m.near)return;
    m.beam([-x,.103,1.94],[x,.103,1.94],.095,grey);
    m.beam([-x,h,.74],[x,h,.74],.061,cap);
    m.rect(0,1.42,2*x,1.31,h+.09);
    m.rect(0,.39,2*x,.87,h+.09,h-.35);
    for(let i=1;i<15;i++){
      const z=2*x*(i/15-.5);
      m.face([z-.016,.11,1.941],[z+.016,.11,1.941],[z+.016,h,.742],[z-.016,h,.742],0xd7d6c8);
      m.face([z-.016,h,.742],[z+.016,h,.742],[z+.016,h,0],[z-.016,h,0],0xd7d6c8);
    }
    for(let i=1;i<=5;i++){
      const y=.1+i*.407,z=1.94-.20*i;
      m.face([-x,y,z],[x,y,z],[x,y+.033,z-.016],[-x,y+.033,z-.016],0xcecec2);
    }
  });
}
function playingField(m){
  // The infield and the running track meet at ground level. The lighter
  // middle rectangle follows the long direction of w217572377.
  floor(m,0,0,137,91,.026,0xd8bf9a);
  for(const t of sides){
    const n=m.near?17:9;
    const p=i=>[t*(68.5+26*cos(PI*(i/n-.5))),.026,45.5*sin(PI*(i/n-.5))];
    for(let i=0;i<n;i++)m.tri([t*68.5,.026,0],p(i),p(i+1),0xd8bf9a);
  }
  const w=105,d=68,hw=w/2,hd=d/2;
  if(m.near){
    for(let i=0;i<13;i++)for(let j=0;j<9;j++){
      const u=w*((i+.5)/13-.5),v=d*((j+.5)/9-.5);
      floor(m,u,v,w/13,d/9,.066,tint(white,.975+.022*sin(1.31*i+4.6*j)),sand);
    }
  }else floor(m,0,0,w,d,.066,0xdfc28c);
  m.tread(0,0,w,d,.066);
  const mark=(x,z,b,h)=>floor(m,x,z,b,h,.094,chalk);
  mark(0,0,.16,d);
  arc(m,0,0,9.15,.16,0,TAU,m.near?38:15,.094,chalk);
  if(m.near)mark(0,0,.33,.33);
  for(const s of sides){
    mark(0,s*hd,w,.15);
    mark(s*hw,0,.15,d);
    for(const [depth,width]of [[16.5,40.32],[5.5,18.32]]){
      mark((hw-depth)*s,0,.147,width);
      for(const t of sides)mark((hw-depth*.5)*s,width*t/2,depth,.15);
    }
    goal(m,s);
    if(!m.near)continue;
    const penalty=s*(hw-11),a=Math.acos(5.5/9.15),start=s>0?PI:0;
    mark(penalty,0,.26,.26);
    arc(m,penalty,0,9.15,.155,start-a,start+a,17,.093,chalk);
    for(const t of sides){
      const x=s*hw,z=t*hd;
      const angle=Math.atan2(-t,-s);
      arc(m,x,z,1,.114,angle-PI/4,angle+PI/4,6,.099,chalk);
      post(m,x,z,.063,.07,1.59,limestone);m.rect(x,z,.092,.092,1.61);
      m.tri([x,1.57,z],[x,1.17,z],[x+.42,1.39,z+.13],0xcb7849);
    }
  }
  track(m);
}


// The two long sides can be climbed. A half-rise in each white aisle
// gives two walking steps for every course of the concrete seating.
const rise=.258;
const course=i=>foot+rise*i;
function stairs(m,x,count){
  const step=(upper-inner)/count,b=1.94;
  if(!m.near)return;
  for(let i=0;i<count;i++){
    const z=inner+step*i,y=course(i+1),h=y+rise*.5;
    floor(m,x,z+step*.249,b,step*.49,y+.027,0xece8dc);
    wall(m,x,z-.021,b,y-rise+.012,y+.023,0xc0bdaf);
    if(i===count-1)continue;
    const p=z+step*.5;
    m.tread(x,p+step*.25,b,step*.5,h);
    floor(m,x,p+step*.25,b,step*.5,h,cap);
    wall(m,x,p,b,y+.007,h,0xb7b2a4);
    for(const s of sides){
      const u=x+s*b*.5;
      m.face([u,y,p],[u,h,p],[u,h,p+step*.5],[u,y,p+step*.5],slab);
    }
  }
}
function parapet(m,a,b,deckY){
  const x=.5*(a+b),w=b-a,z=outer-.03;
  m.box(x,z,w,.27,deckY-.09,deckY+.83,slab);
  m.rect(x,z,w,.59,deckY+1.116);
  if(!m.near)return;
  m.box(x,z,w+.09,.39,deckY+.76,deckY+.91,limestone);
  const n=round(w/4.26);
  for(let i=0;i<=n;i++){
    const u=a+i*w/n;
    m.box(u,z,.43,.45,deckY,deckY+.99,limestone);
    m.box(u,z,.55,.51,deckY+.96,deckY+1.05,cap);
  }
}
function sideWall(m,a,b,y,background){
  const x=.5*(a+b),w=b-a;
  parapet(m,a,b,y);
  if(!m.near){
    wall(m,x,outer,w,-.63,y,0xbfbba9);
    wall(m,x,outer+.052,w,y-.41,y-.13,blue);
    return;
  }
  wall(m,x,outer,w,-.63,y,0xd1ccc0);
  repeat(m,x,outer+.036,w,.012,1.51,white,masonry,5.88);
  m.box(x,outer+.054,w,.25,1.45,1.59,slab);
  m.box(x,outer+.009,w,.33,y-.54,y-.29,blue);
  m.box(x,outer+.044,w,.45,y-.28,y-.045,limestone);
  const n=round(w/4.36);
  for(let i=0;i<n;i++){
    const u=a+(i+.5)*w/n;
    const j=i%4;
    const tintColor=background?0xc4c2b4:j===0?0xd7d1c0:0xdbd6c6;
    wall(m,u,outer+.028,w/n-.08,1.6,y-.55,tintColor);
    const v=a+(i+.05)*w/n;
    m.box(v,outer+.037,.38,.31,.18,y-.36,limestone);
    m.box(v,outer+.041,.59,.39,.11,.81,grey);
    m.box(v,outer+.092,.53,.45,y-.89,y-.5,slab);
    if(j===2||j===1){
      wall(m,u,outer+.058,2.31,y-1.66,y-.92,0xd5d6bc,grille);
      m.box(u,outer+.101,2.4,.23,y-1.75,y-1.64,slab);
    }else if(j===3){
      wall(m,u,outer+.056,.92,y-1.53,y-1.09,slab,blind);
    }
  }
  m.rect(x,outer,w,.48,y+.27);
}
function longBank(m,a,b,count,aisles){
  const x=(a+b)/2,w=b-a,y=course(count);
  const step=(upper-inner)/count;
  const n=max(1,round(w/6.68)),deeps=count===23;
  sideWall(m,a,b,y,deeps);
  if(m.near){
    for(let i=0;i<count;i++){
      const z=inner+i*step,t=course(i+1),h=i?t-rise:-.35;
      m.tread(x,z+step*.5,w,step,t);
      const c=i%5===4?0xdce2de:i%2===0?0xf5f2eb:0xe7e3db;
      for(let j=0;j<n;j++) {
        const u=a+(j+.5)*w/n;
        floor(m,u,z+step*.5,w/n,step,t,c,bench);
        wall(m,u,z,w/n,h,t,deeps?0xb2c3be:0xc6c5b9,face);
      }
      for(const side of [a,b]){
        m.face([side,-.4,z],[side,-.4,z+step],[side,t,z+step],[side,t,z],grey);
      }
    }
    for(const u of aisles)stairs(m,u,count);
  }else{
    m.face([a,foot,inner],[b,foot,inner],[b,y,upper],[a,y,upper],deeps?0xb8c1b6:0xc2bfaf);
    for(const u of aisles)m.face([u-1,foot+.04,inner],[u+1,foot+.04,inner],[u+1,y+.04,upper],[u-1,y+.04,upper],cap);
    for(const u of [a,b])m.face([u,-.4,inner],[u,-.4,upper],[u,y,upper],[u,foot,inner],grey);
  }
  deck(m,x,(upper+outer)*.5,w,outer-upper,y,slab);
  // The gallery and both outer aisle ends are solid. Leave the step
  // mouths open towards the track and the central passages.
  for(const u of [a,b]){
    const walk=u===a?u+.112:u-.112;
    m.box(walk,outer-1.17,.233,2.34,y-.73,y+.76,slab);
    m.rect(walk,outer-1.17,.27,2.34,y+.87);
    if(m.near)m.box(walk,outer-1.17,.33,2.38,y+.71,y+.86,limestone);
    // A side curb and handrail follow the slope. They also protect the
    // edge beside the main gate where the drop is greatest.
    if(m.near){
      const p=[walk,.88,inner+.19],q=[walk,y+.82,upper-.36];
      m.beam(p,q,.084,deep);
      for(let i=0;i<6;i++){
        const t=i/5,[v,h,z]=mix(p,q,t);
        post(m,v,z,.093,h-.95,h+.02,blue);
      }
      m.rect(walk,(upper+inner)/2,.13,upper-inner,y+.84);
    }
  }
}
function sidesOfBowl(m){
  // Back row count documented in the Korean regional encyclopedia.
  m.frame(0,0,PI,()=>longBank(m,-half,half,23,[-36.1,-13.8,13.8,36.1]));
  longBank(m,-half,-gap,20,[-36.1,-13.8]);
  longBank(m,gap,half,20,[13.8,36.1]);
}


// Control points on the four quarters of w217572374, in metres from
// the straight-side axis. Each end leaves an opening to the infield.
const turns=[
  [ -1,-1,[[half,outer],[74.97,53.98],[100.41,30.2],[110.4,8.22],[110.13,4.72]] ],
  [ -1, 1,[[half,outer],[63.82,outer],[87.71,47.81],[102.93,26.42],[109,9.04],[109.45,4.72]] ],
  [  1,-1,[[half,outer],[54.48,outer],[80.04,52.41],[99.1,35.62],[105.08,15.83],[106.33,4.72]] ],
  [  1, 1,[[half,outer],[60.39,outer],[88.79,49.98],[102.67,34.96],[108.42,12.73],[107.8,4.72]] ]
];
function subdivide(points){
  const result=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1];
    result.push(a);
    if(hypot(a[0]-b[0],a[1]-b[1])<9)continue;
    const p=points[i-1]||[a[0]-9,outer],q=points[i+2]||[b[0],0];
    const t=[0,1].map(j=>(9*(a[j]+b[j])-p[j]-q[j])/16);
    result.push([t[0],min(outer,t[1])]);
  }
  result.push(points.at(-1));
  return result;
}
function turnBank(m,s,t,nodes){
  const parts=m.near?subdivide(nodes):nodes;
  const crown=course(20),step=(upper-inner)/20;
  const p=(j,r,y)=>{
    const [x,z]=parts[j],k=r/outer;
    return [s*(half+(x-half)*k),y,t*z*k];
  };
  const flat=([x,,z])=>[x,z];
  const panel=(i,r,u,y,h,c,map=[])=>m.face(p(i,r,y),p(i+1,r,y),p(i+1,u,h),p(i,u,h),c,...map);
  for(let i=0;i<parts.length-1;i++){
    const a=flat(p(i,outer,0)),b=flat(p(i+1,outer,0));
    if(m.near){
      const lo=flat(p(i,inner,0)),hi=flat(p(i+1,inner,0));
      m.block([lo,hi,b,a],crown+1.01);
      for(let j=0;j<20;j++){
        const z=inner+j*step,y=course(j+1);
        panel(i,z,z+step,y,y,j%5===4?0xdce2de:j%2?0xf5f2eb:0xe7e3db,bench);
        if(j)panel(i,z,z,y-rise,y,0xb6baaf,face);
      }
      panel(i,inner-.109,inner-.109,-.42,1.06,0xdbd3bc,masonry);
      panel(i,inner-.12,inner+.18,1.083,1.083,limestone);
      panel(i,inner+.18,inner+.18,foot,1.08,grey);
      panel(i,outer,outer,-.71,crown,0xc8c6b7);
      panel(i,outer+.034,outer+.034,.055,1.54,limestone,masonry);
      panel(i,outer+.06,outer+.06,crown-.51,crown-.21,blue);
      panel(i,outer-.01,outer-.01,crown,crown+.82,0xcac5b3);
      panel(i,outer-.17,outer+.19,crown+.85,crown+.85,cap);
      if(i!==0){
        const u=flat(p(i,outer+.02,0));
        m.box(...u,.297,.32,.12,crown+.92,limestone);
        m.box(...u,.42,.43,crown+.85,crown+1,slab);
      }
    }else{
      panel(i,inner,upper,foot,crown,0xc7c3b2);
      panel(i,inner-.109,inner-.109,-.42,1.06,limestone);
      panel(i,outer,outer,-.71,crown+.88,0xbfbbaa);
    }
    panel(i,upper,outer,crown,crown,0xbab6a8);
  }
  // Tapered cheek walls follow the stair profile all the way down to
  // each opening. Their stone coping doubles as the end of the railing.
  const j=parts.length-1;
  if(m.near){
    for(let i=0;i<20;i++){
      const r=inner+i*step;
      m.face(p(j,r,-.39),p(j,r+step,-.39),p(j,r+step,course(i+1)),p(j,r,course(i+1)),slab);
    }
    const a=p(j,inner-.21,1.05),b=p(j,upper,crown+.9);
    m.beam(a,b,.112,blue);
    for(let i=0;i<=6;i++){
      const [x,y,z]=mix(a,b,i/6);
      post(m,x,z,.097,y-.98,y+.04,deep);
    }
    m.face(p(j,upper,-.4),p(j,outer,-.4),p(j,outer,crown+.8),p(j,upper,crown+.8),limestone);
  }else m.face(p(j,inner,-.42),p(j,outer,-.42),p(j,outer,crown+.82),p(j,inner,1),slab);
}
function gateEnds(m){
  for(const section of turns)turnBank(m,...section);
  for(const s of sides){
    const x=s<0?-109.26:106.54;
    m.frame(x,0,-s*PI/2,()=>{
      for(const i of sides){
        const u=i*4.76;
        post(m,u,0,1.16,-.45,6.41,limestone);
        m.rect(u,0,1.21,1.24,6.55);
        if(!m.near)continue;
        post(m,u,0,1.27,.05,1.13,grey);
        post(m,u,0,1.29,5.55,5.83,blue);
        post(m,u,0,1.4,6.38,6.56,cap);
        wall(m,u,.607,.677,3.56,4.85,slab,blind);
        // Two folded leaves, parked clear of the passage.
        const w=i*3.99;
        for(const y of [.29,.812,2.31,2.39])
          m.beam([w,y,-3.11],[w,y,.02],.092,deep);
        for(let j=0;j<=10;j++)post(m,w,j*.31-3.11,.047,.27,2.42,iron);
        m.rect(w,-1.55,.137,3.24,2.49);
      }
    });
  }
}


// The records do not give a position for the smaller sports facilities.
// Keep a single practice end inside the eastern bend, clear of the lane
// and of the straight pedestrian approach through the end gate.
function basket(m){
  m.frame(63.62,-15.75,0,()=>{
    const y=.071,paint=0xf0e2bd;
    floor(m,0,7.03,15.17,14.12,.05,0xd1ab7b);
    m.rect(0,-1.17,.31,.37,4.43);
    post(m,0,-1.17,.17,.02,4.37,deep);
    m.box(0,1.18,1.81,.09,2.89,4.01,limestone);
    m.beam([0,3.67,-1.17],[0,3.67,1.14],.149,deep);
    if(!m.near)return;
    m.rect(0,1.18,1.82,.12,4.03,2.53);
    m.rect(0,.02,.24,2.35,4.1,2.44);
    m.rect(0,0,1.49,2.48,4.5,3.23);
    m.beam([0,2.47,-1.17],[0,3.64,.88],.089,blue);
    m.beam([0,4.35,-1.17],[-.67,3.85,1.08],.048,lead);
    m.beam([0,4.35,-1.17],[.67,3.85,1.08],.048,lead);
    wall(m,0,1.252,.651,3.06,3.54,0x954829);
    wall(m,0,1.276,.555,3.108,3.498,limestone);
    m.box(0,1.3,.16,.21,3.01,3.069,0x93563a);
    arc(m,0,1.59,.235,.045,0,TAU,12,3.066,0xa54e2f);
    for(let j=0;j<8;j++){
      const t=j*TAU/8;
      m.face([.21*cos(t),3.05,1.59+.21*sin(t)],[.21*cos(t+.17),3.05,1.59+.21*sin(t+.17)],
        [.143*cos(t+.19),2.68,1.59+.143*sin(t+.19)],[.143*cos(t),2.68,1.59+.143*sin(t)],cap);
    }
    for(const s of sides){
      floor(m,7.5*s,7,.094,14,y,paint);
      floor(m,2.45*s,2.87,.096,5.74,y,paint);
      floor(m,0,7+s*7,15,.094,y,paint);
    }
    floor(m,0,5.78,4.94,.098,y,paint);
    arc(m,0,5.78,1.8,.085,0,TAU,20,y,paint);
    arc(m,0,1.58,6.75,.09,0,PI,20,y,paint);
  });
}

function glassOffice(m,side){
  m.frame(side*11.2,62.39,0,()=>{
    m.box(0,0,8.29,3.43,-.38,3.71,limestone);
    m.rect(0,0,8.38,3.69,4.26);
    m.rect(0,.09,8.87,3.81,4.31,3.21);
    m.box(0,.09,8.73,3.68,3.67,3.98,slab);
    m.box(0,.04,8.61,3.57,3.95,4.21,limestone);
    if(!m.near){
      wall(m,side*1.98,1.804,1.52,.13,2.76,white,door);
      for(const j of [0,-1])wall(m,side*2.01*j,1.803,1.51,1.081,2.63,white,booth);
      return;
    }
    repeat(m,0,1.758,8.29,.029,.93,0x9e9d96,masonry,4.2);
    wall(m,0,1.755,7.89,2.977,3.59,white,grille);
    for(let j=0;j<3;j++){
      const x=side*(1.98-j*2.01);
      if(j===0){
        wall(m,x,1.799,1.52,.13,2.76,white,door);
        m.box(x,1.863,1.66,.3,2.73,2.84,celadon);
        for(const i of sides)post(m,x+i*.1,1.84,.043,1.18,1.57,amber);
      }else{
        wall(m,x,1.802,1.51,1.081,2.63,white,booth);
        m.box(x,1.945,1.62,.51,.959,1.087,lead);
        m.rect(x,1.985,1.66,.5,1.12);
        for(const i of sides)m.box(x+i*.54,1.888,.104,.29,.73,.993,grey);
      }
    }
    m.box(0,2.04,7.93,1.29,2.78,2.937,slab);
    shadow(m,0,2.07,8.06,1.48,2.78,3.014);
    m.box(0,2.656,7.96,.12,2.782,2.982,celadon);
    m.box(0,1.926,8.7,.28,3.786,3.93,deep);
    for(const j of sides){
      const u=j*3.45;
      m.box(u,1.7,.45,.42,.11,4.17,limestone);
      m.box(u,1.71,.59,.57,3.94,4.28,cap);
      m.beam([u,3.53,1.87],[u,2.95,2.64],.043,deep);
      m.box(u,1.76,.52,.465,.113,.718,grey);
      m.frame(j*4.148,0,-j*PI/2,()=>{
        wall(m,0,.067,1.4,2.25,2.72,white,blind);
        wall(m,0,.048,3.42,.12,.93,grey,masonry);
      });
    }
  });
}
function gateLights(m,x,z,y){
  m.box(x,z,1.69,.48,y-.124,y,deep);
  floor(m,x,z,1.54,.367,y-.165,white,lamp);
  wall(m,x,z+.261,1.51,y-.151,y-.07,white,lamp);
}
function entry(m){
  // The approach from w321097969 remains level through the lintel.
  deck(m,0,53.26,gap*2,15.72,.122,limestone);
  deck(m,0,67.06,37.9,11.88,.122,limestone);
  for(const s of sides){
    glassOffice(m,s);
    m.box(s*5.93,60,1.31,5.27,-.5,7.89,limestone);
    m.rect(s*5.93,60,1.43,5.36,7.98);
    m.box(s*5.93,62.71,1.67,.91,.013,8.06,cap);
    m.rect(s*5.93,62.798,1.93,1.214,8.18);
    m.box(s*5.93,62.72,1.89,1,7.81,8.18,slab);
    if(!m.near)continue;
    wall(m,s*5.93,63.187,.78,2.01,7.47,celadon);
    for(const j of sides)m.box(s*5.93+j*.29,63.21,.096,.187,1.57,7.42,limestone);
    m.box(s*5.93,62.82,1.76,.98,.113,1.37,grey);
    m.box(s*5.93,62.84,1.88,1.08,1.28,1.54,slab);
    m.box(s*5.93,62.87,1.85,.94,7.5,7.731,deep);
    m.box(s*4.95,59.83,.28,4.93,.164,3.19,deep);
    m.rect(s*4.95,59.83,.31,5.03,3.23);
    for(let i=0;i<12;i++){
      const z=57.46+i*.394;
      const w=s*4.753;
      post(m,w,z,.074,.23,3.21,blue);
      if(i<11)m.beam([w,.752,z],[w,2.47,z+.394],.047,iron);
    }
    for(const y of [.277,.747,2.51,3.12])m.box(s*4.73,59.66,.112,4.51,y,y+.104,iron);
    m.frame(s*5.27,60,s*PI/2,()=>{
      wall(m,0,.021,5.27,3.57,4.29,0xdcd8c9,grille);
    });
  }
  m.box(0,60.02,11.81,5.83,4.56,5.09,slab);
  shadow(m,0,60.12,11.94,6.76,4.33,5.27);
  m.box(0,61.93,11.55,1.46,5.02,7.311,limestone);
  m.box(0,62.46,11.28,.37,5.01,5.17,deep);
  m.box(0,61.99,11.64,1.78,7.25,7.5,slab);
  wall(m,0,62.718,10.39,5.154,7.228,white,name);
  m.box(0,62.98,11.17,.76,4.57,5.023,cap);
  if(!m.near)return;
  m.box(0,63.33,11.13,.19,4.789,4.95,deep);
  m.box(0,62.14,11.22,2.04,7.461,7.63,cap);
  m.box(0,56.99,11.67,.24,4.68,5.16,celadon);
  for(let j=0;j<4;j++)m.box(0,57.26+1.68*j,10.57,.231,4.347,4.56,slab);
  for(const s of sides)for(const z of [58.17,61.41])gateLights(m,s*2.12,z,4.56);
  for(const x of [-3.73,0,3.73])floor(m,x,53.23,.081,15.55,.145,slab);
  for(const z of [62,70.96])floor(m,0,z,37.81,.21,.148,grey);
}


// Pale lower trunks and the blue roadside railing come from the public
// view outside Sinpho Hotel. The actual tree positions remain estimates.
function crown(m,x,z,r,lo,hi,seed,c,n){
  const low=[x,lo,z],top=[x+r*.11,hi,z-r*.14],span=hi-lo;
  const p=(i,j)=>{
    const k=i%n,a=TAU*k/n+seed;
    const s=(.96+.114*cos(5*k+seed))*r*(j?.762:1);
    return [x+s*cos(a),lo+span*((j?.729:.285)+.065*sin(k+seed)),z+s*sin(a)];
  };
  for(let i=0;i<n;i++){
    const u=p(i,0),v=p(i+1,0);
    m.tri(low,v,u,tint(c,.72));
    const a=p(i,1),b=p(i+1,1);
    m.face(u,v,b,a,tint(c,.89+.147*sin(seed+1.44*i)));
    m.tri(a,b,top,tint(c,1.055));
  }
}
function tree(m,x,z,i,park){
  const r=park?2.61+.73*cos(2.28*i):1.98+.29*sin(i);
  const hi=park?i===9?12.38:10.57+1.46*sin(i):8.13+.61*cos(i);
  const lo=park?4.32+.37*cos(i*3.42):3.57+.33*sin(i*1.68);
  const bark=0x57534a;
  const c=[0x547347,0x516b42,0x6a814a,0x5c7246,0x5e7b54][i%5];
  const h=park&&z<-67?1.92:1.04;
  post(m,x,z,.29,-.28,h,m.near?limestone:bark);
  post(m,x,z,.256,h,lo+1.56,bark);
  m.rect(x,z,.329,.329,lo+1.58);
  m.rect(x,z,2.43*r,2.43*r,hi,lo-.89);
  m.rect(x,z,1.13*r,1.13*r,hi,lo-.74);
  if(m.near)for(let j=0;j<4;j++){
    const a=j*PI/2+i;
    const cut=[x+r*.43*cos(a),lo+.4,z+r*.43*sin(a)];
    m.beam([x,lo-.41-(j%2)*.31,z],cut,.111,bark,3);
    for(const s of sides){
      const h=lo+(hi-lo)*(.42+.121*cos(j+s+i));
      m.beam(cut,[x+r*.77*cos(a+s*.4),h,z+r*.77*sin(a+s*.4)],.082,bark,3);
    }
  }
  m.foliage(()=>{
    crown(m,x,z,r*(m.near?1:1.116),lo,hi,i,c,m.near?8:5);
    if(m.near)for(let j=0;j<3;j++){
      const a=i+j*TAU/3;
      crown(m,x+r*.635*cos(a),z+r*.635*sin(a),r*.577,lo+.13,hi-.89,j+i,tint(c,.89+.085*j),5);
    }
  });
}
function railing(m,a,b,z){
  const w=b-a,n=round(w/2.12),x=(a+b)*.5;
  m.rect(x,z,w,.148,.87);
  if(!m.near)return;
  for(const y of [.17,.743])m.box(x,z,w,.08,y,y+.061,blue);
  for(let i=0;i<=n;i++){
    const u=a+i*w/n;
    post(m,u,z,.096,.083,.843,deep);
    if(i===n)continue;
    for(let j=0;j<6;j++){
      const v=u+(j+.5)*w/(n*6);
      wall(m,v,z,.061,.187,.769,celadon);
    }
    m.beam([u,.294,z],[u+w/n,.719,z],.038,blue,3);
  }
}
function streetlight(m,x,z,s){
  if(!m.near)return;
  m.frame(x,z,s===1?0:PI,()=>{
    post(m,0,0,.31,.03,.893,blue);
    post(m,0,0,.145,.86,6.53,lead);
    m.rect(0,0,.345,.35,6.91);
    m.beam([0,6.46,0],[0,6.93,1.92],.129,blue);
    m.beam([0,5.49,0],[0,6.86,1.58],.062,deep);
    m.box(0,1.98,.51,.971,6.78,7.04,grey);
    floor(m,0,1.98,.412,.891,6.75,white,lamp);
    wall(m,0,2.48,.42,6.761,6.834,white,lamp);
  });
}
function seat(m,x,z,s){
  if(!m.near)return;
  m.frame(x,z,s===1?0:PI,()=>{
    for(const y of [.481,.77,.919])m.box(0,y<.6?0:-.24,3.46,y<.6?.434:.083,y,y+.12,0x9c7250);
    for(const i of [-1,0,1]){
      m.box(i*1.39,0,.14,.51,.042,.53,grey);
      post(m,i*1.39,-.228,.073,.35,1.06,iron);
    }
    m.rect(0,0,3.47,.58,1.071);
  });
}
function hedge(m,x,z,w,d,seed){
  const n=max(1,round(w/1.75));
  m.box(x,z,w,d,-.13,.478,grey,0,1,1,limestone);
  m.rect(x,z,w,d,1.47);
  m.turf(()=>floor(m,x,z,w-.23,d-.23,.508,0x859152));
  if(!m.near)return;
  wall(m,x,z+.5*d+.027,w,.119,.425,limestone,masonry);
  m.foliage(()=>{
    for(let i=0;i<n;i++)crown(m,x+w*((i+.5)/n-.5),z,.831,.514,1.32+.21*cos(i+seed),seed+i,0x70844b,6);
  });
}
function promenade(m){
  for(const s of sides){
    const x=34.275*s;
    deck(m,x,66.96,30.65,12.08,.122,0xeee6d9);
    hedge(m,s*29.42,62.78,17.72,2.06,s);
    for(const u of [23.24,34.8])seat(m,s*u,64.65,1);
    streetlight(m,s*17.14,71.33,1);
    streetlight(m,s*45.67,70.7,1);
    // Low benches under the backdrop. Keep them away from stair mouths.
    for(const u of [22.35,26.11])seat(m,s*u,-45.27,1);
    for(const u of [24.15,28.01])seat(m,s*u,45.22,-1);
  }
  railing(m,-49.3,-16.4,72.58);
  railing(m,14.5,22.34,72.58);
  for(const [i,x]of [-48.31,-41.54,-34.77,-28,-21.23,21.23,28,34.77,41.54,48.31].entries()){
    const z=70.94;
    tree(m,x,z,i,false);
    m.box(x,z,1.69,1.69,.109,.221,slab);
    m.turf(()=>floor(m,x,z,1.394,1.394,.249,0x758843));
  }
  deck(m,0,-64.06,99.2,6.24,.16,0xe3decd);
  for(const [i,x]of [-61,-52,-44,-36,-27,-18,-9,0,9,18,27,36,44,52,61].entries())
    tree(m,x,-70.24-1.29*sin(i),i,true);
  for(const [i,x,z]of [[5,70,-66],[2,79.2,-62.24],[0,90.34,-56.38],[7,98.3,-50.61],
    [0,-76.2,-65.29],[6,-81.83,-62],[1,-91.24,-56.21],[3,-99.12,-48.91],
    [3,76.32,67.3],[2,85.1,63.56],[1,97.3,53.79],[4,103.7,43.3]])
    tree(m,x,z,i,true);
  for(const s of sides){
    streetlight(m,s*41.58,-66.71,-1);
    streetlight(m,s*13.52,-66.71,-1);
    for(const x of [8.51,24.72,35.31])seat(m,s*x,-61.99,-1);
  }
}

export function sinpho(m){
  m.frame(-1.3,-2.22,0,()=>{
    playingField(m);
    basket(m);
    sidesOfBowl(m);
    gateEnds(m);
    entry(m);
    promenade(m);
  });
}
