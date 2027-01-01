// Three cultural buildings in Pyongyang. Local +Z faces each front.
// Building parts determine the two high-rise crowns on Yonggwang Street
// and the radius of the digital library. Profiles and lights are inferred.
import { TEX, PI, TAU, abs, sin, cos, min, max, round, hypot, tint } from './model-kit.mjs';

const white=0xffffff, cream=0xefe9d8, pale=0xe9e3d7, stone=0xd4ccbb;
const dark=0x424243, grey=0x797d7d, metal=0x5f6b6b, gold=0xb98753;
const light=0xd0cec5;
const half=PI*.5, sides=[-1,1], grade=.1;
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const cut=(i,x,y,u,v)=>[i,[uv(x,v),uv(u,v),uv(u,y),uv(x,y)]];
const title=cut(TEX.ivy,4,3,252,58), office=[cut(TEX.ivy,5,64,249,122),cut(TEX.ivy,5,126,249,184)];
const entry=cut(TEX.ivy,5,192,103,249), bronze=cut(TEX.ivy,110,192,191,249);
const glow=cut(TEX.ivy,198,192,249,247);
const book=cut(TEX.arch,4,4,126,100), tile=cut(TEX.arch,132,4,252,101);
const aqua=cut(TEX.arch,5,108,251,188), pane=cut(TEX.arch,5,195,114,250);
const door=cut(TEX.arch,115,195,250,250);
const transomPane=cut(TEX.arch,5,195,31,219);
const leafGlass=cut(TEX.arch,143,195,167,218);
const leaves=[0,1,2,3].map(i=>cut(TEX.ivy,5+i*25,192,28+i*25,220));
const glass=[0,1,2,3].map(i=>cut(TEX.arch,116+i*27.5,195,140+i*27.5,218));
const flowers=[cut(TEX.dorm,6,5,122,62),cut(TEX.dorm,134,5,250,62)];
const label=cut(TEX.dorm,4,69,252,111), smoke=cut(TEX.dorm,4,117,251,170);
const paving=cut(TEX.dorm,4,232,202,252);
const strip=cut(TEX.dorm,209,234,248,249);
const square=(m,x,z,w,d,lo,hi,c,cap=c)=>m.box(x,z,w,d,lo,hi,c,0,1,1,cap);
function rect(m,x0,z0,x1,z1,y,t,c,cap=c){
  square(m,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,y,t,c,cap);
}
function block(m,x0,z0,x1,z1,y,t,c,cap=c){
  rect(m,x0,z0,x1,z1,y,t,c,cap);
  m.rect((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,t,y>0?y:undefined);
}
// Uncapped glazing bars meet the window frame at both ends. Keep the
// actual return visible from along the wall without two hidden faces.
function reveal(m,x,z,w,d,h,t,c){
  const a=x-w*.5,b=x+w*.5,v=z+d*.5,u=z-d*.5;
  fascia(m,x,v,w,h,t,c);
  for(const e of [a,b])m.face([e,h,u],[e,h,v],[e,t,v],[e,t,u],tint(c,.88));
}
// Thin batten on a flat panel. Its width is measured across the panel,
// and all four vertices occupy the same pitched plane.
function batten(m,a,b,width,c){
  const dx=b[0]-a[0],dz=b[2]-a[2],r=width/(2*hypot(dx,dz));
  const p=([x,y,z],s)=>[x-dz*s*r,y,z+dx*s*r];
  m.face(p(a,-1),p(a,1),p(b,1),p(b,-1),c);
}
function floor(m,x0,z0,x1,z1,y,c,map=[]){
  m.face([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],c,...map);
}
function fascia(m,x,z,w,y,t,c,map=[]){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,...map);
}
function band(m,x,z,w,y,t,c,map,n){
  const count=m.near?n:1;
  for(let i=0;i<count;i++)fascia(m,x+w*((i+.5)/count-.5),z,w/count,y,t,c,map);
}
function deck(m,x0,z0,x1,z1,y,c){
  rect(m,x0,z0,x1,z1,-.52,y,c);
  m.tread((x0+x1)*.5,(z0+z1)*.5,x1-x0,z1-z0,y);
}
function flagstones(m,x0,z0,x1,z1,c=white){
  const w=x1-x0,d=z1-z0;
  if(!m.near)return floor(m,x0,z0,x1,z1,.08,tint(c,.87));
  rect(m,x0,z0,x1,z1,-.48,grade-.024,0xb9b2a6);
  m.tread((x0+x1)/2,(z0+z1)/2,w,d,grade);
  const nx=max(1,round(w/8)),nz=max(1,round(d/2.95));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const u=x0+i*w/nx,v=z0+j*d/nz;
    floor(m,u,v,u+w/nx,v+d/nz,grade,c,paving);
  }
}
function steps(m,x,z,w,count,depth,rise,c){
  const t=grade+count*rise;
  if(!m.near){
    m.face([x-w/2,grade,z+count*depth],[x+w/2,grade,z+count*depth],[x+w/2,t,z],[x-w/2,t,z],c);
    return t;
  }
  for(let j=0;j<count;j++){
    const h=t-j*rise,b=z+j*depth;
    deck(m,x-w/2,b,x+w/2,b+depth,h,j%2?tint(c,.97):c);
    fascia(m,x,b+depth+.016,w,h-.05,h-.016,0xb9afa2);
  }
  return t;
}
function soffit(m,x0,z0,x1,z1,y,w=.54){
  if(!m.near)return;
  const cols=max(1,round((x1-x0)/3.4)),rows=max(1,round((z1-z0)/2.65));
  for(let j=0;j<cols;j++)for(let k=0;k<rows;k++){
    const x=x0+(x1-x0)*(j+.5)/cols,z=z0+(z1-z0)*(k+.5)/rows;
    square(m,x,z,w+.13,w+.12,y-.06,y+.02,metal);
    m.face([x-w/2,y-.08,z-w/2],[x+w/2,y-.08,z-w/2],[x+w/2,y-.08,z+w/2],[x-w/2,y-.08,z+w/2],white,...glow);
  }
}
function hallDoors(m,x,z,n,pitch,h,t,paint=entry){
  const w=n*pitch;
  if(!m.near)return fascia(m,x,z,w,h,t,0xb9b5a6,paint);
  const transom=min(h+2.82,t-.32);
  for(let i=0;i<n;i++){
    const u=x+pitch*(i+.5-n*.5),a=abs(i*2-n+1);
    fascia(m,u,z-.08,pitch,h,transom,white,(paint===door?glass:leaves)[(a>>1)%4]);
  }
  band(m,x,z-.08,w,transom,t,0xc9cfc9,transomPane,n);
  for(let i=0;i<=n;i++){
    const u=x-w/2+i*pitch;
    reveal(m,u,z,.082,.22,h,t,metal);
    fascia(m,u,z+.132,.038,h,t,0xc2bca9);
    if(i===n || i%2===0)continue;
    for(const s of sides){
      const b=u+s*.125;
      square(m,b,z+.08,.046,.06,h+.78,h+1.46,0xc1a578);
      for(const q of [.83,1.415])square(m,b,z,.056,.21,h+q,h+q+.056,gold);
    }
  }
  for(const y of [h+.04,transom-.05,t-.095])square(m,x,z,w,.22,y,y+.084,metal);
}
function board(m,x,z,w,h,y,which,upright=false){
  const post=upright ? .13 : .19;
  for(const s of sides){
    square(m,x+s*w*.36,z-.09,post,.14,-.25,y+.16,metal);
    m.rect(x+s*w*.36,z-.09,post+.04,.2,y+.16);
  }
  square(m,x,z,w+.14,.24,y-.08,y+h+.08,0x969f9b);
  fascia(m,x,z+.14,w,y,y+h,white,flowers[which]);
  if(!m.near)return;
  for(const t of [y-.08,y+h])square(m,x,z+.015,w+.22,.32,t,t+.084,pale);
  m.rect(x,z,w+.14,.24,y+h+.08,y-.08);
}
function lamp(m,x,z,h=4.2){
  // Two crossed profiles preserve the thin silhouettes at long distance.
  if(!m.near){
    for(const a of [0,half])m.frame(x,z,a,()=>{
      fascia(m,0,0,.16,.12,h,metal);
      fascia(m,0,0,.62,h,h+.65,white,glow);
    });
    return;
  }
  m.disc(x,z,.172,-.15,.45,metal,6);
  m.ring(x,z,.078,.078,.43,.078,.078,h,grey,5,null);
  m.ring(x,z,.15,.15,h-.21,.32,.32,h+.035,dark,6,null);
  m.ring(x,z,.293,.293,h+.04,.28,.28,h+.55,cream,6,null);
  for(let j=0;j<4;j++)m.frame(x,z,j*half,()=>fascia(m,0,.278,.36,h+.04,h+.56,white,glow));
  m.ring(x,z,.37,.37,h+.53,.048,.048,h+.73,metal,6);
  m.rect(x,z,.29,.29,h+.7);
}
function crown(m,x,y,z,w,d,h,c,n){
  const p=(j,s,k)=>[x+w*k*cos(j*TAU/n),y+h*s,z+d*k*sin(j*TAU/n)];
  for(let j=0;j<n;j++){
    const a=p(j,.53,1),b=p(j+1,.53,1);
    m.tri([x,y,z],b,a,tint(c,.78));
    if(!m.near)m.tri(a,b,[x,y+h,z],c);
    else{
      const d=p(j,.87,.67),e=p(j+1,.87,.67);
      m.face(a,b,e,d,tint(c,.94+.07*cos(j*3.2)));
      m.tri(d,e,[x,y+h,z],tint(c,1.084));
    }
  }
}
function globe(m,x,z,y,r){
  if(!m.near)return;
  m.ring(x,z,.095,.095,y,.064,.064,y+r,0x654a36,4,null);
  crown(m,x,y+.27*r,z,r,r,1.74*r,0x496539,7);
  if(r>.56)crown(m,x+.08*r,y+1.11*r,z-.26*r,.67*r,.7*r,1.04*r,0x607948,6);
}
function tree(m,x,z,h,r,seed){
  const n=m.near?8:4;
  m.ring(x,z,.135,.135,-.32,.07,.07,h*.72,0x665344,n);
  m.rect(x,z,.33,.33,h*.73);
  // Cover low branches when the camera rises behind a visitor. The
  // elevated crown leaves the pavement and the trunk independent.
  if(m.near)m.block(Array.from({length:8},(_,i)=>[x+1.31*r*cos(i*PI/4),z+1.28*r*sin(i*PI/4)]),h+.07,h*.237);
  if(m.near){
    m.disc(x,z,.148,.02,1.16,0xe2ded0,8);
    for(let i=0;i<4;i++){
      const u=i*2.37+seed;
      m.beam([x,h*(.29+.047*i),z],[x+r*.77*cos(u),h*(.54+.053*i),z+r*.72*sin(u)],.117,0x715a42);
    }
  }
  m.foliage(()=>{
    const c=seed%2?0x506936:0x567c49;
    crown(m,x,h*.32,z,r*.85,r*.83,h*.68,c,n);
    if(m.near)for(let j=0;j<4;j++){
      const u=j*2.37+seed;
      crown(m,x+r*.52*cos(u),h*(.28+.043*j),z+r*.47*sin(u),.64*r,.68*r,h*.42,tint(c,.92+.055*j),5);
    }
  });
}
function bed(m,x,z,w,d,h=.34,plants=1.15){
  const cap=0xc1b8a8;
  square(m,x,z,w,d,-.22,h,cap);
  if(!m.near)return;
  m.rect(x,z,w+.12,d+.12,h+plants,.012);
  square(m,x,z,w+.08,d+.08,h-.08,h+.04,0xdcd8cd);
  m.turf(()=>floor(m,x-w/2+.14,z-d/2+.14,x+w/2-.14,z+d/2-.14,h+.06,0x809554));
}

