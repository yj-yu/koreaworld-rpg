// Western fortifications. The profiles are [local x, local z, ground
// relative to the saddle] sampled from the two source ways and the terrain.
// Hwangryong uses the shared road node. Jongju uses the mapped break.
import { DEG, PI, TAU, cos, sin, hypot, mix, tint, TEX } from './model-kit.mjs';

const {abs,atan2,ceil,floor,max,min,round} = Math;
const random = seed => () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const choose = (rng,list) => list[floor(rng()*list.length)];
const lerp = (a,b,t) => a+(b-a)*t;
const len = (p,q) => hypot(...p.map((v,i)=>q[i]-v));
const flat = ([x,,z]) => [x,z];
const ashlar = [0xccbea7,0xc3b8a9,0xdbd5c6,0xe0d2bd,0xb2aca3,0xb0ada7,0xbeb5a3];
const cobbles = [0x9c845d,0xb19976,0x796a54,0xac8e66,0xbca483,0x90806c,0xad9b83,0x9b8059,0x9a8c7a,0xb8ad92,0x877c68];
const foliage = [0x747633,0x66713c,0x7f8941,0x516831,0x89944c,0x73833c];
const swatches = [
  [4,4,196,123], [4,132,196,252], [204,4,252,51], [204,58,252,102],
  [204,109,252,154], [204,161,252,204], [204,211,252,252]
];
const uv = (id,u,v) => {
  const [x,y,a,b]=swatches[id];
  return [(lerp(x,a,u)-2.304)/251.392,(253.696-lerp(b,y,v))/251.392];
};
function face(m,p,color,id,U=1,V=1,reverse=false) {
  m.face(...p,color,TEX.dorm,[[0,0],[U,0],[U,V],[0,V]].map(([x,y])=>uv(id,reverse?1-x:x,y)));
}

// All along-wall work uses the same four corners. The lower edge continues
// underground, including on the steepest pitches at the ends of the ridge.
function panel([a,b,c,d],nx,nz) {
  const point=(u,v,r=0)=>{
    const [x,y,z]=mix(mix(a,b,u),mix(d,c,u),v);
    return [x+r*nx,y,z+r*nz];
  };
  return {a,b,c,d,point,w:(len(a,b)+len(c,d))/2,h:(len(a,d)+len(b,c))/2};
}
function bond(m,s,dry,col) {
  const {w,h,point}=s,cols=m.near?max(1,round(w/(dry?5.55:6.5))):1;
  const rows=m.near?max(1,round(h/(dry?3.35:3.88))):1;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=i/cols,v=j/rows,x=(i+1)/cols,y=(j+1)/rows;
    const p=[point(u,v),point(x,v),point(x,y),point(u,y)];
    const shade=(j===0 && rows>1?.89:1)*(1+.034*sin(i*31+j*7+s.a[0]));
    face(m,p,tint(col,shade),dry?1:0,min(1,w/cols/4.8),min(1,h/rows/3.1),(i+j)%2);
  }
}
function tuft(m,p,h,rng,n=5) {
  if(h<.07)return;
  const [x,y,z]=p,angle=rng()*PI;
  m.foliage(()=>{
    for(let i=0;i<n;i++) {
      const a=angle+TAU*i/n,u=cos(a),v=sin(a),r=h*(.13+.36*rng());
      const w=max(.044,h*(.11+.11*rng())),t=h*(.67+.49*rng()),l=r+h*(.07+.58*rng());
      const c=choose(rng,foliage);
      const a0=[x+r*u-w*v,y-.048,z+r*v+w*u],b=[x+r*u+w*v,y-.048,z+r*v-w*u];
      const e=[x+l*u,y+t,z+l*v];
      m.tri(a0,b,e,c);
    }
  });
}

// Low leafy sprays and pale seed heads in the gaps between fallen stones.
// Individual leaves and the flexible stems follow the seasonal draw range.
function thicket(m,clumps) {
  const rng=random(22795);
  for(const [x,z,y,h] of clumps){
    tuft(m,[x,y-.08,z],h*.55,rng,7);
    if(!m.near)continue;
    m.foliage(()=>{
      for(let j=0;j<7;j++) {
        const a=j*2.4,r=(.17+rng()*.44)*h,u=cos(a),v=sin(a),high=(.67+.34*rng())*h;
        const p=(t,s=0)=>[x+r*u*t+v*s,y-.09+(high+.09)*t,z+r*v*t-u*s];
        m.tri(p(0,-.029),p(0,.029),p(1),0x635a31);
        for(let k=0;k<5;k++){
          const t=.24+.14*k,sign=(k%2?1:-1),s=sign*h*(.123+.21*rng());
          const c=choose(rng,foliage);
          m.tri(p(t),p(t+.127,s*.45),p(t+.09,s),tint(c,1.1));
          m.tri(p(t),p(t+.09,s),p(t-.048,s*.44),tint(c,.84));
        }
        if(j%3===0)m.tri(p(.92,-.03),p(.92,.03),p(1.14),0xbfad67);
      }
    });
  }
}

