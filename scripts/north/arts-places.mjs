// Three modern arts buildings, in metres. Fronts face local +Z for
// the cinema and hall. At the studio the gate faces the eastern avenue.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, sin, cos, hypot, abs, min, max, round, mix, TEX, tint } from './model-kit.mjs';

const pair=[-1,1],white=0xffffff,chalk=0xf1eadd,cream=0xe6d9c5,stone=0xd4cbbb;
const sand=0xcabdac,pink=0xd1bdb1,ash=0x998c80,granite=0xb0a99f,cement=0xbfbcb2,grey=0x777978;
const iron=0x343942,dusk=0x3c464e,glass=0x54717d,maroon=0x6c3932,copper=0x9c5443;
const patina=0x498372,green=0x557540,pine=0x3e6343,grass=0x879956,gold=0xd5ac6c,bronze=0x846648;
const each=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const axes=(w,n)=>each(n,i=>w*((i+.5)/n-.5));
const art=TEX.screen; // Cell 13 in the artwork for this pack.
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const tile=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const title=tile(3,3,175.5,45.9),festival=tile(184,3,68,67),posters=tile(2.5,52.5,177,31.8);
const scroll=tile(2.5,89,91,57),torch=tile(98,87.8,48,62),slats=tile(149,88,21,61),lamp=tile(175,91,6,28);
const lattice=tile(185,75,67,43),flowers=tile(185,122,67,28),portrait=tile(2.5,153,115,46);
const mural=tile(121,154,132,44),pane=each(5,i=>tile(51*i+2.5,203,46.5,49.7));
function front(m,x,z,w,y,h,c,map){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,map?art:0,map);
}
function span(m,[x,z],[u,v],fn){
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>fn(hypot(u-x,v-z)));
}
function prism(m,points,y,t,c,cap=c,block=false){
  const at=(i,h)=>[points[i][0],h,points[i][1]];
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length;
    m.face(at(i,y),at(j,y),at(j,t),at(i,t),c);
  }
  const loop=points.map(([a,b])=>new Vector2(a,b));
  for(const [a,b,d] of ShapeUtils.triangulateShape(loop,[])){
    m.tri(at(a,t),at(b,t),at(d,t),cap);
    if(y>0)m.tri(at(a,y),at(b,y),at(d,y),tint(c,.81));
  }
  if(block)m.block(points,t,y>1?y:undefined);
}
function obstacle(m,x,z,w,d,y,t,c){
  m.box(x,z,w,d,y,t,c);
  m.rect(x,z,w,d,t,y>1?y:undefined);
}
function column(m,x,z,r,b,t,c,solid=false){
  if(m.near)m.disc(x,z,r,b,t,c,12);
  else m.box(x,z,1.772*r,1.778*r,b,t,c);
  if(solid)m.rect(x,z,2*r,2*r,t,b>1?b:undefined);
}
function walk(m,x,z,w,d,y,c=stone,b=-.632){
  m.box(x,z,w,d,b,y,c);m.tread(x,z,w,d,y);
}
function paving(m,x,z,w,d,y,c=stone,t=1.363){
  if(m.near)m.wall([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],
    c,TEX.paving,w/t,d/(t*.719));
  else if(y<.15)m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],tint(c,.924));
}
function stairs(m,x,z,w,d,h,b,n,c=stone){
  // Heights are independent of the decorative nosing at the front edge.
  if(!m.near){
    m.face([x-w/2,h,z],[x+w/2,h,z],[x+w/2,b,z+d],[x-w/2,b,z+d],c);
    for(const s of pair)m.tri([x+s*w/2,b,z],[x+s*w/2,b,z+d],[x+s*w/2,h,z],c);
    return;
  }
  for(let i=0;i<n;i++){
    const y=h-(h-b)*i/n,v=z+d*(i+.5)/n;
    walk(m,x,v,w,d/n,y,c,b-.369);
    front(m,x,v+d/(2*n)+.021,w-.018,y-.056,.039,tint(c,1.105));
    for(const u of axes(w,max(1,round(w/1.84))))front(m,x+u,v+d/(2*n)+.023,.032,y-.127,.111,ash);
  }
}
function glassDoor(m,x,z,w,y,h,n){
  front(m,x,z,w,y,h,dusk);
  m.rect(x,z+.087,w+.106,.167,y+h+.094);
  const d=w/n;
  for(const [i,u] of axes(w,n).entries()){
    const light=i===1||i===n-2?1:i===round(n*.5)?3:0;
    front(m,x+u,z+.049,d-.103,y+.074,h-.183,white,pane[light]);
    if(!m.near)continue;
    m.box(x+u-d*.5,z+.084,.085,.114,y+.027,y+h+.018,grey);
    m.box(x+u,z+.073,d-.03,.155,y+.013,y+.179,cement);
    m.box(x+u,z+.097,d-.029,.117,y+h*.706,y+h*.756,granite);
    m.box(x+u+.29*d,z+.177,.048,.121,y+.861,y+1.464,gold);
    if(u>0&&u<d*1.44)front(m,x+u,z+.133,.32,y+1.457,.203,chalk);
  }
  if(m.near){
    m.box(x+w/2,z+.094,.111,.21,y+.037,y+h+.031,grey);
    m.box(x,z+.143,w+.295,.406,y+h-.047,y+h+.147,stone);
  }
}
function topiary(m,x,z,y,w,h,d,c,n=8){
  if(!m.near){
    m.ring(x,z,.79*w,.79*d,y-.721*h,.74*w,.74*d,y+.673*h,c,6);
    return;
  }
  const p=(i,r,t)=>{
    const a=i*TAU/n,k=r*(.981+.055*cos(4*a+z));
    return [x+w*k*cos(a),y+h*(t+.045*sin(3*a+x)),z+d*k*sin(a)];
  };
  for(let i=0;i<n;i++){
    const j=i+1,a=p(i,.79,-.638),b=p(j,.79,-.638),u=p(i,1,.038),v=p(j,1,.038),
      c0=p(i,.677,.732),d0=p(j,.677,.732);
    m.tri([x,y-h,z],a,b,tint(c,.764));
    m.face(b,a,u,v,tint(c,.882));
    m.face(v,u,c0,d0,c);
    m.tri(c0,d0,[x,y+h,z],tint(c,1.112+.051*sin(5*i)));
  }
}
function shrub(m,x,z,y,w,h,d,c=green){
  topiary(m,x,z,y+h*.532,w*.55,h*.579,d*.548,c);
  m.rect(x,z,w*.89,d*.898,y+h);
}
function broadleaf(m,x,z,y,h,d){
  const a=[x,y-.562,z],b=[x+.171*d,y+.497*h,z-.086*d],bark=0x6d5343;
  m.beam(a,b,h*.041,bark,5);
  m.rect(x,z,h*.062,h*.063,y+h*.5);
  if(!m.near){
    topiary(m,x,z,y+.718*h,d,.375*h,d,green);
    return;
  }
  for(let i=0;i<6;i++){
    const v=i*2.399+x,u=x+d*.487*cos(v),t=z+d*.476*sin(v),k=y+h*(.579+.052*i);
    m.beam(mix(a,b,.713+.037*i),[u,k,t],h*.031,bark,5);
    topiary(m,u,t,k,d*.537,h*.19,d*.529,[0x61844e,green,pine][i%3],7);
  }
}
function fir(m,x,z,y,h,d){
  column(m,x,z,h*.024,y-.644,y+h*.373,0x705844,true);
  if(!m.near){
    m.ring(x,z,d,d,y+h*.146,.083,.081,y+h,pine,6,null);
    return;
  }
  for(let i=0;i<5;i++){
    const r=d*(1-i*.137),b=y+h*(.181+.121*i);
    m.ring(x,z,r,r,b,.086,.087,b+h*.344,i%2?0x376049:0x466d4f,9,null,.283*i);
  }
}
function lantern(m,x,z,y,h=3.834){
  column(m,x,z,.158,y-.361,y+.363,granite,true);
  obstacle(m,x,z,.108,.111,y+.312,y+h,grey);
  m.box(x,z,.408,.424,y+h-.176,y+h+.279,chalk);
  m.ring(x,z,.398,.398,y+h+.259,.138,.138,y+h+.457,iron,6);
  if(m.near)for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>{
    front(m,0,.244,.263,y+h-.088,.32,white,lamp);
    m.box(0,.218,.438,.057,y+h+.199,y+h+.257,iron);
  });
}