// Glass and precast panels wrap the two wings differently. Full-height
// ribs project beyond the glass so that a long street view reads in relief.
function curtain(m,x,z,w,y,t,rows,spans,seed=0,c=white){
  const step=(t-y)/rows;
  for(let j=0;j<rows;j++){
    const lo=y+j*step;
    if(!m.near)fascia(m,x,z,w,lo,lo+step,c,office[(j+seed)%2]);
    else for(let s=0;s<spans;s++){
      const u=x-w/2+w*(s+.5)/spans;
      const width=w/(spans*7);
      for(let k=0;k<7;k++){
        const q=(j*13+s*17+k*11+seed)*117.592;
        const i=(k+round(abs(5*sin(q))))%7;
        const ink=(s+j+k+seed)%2;
        const v=64+ink*62;
        const window=cut(TEX.ivy,5+i*35,v,39.8+i*35,v+58);
        fascia(m,u+(k-3)*width,z,width,lo,lo+step,tint(c,.92+.062*sin(q*.16)),window);
      }
    }
    if(m.near){
      square(m,x,z+.025,w,.125,lo,lo+.116,0x292b30);
      fascia(m,x,z+.112,w,lo+.09,lo+.151,0x786257);
    }
  }
  if(m.near)for(let j=0;j<=spans*7;j++){
    const u=x-w/2+w*j/(spans*7);
    const onEdge=j%(7*spans)===0;
    reveal(m,u,z+.068,onEdge?.21:.124,onEdge?.33:.211,y,t,0x342e2d);
    if(j%3===0)fascia(m,u,z+.24,.068,y+.17,t-.17,0x746257);
  }
}
function seamStone(m,x,z,w,y,t,rows,cols,c=0xe9dcca){
  fascia(m,x,z,w,y,t,c);
  if(!m.near)return;
  for(let j=1;j<rows;j++){
    const h=y+(t-y)*j/rows;
    fascia(m,x,z+.018,w,h-.018,h+.022,tint(c,.83));
  }
  for(let i=1;i<cols;i++)fascia(m,x+w*(i/cols-.5),z+.025,.03,y,t,tint(c,.87));
}
function tiltedCap(m,x0,z0,x1,z1,y,h0,h1,c){
  const a=[x0,y,z1],b=[x1,y,z1],d=[x0,y,z0],e=[x1,y,z0];
  const A=[x0,h1,z1],B=[x1,h1,z1],D=[x0,h0,z0],E=[x1,h0,z0];
  m.face(a,b,B,A,c);m.face(b,e,E,B,c);m.face(e,d,D,E,c);m.face(d,a,A,D,c);
  m.face(A,B,E,D,0x584e48);
  if(!m.near)return;
  const n=round((x1-x0)/1.55);
  for(let i=0;i<=n;i++){
    const u=x0+(x1-x0)*i/n;
    m.beam([u,h0+.03,z0],[u,h1+.03,z1],.055,0x8b8177);
  }
  for(const [z,h]of [[z0,h0],[z1,h1]])rect(m,x0-.05,z-.09,x1+.05,z+.09,h-.17,h,0x9e9182);
}
function cultureTowers(m){
  const cap=0xe8d8c1,cocoa=0x594540;
  // Original six glazed tiers over the paired entrance levels.
  rect(m,-18.04,17.32,1.26,26.36,18.06,22.5,cap);
  rect(m,-18.04,17.32,1.26,26.36,22.5,58.6,cap);
  curtain(m,-8.39,26.41,19.31,22.5,58.6,6,2);
  for(const s of sides)m.frame(-8.39+9.69*s,24.09,-s*half,()=>{
    curtain(m,0,0,4.54,22.5,58.6,6,1,2,0xd3c5bb);
  });
  tiltedCap(m,-18.08,17.3,1.3,26.39,58.6,60,64.3,cap);
  // The north blade is set back and is tied to the old hall by a core.
  rect(m,-16.02,7.04,3.24,16.1,18,50,0xddcebb);
  m.frame(-6.39,6.99,PI,()=>curtain(m,0,0,19.25,18.04,49.97,6,2,1));
  m.frame(-16.06,9.34,half,()=>curtain(m,0,0,4.49,18,49.94,6,1));
  tiltedCap(m,-16.04,7.02,3.24,16.12,50,53,57.3,0xe3d6c3);
  rect(m,-14.73,13.3,-.06,20.02,18.04,58.64,0xb5aba0);
  tiltedCap(m,-14.74,13.3,-.06,20.03,58.64,59.8,63,0xddd0bd);
  // Tall east block and its two asymmetrical shafts.
  rect(m,3.26,-.37,29.71,29.22,18,22.5,cap);
  rect(m,3.26,-.37,29.71,29.22,22.5,85,0x554847);
  curtain(m,16.48,29.26,26.46,22.5,85,12,3,1,0xf5ebdf);
  m.frame(19.86,-.42,PI,()=>curtain(m,0,0,19.6,22.5,85,12,2,3,0xe2d7c9));
  m.frame(29.76,9.69,-half,()=>curtain(m,0,0,20,20,85,12,2,1,0xe1d6cb));
  m.frame(3.2,15.67,half,()=>curtain(m,0,0,27.04,22.5,85,12,3,0,0xeee2d3));
  rect(m,3.18,-.4,29.78,29.33,85,90,cap,0x524744);
  rect(m,29.66,19.86,35.86,31.04,18.08,90,cocoa,0x4b403e);
  rect(m,3.08,-4.68,9.94,2.08,18.08,92,cap,0x665650);
  if(!m.near)return;
  for(const [x,z,w,h,rows,cols,c]of [
    [16.48,29.38,26.4,85,3,14,cap],[32.77,31.09,6.19,18.08,20,3,cocoa],
    [16.48,29.28,26.34,18.22,3,18,cap],[-8.39,26.41,19.31,18.25,3,12,cap]]){
    seamStone(m,x,z,w,h,h===18.08?89.98:h===85?89.98:22.45,rows,cols,c);
  }
  m.frame(35.91,25.46,-half,()=>seamStone(m,0,0,11.1,19,89.85,18,5,cocoa));
  for(const [x,z,w,h]of [[-8.39,26.46,19.45,22.46],[16.48,29.34,26.64,84.86],[16.48,29.33,26.59,22.36]])
    square(m,x,z,w,.39,h-.27,h,0x383132);
  for(const x of [3.61,29.33,35.58]){
    const z=x>30?31.12:29.48;
    square(m,x,z,.28,.22,22.19,89.84,0x5b4a44);
    for(let i=0;i<9;i++)fascia(m,x,z+.13,.113,23+i*7.3,29.83+i*7.3,0xc59f80,strip);
  }
  for(const [x0,z0,x1,z1,h]of [[3.28,-.19,29.64,29.24,90],[29.93,19.98,35.76,30.95,90],[3.16,-4.58,9.86,1.99,92]]){
    for(const s of sides){
      const z=s<0?z0:z1,x=s<0?x0:x1;
      square(m,x,(z0+z1)/2,.22,z1-z0,h-.31,h,0x89766b);
      square(m,(x0+x1)/2,z,x1-x0,.22,h-.31,h,0x89766b);
    }
  }
}
function cultureBack(m){
  const wall=0xd7cabe, brick=0xaca293, roofStone=0x80746c;
  const forms=[
    [-38.12,-26.4,-32.07,6.9,14,wall],[-32.07,-26.4,-25.98,-19.36,14,wall],
    [-32.07,-19.36,-1.94,6.9,18,brick],[-12,-22.58,-1.94,-19.36,18,brick],
    [-25.98,-26.4,-12,-19.36,10,light],[-1.94,-26.22,29.38,7.12,20,wall],
    [-38,6.9,-23.4,16.23,4,0xb2a695],[-23.4,6.9,-18,17.25,18,0x765d52]
  ];
  for(const [u,v,x,z,t,c] of forms)block(m,u,v,x,z,-.7,t,c,roofStone);
  // The map marks this small north projection as a roof.
  block(m,-21.38,-30.42,-13.86,-26.42,5.54,6,light,roofStone);
  band(m,-30.7,16.28,13.97,.7,3.42,0xd1c8bb,pane,3);
  for(const [x,z,w,h,a,n]of [[-17.6,-26.45,8,4.8,PI,2],[-35.1,-26.45,5.2,12.9,PI,1],
    [-38.18,-9.7,29.5,13,half,5],[13.6,-26.29,29,18.7,PI,6],
    [29.45,-13,23.8,18.3,-half,4],[-37.99,11.92,7.12,3.56,half,2],
    [-28.91,16.32,11.4,3.45,0,2]]){
    m.frame(x,z,a,()=>{
      const floors=max(1,round(h/4.24));
      for(let j=0;j<floors;j++){
        const y=1.44+j*h/floors;
        if(y>h-.42)continue;
        band(m,0,0,w,y,min(y+2.08,h),0xe4dccc,pane,n);
        if(!m.near)continue;
        square(m,0,.06,w+.14,.21,y-.13,y,metal);
        for(let i=1;i<n;i++)square(m,w*(i/n-.5),.04,.28,.15,y,y+2.1,stone);
      }
    });
  }
  if(!m.near)return;
  for(const x of [-21.04,-14.21])block(m,x-.13,-30.25,x+.13,-30,-.2,5.56,stone);
  m.frame(-17.59,-26.62,PI,()=>hallDoors(m,0,0,4,1.32,.16,5.03));
  for(const [x,z,w,d,h]of [[-18,-6,17,15,18],[15,-14,23,13,20]]){
    for(let j=0;j<4;j++){
      square(m,x,z+d*(j/4-.4),w,.06,h+.03,h+.084,0xa18f81);
      square(m,x+w*(j/4-.4),z,.064,d,h+.02,h+.092,0x9e9088);
    }
    square(m,x+1.1,z,3.7,2.32,h,h+.56,0xac9b8c);
    for(const i of sides)m.disc(x+1.1+i*.91,z,.63,h+.57,h+.68,metal,9);
  }
}