// Scatter angular detached stones in the exposed hearting. Near and far
// silhouette stones share every point on the upper rim.
function stone(m,x,y,z,w,h,d,c,spin=0,base=.91) {
  const p=(k,t)=>{
    const a=k*TAU/5,ux=cos(a)*w,uz=sin(a)*d;
    const r=(t?.78:base)*(1+.14*sin(k*11+x-z));
    return [x+(ux*cos(spin)-uz*sin(spin))*r,y+(t?h*(.75+.18*cos(k*3+x)):0),z+(uz*cos(spin)+ux*sin(spin))*r];
  };
  const v=[x+.06*w,y+h,z-.09*d];
  for(let i=0;i<5;i++){
    const j=(i+1)%5,q=p(i,1),r=p(j,1);
    face(m,[p(i,0),p(j,0),r,q],tint(c,i%2?.91:.84),2);
    m.tri(q,r,v,tint(c,i%2?.97:1.08),TEX.dorm,[uv(3,0,0),uv(3,1,0),uv(3,.5,1)]);
  }
}

// A single exposed face with a chipped, recessed perimeter. Its edge bevel
// enters the dark bedding so a sidelong view cannot see through a joint.
function relief(m,s,rng,poly,c,depth,swatch,dry) {
  const centre=[0,0],lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
  for(const p of poly)for(let i=0;i<2;i++){
    centre[i]+=p[i]/poly.length;
    lo[i]=min(lo[i],p[i]);hi[i]=max(hi[i],p[i]);
  }
  const world=([u,v],d)=>s.point(u/s.w,v/s.h,d);
  const flip=rng(),turn=rng();
  const at=p=>uv(swatch,...p.map((v,i)=>{
    const f=(v-lo[i])/(hi[i]-lo[i]);
    return (i?flip:turn)>.5?f:1-f;
  }));
  const top=world(centre,depth),mid=at(centre);
  const ring=poly.map(p=>{
    const l=mix(p,centre,.024),q=mix(p,centre,dry?.137:.108);
    return [world(l,-.028),world(q,depth*(dry?.49+.38*rng():.82+.15*rng())),at(p)];
  });
  for(let i=0;i<ring.length;i++){
    const [a,b,t]=ring[i],[x,z,f]=ring[(i+1)%ring.length];
    const r=tint(c,dry?.83+.28*rng():.95+.09*rng());
    m.tri(b,z,top,r,TEX.dorm,[t,f,mid]);
    m.face(a,x,z,b,tint(r,.68));
  }
}
function cutFace(m,s,rng) {
  const {w,h}=s;
  for(let v=0;v<h-.22;) {
    const d=min(h,v+.46+.18*rng());
    for(let u=0;u<w-.21;){
      let a=min(w,u+.61+.68*rng());
      if(w-a<.31)a=w;
      const i=.055+.1*rng(),j=.07+.075*rng();
      const poly=[[u+i,v],[a-j,v+.016],[a-.01,d-.13],[a-j*.66,d-.015],[u+i,d-.02],[u+.01,v+.12]];
      relief(m,s,rng,poly,choose(rng,ashlar),.082+.06*rng(),rng()<.76?2:3,false);
      u=a;
    }
    v=d;
  }
}

// Larger, staggered basal stones at the exposed foot of dressed walls.
// Elevations follow the foot of each slope rather than an arbitrary datum.
function toe(m,s,rng) {
  const {h,w}=s;
  for(const [v,t] of [[.85,1.76],[1.76,2.42]]) {
    const lower=v/h,upper=t/h;
    const strip=panel([s.point(0,lower),s.point(1,lower),s.point(1,upper),s.point(0,upper)],0,0);
    const bed={w:strip.w,h:strip.h,point:(u,v,d)=>s.point(u,lerp(lower,upper,v),d)};
    let u=0;
    while(u<bed.w-.22) {
      let a=min(bed.w,u+.98+rng()*.73);
      if(bed.w-a<.56)a=bed.w;
      const H=bed.h,chip=.06+rng()*.11;
      const p=[[u+chip,.018],[a-.17,.043],[a-.04,H-.16],[a-.11,H-.02],[u+.17,H-.06],[u+.02,.17]];
      relief(m,bed,rng,p,tint(choose(rng,ashlar),.88),.085+rng()*.075,rng()<.31?4:3,false);
      u=a;
    }
  }
}

// Make rough interlocking fieldstones from a finite set of neighbouring
// seeds per panel. A compressed vertical metric gives the stones a bed.
function fieldFace(m,s,rng) {
  const cols=max(2,round(s.w/.84)),rows=max(2,round(s.h/.52));
  const seeds=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    seeds.push([i+.5+.75*(rng()-.5),j+.5+.83*(rng()-.5)]);
  }
  for(const [x,y] of seeds){
    let poly=[[0,0],[cols,0],[cols,rows],[0,rows]];
    for(const [u,v] of seeds) {
      const dx=u-x,dy=v-y,t=dx*dx+dy*dy;
      if(t===0 || t>10)continue;
      const side=p=>(p[0]-x)*dx+(p[1]-y)*dy-.5*t;
      const q=[];
      for(let i=0;i<poly.length;i++) {
        const a=poly[i],b=poly[(i+1)%poly.length],h=side(a),k=side(b);
        if(h<=0)q.push(a);
        if((h>0)!==(k>0))q.push(mix(a,b,h/(h-k)));
      }
      poly=q;
    }
    const points=[];
    for(const [a,b] of poly){
      const p=[a*s.w/cols,b*s.h/rows];
      if(!points.length || len(p,points.at(-1))>.095)points.push(p);
    }
    if(points.length && len(points[0],points.at(-1))<.095)points.pop();
    if(points.length<3)continue;
    const swatch=choose(rng,[2,2,2,3,3,3,4]);
    relief(m,s,rng,points,choose(rng,cobbles),.135+rng()*.147,swatch,true);
    if(rng()<.14)tuft(m,s.point(points[0][0]/s.w,points[0][1]/s.h,.052),.14+.22*rng(),rng,4);
  }
}