// Pyongyang International Cinema House. Re-entrant corners are retained
// between the radiating stone screens, including the rear vehicle canopy.
const plan=[
  [58.97,38.81],[56.01,31.24],[69.22,27.04],[66.83,20.76],[77.38,11.81],[73.06,7.13],
  [78.63,-4.31],[79.91,-9.94],[74.43,-11.79],[73.35,-30.85],[67.33,-30.07],[62.62,-46.15],
  [58.66,-54.54],[50.37,-50.52],[38.2,-65.74],[29.84,-57.74],[26.95,-59.95],
  [17.33,-66.41],[14.37,-68.15],[9.75,-59.55],[-4.24,-65.32],[-8,-53.07],[-17.64,-54.13],
  [-27.66,-53.64],[-37.27,-51.68],[-35.11,-44.13],[-47.03,-40.64],[-64.55,-30.88],
  [-70.6,-25.69],[-64.75,-19.27],[-77,-6.04],[-84.72,6.18],[-90.49,19.45],[-78.27,22.27],
  [-79.51,36.04],[-41.37,38.33],[-18.9,37.59],[-15.43,44.54],[-8.1,41.04],[-1.98,49.1],
  [4.75,43.93],[13.13,51.25],[17.59,45.96],[33.68,52.32],[37.11,39.22],[49.82,39.81]
];
const wine=0x703d38,pale=0xdacbb4,metal=0x999484;
function fanWalls(m){
  prism(m,plan,-1.518,17.147,pale,0xafa79c,true);
  const solid=new Set([1,3,5,6,8,10,11,13,19,21,22,23,25,26,27,29,30,31,38,40,42,44]);
  for(let i=0;i<plan.length;i++){
    if(i===34||i===35||i===16||i===17)continue;
    const a=plan[i],b=plan[(i+1)%plan.length],t=solid.has(i);
    span(m,a,b,w=>{
      const sky=t?18.642+.281*sin(i):17.266;
      if(t){
        m.box(0,.031,w+.113,.491,16.984,sky,pale);
        m.box(0,.15,w+.158,.514,sky-.236,sky+.042,chalk);
        if(m.near){
          m.box(0,-.476,w-.137,.537,17.114,17.573,sand);
          front(m,0,.036,w-.036,.434,.126,ash);
          const n=round(w/2.047);
          for(const u of axes(w,n)){
            front(m,u,.041,.039,.77,15.734,0xbcad95);
            front(m,u+.072,.042,.043,.694,15.858,0xe6d5ba);
          }
          for(let j=0;j<9;j++)front(m,0,.048,w-.091,1.941+1.751*j,.039,0xbcad95);
        }
        if([8,13,21,26,30,42].includes(i)){
          for(const u of axes(w-2.411,max(1,round(w/4.539)))){
            for(const y of [5.373,9.285,13.197]){
              front(m,u,.12,1.08,y,2.07,white,pane[i%4]);
              if(m.near)m.box(u,.124,1.224,.327,y-.169,y+.031,cream);
            }
          }
        }
      }else{
        if(w<2.542)return;
        front(m,0,.047,w-.092,1.184,14.689,0xc7b698);
        for(const y of [4.373,12.569])for(const u of axes(w-.52,max(1,round(w/2.082)))){
          const q=(w-.623)/max(1,round(w/2.082));
          front(m,u,.126,q-.092,y,2.033,white,pane[(i+1)%4]);
          if(m.near)m.box(u,.121,q-.041,.349,y-.146,y+.064,cream);
        }
        front(m,0,.081,w-.124,6.842,5.142,0x835348);
        if(m.near)for(const u of axes(w-.124,max(1,round(w/.512))))front(m,u,.109,.057,7.036,4.744,wine);
        if(w>4){
          const d=min(4.08,w-.65);
          glassDoor(m,0,.126,d,.174,2.945,max(2,round(d/1.23)));
          m.box(0,.346,d+.417,.929,3.208,3.498,stone);
        }
      }
    });
  }
  // The mapped canopy crosses a driveway. No collision below the beam.
  m.frame(22.281,-71.723,.064,()=>{
    const head=[[-4.824,7.523],[4.812,10.928],[4.836,3.669],[7.732,3.641],
      [7.732,-3.584],[-7.623,-3.584],[-7.623,3.568],[-4.833,3.582]];
    prism(m,head,4.687,5.46,cream,granite,true);
    for(const s of pair){
      column(m,6.815*s,2.942,.406,-.312,4.725,stone,true);
      if(m.near)m.disc(6.815*s,2.942,.511,-.037,.543,ash,12);
    }
    m.box(0,3.661,15.243,.282,4.827,5.298,pink);
    for(const s of pair)m.box(s*7.493,.034,.266,7.15,5.382,5.647,granite);
  });
  span(m,plan[16],plan[17],w=>glassDoor(m,0,.112,w-.824,.063,3.683,6));
}
function projections(m){
  // The drums are not concentric. One has a pair of flat, broad screens,
  // the other an arc of closely spaced upright fins and a shallow fan roof.
  const n=m.near?48:32;
  m.frame(-2.364,-1.062,0,()=>{
    m.ring(0,0,32.041,32.041,17.011,32.041,32.041,17.749,stone,n,granite);
    m.disc(0,0,26.947,17.541,26.993,pale,n);
    m.ring(0,0,26.975,26.975,26.764,27.057,27.057,27.471,cream,n,0x8a8276);
    for(let i=0;i<48;i++)m.frame(0,0,TAU*i/48,()=>{
      m.box(0,26.947,.549,.874,17.593,27.486,cream);
      if(m.near){
        front(m,0,27.414,.212,17.872,9.493,0xcabdac);
        m.frame(0,0,PI/48,()=>{
          if(i%3!==1)front(m,0,26.961,.819,17.852,1.104,white,slats);
        });
      }
    });
    m.frame(8.742,-6.773,-.533,()=>{
      const ring=each(24,i=>[max(-13.972,min(13.972,16.453*cos(TAU*i/24))),16.453*sin(TAU*i/24)]);
      prism(m,ring,26.981,38.408,pale,metal);
      m.ring(0,0,13.874,15.603,38.357,3.133,3.571,38.54,0x888b89,22,metal);
      if(m.near){
        for(let i=0;i<ring.length;i++){
          const p=ring[i],q=ring[(i+1)%ring.length];
          span(m,q,p,w=>{
            front(m,0,.052,.047,27.913,9.98,sand);
            m.box(0,.054,w+.037,.331,38.174,38.469,cream);
          });
        }
      }
    });
    if(m.near){
      const point=(i,r,y)=>[r*cos(i*TAU/43),y,r*sin(i*TAU/43)];
      for(let i=0;i<43;i++){
        const a=point(i,24.801,27.441),b=point(i+1,24.801,27.441),c=[3.517,29.715,-4.048];
        m.tri(a,b,c,i%3===2?0x866c5d:0x998073);
        m.beam(a,c,.138,0x695446);
      }
    }
  });
  for(const [x,z,t,w,d] of [[-44.351,11.607,1.545,27.31,11.442],[-51.226,-14.329,2.062,18.541,11.213],
    [15.38,36.45,1.242,19.532,11.613],[49.216,-15.789,1.497,18.418,20.83]]){
    m.box(x,z,w,d,16.946,17.225+t,sand);
    m.box(x,z,w+.256,d+.287,17.196+t,17.483+t,0xbab4a9);
    if(m.near)for(const u of axes(w-1.561,max(4,round(w/2.441))))m.box(x+u,z,.171,d+.167,17.461+t,17.611+t,grey);
  }
  if(m.near)m.frame(-62.474,13.129,.416,()=>{
    for(let i=0;i<9;i++)for(let j=0;j<6;j++){
      m.disc(i*2.127,j*2.115,.631,17.094,17.477,ash,7);
      m.ring(i*2.127,j*2.115,.603,.603,17.432,.371,.371,17.592,glass,7,0xb6bfc2);
    }
  });
}
function cinemaTitle(m){
  // A curved upper ribbon above glazing. Model the perforated film
  // motif as a strip with brass window edges, independent of the lettering.
  const w=59.126,arc=x=>39.332-1.592*(x/29.563)**2+.329*x/29.563,n=m.near?18:8;
  m.box(0,33.237,w-.785,4.872,1.014,17.898,sand);
  m.rect(0,35.274,w-.758,6.933,18.113);
  for(let i=0;i<n;i++){
    const u=(i/n-.5)*w,v=((i+1)/n-.5)*w;
    span(m,[u,arc(u)],[v,arc(v)],d=>{
      m.box(0,-.867,d+.056,2.058,6.995,14.074,wine);
      m.box(0,-.91,d+.046,2.153,13.986,14.272,0x55322c);
      m.box(0,-.989,d+.059,2.012,14.223,16.129,dusk);
      m.box(0,-.831,d+.084,2.128,16.019,18.983,pale);
      front(m,0,.221,d-.031,7.276,6.501,maroon);
      if(m.near){
        for(const x of axes(d,2))front(m,x,.064,d*.5-.116,14.359,1.66,white,pane[i%3]);
        m.box(0,.166,d+.074,.316,18.766,19.115,pale);
        front(m,0,.274,d-.026,17.677,.038,0xc0b59e);
        m.box(0,.232,d+.032,.306,6.821,7.076,0x9f6a55);
      }
    });
  }
  m.box(0,37.777,47.218,3.697,7.273,13.923,maroon);
  front(m,10.667,39.667,15.625,7.623,3.641,white,title);
  front(m,-14.522,39.671,6.211,7.917,5.963,white,festival);
  if(m.near)for(const x of [-22.267,-10.303]){
    const z=39.724;
    const p=[x,13.859,z],q=[x+4.438,7.341,z];
    for(const s of pair)m.beam([x+.715*s,13.922,z],[x+4.39+.71*s,7.315,z],.135,0x502720);
    for(let i=0;i<13;i++){
      const [u,y]=mix(p,q,i/12);
      m.box(u,z,1.428,.183,y-.071,y+.089,0x522a25);
    }
  }
  m.box(0,36.107,w-.988,5.294,2.65,6.828,0xc8c5bf);
  m.box(0,38.608,w-.863,.892,6.734,7.076,granite);
  front(m,-14.557,38.792,16.142,3.761,2.857,white,posters);
  if(m.near){
    // Individually framed posters and lights under the projecting lip.
    for(let i=0;i<=9;i++)m.box(-22.626+1.793*i,38.844,.059,.189,3.683,6.677,bronze);
    for(const y of [3.668,6.624])m.box(-14.557,38.836,16.293,.232,y,y+.077,ash);
    for(const x of axes(53.912,10)){
      m.box(x,39.164,1.517,.357,6.613,6.837,dusk);
      front(m,x,39.371,1.224,6.647,.103,white,lamp);
    }
  }
  glassDoor(m,10.414,38.837,21.606,3.509,3.033,15);
  if(m.near){
    for(const u of [-27.404,-3.354,24.464]){
      m.box(u,38.824,4.552,.363,3.455,6.803,cement);
      for(let j=0;j<8;j++)front(m,u,39.037,4.452,3.698+.371*j,.037,ash);
    }
    for(const u of [-.681,21.397])m.box(u,38.939,.161,.494,3.443,6.741,grey);
    for(const u of axes(17.399,9))front(m,-14.561+u,38.839,.071,3.683,2.937,grey);
    for(const y of [3.668,6.501])m.box(-14.569,38.837,16.346,.237,y,y+.129,cement);
  }
}
function cinemaEntrance(m){
  cinemaTitle(m);
  const h=3.509;
  walk(m,0,46.137,50.063,19.607,h,sand);
  paving(m,0,46.224,50.033,19.352,h+.024,0xc3bdae,1.293);
  // The flights return down each side. Every step turns both corners
  // at its own level, so a diagonal approach has the same short risers.
  const half=25.028,back=47.213,lip=55.931,n=21,dx=7.224/n,dz=9.126/n;
  if(m.near){
    for(let i=0;i<n;i++){
      const y=h-(h-.047)*i/n,z=lip+(i+.5)*dz,width=2*(half+(i+1)*dx),reach=lip+i*dz-back;
      walk(m,0,z,width,dz,y,granite,-.338);
      front(m,0,z+dz/2+.021,width-.018,y-.056,.039,cement);
      for(const u of axes(width,round(width/1.821)))front(m,u,z+dz/2+.021,.032,y-.121,.1,ash);
      for(const s of pair){
        walk(m,s*(half+(i+.5)*dx),back+reach/2,dx,reach,y,stone,-.338);
        m.frame(s*(half+(i+1)*dx+.021),back+(reach+dz)/2,-s*PI/2,()=>{
          front(m,0,0,reach+dz,y-.056,.039,cream);
        });
      }
    }
  }else{
    const x=half+n*dx,z=lip+n*dz;
    m.face([-half,h,lip],[half,h,lip],[x,.047,z],[-x,.047,z],granite);
    for(const s of pair){
      m.face([s*half,h,back],[s*half,h,lip],[s*x,.047,z],[s*x,.047,back],stone);
      m.tri([s*half,h,back],[s*half,.047,back],[s*x,.047,back],granite);
    }
  }
  for(const s of pair){
    obstacle(m,s*25.651,43.146,1.174,7.993,-.463,h+.362,granite);
    m.box(s*25.669,43.138,1.21,8.047,h+.322,h+.493,chalk);
  }
  paving(m,0,66.522,64.508,2.934,.034,0xc3bfb9,1.68);
  for(const [i,z] of [57.257,60.241,63.316].entries()){
    const y=h-.409-1.122*i;
    obstacle(m,0,z,3.772,3.016,-.283,y+1.067,stone);
    m.box(0,z,3.958,3.138,y+.945,y+1.189,granite);
    m.box(0,z,3.569,2.804,y+1.142,y+1.274,0x7c7058);
    shrub(m,0,z,y+1.218,3.148,1.407,2.345,i===1?0x365e3a:green);
    if(m.near){
      m.box(0,z,3.89,3.118,y+.717,y+.813,cement);
      for(const u of [-1.298,0,1.298])front(m,u,z+1.538,.051,y-.621,1.516,ash);
    }
  }
  for(const s of pair){
    lantern(m,18.293*s,49.681,h,3.255);
    for(const x of [15.057,20.879]){
      const z=70.242+.214*sin(x);
      obstacle(m,x*s,z,3.76,2.48,-.264,.418,granite);
      m.box(x*s,z,3.487,2.214,.376,.481,grass);
      shrub(m,x*s,z,.46,2.687,1.326,1.788,pine);
    }
  }
}
export function cinemaHouse(m){
  fanWalls(m);
  projections(m);
  m.frame(-49.937,0,0,()=>cinemaEntrance(m));
  // Street edges beside the main stair and the rear vehicle drop-off.
  for(const [x,z,h] of [[-88.354,38.016,9.17],[-100.22,48.629,10.124],[-12.742,53.428,8.181],
    [28.311,58.434,8.397],[75.079,-41.372,8.744],[53.414,-66.679,7.886]]){
    broadleaf(m,x,z,0,h,.396*h);
  }
  for(const [x,z] of [[-88.791,52.144],[-14.55,60.186],[60.644,54.304],[-72,-48.175]]){
    lantern(m,x,z,0,4.637);
  }
}