// The later street photograph shows two sets of raised scrolls. Use
// three diminishing curls around the upright and a shallow round foot.
function scrollBadge(m,x,y,z){
  const brass=0xdab477,bronzeEdge=0xb78953;
  m.frame(x,z,0,()=>{
    const stem=(a,b,w,c)=>m.beam(a,b,w,c);
    for(const s of sides){
      const p=(u,h,v=.12)=>[s*u,y+h,v];
      stem(p(.067,-.63),p(.067,1.17),.11,brass);
      for(const [reach,level,r,depth]of [[.38,1.28,.15,.12],[.68,.83,.24,.15],[1.03,.27,.32,.18]]){
        const edge=a=>p(reach-r*(1+cos(a)),level-r*(1-sin(a)),depth);
        const f=edge(0);
        stem(p(.113,level-.64,depth),f,.109,bronzeEdge);
        for(let i=0;i<6;i++)stem(edge(i*PI/6),edge((i+1)*PI/6),.108,brass);
        const end=edge(PI),base=p(reach,level-r-.31,depth);
        stem(end,base,.115,brass);
        stem(base,p(reach-.127,level-r-.31,depth),.141,bronzeEdge);
      }
      stem(p(.069,-.53),p(.35,-.14),.109,brass);
      stem(p(.19,-.57),p(.38,-.36),.089,bronzeEdge);
      const foot=i=>p(.652*sin(i*PI/10),-.8-.49*cos(i*PI/10),.159);
      for(let j=0;j<8;j++)stem(foot(j),foot(j+1),.113,brass);
      for(let j=0;j<5;j++){
        const a=foot(j+.63);
        stem([a[0]*.59,y-.79,.18],a,.085,bronzeEdge);
      }
    }
    square(m,0,.149,1.09,.14,y-.74,y-.61,brass);
    square(m,0,.165,.62,.16,y-.58,y-.46,bronzeEdge);
  });
}
function subwayHead(m,x,z,w,dir){
  if(!m.near)return;
  // A railing, dark stair reveals and two low cheek walls occupy only
  // the surface landings. The road and path above the crossing remain.
  square(m,x,z,w,2.43,.04,.24,grey);
  floor(m,x-w/2+.14,z-1.04,x+w/2-.14,z+1.04,.265,0x35464c);
  m.rect(x,z,w+.2,2.56,1.29,.04);
  for(let j=0;j<10;j++){
    const u=x+dir*(w/2-.38-j*.374);
    square(m,u,z,.34,2.025,.276,.312,tint(0xa9babd,1-.074*j));
  }
  for(const s of sides){
    const v=z+s*1.14;
    square(m,x,v,w,.25,.16,.49,light);
    square(m,x,v,w,.16,.51,.9,0x93b1b1);
    square(m,x,v,w+.16,.125,1.09,1.18,0x475958);
    const n=round(w/.78);
    for(let i=0;i<=n;i++)square(m,x+w*(i/n-.5),v,.062,.21,.46,1.14,metal);
  }
  for(const y of [.52,.8,1.1])square(m,x-dir*w*.5,z,.14,2.29,y,y+.084,metal);
}
function yonggwangLamp(m,x,z){
  if(!m.near)return;
  const whitewash=0xe6e1d6;
  m.disc(x,z,.314,-.2,.85,0x457eac,10);m.disc(x,z,.34,.83,.94,whitewash,10);
  m.ring(x,z,.18,.18,.92,.088,.088,9.55,whitewash,8);
  m.rect(x,z,.47,.47,9.57);
  const arc=t=>[x,6.78+2.04*sin(t*half),z+2.45*(1-cos(t*half))];
  for(let i=0;i<5;i++)m.beam(arc(i/5),arc((i+1)/5),.126,whitewash,6);
  m.beam([x,7.9,z],arc(.78),.083,metal);
  m.beam([x,8.82,z+2.45],[x,9.27,z+3.46],.106,whitewash);
  for(const h of [8.78,9.23]){
    const v=z+(h<9?2.48:3.41);
    square(m,x,v,.445,1.45,h,h+.22,metal);
    m.face([x-.18,h-.04,v-.57],[x+.18,h-.04,v-.57],[x+.18,h-.04,v+.57],[x-.18,h-.04,v+.57],white,...strip);
  }
}
function culturePorch(m){
  const walnut=0x775e58;
  // The back wall is recessed from the nine columns shown on the map.
  block(m,-18.09,6.93,2.34,25.44,-.54,18,cream,stone);
  block(m,2.34,7.11,29.39,25.63,-.54,18,cream,stone);
  block(m,29.39,19.89,35.85,25.63,-.55,18,0xc4b8a8,stone);
  block(m,29.39,-.25,29.78,19.89,-.49,18,walnut);
  rect(m,-19.46,17.55,2.32,31.04,8,18,walnut,0x817368);
  rect(m,2.32,19.82,35.89,31.04,8,18.06,walnut,0x817368);
  // Split overhead collision along the columns so the camera can always
  // locate the underside edge when looking up from the portico.
  for(const [x0,x1,z] of [[-19.46,2.32,31.04],[2.32,35.89,31.04]]){
    const n=round((x1-x0)/3);
    for(let i=0;i<n;i++)m.rect(x0+(x1-x0)*(i+.5)/n,(25+z)/2,(x1-x0)/n,z-25,18,8);
    const w=x1-x0;
    const u=(x1+x0)/2;
    band(m,u,z+.06,w,8.18,17.87,0xfcf7f6,bronze,round(w/12));
    for(const y of [8.06,17.91])square(m,u,z+.055,w,.25,y,y+.106,0x392f2d);
    if(m.near){
      const panels=12*round(w/12);
      for(let i=1;i<panels;i++)square(m,x0+w*i/panels,z+.076,.026,.07,8.24,17.81,0x937670);
      for(let i=0;i<4;i++)fascia(m,u,z+.124,w,10.14+i*1.93,10.17+i*1.93,0x775d5a);
    }
  }
  fascia(m,-1.44,31.21,15.12,12.49,14.97,white,title);
  if(m.near){
    scrollBadge(m,-13.91,14.86,31.18);
    soffit(m,-18,25.74,35.35,30.64,8);
    for(let i=0;i<17;i++){
      const x=-17.9+i*3.26;
      square(m,x,28.17,.042,4.96,7.968,8.02,0xa89c85);
    }
    m.frame(-19.51,24.04,half,()=>band(m,0,0,12.9,8.11,17.87,0xece5e2,bronze,1));
    m.frame(35.95,25.41,-half,()=>band(m,0,0,11,8.12,17.88,0xe1d8d6,bronze,1));
  }
  // The second entrance is deliberately unlabelled.
  const doorLevel=steps(m,-8.7,32.14,15.34,7,.36,.14,stone);
  deck(m,-18.95,25.44,1.92,32.14,doorLevel,0xd7cfc3);
  const high=steps(m,19.36,32.36,27.1,7,.36,.14,stone);
  deck(m,1.92,25.63,35.72,32.36,high,0xd4cdbd);
  for(const [a,b,z,c]of [[-18.95,-16.37,32.14,0xcec6b5],[-1.03,1.92,32.14,0xd0c5b4],[2.04,5.81,32.36,0xcac1b1],[32.91,35.72,32.36,0xc9c1b3]]){
    const w=b-a,x=(a+b)/2;
    block(m,a,z,b,z+2.52,-.2,1.24,c,0xe2dac9);
    square(m,x,z+1.28,w-.23,2.31,1.25,1.37,0x93866d);
    globe(m,x,z+1.24,1.36,.84);
    m.rect(x,z+1.26,w,2.63,3.22);
  }
  for(const [x,z,w]of [[-16.12,29.55,1.72],[-11.2,29.63,1.02],[-6.3,29.7,1.02],[-1.28,29.67,1.72],
    [4.14,29.7,1.72],[11.94,29.79,1.72],[19.52,29.91,1.72],[27.23,29.98,1.72],[34.93,30,1.72]]){
    square(m,x,z,w,w,1.04,8,0xd6cfc0);
    m.rect(x,z,w+.1,w+.1,8);
    if(!m.near)continue;
    square(m,x,z,w+.13,w+.13,1.08,1.32,grey);
    square(m,x,z,w+.06,w+.06,1.33,1.44,stone);
    square(m,x,z,w+.11,w+.11,7.73,7.99,cream);
    seamStone(m,x,z+w/2+.038,w,1.45,7.7,6,1,cream);
  }
  for(const [x,z,n,w]of [[-8.73,25.6,12,1.29],[18.98,25.78,22,1.29]]){
    hallDoors(m,x,z,n,w,doorLevel,7.93);
    m.rect(x,z,n*w,.42,8);
    if(m.near){
      square(m,x,z+.28,n*w+.16,.86,4.66,4.84,0xbcaf9d);
      m.rect(x,z+.28,n*w+.27,1.12,4.91,4.52);
      fascia(m,x,z+.724,n*w-.14,4.7,4.775,white,strip);
    }
  }
}
export function intlCulture(m){
  cultureBack(m);
  culturePorch(m);
  cultureTowers(m);
  flagstones(m,-40.5,16.3,-19.42,47.9,0xe8d7be);
  flagstones(m,-19.42,30.84,2,47.9,0xebdec7);
  flagstones(m,2,31.15,35.12,47.9,0xe9dbc8);
  flagstones(m,-40.5,47.9,34.6,53.76,0xd0ccbf);
  subwayHead(m,-17.69,51.52,7.66,-1);
  subwayHead(m,-3.4,51.93,8.34,1);
  if(m.near){
    for(const x of [-23.92,3.72,30.38])yonggwangLamp(m,x,52.13);
    m.frame(7.54,51.12,half-.15,()=>board(m,0,0,3.08,4,1.12,0,true));
    for(const x of [-26.93,-4.57,21.62]){
      square(m,x,44.27,.17,6.99,.11,.143,0xbbab96);
      square(m,x,48.76,.175,1.96,.11,.143,0xbbab96);
    }
    for(const x of [-34.55,-1.86,27.91])lamp(m,x,36.58);
  }
  bed(m,-26.65,24.8,9.42,10.28,.34,1.58);
  tree(m,-26.17,23.12,6.57,2.17,3);
  for(const s of sides)for(let j=0;j<3;j++)globe(m,-26.65+s*3.32,22+j*2.43,.39,.69);
  // The later frontage has a fence and narrow planted strip behind
  // the subway rails, with interruptions aligned to both stairways.
  for(const [x,w]of [[-19.8,11.35],[3.63,12.18]]){
    bed(m,x,46.02,w,1.62,.23);
    for(const d of [-3.35,3.35])tree(m,x+d,46.22,5.18,1.54,round(x+d+30));
    if(!m.near)continue;
    const z=46.83,n=round(w/.224);
    for(const y of [.37,1.15,1.38])square(m,x,z,w,.078,y,y+.059,metal);
    for(let i=0;i<=n;i++){
      const u=x+w*(i/n-.5),post=i%8===0;
      if(post)square(m,u,z,.096,.11,.22,1.54,0x3b4847);
      else fascia(m,u,z+.018,.043,.37,1.53,0x394543);
    }
    m.rect(x,z,w,.16,1.52);
  }
  for(const x of [-30.68,-26.01,18.66,22.81]){
    bed(m,x,48.78,3.56,1.4,.31);
    for(const d of [-1,0,1])globe(m,x+d,48.78,.37,.5);
  }
}

