// Bipa's low sea crossing and hotel, then the square in Chongjin.
// All artwork in this pack's station cell is drawn for the game.
import { PI, DEG, sin, cos, abs, min, max, hypot, round, mix, tint, TEX } from './model-kit.mjs';

function patch(x,y,w,h) {
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const masonry=patch(2,177,96,76), pavers=patch(103,176,95,77);
const white=0xf1e9d9, stone=0xb1a89b, gold=0xc59853, teal=0x42717a;
const sides=[-1,1];

function panel(m,x,z,w,y,t,uv,color=0xffffff) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],color,TEX.station,uv);
}

function paved(m,x,z,w,d,y,c=0xffffff) {
  const nx=max(1,round(w/8)), nz=max(1,round(d/8));
  const p=(i,j)=>[x+w*(i/nx-.5),y,z+d*(j/nz-.5)];
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
    m.face(p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j),c,TEX.station,pavers);
}

function ellipse(x,z,rx,rz,n) {
  return Array.from({length:n},(_,i)=>[x+rx*cos(2*PI*i/n),z+rz*sin(2*PI*i/n)]);
}

// Miter a continuous road through survey vertices. Intermediate points
// break up the approaches without introducing a second centre line.
function route(line,segment) {
  const dirs=line.slice(1).map(([x,z],i)=>{
    const [a,b]=line[i], h=hypot(x-a,z-b);
    return [(b-z)/h,(x-a)/h];
  });
  const joint=line.map((_,i)=>{
    const [u,v]=dirs[i-1]||dirs[0], [x,z]=dirs[i]||dirs[i-1], k=1+u*x+v*z;
    return [(x+u)/k,(z+v)/k];
  });
  for(let i=0;i<dirs.length;i++) {
    const [x,z]=line[i], [a,b]=line[i+1], len=hypot(a-x,b-z);
    const side=(j,w,h)=>[line[j][0]+joint[j][0]*w,h,line[j][1]+joint[j][1]*w];
    const p=(w,h,t)=>mix(side(i,w,h),side(i+1,w,h),t);
    segment(i,p,len,[(x+a)*.5,(z+b)*.5,Math.atan2(b-z,a-x)]);
  }
}

// Small intertidal stacks have a dark wet band at the base and a broken,
// uneven crown. The birds and seals are static, based on coastal photos.
function stack(m,x,z,r,h,phase) {
  const n=m.near?8:5, cols=[0x58534d,0x4e4c49,0x625e56,0x675f57];
  const sea=-2.44;
  const ring=(j,k,v,rough)=>{
    const a=2*PI*j/n+phase, f=k*r*(1+.18*sin(3*a+phase)+.1*cos(5*a));
    return [x+f*cos(a)+.16*v*r,sea+h*(v+rough*sin(3*a+2*phase)),z+.73*f*sin(a)-.08*v*r];
  };
  for(let j=0;j<n;j++) {
    const c=cols[j%4], a=ring(j,.61,.77,.16), b=ring(j+1,.61,.77,.16);
    const u=ring(j,1,.09,.03), v=ring(j+1,1,.09,.03);
    if(m.near) {
      m.face(u,v,ring(j+1,1.08,-.34,0),ring(j,1.08,-.34,0),0x313c3d);
      m.tri(u,v,a,c);
      m.tri(a,v,b,tint(c,.87));
      const edge=ring(j,1.07,.035,.018);
      if(j%3)m.tri(edge,ring(j+1,1.12,.026,0),ring(j,1.32,.019,0),0xbed3c7);
    } else m.face(ring(j,1,-.12,0),ring(j+1,1,-.12,0),b,a,c);
    m.tri(a,b,[x+.21*r,sea+h,z-.14*r],tint(c,j%3?1.17:1.39));
  }
}

function seaLife(m) {
  for(const [u,v,k] of [[272,-42,1],[85,29,.78],[241,-38,.43],[115,33,.37]]) {
    for(let i=0;i<(m.near?8:3);i++) {
      const x=u+k*i*2.22, z=v+k*3*sin(i*4), h=k*(i===1?2.1:1.17+.7*sin(i*5));
      const r=k*(4.6-i*.36);
      stack(m,x,z,r,h,.47*i+.38*k);
      if(m.near&&i<4&&k>.5) {
        for(const j of sides)m.frame(x+r*(.17+.15*j),z-.08*r,4*i+.6*j,()=>{
          const y=h*(.85+.04*j)-2.44;
          m.beam([0,y-.13,0],[0,y+.15,0],.05,0x574637);
          m.ring(0,0,.16,.09,y+.1,.08,.07,y+.25,0xcac9bc,5);
          m.disc(.1,0,.068,y+.21,y+.33,white,5);
          m.tri([.14,y+.31,0],[.14,y+.25,0],[.26,y+.27,0],0xc3a05e);
          m.tri([-.25,y+.22,0],[.02,y+.23,.08],[-.04,y+.23,-.08],0x515d60);
        });
      }
    }
  }
  if(!m.near)return;
  for(const [x,z,a] of [[119,-37,.73],[123,-38,1.16],[128,-39,-.9],[185,.4,2.1],[187,-1.2,2.8]]) {
    m.frame(x,z,a,()=>{
      for(const r of [.44,.74])for(let i=0;i<10;i++) {
        const p=(i,r)=>[r*cos(.54*i),-2.38,r*.75*sin(.54*i)];
        m.face(p(i,r),p(i+1,r),p(i+1,r+.04),p(i,r+.04),0xb2cdc8);
      }
      m.ring(0,0,.38,.18,-2.5,.18,.13,-2.33,0x4d5555,7);
      m.ring(.18,0,.17,.14,-2.37,.14,.14,-2.16,0x626662,8);
      m.ring(.16,0,.15,.15,-2.17,.08,.09,-2.09,0x747873,8);
      m.ring(.31,0,.12,.11,-2.28,.09,.08,-2.19,0xb8b5a8,6);
      m.disc(.39,0,.043,-2.23,-2.18,0x342f30,5);
      for(const s of sides)m.disc(.275,s*.105,.03,-2.19,-2.14,0x21272d,5);
    });
  }
}