// Ridge normal bisectors keep the mitred corners joined, including where
// the outside line turns sharply. Shape entries are base width, crest width,
// surviving height and the local texture treatment.
function rampart(m,profile,dry=false) {
  const rng=random(513+round(profile[0][0]*13));
  const dir=([x,z],[u,v])=>atan2(v-z,u-x);
  const sections=profile.map(([x,z,y,b,t,h],i)=>{
    const a=i?dir(profile[i-1],profile[i]):dir(profile[i],profile[i+1]);
    const k=i<profile.length-1?dir(profile[i],profile[i+1]):a;
    const f=1+cos(k-a),nx=-(sin(a)+sin(k))/f,nz=(cos(a)+cos(k))/f;
    const side=(r,u)=>[x+r*nx,y+u,z+r*nz];
    const sink=dry?1.27:1.75;
    const end=(sign)=>{
      const half=sign*b*.5,top=sign*t*.5;
      const low=half+min(.58,abs(half-top)*sink/h)*sign;
      return [side(low,-sink),side(top,h),side(half+sign*(dry?.15:.085),0)];
    };
    return {x,z,y,h,k,L:end(-1),R:end(1)};
  });
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    const at=sign=>sign>0?'R':'L';
    const cl=(s,v)=>flat(s[at(v)][2]);
    m.block([cl(a,1),cl(b,1),cl(b,-1),cl(a,-1)],max(a.y+a.h,b.y+b.h)+.035);
    const dist=hypot((a.x+b.x)/2,(a.z+b.z)/2);
    const col=dry?0xbba583:0xd9d4c6;
    const detailed=m.near && dist<(dry?34:22);
    for(const sign of [1,-1]){
      const [l,q]=a[at(sign)],[r,t]=b[at(sign)];
      const s=panel([l,r,t,q],-sign*sin(a.k),sign*cos(a.k));
      const raised=detailed && (dry?sign>0||dist<11:dist<11 && sign>0);
      if(raised) {
        const floor=dry?.229:.155;
        const bed=panel([s.point(0,floor),s.point(1,floor),t,q],-sign*sin(a.k),sign*cos(a.k));
        if(dry) {
          m.face(l,r,t,q,0x584a38);
          fieldFace(m,bed,rng);
        } else {
          bond(m,s,false,tint(col,.91));
          cutFace(m,bed,rng);
        }
      } else {
        bond(m,s,dry,tint(col,sign>0?1:.94));
        if(m.near && !dry && dist<37 && s.h>3.6 && (sign>0 || dist<19))toe(m,s,rng);
      }
    }
    const top=panel([a.R[1],b.R[1],b.L[1],a.L[1]],0,0);
    face(m,[top.a,top.b,top.c,top.d],dry?0xbcb38c:0xbbb098,dry?6:5);
    const grass=random(i*8403+floor(abs(b.x)*632));
    const count=dist>242?0:m.near?max(2,ceil(top.w/(dist<62?.86:5.6))):dist<113?1:0;
    for(let k=0;k<count;k++) {
      const [x,y,z]=top.point((k+.29+.44*grass())/count,dist<54?(k%3?grass()*.18:grass()):grass());
      if(m.near && dist<73 && grass()>(dry?.21:.47)){
        const u=.29+.36*grass();
        stone(m,x,y-.27,z,u,.38+.32*grass(),u*.87,choose(grass,dry?cobbles:ashlar),a.k);
      }
      tuft(m,[x,y-.08,z],.31+.45*grass(),grass,m.near?6:3);
    }
  }
  for(const [s,v] of [[sections[0],-1],[sections.at(-1),1]]){
    const k=v<0?s.k:sections.at(-2).k;
    const p=panel([s.L[0],s.R[0],s.R[1],s.L[1]],v*cos(k),v*sin(k));
    if(m.near && hypot(s.x,s.z)<13){
      m.face(p.a,p.b,p.c,p.d,0x514638);
      if(dry)fieldFace(m,p,rng);
      else cutFace(m,p,rng);
    } else bond(m,p,dry,dry?0xc8b293:0xc3bcab);
  }
}