// Electronic Library, w411416573. The curved part has a 30 m chord and
// rises one full entrance block higher than the flat front. The emblem
// and revolving door share a centre slightly off the footprint midpoint.
const hub=-.8, curveZ=8.23, curveR=15.08;
function entranceDrum(m,x,z,r,lo,hi){
  const n=m.near?24:10;
  const p=(i,h,rad=r)=>[x+rad*sin(i*TAU/n),h,z+rad*cos(i*TAU/n)];
  for(let j=0;j<n;j++){
    const a=p(j,lo),b=p(j+1,lo),c=p(j+1,hi),d=p(j,hi);
    m.face(a,b,c,d,0xd9e4df,...leafGlass);
    if(m.near && j%2===0)m.beam(a,d,.082,metal);
  }
  for(const h of [lo,hi-.36])m.disc(x,z,r+.15,h,h+.17,0x81796a,n);
  m.disc(x,z,r+.18,hi-.21,hi,0xb4aea0,n);
  if(!m.near)return;
  m.block(Array.from({length:16},(_,j)=>{
    const p=j*TAU/16;
    return [x+(r+.255)*cos(p),z+(r+.255)*sin(p)];
  }),hi);
  for(const j of [-1,1]){
    const a=p(j,lo+.87,r+.09),b=p(j,lo+1.59,r+.09);
    m.beam(a,b,.049,gold,5);
  }
}
function libraryGlass(m){
  const n=m.near?32:16;
  const arc=(i,y,r=curveR)=>{
    const a=i*PI/n;
    return [hub-r*cos(a),y,curveZ+r*sin(a)];
  };
  const ring=(h,t,r,c)=>{
    for(let i=0;i<n;i++){
      m.face(arc(i,h,r),arc(i+1,h,r),arc(i+1,t,r),arc(i,t,r),c);
      if(t===20)m.tri([hub,t,curveZ],arc(i,t,r),arc(i+1,t,r),0xb8b1a2);
    }
  };
  for(let i=0;i<n;i++){
    const c=tint(white,.83+.145*cos((i-n*.26)*PI/n));
    const a=i%8,w=(a+1)*30.82,u=a*30.82+5;
    const mat=cut(TEX.arch,u,108,w+5,188);
    m.face(arc(i,10),arc(i+1,10),arc(i+1,18.23),arc(i,18.23),c,...mat);
    if(m.near){
      m.beam(arc(i,10,curveR+.048),arc(i,18.29,curveR+.048),.093,0x326262);
      for(const y of [12.74,15.48])m.beam(arc(i,y,curveR+.044),arc(i+1,y,curveR+.044),.073,0x406962);
      if(i%2===0)m.beam(arc(i,18.32,curveR+.1),arc(i,20,curveR+.1),.044,0xa19383);
    }
  }
  for(const [y,t,r,c]of [[10,10.22,.08,0x477773],[18.19,18.39,.18,metal],[18.39,20,.11,0xd1c5ab],[19.85,19.97,.16,0xc0b399]])
    ring(y,t,curveR+r,c);
  for(const [x0,x1]of [[-27.92,hub-curveR],[hub+curveR,27.72]]){
    const w=x1-x0,x=(x0+x1)/2;
    band(m,x,8.28,w,10.17,17.49,0xc7dfdb,aqua,1);
    square(m,x,8.35,w,.62,17.49,17.77,metal);
    if(m.near){
      seamStone(m,x,8.33,w,17.79,19.98,2,9);
      for(let i=1;i<8;i++)square(m,x0+i*w/8,8.37,.078,.17,10.22,17.46,metal);
    }
  }
}
function instrument(m,x,z,w,h){
  const b=7.17;
  fascia(m,x,z,w,b-h*.5,b+h*.5,white,book);
  if(!m.near)return;
  // Low-relief edges catch light in raking views along the canopy.
  const p=(x1,y1,d=.055)=>[x+w*(x1-65)/122,b+h*(52-y1)/96,z+d];
  const oval=(i,a,b,u,v)=>p(65+a*cos(u+i*v),51+b*sin(u+i*v),.068);
  const arc=i=>oval(i,54,19,2.22,4.64/32);
  const disc=i=>oval(i,24.8,8.93,0,PI/16);
  for(let j=0;j<32;j++)m.beam(arc(j),arc(j+1),.088,0xc99557);
  for(let j=0;j<16;j++)m.beam(disc(j),disc(j+1),.055,0xb6854f);
  for(const s of sides){
    const corners=[[0,20],[8,16],[27,16],[33,42],[9,42],[0,46]];
    // Project the two folded pages ahead of the cast outer rim.
    const pts=corners.map(([u,v])=>p(65+u*s,v,u===0?.142:.185));
    const map=corners.map(([u,v])=>uv(65+u*s,v));
    for(const f of [[0,1,4,5],[1,2,3,4]])m.face(...f.map(i=>pts[i]),white,TEX.arch,f.map(i=>map[i]));
    for(let i=0;i+1<pts.length;i++)m.beam(pts[i],pts[i+1],.072,0xdaa968);
  }
  m.beam(p(65,20,.158),p(65,46,.158),.057,0xb78851);
  for(let i=0;i<6;i++){
    const a=51+i*8.5,b=85.8-.178*i*i;
    m.beam(p(a,b),p(a+6,b-4),.073,0xc99757);
    m.beam(p(a,b),p(a+6,b+3),.071,0xb98b51);
  }
}
function libraryBase(m){
  const front=28.34;
  block(m,-29.47,-28.46,29.42,8.18,-.51,19.84,0xdaceb7,0x98a3a4);
  block(m,-29.55,8.18,29.56,19.75,-.51,10,0xd6cab4,light);
  block(m,-29.63,19.75,-25.98,25.91,-.53,10,0xd6cab4,stone);
  block(m,25.93,19.75,29.57,25.91,-.53,10,0xd6cab4,stone);
  rect(m,-27.28,19.72,27.22,front,4.76,10,0xeceae1,0xbdb6a6);
  for(let i=0;i<12;i++)m.rect(-27+4.5*(i+.5),24.13,4.53,8.98,10,4.52);
  // Horizontal rows of porcelain on the cantilever. The round concrete
  // returns wrap from the pale soffit into both side elevations.
  band(m,-.04,front+.035,54.51,4.77,9.994,white,tile,6);
  for(const s of sides){
    const x=s>0?27.17:-27.25;
    m.disc(x,25.94,2.406,-.5,10,0xd9ccb6,m.near?28:12);
    const n=12;
    m.block(Array.from({length:n},(_,j)=>[x+2.406*cos(j*TAU/n),25.94+2.406*sin(j*TAU/n)]),10);
  }
  instrument(m,hub,front+.101,5.45,4.04);
  hallDoors(m,hub,19.93,34,1.45,1.22,4.74,door);
  m.rect(-.7,19.91,50.12,.44,4.75);
  entranceDrum(m,hub,20.42,3.4,1.21,4.76);
  const z=28.91,y=steps(m,hub,z,19.12,8,.37,.14,stone);
  deck(m,-26.02,19.75,26.01,z,y,0xddd5c5);
  for(const s of sides){
    const xa=s<0?-29.6:hub+9.56,xb=s<0?hub-9.56:29.58;
    const x=(xa+xb)/2;
    block(m,xa,z,xb,30.24,-.26,1.23,0xd7d1c6,pale);
    m.rect(x,29.61,xb-xa+.06,1.49,2.14);
    square(m,x,29.52,xb-xa-.34,1.06,1.236,1.277,0x786751);
    const n=s<0?10:11;
    for(let j=0;j<n;j++)globe(m,xa+(xb-xa)*(j+.5)/n,29.57,1.23,.32+.064*(j%2));
    for(let j=0;j<3;j++){
      const u=hub+s*(7.73+6.2*j);
      m.disc(u,25.49,.755,1.208,4.77,0xd6c6ad,m.near?20:7);
      m.rect(u,25.49,1.47,1.47,4.77);
      if(!m.near)continue;
      m.disc(u,25.49,.81,1.22,1.38,0xb5aa96,16);
      m.disc(u,25.49,.79,4.51,4.74,0xb3ab98,16);
      for(const h of [2.26,3.33])m.ring(u,25.49,.769,.769,h,.769,.769,h+.037,0xb9ae9d,18,null);
    }
    for(let j=0;j<2;j++){
      const x=s*(28.42+1.1*j);
      square(m,x,8.33,1.13,.71,10,20,0xd0bda0);
    }
  }
  for(const s of sides){
    m.frame(29.63*s,16.17,-s*half,()=>{
      for(const h of [1.42,6.01]){
        band(m,0,.014,13.9,h,h+1.92,0xb2c6c7,pane,3);
        if(!m.near)continue;
        square(m,0,.05,13.98,.17,h-.13,h,0x7f8380);
        for(let j=0;j<=7;j++)square(m,(j-3.5)*1.99,.035,.095,.155,h,h+1.9,metal);
      }
    });
  }
  if(!m.near)return;
  // Edge of each terrace is closed, leaving only the central stair.
  for(const s of sides){
    const x=s*27.75;
    block(m,x-1.8,27.62,x+1.8,28.91,-.32,1.23,stone,pale);
    square(m,x,27.57,.78,1.06,1.22,1.56,0xc8bda7);
  }
  soffit(m,-24.68,20.92,24.14,28.22,4.758,.36);
  for(const x of [-24.75,-16.47,-8.19,.09,8.37,16.65,24.93])
    square(m,x,24.24,.047,8.11,4.711,4.77,metal);
  for(const z of [24.07,26.35])square(m,0,z,50,.049,4.71,4.76,0xaca79c);
  square(m,-.02,28.414,52.4,.09,4.73,4.82,0xa59e8d);
}
function scholarlyWing(m){
  for(const side of sides)m.rect(29.63*side,-10.11,.87,36.88,20);
  // The rear jambs project past the back wall into the camera arc.
  m.rect(-.04,-28.61,58.96,.71,20);
  for(const [x,z,yaw,w,n]of [[-29.52,-10.12,half,36,7],[29.48,-10.12,-half,36,7],[-.04,-28.51,PI,58.64,10]]){
    m.frame(x,z,yaw,()=>{
      for(let j=0;j<5;j++){
        const h=1.24+j*3.7;
        band(m,0,.04,w-4,h,h+1.92,0xc1d4cc,pane,n);
        if(!m.near)continue;
        square(m,0,.09,w-3.72,.26,h-.17,h,0xa59b89);
        square(m,0,.075,w-3.9,.18,h+1.9,h+2,0x787e7a);
        for(let i=0;i<=n;i++){
          const x=(w-4)*(i/n-.5);
          square(m,x,.04,i%3===0?.57:.204,.24,h,h+1.89,stone);
        }
      }
      if(!m.near)return;
      for(const s of sides)square(m,s*(w/2-1.13),.18,1.37,.4,.12,19.96,0xcebea6);
      seamStone(m,0,.045,w-.38,18.24,19.96,2,n*3);
    });
  }
  if(!m.near)return;
  for(let i=1;i<10;i++)rect(m,-28.84,-28.2+3.39*i,28.81,-28.14+3.39*i,19.83,19.892,0x7d8f96);
  for(const x of [-24,-16,-8,0,8,16,24])square(m,x,-9.6,.047,35.7,19.83,19.9,0x808f99);
  for(const x of [-14.7,13.6]){
    square(m,x,-13.75,9.2,7.28,19.815,19.96,grey);
    square(m,x,-13.75,8.97,7.08,19.94,20,0xbbbeb5);
  }
}
export function eLibrary(m){
  libraryBase(m);
  libraryGlass(m);
  scholarlyWing(m);
  flagstones(m,-31.68,28.94,-10.36,38.12);
  flagstones(m,-10.36,31.9,8.76,38.12);
  flagstones(m,8.76,28.94,31.77,38.12);
  if(m.near){
    for(const x of [-30.28,30.34]){
      lamp(m,x,33.15);
      for(let i=0;i<3;i++)square(m,x,35.96+.31*i,.47,.14,.125,.15,0x90928d);
    }
    for(const s of sides){
      const x=s*25;
      for(let i=1;i<8;i++)square(m,x,36.24+.094*i,2.1,.037,.107,.137,metal);
    }
  }
  // A line of trees at the mapped wood, south of the service lane.
  for(const [j,x]of [-5.1,2,10,18.1,25.4,32].entries()){
    const z=70.8+.48*cos(j);
    tree(m,x,z,5.4+.45*(j%3),1.63+.31*(j%3),j);
  }
  for(const x of [-.94,20.26]){
    bed(m,x,67.5,11.6,1.52,.39);
    for(let i=-5;i<=5;i++)globe(m,x+i,67.5,.44,.32+.03*(i%2));
  }
}

