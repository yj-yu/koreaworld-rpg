// Public frontages in Kaesong. The OSM outlines establish the relative
// position of the wings. Heights, inaccessible sides and interiors are
// interpretations of the dated photographs, not surveyed floor plans.
import {PI,TAU,cos,sin,tint,mix,TEX} from './model-kit.mjs';

const sides=[-1,1];
const count=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
const white=0xffffff,pearl=0xe5e2d8,stone=0xb5b4aa,glass=0x526363,porcelain=0xf2efe5;
const gallery=TEX.screen,joinery=TEX.ryomyong,ceramic=TEX.rim;
const page=n=>(n/256-.009)/.982;
const uv=(x,y)=>[page(x),1-page(y)];
const patch=(l,t,r,b)=>[uv(l,b),uv(r,b),uv(r,t),uv(l,t)];
const fleck=patch(185,4,252,37),bulb=patch(149,5,176,35);
const veined=patch(143,200,252,251);
const reflection=patch(167,163,252,226);
const lift=([x,y,z],h)=>[x,y+h,z];
function panel(m,x,z,w,y,t,col,cell=0,area){
  const a=x-w*.5,b=x+w*.5;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],col,cell,area);
}
function rect(x,z,w,d,y){
  return [[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
}
function edge(m,a,b,c){
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    m.face(a[i],a[j],b[j],b[i],c);
  }
}
// Clipped masonry and floor plates do not carry hidden bottom surfaces.
function slab(m,x,z,w,d,y,t,c,top=c){
  const a=rect(x,z,w,d,y),b=rect(x,z,w,d,t);
  edge(m,a,b,c);
  if(top!=null)m.face(...b,top);
}
function ground(m,x,z,w,d,t,c=stone){
  slab(m,x,z,w,d,-.24,t,c,tint(c,1.1));
  m.tread(x,z,w,d,t);
}
function rim(m,lo,hi,c){
  for(let i=0;i<hi.length;i++){
    const j=(i+1)%hi.length;
    m.face(lo[j],lo[i],hi[i],hi[j],tint(c,1+.041*sin(i*4.18)));
  }
}
function cap(m,pts,p,c){
  for(let i=0;i<pts.length;i++)m.tri(pts[(i+1)%pts.length],pts[i],p,c);
}
function crown(m,x,z,w,d,b,h,c,s,n=6){
  const a=[],q=[];
  for(let i=0;i<n;i++){
    const t=s+TAU*i/n,dx=w*cos(t)*(.94+.1*sin(7.2*t)),dz=d*sin(t)*(.95+.098*cos(4.8*t));
    a.push([x+dx,b,z+dz]);
    const r=.66+.15*sin(8*t+s);
    q.push([x+r*dx,b+h*(.72+.14*cos(t*5)),z+r*dz]);
  }
  rim(m,a,q,c);cap(m,q,[x+w*.04,b+h,z-d*.094],tint(c,1.07));
}
function topiary(m,x,z,r,h,k,base=.05){
  if(!m.near)return;
  const c=tint(0x536c36,1+.21*sin(k*2.67));
  crown(m,x,z,r,r*.938,base-.03,h*.97,c,k,8);
  const n=r<.41?2:r<.801?4:6;
  for(let j=0;j<n;j++){
    const a=k+j*TAU/n;
    crown(m,x+r*.56*cos(a),z+r*.514*sin(a),r*.444,r*.383,base+h*.275,h*(.6+.164*sin(a)),tint(c,1+.081*cos(a)),a,5);
  }
  if(h>.62)m.rect(x,z,r*1.41,r*1.3,base+h*.9);
}
function maple(m,x,z,h,k,green=0x668440){
  const trunk=0x645443;
  if(!m.near){
    m.beam([x,-.15,z],[x,h*.65,z],h*.052,trunk);
    m.foliage(()=>crown(m,x,z,h*.36,h*.34,h*.44,h*.56,green,k,5));
    return;
  }
  const p=[x+.06,h*.384,z+.19];
  m.beam([x,-.14,z],p,h*.053,trunk,6);
  m.rect(x,z,h*.063,h*.064,.71*h);
  count(7,j=>{
    const a=k+j*2.39,r=h*(.25-.019*j),b=[x+cos(a)*r,h*(.536+j*.044),z+sin(a)*r];
    const shoulder=mix(p,b,.56);shoulder[1]+=h*.031;
    m.beam(p,shoulder,h*.031,trunk,5);
    m.beam(shoulder,b,h*.024,trunk,5);
    count(3,i=>{
      const t=a+i*2.72,q=[b[0]+h*.105*cos(t),b[1]+h*(.083+i*.018),b[2]+h*.14*sin(t)];
      m.beam(b,q,h*.012,tint(trunk,.89),4);
      m.foliage(()=>crown(m,q[0],q[2],h*.16,h*.157,q[1]-h*.068,h*.178,tint(green,.97+.159*cos(a+i)),t,7));
    });
  });
}

// Four curved pans meet at the hips. The upper triangle springs from
// the end pan, leaving daylight over a shaded concrete soffit.
function hip(m,w,d,y,h,c,over,gable=false,rise=.66){
  const A=w*.5,B=d*.5,g=.488,short=Math.min(A*.31,B*.49);
  const reach=t=>A-short*Math.min(1,t/g);
  const fall=(u,t)=>y+h*(.382*t+.618*t*t)+rise*(1-.72*t)*u**6;
  const side=(u,t,s)=>[reach(t)*u,fall(u,t),s*B*(1-t)];
  const end=(u,t,s)=>[s*reach(t),fall(u,t)*(1-t/g)+fall(1,t)*t/g,B*u*(1-t)];
  const n=m.near?(w>30?10:8):4;

  function belt(f,s,a,b,outer){
    const p=f(a,0,s),q=f(b,0,s);
    const lower=pt=>lift(pt,-.346);
    const inner=([x,t,z])=>[x*(1-over/A),y-.83,z*(1-over/B)];
    if(m.near){
      const r=outer?A:B,v=Math.min(16,Math.max(2,Math.round(r*(b-a)/.27)));
      m.face(lower(p),lower(q),q,p,white,ceramic,patch(4,132,4+v*15.48,156));
      m.face(inner(p),inner(q),lower(q),lower(p),0xb7b4ad,ceramic,patch(4,163,4+v*15.48,191));
      if(gable){
        const j=Math.max(2,Math.round(r*(b-a)/.33));
        for(let i=0;i<j;i++){
          const t=(i+.5)/j;
          m.beam(mix(inner(p),inner(q),t),lift(mix(p,q,t),-.386),.129,pearl);
        }
      }
    }else m.face(lower(p),lower(q),q,p,pearl);
  }
  for(const s of sides)for(const f of [side,end]){
    const outer=f===side;
    const levels=m.near?(outer?[0,.228,g,.76,1]:[0,.228,g]):outer?[0,g,1]:[0,g];
    const seg=outer?n:m.near?6:4;
    count(seg,i=>{
      const a=i*2/seg-1,b=(i+1)*2/seg-1;
      belt(f,s,a,b,outer);
      for(let j=1;j<levels.length;j++){
        const t=levels[j-1],v=levels[j],p=f(a,t,s),q=f(b,t,s);
        const color=tint(c,1.06+.085*t+.025*cos(i*2.81));
        if(m.near){
          const span=(outer?A:B)*(b-a);
          const strips=Math.min(16,Math.max(3,Math.round(span/.253)));
          m.face(p,q,f(b,v,s),f(a,v,s),color,ceramic,patch(4,4,4+strips*15.48,125));
        }else m.face(p,q,f(b,v,s),f(a,v,s),tint(color,.808));
      }
    });
    if(outer)continue;
    const a=end(-1,g,s),b=end(1,g,s),peak=side(s,1,1);
    if(m.near){
      const u=side(s,.76,-1),v=side(s,.76,1);
      m.face(a,b,v,u,pearl,ceramic,[uv(4,252),uv(132,252),uv(98,231),uv(38,231)]);
      m.tri(u,v,peak,pearl,ceramic,[uv(38,231),uv(98,231),uv(68,200)]);
    }else m.tri(a,b,peak,pearl,ceramic,[uv(4,252),uv(132,252),uv(68,200)]);
    if(m.near){
      for(const q of sides){
        const e=side(s,0,q),elbow=side(s,.228,q),mid=side(s,g,q),upper=side(s,.76,q);
        m.beam(e,elbow,.172,tint(c,.829),6);
        m.beam(elbow,mid,.172,tint(c,.838),6);
        const start=lift(mid,.021),endPt=lift(peak,.069);
        m.beam(start,upper,.235,pearl);
        m.beam(upper,endPt,.235,pearl);
        m.beam(lift(start,.116),lift(upper,.114),.163,c,6);
        m.beam(lift(upper,.114),lift(endPt,.137),.163,c,6);
        const p=lift(e,-.094);
        m.beam(p,lift(e,.246),.196,tint(c,.724),6);
      }
      m.box(peak[0],0,.324,.371,peak[1]-.206,peak[1]+.52,tint(c,.762));
      m.beam([peak[0]-.174*s,peak[1]+.371,0],[peak[0]+.24*s,peak[1]+.492,0],.19,tint(c,.63),6);
    }
  }
  for(let i=0;i<n;i++){
    const p=side(i*2/n-1,1,1),q=side((i+1)*2/n-1,1,1);
    if(m.near){
      m.beam(lift(p,.038),lift(q,.038),.289,pearl,5);
      m.beam(lift(p,.202),lift(q,.202),.171,tint(c,.72),6);
    }else m.face(p,q,lift(q,.247),lift(p,.247),porcelain);
  }
}

// Outward from a top landing. Only the exposed vertical face and walking
// surface are drawn, so adjoining steps do not share a hidden end plane.
function flight(m,x,z,w,n,d,h,col,steps=m.near){
  const l=x-w/2,r=x+w/2;
  for(let i=0;i<n;i++){
    const a=z+i*d,b=a+d,t=(n-i)*h;
    m.tread(x,(a+b)/2,w,d,t);
    if(!steps)continue;
    const c=tint(col,.967+.029*sin(i*.74));
    m.face([l,t,b],[r,t,b],[r,t,a],[l,t,a],tint(c,1.1),joinery,fleck);
    panel(m,x,b,w,t-h,t,c,joinery,fleck);
    for(const u of [l,r])m.face([u,-.038,a],[u,-.038,b],[u,t,b],[u,t,a],tint(c,.81));
    const k=Math.ceil(w/1.71);
    for(let j=1;j<k;j++){
      const u=l+(j+(i%2)*.48)*w/k;
      panel(m,u,b+.026,.028,t-h+.013,t-.009,tint(c,.7));
    }
  }
  if(!steps)m.face([l,0,z+n*d],[r,0,z+n*d],[r,n*h,z],[l,n*h,z],col);
}


// The stamp hall is west-facing. The taller outer halls project beyond
// a recessed shopfront. Both front gables look over the parking court.
const jade=0x76a99c,bronze=0x896d45,granite=0xdad0c5;
function darkWindow(m,x,z,w,b,h){
  panel(m,x,z,w,b,b+h,bronze);
  panel(m,x,z+.033,w-.124,b+.052,b+h-.07,0xb4b5b5,gallery,reflection);
  m.box(x,z+.048,.075,.072,b+.023,b+h-.045,bronze);
  m.box(x,z+.091,w+.14,.132,b-.096,b+.005,0xaca99d);
}
function endHall(m,x,w,z,d,s){
  const face=z+d*.5;
  slab(m,x,z,w,d,-.28,3.685,granite,stone);
  m.rect(x,z,w,d,3.71);
  // The rear building turns towards the right gable. Shorten the
  // inward overhang there to clear both mapped corners.
  const trim=s>0?.622:0;
  m.frame(x+trim*.392,z,PI/2,()=>hip(m,d+2.08,w+2.01-trim,4.177,2.546,jade,1.15,true,.53));
  const px=x-s*(w/2-.386),pz=face+.022;
  if(!m.near){
    panel(m,x,face+.047,w*.534,1.06,3.12,glass);
    return;
  }
  slab(m,x,z,w+.103,d+.136,-.14,.32,0x9a9388,stone);
  slab(m,x,z,w+.164,d+.12,3.18,3.56,0xb7aea3,0xa79f92);
  panel(m,x,face+.089,w-.22,.401,3.15,white,joinery,fleck);
  darkWindow(m,x,face+.16,w*.47,1.08,2.014);
  for(const a of sides)m.box(x+a*w*.327,face+.106,.255,.171,.304,3.257,0xbcb0a1);
  for(const h of [.82,1.93,3.115])panel(m,x,face+.11,w-.14,h,h+.03,0x969085);
  m.ring(px,pz,.409,.409,.226,.368,.368,3.419,0xc0a99b,14);
  m.ring(px,pz,.404,.404,3.35,.442,.442,3.611,0xc7b5a6,14);
  m.rect(px,pz,.715,.76,3.61);
  m.frame(x+s*w*.5,z,-s*PI/2,()=>{
    const k=Math.ceil(d/3.7);
    count(k,i=>{
      const u=(i-(k-1)*.5)*d/k;
      if(i!==1)darkWindow(m,u,.062,2.26,1.237,1.74);
      else panel(m,u,.075,2.26,1.235,2.98,pearl,joinery,fleck);
    });
  });
  m.frame(x,z-d*.5,PI,()=>{
    darkWindow(m,-1.76,.05,2.11,1.21,1.72);
    darkWindow(m,1.76,.05,2.11,1.21,1.72);
  });
  // Low retaining rail, a narrow green bed and square granite stanchions.
  const rz=face+1.04;
  slab(m,x,rz,w+.182,.317,-.13,.262,0xaba598);
  slab(m,x,rz,w+.089,.222,.243,.491,0xe3decb);
  for(const a of sides)slab(m,x+a*(w/2-.171),face+.567,.271,1.044,-.18,.451,stone);
  count(5,i=>{
    const u=x+(i-2)*(w-.14)/4;
    m.box(u,rz+.022,.266,.411,.211,.616,0xd2cdbc);
  });
  m.turf(()=>m.face(...rect(x,face+.497,w-.338,.829,.129),0x7a844a));
  m.rect(x,face+.548,w+.146,1.29,.65);
  // A low condenser is set against the inner return of the left bay.
  if(s<0){
    m.frame(x+w/2+.349,face-.882,-PI/2,()=>condenser(m,0,0,.121));
    m.rect(x+w/2+.348,face-.882,.629,1.067,.684);
  }
  // Return of the strip behind the gable. Small shrubs stay below the sign.
  for(let i=0;i<5;i++)topiary(m,x+(i-2)*1.29,face+.56,.229,.278,s+i,.131);
}
function picture(m,x,z,b,w,h,flower=false){
  const ox=[patch(4,49,132,155),patch(140,49,252,155),patch(83,54,4,151),patch(132,69,42,126),patch(252,146,143,61)][+flower];
  m.box(x,z,w,.096,b,b+h,0x7c5a34);
  panel(m,x,z+.075,w-.033,b+.017,b+h-.017,0xd5ab63);
  panel(m,x,z+.103,w-.084,b+.051,b+h-.051,0xf8efd9);
  panel(m,x,z+.126,w-.17,b+.098,b+h-.098,[white,white,0xd5c4b3,0xbdcfda,0xd1e3ca][+flower],gallery,ox);
}
const profiles=[
  [[0,.64],[.13,.64],[.42,.95],[.65,1],[.83,.43],[.92,.36],[1,.58]],
  [[0,.49],[.12,.61],[.32,1],[.56,.85],[.72,.35],[.92,.34],[1,.54]],
  [[0,.77],[.09,.77],[.33,.994],[.72,.88],[.89,.64],[1,.69]]
];
function vessel(m,x,z,b,r,h,k){
  const p=profiles[k%3],n=8,c=[0xb2ceb8,0xf0ece1,0x5a7976,0xd4e2ce,0x899e8b][k%5];
  const circle=(v,d)=>Array.from({length:n},(_,j)=>[x+d*r*cos(TAU*j/n),b+h*v,z+d*r*sin(TAU*j/n)]);
  let a=circle(...p[0]);
  for(let i=1;i<p.length;i++){
    const q=circle(...p[i]);
    if((i===3||i===4)&&k%2){
      count(n,j=>{
        const u=(j+1)%n;
        m.face(a[u],a[j],q[j],q[u],white,gallery,patch(104+11*(j%5),165,115+11*(j%5),225));
      });
    }else rim(m,a,q,i===1?tint(c,.79):i===p.length-1?tint(c,1.15):c);
    a=q;
  }
  const neck=circle(1,p.at(-1)[1]*.54);
  rim(m,a,neck,tint(c,1.06));
  cap(m,neck,[x,b+h*.912,z],tint(c,.38));
}
function album(m,x,z,y,w,tilt){
  const p=(u,v,t)=>[x+u*w,y+t+tilt*v,z-w*.683*v];
  m.face(p(-.5,0,0),p(.5,0,0),p(.5,1,0),p(-.5,1,0),0x43392e);
  m.face(p(-.472,.04,.028),p(.472,.04,.028),p(.472,.96,.028),p(-.472,.96,.028),white,gallery,patch(4,163,95,225));
  m.beam(p(0,-.014,.05),p(0,1.02,.05),.032,0xe0cc98);
}
function casework(m,x,z,w,n,k){
  slab(m,x,z,w,.864,.277,.985,0x64402e,null);
  m.box(x,z,w+.103,.984,.939,1.073,0xb09a71,0,1,1,0xc9bc9e);
  panel(m,x,z+.459,w-.132,.451,.896,0xba9784,gallery,patch(4,231,252,251));
  m.rect(x,z,w+.092,.98,1.28);
  if(!m.near)return;
  count(n,j=>{
    const u=x+(j-(n-1)/2)*(w-.3)/n;
    m.box(u,z+.504,w/n-.085,.032,.472,.878,0x78513c);
    m.box(u,z+.557,.138,.071,.742,.795,0xc39b54);
    if(k<0)album(m,u,z+.353,1.112,Math.min(.91,w/n-.12),.287);
    else vessel(m,u,z+.038,1.061,.159+.033*cos(j*5.2),.497+.137*sin(j*6.75+.19),j+k);
  });
}
function displayHall(m){
  m.face(...rect(-.5,.439,15.758,11.774,.301),0xc3b9a6);
  m.tread(-.5,.439,15.7,11.774,.301);
  ground(m,-.5,6.962,4.122,1.28,.302,0xc1baa8);
  flight(m,-.5,7.602,4.122,2,.387,.146,pearl,true);
  const door=1.74;
  m.box(-.5,-5.58,15.68,.337,-.07,3.802,0xe4ddcf);
  m.rect(-.5,-5.58,15.68,.337,3.82);
  for(const s of sides){
    const x=-.5+s*(door+3.057);
    slab(m,x,6.271,6.178,.412,-.079,3.72,granite);
    m.rect(x,6.271,6.112,.41,3.64);
    if(m.near)darkWindow(m,x,6.524,4.92,1.068,1.962);
    else panel(m,x,6.524,4.92,1.068,3.03,glass,gallery,reflection);
    const u=-.5+s*door;
    m.box(u,6.264,.134,.624,.247,3.089,bronze);
    // The dark side leaves are folded back into the reveal.
    m.box(u-s*.056,5.52,.09,1.386,.359,2.78,0x6d6758);
    m.rect(u-s*.056,5.52,.138,1.41,2.83);
    m.frame(u,5.52,s*PI/2,()=>{
      panel(m,0,.129,1.221,.534,2.668,0xe0d8c9,gallery,reflection);
      m.box(-.413,.207,.054,.064,1.318,1.831,0xc6a875);
    });
    m.frame(-.5+s*7.784,.31,s*PI/2,()=>{
      const a=s===1?.053:.026;
      panel(m,0,a,11.61,.318,3.596,0xe7ded0);
      panel(m,0,a+.032,11.55,.344,.52,0x77513b);
      if(m.near)for(const [u,i,w]of [[-3.62,0,2.81],[.23,1,2.44],[3.77,2,2.83]])picture(m,u,.159,1.53,w,1.816,(i+s+3)%5);
      casework(m,-1.13,.746,5.888,7,s===-1?2:-1);
    });
    m.frame(x,6.034,PI,()=>{
      panel(m,0,.047,5.955,.317,3.488,0xd5c9b6);
      panel(m,0,.075,4.95,1.061,3.049,0xe3dabe,gallery,reflection);
    });
  }
  // A high fascia with the perforated lozenge seen on the Kaesong tablet.
  m.box(-.5,6.248,3.56,.69,2.842,3.8,0xbcb4a4);
  m.box(-.5,6.731,5.83,.391,2.871,3.772,0xb8b3aa);
  panel(m,-.5,7.015,5.672,2.879,3.761,white,gallery,patch(3,3,252,40));
  m.face(...rect(-.5,.292,15.59,11.559,3.62),0xc3bbaa);
  if(m.near)for(const x of [-5.74,-.63,4.75]){
    for(const z of [-3.29,1.775]){
      m.box(x,z,1.617,.457,3.475,3.649,0xe5dfd1);
      m.face(...rect(x,z,1.45,.324,3.45),white,joinery,bulb);
    }
  }
  for(const z of [-4.48,-2.22,.06,2.38,4.635])m.box(-.5,z,15.59,.096,3.422,3.685,0xb4a689);
  casework(m,-.5,-4.687,12.621,14,3);
  for(let i=0;i<5;i++){
    const x=-.5+(i-2)*2.766,w=[2.34,2.08,2.57,2.12,2.27][i];
    if(m.near)picture(m,x,-5.323,1.76,w,1.48,[2,1,0,4,3][i]);
    else panel(m,x,-5.21,w,1.76,3.24,white,gallery,patch(4,49,132,155));
  }
  // Low display islands leave a straight route from the threshold.
  for(const s of sides){
    const x=-.5+s*3.446;
    m.frame(x,.591,s*.094,()=>{
      const w=2.138;
      m.box(0,0,w,1.075,.29,1.06,0x8a583c);
      m.box(0,0,w+.136,1.181,1.046,1.154,0xc6a373,0,1,1,0xcebd95);
      m.rect(0,0,w+.131,1.178,1.38);
      if(!m.near)return;
      for(const a of sides){
        album(m,a*.504,.422,1.182,.893,.318);
        m.box(a*1.058,-.034,.051,1.046,1.137,1.344,0x755232);
      }
      m.box(0,-.507,2.167,.066,1.128,1.515,0x9b714d);
    });
  }
}

function paving(m,l,r,a,b,h,c,joint=1.13){
  const x=(l+r)*.5,z=(a+b)*.5,w=r-l,d=b-a;
  const [p,q,s,t]=rect(x,z,w,d,h);
  if(!joint)m.face(p,q,s,t,c);
  else m.wall(p,q,t,s,c,TEX.paving,w/joint,d/joint);
  m.tread(x,z,w,d,h);
}

export function kaestamp(m){
  endHall(m,-12.304,7.873,-.192,17.698,-1);
  endHall(m,11.816,8.929,-.031,17.286,1);
  m.frame(-.49,.33,0,()=>hip(m,17.18,14.07,4.078,1.892,tint(jade,.91),1.089,false,.241));
  // The gallery lookout starts inside the hall, with the camera outside.
  // Keep its open doors, stairs and display cases even without the detail file.
  paving(m,-8.361,7.34,6.466,8.425,.065,0xd5cdb5,m.near?1.13:0);
  paving(m,-14.28,18.64,8.425,14.056,.065,0xcfc7b3,m.near?1.13:0);
  paving(m,-17.48,-14.28,8.425,12.516,.065,0xd4cbb1,m.near?1.13:0);
  // The forecourt narrows at the corner of the parking area. A break in
  // the clipped border keeps the landing accessible from the parking bay.
  paving(m,-13.18,18.64,14.056,15.089,.065,0xd7ceb9,m.near?1.13:0);
  paving(m,-11.41,-3.16,15.089,16.372,.065,0xd8cfba,m.near?1.13:0);
  paving(m,-8.424,-3.16,16.372,17.942,.065,0xd5cdb5,m.near?1.13:0);
  for(const s of sides){
    const x=-.594+10.958*s,z=13.416;
    slab(m,x,z,6.377,.794,.031,.141,0xbeb19e);
    m.tread(x,z,6.377,.794,.141);
    if(!m.near)continue;
    m.turf(()=>m.face(...rect(x,z,6.241,.674,.171),0x788050));
    count(5,i=>topiary(m,x+1.256*(i-2),z,.283+.041*sin(i*4.29),.417+.055*sin(i*3.2+s),i*s,.169));
  }
  if(m.near)for(const [x,z,r]of [[-17.59,10.54,.72],[-16.78,11.33,.623],[17.798,9.365,.71],[18.81,8.391,.72]])topiary(m,x,z,r,r*1.31,x+z,.094);
  displayHall(m);
  maple(m,-18.27,6.15,7.402,1.92);
  maple(m,19.53,-5.41,7.09,4.617);
}


// Janamsan Hotel. The garden facade is the east wing of an H-plan.
// A set-back rear bar and narrow cross passage enclose two open courts.
const stucco=0xd3d0c5,stoneDark=0x626362,brass=0xb6a376;
const casement=i=>i?patch(131,44,252,134):patch(4,44,125,134);
const upper=[5.53,8.71,11.89];

function distantWall(m,x,z,w,b,t,n,rows,c){
  const bay=w/n;
  for(let i=0;i<n;i+=4){
    const k=Math.min(n-i,4);
    panel(m,x-w/2+bay*(i+k/2),z,k*bay,b,t,c,joinery,patch(90,143,90+19.5*k,143+20*rows));
  }
}
function windows(m,x,z,w,n,levels,groundFloor=false){
  const bay=w/n;
  if(!m.near){
    distantWall(m,x,z,w,levels[0]-.529,levels.at(-1)+2.653,n,levels.length,0xe8e7e2);
    return;
  }
  count(n,i=>{
    const u=x+bay*(i+.5-n*.5);
    for(let j=0;j<levels.length;j++){
      const y=levels[j],a=(i*7+3*j)%5,w=Math.min(bay*.686,2.467);
      panel(m,u,z,w,y,y+1.822,tint(white,.874+.047*a),joinery,casement(a===1));
      if(groundFloor||i%3===1)m.box(u,z+.063,w+.134,.132,y-.104,y-.019,0xb8b7af);
    }
  });
}
function condenser(m,x,z,y){
  m.box(x,z,.914,.442,y,y+.523,0xb2b5ad);
  m.box(x+.174,z+.214,.392,.045,y+.066,y+.467,0x656d6a);
  for(let j=0;j<5;j++)panel(m,x+.174,z+.293,.391,y+.081+j*.077,y+.11+j*.077,0x92988e);
  for(const a of sides)m.box(x+a*.326,z,.068,.574,y-.086,y+.046,0x56574f);
  m.beam([x-.407,y+.243,z],[x-.635,y+.43,z-.162],.057,0xb9b6a8);
}
// Keep both the party wall and the link to the west wing unglazed.
function courtyardWindows(m,z,levels){
  for(const [x,w,n] of [[-5.213,25.661,7],[19.926,7.459,2]]){
    m.frame(x,z,PI,()=>windows(m,0,.067,w,n,levels,levels.length===1));
  }
}
function guestFloor(m){
  const x=-2.777,z=15.563,w=53.943,d=17.009;
  const end=z+d*.5;
  slab(m,x,z,w,d,4.593,15.368,stucco,m.near?null:0xaeaba1);
  if(!m.near)m.box(-14.18,22.37,8.57,6.18,15.195,17.692,stucco);
  m.rect(x,z,w,d,15.35,4.562);
  courtyardWindows(m,z-d*.5,upper);
  for(const s of sides){
    m.frame(x+s*w/2,z,-s*PI/2,()=>{
      if(s===1)windows(m,0,.081,d,5,upper);
      else{
        for(const u of [-3.127,.03,3.267])for(const y of upper){
          panel(m,u,.075,.791,y-.126,y+1.651,0xc4c7c2,joinery,patch(5,142,82,224));
          if(m.near){
            m.box(u,.091,.98,.27,y-.26,y-.161,0xe0dbd0);
            m.box(u,.127,.939,.337,y+1.692,y+1.791,0xded7ce);
          }
        }
      }
      if(m.near){
        for(const t of [-4.75,-1.75,1.64,4.88])m.box(t,.079,.239,.321,4.583,15.491,0xd8d5c9);
        for(const y of upper)m.box(0,.061,d+.018,.212,y-.75,y-.675,0xbabbb4);
      }
    });
  }
  if(!m.near){
    windows(m,-23.62,end+.066,12.189,3,upper);
    windows(m,7.332,end+.06,33.392,9,upper);
    panel(m,-14.15,end+.486,8.414,4.88,14.9,0x9aabae,TEX.office,patch(3,3,61,93));
    return;
  }
  m.box(x,z,w+.282,d+.294,15.258,15.556,0xb0aca1);
  m.box(x,z,w+.22,d+.357,4.619,4.993,0xb9b6ac);
  for(const y of upper){
    m.box(x,end+.044,w+.073,.176,y-.689,y-.641,0xbcbcb6);
    m.box(x,end+.062,w+.079,.324,y+1.91,y+1.981,0xc5c0b6);
  }
  // Each of the three upper rows has its own vent and curtain pattern.
  const bays=[-27.648,-23.529,-19.41,-7.301,-3.585,.131,3.847,7.563,11.279,14.995,18.711,22.427];
  for(const [i,u]of bays.entries()){
    if(i!==2)m.box(u-1.641,end+.074,.163,.231,4.954,15.273,0xc5c3b9);
    for(const [j,y]of upper.entries()){
      const w=i<3?2.743:2.438;
      m.box(u,end+.067,w+.162,.229,y-.088,y+1.839,0xaea99c);
      panel(m,u,end+.201,w,y,y+1.79,tint(white,.929+.06*sin(i+j)),joinery,casement((i*4+j*2)%7<=2));
      m.box(u,end+.226,w+.085,.233,y-.079,y+.023,pearl);
      if((3*i+j*11)%7<=1)condenser(m,u-.865,end+.371,y-.321);
    }
  }
  for(const s of sides)m.box(x+s*(w/2-.313),end+.081,.422,.339,4.749,15.512,pearl);
  // Slender fins continue up past the three landings to the open sunshade.
  m.box(-14.272,24.378,8.071,.797,4.635,15.475,0xbebcb4);
  for(const y of upper){
    for(const u of [-16.755,-14.256,-11.757])panel(m,u,24.803,2.235,y-.291,y+1.779,0xd7dddc,joinery,casement(u<-16));
    m.box(-14.274,24.81,8.259,.362,y-.49,y-.319,0xd9d6ca);
  }
  count(4,i=>{
    const a=i===0||i===3,u=-14.277+(i-1.5)*2.511;
    m.box(u,24.89,a?.416:.185,a?.696:.582,4.688,15.788,a?pearl:0xd6d2c3);
    m.box(u,24.583,.23,.23,15.412,16.59,pearl);
    if(a)m.box(u,19.897,.316,.316,15.353,16.605,pearl);
  });
  m.box(-14.303,22.408,8.791,6.264,16.513,16.926,pearl);
  m.box(-14.27,22.324,8.923,6.379,16.873,17.029,0xbebdb5);
  m.box(-14.352,20.621,4.713,2.143,15.426,17.73,0xbebbb2);
  m.box(-14.362,20.56,5.022,2.433,17.681,17.918,0xcacac4);
}
function guestBase(m){
  const x=-14.41;
  // Walls around a recessed lobby. Continuous service wing on the west.
  const parts=[
    [-29.804,-17.76,6.993,24.168],[-11.053,24.232,6.704,24.135],
    [-17.783,-11.032,6.721,19.784]
  ];
  for(const [l,r,a,b]of parts){
    const u=(l+r)/2,v=(a+b)/2;
    slab(m,u,v,r-l,b-a,-.375,4.729,0xdce3cb,null);
    m.rect(u,v,r-l,b-a,4.702);
    if(m.near&&l!==-17.783)slab(m,u,v,r-l+.188,b-a+.182,-.257,.831,0xa09c92);
  }
  const set=[[-23.931,11.753,3,24.168],[7.022,33.695,9,24.135]];
  for(const [u,w,n,z]of set){
    if(!m.near){
      windows(m,u,z+.124,w,n,[1.651]);continue;
    }
    count(n,i=>{
      const v=u+w*(i+.5-n*.5)/n;
      m.box(v,z+.071,2.487,.264,1.298,4.125,0xb4b5aa);
      panel(m,v,z+.242,2.361,1.354,4.07,white,joinery,patch(176,141,252,224));
      m.box(v,z+.243,2.681,.303,1.221,1.356,0xe6e5dc);
      if(i<n-1)m.box(v+w/n*.5,z+.229,.292,.543,.808,4.651,0xb9b6ae);
    });
  }
  courtyardWindows(m,6.619,[1.753]);
  for(const s of sides)m.frame(s<0?-29.804:24.232,15.517,-s*PI/2,()=>windows(m,0,.204,16.32,4,[1.579],true));
  // The west service wing and its connector respect the notch occupied by
  // the separate two-storey neighbour at the southwest corner.
  const partsBack=[[-22.842,26.011,-24.856,-10.304],[8.738,15.636,-10.381,6.764]];
  for(const [l,r,a,b]of partsBack){
    const connector=l>0,x=(l+r)/2,z=(a+b)/2,w=r-l,d=b-a,h=connector?8.061:11.584;
    slab(m,x,z,w,d,-.243,h,0xd4d1c3,0xa6a59b);
    m.rect(x,z,w,d,h);
    if(connector){
      for(const s of sides)m.frame(x+s*w/2,z,-s*PI/2,()=>windows(m,0,.052,d,5,[1.524,4.862]));
    }else{
      windows(m,-5.299,b+.043,26.584,7,[1.564,4.85,8.197]);
      windows(m,20.831,b+.044,9.926,3,[1.564,4.85,8.197]);
      m.frame(x,a,PI,()=>windows(m,0,.06,w,13,[1.564,4.85,8.197]));
      m.frame(r,z,-PI/2,()=>windows(m,0,.058,d,4,[1.564,4.85,8.197]));
    }
    if(m.near)m.box(x,z,w+.186,d+.198,h-.114,h+.19,0xb8b7ae);
  }
  if(!m.near)m.box(x,22.6,8.84,5.958,-.21,4.721,glass);
}

// Furniture within the short vestibule is interpretive. The sign, doors,
// recessed lights and seven granite risers follow the entrance photograph.
function teaTable(m,x,z){
  const wood=0x734b34;
  for(const a of sides)for(const b of sides)m.box(x+a*.491,z+b*.276,.087,.097,1.064,1.675,wood);
  m.box(x,z,1.221,.737,1.632,1.715,wood,0,1,1,0xac7650);
  m.box(x,z,.906,.527,1.694,1.748,0x90602f,0,1,1,brass);
  for(const a of sides){
    const v=z+a*.108;
    m.ring(x-.239,v,.111,.111,1.741,.11,.11,1.777,0xc7bfa8,8);
    m.ring(x-.239,v,.053,.053,1.769,.079,.079,1.879,pearl,8,0x7f4d32);
    m.box(x+.165,z+a*.727,.671,.538,1.019,1.548,0x683c2b);
    m.box(x+.165,z+a*.749,.635,.526,1.51,1.603,0x9a5441);
    m.box(x+.165,z+a*.951,.667,.093,1.574,2.032,wood);
    m.rect(x+.165,z+a*.745,.651,.524,2.02);
  }
  m.ring(x+.116,z,.138,.138,1.738,.162,.162,1.901,0xc6d9be,10,null);
  m.ring(x+.116,z,.164,.164,1.896,.098,.098,1.974,0xaac4a7,10);
  m.disc(x+.116,z,.044,1.954,2.03,0x637863,7);
  m.beam([x+.212,1.77,z],[x+.446,1.961,z],.082,0xc6d7bf,6);
  m.rect(x,z,1.214,.736,1.817);
}
function lobby(m){
  const x=-14.41;
  ground(m,x,23.146,6.904,7.008,1.086,0xcac5b5);
  flight(m,x,26.65,6.492,6,.302,.155,0xf5eee1);
  m.box(x,25.693,10.78,4.901,4.472,4.917,pearl);
  if(!m.near)return;
  m.box(x,25.557,10.997,5.442,4.813,5.071,0xdcdcd5);
  m.box(x,21.943,7.121,6.131,4.396,4.893,0xd5cfc2);
  // Lobby walls and the visible end of the waiting room.
  panel(m,x,19.839,6.756,1.073,4.388,0xe2dacc);
  picture(m,x,19.947,1.921,3.166,1.835,0);
  teaTable(m,x+2.159,22.038);
  const u=x-2.518;
  m.box(u,21.842,1.266,3.215,1.034,2.037,0x7e5540);
  m.box(u,21.842,1.351,3.325,1.976,2.131,0x956849);
  m.rect(u,21.842,1.344,3.32,2.127);
  vessel(m,u,21.074,2.117,.197,.666,4);
  album(m,u,23.134,2.148,1.001,.176);
  for(const s of sides){
    m.frame(x+s*3.341,22.631,s*PI/2,()=>{
      panel(m,0,.033,5.465,1.068,4.394,0xd4cab2);
      picture(m,-.494,.099,2.343,1.414,1.562,s===1?1:3);
    });
    const a=x+s*3.545;
    m.box(a,26.361,.476,.514,.888,4.587,0x666965);
    m.rect(a,26.361,.476,.514,4.589);
    m.box(a,26.437,.527,.602,.023,1.185,0xb0ad9f);
    m.box(a,26.654,.157,.154,2.872,3.68,pearl);
    panel(m,a,26.76,.112,2.95,3.634,white,joinery,bulb);
    // The granite curbs descend with the steps, not across the footpath.
    const outer=a+s*.193,inner=a-s*.208;
    const p=[inner,1.183,26.487],q=[outer,1.183,26.487],r=[outer,.197,28.464],b=[inner,.197,28.464];
    m.face(p,q,r,b,pearl);
    for(const [u,v]of [[p,b],[q,r]])m.face(u,[u[0],-.064,u[2]],[v[0],-.064,v[2]],v,0xbdb6a4);
    panel(m,a,28.464,.402,-.053,.197,0xbfb8aa);
    m.rect(a,27.482,.382,1.974,1.167);
    m.box(x+s*3.727,25.054,1.318,1.427,.197,4.569,0xcccabe);
    m.rect(x+s*3.727,25.054,1.318,1.427,4.571);
    const dx=x+s*2.255;
    m.box(dx,25.472,1.861,.255,1.069,3.859,0x6f6454);
    m.rect(dx,25.472,1.862,.251,3.857);
    count(2,i=>{
      const bx=dx+(i-.5)*.889;
      panel(m,bx,25.627,.791,1.207,1.72,glass);
      panel(m,bx,25.629,.794,1.814,3.239,0xa4b2ad,gallery,reflection);
      m.box(bx-(i-.5)*.573,25.687,.058,.089,1.919,2.424,brass);
    });
    for(const j of [1.176,3.265]){
      m.box(x+s*j,25.49,.221,.439,1.029,4.137,stoneDark);
      m.rect(x+s*j,25.49,.225,.441,4.109);
    }
    panel(m,dx,25.66,1.857,3.554,4.064,white,gallery,reflection);
    m.box(x+s*1.082,24.468,.097,1.958,1.104,3.435,0x655d4c);
    m.rect(x+s*1.082,24.468,.104,1.95,3.44);
    m.frame(x+s*1.082,24.468,s*PI/2,()=>{
      panel(m,0,.081,1.769,1.241,3.313,0xbfb4a4,gallery,reflection);
      m.box(.679,.141,.066,.084,1.966,2.519,brass);
    });
    m.disc(x+s*2.597,26.98,.179,4.419,4.487,0xe3dbca,12);
    m.face(...rect(x+s*2.597,26.98,.228,.228,4.393),white,joinery,bulb);
  }
  m.box(x,25.452,6.506,.274,3.427,4.519,0xe2decf);
  panel(m,x,25.612,6.639,4.08,4.457,white,ceramic,veined);
  panel(m,x,25.647,2.085,3.541,4.074,white,joinery,patch(4,4,142,38));
}


function lawn(m,pts,x,z,h=.075){
  const v=pts.map(([x,z])=>[x,h,z]),low=v.map(p=>lift(p,-.232));
  rim(m,low,v,0xa9a797);
  m.turf(()=>cap(m,v,[x,h,z],0x869151));
  if(m.near){
    // The pale granite lip follows each angled corner, even on the two
    // wedge-shaped lawn tips outside the hotel.
    const a=v.map(p=>lift(p,.046)),b=a.map(([u,t,w])=>{
      const r=.157/Math.hypot(u-x,w-z);
      return [u+(x-u)*r,t,w+(z-w)*r];
    });
    rim(m,v,a,0xaaa595);rim(m,a,b,0xd3cfc2);
    rim(m,b,b.map(p=>lift(p,-.059)),0x8a806c);
  }
}
function forecourt(m){
  lawn(m,[[-28.239,40.359],[-26.845,37.178],[-24.145,34.773],[-16.34,32.105],[-16.37,40.42]],-22.33,37.78);
  lawn(m,[[-12.89,32.041],[-4.812,33.846],[-1.915,35.918],[-.265,40.292],[-12.93,40.361]],-7.575,37.079);
  maple(m,-7.411,36.664,6.932,3.42,0x925744);
  if(!m.near)return;
  // The two wedges split around the aligned public stair and footpath.
  for(const [x,z,r,h]of [
    [-26.26,38.33,.707,.922],[-22.65,38.78,1.291,1.87],[-19.541,37.83,.62,.92],[-17.29,34.341,.609,.85],[-24.65,36.184,.797,1.1],
    [-11.377,34.868,.918,1.234],[-10.21,38.813,.601,.693],[-3.622,36.415,.832,1.106],[-2.048,39.005,.549,.781],
    [-31.353,26.841,.972,1.515],[-32.733,26.311,.656,.746],[-30.917,28.392,.767,1.05],
    [-2.116,27.971,.624,.877],[2.243,27.081,.747,1.294],[4.657,27.393,.563,.765],
    [-20.213,26.211,.834,1.39],[-8.72,26.712,.807,1.429],[-5.733,26.385,.82,1.004]
  ])topiary(m,x,z,r,h,x+z*.344,.113);
  paving(m,-26.85,-18.502,24.312,28.111,.048,0xdacfc0);
  paving(m,-10.266,22.334,24.284,28.116,.048,0xd7cdbf);
  // Paved bay recorded separately from the road along the garden.
  paving(m,6.19,23.32,31.467,36.803,.062,0xb7b9b9,2.27);
}
export function janamhotel(m){
  guestFloor(m);
  guestBase(m);
  lobby(m);
  forecourt(m);
}


// The new academic quadrangle is a separate building, across the stream
// from the old academy. Four wings open into the two back courts. The
// slight differences between the end wings follow OSM way 1333387223.
const plaster=0xe4e1d7,slate=0x638783;
const schoolLevels=[1.38,5.261,9.317,13.482];
const doorGlass=patch(176,142,251,225);
const lectureGlass=i=>i?patch(81,142,4,224):patch(4,142,81,224);
function wingWindows(m,x,z,a,w,n,rows,door=-1){
  m.frame(x,z,a,()=>{
    if(!m.near){
      distantWall(m,0,.103,w,.429,schoolLevels[rows-1]+2.872,n,rows,0xf7f7f3);
      return;
    }
    const step=w/n;
    for(let j=0;j<rows;j++){
      const y=schoolLevels[j],winH=j===0?1.924:2.071;
      count(n,i=>{
        const u=step*(i+.5-n*.5),width=Math.min(2.614,step*.626);
        if(!j&&i===door)return;
        const f=(i+j*2)%5;
        if(rows===4&&j<2)m.box(u,.054,width+.122,.15,y-.08,y+winH+.066,0xb5b5ae);
        else panel(m,u,.094,width+.122,y-.08,y+winH+.066,0xb5b5ae);
        panel(m,u,.159,width,y,y+winH,tint(white,.958+.037*sin(i+j)),joinery,lectureGlass(f===0||f===2));
        if(rows===4&&j===2)m.box(u,.196,width+.233,.32,y-.115,y-.024,pearl);
      });
      if(j>0)m.box(0,.058,w-.82,.181,y-.872,y-.691,0xcac8bd);
    }
    // White inset pilasters and a line of ceramic scrolls beneath the eave.
    for(const s of sides)m.box(s*(w/2-1.276),.091,.245,.327,.452,schoolLevels[rows-1]+2.974,0xdddacf);
    const t=schoolLevels[rows-1]+2.822,k=Math.ceil(w/12);
    count(k,i=>panel(m,w/k*(i+.5-k/2),.296,w/k,t-.575,t,porcelain,joinery,patch(3,231,252,252)));
  });
}
function wallBody(m,l,r,a,b,t){
  const x=(r+l)/2,z=(a+b)/2,w=r-l,d=b-a;
  slab(m,x,z,w,d,-.769,t,plaster,0xb9b9af);
  m.rect(x,z,w,d,t);
  if(!m.near)return;
  slab(m,x,z,w+.188,d+.221,-.674,.484,0xbcb8aa);
  m.box(x,z,w+.367,d+.657,t-.544,t-.279,0xd8d5cb);
}
function brackets(m,x,z,t,w){
  if(!m.near)return;
  m.box(x,z,.632,.737,t-.791,t-.192,0xcdcabd);
  m.box(x,z+.115,.999,1.071,t-.313,t-.066,porcelain);
  m.box(x,z+.257,1.624,1.278,t-.157,t+.088,0xe0ddcf);
  for(const s of sides){
    const a=[x+s*.254,t-.494,z+.291],b=[x+s*w*.38,t+.006,z+.63];
    m.beam(a,b,.19,0xe2dfce);
    m.box(b[0],b[2],.317,.431,t-.034,t+.223,porcelain);
    m.beam([x+s*.161,t-.595,z+.319],[x+s*.34,t+.136,z+1.067],.179,porcelain);
  }
}
// Two independent rails give the upper gallery and lower terrace their
// open silhouettes. The actual entrance is reached at ground level.
function parapet(m,x,z,w,n,h,top,withCaps){
  const bay=w/n;
  if(!m.near){
    panel(m,x,z,w,h-.27,h+.557,porcelain);
    count(n+1,i=>panel(m,x+bay*(i-n*.5),z+.056,.463,h,top,porcelain));
    return;
  }
  m.box(x,z-.291,w+.743,.889,h-.431,h+.172,porcelain);
  m.box(x,z-.217,w+.636,.909,h+.122,h+.397,0xccc8bc);
  m.box(x,z-.194,w+.483,.335,h+.844,h+.987,porcelain);
  count(n,i=>{
    const u=x+bay*(i+.5-n*.5);
    for(const s of sides)m.box(u+s*bay*.223,z-.218,.117,.179,h+.339,h+.884,0xd4d0c4);
    panel(m,u,z+.243,bay-.06,h-.272,h+.061,porcelain,joinery,patch(4,232,129,252));
  });
  count(n+1,i=>{
    const p=x+(i-n*.5)*bay;
    m.box(p,z-.063,.364,.559,h-.109,h+1.124,plaster);
    m.box(p,z-.062,.455,.65,h+1.036,h+1.226,porcelain);
    m.box(p,z-.719,.551,.583,h+.008,top,tint(porcelain,.932));
    if(withCaps)brackets(m,p,z-.735,top,bay);
  });
}
function schoolDoor(m,x,z,w,y){
  m.box(x,z,w+.148,.269,y-.175,y+2.971,0x908d81);
  panel(m,x,z+.158,w,y+.104,y+2.365,0xc3cac6,joinery,doorGlass);
  panel(m,x,z+.162,w,y+2.489,y+2.834,0xb4c2bd,gallery,reflection);
  for(const s of sides)m.box(x+s*.139,z+.226,.055,.125,y+.939,y+1.412,brass);
}
function globe(m,x,z,y,r){
  const circle=(t,d)=>Array.from({length:8},(_,i)=>[x+d*r*cos(i*PI/4),y+r*t,z+d*r*sin(i*PI/4)]);
  let a=circle(0,.352);
  for(const [t,d]of [[.784,1],[1.533,.812],[1.955,.236]]){
    const b=circle(t,d);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      m.face(a[j],a[i],b[i],b[j],white,joinery,bulb);
    }
    a=b;
  }
  cap(m,a,[x,y+r*1.963,z],porcelain);
}
function lights(m,x,z){
  if(!m.near)return;
  const t=4.04;
  m.ring(x,z,.305,.305,-.137,.226,.226,.486,stone,8);
  m.ring(x,z,.138,.138,.446,.088,.088,t+.335,0xa09d90,8);
  m.rect(x,z,.449,.449,t+.57);
  count(4,i=>{
    const a=i*PI/2,u=x+.663*cos(a),v=z+.663*sin(a);
    m.beam([x,t-.565,z],[u,t-.209,v],.098,0xb3ae97);
    m.beam([u,t-.242,v],[u,t+.099,v],.089,0xbfb8a5);
    globe(m,u,v,t-.02,.213);
  });
  globe(m,x,z,t+.284,.249);
}
function centreWing(m){
  wallBody(m,-29.951,30.449,-11.795,11.11,17.691);
  wallBody(m,-38.42,-29.867,-8.322,10.972,15.911);
  wallBody(m,30.369,37.159,-8.305,10.997,15.838);
  wingWindows(m,.22,11.11,0,59.189,13,4,6);
  wingWindows(m,-34.143,10.972,0,7.743,2,4);
  wingWindows(m,33.737,10.997,0,6.037,2,4);
  wingWindows(m,21.129,-11.795,PI,17.402,4,4);
  wingWindows(m,-22.252,-11.795,PI,14.929,3,4);
  m.frame(-.48,-.416,0,()=>hip(m,78.26,27.844,18.087,5.718,slate,1.86,false,1.182));
  m.frame(-.11,8.203,0,()=>hip(m,51.399,18.432,18.391,6.059,0x648d89,1.628,false,.967));
  parapet(m,.107,13.985,65.325,13,8.428,12.782,false);
  parapet(m,-.109,16.071,45.011,9,12.753,17.731,true);
  if(!m.near){
    panel(m,.156,11.932,15.445,.122,4.561,glass);
    for(const s of sides)count(5,i=>panel(m,s*(10.198+i*5.312),13.707,.711,0,8.369,pearl));
    slab(m,.109,15.467,25.136,8.82,4.071,4.757,pearl);
    return;
  }
  // A deep shadow below the upper projecting slab and the double cornice.
  m.box(.21,12.395,65.094,2.766,8.062,8.374,0xd9d5c9);
  m.box(-.111,13.174,47.641,5.158,12.351,12.931,0xe4e1d5);
  m.box(-.149,13.633,47.58,5.342,17.36,17.897,plaster);
  m.box(-.16,15.962,48.106,1.093,17.729,18.032,porcelain);
  m.box(-.107,12.057,73.791,2.456,16.953,17.434,0xe5e2d7);
  m.box(.18,12.482,71.487,2.091,8.04,8.411,0xd8d6cc);
  // Entry colonnade and two lateral bays. The bases sit on the low pavement.
  for(const s of sides){
    count(6,i=>{
      const x=.11+s*(9.892+i*4.925),z=i>=4?12.334:12.922;
      const y=i===0?4.355:.015;
      m.box(x,z,.802,.871,y,8.103,0xdedccf);
      m.box(x,z,1.047,1.128,7.695,8.19,porcelain);
      if(i===0)return;
      m.box(x,z,1.048,1.14,.101,.505,0xb2aea2);
      m.rect(x,z,1.037,1.125,8.124);
    });
    m.box(s*30.848,11.831,2.774,.977,.173,8.234,0xd5d3c9);
    m.rect(s*30.848,11.798,2.779,1.043,8.236);
    // Blank marble fascia in place of temporary announcements.
    m.box(s*10.791,17.674,.962,1.399,.088,4.43,plaster);
    m.box(s*10.791,17.674,1.264,1.68,.244,.661,0xb7b1a2);
    m.rect(s*10.791,17.674,1.267,1.671,4.422);
    m.box(s*10.791,17.673,1.194,1.596,3.763,4.334,porcelain);
    m.box(s*10.793,18.506,.394,.33,1.468,3.298,0xc7ba94);
    panel(m,s*10.793,18.707,.273,1.563,3.153,0xf2e9cd);
    lights(m,s*13.116,19.61);
  }
  m.box(.116,15.362,25.336,8.671,4.039,4.687,porcelain);
  m.box(.118,15.411,25.517,8.87,4.469,4.782,0xe3e2d6);
  m.box(.14,18.414,20.026,1.117,4.744,5.917,0xc6c3b7);
  panel(m,.14,19.017,19.793,4.787,5.852,white,ceramic,veined);
  m.box(.137,18.459,20.189,1.317,5.876,6.029,porcelain);
  m.box(.09,11.439,16.904,.894,-.075,4.36,0x928f82);
  m.rect(.09,11.439,16.904,.886,4.384);
  for(let i=-3;i<=3;i++){
    const x=.107+i*2.334;
    schoolDoor(m,x,11.947,2.048,.415);
    m.disc(x,16.587,.277,4.012,4.093,0xf8efcc,10);
    m.face(...rect(x,16.587,.346,.346,3.983),white,joinery,bulb);
  }
  paving(m,-30.023,-11.924,11.168,16.746,.138,0xd5cebc);
  paving(m,12.189,30.313,11.17,16.728,.138,0xd5cebc);
  ground(m,.132,15.329,24.112,7.588,.291,0xc8c1b2);
  flight(m,.132,19.123,24.112,1,.497,.143,0xf5f3e9);
  ground(m,.096,12.392,17.108,1.452,.423,0xd2cebe);
}