// Central Youth Hall. A shallow, double-curved barrel and two sweeping
// fan roofs share a plinth. All structural seams follow the actual shell.
const shellRed=0xb05e46,oxidised=0x844c42,soffit=0x643932,blonde=0xdacdbb;
const lower=([x,y,z],h)=>[x,y-h,z];
function curvedVent(m,fn,roundHole,c){
  // The perimeter of a rectangular patch is stitched to a racetrack rim.
  // Side walls descend to the louvres instead of painting an oval on top.
  const box=[[0,.5],[0,.215],[0,0],[.5,0],[1,0],[1,.215],[1,.5],[1,.785],[1,1],[.5,1],[0,1],[0,.785]];
  const ring=(i,h)=>{
    const a=TAU*i/12;
    const v=roundHole?.343*sin(a):.331*sin(a)+.113*Math.sign(round(sin(a)*10));
    return fn(.5-.231*cos(a),.5-v,h);
  };
  const n=box.length;
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const a=fn(...box[i],0),b=fn(...box[j],0),p=ring(i,0),q=ring(j,0),u=ring(i,-.236),v=ring(j,-.236);
    m.face(a,b,q,p,c);
    m.face(p,q,v,u,soffit);
    m.tri(fn(.5,.5,-.251),u,v,0x29292a);
  }
}
function barrel(m){
  const cx=26.523,cz=-2.863,rx=35.297,rz=25.547,b=17.039;
  const P=(a,t,h=0)=>[cx+rx*sin(a),b+9.177*cos(a)*cos(t)+4.289*cos(a)+4.641*cos(t)+h*cos(t),cz+(rz+h)*sin(t)];
  const bands=m.near?22:16;
  const A=i=>PI*(i/bands-.5);
  for(let i=0;i<bands;i++){
    const left=A(i),right=A(i+1),c=tint(shellRed,.912+.041*sin(i*1.035));
    const patch=(v,w,opening=0)=>{
      const a=P(left,v),r=P(right,v),p=P(right,w),q=P(left,w);
      if(m.near&&opening&&i>0&&i<bands-1){
        curvedVent(m,(u,t,h)=>P(left+u*(right-left),v+t*(w-v),h),opening===1,c);
      }else m.face(a,r,p,q,c);
      if(m.near){
        const l=P(left-.003,v,.034),s=P(left-.003,w,.034);
        const u=P(left+.003,v,.034),t=P(left+.003,w,.034);
        m.face(l,s,t,u,soffit);
      }
    };
    const n=m.near?13:8;
    for(let j=0;j<n;j++)patch(-PI*.5+(PI*.5+.823)*j/n,-PI*.5+(PI*.5+.823)*(j+1)/n);
    patch(.823,.989,1);
    patch(.989,1.389,2);
    patch(1.389,PI*.5);
    for(const dir of pair){
      const a=P(left,dir*PI/2),r=P(right,dir*PI/2);
      const f=([x,y,z])=>[x,y-.463,z-dir*2.047];
      m.face(a,r,f(r),f(a),oxidised);
      const base=([x,,z])=>[x,b-1.232,z];
      m.face(base(f(a)),base(f(r)),f(r),f(a),dusk);
      if(m.near){
        m.beam(f(a),f(r),.173,soffit,4);
        m.beam(base(f(a)),f(a),.18,grey,4);
      }
    }
  }
  for(const side of pair)for(let i=0;i<15;i++){
    const a=P(side*PI/2,PI*(i/15-.5)),q=P(side*PI/2,PI*((i+1)/15-.5));
    const edge=([x,,z])=>[x-.626*side,b-1.234,z];
    m.face(a,q,edge(q),edge(a),oxidised);
    if(m.near)m.beam(a,q,.157,soffit);
  }
  m.box(cx,cz,68.519,49.722,15.592,b+.063,grey);
}
function wingRoof(m){
  // The upper end projects past its stage tower. The fan below it
  // broadens towards the street and lifts at the four outside corners.
  function narrow(t,r,s){
    const tip=(1-t)**1.92;
    const x=-111.618+57.483*t-2.819*r*tip;
    const z=-.688+s*(33.417-8.432*t)*r;
    const y=27.132+9.126*tip+3.31*tip*r*r-1.142*sin(t*PI)-.747*r*(1-r);
    return [x,y,z];
  }
  function wide(t,r,s){
    const x=-101.987+83.514*t+3.978*r*r*(t-.467);
    const z=-.688+s*(23.911+17.992*sin(PI*t)+4.733*(1-t))*r;
    const y=21.872+3.921*(1-r)**2+5.395*(1-t)**4+3.103*t**5+2.188*r**4;
    return [x,y,z];
  }
  const n=m.near?26:13,k=m.near?10:6;
  for(const s of pair)for(const [p,c] of [[wide,0xaa5541],[narrow,0x93483b]]){
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const a=p(i/n,j/k,s),b=p((i+1)/n,j/k,s),d=p(i/n,(j+1)/k,s),e=p((i+1)/n,(j+1)/k,s);
      m.face(a,b,e,d,tint(c,1+.057*cos(i)));
      if(m.near){
        const ridge=p((i+.074)/n,j/k,s),ridgeEnd=p((i+.074)/n,(j+1)/k,s);
        m.face(a,d,lower(ridgeEnd,-.176),lower(ridge,-.176),oxidised);
        m.face(lower(ridge,-.176),lower(ridgeEnd,-.176),p((i+.147)/n,(j+1)/k,s),p((i+.147)/n,j/k,s),shellRed);
      }
      const drop=p===wide?.811:1.185;
      if(j===k-1){
        m.face(d,e,lower(e,drop),lower(d,drop),c);
        if(m.near)m.beam(lower(d,drop),lower(e,drop),.142,soffit);
      }
      if(i===0)m.face(a,d,lower(d,drop),lower(a,drop),copper);
      if(i===n-1)m.face(b,e,lower(e,drop),lower(b,drop),copper);
      if(m.near||j===k-1||i===0||i===n-1)m.face(lower(d,drop),lower(e,drop),lower(b,drop),lower(a,drop),soffit);
    }
    // Glazed infill under the overhanging northern shell.
    for(let i=0;i<n;i++){
      const height=p===wide?17.336:21.277;
      const a=p(i/n,.771,s),b=p((i+1)/n,.771,s);
      const base=([x,,z])=>[x,height,z];
      m.face(base(a),base(b),lower(b,.402),lower(a,.402),p===wide?0x9e846c:dusk);
      if(m.near)m.beam(base(a),lower(a,.263),.221,tint(c,.792));
    }
    for(let j=0;j<k;j++)for(const v of [0,1]){
      const a=p(v,j/k,s),b=p(v,(j+1)/k,s);
      const edge=([x,,z])=>[x+(v?-3.646:3.213),p===wide?17.523:21.529,z*.802];
      m.face(lower(a,.256),lower(b,.256),edge(b),edge(a),p===wide?0xb28f72:0x845c48);
    }
  }
}
const dais=[
  [-13.45,-32.17],[-13.47,-34.58],[-15.8,-34.58],[-15.84,-38.4],[-18.98,-38.4],
  [-19.03,-42.58],[-22.28,-42.57],[-22.33,-46.89],[-25.23,-46.89],[-25.25,-48.79],
  [-28.29,-53.72],[-34.64,-53.72],[-34.62,-51.73],[-63.61,-51.73],[-63.62,-53.72],
  [-69.77,-53.72],[-73.31,-49.12],[-73.29,-47.08],[-78.71,-47.08],[-78.66,-42.4],
  [-82.25,-42.4],[-82.22,-38.67],[-85.53,-38.67],[-85.48,-34.19],[-88.94,-34.18],
  [-88.9,-29.75],[-91.87,-29.75],[-91.82,-24.87],[-93.64,-24.86],[-93.68,-23.14],
  [-117.89,-23.13],[-124.79,-14.18],[-124.55,8.89],[-117.48,17.75],[-93.27,17.75],
  [-93.2,19.05],[-91.38,19.05],[-91.34,23.51],[-88.36,23.52],[-88.31,28.65],
  [-84.85,28.66],[-84.79,34.11],[-81.49,34.12],[-81.44,38.5],[-76.45,38.5],
  [-76.35,47.55],[-72.56,53.27],[-66.33,53.27],[-66.36,49.9],[-31.47,49.9],
  [-31.44,53.27],[-24.35,53.27],[-21.45,47.55],[-21.5,42.05],[-19.73,42.05],
  [-19.77,37.74],[-16.74,37.74],[-16.79,33.05],[-15.12,33.06],[-15.16,29.58],
  [-12.83,29.58],[-12.85,26.87]
];
function theatreWing(m){
  prism(m,dais,-1.096,18.463,blonde,granite,true);
  for(let i=0;i<dais.length-1;i++)span(m,dais[i],dais[i+1],w=>{
    const f=i===48||i===12;
    if(f){
      for(const x of axes(w-.183,10)){
        front(m,x,.087,w/10-.103,.744,3.568,white,pane[0]);
        for(const y of [5.667,11.714])front(m,x,.067,1.492,y,3.772,white,pane[2]);
      }
      for(const u of each(11,j=>(w-.538)*(j/10-.5))){
        m.box(u,.697,.586,1.631,4.719,18.836,cream);
        if(m.near){
          front(m,u,1.537,.312,4.873,13.371,pale);
          m.box(u,.639,.784,1.862,4.546,4.893,chalk);
        }
      }
      glassDoor(m,0,.157,6.11,.116,3.772,5);
      m.box(0,.749,w+.146,2.131,4.112,4.672,stone);
      return;
    }
    m.box(0,.019,w+.06,.414,17.754,18.692,cream);
    if(w>3.132&&w<10.136){
      if(i===29||i===32){
        front(m,0,.043,w*.687,.736,16.335,white,pane[0]);
        if(m.near)for(const y of [4.417,8.212,12.076,15.976])m.box(0,.151,w*.708,.472,y,y+.237,stone);
      }else{
        front(m,0,.048,w-.243,.741,3.374,white,pane[0]);
        for(const y of [5.526,11.352]){
          front(m,0,.061,1.447,y,3.84,white,pane[2]);
          if(m.near){
            m.box(0,.082,1.583,.283,y-.036,y+.073,cream);
            front(m,.78,.097,.121,y-.019,3.953,granite);
          }
        }
      }
    }else if(w>10.132){
      for(const [j,u] of axes(w-.781,max(3,round(w/4.522))).entries()){
        for(const y of [1.315,5.653,10.132,14.111])front(m,u,.067,1.828,y,2.726,white,pane[(j+2)%5]);
        if(m.near)m.box(u+1.32,.111,.166,.312,.361,16.999,cream);
      }
    }
    if(m.near)for(let j=0;j<8;j++)front(m,0,.039,w-.032,1.416+2.031*j,.041,sand);
  });
  m.box(-96.453,-1.349,28.592,34.283,18.218,24.683,0xc3ab91);
  if(m.near)for(const x of axes(27.313,9))m.box(x-96.451,16.232,.398,1.218,18.265,24.741,cream);
  wingRoof(m);
}