// Okryu Exhibition Hall, w231215079. The long, stepped section is read
// from the riverside view and an oblique view over the adjacent avenue.
// The 2026 front is green, unlike the silver roof in the earlier photo.
const mint=0x5b9d88, edge=0xf0eee4, shade=0x507e75;
const mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function hipPanel(m,a,b,c,d,n,color,rib=.07){
  m.face(a,b,c,d,color);
  if(!m.near)return;
  for(let j=1;j<n;j++){
    const p=mix3(a,b,j/n),q=mix3(d,c,j/n);
    p[1]+=.025;q[1]+=.025;
    if(hypot(p[0]-q[0],p[2]-q[2])>.1)batten(m,p,q,rib,tint(color,j%4===0?1.16:1.045));
  }
  for(const t of [.2,.4,.6,.8]){
    const p=mix3(a,d,t),q=mix3(b,c,t);
    p[1]+=.02;q[1]+=.02;
    batten(m,p,q,.061,tint(color,.9));
  }
}
function roofRun(m,x0,x1,z0,z1,y,t,inset,c,front=true,back=true){
  const v=back?z0+inset:z0,u=front?z1-inset:z1;
  const a=[x0,y,z1],b=[x1,y,z1],e=[x1,y,z0],f=[x0,y,z0];
  const A=[x0+inset,t,u],B=[x1-inset,t,u],E=[x1-inset,t,v],F=[x0+inset,t,v];
  hipPanel(m,a,b,B,A,round((x1-x0)*.87),front?c:shade);
  hipPanel(m,b,e,E,B,round((z1-z0)*.77),tint(c,.97));
  hipPanel(m,e,f,F,E,round((x1-x0)*.81),back?c:shade);
  hipPanel(m,f,a,A,F,round((z1-z0)*.77),tint(c,.94));
  m.face(A,B,E,F,0x96a198);
  for(const [p,q]of [[a,b],[b,e],[e,f],[f,a]])m.beam(p,q,.31,edge);
  for(const [p,q]of [[a,A],[b,B],[e,E],[f,F]])m.beam(p,q,.27,edge);
  if(m.near)for(const [p,q]of [[A,B],[B,E],[E,F],[F,A]])m.beam(p,q,.18,edge);
}
// A shallow front cupola and a second, much longer barrel light.
function cupola(m){
  const n=m.near?28:16,rings=m.near?5:2;
  const p=(i,j)=>{
    const a=i*TAU/n,r=cos(j*half/rings);
    return [-2.09+10.03*r*cos(a),12.76+2.7*sin(j*half/rings),47.74+9.28*r*sin(a)];
  };
  const crown=[-2.09,15.46,47.74];
  for(let i=0;i<n;i++)for(let j=0;j<rings;j++){
    const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);
    const col=tint(0xd1cec1,.94+.025*(i%3));
    if(j===rings-1)m.tri(a,b,crown,col);
    else m.face(a,b,c,d,col);
    if(m.near){
      if(i%2===0)m.beam(a,d,.068,0xa19e8e);
      if(!j)m.beam(a,b,.072,0xaca696);
    }
  }
  m.ring(-2.09,47.74,10.2,9.43,12.53,10.19,9.42,12.8,0xc2bcad,n,null);
  m.disc(-2.09,47.74,.78,15.36,15.59,0x85857d,m.near?12:6);
}
function barrel(m){
  const n=m.near?20:10;
  const p=(i,z)=>{
    const a=i*2.11/n-1.055;
    return [10.9*sin(a),16.82+5.99*cos(a),z];
  };
  const z0=-49.82,z1=11.78,bays=m.near?10:1;
  const v=(i,h=0)=>uv(4+247*i/n,227-53*h);
  for(let i=0;i<n;i++){
    const a=p(i,z1),d=p(i,z0);
    const glass=tint(0xedf2e4,.96+.023*(i%4));
    for(let j=0;j<bays;j++){
      // The raised crosspiece hides the middle three roof bays.
      if(m.near&&j>=3&&j<=5)continue;
      const u=z1+(z0-z1)*j/bays,t=z1+(z0-z1)*(j+1)/bays;
      m.face(p(i,u),p(i+1,u),p(i+1,t),p(i,t),glass,TEX.dorm,[v(i),v(i+1),v(i+1,1),v(i,1)]);
    }
    if(m.near && i%2===0)m.beam(a,d,.095,0xe4e7dc);
    for(const z of [z0,z1]){
      const l=p(i,z),r=p(i+1,z);
      m.face([l[0],19.59,z],[r[0],19.59,z],r,l,0xdce4d2,TEX.dorm,
        [v(i),v(i+1),v(i+1,(r[1]-19.59)/3.22),v(i,(l[1]-19.59)/3.22)]);
      m.beam(l,r,.135,edge);
      if(m.near)square(m,l[0],z,.115,.13,19.58,l[1]+.064,0xdee1d3);
    }
  }
  if(!m.near)return;
  for(let j=1;j<10;j++)for(let i=0;i<n;i++){
    const z=z0+(z1-z0)*j/10;
    const a=p(i,z),b=p(i+1,z);a[1]+=.04;b[1]+=.04;
    batten(m,a,b,.12,0x8aa698);
  }
}
// The broad inclined apron joins the two roof tiers. A dark central
// recess, pale side seams and one small relief break up the sloping face.
function roofApron(m,side){
  const u=side>0?26.28:27.29;
  const centre=side>0?-17.9:-12.28;
  const w=side>0?24.35:28.58;
  const base=[u,6.23],end=[15.45,23.12];
  const p=(a,b,n=0)=>[side*(base[0]+(end[0]-base[0])*b+n),base[1]+(end[1]-base[1])*b+n,centre+w*a];
  const ink=0xd4d8d5;
  for(const s of sides){
    const a=p(.5*s,0),b=p(.5*s,1),c=[side*12.56,19.58,a[2]];
    m.tri(a,b,c,0xb4b7ac);
    m.tri(a,c,[side*21.28,6.23,a[2]],0xb4b7ac);
    m.beam(a,b,.16,edge);
  }
  m.face(p(-.5,0),p(.5,0),p(.5,1),p(-.5,1),ink);
  m.beam(p(-.5,1),p(.5,1),.154,edge);
  const left=centre-w/2,right=centre+w/2;
  rect(m,side>0?13.27:-15.44,left,side>0?15.44:-13.27,right,19.62,23.04,0xc8cfc8);
  rect(m,side>0?23.6:-u,left,side>0?u:-23.6,right,6.06,6.22,0xd4d9d5);
  if(!m.near)return;
  for(let i=1;i<14;i++)m.beam(p(i/14-.5,0,.04),p(i/14-.5,1,.04),.055,0xabb0ae);
  for(let j=1;j<6;j++)m.beam(p(-.5,j/6,.054),p(.5,j/6,.054),.061,0xb7bdbb);
  for(let i=0;i<4;i++)m.face(p(-.1+i*.05,.005,.145),p(-.05+i*.05,.005,.145),p(-.05+i*.05,.164,.145),p(-.1+i*.05,.164,.145),0x4d5a5a,...smoke);
  // Floral medallion, without event text.
  for(let i=0;i<10;i++){
    const pt=(j,r)=>p(r*cos(j*TAU/10),.508+r*sin(j*TAU/10),.2);
    m.tri(pt(i,.011),pt(i+.51,.055),pt(i+1,.011),i%2?0xb98c4e:0xe7c78b);
  }
}
function gardenRoof(m){
  roofRun(m,-24.52,20.51,29.36,67.81,8.16,12.6,5.57,mint,true,false);
  roofRun(m,-24.36,24.66,-66.93,29.42,8.16,12.61,5.55,mint);
  // The upper ribbon stays recessed below a second overhanging roof.
  rect(m,-17.97,-60.32,18.31,23.41,12.56,14.48,0x556b6e);
  for(const [x,z,w,a]of [[.17,23.46,36.29,0],[.17,-60.37,36.29,PI],
    [18.36,-18.46,83.72,-half],[-18.02,-18.46,83.72,half]])m.frame(x,z,a,()=>{
      band(m,0,.02,w,12.63,14.44,0xa3b7b8,smoke,round(w/10.3));
      if(m.near)for(let i=0,n=round(w/1.59);i<=n;i++)reveal(m,w*(i/n-.5),.073,.094,.17,12.61,14.45,stone);
    });
  roofRun(m,-19,19.36,-61.51,24.09,14.38,19.65,5.85,mint);
  cupola(m);barrel(m);
  for(const s of sides)roofApron(m,s);
  rect(m,-15.46,-26.61,15.46,-5.72,19.66,23.18,0xcdd1c8,0xc4cac1);
}
function galleryElevation(m,x,z,w,a,n,special=false){
  m.frame(x,z,a,()=>{
    const step=w/n;
    band(m,0,.047,w,6.13,8.11,0xc1c7be,smoke,max(1,round(n/3)));
    fascia(m,0,.047,w,4.44,6.12,white,tile);
    square(m,0,.09,w,.38,4.35,4.49,0xc9c6bf);
    square(m,0,.08,w,.3,6.06,6.15,0xc3bdb0);
    if(!m.near)return band(m,0,.09,w-.26,1.27,3.96,0xbfc5ba,pane,max(1,round(n/3)));
    for(let j=0;j<n;j++){
      const u=w*((j+.5)/n-.5);
      const skip=special&&u>-39.03&&u<-29.4;
      if(!skip){
        fascia(m,u,.076,step-.41,1.19,3.99,0xcdc9bb,transomPane);
        reveal(m,u,.19,step-.23,.41,1.04,1.21,0xbeb8a8);
        floor(m,u-step*.5+.12,0,u+step*.5-.12,.39,1.21,stone);
        fascia(m,u,.212,step-.35,3.94,4.03,metal);
      }
      for(const v of [0,step*.5]){
        reveal(m,u-step*.5+v,.126,.081,.18,6.13,8.12,light);
        if(!skip)reveal(m,u-step*.5+v,.096,.082,.165,1.22,3.96,0xb9b39f);
      }
      reveal(m,u-step*.5,.138,.3,.36,.1,4.35,0xe9e4d9);
      fascia(m,u,.32,step,.52,.61,0xb5afa0);
      for(let l=0;l<2;l++)fascia(m,u+(l-.5)*step/2,.097,.03,4.48,6.05,stone);
    }
    square(m,0,.15,w+.1,.42,4.14,4.36,0xd2cbbf);
  });
}
function gardenWalls(m){
  const core=0xddd9ce;
  block(m,-24.13,-66.66,24.41,29.39,-.65,8.15,core);
  // Stone reveals, the eave and the head of the side flight.
  m.rect(24.57,-18.66,.85,96.77,8.57);
  m.rect(22.88,-18.64,4.14,96.86,14.36,8.07);
  block(m,-24.32,29.39,20.29,65.62,-.74,8.15,core);
  block(m,-27.2,-26.6,-24.13,2.12,-.57,6.22,0xe8e5dc);
  for(const [x,z,w,a,n,s]of [[24.42,-18.64,96.04,-half,28,true],[-24.14,-18.64,96.04,half,28],
    [.14,-66.69,48.55,PI,14],[20.31,47.5,36.22,-half,11],[-24.34,47.5,36.22,half,11]]){
    galleryElevation(m,x,z,w,a,n,s);
  }
  rect(m,-24.32,65.62,20.29,67.68,4.4,8.16,light);
  m.rect(-2.015,66.65,44.61,2.06,8.16,4.4);
  for(const [x,z,w,a]of [[22.36,29.42,4,0],[-27.24,-12.24,28.62,half]]){
    m.frame(x,z,a,()=>band(m,0,.04,w-.12,1.23,3.89,0xb9bdb4,pane,max(1,round(w/6))));
  }
  if(!m.near)return;
  for(const [x,z,w,a]of [[-3.02,-66.78,6.1,PI],[-27.31,-13.5,8.61,half]]){
    m.frame(x,z,a,()=>{
      hallDoors(m,0,.07,4,w/4,.18,3.99);
      square(m,0,.55,w+.84,1.36,4.08,4.29,cream);
      m.rect(0,.6,w+.74,1.37,4.29,4.08);
      m.rect(0,.14,w+.24,.35,4.04);
    });
  }
}