// w98323510 runs from (49.22, -7.49) to (258.78, -7.69).
// The regular road layer stops short of both banks. Keep this span above
// the sea mesh and overlap the walking rectangles along the miters.
export function bipaBridge(m) {
  const line=[[-147.4,30.75],[-107.25,23],[-38.24,5.73],[-9.4,1.37],
    [49.22,-7.49],[114.72,-22.43],[154.65,-24.77],[258.78,-7.69],[297,-5.28],[319.7,-3.85]];
  const deck=0x868682, edge=0xd4cdbd, walk=0xbcb7ab;
  route(line,(i,p,len,frame)=>{
    const open=i===5, rail=i>=3&&i<=7;
    const strip=(a,b,c,d,color)=>m.face(p(a,b,0),p(a,b,1),p(c,d,1),p(c,d,0),color);
    strip(3.08,0,-3.08,0,deck);
    m.frame(...frame,()=>{
      m.tread(0,0,len+1.24,10.44,0);
      for(const s of sides) {
        m.tread(0,s*4.2,len+1.18,2.28,.08);
        if(rail)m.rect(0,s*5.13,len+.28,.3,1.17);
      }
      if(!open)return;
      // A low channel under the straight reach. Keep both abutments
      // behind the cladding so no water plane breaks the road surface.
      m.box(0,0,len+1.5,10.19,-.69,-.08,0x918f86);
      for(const x of [-len/2,-len/6,len/6,len/2]) {
        m.box(x,0,1.44,10.02,-2.95,-.68,0x8c8b83);
        if(!m.near)continue;
        m.box(x,0,1.62,10.44,-2.6,-2.17,0x565e5b);
        m.box(x,0,2.42,10.53,-.96,-.63,0xb6b19f);
        for(const s of sides)m.ring(x,s*4.84,.72,.98,-2.53,.72,.82,-.9,0x999789,8);
      }
    });
    for(const s of sides) {
      strip(s*3.08,0,s*3.08,.08,stone);
      strip(s*5.34,.08,s*3.08,.08,walk);
      strip(s*5.34,.08,s*5.34,-.27,edge);
      if(!open) {
        const n=m.near?round(len/5):1;
        for(let j=0;j<n;j++) {
          const a=j/n,b=(j+1)/n;
          const foot=rail?6.62:5.82;
          m.face(p(s*foot,-3.12,a),p(s*foot,-3.12,b),p(s*5.28,-.26,b),p(s*5.28,-.26,a),
            m.near?0xbdb8ac:0x827e76,m.near?TEX.station:0,masonry);
        }
      }
      if(m.near) {
        strip(s*2.84,.019,s*2.93,.019,0xd2cfc0);
        strip(s*3.08,.094,s*3.34,.094,0xe3dece);
        const n=round(len/3.75);
        for(let j=0;j<n;j++) {
          const v=j/n,w=v+.036/n;
          m.face(p(s*3.34,.1,v),p(s*5.16,.1,v),p(s*5.16,.1,w),p(s*3.34,.1,w),0x928f85);
        }
      }
      if(!rail)continue;
      const band=(h,w,c)=>m.beam(p(s*5.13,h,0),p(s*5.13,h,1),w,c);
      band(1.17,.112,0xe4e3d7);
      if(m.near) {
        strip(s*4.92,.082,s*4.92,.24,edge);
        strip(s*4.92,.24,s*5.32,.24,white);
        strip(s*5.32,.24,s*5.32,.075,edge);
        band(.44,.076,teal);
        band(.79,.076,teal);
      }
      const n=round(len/(m.near?3.86:11));
      for(let j=0;j<n+(i===7?1:0);j++) {
        const [x,,z]=p(s*5.13,0,j/n);
        const pillar=i===3&&j===0||i===7&&j===n||j===0&&i!==5&&i!==6;
        if(pillar) {
          m.box(x,z,.62,.62,.07,1.6,0xc7c1b1);
          m.rect(x,z,.62,.62,1.64);
          if(!m.near)continue;
          m.box(x,z,.76,.76,1.55,1.69,white);
          m.box(x,z,.68,.68,.08,.46,teal);
          m.box(x,z,.64,.64,1.19,1.38,teal);
          m.ring(x,z,.44,.44,1.68,.22,.22,1.84,0xbab8aa,4,white,PI/4);
        } else {
          m.box(x,z,.18,.18,.16,1.19,0xe4e3d7);
          if(m.near) {
            m.box(x,z,.26,.26,.19,.45,teal);
            if(j%3===1)m.box(x,z,.203,.203,.91,1.02,0xd79046);
          }
        }
      }
    }
    if(!m.near)return;
    const n=round(len/8);
    for(let j=0;j<n;j++) {
      const v=(j+.24)/n, w=(j+.67)/n;
      m.face(p(.06,.014,v),p(.06,.014,w),p(-.06,.014,w),p(-.06,.014,v),0xceb685);
    }
    if(rail) {
      m.face(p(3.06,.017,0),p(3.06,.017,.13/len),p(-3.06,.017,.13/len),p(-3.06,.017,0),0x5f6460);
      if(i!==5)for(const s of sides)for(let j=0;j<round(len/23);j++) {
        const t=(j+.5+.14*sin(i+7*s*j))/round(len/23);
        for(const k of [-1,0,1]) {
          const [x,,z]=p(s*(6.72+.74*sin(j*13+3*k+i)),0,t+2.13*k/len);
          stack(m,x,z,1.67+.54*sin(x),.82+.51*cos(x),x*.63);
        }
      }
    }
  });
  seaLife(m);
}