function bannerPole(m){
  // Small stationary fabric panel in the middle of the fascia.
  m.beam([26.413,14.097,27.803],[26.413,15.481,30.062],.078,metal,6);
  for(const [bottom,top,c] of [[0,.177,0x204c87],[.176,.239,white],[.237,.763,0xb13536],
    [.762,.825,white],[.823,1,0x204c87]]){
    const p=(i,h)=>[26.413-.861*i,14.518+h*.964-.181*i,30.074+.115*sin(PI*i)];
    for(let j=0;j<3;j++)m.face(p(j,bottom),p(j+1,bottom),p(j+1,top),p(j,top),c);
  }
  const mid=[25.624,14.829,30.137];
  const p=(j,r,z)=>[mid[0]+r*sin(PI*j/5),mid[1]+r*cos(PI*j/5),z];
  for(let i=0;i<10;i++){
    m.tri(mid,p(i,.223,30.161),p(i+1,.223,30.161),white);
    m.tri([mid[0],mid[1],30.202],p(i,i%2?.083:.18,30.194),p(i+1,i%2?.18:.083,30.194),0xbf3634);
  }
}
function southWing(m){
  const wing=[[64.259,26.853],[77.842,46.031],[102.97,46.042],[118.21,21.91],[115.89,20.362],
    [124.417,6.796],[124.287,-9.853],[114.66,-25.349],[116.415,-26.48],[102.04,-49.746],[76.83,-49.719],[64.255,-32.158]];
  prism(m,wing,-1.558,15.314,blonde,granite,true);
  for(let i=0;i<wing.length-1;i++)span(m,wing[i],wing[i+1],w=>{
    const n=round(w/4.243);
    if(w<3.102)return;
    if(i===1||i===9){
      for(const x of axes(w-1.274,n)){
        front(m,x,.072,2.711,.588,3.521,white,pane[0]);
        if(m.near)m.box(x+1.61,.068,.348,.309,.096,4.625,stone);
      }
    }else{
      for(const x of axes(w-2.124,n))front(m,x,.093,1.561,1.384,2.248,white,pane[(1+i)%5]);
    }
    for(const x of axes(w-1.575,n)){
      front(m,x,.083,1.472,6.752,2.086,white,pane[2]);
      if(m.near)front(m,x,.126,1.684,6.645,.139,stone);
    }
    m.box(0,.259,w+.246,.78,4.597,5.989,stone);
    m.box(0,.203,w+.317,.842,9.507,14.739,chalk);
    m.box(0,.221,w+.371,.942,14.631,15.541,blonde);
    if(m.near){
      for(let j=0;j<5;j++)front(m,0,.663,w+.12,9.841+1.015*j,.168,cement);
      for(const x of axes(w,round(w/2.195)))front(m,x,.048,.039,.07,4.433,ash);
      m.box(0,.262,w+.189,.614,15.474,15.674,cream);
    }
  });
  m.box(98.278,-2.146,31.804,38.631,15.105,27.647,blonde);
  m.box(98.277,-2.154,32.131,38.927,27.221,27.966,cream);
  m.box(98.256,-2.161,30.673,37.458,27.931,28.156,ash);
  for(const s of pair){
    m.frame(98.278,-2.146,s*PI/2,()=>{
      for(const u of axes(38.137,18)){
        front(m,u,15.977,.122,15.612,11.425,0xaa9786);
        if(m.near)m.box(u+.244,15.978,.198,.244,15.428,27.436,cream);
      }
    });
    m.frame(98.278,-2.146,s<0?PI:0,()=>{
      for(const u of axes(31.569,7))front(m,u,19.367,.093,15.552,11.658,ash);
      if(m.near){
        m.box(0,19.451,31.882,.464,16.596,17.286,cream);
        m.box(0,19.436,31.871,.443,25.625,26.307,cream);
      }
    });
  }
  // Mapped, low-level links stop at the neighbouring bowling centre.
  for(const [s,w,d,u] of [[-1,22.362,9.989,126.57],[1,23.873,10.641,126.122]]){
    m.frame(u,s*23.451,0,()=>{
      obstacle(m,0,0,w,d,-.943,5.785,stone);
      m.box(0,0,w+.156,d+.238,5.657,6.038,copper);
      m.frame(0,s*d*.5,s<0?PI:0,()=>{
        for(const x of axes(w-.951,7)){
          front(m,x,.061,2.472,1.761,2.088,white,pane[1]);
          if(m.near)m.box(x,.143,2.644,.378,1.568,1.803,chalk);
        }
      });
    });
  }
}
function youthDoors(m){
  const t=1.282;
  obstacle(m,25.714,-2.677,77.944,58.986,-1.114,16.663,stone);
  m.frame(25.714,26.856,0,()=>{
    const w=77.739;
    for(const [y,b,c,d] of [[.063,5.748,cement,.287],[5.681,7.369,granite,1.237],
      [7.307,10.349,0x725f54,.494],[10.299,15.754,chalk,1.284],[15.631,17.079,blonde,1.732]]){
      m.box(0,.011,w,d,y,b,c);
    }
    for(const u of axes(w-.663,8)){
      for(const x of axes(8.487,4))front(m,u+x,.353,2.03,7.442,2.616,white,pane[3]);
      if(m.near){
        for(const x of axes(8.604,4))m.box(u+x-.999,.382,.086,.132,7.344,10.261,grey);
        m.box(u,.421,8.813,.468,7.257,7.493,stone);
      }
    }
    for(const x of [-29.413,-13.869,17.267,32.909]){
      glassDoor(m,x,.274,9.472,t,3.888,7);
      m.box(x,.712,10.149,1.584,5.143,5.534,0xa89c8f);
      m.box(x,.823,10.288,1.713,5.412,5.638,0xc7baab);
      if(m.near)for(const u of [-3.247,0,3.247]){
        m.box(x+u,1.212,.712,.353,5.068,5.154,grey);
        front(m,x+u,1.411,.581,5.067,.097,white,lamp);
      }
    }
    for(const [x,q] of [[-21.464,3.137],[1.719,17.156],[25.13,3.206]]){
      for(const u of axes(q,max(1,round(q/2.126))))front(m,x+u,.244,1.911,1.511,3.567,white,pane[2]);
    }
    if(m.near){
      for(let j=0;j<6;j++)front(m,0,.69,w,10.733+.911*j,.167,cement);
      for(const x of axes(w,33)){
        front(m,x,.681,.047,10.443,5.148,cement);
        front(m,x,.911,.062,15.938,1.128,sand);
        front(m,x,.188,.036,.108,5.483,granite);
      }
      for(let j=0;j<9;j++)front(m,0,.179,w-.094,.864+.57*j,.043,granite);
      for(const u of [-4.764,.916,5.514])obstacle(m,u,.373,.518,.647,t,5.548,stone);
    }
  });
  m.frame(25.711,-32.201,PI,()=>{
    for(let i=0;i<3;i++)for(const [j,x] of axes(74.836,18).entries()){
      front(m,x,.059,1.974,1.387+4.629*i,2.644,white,pane[(i+2*j)%5]);
    }
    for(const y of [4.374,8.937,14.056,16.447])m.box(0,.073,77.687,.47,y,y+.506,cream);
    glassDoor(m,2.435,.236,8.316,.119,3.914,6);
    m.box(2.428,.936,9.472,1.997,4.421,4.997,granite);
  });
  walk(m,27.486,35.141,74.779,17.056,t,sand);
  paving(m,27.486,35.179,74.73,16.95,t+.027,0xc7bfb4);
  stairs(m,27.486,43.661,74.774,6.521,t,.024,8,granite);
  paving(m,27.486,51.216,74.739,2.104,.032,stone,1.533);
  // Leave the four mapped approach lines open across the shared steps.
  for(const x of [-9.51,4.181,26.994,50.695,64.469]){
    for(let i=0;i<4;i++){
      const z=43.641+(i+.5)*1.634,y=t-.3145*i;
      obstacle(m,x,z,.611,1.647,-.314,y+.412,granite);
      m.box(x,z,.769,1.653,y+.378,y+.521,chalk);
    }
    if(x!==26.994){
      // The mapped path crosses the landing behind the stair cheeks.
      const d=x<0||x>60?7.918:1.551;
      m.box(x,43.662-d/2,.709,d,t-.178,t+.453,stone);
      m.rect(x,43.662-d/2,.738,d+.009,t+.588);
    }
  }
  for(const x of [-11.641,66.917]){
    for(let i=0;i<4;i++)shrub(m,x,30.731+3.48*i,.117,2.781,1.19,3.416,green);
  }
  for(const x of [-38.167,-24.046,25.179,51.112,93.611]){
    const z=abs(x-23)<31?54.436:56.241;
    if(x>20&&x<60){
      obstacle(m,x,z,11.311,3.654,-.542,.19,stone);
      m.box(x,z,11.146,3.414,.166,.242,grass);
    }
    broadleaf(m,x,z,.065,5.744+.856*sin(x),2.487);
    for(const s of pair)shrub(m,x+s*3.774,z+.511,.114,2.069,1.282,1.722);
  }
  bannerPole(m);
}
export function youthHall(m){
  theatreWing(m);
  barrel(m);
  southWing(m);
  youthDoors(m);
}