// The stair visible on the avenue leads to a recessed side door at
// the lower concrete band. Its cheeks and landing are freestanding.
function sideFlight(m){
  const x=26.96,z=16.92,count=27,depth=.398,rise=.16;
  const high=steps(m,x,z,3.72,count,depth,rise,pale);
  deck(m,24.39,11.92,29.24,z,high,0xded9ce);
  m.frame(24.72,14.44,-half,()=>{
    hallDoors(m,0,.014,3,1.07,high,7.95,door);
    m.rect(0,.09,3.34,.33,8);
    for(const s of sides)square(m,s*1.76,.06,.28,.36,high,7.99,pale);
  });
  block(m,24.57,11.89,29.28,12.26,high-.07,high+.95,stone,edge);
  block(m,28.88,12.26,29.26,z,high-.05,high+.95,stone,edge);
  for(const s of sides){
    const u=x+s*2.06,b=z+depth*count;
    const p=(w,v,h)=>[u+w*.203,h,v];
    const h0=high+1,h1=grade+1.17;
    for(const q of sides){
      m.face(p(q,z,0),p(q,b,0),p(q,b,h1),p(q,z,h0),0xd8d1c3);
    }
    m.face(p(-1,b,h1),p(1,b,h1),p(1,z,h0),p(-1,z,h0),edge);
    m.face(p(-1,b,0),p(1,b,0),p(1,b,h1),p(-1,b,h1),stone);
    m.beam([u,h0+.04,z],[u,h1+.04,b],.142,0x9a958b);
    if(!m.near)continue;
    for(let i=0;i<count;i+=3){
      const h=high+1.28-rise*i;
      m.rect(u,z+(i+1.5)*depth,.5,3*depth+.14,h);
    }
    for(let i=0;i<8;i++){
      const z0=z+(b-z)*(i+.4)/8;
      const y=high+1+(h1-h0)*(i+.4)/8;
      square(m,u,z0,.068,.067,y,y+.15,metal);
    }
    m.beam([u,h0+.133,z],[u,h1+.129,b],.055,0xd1cec1);
  }
}
function gardenEntrance(m){
  const x=-2.03,z=67.71;
  const high=steps(m,x,72.04,14.14,4,.43,.14,stone);
  deck(m,x-8.78,65.62,x+8.78,72.04,high,0xcec7ba);
  for(const s of sides){
    const u=x+6.47*s;
    square(m,u,70.73,.83,.88,high,4.59,0xece9dd);
    m.rect(u,70.73,.96,.96,4.59);
    if(m.near){
      square(m,u,70.73,.97,.97,high,high+.19,grey);
      square(m,u,70.73,1.01,1,4.11,4.48,stone);
      square(m,u,71.185,.52,.042,high+.42,4.04,0xe8e1d2);
      for(const k of sides)square(m,u+k*.32,71.188,.056,.041,high+.48,3.98,0xafa59b);
    }
    const a=x+s*7.94;
    block(m,a-.87,72.04,a+.87,73.76,-.12,.95,0xc7bcab,pale);
    square(m,a,72.89,1.43,1.42,.97,1.01,0x97836c);
    globe(m,a,72.88,.98,.58);
    m.rect(a,72.9,1.82,1.91,2.28,.035);
  }
  for(const s of sides){
    const left=s<0?-24.28:x+8.78,right=s<0?x-8.78:20.26;
    const w=right-left;
    rect(m,left,65.62,right,67.38,-.46,4.4,0xe9e4dc);
    m.rect((left+right)/2,66.62,w+.055,2.22,4.45);
    band(m,(left+right)/2,67.42,w-.21,1.27,3.82,0xe3ded0,pane,3);
    if(m.near){
      for(let i=0;i<=5;i++){
        const u=left+w*i/5;
        square(m,u,67.52,.18,.29,.2,4.38,0xe7dfcf);
        square(m,u,67.5,.22,.36,.12,.47,0xbeb5a5);
      }
      square(m,(left+right)/2,67.54,w,.39,1.14,1.26,pale);
    }
  }
  hallDoors(m,x,65.84,6,1.138,high,4.41,door);
  for(const s of sides){
    const u=x+s*6.14;
    square(m,u,65.84,5.42,.36,high,4.39,0xe8e2d6);
    fascia(m,u,66.06,4.35,1.5,3.64,0xe3ded0,pane);
    square(m,u,66.1,4.59,.26,1.38,1.49,stone);
  }
  m.rect(x,65.972,17.79,.82,4.45);
  band(m,x,z+.075,44.56,6.09,8.11,0xd6cfc4,smoke,5);
  band(m,x,z+.072,44.56,4.48,6.11,0xf7f4ee,tile,6);
  square(m,x,z+.11,44.66,.26,4.32,4.51,cream);
  square(m,x,z+.13,44.74,.31,8.02,8.18,pale);
  // Canopy, shaded soffit, plaque and eased corners.
  square(m,x,69.87,17.97,5.03,4.37,5.86,cream,0xb9bbad);
  for(let i=0;i<6;i++)m.rect(x+(i-2.5)*3,69.87,3.29,5.41,5.94,4.14);
  fascia(m,x,72.423,8.42,4.62,5.77,white,label);
  if(!m.near)return;
  soffit(m,x-8.4,66.23,x+8.4,72.29,4.37,.32);
  for(let i=0;i<=36;i++)square(m,x+44.46*(i/36-.5),67.84,.084,.185,6.05,8.12,0xc9c5b6);
  square(m,x,69.91,18.22,5.12,5.8,5.93,0xa5a79d);
  for(const s of sides){
    const u=x+s*8.92;
    square(m,u,69.94,.13,5.03,4.49,5.78,stone);
    square(m,x,69+s*1.1,17.67,.062,4.29,4.38,0xaca99b);
  }
  square(m,x,72.41,17.91,.17,4.32,4.5,0xccc5b9);
  fascia(m,x,72.53,17.88,4.33,4.41,white,strip);
}
function gardenDisplay(m,x,z,side){
  // Stationary low beds sample the 2026 floral display. Keep the middle
  // of the plaza open and omit temporary stage fixtures and banners.
  const w=7.5,d=5.2;
  bed(m,x,z,w,d,.31,1.13);
  if(!m.near)return;
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
    const u=x+(i-3.5)*.875,v=z+(j-1)*1.34+.25*sin(i*.91);
    crown(m,u,.36,v,.61,.83,.46,0x556b3d,5);
  }
  const colors=side<0?[0xb34487,0xe2b3c7,0x973272]:[0xb93749,0xf48874,0xe2b46a];
  m.foliage(()=>{
    for(let i=0;i<31;i++){
      const u=x+3.18*cos(i*1.38),v=z+1.75*sin(i*1.38);
      const r=.28+.13*(i%2);
      crown(m,u,.635+.072*cos(i),v,r,r,.3,colors[i%3],5);
    }
    for(let i=-5;i<=5;i++){
      const u=x+.42*i,v=z+.74*sin(i*.61);
      crown(m,u,.67,v,.54,.48,.44,colors[abs(i)%2],6);
    }
  });
}
function galleryForecourt(m){
  flagstones(m,-40,68.12,-10.81,83.04,0xddd7cb);
  flagstones(m,-10.81,73.76,6.75,83.04,0xddd7cb);
  flagstones(m,6.75,68.12,30.46,83.04,0xddd7cb);
  flagstones(m,-40,83.04,30.46,119.96,0xd4cfca);
  flagstones(m,20.48,29.54,30.46,68.12,0xd6d1ca);
  flagstones(m,24.95,-66.28,30.46,29.54,0xdcd8cf);
  flagstones(m,-35.11,-63.61,-27.63,68.12,0xd2cec7);
  for(const s of sides){
    gardenDisplay(m,-2.03+s*8.75,76.78,s);
    // The beds beside the two ends of the front wing carry evergreens.
    const x=-2.03+s*20.45;
    bed(m,x,71.97,7.21,5.06,.28);
    tree(m,x,72.21,6.67,1.69,4+s);
    const u=x+2.28*s;
    if(!m.near)m.ring(u,71.74,.91,.91,.32,.074,.074,8.93,0x47653f,6,null);
    if(m.near){
      for(let i=-2;i<=2;i++)globe(m,x+1.26*i,73.5,.36,.58);
      m.ring(u,71.74,.89,.89,.32,.075,.075,8.7,0x496341,8);
      m.ring(u,71.74,.86,.86,1.69,.055,.055,8.93,0x4a6b48,9);
      m.rect(u,71.74,.67,.67,8.82);
      for(let j=0;j<5;j++)m.disc(x+1.5*s+j*.38*s,70.02,.043,.32,7.03+.16*j,light,5);
    }
  }
  // The two mapped narrow strips leave a gap opposite the side stair.
  for(const [x,z,w,d]of [[32.89,-31.54,3.89,68.8],[34.19,44.12,3.91,66.3]]){
    bed(m,x,z,w,d,.27,1.25);
    for(let i=0;i<6;i++){
      const v=z+d*(i-2.5)/6;
      tree(m,x,v,4.72+.56*(i%3),1.5+.22*(i%3),i);
      if(m.near)for(let j=0;j<4;j++)globe(m,x+.61,v+1.93+.84*j,.34,.46);
    }
  }
  for(let j=0;j<7;j++)tree(m,-38.55,58.18-j*16.45,6.6+.78*(j%3),2.47+.24*(j%2),j+1);
  for(const x of [-34.8,28.91])for(const z of [81.84,99.5,117.2])lamp(m,x,z,4.28);
  if(!m.near)return;
  for(let i=0;i<6;i++)lamp(m,32.89,60.4-i*24.5,4.76);
  for(const z of [-47.76,-16.44,10.7,48.63])lamp(m,-34.78,z,3.82);
  for(const x of [-34.8,28.91])for(const z of [87.33,106.4]){
    square(m,x,z,2.11,.6,.11,.19,0x9d9b94);
    for(let i=0;i<9;i++)square(m,x+.21*(i-4),z,.102,.54,.195,.232,metal);
  }
}
export function okryuHall(m){
  gardenWalls(m);
  gardenRoof(m);
  gardenEntrance(m);
  sideFlight(m);
  galleryForecourt(m);
}