// A projecting return has two shoulders and a shallow central hollow. Its
// outer width and projection at Hwangryong follow the documented southern chi.
function projection(m,line,index,dry) {
  const [x,z,y,,,h]=line[index];
  const [u,v]=line[index-1],[a,b]=line[index+1];
  const angle=atan2(b-v,a-u);
  m.frame(x,z,angle,()=>{
    const rng=random(2378+floor(abs(x)*9));
    const r=dry?2.21:2.75,d=dry?5.38:11.46;
    const w=r-(dry?.5:.66),t=d-(dry?.63:1.25);
    const lower=y-2.05,top=y+h-(dry?.42:.81);
    const start=dry?.15:1.15;
    const left=[-r,lower,d],right=[r,lower,d],l=[-w,top,t],q=[w,top,t];
    for(const [p,nx,nz] of [
      [[left,right,q,l],0,1],
      [[[-r,lower,start],left,l,[-w,top,start]],-1,0],
      [[right,[r,lower,start],[w,top,start],q],1,0]
    ]) {
      const s=panel(p,nx,nz);
      if(m.near && abs(x)<67 && nx===0 && dry){
        m.face(...p,0x564d3e);
        fieldFace(m,s,rng);
      }else bond(m,s,dry,dry?0xbca584:0xd7cdbb);
    }
    face(m,[l,q,[w,top,start],[-w,top,start]],0xb8bd92,6);
    m.block([[-r,start],[r,start],[r,d],[r-.12,d+.07],[-r+.12,d+.07],[-r,d]],top+.2);
    const n=dry?2:5;
    for(let k=0;k<n;k++) {
      const z=lerp(1.7,t-.62,(k+.5)/n);
      for(const sign of [-1,1]) {
        const off=sign*(w-.35);
        if(m.near)stone(m,off,top-.09,z,.46,.33+.36*rng(),.56,choose(rng,dry?cobbles:ashlar));
        tuft(m,[off,top,z],.57,rng,4);
      }
    }
    if(m.near)for(let i=0;i<4;i++) {
      const x=w*(i-1.5)*.57;
      stone(m,x,top-.14,t-.44,.64,.34+.49*rng(),.48,choose(rng,dry?cobbles:ashlar));
    }
  });
}

// Exposed, low flagstones retain a walkable top, even during the far to
// near swap. Small chips on the perimeter fit inside a shoe width.
function slab(m,x,z,w,d,h,c,n=1) {
  m.tread(x,z,w,d,h);
  const a=x-w/2,b=x+w/2,u=z-d/2,v=z+d/2,y=h-.38;
  const p=[[a,y,v],[b,y,v],[b,y,u],[a,y,u]];
  for(let i=0;i<4;i++) {
    const a=p[i],b=p[(i+1)%4];
    face(m,[a,b,[b[0],h,b[2]],[a[0],h,a[2]]],tint(c,.69),2);
  }
  for(let i=0;i<n;i++){
    const l=lerp(a,b,i/n),r=lerp(a,b,(i+1)/n);
    const s=i%3;
    face(m,[[l,h,v],[r,h,v],[r,h,u],[l,h,u]],tint(c,1-s*.06),s===2?3:2);
    if(m.near && i>0) {
      const edge=(q,t)=>[l+q,h+.021,t];
      m.face(edge(-.017,v),edge(.017,v),edge(.017,u),edge(-.017,u),0x5a5144);
    }
  }
}