// Mansudae Art Studio. The approach at the eastern boundary remains
// open below the arches, including the existing east-west service road.
const marble=0xe6e0d6,basalt=0x88827c;
function archway(m,x,w,b,spring,rise,wide=false){
  const count=m.near?18:9,r=w/2,d=1.435;
  const at=(i,z,e=0)=>{
    const a=PI*i/count;
    return [x-(r+e)*cos(a),b+spring+(rise+e)*sin(a),z];
  };
  for(let i=0;i<count;i++){
    const j=i+1;
    m.face(at(i,d),at(j,d),at(j,-d),at(i,-d),sand);
    for(const side of pair){
      const z=d*side,a=at(i,z),u=at(j,z);
      m.face(a,u,[u[0],b+8.923,z],[a[0],b+8.923,z],marble);
      if(!m.near)continue;
      m.face(at(i,z*1.023),at(j,z*1.023),at(j,z*1.023,.218),at(i,z*1.023,.218),stone);
      m.face(at(i,z*1.056,.242),at(j,z*1.056,.242),at(j,z*1.056,.327),at(i,z*1.056,.327),chalk);
    }
  }
  m.rect(x,0,w,d*2,b+8.923,b+spring);
  if(m.near){
    const y=b+spring+rise-.217,u=wide?1.431:.711;
    m.box(x,0,u,.686,y,y+.244,ash);
    for(const s of pair)front(m,x,s*.373,u-.117,y+.037,.129,white,lamp);
  }
  for(const s of pair){
    for(const a of pair)m.box(x+s*(r+.13),a*1.452,.274,.169,b,b+spring+.059,stone);
    if(!m.near||!wide)continue;
    m.frame(x+s*r*.68,0,s<0?0:PI,()=>{
      const mirror=[scroll[1],scroll[0],scroll[3],scroll[2]];
      front(m,0,1.579,2.783,b+7.612,.849,white,scroll);
      front(m,0,-1.579,2.783,b+7.612,.849,white,mirror);
    });
  }
}
function metalwork(m,w,h){
  m.box(0,0,w,.102,.087,.321,iron);
  m.box(0,0,w,.094,h-.281,h-.164,bronze);
  m.box(0,0,w,.126,h*.34,h*.34+.161,bronze);
  if(m.near){
    for(const u of axes(w,round(w/.244))){
      const y=h+.54*(1-(u/(w*.5))**2);
      m.box(u,0,.068,.078,.174,y,iron);
      m.ring(u,0,.102,.101,y-.061,.041,.039,y+.151,gold,4);
    }
    for(const z of [-.104,.104])front(m,0,z,w-.221,1.073,1.176,white,lattice);
    for(let i=0;i<8;i++){
      const p=i=>[w*(i/8-.5),h+.484*sin(PI*i/8),.037];
      m.beam(p(i),p(i+1),.083,bronze);
    }
  }
  m.rect(0,0,w,.194,h+.51);
}
function atelierGate(m){
  archway(m,0,9.474,0,5.731,2.188,true);
  for(const s of pair){
    // Two pedestrian openings on each side. Recessed outer grilles are
    // closed, while the inner pair stays accessible from the sidewalk.
    for(const x of [8.512,13.611])archway(m,s*x,2.694,0,3.882,1.309);
    for(const [x,w] of [[5.951,2.428],[11.061,2.404],[15.929,1.943]]){
      obstacle(m,s*x,0,w,3.162,-.761,9.219,marble);
      if(!m.near)continue;
      for(const a of pair)m.frame(s*x,0,a>0?0:PI,()=>{
        m.box(0,1.376,w+.054,.601,.031,.417,stone);
        front(m,0,1.661,w*.633,8.044,.976,white,flowers);
        for(const v of [.576,2.436,4.298,6.158,8.019])front(m,0,1.618,w-.042,v,.032,granite);
      });
    }
    for(const x of [8.512,13.611]){
      for(const a of pair)m.frame(x*s,0,a>0?0:PI,()=>{
        front(m,0,1.514,2.383,5.424,3.137,white,torch);
      });
    }
    m.frame(s*13.611,-.693,0,()=>metalwork(m,2.491,3.474));
    m.frame(s*4.489,-1.129,s*.42*PI,()=>metalwork(m,3.858,3.133));
  }
  obstacle(m,0,0,33.741,3.157,8.681,10.267,stone);
  m.box(0,0,34.33,3.82,10.017,11.353,marble);
  m.box(0,0,33.973,3.119,11.241,13.938,stone);
  m.box(0,0,34.112,3.494,13.787,14.053,cream);
  m.box(0,0,8.312,3.769,11.187,16.936,marble);
  m.box(0,0,8.563,3.944,16.798,17.096,chalk);
  for(const a of pair)m.frame(0,0,a>0?0:PI,()=>{
    // The street elevation has three frames and the reverse has two.
    const pairMap=tile(2.5,153,76.861,46),w=a>0?7.493:5.132;
    front(m,0,1.932,w,12.713,3.463,white,a>0?portrait:pairMap);
    front(m,0,1.929,7.76,11.555,.796,white,flowers);
    for(const s of pair){
      m.box(s*10.623,1.501,12.566,.336,11.474,13.859,marble);
      for(const x of axes(11.993,4)){
        front(m,s*10.623+x,1.711,2.732,11.664,.663,white,flowers);
        if(!m.near)continue;
        m.box(s*10.623+x,1.721,.162,.202,12.441,13.626,bronze);
        front(m,s*10.623+x,1.837,.099,12.538,.958,gold);
        for(const k of pair){
          m.beam([s*10.623+x,13.368,1.756],[s*10.623+x+k*.961,12.758,1.756],.126,gold);
          m.beam([s*10.623+x,13.617,1.756],[s*10.623+x+k*.994,13.178,1.756],.128,gold);
        }
      }
    }
    if(!m.near)return;
    for(const x of axes(33.619,19))front(m,x,1.947,.039,10.051,1.245,cement);
    for(const x of axes(33.635,13))front(m,x,1.618,.041,8.951,1.06,granite);
    for(const x of [-4.143,4.143])front(m,x,1.938,.076,11.545,5.145,ash);
    for(const y of [12.616,16.177])m.box(0,1.941,w+.159,.114,y,y+.093,bronze);
    const frames=a>0?3:2;
    for(let i=0;i<=frames;i++)m.box(w*(i/frames-.5),1.963,.102,.121,12.632,16.234,bronze);
    for(const x of [-10.611,-2.617,2.617,10.611]){
      m.box(x,1.916,.786,.288,10.944,11.127,granite);
      front(m,x,2.092,.669,10.977,.114,white,lamp);
    }
  });
}
function gateReturns(m){
  // Low returns link the ends of the gateway to the two street ranges.
  // The painted notices use the same graphic palette as the posters.
  for(const [a,b] of [[[208.137,-27.713],[213.71,-26.711]],[[213.69,6.454],[211.341,9.167]]]){
    span(m,a,b,w=>{
      obstacle(m,0,0,w,.612,-.519,4.98,cement);
      m.box(0,0,w+.137,.814,4.871,5.112,marble);
      for(const s of pair){
        m.box(s*(w*.5-.176),0,.575,.82,-.376,5.416,granite);
        if(m.near)front(m,0,s*.327,w-.711,2.16,2.354,white,
          a[1]<0?tile(2.113,53,57.732,29.911):tile(63,53,36.927,29.59));
      }
    });
  }
  for(const [x,z] of [[216.733,-26.721],[220.857,-26.669]]){
    column(m,x,z,.342,-.392,.147,granite,true);
    if(m.near)orb(m,x,.619,z,.53,.535,.529,marble,10);
    else m.disc(x,z,.421,.082,1.127,stone,6);
    m.rect(x,z,.94,.94,1.111);
  }
  m.frame(215.341,-25.749,-PI/2,()=>{
    for(const u of [-.817,.819])column(m,u,0,.068,-.391,4.389,grey,true);
    obstacle(m,0,0,2.142,.187,1.019,4.377,marble);
    front(m,0,.124,1.991,1.157,3.011,white,tile(81.41,53,16.314,29.872));
  });
  shrub(m,218.832,-26.784,.024,2.795,1.123,1.192,pine);
  fir(m,214.184,9.895,.021,6.723,1.773);
  for(const s of pair)paving(m,214.668,-10.143+s*8.512,8.611,2.552,.063,stone,1.247);
}
function forecourt(m){
  gateReturns(m);
  m.frame(213.562,-10.143,-PI/2,()=>atelierGate(m));
  // Low roof to the north of the gateway and the three separate
  // square posts at the public turn into the art studio.
  m.frame(220.431,-22.387,-PI/2,()=>{
    walk(m,0,0,5.027,8.033,.162,granite);
    paving(m,0,0,4.918,7.991,.193,stone,1.116);
    for(const z of [-2.927,.242,3.017]){
      obstacle(m,0,z,.762,.828,.076,6.265,marble);
      if(m.near){
        m.box(0,z,.886,.943,.126,.557,basalt);
        for(const s of pair)front(m,0,z+s*.451,.182,2.444,1.618,white,lamp);
      }
    }
    m.box(0,0,5.214,8.273,4.626,5.267,chalk);
    m.box(0,0,5.293,8.336,5.106,5.242,glass);
    m.box(0,0,5.369,8.442,5.224,5.766,marble);
    for(const s of pair){
      obstacle(m,s*2.143,-.074,.294,8.157,.102,.473,granite);
      m.disc(s*2.151,3.856,.41,.433,.929,stone,10);
      m.rect(s*2.151,3.856,.813,.813,.931);
      if(m.near)m.ring(s*2.151,3.856,.385,.382,.901,.228,.226,1.094,chalk,10);
    }
  });
  for(const x of [192.147,171.631,149.445,121.11]){
    for(const s of pair)lantern(m,x,-7.921+s*10.127,.016,4.692);
  }
}