function forwardHall(m,l,r){
  const x=(l+r)/2,w=r-l,face=48.923,back=31.213;
  wallBody(m,l,r,back,face,12.623);
  m.frame(x,41.29,0,()=>hip(m,w+2.458,24.245,13.197,5.347,0x70918b,1.433,false,.901));
  wingWindows(m,x,face,0,w-1.872,7,3,3);
  for(const s of sides){
    m.frame(x+s*w/2,39.975,-s*PI/2,()=>wingWindows(m,0,0,0,16.852,4,3));
    if(!m.near)continue;
    // Solid end cheeks stop short of the centre bays.
    const u=x+s*(w/2-1.313);
    wallBody(m,u-1.32,u+1.32,48.675,51.911,12.491);
    for(const y of schoolLevels.slice(0,3))panel(m,u,51.994,1.183,y+.136,y+1.982,pearl,joinery,lectureGlass(1));
  }
  parapet(m,x,51.844,25.836,5,8.401,12.623,true);
  if(!m.near){
    for(let i=0;i<6;i++)panel(m,x+(i-2.5)*5.147,51.422,.715,0,8.125,pearl);
    return;
  }
  m.box(x,50.127,w-.621,3.51,8.048,8.537,0xe2e1d5);
  m.box(x,50.121,w-.571,3.866,12.315,12.69,0xdfdbcf);
  m.box(x,51.365,w-.5,1.24,12.57,12.929,porcelain);
  for(let i=0;i<6;i++){
    const u=x+(i-2.5)*5.167;
    m.box(u,51.041,.811,.836,.13,8.212,0xd8d5c9);
    m.box(u,51.041,1.049,1.074,.468,.971,0xc4beae);
    m.box(u,51.041,1.152,1.173,7.801,8.169,porcelain);
    m.rect(u,51.041,1.053,1.096,8.215);
  }
  ground(m,x,50.412,27.361,3.069,.589,0xc5beac);
  flight(m,x,51.947,27.361,3,.434,.147,0xf6f2e6);
  for(const s of sides)schoolDoor(m,x+s*1.086,49.069,1.963,.623);
  m.rect(x,49.113,4.378,.307,3.671);
}
function rearHall(m,l,r,a,b,n,h){
  const w=r-l,d=b-a,x=(l+r)/2,z=(a+b)/2;
  wallBody(m,l,r,a,b,h);
  wingWindows(m,x,a,PI,w-1.137,n,3);
  wingWindows(m,l,z,PI/2,d-1.328,5,3);
  wingWindows(m,r,z,-PI/2,d-1.344,5,3);
  for(const s of sides)wingWindows(m,x+s*(w/2-3.625),b,0,6.344,2,3);
  m.frame(x,z,0,()=>hip(m,w+2.44,d+2.713,h+.629,5.069,slate,1.427,false,.819));
}
function galleryLink(m,l,r,a,b,h){
  const d=b-a,w=r-l,z=(a+b)/2,x=(r+l)/2;
  wallBody(m,l,r,a,b,h);
  wingWindows(m,l,z,PI/2,d-.436,4,3);
  wingWindows(m,r,z,-PI/2,d-.437,4,3);
  // The low pitched roofs die into the adjacent pavilion roofs.
  for(const s of sides){
    const p=(f,t)=>[x+s*(w/2+1.071)*(1-t),h+.527+3.281*t*t,z+f*(d/2+.411)];
    for(let i=0;i<2;i++){
      const u=i/2,v=u+.5;
      m.face(p(-1,u),p(1,u),p(1,v),p(-1,v),slate,ceramic,patch(4,4,251,124));
    }
    m.face(p(-1,0),p(1,0),lift(p(1,0),-.361),lift(p(-1,0),-.361),porcelain);
    if(m.near)m.face(lift(p(1,0),-.361),lift(p(-1,0),-.361),[x+s*w/2,h-.19,a],[x+s*w/2,h-.19,b],0xbdbaae);
  }
  if(m.near)m.box(x,z,.393,d+.821,h+3.667,h+4.024,porcelain);
}
function courtEnd(m,l,r,h){
  const w=r-l,x=(l+r)/2;
  wallBody(m,l,r,-12.784,15.885,h);
  for(const [u,t]of [[l,PI/2],[r,-PI/2]])wingWindows(m,u,1.55,t,27.729,6,3);
  m.frame(x,1.529,PI/2,()=>hip(m,31.447,w+2.584,h+.673,4.751,slate,1.556,false,.872));
}
function campusPaving(m){
  if(!m.near)return;
  const limestone=0xd1cdbf;
  // The pale forecourt has its own surface. These strips stop at the
  // mapped service loop so vehicles retain the generated road surface.
  paving(m,-32.77,-11.924,16.746,24.041,.063,limestone,1.71);
  paving(m,12.189,31.998,16.728,24.019,.063,limestone,1.711);
  paving(m,-11.924,12.189,19.622,21.214,.063,limestone,1.74);
  paving(m,-32.77,-28.274,24.041,31.214,.063,limestone,1.472);
  paving(m,28.292,31.998,24.019,31.119,.063,limestone,1.42);
  paving(m,-32.77,-29.681,31.214,53.25,.063,limestone,1.573);
  paving(m,29.476,31.998,31.119,53.25,.063,limestone,1.566);
  paving(m,-65.872,-29.681,53.25,57.486,.063,limestone,1.672);
  paving(m,29.476,65.714,53.25,57.243,.063,limestone,1.668);
  // This part of the forecourt continues under the cut stone beds.
  // Split the outlying edges so the path never overlays the road mesh.
  for(const [l,r,a,b] of [
    [2.289,19.171,31.287,33.156],[2.289,22.37,33.156,37.106],[2.289,24.024,37.106,57.741],
    [-21.087,-2.944,30.534,32.901],[-23.32,-2.944,32.901,35.439],[-24.163,-2.944,35.439,57.614]
  ])paving(m,l,r,a,b,.048,0xd2cfc2,2.382);
  for(const s of sides){
    topiary(m,35.188*s,18.098,1.508,2.621,.673*s);
    topiary(m,36.994*s,18.989,.893,1.38,1.915*s);
    topiary(m,35.441*s,19.881,.763,1.099,1.433*s);
  }
}
function clippedGardens(m){
  // The rounded east and west tips retain the slight asymmetry of the
  // surveyed lawns. No ornamental edging crosses either driveway.
  lawn(m,[[4.62,33.56],[4.34,58.44],[8.85,58.58],[12.28,58.12],[15.45,56.71],[18.1,54.45],[20.01,51.53],[21.03,48.18],[21.07,44.68],[20.13,41.31],[18.29,38.36],[15.71,36.03],[12.57,34.54],[8.94,33.87]],11.88,46.12,.108);
  lawn(m,[[-4.97,33.11],[-9.61,33.12],[-13.04,33.63],[-16.19,35.11],[-18.8,37.42],[-20.64,40.37],[-21.61,43.74],[-21.58,47.23],[-20.59,50.59],[-18.7,53.51],[-16.07,55.79],[-12.9,57.22],[-9.26,57.82],[-4.79,57.98]],-12.18,45.47,.107);
  if(!m.near)return;
  for(const s of sides){
    // Low, mixed colours visible in the wide view of the academic court.
    // The plants and their precise spacing are interpretive.
    m.foliage(()=>count(28,i=>{
      const a=i*2.401,r=.975*Math.sqrt((i+.8)/28),x=s*(12.264+5.759*r*cos(a)),z=46.157+6.186*r*sin(a);
      const c=[0x984655,0x83763c,0xb66b68,0x8a5f45,0x986442][i%5];
      crown(m,x,z,1.186,1.43,.102,.431+.052*sin(i),0x5e7339,a,5);
      count(5,j=>{
        const u=x+.626*cos(j*2.42+i),v=z+.796*sin(j*2.42+i),y=.493+.048*cos(j*2.28);
        m.tri([u-.154,y-.064,v-.16],[u+.148,y+.068,v-.124],[u+.081,y+.093,v+.226],c);
        m.tri([u-.128,y+.044,v+.095],[u+.092,y+.023,v+.139],[u+.137,y-.048,v-.229],tint(c,1.17));
      });
    }));
    for(const [x,z,r]of [[7.494,36.407,.697],[11.091,38.33,.956],[15.602,44.846,.873],[9.907,46.002,.766],[13.076,52.122,.624],[6.01,55.99,.512]])topiary(m,x*s,z+s*.42,r,r*1.188,z*s,.118);
    for(const [x,z,r]of [[14.564,18.85,1.091],[16.163,18.782,.8],[18.097,18.113,.717],[23.413,18.691,.788],[25.277,18.612,.663]])topiary(m,x*s,z,r,r*.89,z*s,.06);
  }
}
export function kaeuni(m){
  centreWing(m);
  forwardHall(m,-67.824,-33.474);
  forwardHall(m,32.637,67.697);
  rearHall(m,-67.763,-34.31,-51.944,-30.47,7,12.431);
  rearHall(m,33.209,67.833,-51.93,-30.543,7,12.347);
  rearHall(m,-21.07,21.961,-51.891,-26.918,9,12.713);
  courtEnd(m,-64.183,-38.465,12.399);
  courtEnd(m,37.021,62.737,12.446);
  galleryLink(m,-61.468,-41.111,15.837,31.277,12.189);
  galleryLink(m,40.023,60.371,15.849,31.285,12.381);
  galleryLink(m,-61.41,-41.061,-30.594,-12.737,12.076);
  galleryLink(m,40.146,60.433,-30.712,-12.746,12.129);
  galleryLink(m,-14.669,12.287,-27.164,-11.732,12.262);
  campusPaving(m);
  clippedGardens(m);
}