// Square iron shoes and cylindrical pivot seats are distinct from the
// horizontal bolt pockets in the side jambs.
function gateSeat(m,sign) {
  const x=1.396*sign;
  m.box(x,.42,.46,.49,.073,.109,0x635246);
  if(!m.near)return;
  m.ring(x,.42,.163,.163,.1,.155,.155,.154,0x79634c,12,null);
  m.ring(x,.42,.109,.109,.11,.119,.119,.154,0x493933,12,null);
  for(let i=0;i<12;i++) {
    const p=(k,r)=>[x+r*cos(TAU*k/12),.154,.42+r*sin(TAU*k/12)];
    m.face(p(i,.119),p(i,.155),p(i+1,.155),p(i+1,.119),tint(0x9c7e5a,.83+.14*sin(i*36)));
  }
  for(let i=0;i<12;i++){
    const p=k=>[x+.108*cos(TAU*k/12),.121,.42+.108*sin(TAU*k/12)];
    m.tri([x,.121,.42],p(i),p(i+1),0x302b25);
  }
  for(const a of [-1,1])for(const b of [-1,1])m.disc(x+a*.182,.42+b*.19,.033,.104,.135,0x806d59,6);
}
function jamb(m,sign) {
  const rng=random(531+sign);
  const floor=-.43,spring=2.18,inner=1.74,outer=2.704;
  const q=(x,y,z)=>[x*sign,y,z];
  const pit=[.215,.647];
  const root=(y,z)=>q(inner+.027*y,y,z);
  const width=y=>3.79-.105*y;
  const rows=[floor,.52,1.14,1.50,spring];
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],c=choose(rng,ashlar);
    const r=width(a),t=width(b);
    for(const k of [-1,1]){
      const p=[root(a,k*r),q(outer,a,k*r),q(outer,b,k*t),root(b,k*t)];
      face(m,p,c,i%2?2:3);
      if(m.near){
        const d=panel(p,0,k);
        relief(m,d,rng,[[.03,.12],[.19,.02],[d.w-.12,.03],[d.w-.02,d.h-.14],[d.w-.09,d.h-.01],[.05,d.h-.035]],c,.084,2,false);
      }
    }
    const strip=[-1,-.696,-.328,pit[0]/3.54,pit[1]/3.54,.497,.766,1];
    for(let j=1;j<strip.length;j++) {
      const left=strip[j-1],right=strip[j];
      const u=left*r,v=right*r,w=right*t,x=left*t;
      const p=[root(a,u),root(a,v),root(b,w),root(b,x)];
      if(i===3 && j===4) {
        const back=p.map(([x,y,z])=>[x+sign*.36,y,z]);
        m.face(...back,0x251f19);
        for(let k=0;k<4;k++){
          const n=(k+1)%4;
          face(m,[p[k],p[n],back[n],back[k]],k===0?0x958069:0x645645,3);
        }
      }else {
        face(m,p,tint(choose(rng,ashlar),.83),i%2?2:3);
        if(m.near) {
          const d=panel(p,-sign,0);
          relief(m,d,rng,[[.025,.082],[.092,.012],[d.w-.038,.028],[d.w-.01,d.h-.076],[d.w-.119,d.h-.01],[.04,d.h-.043]],
            tint(choose(rng,ashlar),.92),.053,2,false);
        }
      }
    }
  }
  m.rect(sign*2.218,0,1.064,7.67,spring);
  // The historic photograph includes a timber hall. Only the stone springing
  // is suggested here, leaving a broken arch and daylight above the threshold.
  const count=sign===1?5:4;
  for(let k=0;k<count;k++){
    const a=k*11*DEG,b=a+11*DEG;
    const radius=1.8,R=2.52;
    const v=(angle,r,z)=>q(cos(angle)*r,spring+sin(angle)*r,z*(3.57-sin(angle)*r*.125));
    const first=v(a,radius,1),last=v(b,radius,1);
    for(const side of [-1,1]){
      const p=[v(a,radius,side),v(a,R,side),v(b,R,side),v(b,radius,side)];
      const c=choose(rng,[0xdfd8c5,0xd0cebf,0xd9d5ca,0xd5c6a8]);
      face(m,p,c,k%2?2:3);
      if(m.near) {
        const ps=panel(p,0,side);
        relief(m,ps,rng,[[.012,.056],[.054,.01],[ps.w-.047,.009],[ps.w-.018,ps.h-.023],[.07,ps.h-.038]],c,.081,2,false);
      }
      const backing=(alpha)=>q(outer,spring+R*sin(alpha),side*(3.48-sin(alpha)*R*.115));
      face(m,[v(a,R,side),backing(a),backing(b),v(b,R,side)],tint(c,.87),2);
    }
    const n=m.near?6:1;
    for(let j=0;j<n;j++){
      const z=j*2/n-1,t=z+2/n;
      const base=[v(a,radius,z),v(a,radius,t),v(b,radius,t),v(b,radius,z)];
      if(!m.near)face(m,base,0xb5ab97,2);
      else {
        m.face(...base,0x594d3e);
        const strip=panel(base,0,0);
        const bed={w:strip.w,h:strip.h,point:(u,f,d)=>v(lerp(a,b,f),radius-d,lerp(z,t,u))};
        const w=bed.w,h=bed.h;
        const p=[[.016,.085],[.094,.011],[w-.136,.018],[w-.025,h-.052],[w-.084,h-.011],[.038,h-.028]];
        relief(m,bed,rng,p,tint(choose(rng,ashlar),.84),.082,2,true);
      }
    }
    if(k===count-1) {
      face(m,[v(b,radius,-1),v(b,radius,1),v(b,R,1),v(b,R,-1)],0xc6b99e,3);
      const h=spring+sin(b)*R;
      face(m,[v(b,R,-1),v(b,R,1),q(outer,h,3.23),q(outer,h,-3.23)],0xb9ac91,3);
      if(m.near)for(let j=0;j<6;j++){
        const z=-2.81+1.11*j;
        stone(m,sign*(2.06+.33*rng()),h-.18,z,.32+.254*rng(),.31+.26*rng(),.63,choose(rng,ashlar));
        tuft(m,q(2.24,h-.08,z),.29+.24*rng(),rng,6);
      }
    }
    const x=abs(last[0]);
    m.rect(sign*(x+outer)/2,0,outer-x,7.14,last[1]+.4,first[1]-.01);
  }
  slab(m,sign*1.324,.42,.824,.795,.082,0xbca98e);
  gateSeat(m,sign);
}

