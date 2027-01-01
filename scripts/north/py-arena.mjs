// Pyongyang Ice Rink, Indoor Stadium and Circus. Local +Z faces the entry.
// OSM w23698122, w1212513219, w26381544 and w42075499. Secondary elevations,
// roof sections and hidden returns are estimates based on public views.
import { PI, TAU, TEX, abs, cos, sin, max, hypot, mix, tint } from './model-kit.mjs';

const sides=[-1,1], plaster=0xf0efe7, porcelain=0xf9f7ec, bone=0xe9e6dc;
const grey=0xb6b9b8, wall=0xd8d7d2, rail=0xd8dcd8, lead=0x777e7d, cream=0xece5d7;
const light=0xffffff, granite=0xd2cdbf, ash=0xb8b6af, quarry=0x98978d;
const dark=0x3d4545, teal=0x397069, grass=0x7a8850, bronze=0x995e3a;
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const bays=(w,n)=>seq(n,i=>w*((i+.5)/n-.5));
const at=([x,z],y)=>[x,y,z];
const up=([x,y,z],d)=>[x,y+d,z];
const polar=(r,a)=>[r*sin(a),r*cos(a)];
function patch(x,y,w,h) {
  const u=q=>(q-2.304)/251.392,v=q=>1-u(q);
  return [[u(x),v(y+h)],[u(x+w),v(y+h)],[u(x+w),v(y)],[u(x),v(y)]];
}
const doors=patch(2,3,106,56), sash=patch(112,3,58,56), oak=patch(173,3,81,56);
const mirror=patch(2,64,88,61), lightWell=patch(93,65,87,60), medal=patch(184,63,70,63);
const plates=patch(2,128,92,63), portholes=patch(97,128,61,63), panel=patch(161,128,93,63);
const script=patch(2,194,251,29), glazedTile=patch(110,226,99,27), lamp=patch(240,227,13,11);
const frost=patch(240,241,13,12), flood=patch(213,227,11,26), wash=patch(226,227,11,26);
const portraits=patch(5,5,246,163);

function face(m,x,z,w,y,h,uv,c=light,tex=TEX.tower){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,uv?tex:0,uv??undefined);
}
function segment(m,p,q,fn) {
  const a=q[0]-p[0],b=q[1]-p[1];
  m.frame((p[0]+q[0])/2,(p[1]+q[1])/2,Math.atan2(b,a),()=>fn(hypot(a,b)));
}
function cladding(m,x,z,w,d,y,t,c=wall,bay=2.29,row=1.6){
  m.box(x,z,w,d,y,t,c,m.near?TEX.panel:0,bay,row);
}
function graniteBlock(m,x,z,w,d,y,t,c=granite){
  m.box(x,z,w,d,y,t,c,m.near?TEX.stone:0,1.42,.68);
}
function pave(m,x,z,w,d,y,c=granite,pitch=1.51){
  m.wall([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],
    c,m.near?TEX.paving:0,w/pitch,d/(pitch*.76));
}
function landing(m,x,z,w,d,y,low=-.78,c=granite){
  const p=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]];
  for(let i=0;i<4;i++){
    const a=p[i],b=p[(i+1)%4];
    m.wall(at(a,low),at(b,low),at(a,y),at(b,y),c,m.near?TEX.stone:0,(i%2?d:w)/1.42,(y-low)/.68);
  }
  pave(m,x,z,w,d,y,c);
  m.tread(x,z,w,d,y);
}
function stair(m,x,z,w,d,y,base,n){
  const a=x-w/2,b=x+w/2,dy=(y-base)/n,dz=d/n;
  if(m.near)for(let i=0;i<n;i++){
    const h=y-dy*i,v=z+dz*i;
    m.face([a,h,v],[b,h,v],[b,h,v+dz],[a,h,v+dz],i%2?granite:bone);
    m.face([a,h,v+dz],[b,h,v+dz],[b,h-dy,v+dz],[a,h-dy,v+dz],ash);
    m.tread(x,v+dz/2,w,dz,h);
  }
  else m.face([a,y,z],[b,y,z],[b,base,z+d],[a,base,z+d],granite);
  for(const u of [a,b]){
    m.face([u,y,z],[u,base,z+d],[u,-.33,z+d],[u,-.33,z],ash);
    if(m.near)m.beam([u,y+.11,z],[u,base+.11,z+d],.24,bone);
  }
}
function dualStair(m,x,z,w,y,upper,gap,lower,n=8,k=9) {
  const h=.04+(y-.04)*k/(n+k);
  stair(m,x,z,w,upper,y,h,n);
  landing(m,x,z+upper+gap*.5,w,gap,h);
  stair(m,x,z+upper+gap,w,lower,h,.04,k);
}
function fence(m,x,z,w,y,n=4,guard=true,c=rail) {
  if(!m.near)return;
  for(const t of [.29,1.04])m.beam([x-w/2,y+t,z],[x+w/2,y+t,z],.075,c);
  for(let i=0;i<n;i++){
    const u=x+w*(i/n-.5);
    m.beam([u,y,z],[u,y+1.08,z],.089,c);
  }
  if(guard)m.rect(x,z,w,.11,y+1.08);
}
function hedge(m,x,z,w,d,h,y=0){
  m.box(x,z,w,d,y-.07,y+h*.77,0x4a633b);
  if(!m.near)return;
  m.box(x,z,w-.45,d-.25,y+h*.76,y+h,0x617c43);
  m.rect(x,z,w,d,h+y);
}
function crown(m,x,z,r,h,y,c){
  m.ring(x,z,r*.64,r*.61,y,r,r*.85,y+h*.51,tint(c,.86),8,null);
  m.ring(x,z,r,r*.85,y+h*.51,r*.43,r*.47,y+h,c,8);
}
function tree(m,x,z,h,c=0x49643c) {
  if(!m.near)return;
  m.ring(x,z,h*.034,h*.034,-.13,h*.018,h*.018,h*.65,0x5d4939,6,null);
  m.rect(x,z,h*.059,h*.059,h*.66);
  crown(m,x,z,h*.27,h*.57,h*.43,c);
  for(const s of sides){
    const t=h*(s<0?.53:.42);
    m.beam([x,h*.29,z],[x+h*.19*s,t+.39,z-h*.04*s],h*.036,0x6c5342);
    crown(m,x+h*.17*s,z-h*.05*s,h*.206,h*.35,t-.11,tint(c,1+s*.08));
  }
}
function glow(m,x,z,y,r){
  m.ring(x,z,r*.42,r*.42,y-r,r,r,y,porcelain,7,null);
  m.ring(x,z,r,r,y,r*.34,r*.34,y+r,light,7);
  face(m,x,z+r,r,y-r*.32,r*.72,lamp);
}
function post(m,x,z,h){
  if(!m.near)return;
  m.rect(x,z,.31,.31,h+.22);
  m.ring(x,z,.13,.13,-.23,.074,.074,h,rail,6,null);
  m.disc(x,z,.21,-.16,.45,lead,7);
  for(const s of sides){
    const t=h-(s<0?1.32:.35);
    m.beam([x,t-.68,z],[x+s*.74,t,z],.077,rail);
    glow(m,x+s*.74,z,t+.19,.32);
  }
}
function barrier(m,x,z,w){
  if(!m.near)return;
  fence(m,x,z,w,0,4,true,plaster);
  m.beam([x+w/2,.02,z],[x+w/2,1.06,z],.088,plaster);
  for(const s of sides)m.box(x+s*(w/2-.09),z,.31,.87,-.05,.1,grey);
}