function atelierWall(m,w,t,floors,style=0){
  const n=max(2,round((w-1.354)/(style?4.236:3.836)));
  const step=(w-1.118)/n,h=(t-1.065)/floors;
  if(!m.near){
    if(style===1)for(let i=0;i<floors;i++)front(m,0,.038,w-.81,.741+h*i,2.167,glass);
    else m.wall([-w/2,.468,.04],[w/2,.468,.04],[-w/2,t-.832,.04],[w/2,t-.832,.04],
      0xfefdeb,TEX.office,n,floors);
    return;
  }
  const stonework=0xc6c3bc;
  front(m,0,.04,w-.036,.011,.641,granite);
  for(let j=0;j<floors;j++){
    const y=.867+j*h;
    front(m,0,.042,w-.037,y-.243,.037,stonework);
    front(m,0,.043,w-.038,y+h*.743,.047,stonework);
    for(const [i,u] of axes(w-1.118,n).entries()){
      const k=(i*11+j*7+round(w))%5;
      const q=style===1?step-.277:style===2?1.947:1.632;
      front(m,u,.074,q+.16,y-.029,2.237,basalt);
      front(m,u,.117,q,y+.034,2.049,white,pane[k]);
      front(m,u,.169,q+.195,y-.115,.152,chalk);
      if(i<n-1&&k===0&&style===0){
        m.box(u+1.437,.314,.819,.646,y-.009,y+.638,cement);
        front(m,u+1.437,.666,.676,y+.063,.482,white,slats);
      }
    }
  }
  for(const u of axes(w,round(w/1.897)))front(m,u,.046,.034,.307,t-.962,stonework);
  m.box(0,.133,w+.124,.416,t-.76,t-.458,stone);
  m.box(0,.175,w+.166,.519,t-.197,t+.077,marble);
}
function workroom(m,x,z,w,d,t,floors,faces,style=0){
  obstacle(m,x,z,w,d,-1.574,t,marble);
  m.box(x,z,w-.422,d-.429,t-.284,t+.142,0xafa99e);
  if(m.near){
    for(const a of pair){
      m.box(x,z+a*(d/2-.196),w-.148,.249,t-.121,t+.359,cement);
      m.box(x+a*(w/2-.194),z,.261,d-.719,t-.139,t+.353,granite);
    }
    for(const u of axes(w*.883,max(1,round(w/21.442)))){
      m.box(x+u,z,1.756,1.942,t+.119,t+.581,granite);
      m.box(x+u,z,1.896,2.084,t+.554,t+.742,basalt);
    }
  }
  for(const face of faces)m.frame(x,z,face*PI/2,()=>{
    m.frame(0,(face%2?w:d)*.5,0,()=>atelierWall(m,face%2?d:w,t,floors,style));
  });
}
function avenue(m){
  // The approach is lined by trees over the sidewalks. The existing road
  // supplies the drive surface. Keep the side routes clear under the crowns.
  for(const s of pair){
    for(const [i,x] of [104.91,119.874,128.76,141.523,148.535,162.268,172.779,183.312,196.692].entries()){
      const u=x+s*.587,z=s<0?-21.128:4.812,y=s>0&&u<133?-.258:0;
      const h=6.727+1.241*sin(i*1.814)+.841*cos(u),r=3.642+.383*cos(i*3.241);
      m.beam([u,y-.637,z],[u+.322,y+h*.744,z-.24],.332,0x655344,5);
      m.rect(u,z,.395,.391,y+h*.674);
      topiary(m,u+.373,z,y+h*.758,r,h*.415,r*.916,i%2?0x49633a:pine,7);
      if(m.near){
        m.beam([u+.092,y+2.476,z],[u-1.163,y+h*.731,z+.613],.213,0x695741,4);
        topiary(m,u-1.489,z+.813,y+h*.646,r*.613,h*.28,r*.567,green,6);
      }
    }
    for(const x of [143.782,157.234,175.417,188.091]){
      const z=s<0?-22.311:5.242;
      m.box(x,z,9.766,1.771,-.318,.158,stone);
      m.box(x,z,9.574,1.491,.144,.927,pine);
      m.rect(x,z,9.661,1.604,.95);
      if(m.near)for(const u of axes(9.497,4))topiary(m,x+u,z,.898,1.463,.522,.773,green,6);
    }
    // Sidewalks on the flat eastern part of the avenue.
    paving(m,172.112,-8.131+s*7.011,64.417,3.789,.061,granite,1.693);
  }
}
function atelierStreet(m){
  avenue(m);
  // Eastern frontage on either side of the gateway. The long workshop
  // follows the actual bend in the street beyond the end of the wall.
  m.frame(198.826,58.636,.1127,()=>{
    workroom(m,0,0,14.392,102.019,18.677,5,[0,1,2,3]);
    for(const x of [-4.883,3.889])m.box(x,0,.376,101.872,18.618,19.195,stone);
  });
  workroom(m,181.191,14.389,29.012,14.614,15.863,4,[0,1,2],2);
  workroom(m,185.966,-35.573,44.437,16.078,18.698,5,[0,1,2]);
  workroom(m,190.066,-60.814,17.549,35.189,18.653,5,[1,2,3]);
  workroom(m,178.511,-73.985,5.886,9.093,18.649,5,[0,1,2]);
  m.frame(208.249,-35.636,-PI/2,()=>{
    glassDoor(m,0,.336,7.434,.521,3.874,6);
    walk(m,0,3.869,15.477,8.149,.536,stone);
    stairs(m,0,7.933,15.47,2.054,.536,.025,3,granite);
    m.box(0,2.999,15.837,6.201,4.551,5.417,cement);
    m.box(0,3.036,16.067,6.262,5.238,5.676,marble);
    for(const s of pair){
      obstacle(m,s*5.972,4.932,.994,1.136,.493,4.748,stone);
      if(m.near)m.box(s*5.973,4.939,1.128,1.273,.478,.897,basalt);
      obstacle(m,s*7.782,5.121,.32,9.245,-.545,.801,granite);
    }
    for(let i=0;i<3;i++){
      const y=7.658+i*3.536;
      for(const u of axes(14.217,4))front(m,u,.037,1.396,y,1.935,white,pane[2]);
    }
    m.box(0,.211,16.067,.713,17.912,18.959,cream);
    if(m.near)for(const u of axes(14.357,6))front(m,u,.106,1.911,5.827,.81,white,flowers);
  });
  for(const x of [112.274,133.594,155.167]){
    broadleaf(m,x,13.818,0,8.773+.917*sin(x),3.813);
    broadleaf(m,x,-22.912,0,9.243+1.242*cos(x),3.871);
  }
  for(const z of [17.984,31.578,55.641,75.016]){
    const x=217.631-.113*z;
    fir(m,x,z,.017,7.624,2.279);
  }
}
function landscape(m,w,y,h){
  // A small painted landscape, built from independent layers of colour.
  m.box(0,.183,w+.716,.379,y-.286,y+h+.343,bronze);
  m.box(0,.392,w+.274,.172,y-.137,y+h+.163,gold);
  front(m,0,.506,w,y,h,0xe9aa75);
  const p=(x,k,d)=>[w*x,y+h*k,d];
  front(m,0,.535,w-.041,y,h*.611,0xdd8160);
  for(let j=0;j<16;j++){
    const v=k=>p(.222+.096*cos(k*TAU/16),.726+.132*sin(k*TAU/16),.614);
    m.tri(p(.222,.726,.614),v(j),v(j+1),0xffde90);
  }
  for(let i=0;i<3;i++)for(let j=0;j<10;j++){
    const d=.627+i*.041;
    const peak=j=>.481-.123*i+.133*sin(2.467*j+i)+.073*cos(j*4.329+i);
    const u=j/10-.5,v=u+.1;
    m.face(p(u,.006,d),p(v,.006,d),p(v,peak(j+1),d),p(u,peak(j),d),[0x89615a,0x80524d,0x663e42][i]);
  }
  // A simplified, static figure against the ridge.
  const oak=0x41383a;
  m.face(p(-.076,.074,.787),p(.069,.074,.787),p(.057,.554,.787),p(-.062,.563,.787),oak);
  m.tri(p(-.05,.547,.802),p(.031,.547,.802),p(.016,.419,.804),0xe7d4bf);
  m.beam(p(-.043,.537,.793),p(-.099,.331,.793),.497,oak,5);
  m.beam(p(.041,.531,.793),p(.11,.379,.793),.475,oak,5);
  for(let i=0;i<10;i++){
    const u=k=>p(-.003+.041*cos(k*PI/5),.621+.084*sin(k*PI/5),.817);
    m.tri(p(-.003,.621,.817),u(i),u(i+1),0x75594d);
  }
}
function studioBlock(m){
  // Three working ranges around the sculpture garden and two transverse
  // walls on the main street. End walls and the garden use different axes.
  workroom(m,-12.674,-38.522,39.633,39.153,18.407,5,[0,1,2],2);
  workroom(m,37.661,-31.842,60.833,22.242,18.462,5,[0,2],1);
  workroom(m,76.273,-34.904,16.059,27.782,18.421,5,[0,1]);
  workroom(m,72.138,14.623,30.717,13.378,20.228,5,[0,1]);
  m.frame(72.144,7.881,PI,()=>{
    m.box(0,.247,30.773,.626,.013,20.363,marble);
    m.box(0,.707,27.434,.474,6.155,12.981,stone);
    front(m,0,.983,27.172,6.332,6.472,white,mural);
    front(m,0,.612,27.429,1.305,4.446,glass);
    glassDoor(m,2.727,.712,6.432,.206,3.645,5);
    if(m.near){
      m.box(0,.881,27.619,.678,12.793,13.128,chalk);
      for(const u of axes(27.19,10))m.box(u,.696,.147,.326,1.027,5.845,iron);
      for(const x of axes(30.163,12))front(m,x,.618,.041,13.321,6.781,granite);
      front(m,0,.747,3.368,14.895,2.133,white,flowers);
    }
    for(const u of [-11.682,-3.851,11.661]){
      const x=u===-3.851?-4.171:u;
      fir(m,x,3.827,.021,5.674,1.474);
      shrub(m,x+1.195,3.686,.026,2.363,1.31,1.643,pine);
    }
  });
  m.frame(87.498,14.621,-PI*.5,()=>{
    m.box(0,.133,13.624,.366,.172,20.66,marble);
    m.box(0,.427,11.684,.644,.191,19.757,cream);
    m.frame(0,.743,0,()=>landscape(m,9.491,10.543,7.886));
    if(m.near)for(const u of axes(10.267,4))front(m,u,.832,2.287,6.18,.871,white,flowers);
    obstacle(m,0,2.225,8.821,1.324,-.517,2.739,stone);
    m.box(0,2.216,9.099,1.482,2.624,2.935,marble);
    for(const s of pair)fir(m,5.571*s,3.963,.019,6.463,1.331);
  });
  m.frame(84.339,-34.945,-PI*.5,()=>{
    front(m,0,.049,27.675,.014,18.291,cement);
    for(const s of pair)for(const y of [1.273,4.828,8.383,11.938,15.493]){
      front(m,s*10.802,.188,4.711,y,1.871,white,pane[3]);
    }
    m.box(0,.513,14.566,1.297,.536,18.946,marble);
    m.frame(0,1.153,0,()=>landscape(m,11.564,9.166,7.835));
    obstacle(m,0,5.236,20.781,1.802,-.462,5.477,marble);
    m.box(0,5.219,21.269,1.936,5.236,5.741,stone);
    front(m,0,6.181,6.319,1.312,3.174,white,mural);
    if(m.near)for(const u of [-7.344,7.344]){
      front(m,u,6.183,4.938,1.347,2.443,white,slats);
      front(m,u,6.19,4.693,4.226,.735,white,flowers);
    }
  });
  workroom(m,11.535,40.692,86.802,15.212,25.872,6,[0,2]);
  workroom(m,-24.151,61.694,15.609,27.101,21.732,5,[0,1,3]);
  workroom(m,62.418,47.889,14.828,42.672,23.734,6,[0,1,2,3]);
  workroom(m,-3.671,22.104,15.829,21.988,25.846,6,[1,2,3]);
  m.frame(4.099,16.191,0,()=>{
    column(m,0,0,2.911,.013,25.943,glass,true);
    for(let j=0;j<7;j++){
      const y=.421+j*3.919;
      m.disc(0,0,2.986,y,y+.283,cement,16);
    }
    if(m.near)for(let i=0;i<16;i++)m.frame(0,0,i*TAU/16,()=>{
      m.box(0,2.839,.121,.23,.121,25.862,cement);
      for(let j=0;j<6;j++)front(m,0,2.966,.923,1.014+j*3.881,3.171,0x96bec5,pane[3]);
    });
  });
  m.frame(36.536,33.039,PI,()=>{
    glassDoor(m,-3.061,.259,5.31,.212,3.976,4);
    m.box(-3.068,.692,6.271,1.811,4.063,4.53,marble);
    m.rect(-3.062,.153,5.41,.468,4.458);
  });
}