// OpenStreetMap w1249798864. Its shared node with road w1083029152
// and crossing with stream w93106121 constrain the two breaks. Current
// carriageway width and a walkable verge take precedence over the old span.
const southWall=[
  [-267.85,155.53,53.1],[-256.19,150.05,47.33],[-244.53,144.57,41.41],[-232.87,139.09,35.42],[-221.21,133.61,30.15],
  [-209.55,128.13,26.25],[-197.9,122.65,22.38],[-186.24,117.17,18.82],[-174.58,111.69,16.54],[-162.92,106.21,14.32],
  [-151.26,100.73,11.95],[-139.6,95.25,9.11],[-132.7,84.67,8],[-125.8,74.08,7.12],[-118.89,63.5,6.38],
  [-111.99,52.92,5.41],[-105.09,42.33,4.34],[-98.19,31.75,3.2],[-91.28,21.17,3.17],[-84.38,10.58,3.31],
  [-77.48,0,3.21],[-64.57,0,1.03],[-51.65,0,-0.19],[24.49,3.71,1.39],
  [31.5,4.78,3.62],[36.74,5.57,5.23],[48.98,7.42,7.88],[61.23,9.28,10.69],[64.96,22.73,10.99],[68.69,36.19,11.3],
  [72.42,49.64,11.15],[83.95,55,13.31],[95.47,60.35,15.12],[107,65.7,16.03],[118.53,71.06,16.42],
  [130.08,72.12,16.91],[141.64,73.17,17.27],[147.61,63.81,19.68],[153.59,54.44,21.96],[159.56,45.08,23.67],
];

function southProfile() {
  const s=southWall.map(([x,z,y],i)=>{
    const a=min(1,max(0,(82-abs(x))/49));
    const end=i===0 || i===southWall.length-1;
    const h=end?1.92:lerp(4.48+.52*sin(1.7*i),10.24+.48*sin(.68*i),a);
    return [x,z,y,4.53+2.53*a,2.53+1.47*a,h];
  });
  const west=[...s.filter(([x])=>x<0),[-38.74,0,-1.05,7.1,3.87,10.12],
    [-29.16,0,-1.2,7.22,4.07,10.53],[-23.4,0,-.92,7.34,3.92,9.53],
    [-20.66,0,-.71,7.13,3.92,8.94],[-17.1,0,-.52,7.15,4.35,5.27],[-14.93,0,-.26,7.23,4.46,2.17]];
  const pier=[[-7.89,0,0,7.04,5.69,3.81],[-7.06,0,0,7.21,5.88,4.66],[-6.47,0,0,7.13,5.98,4.02]];
  const east=[[6.47,.96,0,7.13,5.98,4.36],[8.77,1.33,0,7.28,5.07,6.15],
    [11.71,1.77,.04,7.3,4.71,7.51],[15.23,2.31,.2,7.21,3.8,9.42],
    [19.73,3,.45,7.29,4.1,9.98],...s.filter(([x])=>x>0)];
  return [west,pier,east];
}

// The external wall curls round from the right on the glass plates.
// A tapered end and detached stones leave the actual road open.
function barbican(m) {
  const bend=[];
  for(let i=0;i<=7;i++){
    const a=i*7.9*DEG,r=12.62;
    const h=[7.49,7.16,6.99,6.74,6.31,5.8,4.57,2.51][i];
    bend.push([r*cos(a),4.16+r*sin(a),0,3.84,2.33,h]);
  }
  rampart(m,bend);
  const rng=random(375);
  for(const [i,h] of [[1,.38],[3,.41],[4,.53]]) {
    const [x,z,y,,,H]=bend[i];
    m.frame(x,z,i*7.9*DEG,()=>{
      m.box(.61,0,.85,1.24,y+H-.31,y+H+h,0x8e8772,0,1,1,0x918857);
      if(m.near) {
        for(const off of [-.32,.35])stone(m,.57,y+H+h-.09,off,.58,.19+.14*rng(),.39,choose(rng,ashlar));
        tuft(m,[.55,y+H+h,.14],.49,rng);
      }
    });
  }
}

function fallen(m,items,dry=false) {
  const rng=random(dry?6543:3256);
  for(const [x,z,y,w,d,h]of items) {
    const c=choose(rng,dry?cobbles:ashlar);
    stone(m,x,y-.29,z,w,h+.29,d,c,.16*rng());
    if(h>.23) {
      const ring=Array.from({length:8},(_,k)=>[x+w*.87*cos(k*TAU/8),z+d*.87*sin(k*TAU/8)]);
      m.block(ring,y+h);
    }
    if(!m.near)continue;
    for(let i=0;i<3;i++){
      const a=i*TAU/3;
      const u=x+cos(a)*w*.7,v=z+sin(a)*d*.71;
      stone(m,u,y-.18,v,w*.41,.24+.17*rng(),d*.38,choose(rng,dry?cobbles:ashlar));
      tuft(m,[u,y,v],.19+.4*rng(),rng,4);
    }
  }
}

function outfall(m) {
  // Ragged return stones frame the outlet. No assumption about year-round
  // flow, no artificial water plane or obstruction within the stream line.
  for(const [x,y,w]of [[-14.86,-.31,.58],[-7.84,0,.63]]) {
    const rng=random(642+floor(x));
    for(let i=0;i<8;i++){
      const z=-4.6+i*1.34,top=y+.63-(x< -12?.049*z:0);
      stone(m,x,top-.97,z,w,.91+rng()*.34,.95,choose(rng,ashlar));
      m.rect(x,z,w*1.74,1.54,top+.21);
      if(m.near)tuft(m,[x,top-.16,z],.57,rng);
    }
  }
}
function verge(m,sign) {
  // Adjacent strips have a common edge and end outside the travelled way.
  const rng=random(357+sign),sea=z=>z*(z<0?.154:.058);
  let prev;
  for(let j=0;j<=16;j++){
    const z=j*.84-6.28,x=sign*4.095+sea(z);
    const w=j===0||j===16?.063:.44+.27*rng();
    const edge=k=>[x+k*w,.021,z+rng()*.41];
    const l=edge(-1),r=edge(1);
    if(prev)face(m,[...prev,r,l],tint(0xd4c9b7,.92+.127*rng()),5,1,1,j%2);
    prev=[l,r];
    if(j%4===0)stone(m,x+sign*w,-.11,z,.18,.19,.14,choose(rng,cobbles));
  }
}