// The 24 outer rakers and six public stairs are placed independently
// of the smooth drum. Their feet follow the skew of the mapped tips.
const sectors=24,angle=TAU/sectors,tanHalf=Math.tan(angle/2),iceDeck=3.11;
const zFace=46.77,terrace=62.48,steel=0xa9b4b8;
function frustum(m,a,b,c,n=24,uv=null,phase=0){
  for(let j=0;j<n;j++){
    const p=(j+phase-.5)*TAU/n,q=(j+phase+.5)*TAU/n;
    const point=([r,h],t)=>{
      const rim=n===48&&(r===48.74||r===11.42)&&cos(24*t)>0;
      return at(polar(rim?r*cos(PI/24):r,t),h);
    };
    m.face(point(a,p),point(a,q),point(b,q),point(b,p),c,uv?TEX.tower:0,uv||undefined);
  }
}
function iceEntrance(m,i){
  const width=2*zFace*tanHalf,span=2*terrace*tanHalf;
  const publicBay=[0,1,23,20,16,12].includes(i);
  // Intersecting tangent rectangles fill the apron up to every corner.
  m.tread(0,(zFace+terrace)/2,span,terrace-zFace+.06,iceDeck);
  const edge=(r,y,s)=>[s*r*tanHalf,y,r];
  m.wall(edge(terrace,iceDeck,-1),edge(terrace,iceDeck,1),edge(zFace,iceDeck,-1),edge(zFace,iceDeck,1),
    ash,m.near?TEX.paving:0,10,12);
  m.wall(edge(terrace,-1,-1),edge(terrace,-1,1),edge(terrace,iceDeck,-1),edge(terrace,iceDeck,1),
    granite,m.near?TEX.stone:0,11,5);
  face(m,0,zFace,width,iceDeck,10.56,null,i%2?0xae453b:0x9f453a);
  for(let j=0;j<2;j++){
    const y=iceDeck+j*5.36;
    if(j||!publicBay)face(m,0,zFace+.07,width-1.26,y,3.71,doors,i%3?0xfff8ed:0xeee5cd);
    else {
      face(m,0,zFace+.07,width-1.63,y,3.71,doors);
      if(m.near)for(const u of bays(10.38,6)){
        m.box(u-.85,zFace+.14,.096,.24,y,y+3.48,porcelain);
        m.box(u+Math.sign(-u)*.67,zFace+.24,.068,.16,y+.92,y+1.57,rail);
      }
    }
    if(m.near){
      m.box(0,zFace+.1,width,.45,y+3.65,y+3.85,plaster);
      m.box(0,zFace+.15,width,.38,y+4.97,y+5.23,cream);
      m.box(-width/2+.14,zFace+.09,.31,.29,y,y+3.77,plaster);
    }
  }
  if(publicBay){
    const w=i===0?12.77:i===1||i===23?11.69:10.63;
    const lower=i>1&&i<23?3.82:2.49;
    dualStair(m,0,terrace,w,iceDeck,2.74,.91,lower);
    if(m.near){
      const t=terrace+2.74+.91;
      for(const s of sides){
        const x=s*w*.49;
        const bs=[[x,iceDeck+1,terrace-.44],[x,iceDeck+1,terrace],[x,2.71,t-.91],[x,2.71,t],[x,1.06,t+lower]];
        for(let k=0;k<bs.length;k++){
          if(k)m.beam(bs[k-1],bs[k],.077,steel);
          m.beam(bs[k],up(bs[k],-1.11),.081,steel);
        }
        fence(m,s*(span+w)/4,terrace-.13,(span-w)/2,iceDeck,2);
        face(m,s*4.9,zFace+.41,1.17,iceDeck+4.04,.73,null,0x4383a4);
        m.box(s*5.52,zFace+.23,.15,.41,iceDeck+3.91,iceDeck+4.97,cream);
      }
    }
  }else{
    fence(m,0,terrace-.14,span,iceDeck,7);
    if(m.near&&i%2){
      const w=width*.76;
      m.box(0,zFace+.51,w,1.02,iceDeck,iceDeck+.4,cream);
      hedge(m,0,zFace+.51,w-.42,.93,.79,iceDeck+.36);
    }
  }
}
function raker(m,i){
  const t=(i+.5)*angle,c=cos(t),s=sin(t);
  const x=64.45*s,z=64.81*c+1.45*s,u=x*c-z*s,v=x*s+z*c;
  const footY=iceDeck-.41;
  graniteBlock(m,u,v-.73,1.91,2.45,-1.23,iceDeck+.24,granite);
  m.rect(u,v-.73,1.91,2.45,iceDeck+.24);
  // A recessed groove follows the outer face up to a collar under the gutter.
  const rows=[[u,v,footY,1.05,2.03],[u*.51,(v+50)*.5,11.44,3.21,2.49],
    [u*.12,51.92,16.58,3.83,2.65],[0,50.62,17.39,2.62,2.61],[0,48.63,20.76,2.21,2.37]];
  const point=([x,z,y,w,d],a,b)=>[x+a*w/2,y,z-d*b];
  const outline=[[-1,0],[1,0],[1,1],[-1,1]];
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j];
    for(let k=0;k<4;k++){
      const p=outline[k],q=outline[(k+1)%4];
      m.face(point(a,...p),point(a,...q),point(b,...q),point(b,...p),k%2?wall:porcelain,
        k===0?TEX.tower:0,j===1?flood:wash);
    }
    if(m.near){
      m.beam(point(a,0,-.008),point(b,0,-.008),.052,lead);
      const n=j===1?4:1;
      for(let k=0;k<n;k++){
        const p=mix(a,b,k/n),q=mix(a,b,(k+1)/n);
        m.rect((p[0]+q[0])/2,(p[1]+q[1]-q[4])/2,max(p[3],q[3]),p[1]-q[1]+q[4],q[2],p[2]);
      }
    }
  }
  if(m.near){
    m.box(0,48.33,2.57,2.83,20.44,21.16,grey);
    m.box(0,48.83,1.73,1.64,21.12,21.31,plaster);
    m.box(0,48.89,.62,.67,21.28,21.57,dark);
    face(m,0,49.26,.41,21.34,.19,lamp);
  }
}