function orb(m,x,y,z,w,h,d,c,n=8){
  const p=(i,u)=>[x+w*cos(u)*sin(i*TAU/n),y+h*sin(u),z+d*cos(u)*cos(i*TAU/n)];
  for(let i=0;i<n;i++){
    const a=p(i,-.696),b=p(i+1,-.696),q=p(i+1,.559),r=p(i,.559);
    m.tri([x,y-h,z],a,b,c);
    m.face(a,b,q,r,c);
    m.tri([x,y+h,z],q,r,tint(c,1.027));
  }
}
function guardianLion(m,x,z,s){
  m.frame(x,z,PI+s*.124,()=>{
    const fur=0xe9dfce,shadow=0xc2b69f;
    obstacle(m,0,0,1.057,1.413,.101,.263,stone);
    m.rect(0,0,1.02,1.229,1.928);
    orb(m,0,.729,-.189,.432,.463,.632,fur);
    orb(m,0,1.044,.073,.314,.562,.342,fur);
    orb(m,0,1.366,.264,.429,.462,.41,shadow);
    orb(m,0,1.418,.438,.302,.31,.269,fur);
    if(!m.near)return;
    for(const k of pair){
      m.beam([k*.188,1.099,.243],[k*.188,.336,.383],.167,fur,7);
      orb(m,k*.247,.542,-.276,.18,.31,.347,cream,6);
      orb(m,k*.193,.342,.494,.132,.105,.193,marble,7);
      for(let i=0;i<3;i++)orb(m,k*(.132+i*.069),.328,.623,.046,.058,.06,cream,5);
      orb(m,k*.262,1.687,.352,.096,.117,.091,fur,6);
      orb(m,k*.129,1.452,.656,.042,.041,.034,basalt,5);
      m.beam([k*.065,1.492,.674],[k*.196,1.544,.608],.066,chalk,5);
      orb(m,k*.074,1.317,.714,.089,.087,.08,chalk,6);
    }
    for(let j=0;j<15;j++){
      const a=j*TAU/15;
      const u=.357*sin(a),v=1.358+.409*cos(a);
      m.beam([u*.863,v+.097,.561],[u*1.212,v-.117,.432],.119,fur,5);
      m.beam([u*1.158,v+.021,.419],[u*1.283,v-.183,.273],.106,marble,5);
    }
    orb(m,0,1.373,.767,.087,.049,.039,basalt,6);
    m.beam([-.069,1.239,.667],[.079,1.239,.667],.035,shadow);
    m.beam([s*.235,.414,-.627],[s*.417,.344,-.578],.101,cream,5);
    m.beam([s*.417,.344,-.578],[s*.456,.329,.143],.089,cream,5);
  });
}
function gardenFigure(m,x,z,s){
  m.frame(x,z,PI+s*.277,()=>{
    column(m,0,0,.504,.116,.451,stone);
    m.rect(0,0,.887,.876,2.648);
    m.ring(0,0,.349,.336,.418,.19,.214,1.499,marble,9);
    m.ring(.021,0,.199,.232,1.489,.305,.196,1.962,chalk,9);
    m.beam([.024,1.901,.021],[-.012,2.237,.064],.168,chalk,6);
    orb(m,-.021,2.198,.053,.164,.212,.176,marble);
    orb(m,-.047,2.382,-.022,.113,.099,.12,stone);
    m.beam([-.211,1.888,0],[-.37,1.62,.171],.142,marble,6);
    m.beam([-.372,1.611,.158],[-.076,1.777,.299],.104,chalk,6);
    m.beam([.224,1.897,.019],[.358,1.599,.064],.166,chalk,6);
    m.beam([.353,1.635,.084],[.13,1.585,.271],.121,chalk,6);
    if(m.near)for(let i=0;i<9;i++){
      const a=TAU*i/9;
      m.beam([.337*sin(a),.484,.318*cos(a)],[.166*sin(a+.347),1.449,.171*cos(a+.347)],.061,chalk,4);
    }
  });
}
function pavilion(m){
  const top=.967,jade=0x568b7d,celadon=0x84afa0;
  walk(m,0,0,4.371,4.251,top,granite,.134);
  paving(m,0,0,4.317,4.216,top+.026,chalk,.714);
  stairs(m,0,2.123,2.643,1.913,top,.141,5,stone);
  for(const s of pair)for(const k of pair){
    const x=1.636*s,z=1.624*k;
    column(m,x,z,.154,top,3.647,cream,true);
    if(!m.near)continue;
    m.disc(x,z,.233,top-.041,top+.158,granite,10);
    m.disc(x,z,.197,3.278,3.567,maroon,10);
    m.box(x,z,.421,.41,3.455,3.673,patina);
    m.box(x,z,.323,.789,3.642,3.754,cream);
    m.box(x,z,.844,.286,3.699,3.821,patina);
  }
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    if(i){
      obstacle(m,0,1.624,3.117,.157,top,top+.653,stone);
      m.box(0,1.621,3.217,.237,top+.622,top+.741,marble);
      if(m.near)for(const x of axes(2.883,3)){
        front(m,x,1.731,.815,top+.195,.339,white,flowers);
        m.box(x+.457,1.632,.085,.23,top+.041,top+.781,granite);
      }
    }
    m.box(0,1.631,3.617,.322,3.522,3.825,maroon);
    m.box(0,1.696,3.771,.456,3.787,3.971,jade);
    if(m.near)for(const x of axes(3.323,8)){
      m.box(x,1.764,.208,.48,3.66,3.822,0xceac70);
      m.box(x,1.918,.144,.671,3.814,3.941,jade);
    }
    // Continuous tile rows curl upwards at the four corners.
    const p=(u,v)=>{
      const e=1-v;
      return [u*2.696*e,3.936+1.344*v*v+.421*u*u*e*e+.087*v,2.696*e];
    };
    const n=m.near?16:5,k=m.near?5:2;
    for(let j=0;j<n;j++){
      const a=j*2/n-1,b=(j+1)*2/n-1;
      for(let t=0;t<k;t++){
        const v=t/k,w=(t+1)/k;
        if(t===k-1)m.tri(p(a,v),p(b,v),p(a,1),jade);
        else m.face(p(a,v),p(b,v),p(b,w),p(a,w),j%2?jade:0x558072);
        if(m.near)m.beam(p(a,v),p(a,w),j?.072:.139,j?celadon:chalk,5);
      }
      const x=p(a,0),z=p(b,0);
      m.face(lower(x,.166),lower(z,.166),z,x,maroon);
      if(m.near){
        m.beam(lower(x,.121),lower(z,.121),.085,cream);
        m.beam([1.574*a,3.867,1.577],lower(x,.145),.108,jade,5);
      }
    }
  });
  m.disc(0,0,.181,5.278,5.517,patina,8);
  m.ring(0,0,.154,.154,5.496,.041,.042,5.85,chalk,8);
  m.rect(0,0,4.849,4.867,5.822,3.577);
}
function gardenPool(m){
  const cx=27.92,cz=24.452,n=m.near?36:20,w=11.162,d=5.311;
  // A stone rim with the pool water recessed beneath the coping.
  m.ring(cx,cz,w,d,.123,w,d,.626,granite,n,null);
  m.ring(cx,cz,w-.33,d-.311,.237,w-.33,d-.311,.516,0x47788a,n,0x508293);
  const edge=(i,r)=>[cx+(w-r)*cos(TAU*i/n),cz+(d-r)*sin(TAU*i/n)];
  m.block(each(n,i=>edge(i,0)),.754);
  for(let i=0;i<n;i++){
    const p=(i,r,h)=>{const [x,z]=edge(i,r);return [x,h,z];};
    m.face(p(i,0,.63),p(i+1,0,.63),p(i+1,.359,.63),p(i,.359,.63),stone);
    m.face(p(i,.357,.642),p(i+1,.357,.642),p(i+1,.357,.466),p(i,.357,.466),ash);
  }
  m.frame(36.753,25.091,-PI/2,()=>pavilion(m));
  for(const [x,z,h,r,t] of [[20.417,26.381,6.974,1.856,1.751],[22.337,27.97,5.21,1.562,1.637],
    [18.647,26.184,4.744,1.348,1.47],[21.819,24.554,3.541,1.349,1.054],
    [23.379,25.417,2.97,1.164,1.192],[31.642,28.814,3.879,1.351,1.735],
    [32.823,28.391,2.831,1.271,1.268]]){
    const rock=0x917e68;
    m.ring(x,z,r,t,.11,.874*r,.713*t,h*.671,rock,7,null,x);
    m.ring(x,z,.883*r,.713*t,h*.663,.633*r,.591*t,h,0xa69078,7,sand,x);
    m.rect(x,z,1.616*r,1.728*t,h);
    if(m.near){
      m.ring(x-r*.21,z-t*.344,.657*r,.686*t,h*.317,.373*r,.496*t,h*.873,0x746453,6,rock,x);
      m.ring(x+r*.337,z-t*.644,.521*r,.473*t,h*.148,.393*r,.342*t,h*.718,0x998773,6,sand,x);
      topiary(m,x+.571*r,z,h*.431,.528,.343,.479,pine,6);
    }
  }
  // Slender streams have slightly different heads. The falling ends run
  // down into ripple rings on the modelled pool surface.
  if(m.near)for(let i=0;i<11;i++){
    const x=23.471+i*.925,z=21.352+.511*sin(i*.731),h=3.918+.587*sin(i*.335);
    const p=t=>[x-.146*t,.502+h*4*t*(1-t),z+2.254*t];
    for(let j=0;j<10;j++)m.beam(p(j/10),p((j+1)/10),.044,j%3?0xa9d5db:0xdbf7fc);
    for(let k=0;k<8;k++){
      const q=(i,r)=>[x+r*cos(PI*i/4),.549,z+r*sin(PI*i/4)];
      m.face(q(k,.231),q(k,.292),q(k+1,.292),q(k+1,.231),0x95c4c8);
    }
  }
}