export function hwangryongWall(m) {
  const [west,pier,east]=southProfile();
  for(const wall of [west,pier,east])rampart(m,wall);
  projection(m,east,east.findIndex(([x])=>x===31.5),false);
  outfall(m);
  barbican(m);
  for(const sign of [-1,1]) {
    m.frame(sign*3.91,sign>0?.96:0,0,()=>jamb(m,sign));
    if(m.near)verge(m,sign);
  }
  fallen(m,[[-6.79,4.19,0,.74,.71,.62],[-6.44,5.08,0,.64,.45,.65],[6.7,5.29,0,.84,.72,.53],
    [7.62,-3.63,.02,.85,.68,.59],[-6.86,-4.2,0,.82,.65,.53],[-6.68,12.05,-.05,.69,.74,.68],
    [7.96,14.76,0,1.18,.87,.66],[7.21,15.14,0,.74,.86,.64],[6.96,15.9,0,.86,.73,.65]]);
  thicket(m,[[-23,4.7,-.87,1.19],[-28,5.6,-1.41,.84],[-32,4.61,-1.92,1.07],[-16.1,5.3,-.34,.93],
    [-7.2,4.6,0,1.21],[7.36,5.39,0,.85],[8.6,15.34,0,.88],[14,9.2,0,1.11],[12.3,13.05,0,.92],
    [20.6,7.42,.95,.93],[23.9,8.41,1.35,1.27],[34.8,12.85,4.04,.92],[43.6,11.42,6.39,1.18],
    [14.8,-2.9,.17,1.01],[-16.49,-4.53,-.18,.77]]);
  if(!m.near)return;
  const rng=random(2981);
  for(const [x,z,y]of [[-7.56,-4.51,0],[-6.64,4.43,0],[-6.89,6.13,0],[6.67,-3.4,0],[10.17,-2.61,.09],
    [6.6,5.47,0],[7.35,6.12,0],[7.66,14.83,0],[-15.86,-3.91,-.21],[-16.11,4.18,-.46]]) {
    for(let i=0;i<8;i++)tuft(m,[x+rng()-.5,y-.07,z+rng()-.5],.32+.41*rng(),rng,6);
  }
  for(let i=0;i<21;i++) {
    const a=.956*i/21,r=14.44+rng()*.81;
    tuft(m,[r*cos(a),.17*(1-i/18)-.09,4.16+r*sin(a)],.18+.61*rng(),rng,5);
  }
}

// The lines break on Jangdae Hill. Follow w1248091048 in reverse down the
// east slope, then w1248091047 in reverse from the other side of the gap.
const east=[
  [-575.86,96.34,88.52],[-566.41,103.55,87.53],[-556.97,110.76,86.48],[-547.53,117.97,85.24],[-538.08,125.18,83.49],
  [-527.47,128.85,81.75],[-516.87,132.52,80.1],[-506.26,136.19,77.89],[-495.65,139.86,75.49],[-482.94,137.09,73.79],
  [-470.23,134.31,72.22],[-457.53,131.54,68.56],[-444.82,128.76,64.18],[-432.11,125.99,60.59],[-419.76,122.03,58.06],
  [-407.4,118.06,55.62],[-395.05,114.1,52.12],[-382.69,110.14,49.53],[-370.34,106.17,47.82],[-357.99,102.21,46.83],
  [-345.63,98.25,44.96],[-333.28,94.29,43.54],[-320.92,90.32,42.84],[-308.57,86.36,42.9],[-296.95,88.49,41.8],
  [-285.33,90.63,40.19],[-273.71,92.76,38.31],[-260.9,91.54,36.26],[-248.09,90.32,34.33],[-235.28,89.11,32.58],
  [-222.47,87.89,31.03],[-209.66,86.67,29.1],[-195.89,86.7,26.19],[-182.12,86.73,23.58],[-168.35,86.76,21.39],
  [-154.57,86.78,19.07],[-140.8,86.81,17.51],[-127.03,86.84,16.3],[-113.26,86.87,14.51],[-107.43,76.92,13.55],
  [-101.6,66.97,12.62],[-95.77,57.02,11.76],[-89.94,47.07,10.72],[-81.3,38.56,9.61],[-72.66,30.04,8.49],
  [-64.02,21.53,7.04],[-51.13,16.3,5.57],[-38.24,11.06,4.28],[-25.35,5.83,2.59],[-19.8,4.21,1.62],[-15.37,2.92,.86],[-11.97,1.92,.29],[-8.33,.86,.04],[-5.39,0,.02],
];
const west=[
  [5.39,0,-.06],[8.28,.54,-.08],[12.77,1.37,-.19],[17.76,2.29,-.39],[23.51,3.36,-.62],[30.13,4.59,-.81],[42.5,6.88,-0.71],[54.87,9.18,-0.23],[67.24,11.47,0.15],
  [78.5,11.89,0.27],[89.76,12.3,0.52],[101.02,12.72,1.02],[113.84,13.32,1.82],[126.66,13.91,3.01],
  [139.47,14.5,4.33],[152.29,15.1,5.29],[162.33,9.63,5.53],[172.36,4.15,5.28],[182.4,-1.32,5.05],
  [192.43,-6.8,4.8],[202.47,-12.27,4.41],[212.52,-18.62,3.26],[222.58,-24.98,2.27],[232.63,-31.33,1.69],
  [242.4,-32.88,0.85],[252.17,-34.44,-0.21],[266.02,-33.18,-1.45],[279.88,-31.91,-2.89],[293.73,-30.65,-3.63],
  [307.59,-29.39,-3.93],[319.25,-26.26,-4.73],[330.9,-23.13,-5.43],[342.56,-20,-6.01],[352.83,-24.64,-7.69],
  [363.11,-29.27,-9.39],[373.38,-33.91,-10.61],[383.65,-38.55,-11.32],[395.1,-40.7,-12.51],[406.55,-42.84,-15.31],
  [411.05,-48.73,-16.35],[415.54,-54.63,-17.43],[425.14,-60.95,-19.49],[434.75,-67.27,-21.45],[444.35,-73.59,-23.39],
  [455.9,-75.03,-25.09],[467.46,-76.48,-26.45],[477.56,-79.47,-27.51],[487.65,-82.47,-28.44],[497.75,-85.46,-29.36],
  [507.49,-84.35,-30.03],[517.23,-83.24,-30.69],[528.36,-84.7,-31.32],[539.49,-86.16,-31.75],
];