const rose=0xca8f7e, clay=0xb77867, peach=0xd5a38e, cream=0xf2e5ce,
  limestone=0xd1bfa9, cocoa=0x8a6050, bronze=0x715748, slate=0x374548;
const blinds=patch(163,129,92,43), lobby=patch(203,176,51,76), hotelName=patch(2,130,156,41);

// Half-round moulding and recessed tympanum on a wall facing local +Z.
// The two small high openings have no backing and a real soffit.
function arch(m,x,z,y,rx,ry,trim,fill,c,n=12) {
  const p=(i,r,w)=>[x+(rx+r)*cos(i*PI/n),y+(ry+r)*sin(i*PI/n),z+w];
  for(let i=0;i<n;i++) {
    if(fill!=null)m.tri([x,y,z],p(i,0,0),p(i+1,0,0),fill);
    m.face(p(i,0,.13),p(i,trim,.13),p(i+1,trim,.13),p(i+1,0,.13),c);
    if(!m.near)continue;
    for(const t of [0,trim])m.face(p(i,t,.13),p(i+1,t,.13),p(i+1,t,-.04),p(i,t,-.04),tint(c,.84));
  }
}

function crown(m,x,z,w,y,h,d,c) {
  const a=[x-w/2,y,z],b=[x+w/2,y,z],top=[x,y+h,z];
  const rear=([u,v,q])=>[u,v,q-d];
  m.tri(a,b,top,c);
  m.tri(rear(a),rear(top),rear(b),c);
  for(const p of [a,b])m.face(p,top,rear(top),rear(p),tint(c,.87));
}

function tower(m) {
  const z=-11.93, d=20.86, front=z+d/2, back=z-d/2, bay=4.49;
  m.box(0,z,72,d,9.68,22.36,0xe4d9c8);
  m.box(0,z,18.14,d+.42,9.65,28.06,rose);
  m.box(0,z,18.66,d+.83,27.92,28.4,peach);
  crown(m,0,front+.52,10.62,28.34,1.66,d+1.04,rose);
  m.disc(0,z,.085,29.84,34.42,bronze,6);
  for(const s of sides) {
    m.box(s*33.56,z,5.02,d+.38,9.64,25.32,rose);
    m.box(s*33.56,z,5.45,d+.73,25.17,25.68,peach);
    const x=s*3.5*bay, r=1.42;
    for(const [a,b] of [[8.97,abs(x)-r],[abs(x)+r,31.13]])
      m.box(s*(a+b)/2,z,b-a,d,22.29,24.51,0xddd1be);
    m.box(s*20.06,z,22.35,d+.45,24.48,24.82,limestone);
    const n=m.near?10:5;
    const arc=(i,z)=>[x+r*cos(PI*i/n),22.49+1.55*sin(PI*i/n),z];
    for(let i=0;i<n;i++) {
      const a=arc(i,front),b=arc(i+1,front),u=arc(i,back),v=arc(i+1,back);
      m.face(a,b,v,u,0x9a8b7d);
      for(const [p,q] of [[a,b],[v,u]])m.face(p,q,[q[0],24.51,q[2]],[p[0],24.51,p[2]],limestone);
    }
  }
  for(const s of sides)m.frame(0,s>0?front:back,s>0?0:PI,()=>{
    for(const sign of sides) {
      const archX=sign*3.5*bay;
      arch(m,archX,.025,22.49,1.42,1.55,.24,null,white,m.near?10:5);
      for(let i=0;i<8;i++) {
        const x=sign*(i+.5)*bay, pink=i<2||i===7, width=i===0?3.32:2.88;
        const u=pink?.244:.052;
        for(let j=0;j<4;j++) {
          const y=10.55+j*3.12;
          if(m.near) {
            m.face([x-width/2-.16,y-.18,u+.08],[x+width/2+.16,y-.18,u+.08],
              [x+width/2+.16,y+1.95,u+.08],[x-width/2-.16,y+1.95,u+.08],pink?clay:0xae9e90);
            m.box(x,u+.07,width+.54,.32,y-.14,y+.03,pink?peach:cream);
          }
          panel(m,x,u+.1,width,y,y+1.81,blinds,tint(0xfefbf9,1-(i+2*j)%4*.052));
        }
        if(!m.near)continue;
        if(!pink) {
          const col=x+sign*bay*.5;
          m.box(col,.15,.93,.41,10,21.92,cream);
          m.box(col,.21,1.35,.42,21.69,22.1,white);
          m.box(x,.086,3.8,.25,16.42,16.66,white);
          m.box(x,.075,3.8,.19,13.25,13.45,limestone);
          if(i===5)arch(m,x,.042,22.48,1.36,1.5,.23,0xb8a99c,white,9);
          else if(i!==3)m.box(x,.087,2.81,.19,22.35,23.42,cream);
        } else {
          const y=i===7?23.1:25.19;
          m.box(x,.247,1.52,.16,y-.66,y+.66,clay);
          m.box(x,.33,1.18,.11,y-.5,y+.5,0xce9782);
        }
      }
      if(m.near) {
        m.box(sign*20.1,.143,22.32,.34,24.1,24.29,cream);
        m.box(sign*4.03,.342,.41,.34,10.1,22.07,cream);
        m.box(sign*4.03,.39,.71,.39,21.86,22.19,white);
        m.box(sign*8.74,.26,.32,.33,10,27.89,0xe4af99);
        m.beam([sign*5.32,28.32,.61],[0,30,.61],.24,cream);
      }
    }
    arch(m,0,.31,22.12,3.87,2.95,.33,0xc9b5a0,white,m.near?14:6);
    if(!m.near)return;
    m.box(0,.318,.47,.25,10,21.84,limestone);
    m.box(0,.31,7.94,.3,21.84,22.15,cream);
    m.box(0,.312,.66,.36,24.81,25.71,white);
    m.box(0,.32,16.97,.22,25.98,26.19,peach);
    if(s>0)panel(m,0,.294,9.1,26.3,27.88,hotelName);
  });
  if(!m.near)return;
  for(const s of sides)m.frame(36*s,z,-s*PI/2,()=>{
    m.box(0,.11,12.8,.32,10,24.41,limestone);
    m.box(0,.28,4.54,.29,10,23.44,0xd4c9b9);
    for(let i=0;i<4;i++)panel(m,0,.47,2.7,10.67+i*3.11,12.46+i*3.11,blinds);
    arch(m,0,.457,22.2,1.32,1.28,.24,slate,cream,9);
    for(const j of sides) {
      m.box(2.03*j,.39,.45,.39,10,22.18,cream);
      m.box(j*7.85,.085,3.53,.3,10,25.29,rose);
    }
  });
}