function gardenPath(m){
  const graphite=0x746959;
  const center=t=>28.73+1.64*sin(t*.411);
  const n=m.near?39:14;
  for(let i=0;i<n;i++){
    const a=.119+18.986*i/n,b=.119+18.986*(i+1)/n;
    const p=(v,u,y)=>[center(v)+u,y,v];
    m.face(p(a,-1.993,.173),p(a,1.993,.173),p(b,1.993,.173),p(b,-1.993,.173),cream);
    if(!m.near)continue;
    for(const s of pair){
      m.face(p(a,1.558*s,.201),p(a,1.854*s,.201),p(b,1.854*s,.201),p(b,1.558*s,.201),ash);
      for(const u of [.183,.781]){
        const v=a+(b-a)*u;
        m.disc(center(v)+1.712*s,v,.109,.188,.237,blonde,6);
      }
    }
    const back=a+.035,end=b-.037;
    const q=i%2===1?.47:-.47;
    for(const [u,v] of [[-1.457,q-.033],[q+.033,1.457]]){
      m.face(p(back,u,.209),p(back,v,.209),p(end,v,.209),p(end,u,.209),i%3?granite:graphite);
    }
  }
  m.disc(28.734,16.091,2.638,.147,.237,sand,26);
  if(m.near){
    m.disc(28.734,16.091,2.395,.208,.268,chalk,26);
    m.disc(28.734,16.091,.523,.262,.3,stone,16);
    const p=(i,r)=>[28.734+r*cos(i*PI/8),.303,16.091+r*sin(i*PI/8)];
    for(let j=0;j<16;j++)m.tri(p(j-.92,.633),p(j+.238,.612),p(j+.473,2.203),j%2?bronze:basalt);
  }
  for(const s of pair){
    const x=28.711+5.909*s;
    guardianLion(m,x,7.893,s);
    gardenFigure(m,28.739+12.914*s,14.378,s);
    m.frame(x+s*3.718,7.718,0,()=>{
      for(const u of [-2.588,2.588]){
        column(m,u,0,.157,.134,.913,stone,true);
        m.disc(u,0,.219,.889,1.013,marble,8);
      }
      obstacle(m,0,0,5.175,.236,.162,.479,marble);
      for(let i=0;i<8;i++){
        const p=j=>[5.176*(j/8-.5),.543+.274*sin(PI*j/8),0];
        m.beam(p(i),p(i+1),.126,cream,5);
        if(m.near)m.tri(p(i),p(i+1),[p(i)[0],.431,.017],stone);
      }
      if(m.near)for(const u of [-1.728,0,1.728])front(m,u,-.164,1.623,.239,.384,white,flowers);
    });
    for(const v of [3.414,9.251,14.5]){
      const u=center(v)+s*3.447;
      obstacle(m,u,v,.104,.096,.144,.693,iron);
      m.box(u,v,.243,.238,.617,.863,stone);
      if(m.near)for(const side of pair)front(m,u,v+side*.149,.168,.658,.162,white,lamp);
    }
    for(const v of [11.125,17.846]){
      const u=28.663+s*(v===11.125?5.121:7.872);
      column(m,u,v,.186,.159,.976,stone,true);
      m.disc(u,v,.413,.886,1.029,granite,8);
      m.box(u,v,.472,.464,1.021,1.386,marble);
      for(let j=0;j<4;j++)m.frame(u,v,j*PI/2,()=>front(m,0,.253,.264,1.093,.212,white,lamp));
      m.ring(u,v,.607,.611,1.371,.126,.118,1.664,granite,8);
      m.disc(u,v,.111,1.61,1.788,chalk,7);
    }
  }
}
function sculptureGarden(m){
  walk(m,29.593,16.562,50.494,32.962,.143,grass);
  gardenPath(m);
  gardenPool(m);
  broadleaf(m,27.197,29.161,.159,9.649,4.574);
  broadleaf(m,45.147,16.474,.141,7.982,3.546);
  for(const [x,z,h] of [[15.392,27.46,6.473],[11.284,22.637,7.787],[44.806,28.424,6.391],
    [47.793,24.461,5.713],[9.627,15.428,6.117],[49.373,7.137,5.983]]){
    fir(m,x,z,.142,h,h*.266);
  }
  for(const s of pair)for(let i=0;i<8;i++){
    const u=28.51+s*(13.913+4.632*cos(i*1.371)),v=3.766+1.914*i;
    if(abs(u-15.811)<2.061&&abs(v-14.378)<2.591)continue;
    if(abs(u-41.653)<2.064&&abs(v-14.378)<2.541)continue;
    shrub(m,u,v,.159,2.522,.887+.282*sin(i),1.981,i%3?pine:green);
    if(m.near)for(let j=0;j<5;j++){
      const t=i+TAU*j/5;
      orb(m,u+.657*sin(t),.911+.219*sin(i),v+.512*cos(t),.146,.182,.178,
        j%2?0xe88692:0xf1b8a7,5);
    }
  }
}
export function artStudio(m){
  forecourt(m);
  atelierStreet(m);
  studioBlock(m);
  sculptureGarden(m);
}