function ridge(m,line,turns) {
  const s=line.map(([x,z,y],i)=>{
    const gap=abs(x)<10;
    const broken=gap || i===0 || i===line.length-1;
    const h=broken?abs(x)<7?2.05:2.41:3.67+.69*sin(x*.09)+.51*sin(i*2.3);
    return [x,z,y,gap?4.14:3.81,broken?1.74:2.03+.24*sin(2*i),h];
  });
  rampart(m,s,true);
  for(const x of turns)projection(m,s,s.findIndex(t=>t[0]===x),true);
}

export function jongjuWall(m) {
  ridge(m,east,[-495.65,-273.71,-113.26]);
  ridge(m,west,[67.24,152.29,342.56,406.55]);
  // No attempt to assign a gate name to the break between the two ways.
  // Loose material and two low, exposed stones flank the clear way through.
  fallen(m,[[-5.34,1.67,0,1.24,.9,.75],[-4.51,2.21,0,.69,.72,.68],[-4.47,.65,0,.66,.81,.54],
    [-4.91,-1.16,0,1.09,.93,.74],[-5.35,-1.98,0,.9,.74,.5],[-6.06,2.43,.02,.65,.56,.61],
    [4.97,-1.39,-.08,.99,.92,.66],[4.21,-.53,-.05,.56,.73,.68],[4.87,.81,-.05,1.15,.85,.57],
    [5.31,1.84,-.01,.93,.62,.62],[6.43,2.27,0,.86,.67,.64],[-8.74,3.13,.12,1.3,.91,.62],
    [-11.8,4.42,.41,1.14,.93,.74],[12.28,3.68,-.09,1.19,.69,.65]],true);
  slab(m,-3.31,1.83,1.02,.77,.116,0xa98a60);
  slab(m,3.43,-1.87,1.03,.76,.077,0xb6a381);
  thicket(m,[[-44.7,16.4,5.22,1.13],[-22.3,8.31,2.37,1.31],[-16.3,5.91,1.21,.92],[-11,5.47,.39,1.05],
    [-6.2,2.8,.03,.78],[-4.36,-1.83,0,.93],[5.9,2.6,-.03,1.01],[9.2,3.5,-.03,1.18],[17,5.1,-.4,.96],
    [21.7,6.6,-.75,1.04],[27.9,7.1,-.8,1.13],[12.3,-2.68,-.45,1.04],[-20.4,1.12,1.6,.86]]);
  if(!m.near)return;
  const rng=random(385);
  for(const [x,z,h]of [[-3.8,2.17,0],[-4.49,-2.48,-.01],[-7.96,3.2,.06],[-9.86,4.34,.11],
    [-12.83,5.33,.58],[-15.32,5.88,1.01],[-18.99,7.22,1.8],[-22.65,8.32,2.38],
    [4.27,-2.1,-.06],[6.72,2.64,-.05],[9.73,3.71,-.07],[12.23,4.44,-.16],
    [16.93,5.04,-.33],[20.73,6.13,-.48],[24.88,7.11,-.68]]){
    for(let j=0;j<10;j++){
      const a=TAU*rng(),r=1.13*rng();
      tuft(m,[x+r*cos(a),h-.11,z+r*sin(a)],.31+rng()*.56,rng,6);
    }
  }
}