function roofLight(m){
  // Each arched light is cut to the silhouette of its projecting hood.
  const rim=[[-3.04,25.72],[-1.17,29.14],[-.49,29.79],[.49,29.79],[1.17,29.14],[3.04,25.72]];
  const point=([x,y])=>[x,y,43.58];
  const uv=([x,y])=>{
    const a=lightWell[0],b=lightWell[2];
    return [a[0]+(b[0]-a[0])*(x+3.04)/6.08,a[1]+(b[1]-a[1])*(y-25.72)/4.07];
  };
  const centre=[0,27.32,43.58];
  for(let j=0;j<rim.length;j++){
    const r=rim[j],s=rim[(j+1)%rim.length],p=point(r),q=point(s);
    m.tri(centre,p,q,light,TEX.tower,[uv(centre),uv(r),uv(s)]);
    const back=([x,y])=>[x*.86,y,42.07-(y-26.28)*1.12];
    m.face(p,q,back(s),back(r),j%2?wall:plaster,TEX.tower,wash);
    if(m.near)m.beam(p,q,j===rim.length-1?.26:.37,porcelain);
  }
}
function crownBlade(m) {
  // The upper profile first pulls inward, then flares out over the vent.
  const sections=[[18.93,51.1,1.29,1.86],[15.91,54.39,1.16,2.74],[13.64,57.64,1.06,2.44],
    [13.48,60.96,.99,2.45],[13.77,63.81,.87,2.29],[14.36,66.4,.79,2.17]];
  const profile=m.near?sections:[sections[0],sections[2],sections[5]];
  const p=([r,y,w,d])=>[[-w/2,y,r],[w/2,y,r],[w/2,y,r-d],[-w/2,y,r-d]];
  let previous;
  for(const row of profile){
    const next=p(row);
    if(previous)for(let j=0;j<4;j++){
      const k=(j+1)%4;
      m.face(previous[j],previous[k],next[k],next[j],j%2?wall:porcelain,j===2?0:TEX.tower,frost);
    }
    previous=next;
  }
  m.face(...previous,cream);
}
function iceRoof(m) {
  const collar=[[47.2,13.53],[50.77,13.72],[51.47,14.29],[51.22,15.18],
    [50.61,15.41],[51.35,16.21],[51.26,17.06],[50.23,17.37],[49.83,18.67],
    [50.63,18.93],[51.19,20.42],[50.76,20.93],[48.74,21.67]];
  const shell=[[48.74,21.67],[42.14,26.28],[36.59,31.49],[30.56,36.98],
    [25.11,42.36],[19.44,47.98],[14.72,52.83],[11.42,57.24]];
  const cap=[[11.42,57.24],[11.66,57.59],[11.63,61.68],[11.12,62.11]];
  const cover=(rows,n,colour,uv)=>{
    for(let i=1;i<rows.length;i++)frustum(m,rows[i-1],rows[i],colour(i),n,typeof uv==='function'?uv(i):uv,n===48?.5:0);
  };
  cover(m.near?collar:[collar[0],collar[2],collar[8],collar[10],collar[12]],24,
    i=>i===4||i===8?grey:i===1?bone:plaster,i=>i===8||i===4||i===5?null:wash);
  cover(m.near?shell:[shell[0],shell[3],shell[5],shell[7]],m.near?48:24,
    i=>i%2?0xe2e8ec:0xe8ecf1,plates);
  cover(cap,24,i=>i===2?lead:plaster,wash);
  if(m.near){
    for(let i=0;i<5;i++){
      const h=57.71+.82*i;
      frustum(m,[11.79,h],[11.81,h+.32],porcelain,24,frost);
      frustum(m,[11.81,h+.32],[11.53,h+.45],ash);
    }
    for(let i=0;i<48;i++){
      const a=i*angle/2;
      const point=([r,y],s,h)=>[r*sin(a)+s*cos(a)+h*sin(a),y+h,r*cos(a)-s*sin(a)+h*cos(a)];
      for(let k=i%2?1:3;k<shell.length;k++){
        const prev=shell[k-1],next=shell[k];
        const w=(i%2?.66:.43)*(.58+prev[0]/110);
        const v=(i%2?.66:.43)*(.58+next[0]/110);
        const lo=point(prev,-w,.19),hi=point(prev,w,.19);
        const p=point(next,-v,.19),q=point(next,v,.19);
        m.face(lo,hi,q,p,k%2?0xecece6:bone,i%2?TEX.tower:0,frost);
        m.face(lo,p,point(next,-v-.12,-.066),point(prev,-w-.12,-.066),0x8b918f);
        m.face(hi,q,point(next,v+.13,-.066),point(prev,w+.13,-.066),0xaeb4b3);
        if(k%2)m.beam(lo,hi,.066,lead);
      }
    }
  }
  for(let j=0;j<24;j++){
    const u=angle*(j-.5),v=u+angle;
    m.tri(at(polar(11.12,u),62.11),at(polar(11.12,v),62.11),[0,62.13,0],wall);
    m.frame(0,0,-j*angle,()=>{
      roofLight(m);
      if(!m.near)return;
      // Rounded projecting gutter sections stop at each of the rakers.
      const rows=[[18.64,50.11,4.82],[19.02,51.11,5.18],[20.49,52.32,5.61],
        [21.01,51.78,5.73],[21.14,50.22,5.73]];
      const p=([h,z,w],s)=>[s*w,h,z];
      for(let i=1;i<rows.length;i++){
        const a=rows[i-1],b=rows[i];
        m.face(p(a,-1),p(a,1),p(b,1),p(b,-1),i===2?wall:porcelain,TEX.tower,i===2?flood:wash);
        for(const s of sides)m.tri([s*5.3,20.19,49.4],p(a,s),p(b,s),ash);
      }
      m.face([-6.18,13.51,46.6],[6.18,13.51,46.6],[6.59,13.68,50.2],[-6.59,13.68,50.2],
        plaster,TEX.tower,portholes);
    });
    if(!(j%2))m.frame(0,0,-j*angle,()=>crownBlade(m));
  }
}

function rinkBridge(m){
  // OSM marks both cross streets as covered. The entire annex and its
  // connector clear the carriageways, including the small central loop.
  m.frame(65.82,1.44,.0214,()=>{
    m.box(0,0,34.23,5.78,6.78,11.47,plaster,TEX.office,3.39,4.57);
    m.rect(0,0,34.23,5.78,11.47,6.78);
    m.box(0,0,34.61,6.41,11.37,11.88,plaster);
    m.box(0,0,34.38,6.03,6.36,6.95,wall);
    for(const x of [-5.12,13.46])for(const s of sides){
      const y=x<0?iceDeck:0;
      m.box(x,s*2.14,.84,.77,y,6.47,plaster);
      m.rect(x,s*2.14,.84,.77,6.47);
    }
  });
  m.frame(92.03,1.81,.02,()=>{
    m.box(0,0,19.75,25.34,5.55,12.75,wall,TEX.office,3.97,3.62);
    m.rect(0,0,19.75,25.34,12.75,5.55);
    m.box(0,0,20.19,25.96,12.52,12.98,plaster);
    for(const s of sides){
      cladding(m,s*7.86,0,3.98,25.61,-1.1,6.05);
      m.rect(s*7.86,0,3.98,25.61,6.14);
      m.box(0,s*12.96,12.7,2.38,6.12,12.87,plaster,TEX.office,3.11,3.37);
    }
  });
}
function rinkGarden(m){
  if(!m.near)return;
  for(const s of sides){
    m.box(s*32.8,110.16,29.15,55.77,-.57,.11,grass);
    for(const u of bays(50,4)){
      tree(m,s*21.63,111+u,7.31+.93*cos(u));
      tree(m,s*(35.52+3*cos(u)),108+u,5.72+1.49*sin(u));
    }
    for(const v of [86.5,117.5,137.2])post(m,s*14.31,v,5.3);
    for(let i=0;i<4;i++){
      const x=s*(20.2+i*8.05);
      m.ring(x,135.21,.119,.119,.03,.053,.053,10.83,rail,6,null);
      m.rect(x,135.21,.25,.25,10.87);
      const c=[0xaf3230,0xcf8836,0xcfd45e,0x46817c][i];
      m.face([x,9.01,135.2],[x+2.33,8.82,135.58],[x+2.21,10.43,135.58],[x,10.72,135.2],c);
    }
  }
  for(const i of [3,7,9,13,15,17,19,21]){
    const [x,z]=polar(67.57,i*angle);
    crown(m,x,z,1.51,1.89,0,0x547340);
    m.rect(x,z,1.67,1.57,1.8);
  }
  pave(m,0,114.19,10,67.39,.069,ash,2.21);
}
export function icePalace(m){
  m.block(seq(24,j=>polar(zFace/cos(angle/2),(j+.5)*angle)),13.75);
  for(let i=0;i<sectors;i++){
    m.frame(0,0,-i*angle,()=>iceEntrance(m,i));
    m.frame(0,0,-(i+.5)*angle,()=>raker(m,i));
  }
  iceRoof(m);
  rinkBridge(m);
  rinkGarden(m);
}