// Stone-clad lower storeys. The circular ends show an open ring of
// uprights above the cornice, distinct even in the seaward view.
function bayWall(m,w,glass,lit) {
  m.face([-w/2,.38,.016],[w/2,.38,.016],[w/2,8.46,.016],[-w/2,8.46,.016],0xc9ad93);
  if(!m.near)return;
  const u=(w-.89)/2;
  if(glass)panel(m,0,.054,w-.91,.4,4.67,lobby,0xdbdbd9);
  else m.wall([-u,.56,.07],[u,.56,.07],[-u,4.64,.07],[u,4.64,.07],0xe0cdb8,TEX.stone);
  m.face([-u,5.61,.07],[u,5.61,.07],[u,7.98,.07],[-u,7.98,.07],limestone);
  if(lit)panel(m,0,.156,w*.54,6.1,7.48,blinds);
  m.face([-w/2,4.74,.12],[w/2,4.74,.12],[w/2,5.54,.12],[-w/2,5.54,.12],0xb18670);
  m.box(-w/2,.082,.64,.36,.1,8.61,0xbd8e79);
  m.box(-w/2,.23,.78,.26,4.56,5.63,bronze);
  m.box(-w/2,.37,.44,.07,4.87,5.29,cocoa);
}

function roundHall(m,x) {
  const z=14.07,r=15.17,n=m.near?20:10;
  m.ring(x,z,r,r,-.46,r,r,9.45,0xc79e88,n,null);
  m.ring(x,z,r+.32,r+.32,9.38,r+.49,r+.49,10.02,0xb1856e,n,0x958777);
  m.block(ellipse(x,z,r+.31,r+.31,n),10.02);
  const d=r*cos(PI/n),w=2*r*sin(PI/n);
  if(m.near) {
    m.ring(x,z,r+.19,r+.19,-.37,r+.33,r+.33,.42,cocoa,n,null);
    m.ring(x,z,r+.18,r+.18,8.21,r+.25,r+.25,8.68,peach,n,null);
  }
  for(let i=0;i<n;i++) {
    const a=2*PI*(i+.5)/n;
    if(sin(a)>-.55&&(sin(a)>.1||x*cos(a)>0))
      m.frame(x+d*cos(a),z+d*sin(a),a-PI/2,()=>bayWall(m,w,false,false));
    const b=2*PI*i/n;
    if(i%2===0||m.near)m.box(x+11.22*cos(b),z+11.22*sin(b),.44,.44,9.98,11.86,clay);
  }
  for(const radial of m.near?[10.89,11.56]:[11.56])
    m.ring(x,z,radial,radial,11.74,radial,radial,12.24,rose,n,null);
  if(!m.near)return;
  for(let i=0;i<n;i++) {
    const p=(j,r)=>[x+r*cos(j*2*PI/n),12.24,z+r*sin(j*2*PI/n)];
    m.face(p(i,10.89),p(i+1,10.89),p(i+1,11.56),p(i,11.56),peach);
  }
}

function lowerHotel(m) {
  m.box(-.5,-11.27,130.92,21.94,-.53,9.78,0xbb927c);
  m.box(0,6.88,104.48,15.1,-.48,9.66,0xc2987e);
  m.box(-.5,-11.27,131.36,22.39,9.51,9.96,0xaa7d67);
  m.box(0,6.88,104.98,15.54,9.58,9.89,0xac7c61);
  m.rect(-.5,-11.27,131.48,22.5,10);
  m.rect(0,6.88,105.1,15.72,10);
  for(const x of [-51.27,53.04])roundHall(m,x);
  const wall=(x,z,w,a,end,div)=>m.frame(x,z,a,()=>{
    if(m.near) {
      m.box(0,.1,w,.51,-.4,.41,cocoa);
      m.box(0,.1,w,.48,8.23,8.6,peach);
      m.box(0,.1,w,.51,9.52,9.84,limestone);
    }
    for(let i=0;i<div;i++) {
      m.frame(w*((i+.5)/div-.5),0,0,()=>bayWall(m,w/div,end===0&&i<4,end===1&&i<4));
    }
  });
  for(const s of sides) {
    wall(26*s,14.44,23,0,0,5);
    wall(-.5+s*65.46,-11.27,21.84,-s*PI/2,2,5);
    wall(s*41.43,-22.25,48.22,PI,1,11);
  }
  // Curving bay on the beach side of the ballroom.
  m.box(-1.96,-24.36,30.71,5.02,-.42,9.68,0xc4977e);
  m.rect(-1.96,-24.57,30.94,5.34,9.78);
  m.box(-1.96,-24.42,31.17,5.35,9.56,9.97,0xb6846a);
  m.ring(-2.22,-25.9,9.98,3.54,-.5,9.98,3.54,9.33,bronze,m.near?20:10,null);
  m.block(ellipse(-2.22,-25.9,10.32,3.93,20),9.65);
  m.ring(-2.22,-25.9,10.31,3.84,8.94,10.42,3.93,9.95,cocoa,m.near?20:10,0xa98267);
  const p=(i,h,k=1)=>[-2.22+10*k*cos(i*PI/10),h,-25.9-3.58*k*sin(i*PI/10)];
  for(let i=0;i<10;i++) {
    m.face(p(i+1,1.21,1.02),p(i,1.21,1.02),p(i,8.9,1.02),p(i+1,8.9,1.02),0xefefef,TEX.station,lobby);
    if(!m.near)continue;
    m.beam(p(i,.71,1.037),p(i,9.06,1.037),.15,bronze);
    m.beam(p(i,1.22,1.047),p(i+1,1.22,1.047),.25,limestone);
  }
  if(!m.near)return;
  for(const x of [-14.88,10.9])m.frame(x,-26.89,PI,()=>bayWall(m,4.98,false,true));
  m.frame(0,14.44,0,()=>{
    for(let i=-3;i<=3;i++) {
      const x=i*3.98;
      panel(m,x,.061,3.96,.57,7.37,lobby,i===0?0xeee8d4:0xd5d3bd);
      m.box(x-1.99,.168,.15,.4,.45,7.56,bronze);
      m.box(x,.28,3.98,.21,4.25,4.56,bronze);
      if(abs(i)<2)for(const s of sides)m.beam([x+s*.26,1.54,.29],[x+s*.26,2.26,.29],.083,gold);
    }
  });
}