// The Indoor Stadium. The valley of the roof is set over the side
// emblems, on the same transverse axis as the two shorter flights.
const gymDeck=3.01,gymWall=56.74,pierPitch=6.46;
const valley=-11.17,roofSpan=63.17;
const roofY=z=>30.73+abs(z-valley)*(z<valley?.091:.1045);
function podium(m){
  const y=gymDeck;
  landing(m,0,.1,141.6,144.6,y,-1.61,0xc9cac3);
  dualStair(m,0,72.4,57.55,y,2.1,1.1,3.4,6,10);
  for(const s of sides){
    const x=s*31.77;
    graniteBlock(m,x,76.27,5.98,7.74,-.88,y+.52,bone);
    m.rect(x,76.27,5.98,7.74,y+.52);
    m.box(x,76.29,6.16,7.94,y+.51,y+.69,plaster);
    fence(m,s*52.76,72.23,36.01,y,14);
    if(m.near){
      const end=70.8,offset=(34.9+end)*.5;
      m.box(s*offset,72.5,end-34.9,.29,2.14,2.84,plaster);
      for(const u of bays(31,6))face(m,s*(offset+u),72.45,2.06,.47,1.47,sash);
    }
    m.frame(s*70.8,s<0?-11.36:-10.87,-s*PI/2,()=>{
      const w=30.92,start=s<0?2.8:2.1;
      landing(m,0,start/2,w,start,y);
      dualStair(m,0,start,w,y,2.3,s<0?1.1:1.4,s<0?3.4:3.2,7,9);
      for(const sign of sides){
        const x=sign*15.65,d=8.93;
        graniteBlock(m,x,d/2,.39,d,-.76,y+.38,bone);
        m.rect(x,d/2,.39,d,y+.38);
        const width=56.37-sign*s*11.2;
        fence(m,sign*(15.84+width/2),-.16,width,y,Math.ceil(width/2.7));
        if(m.near){
          m.box(sign*(15.84+width/2),.11,width,.28,2.18,2.84,plaster);
          const n=sign*s>0?8:12;
          for(const t of bays(width-.5,n))for(const a of sides){
            face(m,sign*(15.84+width/2+t)+a*1.06,.06,1.39,.44,1.38,sash);
          }
        }
      }
    });
  }
  landing(m,-2.08,-75.49,124.18,6.58,y,-1.22,ash);
  fence(m,-2.08,-78.61,124.18,y,39);
  for(const x of [-64.04,59.91])m.frame(x,0,PI/2,()=>fence(m,-75.42,0,6.57,y,3));
  for(const x of [-67.4,65.49])fence(m,x,-72.04,x<0?6.68:10.69,y,3);
}
function colonnade(m){
  const x=gymWall,y=gymDeck;
  m.box(0,-4.35,x*2,116.7,y,29.16,0xd4d3cd);
  m.rect(0,-4.35,x*2,116.7,29.16);
  // The low concrete marquee makes one continuous sheltered circuit.
  m.box(0,.22,144.3,145.55,9.64,11.19,plaster);
  m.box(0,.22,144.64,145.91,11.13,11.39,porcelain);
  if(m.near){
    m.box(0,.22,144.4,145.61,9.58,9.84,wall);
    for(const u of bays(138,21)){
      m.face([u-3.26,9.54,72.77],[u+3.26,9.54,72.77],[u+3.26,9.54,66.24],[u-3.26,9.54,66.24],light,TEX.tower,portholes);
    }
  }
  // Seven banks of timber doors lead out to the full-width entry stair.
  for(let i=-8;i<=8;i++){
    const u=i*pierPitch,w=pierPitch-1.21;
    if(abs(i)<=3){
      face(m,u,54.11,w,gymDeck,4.36,oak);
      if(m.near){
        m.box(u,54.29,w+.41,.62,7.31,7.59,bone);
        for(const t of bays(w,2)){
          m.box(u+t,54.17,.11,.19,gymDeck,7.38,0x6b3d28);
          for(const s of sides)m.box(u+t+s*.167,54.29,.067,.14,4.43,5.33,0xc4965f);
        }
      }
    }else{
      face(m,u,54.12,w-.32,3.23,4.09,sash);
      if(m.near)m.box(u,54.42,w-.62,.85,3.01,3.42,granite);
    }
    if(m.near)face(m,u,54.11,w,7.86,1.43,doors);
    // Deep I-shaped reveals in three rows of windows, separated by
    // raised horizontal lintels instead of a single printed surface.
    if(abs(i)<=6)for(const [v,h] of [[11.51,3.36],[17.23,6.73]]){
      for(const t of sides)face(m,u+t*w/4,54.11,w/2,v,h,sash);
      if(m.near){
        m.box(u,54.31,w+.35,.76,v-.13,v+.12,plaster);
        m.box(u,54.29,.22,.65,v,v+h,wall);
      }
    }
    else if(m.near){
      // Checker-pattern ends to the recessed screen.
      for(let j=0;j<8;j++)for(let k=0;k<4;k++){
        const p=u+(k-1.5)*1.27,v=11.95+j*1.83;
        face(m,p,54.13,1.24,v,1.77,null,(j+k)%2?0xa0a6a5:plaster);
      }
    }
    if(m.near){
      m.box(u,54.16,w+.61,.65,14.96,15.37,bone);
      m.box(u,54.41,w+.61,.98,24.33,24.66,wall);
    }
    if(abs(i)<=4||abs(i)>=7){
      const t=(i-.5*Math.sign(i))*pierPitch;
      if(i){
        m.box(t,68.87,1.06,1.06,y,9.65,wall);
        m.rect(t,68.87,1.06,1.06,9.65);
      }
    }
  }
  for(let i=0;i<18;i++){
    const x=(i-8.5)*pierPitch;
    graniteBlock(m,x,61.03,1.28,1.76,y,roofY(61.03)-1.3,0xd7d4cb);
    m.rect(x,61.03,1.28,1.76,36.8);
    if(m.near){
      m.box(x,61.94,1.06,.12,11.44,35.49,wall);
      m.box(x,60.1,1.53,.51,y,9.56,ash);
      m.box(x,54.31,.93,1.22,y,28.57,wall);
      m.rect(x,54.43,.93,.96,28.57);
      m.beam([x,28.56,54.1],[x,28.56,61.33],.62,bone);
    }
  }
  m.box(0,57.16,110.25,7.48,28.85,35.27,0xc4c8c8);
  m.box(0,57.71,110.51,7.39,28.64,29.18,plaster);
  for(const t of bays(17*pierPitch,17))for(const s of sides){
    const x=t+s*1.26;
    face(m,x,61.03,2.35,29.67,4.22,sash);
    if(m.near)m.box(x,61.09,2.51,.46,29.36,29.62,cream);
  }
}
function centralFrame(m){
  const sand=0xe3cea0,brass=0x886b46;
  m.box(0,61.43,18.27,2.24,16.9,28.94,sand);
  face(m,0,62.63,11.74,19.07,7.78,portraits,light,TEX.rim);
  if(m.near){
    for(const s of sides){
      m.box(s*8.41,62.59,1.02,.21,17.01,28.7,0xf0dcad);
      for(let j=0;j<6;j++){
        const y=17.22+j*1.99;
        face(m,s*8.51,62.72,1.21,y,.067,null,brass);
      }
      const x=s*2.94;
      m.box(x,62.72,5.37,.24,18.49,18.61,brass);
      for(const t of sides){
        m.box(x+s*t*2.78,62.75,.24,.31,18.86,26.93,0x846e4b);
        m.box(x+s*t*2.79,62.91,.091,.072,18.86,26.93,0xb9a273);
      }
      for(const y of [18.94,26.88]){
        m.box(x,62.76,5.87,.31,y-.11,y+.12,0x806847);
        m.box(x,62.92,5.94,.084,y-.04,y+.06,0xb9a273);
      }
    }
    for(const y of [16.91,28.8])m.box(0,62.41,18.53,.89,y,y+.15,cream);
  }
  m.box(0,65.6,58.48,.69,12.88,16.45,plaster);
  face(m,0,66.01,57.44,13.06,3.25,script);
  for(const y of [12.76,16.41])m.box(0,65.51,58.68,1.03,y,y+.18,wall);
  if(m.near)for(const x of bays(pierPitch*9,9)){
    m.box(x,63.13,.31,5.11,12.98,13.39,lead);
    m.beam([x,11.39,61.41],[x,13.18,65.34],.19,lead);
  }
}
function diagonalBrace(m,sign){
  // Braced wing widening towards the front. Draw only the exposed grid.
  const z=gymWall+1.31;
  const tri=[[11.1,11.36],[54.29,11.36],[54.29,28.67]];
  m.tri(...tri.map(([x,y])=>[x*sign,y,z]),0x4c5b5f);
  for(let i=0;i<21;i++){
    const x=14.24+i*1.94;
    if(m.near)m.box(x*sign,z+.12,.47,.44,11.3,11.57+(x-11.1)*.4,plaster);
    else face(m,x*sign,z+.12,.52,11.31,.23+(x-11.1)*.4,null,plaster);
  }
  for(let i=0;i<8;i++){
    const y=12.66+i*2.02,l=11.1+(y-11.36)*2.49;
    if(m.near)m.box(sign*(l+54.26)/2,z+.13,54.26-l,.57,y,y+.49,plaster);
    else face(m,(l+54.26)/2*sign,z+.19,54.26-l,y,.52,null,plaster);
  }
  if(m.near)for(let j=0;j<8;j++){
    const y=12.23+j*1.94,x=11.2+(y-11.36)*2.44;
    m.beam([x*sign,y,z+.36],[54.41*sign,y,z+.36],.089,grey);
  }
  const p=(x,y,d)=>[x*sign,y,z+d];
  m.face(p(7.65,11.29,2.02),p(54.63,30.42,2.02),p(54.63,27.97,2.02),p(14.72,11.29,2.02),porcelain);
  m.face(p(7.65,11.29,-1.67),p(54.63,30.42,-1.67),p(54.63,30.42,2.02),p(7.65,11.29,2.02),wall);
  m.face(p(54.63,27.97,-1.67),p(14.72,11.29,-1.67),p(14.72,11.29,2.02),p(54.63,27.97,2.02),ash);
  m.face(p(54.63,30.42,-1.67),p(54.63,30.42,2.02),p(54.63,27.97,2.02),p(54.63,27.97,-1.67),porcelain);
}