function porteCochere(m) {
  // The driveway crosses below the canopy at z = 25.6.
  m.box(1.26,27.28,30.1,26.14,7.51,9.81,cocoa);
  m.rect(1.26,27.28,30.78,26.88,10,7.29);
  m.box(1.26,27.28,30.65,26.67,9.62,10,limestone);
  m.box(1.26,27.28,30.34,26.5,7.31,7.75,0xc4a989);
  m.box(1.26,40.39,30.13,.32,7.86,9.6,0xbf927b);
  for(const x of [-12.49,-3.55,6.08,15.01]) {
    const outer=abs(x)>10;
    for(const z of outer?[17.01,34.91,39.14]:[39.14]) {
      m.box(x,z,1.17,1.18,-.37,7.6,0xb8866d);
      m.rect(x,z,1.62,1.62,7.55);
      if(!m.near)continue;
      m.box(x,z,1.63,1.63,-.39,.95,bronze);
      m.box(x,z,1.68,1.68,.92,1.12,limestone);
      m.box(x,z,1.38,1.38,1.11,1.32,cocoa);
      m.box(x,z,1.42,1.42,6.8,7.12,limestone);
      m.box(x,z,1.69,1.69,7.04,7.44,bronze);
      m.box(x,z+.59,.86,.18,1.43,6.62,0xc89679);
      if(z>38) {
        m.box(x,40.58,1.72,.36,7.54,9.83,limestone);
        m.box(x,40.82,1.28,.16,8.01,9.31,bronze);
      }
    }
  }
  m.box(1.26,40.38,10.42,.61,7.91,9.56,cocoa);
  arch(m,1.26,40.69,9.42,5.09,3.24,.44,cocoa,limestone,m.near?16:7);
  if(m.near) {
    panel(m,1.26,40.79,7.42,8.36,10.32,hotelName);
    m.box(1.26,40.76,8.24,.25,8.14,8.34,gold);
    for(let i=0;i<=8;i++) {
      const a=i*PI/8;
      m.beam([1.26+.58*cos(a),10.98+.31*sin(a),40.79],[1.26+1.31*cos(a),10.98+1.1*sin(a),40.79],.109,gold);
    }
    for(const x of [-7.84,1.26,10.43]) {
      for(const z of [18.8,24.1,30.4,36.7]) {
        m.box(x,z,5.15,2.86,7.15,7.39,bronze);
        m.box(x,z,4.8,2.54,7.05,7.19,0xc8baa4);
        m.disc(x,z,.54,6.93,7.15,0xf2db9a,8);
      }
    }
  }
  if(!m.near)return;
  m.box(0,16.52,28.6,4.18,-.56,.56,limestone);
  m.tread(0,16.52,28.6,4.18,.56);
  for(let i=0;i<4;i++) {
    const z=18.88+.54*i, h=.42-.14*i;
    m.box(0,z,28.6,.54,-.5,h,0xb9aa98,0,1,1,0xd5c5ad);
    m.tread(0,z,28.63,.55,h);
  }
  // Step-free access is mapped, though the exact ramp position is not.
  // The outer landing also gives room to turn around the corner column.
  m.box(-15.25,16.91,1.94,2.8,-.28,.56,limestone);
  m.tread(-15.25,16.91,1.95,2.8,.56);
  const landing=-16.22,run=9.4,foot=landing-run;
  m.face([foot,-.05,18.26],[landing,.56,18.26],[landing,.56,15.56],[foot,-.05,15.56],0xd3c2a6);
  for(let i=0;i<12;i++)m.tread(foot+run*(i+.5)/12,16.91,run/12+.02,2.72,-.05+.61*(i+.5)/12);
  for(const z of [15.56,18.26]) {
    m.face([foot,-.21,z],[landing,-.21,z],[landing,.56,z],[foot,-.05,z],stone);
    m.beam([foot,.86,z],[landing,1.47,z],.09,bronze);
    m.beam([foot,.12,z],[landing,.73,z],.11,limestone);
    m.rect((foot+landing)/2,z,run,.13,1.48);
    for(let i=0;i<=6;i++)m.box(foot+run*i/6,z,.091,.091,-.12+.61*i/6,.88+.61*i/6,bronze);
  }
}

// A grade change behind the hotel leads to the beach walk. Three
// flights keep the existing southern path and both flanks connected.
function seaTerrace(m) {
  const xs=[-43,-8,43], bottom=-2.18;
  m.box(0,-33.84,145.4,7.94,-2.69,0,stone);
  m.tread(0,-33.84,145.4,7.94,0);
  m.box(0,-58.62,145.4,8.5,-3.07,bottom,stone);
  m.tread(0,-58.62,145.4,8.5,bottom);
  if(m.near) {
    paved(m,0,-33.84,145.16,7.92,.019,0xd7d0ca);
    paved(m,0,-58.62,145.14,8.3,bottom+.022,0xe0d8cd);
  }
  for(const x of xs) {
    if(!m.near) {
      m.face([x-3.1,bottom,-54.38],[x+3.1,bottom,-54.38],[x+3.1,0,-37.8],[x-3.1,0,-37.8],limestone);
      continue;
    }
    const n=14, depth=16.58/n;
    for(let i=0;i<n;i++) {
      const z=-37.8-depth*(i+.5), h=bottom*(i+1)/n;
      m.box(x,z,6.2,depth,-3.06,h,0xab9b87,0,1,1,i%2?0xcebfac:0xc9baa8);
      m.tread(x,z,6.23,depth+.014,h);
      m.box(x,z-depth*.5+.07,6.15,.13,h-.09,h+.016,cream);
      if(i%2===0)for(const s of sides)m.box(x+s*2.93,z,.132,.13,h-.09,h+1.08,teal);
    }
    for(const s of sides) {
      const u=x+s*2.93;
      m.beam([u,.96,-37.72],[u,bottom+1.03,-54.46],.142,teal);
      m.rect(u,-46.09,.21,16.78,1.04);
    }
  }
  const ends=[-72.7,...xs.flatMap(x=>[x-3.11,x+3.11]),72.7];
  for(let i=0;i<ends.length;i+=2) {
    const a=ends[i],b=ends[i+1],w=b-a,x=(a+b)/2;
    m.face([a,-1.84,-54.33],[b,-1.84,-54.33],[b,.12,-37.68],[a,.12,-37.68],0x879458);
    if(!m.near)continue;
    m.box(x,-37.45,w,.72,-2.47,.49,0xc2ab92);
    m.rect(x,-45.87,w,17.56,.61);
    m.box(x,-37.45,w+.03,.84,.41,.61,limestone);
    m.box(x,-54.34,w,.63,-2.7,-1.74,stone);
    for(const u of [a,b])m.face([u,-2.4,-54.33],[u,-1.84,-54.33],[u,.12,-37.68],[u,-2.4,-37.68],stone);
  }
}


function shrub(m,x,z,y,r,c=0x5f793e) {
  const n=6;
  const pt=(i,d,h,k=0)=>[x+r*d*cos(2*PI*i/n+k),y+r*h,z+r*d*sin(2*PI*i/n+k)];
  for(let i=0;i<n;i++) {
    const a=pt(i,1,.54),b=pt(i+1,1,.54),u=pt(i,.79,1.08,.28),v=pt(i+1,.79,1.08,.28);
    m.face(pt(i,.54,0),pt(i+1,.54,0),b,a,tint(c,.79));
    m.face(a,b,v,u,c);
    m.tri(u,v,[x,y+1.34*r,z],tint(c,1.11));
  }
}

function lamp(m,x,z,h,base=-.18) {
  const iron=0x48494a;
  m.box(x,z,.29,.29,base,.52,iron);
  m.rect(x,z,.33,.33,h+.47);
  m.beam([x,.48,z],[x,h,z],.097,iron);
  if(!m.near) {
    m.box(x,z,.38,.38,h-.38,h+.02,cream);
    return;
  }
  m.disc(x,z,.24,.22,.37,bronze,6);
  for(const s of sides) {
    const a=x+s*.47;
    m.beam([x,h-1.08,z],[a,h-.56,z],.09,iron);
    m.ring(a,z,.17,.17,h-.64,.265,.265,h-.13,0xe7dbc0,4,white,PI/4);
    m.ring(a,z,.33,.33,h-.16,.13,.13,h+.06,iron,4,iron,PI/4);
    for(const d of sides)m.beam([a+d*.12,h-.65,z+.13],[a+d*.19,h-.13,z+.18],.05,iron);
  }
  m.disc(x,z,.11,h-.22,h+.12,bronze,5);
}

function parterre(m,x,z,w,d,kind=0) {
  if(!m.near) {
    m.box(x,z,w,d,-.23,.28,stone,0,1,1,0x758f44);
    return;
  }
  m.box(x,z,w,d,-.4,.24,0xb79179,0,1,1,limestone);
  m.box(x,z,w-.56,d-.56,.21,.29,0x758f44);
  m.rect(x,z,w,d,.56);
  const n=kind===2?2:kind===1?4:3;
  for(let i=0;i<n;i++) {
    const u=x+w*((i+.5)/n-.5);
    shrub(m,u,z+.31,.27,1+.31*sin(i+kind),0x425d39);
    shrub(m,u-.41,z-1.04,.27,.63,0x63813e);
    shrub(m,u+.79,z+1.61,.27,.48);
  }
  flowers(m,x,z+d/2-.76,w-1.04);
}

function flowers(m,x,z,w) {
  const n=max(2,round(w*1.72));
  for(let i=0;i<n;i++) {
    const u=x+w*(i/(n-1)-.5),v=z+.17*sin(11*i),h=.59+.12*cos(i*4.6);
    const c=[0xcf6356,0xe3af51,0xd47863,0xf0d395][i%4];
    for(const a of [i,i+1.63]) {
      const dx=.36*cos(a),dz=.36*sin(a);
      m.tri([u,.28,v],[u-dx,h,v-dz],[u+dx,h-.09,v+dz],i%3?0x7d933f:0x5f823d);
      m.tri([u-dx*.39,h+.09,v-dz*.39],[u+dx*.39,h+.14,v+dz*.39],[u,h-.09,v],c);
    }
  }
}