function sideSport(m,s){
  const x=-s,z=gymWall,centre=x*valley;
  for(const [lo,hi] of [[-62.7,valley],[valley,54]]){
    m.face([x*lo,28.7,z],[x*hi,28.7,z],[x*hi,roofY(hi)-1.51,z],[x*lo,roofY(lo)-1.51,z],wall);
  }
  // Vertical flutes split narrow three-storey openings.
  for(const [lo,hi,n] of [[-62.7,valley-10.37,11],[valley+10.37,54,15]]){
    const pitch=(hi-lo)/n;
    for(let i=0;i<n;i++){
      const v=lo+(i+.5)*pitch,u=v*x;
      face(m,u,z+.11,pitch-.09,11.41,roofY(v)-13.38,null,i%2?bone:plaster);
      const levels=[11.55,18.14,24.86];
      for(let j=0;j<levels.length;j++){
        const y=levels[j];
        if(v>10 && y+1.71<12+(v-10)*.42)continue;
        face(m,u,z+.19,1.54,y,2.64,sash);
        if(m.near){
          m.box(u,z+.29,1.81,.41,y-.09,y+.13,bone);
          m.box(u-x*pitch/2,z+.11,.21,.45,y-.16,y+3.38,wall);
        }
      }
      if(m.near&&v>39)face(m,u,z+.19,1.54,30.93,2.29,sash);
    }
  }
  const w=20.73;
  if(m.near)for(let j=0;j<5;j++){
    const h=11.4+j*3.55;
    for(let k=0;k<7;k++){
      const a=centre+(k-3)*w/7;
      face(m,a,z+.12,w/7-.11,h,3.45,null,(k+j)%2?plaster:bone);
      m.box(a,z+.18,.15,.23,h+.12,h+3.24,rail);
    }
  }
  face(m,centre,z+.42,10.64,15.1,9.57,medal);
  if(m.near){
    const rim=t=>[centre+4.61*cos(t),19.9+4.65*sin(t),z+.49];
    for(let i=0;i<30;i++)m.beam(rim(i*TAU/30),rim((i+1)*TAU/30),.18,bronze);
    for(const a of sides)m.box(centre+10.31*a,z+.21,.47,.91,11.38,29.17,bone);
  }
  diagonalBrace(m,x);
  for(let i=0;i<18;i++){
    const t=x*((i-8.5)*6.4-4.4);
    face(m,t,z+.09,4.97,3.14,4.23,abs(t-centre)<9.5?doors:sash);
    if(m.near){
      m.box(t,z+.41,5.24,1.15,7.39,7.73,wall);
      face(m,t,z+.11,4.74,7.85,1.37,doors);
    }
  }
  for(const u of bays(135.4,20)){
    const v=x*u;
    m.box(v,66.76,.92,1.01,3.01,9.65,plaster);
    m.rect(v,66.76,.92,1.01,9.65);
    if(m.near){
      m.box(v,66.76,1.26,1.35,3.01,3.38,ash);
      m.box(v,66.76,1.21,1.28,9.32,9.67,bone);
      m.face([v-2.4,9.53,65.38],[v+2.4,9.53,65.38],[v+2.4,9.53,60.58],[v-2.4,9.53,60.58],
        light,TEX.tower,portholes);
    }
  }
}
function gymBack(m){
  m.box(0,62.2,113.43,1.19,28.42,roofY(-62.7)-1.51,bone);
  for(let j=0;j<19;j++){
    const x=(j-9)*5.91;
    face(m,x,62.79,4.65,3.11,4.02,j%3?sash:oak);
    for(const y of [12.82,19,25.42]){
      face(m,x,62.86,3.07,y,3.2,sash);
      if(m.near)m.box(x,62.9,3.34,.45,y-.11,y+.14,bone);
    }
    const u=x-2.96;
    m.box(u,63.16,.87,1.01,3.01,33.26,bone);
    m.rect(u,63.16,.87,1.01,33.26);
  }
  m.box(56.17,63.16,.87,1.01,3.01,33.26,bone);
  m.rect(56.17,63.16,.87,1.01,33.26);
  for(const u of bays(132,15)){
    m.box(u,69.2,1.03,1.07,3.01,9.7,plaster);
    m.rect(u,69.2,1.03,1.07,9.7);
  }
}
function foldRoof(m){
  const width=roofSpan;
  // Two inclined planes share a valley. Soffit panels and the end
  // returns follow the incline including under the cantilever.
  for(const end of [-77.66,77.55]){
    const a=valley,b=end,s=Math.sign(end);
    const p=(x,z,dy)=>[x,roofY(z)+dy,z];
    const plane=(x1,x2,lo,hi,y,c)=>m.face(p(x1,lo,y),p(x2,lo,y),p(x2,hi,y),p(x1,hi,y),c);
    plane(-width,width,a,b,0,ash);
    plane(-width,width,a,b,-1.57,wall);
    for(const [h,t,c,over] of [[-1.57,-.29,plaster,0],[-.29,.02,porcelain,.18]]){
      const w=width+over,r=b+s*over;
      for(const x of sides)m.face(p(x*w,a,h),p(x*w,b,h),p(x*w,b,t),p(x*w,a,t),c);
      m.face(p(-w,r,h),p(w,r,h),p(w,r,t),p(-w,r,t),c);
    }
    if(!m.near)continue;
    for(const t of sides){
      for(let i=b>0?0:1;i<(b>0?15:11);i++){
        const q=a+6.08*i*s;
        m.beam(p(t*56.78,q,-1.62),p(t*width,q,-1.62),.112,lead);
      }
    }
    for(let i=0;i<18;i++){
      const x=pierPitch*(i-8.5);
      const u=p(x,a,.09),v=p(x,b,.09);
      m.beam(u,v,.27,grey);
      const start=b>0?60.92:-62.55;
      m.beam(p(x,start,-1.62),p(x,b,-1.62),.17,lead);
      for(const dx of [-1.99,1.99])m.beam(p(x+dx,start,-1.61),p(x+dx,b,-1.61),.082,grey);
    }
    for(let j=1;j<15;j++){
      const z=a+(b-a)*j/15;
      m.beam(p(-width,z,.023),p(width,z,.023),.098,wall);
    }
  }
}
function gymPlaza(m){
  if(!m.near)return;
  // Keep the centre drive and the cross street unobstructed.
  pave(m,0,105.64,145.31,51.52,.061,ash,4.12);
  for(const s of sides){
    for(const z of [86.71,113.5,128.38])post(m,s*68.46,z,6.91);
    for(const x of [14.57,20.86,33.06])barrier(m,s*x,98.22,5.91);
    for(const x of [37.75,49.91])barrier(m,s*x,121.71,5.64);
    hedge(m,s*60.79,77.41,17.97,1.21,.91);
    for(const x of [42.33,46.27,50.21]){
      crown(m,s*x,77.36,1.63,1.94,.02,0x456339);
      m.rect(s*x,77.36,1.72,1.86,1.79);
    }
    for(const z of [63.1,80,95.42,106.77,122.01]){
      tree(m,s*90.26,z,7.94+.84*sin(z));
    }
  }
}
export function pyArena(m){
  podium(m);
  colonnade(m);
  centralFrame(m);
  for(const s of sides)m.frame(0,0,-s*PI/2,()=>sideSport(m,s));
  m.frame(0,0,PI,()=>gymBack(m));
  foldRoof(m);
  gymPlaza(m);
}