function hotelCourt(m) {
  // Keep the median and planting beds inside the loop of the service road.
  if(m.near) {
    paved(m,.06,34.82,68.72,40.68,-.062,0xf4e5d4);
    for(const s of sides) {
      paved(m,s*49.84,41.09,30.59,24.94,-.064,0xe5ddca);
      for(const z of [39.66,51.2])lamp(m,s*17.56,z,3.73);
      for(const z of [64.47,88.97])lamp(m,6+s*16.81,z,3.73);
    }
    paved(m,6,78.86,30.39,42.74,-.05,0xebd9c6);
  }
  const marker=6.85;
  parterre(m,marker,94.03,12.1,9.04,1);
  parterre(m,4.16,68.12,9.01,11,2);
  parterre(m,-41.5,42.73,19.7,8.57);
  parterre(m,49,43,25.46,8.6);
  parterre(m,1.27,47.4,26.13,7.17,1);
  if(!m.near)return;
  for(const s of sides) {
    const x=marker+4.48*s;
    m.box(x,96.37,.69,.61,.28,2.11,limestone);
    m.box(x,96.37,.81,.81,2.07,2.25,stone);
  }
  m.box(marker,96.37,8.54,.54,.32,2.18,cocoa);
  crown(m,marker,96.65,6.11,2.16,.71,.57,cocoa);
  panel(m,marker,96.67,7.27,.63,2.11,hotelName);
  for(const s of sides)m.beam([marker,2.89,96.68],[marker+s*3.11,2.18,96.68],.119,limestone);
  for(const x of [-11.14,1,12.92]) {
    m.disc(x,46.95,.083,.28,6.63,0xc1c3c2,6);
    m.disc(x,46.95,.125,6.58,6.84,gold,6);
    m.box(x,46.95,.76,.76,.22,.72,limestone);
  }
}

export function emperorHotel(m) {
  lowerHotel(m);
  tower(m);
  porteCochere(m);
  hotelCourt(m);
  seaTerrace(m);
}


// Temporary open-air exhibition. The frames carry original views of
// the east coast, in the two different formats seen in the square.
function gallery(m,x,z,group) {
  m.frame(x,z,PI/2-1.2*DEG,()=>{
    const half=5.48;
    m.rect(0,-.2,11.38,1.13,2.59);
    m.box(0,0,11.17,.13,.34,2.48,0xe1d1aa);
    m.box(0,-.21,11.43,1.15,-.29,.06,0x9c9a8d);
    for(let tier=0;tier<2;tier++) {
      const n=tier?6:10, w=2*half/n, y=tier?1.59:.37, top=tier?2.44:1.56;
      for(let i=0;i<n;i++) {
        const u=(i+.5)*w-half;
        const uv=tier?patch(1+((i+group+2)%4)*64,1,62,48):patch(3+((i+3*group)%6)*42,53,40,72);
        panel(m,u,.109,w-.04,y,top,uv);
        if(m.near&&i)m.box(u-w/2,.108,.044,.09,y,top,0xa3884e);
      }
    }
    if(!m.near)return;
    for(const h of [.34,1.576,2.46])m.box(0,.077,11.14,.14,h-.032,h+.032,gold);
    for(const u of [-5.49,-2.74,0,2.74,5.49]) {
      m.box(u,-.14,.11,.16,.04,2.51,bronze);
      m.beam([u,.086,-.7],[u,1.43,-.117],.093,bronze);
      m.box(u,-.31,.22,.92,.05,.14,0x655243);
    }
    m.box(0,-.145,11.18,.14,1.42,1.52,bronze);
    m.box(0,0,11.28,.31,2.45,2.56,limestone);
  });
}

// Use a common bilinear grid to follow the skew of the square and its
// slightly oblique paving joints. The central east-west footway stays free.
function plazaFloor(m) {
  const west=[-64.51,-92.34],east=[60.56,-89.11],sw=[-60.75,89.15],se=[64.45,92.36];
  const p=(u,v,y)=> {
    const [x,z]=mix(mix(west,east,u),mix(sw,se,u),v);
    return [x,y,z];
  };
  const n=m.near?12:1,k=m.near?18:1;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++) {
    const q=(a,b)=>p((i+a)/n,(j+b)/k,-.094);
    m.face(q(0,1),q(1,1),q(1,0),q(0,0),m.near?tint(0xf7f4ef,1-.023*((i+3*j)%3)):0xcbbfb0,m.near?TEX.station:0,pavers);
  }
  if(!m.near)return;
  for(const s of sides)for(let i=0;i<3;i++) {
    const u=.5+s*(.019+.006*i);
    m.face(p(u,0,-.078),p(u+.0016,0,-.078),p(u+.0016,1,-.078),p(u,1,-.078),i===1?0x968879:0xc5b9a4);
  }
  for(const z of [17.52,45.03])m.frame(0,z,2.76*DEG,()=>{
    for(let i=-12;i<=12;i++) {
      if(abs(i)<2)continue;
      const u=4.71*i;
      m.box(u,0,3.12,.31,-.19,.014,0x6d6a60,0,1,1,0x8a8172);
      m.tread(u,0,3.13,.33,.014);
    }
  });
  for(const x of [-58.3,56.1])for(const z of [-78,-11,71])lamp(m,x+.024*z,z,4.36);
}

function pine(m,x,z,k,a) {
  const foliage=0x395539;
  m.frame(x,z,a,()=>{
    if(!m.near) {
      m.ring(0,0,2.56*k,2.19*k,.53*k,.93*k,.79*k,2.75*k,foliage,6);
      return;
    }
    m.rect(0,0,3.35*k,2.58*k,2.95*k);
    m.beam([0,-.13,0],[.3*k,1.22*k,0],.28*k,0x5d4a38,6);
    m.beam([.3*k,1.16*k,0],[-.27*k,2.7*k,.17],.24*k,0x69533f,6);
    for(let i=0;i<7;i++) {
      const b=2.33*i, d=k*(i===6?0:2.24-.19*i),r=k*(1.2-.18*sin(i));
      const u=d*cos(b),v=d*sin(b)*.82,h=k*(.76+.29*i);
      m.beam([.22*k,h*.68,0],[u,h+.24,v],.16*k,0x624933);
      const rim=j=>[u+r*cos(j*PI/3),h+.16,v+.84*r*sin(j*PI/3)];
      for(let j=0;j<6;j++) {
        m.tri(rim(j),rim(j+1),[u,h-.19,v],tint(foliage,.86));
        m.tri(rim(j+1),rim(j),[u,h+.59*k,v],tint(foliage,1.04+.09*sin(i)));
      }
    }
  });
}

// Six mapped lawns surround the central paving. Use the plot edges to
// space the topiary without closing off diagonal and transverse paths.
function formalGarden(m) {
  const plots=[
    [[-40.8,103.55],[-38.17,172],[-6.09,172.31],[-7.03,147.82]],
    [[25.38,147.31],[26.24,172.58],[58.08,173.27],[55.77,103.64]],
    [[25.79,175.47],[26.72,199.95],[60.5,244.23],[57.87,175.77]],
    [[-38.26,175.92],[-35.63,244.38],[-5.22,200.71],[-6.17,176.22]],
    [[-28.09,243.79],[57,246.33],[23.97,204.57],[-2.13,203.47]],
    [[-36.2,102.94],[-6.18,143.14],[23.95,144.5],[50.97,104.16]]
  ];
  if(m.near)paved(m,9.06,170.62,114.5,160.38,-.111,0xd7ccbb);
  for(const [j,field] of plots.entries()) {
    const mid=mix(mix(field[0],field[2],.5),mix(field[1],field[3],.5),.5);
    const p=([x,z],h)=>[x,h,z];
    const q=field.map(v=>p(v,-.052));
    m.face(...q,j%2?0x98a054:0x96a256);
    if(!m.near)continue;
    for(let i=0;i<4;i++) {
      const a=field[i],b=field[(i+1)%4];
      const u=mix(a,mid,.024),v=mix(b,mid,.024);
      m.face(p(a,.002),p(b,.002),p(v,.002),p(u,.002),0xbab4a1);
      m.face(p(a,-.137),p(b,-.137),p(b,.002),p(a,.002),0x8c897f);
      m.face(p(u,-.054),p(v,-.054),p(v,.002),p(u,.002),0xa49c86);
      const n=max(2,round(hypot(b[0]-a[0],b[1]-a[1])/10.4));
      for(let l=0;l<n;l++) {
        const [x,z]=mix(mix(a,b,(l+.5)/n),mid,.154);
        const r=.88+.29*cos(l*2.9+i+j);
        shrub(m,x,z,-.059,r,(i+l)%2?0x526432:0x455c30);
        m.rect(x,z,1.69*r,1.69*r,r*1.24);
      }
    }
  }
  for(const [x,z,k,a] of [
    [-28,148,1.1,.27],[44,142,.97,1.34],[-18,160,.82,1.81],[36,160,.9,2.2],
    [-27,208,.93,.19],[47,203,1.09,1.55],[3,222,1.06,.32],[17,225,1.18,-.38],
    [6,126,1.19,.69],[22,121,.89,2.15]
  ])pine(m,x,z,k,a);
  if(!m.near)return;
  for(const [x,z,w] of [[7.52,111,53.78],[10.68,236,48.93],[-24,185,17.2],[42,185,17.25]]) {
    m.box(x,z,w,4.33,-.22,.18,0x8e805d,0,1,1,0x6b7c34);
    m.box(x,z,w-.48,3.92,.14,.29,0x6d8239);
    m.rect(x,z,w,4.33,.58);
    for(const offset of [-1.28,.04,1.27])flowers(m,x+.14*offset,z+offset,w-1.56);
  }
}

function lightMast(m) {
  m.frame(10.03,174.54,1.5*DEG,()=>{
    if(m.near)for(let i=0;i<4;i++) {
      const w=8.7-.97*i, y=.156*i;
      m.box(0,0,w,w,-.25,y,0xa49a89,0,1,1,i%2?0xd0c2ab:0xb8aa99);
      m.tread(0,0,w+.013,w+.013,y);
    }
    m.box(0,0,2.5,2.5,m.near?.37:-.24,1.21,0x8e7965);
    m.rect(0,0,2.67,2.67,17.48);
    m.box(0,0,2.68,2.68,1.08,1.26,limestone);
    m.ring(0,0,.34,.34,1.24,.129,.129,17.48,0x696866,8);
    m.ring(0,0,.36,.36,15.09,.81,.81,16.46,slate,8);
    if(!m.near)return;
    m.ring(0,0,.62,.62,1.21,.43,.43,2.08,slate,8);
    for(const h of [2.08,6.85,11.64,14.82])m.disc(0,0,.36,h,h+.11,0x585651,8);
    for(let i=0;i<6;i++)m.frame(0,0,i*PI/3,()=>{
      m.box(0,.81,.77,.39,15.86,16.88,slate);
      m.box(0,.98,.66,.11,15.97,16.74,0xcecab3);
      m.box(0,.87,.87,.48,16.81,16.97,0x4e5856);
      m.beam([0,14.93,.22],[0,15.92,.85],.121,0x535857);
    });
  });
}

export function pohangPlaza(m) {
  plazaFloor(m);
  gallery(m,49.39,-41.22,0);
  gallery(m,49.72,-25.44,1);
  formalGarden(m);
  lightMast(m);
}