// The circus on Kwangbok Street. The main drum, both wings and the
// service volumes use separate mapped corners. Keep the entrance, the
// projecting side porches and the join to the two rear halls distinct.
// A multi-view projection fit places the mapped boundary on the eaves.
// The glazed drums sit about 9 m and 3 m behind those edges respectively.
function hexagon(x,z,w,d){
  return [[x-w,z+d],[x+w,z+d],[x+2*w,z],[x+w,z-d],[x-w,z-d],[x-2*w,z]];
}
const centreHall=hexagon(-13.98,11.24,24.38,42);
const westHall=hexagon(-74.51,45.26,14.3,24.64);
const eastHall=hexagon(46.55,45.26,14.3,24.64);
const backHall=[[-60.2,-51.5],[30.2,-51.1],[40.4,-73.5],[27.1,-92.5],[-59.7,-92.5],[-72.6,-71]];
const endHall=[[-25.1,-99.93],[-4.24,-99.93],[5.7,-117.2],[-4.8,-134.8],[-25.3,-134.9],[-35.2,-117.4]];
const celadon=0x81b5aa,verdigris=0x498f85,patina=0xafd0bb,slate=0x274552;
const poster=j=>patch(1+j*27,226,25,27);
function polygonCentre(p){
  return p.reduce(([u,v],[x,z])=>[u+x/p.length,v+z/p.length],[0,0]);
}
function fillPolygon(m,p,y,c){
  const origin=at(polygonCentre(p),y);
  for(let j=0;j<p.length;j++)m.tri(at(p[j],y),at(p[(j+1)%p.length],y),origin,c);
}
function joinWalls(m,p,y,t,c,texture=0,dx=2.66,dy=1.65){
  for(let j=0;j<p.length;j++){
    const u=p[j],v=p[(j+1)%p.length];
    const d=hypot(u[0]-v[0],u[1]-v[1]);
    m.wall(at(u,y),at(v,y),at(u,t),at(v,t),c,m.near?texture:0,d/dx,(t-y)/dy);
  }
}
function panes(m,w,z,y,h,n,c,detail){
  for(let i=0;i<n;i++){
    const d=w/n,x=(i-(n-1)*.5)*d;
    face(m,x,z,d,y,h,mirror,i%3?c:tint(c,1.09));
    if(detail&&m.near)for(let j=0;j<3;j++){
      m.box(x+d*(j/3-.49),z+.034,.117,.126,y,y+h,slate);
    }
  }
  if(detail&&m.near)for(let j=1;j<4;j++){
    const v=y+j*h/4;
    m.box(0,z+.061,w,.15,v-.05,v+.059,slate);
  }
}
function circusWalls(m,p,main){
  const h=main?8.44:.74,t=main?20.18:4.92;
  m.block(p,t);
  joinWalls(m,p,-1.93,h,main?0xd6d3cc:ash,TEX.stone,1.63,.86);
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length];
    segment(m,a,b,w=>{
      panes(m,w,0,h,t-h,main?6:4,i%3?0xd2dae1:0xe8ecf3,main?i!==3:i<2||i===5);
      if(!m.near)return;
      m.box(0,.072,w,.28,h-.17,h+.08,plaster);
      m.box(0,.058,w,.31,t-.11,t+.18,porcelain);
      if(main&&i){
        for(const u of bays(w*.79,5)){
          face(m,u,.07,3.39,2.07,4.2,mirror,0xa3b1b8);
          m.box(u,.16,3.67,.4,1.89,2.11,wall);
        }
      }
    });
    if(m.near)m.beam(at(a,h-.14),at(a,t+.18),main?.87:.73,plaster,6);
  }
}
function eaves(m,p,main){
  const origin=polygonCentre(p);
  const point=(i,k,y)=>at(mix(origin,p[i],k),y);
  const e=main?1.211:1.112;
  const soffit=main?20.18:4.92,top=main?24.29:7.07;
  const lintel=main?27.53:11.11,peak=main?40.42:20.08;
  const rim=main?.745:.592;
  function strip(k1,y1,k2,y2,c,uv=null,n=1){
    for(let i=0;i<6;i++){
      const a=point(i,k1,y1),b=point((i+1)%6,k1,y1),d=point(i,k2,y2),f=point((i+1)%6,k2,y2);
      for(let j=0;j<n;j++){
        const u=j/n,v=(j+1)/n;
        m.face(mix(a,b,u),mix(a,b,v),mix(d,f,v),mix(d,f,u),c,uv?TEX.tower:0,uv||undefined);
      }
    }
  }
  // Angular soffits, a ribbon of blue glass and a rolled white lip.
  strip(1,soffit,e,top,0xb7b9ba,m.near?portholes:null,m.near?(main?7:4):1);
  strip(e,top,e,top+.99,porcelain);
  strip(e,top+.99,e-.019,top+1.07,ash);
  strip(e-.019,top+1.07,e-.019,lintel,0xd1d6de,mirror,main?6:3);
  strip(e-.019,lintel,e+.014,lintel+.17,grey);
  strip(e+.014,lintel+.17,e+.014,lintel+.73,plaster);
  strip(e+.014,lintel+.73,e+.017,lintel+1.04,verdigris);
  // Broad tiled, slightly swept slopes. A raised crest turns up at
  // each corner, above the narrower ring of pierced roof vents.
  const slope=lintel+1.04;
  const breakY=slope+(peak-slope)*.29,breakK=e*.677+rim*.323;
  strip(e+.017,slope,breakK,breakY,0xeaf8e9,glazedTile,main?6:3);
  strip(breakK,breakY,rim+.035,peak-.61,light,glazedTile,main?5:3);
  strip(rim+.035,peak-.61,rim,peak-.58,verdigris);
  strip(rim,peak-.58,rim,peak+.14,teal);
  strip(rim,peak+.14,rim+.01,peak+.15,verdigris);
  strip(rim+.01,peak+.15,rim+.015,peak+.66,celadon);
  const cap=seq(6,i=>mix(origin,p[i],rim+.015));
  fillPolygon(m,cap,peak+.66,0x82ab9c);
  for(let i=0;i<6;i++){
    const next=(i+1)%6,root=point(i,e+.017,slope),elbow=point(i,breakK,breakY);
    const head=point(i,rim+.035,peak-.61),fin=point(i,rim+.043,peak+(main?1.46:1.27));
    m.beam(root,elbow,main?.68:.48,celadon);
    m.beam(elbow,head,main?.67:.49,patina);
    m.beam(head,fin,main?.61:.43,verdigris);
    m.beam(fin,point(i,rim-.069,peak+.58),main?.57:.43,celadon);
    if(!m.near)continue;
    m.beam(point(i,1,soffit),point(i,e,top),main?.78:.65,porcelain);
    m.beam(point(i,e-.019,top+.8),point(i,e-.019,lintel+.39),.43,cream);
    const a=point(i,rim+.007,peak-.62),b=point(next,rim+.007,peak-.62);
    const n=main?24:12;
    for(let j=0;j<n;j++){
      const v=mix(a,b,(j+.5)/n);
      m.beam(v,up(v,.78),.22,patina);
    }
    for(const [k,h,c] of [[e+.019,slope-.28,verdigris],[breakK,breakY,patina],[rim+.017,peak+.66,verdigris]]){
      m.beam(point(i,k,h),point(next,k,h),.22,c);
    }
    // Slender deep reveals beneath each edge keep the soffit faceted.
    for(let j=1;j<(main?7:4);j++){
      const u=j/(main?7:4);
      m.beam(mix(point(i,1,soffit),point(next,1,soffit),u),
        mix(point(i,e,top),point(next,e,top),u),.112,grey);
    }
  }
}
function glassDoors(m,x,z,w,y,h,n){
  face(m,x,z,w,y,h,doors,0xb7beb5);
  if(!m.near)return;
  for(let j=0;j<=n;j++){
    const u=x+w*(j/n-.5);
    m.box(u,z+.06,.13,.19,y,y+h,0xa0875d);
    if(j%2)for(const s of sides){
      m.box(u+s*.17,z+.17,.077,.19,y+1.01,y+1.81,0xd7af70);
    }
  }
  m.box(x,z+.09,w,.18,y+h*.74,y+h*.74+.11,0xb89f72);
  m.box(x,z+.21,w+.41,.55,y+h,y+h+.24,grey);
}
function frontHall(m){
  const y=.84;
  landing(m,-13.98,56.85,48.77,7.27,y);
  stair(m,-13.98,60.485,48.77,2.02,y,.04,5);
  m.frame(-13.98,53.24,0,()=>{
    m.box(0,2.98,27.25,6.52,5.46,6.74,plaster);
    m.box(0,3.11,27.73,6.69,6.69,6.99,teal);
    m.box(0,3.15,27.53,6.81,5.57,5.88,wall);
    face(m,0,.37,19.77,10.61,8.31,panel);
    for(const s of sides){
      for(const v of [2.85,7.86,11.96]){
        const u=s*v;
        m.box(u,4.37,.71,.88,y,5.53,plaster);
        m.rect(u,4.37,.71,.88,5.53);
        if(m.near){
          m.box(u,4.37,.87,1.08,y,y+.28,ash);
          m.box(u,4.37,.88,1.09,5.35,5.57,cream);
        }
      }
      glassDoors(m,s*5.33,.19,4.2,y,3.84,4);
      if(m.near){
        m.box(s*10.17,.33,3.73,.87,y+.19,5.28,bone);
        face(m,s*10.17,.82,3.21,y+.52,3.61,poster(s<0?0:1));
        m.box(s*10.17,.53,3.93,1.21,5.14,5.39,wall);
        m.rect(s*10.17,.5,3.73,.81,5.28);
        const planter=s*16.69;
        m.box(planter,2.33,4.27,1.77,y,y+.34,grey);
        m.box(planter,2.33,4.51,1.97,y+.31,y+.49,bone);
        hedge(m,planter,2.33,4.06,1.46,.62,y+.45);
      }
    }
    glassDoors(m,0,.19,5.04,y,3.84,4);
    if(!m.near)return;
    // Gold arcs and rosettes over the painted glass medallion.
    const curve=(c,w,...p)=>{
      for(let i=1;i<p.length;i++)m.beam([...p[i-1],.51],[...p[i],.51],w,c,5);
    };
    for(const s of sides){
      const point=(a,r)=>[s*(6.11+r*.83*cos(a)),14.71+r*.87*sin(a)];
      curve(0xc3b085,.131,...seq(16,j=>point(-2.43+j*.324,3.75)));
      curve(0xccae80,.12,...seq(12,j=>point(-2.22+j*.326,2.84)));
      for(let j=0;j<6;j++){
        const a=-1.41+j*.55;
        curve(0xe3c189,.18,point(a-.11,3.13),point(a,3.68),point(a+.11,3.06));
      }
    }
    for(const x of [-8.82,0,8.82]){
      m.face([x-2.57,5.42,5.79],[x+2.57,5.42,5.79],[x+2.57,5.42,.64],[x-2.57,5.42,.64],
        light,TEX.tower,portholes);
    }
  });
}
function sideHall(m,s){
  const wing=s<0?westHall:eastHall;
  // The short links close the gaps between the recessed walls beneath
  // the overlapping eaves. Public side entrances face diagonally out.
  const p=s<0?[centreHall[5],centreHall[0]]:[centreHall[2],centreHall[1]];
  const q=s<0?[wing[3],wing[2]]:[wing[4],wing[5]];
  const link=[mix(p[0],p[1],.216),mix(p[0],p[1],.816),q[1],q[0]];
  joinWalls(m,link,-1.67,8.45,bone,TEX.stone);
  fillPolygon(m,link,8.45,verdigris);
  m.block(link,8.45);
  const a=s<0?wing[5]:wing[1],b=s<0?wing[0]:wing[2];
  segment(m,a,b,()=>{
    const y=.62,w=17.45;
    landing(m,0,4.52,w,9.24,y,-.87,ash);
    stair(m,0,9.14,w,1.34,y,.05,4);
    m.box(0,5.07,w+.53,10.52,4.17,5.04,plaster);
    m.box(0,5.02,w+.77,10.71,5.01,5.27,bone);
    for(const sign of sides){
      const x=sign*(w/2-.81);
      cladding(m,x,4.53,1.47,9.21,y,4.24,plaster);
      m.rect(x,4.53,1.47,9.21,4.27);
      face(m,x,9.19,1.19,y+.49,2.69,poster(s<0?2:3));
      glassDoors(m,sign*3.44,.31,5.84,y,3.11,6);
      if(m.near){
        m.box(sign*6.87,7.54,.64,.76,y,4.23,plaster);
        m.rect(sign*6.87,7.54,.64,.76,4.23);
      }
    }
    if(m.near)m.face([-2.99,4.12,8.36],[2.99,4.12,8.36],[2.99,4.12,2.38],[-2.99,4.12,2.38],light,TEX.tower,portholes);
  });
}
function serviceHall(m,p,y,t,colour){
  const centre=polygonCentre(p),rim=p.map(v=>mix(centre,v,1.032));
  m.block(p,t);
  joinWalls(m,p,-2.31,y,quarry,TEX.stone);
  joinWalls(m,p,y,t,colour,TEX.panel);
  joinWalls(m,rim,t-.23,t+.56,plaster);
  fillPolygon(m,rim,t-.23,lead);
  fillPolygon(m,rim,t+.56,ash);
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length];
    segment(m,a,b,w=>{
      const n=Math.max(2,Math.round(w/5.17));
      for(const u of bays(w-.61,n)){
        face(m,u,.081,2.59,t-4.39,2.77,sash);
        if(!m.near)continue;
        m.box(u,.12,2.81,.36,t-4.49,t-4.29,wall);
        if(t>12)face(m,u,.084,2.59,3.58,3.31,sash);
      }
    });
  }
  if(m.near){
    const vent=p.map(q=>mix(centre,q,.51));
    joinWalls(m,vent,t+.47,t+2.19,0x84a49c,TEX.panel);
    fillPolygon(m,vent,t+2.19,verdigris);
    for(let j=0;j<p.length;j++)m.beam(at(vent[j],t+2.15),at(vent[(j+1)%p.length],t+2.15),.31,patina);
  }
}
function rearCircus(m){
  for(const [x,z,w,d,h] of [[-17.18,-41.06,40.82,21.15,12.28],[-17.43,-97.09,39.17,10.02,9.32]]){
    m.box(x,z,w,d,-1.14,h,wall,TEX.office,4.11,3.98);
    m.rect(x,z,w,d,h);
    m.box(x,z,w+.44,d+.48,h-.05,h+.52,plaster);
  }
  serviceHall(m,backHall,1.08,14.26,wall);
  serviceHall(m,endHall,1.17,10.61,granite);
}
function circusLight(m,x,z){
  if(!m.near)return;
  m.rect(x,z,.41,.41,10);
  m.disc(x,z,.23,-.39,.78,ash,7);
  m.ring(x,z,.13,.13,.76,.083,.083,9.87,rail,7,null);
  for(const s of sides){
    const y=s>0?9.91:9.36;
    m.beam([x,y-1.52,z],[x+s*.59,y-.56,z],.12,plaster);
    m.beam([x+s*.59,y-.56,z],[x+s*1.84,y,z],.12,plaster);
    m.box(x+s*1.84,z,.64,.29,y-.09,y+.16,dark);
    face(m,x+s*1.84,z+.164,.58,y-.11,.14,lamp);
  }
}
function circusSquare(m){
  if(!m.near)return;
  pave(m,-14,82.15,155.81,21.71,.057,0xa9a79e,4.4);
  for(const s of sides){
    const x=-14+s*47.43;
    m.box(x,116.08,41.73,22.84,-.38,.11,grass);
    for(const k of [-1,1]){
      const u=x+k*13.9;
      circusLight(m,u,111.33);
      for(const sign of sides){
        const a=u+sign*3.41;
        m.ring(a,110.87,.51,.51,.08,.93,.93,1.08,plaster,10);
        m.rect(a,110.87,1.34,1.34,1.87);
        crown(m,a,110.87,1.37,.95,1.07,0x4e6d3c);
      }
    }
    hedge(m,x,115.45,25.42,1.37,.69,.1);
    for(const j of [-1,0,1]){
      const a=x+j*8.17;
      m.disc(a,119.27,.18,.04,1.56,0x624b3b,7);
      crown(m,a,119.27,2.11,1.32,1.39,0x58743e);
      crown(m,a+.44,119.27,1.27,.89,2.52,0x678248);
      m.rect(a,119.27,1.71,1.71,2.97);
    }
    for(const v of [24.31,37.16,50.01])barrier(m,-14+s*v,126.17,11.43);
    for(const u of [33.34,66.68])post(m,-14+s*u,87.82,4.84);
  }
}
export function circus(m){
  for(const p of [centreHall,westHall,eastHall]){
    circusWalls(m,p,p===centreHall);
    eaves(m,p,p===centreHall);
  }
  frontHall(m);
  for(const s of sides)sideHall(m,s);
  rearCircus(m);
  circusSquare(m);
}
