// Jeoldusan Martyrs' Shrine on the cliff in Hapjeong: museum, chapel and bell
// tower by the architect Lee Hee-tae, 1967.
// Sources: OpenStreetMap way 305398887 (outline), published notes on the design
// (two facade squares of 15 m in three parts each, octagonal granite columns,
// paired columns, convex roof like thatch, round chapel roof like a hat, tower
// like a broad blade where the two meet) and one photograph from the east-south-east.
// Heights and the place of the tower were measured in that photograph.
// Estimates: everything that it does not show, so the west and north sides, the
// nave, the crown of the round roof, the bridge, the stairs, the pilotis and the
// lit rooms. The hill is part of the model, since the elevation grid lacks it.
import { ShapeUtils, Vector2 } from 'three';
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,round,sin,cos,hypot,PI,ceil}=Math;
const X=-5840, Z=2481;
// Museum frame: u along the long side to the north-north-east, v away from the
// east front, zero at the south-east corner of the galleries.
const M=(u,v)=>[14+.507*u-.862*v,10.3-.862*u-.507*v];
// Chapel frame: s from the middle of the round roof to the north, t to the east.
const C=(s,t)=>[-14.6+.465*s+.885*t,15.3-.885*s+.465*t];
const ring=(r,n,from=0,to=360)=>Array.from({length:n+(to-from<360?1:0)},(_,i)=>{const a=(from+(to-from)*i/n)*PI/180;return [r*cos(a),r*sin(a)];});
const FLOOR=[4,9.22], TOP=10.5, EAVE=13.75, RIM=18.1, LAND=5.2;
const LONG=30, DEEP=16.4;
// Edge of the hill top in the chapel frame, clockwise on a map from the north-east.
const HILL=[[27,4],[13.4,4],[13.4,9.3],...ring(10.7,14,62,298),[8,-10.4],[27,-10.2]];
// Landing between the upper gallery and the terrace.
const LINK=[C(8.5,9),C(13.3,8.4),M(-4.3,14),M(-4.3,11.6)];
const box4=(a,b,A,B)=>[[a,B],[a,b],[A,b],[A,B]];   // s or u, then t: clockwise in the chapel frame
const boxM=(u,v,U,V)=>[[u,v],[u,V],[U,V],[U,v]];   // the same in the museum frame

export function place(heightAt) {
  const g=heightAt(X,Z), at=pts=>pts.map(([a,b])=>[fix(a+X),fix(b+Z)]);
  return {
    id:'jeoldusan',name:'절두산 순교성지',english:"Jeoldusan Martyrs' Shrine",gu:'마포구',x:X,z:Z,h:34.4,r:40,
    base:fix(heightAt(X+14,Z)-g),
    tile:'-12_4',
    parcels:[{index:106,was:7,h:3,tint:[150,148,132],at:[-5859.13,2497.34],
      key:'af404082f0108d9b6df19c9a7e4f737fb3b2607b5dd5b7312f6e5a23db749338',
      pts:at(box4(-5,-6,12,3).map(p=>C(...p)))}],
    pins:[{x:fix(X+M(15,8)[0]),z:fix(Z+M(15,8)[1]),h:17.5,name:'절두산 순교성지',english:"Jeoldusan Martyrs' Shrine"}],
  };
}

export async function build(site) {
  const k=kit(site,[['conc',[158,154,143]],['shade',[104,101,94]],['under',[74,71,66]],['cream',[172,167,153]],['iron',[66,70,72]],['step',[150,147,139]],['black',[30,32,34]],['brass',[126,104,62]]],.88,512);
  const {cell,uv,png,strip,face,put,detail}=k, {x,z,base:B}=site;
  const W=([a,b])=>[a+x,b+z], P=(p,y)=>[p[0]+x,B+y,p[1]+z];

  // Drawings.
  const noise=(a,b,q)=>{const i=floor(a),j=floor(b),f=a-i,g=b-j,h=(m,n)=>hash(m+q*13,n+q*7);
    const s=f*f*(3-2*f),t=g*g*(3-2*g);return (h(i,j)*(1-s)+h(i+1,j)*s)*(1-t)+(h(i,j+1)*(1-s)+h(i+1,j+1)*s)*t;};
  cell('brick',0,0,164,116,(u,v,i,j)=>{   // 4 by 2.8 m, 2.5 cm a point
    const row=j>>2, c=floor((i+(row%2)*5)/10), joint=j%4===3||(i+(row%2)*5)%10===9;
    return pair((joint?[122,96,84]:[116,76,66].map(q=>q*(.88+.2*hash(c,row)))),[4,3,3]);
  });
  cell('raw',168,0,124,124,(u,v,i,j)=>{   // concrete cast on boards, 5 by 5 m
    const board=floor(i/6), streak=noise(i/3,j/70,3)*.16+noise(i/9,j/40,5)*.1, line=i%6===0?.94:1, lift=j%60===0?.86:1;
    return pair([148,146,143].map(q=>q*(.8+streak+.05*hash(board,j>59?1:0))*line*lift),[7,7,8]);
  });
  cell('rock',0,120,164,164,(u,v,i,j)=>{   // 9 by 9 m
    const a=i/160*8,b=j/160*8, n=noise(a*1.2,b*2.2,1)*.55+noise(a*3.1,b*5.3,2)*.3+noise(a*8,b*9,4)*.15;
    const crack=Math.abs(noise(a*1.6,b*3,9)-.5)<.025?.66:1;
    const ivy=noise(a*.9,b*.8,11)*.6+noise(a*3.7,b*3.9,12)*.4;
    const stone=[136,129,116].map(q=>q*(.62+.55*n)*crack), leaf=[78,84,56].map(q=>q*(.62+.75*hash(i>>1,j>>1)));
    return pair(ivy>.52?leaf:ivy>.49?mix(stone,leaf,.5):stone,[4,5,4]);
  });
  cell('green',168,128,124,124,(u,v,i,j)=>pair(mix([80,88,56],[106,104,68],noise(i/14,j/14,21)).map(q=>q*(.8+.35*hash(i>>1,j>>1))),[4,5,3]));
  // Painted roof skin, 4 by 4 m, with faint sheet joints and streaks.
  cell('sage',296,0,92,92,(u,v,i,j)=>pair([150,158,134].map(q=>q*(.95+.05*noise(i/7,j/9,31)+.02*hash(i,j))),[5,6,5]));
  cell('disc',392,0,92,92,(u,v,i,j)=>pair([140,138,126].map(q=>q*(.88+.16*noise(i/5,j/16,33))),[5,5,5]));
  // Ribs under the eaves, 3 by 3 m.
  cell('eaves',296,96,60,60,(u,v,i,j)=>pair((i%14<3?[126,120,108]:[94,89,80]).map(q=>q*(.94+.08*hash(i>>2,j>>3))),[14,12,9]));
  // Windows with a papered lattice, 1.25 by 1.7 m.
  for(let n=0;n<4;n++)cell('lat'+n,360+n*36,96,34,46,(u,v,i,j)=>{
    if(i<2||i>27||j<2||j>39)return pair([54,58,58],[8,8,8]);
    const bar=(i-2)%5===4||(j-2)%6===5||i===14||i===15;
    const warm=n===1?[212,186,132]:n===3?[96,84,60]:[9,12,15];
    if(bar)return pair([196,197,188],n===1?[104,84,54]:[14,14,14]);
    return pair(mix([110,124,126],[64,76,80],v),warm);
  });
  // White panels and panes round the foot of the drum, 3 by 2.3 m.
  for(let n=0;n<2;n++)cell('foot'+n,296,160+n*50,76,48,(u,v,i,j)=>{
    const bay=floor(i/24), a=i%24;
    if(a<2||j<2||j>41)return pair([92,96,94],[8,8,8]);
    if(bay===1)return pair(a===12||j===14?[76,82,82]:mix([92,108,112],[52,62,66],v),a===12||j===14?[24,20,14]:n?[206,180,128]:[9,12,15]);
    return pair([176,184,178].map(q=>q*(.95+.05*hash(bay,n))),n?[30,27,20]:[6,7,7]);
  });
  // Narrow coloured windows of the nave, .5 by 4 m.
  for(let n=0;n<2;n++)cell('slit'+n,376+n*24,146,20,112,(u,v,i,j)=>{
    if(i<2||i>13||j%18===0)return pair([64,62,60],[6,6,6]);
    const q=floor(hash((i>>2)+n*9,(j>>3)+n*5)*4), c=[[74,58,78],[92,62,52],[58,74,92],[98,88,58]][q];
    return pair(c,n?c.map(v=>min(255,v*1.75)):c.map(v=>v*.12));
  });
  cell('door',428,146,76,76,(u,v,i,j)=>pair(i%18<2||j<2||j===20||j===21?[74,66,56]:mix([82,90,88],[40,46,46],v),i%18<2||j<2||j===20?[18,14,9]:mix([214,188,136],[140,116,78],v)));
  cell('granite',428,226,60,60,(u,v,i,j)=>pair([164,160,152].map(q=>q*(j%28===0?.86:.9+.12*hash(i,j))),[6,6,6]));
  cell('pave',0,288,124,124,(u,v,i,j)=>pair([146,141,131].map(q=>q*((i+(floor(j/15)%2)*15)%30===0||j%15===0?.84:.94+.09*hash(floor((i+(floor(j/15)%2)*15)/30),floor(j/15)))),[7,6,5]));
  cell('stone',128,288,124,124,(u,v,i,j)=>{   // squared granite of retaining walls, 4 by 4 m
    const row=floor(j/15), o=(i+floor(hash(row,1)*30))%30;
    return pair([150,145,135].map(q=>q*(o<1||j%15===0?.66:.82+.2*hash(floor((i+floor(hash(row,1)*30))/30),row)+.05*hash(i,j))),[5,5,5]);
  });

  // Any flat quad or triangle, turned so that it looks along dir.
  const F=(pts,name,dir,m)=>{
    m??=uv(name);
    const [a,b,c]=pts, p=b.map((v,i)=>v-a[i]), q=c.map((v,i)=>v-a[i]);
    const n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
    if(hypot(...n)<1e-4)return;
    const flip=n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]<0;
    m=m.slice(0,pts.length);
    face(flip?[...pts].reverse():pts,flip?m.reverse():m);
  };
  const UP=[0,1,0], DOWN=[0,-1,0];
  // Part of a drawing that is w by h metres, for clipped pieces.
  const at=(name,a,b)=>{const [p,,q]=uv(name);return [p[0]+(q[0]-p[0])*a,p[1]+(q[1]-p[1])*b];};
  const sides=(pts)=>pts.map((p,i)=>strip(W(p),W(pts[(i+1)%pts.length])));
  const tile=(s,l,r,y,Y,d,name,w,h)=>{for(let a=l;a<r-.02;a+=w)for(let b=y;b<Y-.02;b+=h){const c=min(r,a+w),e=min(Y,b+h);put(s,a,c,B+b,B+e,d,name,0,(c-a)/w,0,(e-b)/h);}};
  // Flat surface of any outline, drawn in squares of w metres.
  const clip=(poly,axis,v,keep)=>{const out=[];poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],a=(p[axis]-v)*keep,b=(q[axis]-v)*keep;
    if(a>=0)out.push(p);if(a*b<0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}});return out;};
  const floorOf=(pts,y,name,w,dir=UP)=>{ // plain local metres
    const tri=ShapeUtils.triangulateShape(pts.map(p=>new Vector2(...p)),[]);
    for(const t of tri){
      const T=t.map(i=>pts[i]), lo=[0,1].map(i=>floor(min(...T.map(p=>p[i]))/w)), hi=[0,1].map(i=>ceil(max(...T.map(p=>p[i]))/w));
      for(let i=lo[0];i<hi[0];i++)for(let j=lo[1];j<hi[1];j++){
        let q=clip(clip(clip(clip(T,0,i*w,1),0,(i+1)*w,-1),1,j*w,1),1,(j+1)*w,-1);
        q=q.filter((p,n)=>{const r=q[(n+1)%q.length];return hypot(p[0]-r[0],p[1]-r[1])>.02;});
        for(let n=1;n<q.length-1;n++){const S=[q[0],q[n],q[n+1]];F(S.map(p=>P(p,y)),0,dir,S.map(p=>at(name,p[0]/w-i,1-(p[1]/w-j))));}
      }
    }
  };
  const solid=(pts,y,Y,c,top=c,under=c)=>{sides(pts).forEach(s=>s.surface(0,s.length,B+y,B+Y,0,uv(c)));
    if(top)F(pts.map(p=>P(p,Y)),top,UP); if(under)F(pts.map(p=>P(p,y)),under,DOWN);};
  const post=(c,r,n,y,Y,name,turn=0)=>{for(let i=0;i<n;i++){const [a,b]=[i,i+1].map(q=>{const t=turn+q*2*PI/n;return [c[0]+r*cos(t),c[1]+r*sin(t)];});
    F([P(a,y),P(a,Y),P(b,Y),P(b,y)],name,[a[0]+b[0]-2*c[0],0,a[1]+b[1]-2*c[1]]);}};
  // Straight beam between two points, w wide. The foot may rise towards the end.
  const beam=(a,b,w,y,Y,c,y1=y)=>{
    const l=hypot(b[0]-a[0],b[1]-a[1]), n=[-(b[1]-a[1])/l*w/2,(b[0]-a[0])/l*w/2], o=(p,q)=>[p[0]+n[0]*q,p[1]+n[1]*q];
    for(const q of [1,-1])F([P(o(a,q),y),P(o(a,q),Y),P(o(b,q),Y),P(o(b,q),y1)],c,[n[0]*q,0,n[1]*q]);
    F([P(o(a,1),y),P(o(a,-1),y),P(o(b,-1),y1),P(o(b,1),y1)],'shade',DOWN);
    F([P(o(a,1),Y),P(o(a,-1),Y),P(o(b,-1),Y),P(o(b,1),Y)],c,UP);
    F([P(o(b,1),y1),P(o(b,1),Y),P(o(b,-1),Y),P(o(b,-1),y1)],c,[b[0]-a[0],0,b[1]-a[1]]);
  };
  const map=(f,pts)=>pts.map(p=>f(...p));

  // ---------------------------------------------------------------- museum
  const IN=2.8, core=boxM(IN,IN,LONG-IN,DEEP-IN);
  const pairs=[5,10,15,20,25], ends=[DEEP/3,DEEP*2/3];
  // Convex roof: inset from the eave, height.
  const O=2.5, prof=[[0,13.98],[.22,14.45],[.7,14.95],[1.5,15.4],[3,15.85],[5.6,16.25],[8.6,16.5]];
  const roofRing=d=>boxM(-O+d,-O+d,LONG+O-d,DEEP+O-d);
  // The eave lifts a little in the middle of each side, like thatch.
  const lift=(t,d)=>.16*(1-(2*t-1)**2)*max(0,1-d/1.4);
  const eaveAt=(d,y)=>roofRing(d).flatMap((p,i,a)=>{const q=a[(i+1)%4], n=i%2?6:4;return Array.from({length:n},(_,j)=>{const t=j/n;return [[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],y+lift(t,d)];});});
  const skin=(a,b,name,dir,w=4)=>{const c=[LONG/2,DEEP/2];
    a.forEach((p,i)=>{const q=a[(i+1)%a.length],r=b[(i+1)%a.length],s=b[i], mid=[(p[0][0]+q[0][0])/2-c[0],(p[0][1]+q[0][1])/2-c[1]];
      const o=M(...mid).map((v,j)=>v-M(0,0)[j]), l=min(1,hypot(q[0][0]-p[0][0],q[0][1]-p[0][1])/w/1.5), side=i<4||i>=10&&i<14;
      F([p,s,r,q].map(e=>P(M(...e[0]),e[1])),name,dir??(side?[o[0],20,o[1]]:[o[0],20,o[1]]),uv(name,l));});};
  prof.slice(1).forEach(([d,y],i)=>skin(eaveAt(...prof[i]),eaveAt(d,y),'sage'));
  floorOf(map(M,roofRing(8.6)),16.5,'sage',4);
  { // Lip, then the ribbed soffit rising to the wall.
    const out=eaveAt(0,13.98), low=eaveAt(.06,EAVE), c=M(LONG/2,DEEP/2);
    out.forEach((p,i)=>{const n=(i+1)%out.length, o=M(...p[0]);F([P(M(...low[i][0]),low[i][1]),P(o,p[1]),P(M(...out[n][0]),out[n][1]),P(M(...low[n][0]),low[n][1])],'cream',[o[0]-c[0],-3,o[1]-c[1]]);});
    skin(low,eaveAt(O+IN,14.6),'eaves',DOWN,3);
  }
  // Raised ridge over two thirds of the length.
  {const r=boxM(1.5,6.2,20.5,10.2); solid(map(M,r),16.1,16.95,'conc',null,null); floorOf(map(M,r),16.95,'sage',4);}
  // Round water spouts.
  for(const [p,q] of [[[8.3,-O+.5],[8.3,-O-.75]],[[20.3,-O+.5],[20.3,-O-.75]],[[LONG+O-.5,5],[LONG+O+.75,5]],[[LONG+O-.5,11.4],[LONG+O+.75,11.4]],[[-O+.5,5],[-O-.75,5]],[[-O+.5,11.4],[-O-.75,11.4]]]){
    const a=M(...p),b=M(...q),l=hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l,(b[0]-a[0])/l],r=.24, e=(c,i)=>{const t=i*PI/4+PI/8;return P([c[0]+n[0]*r*cos(t),c[1]+n[1]*r*cos(t)],14.55+r*sin(t));};
    for(let i=0;i<8;i++){const t=(i+1)*PI/4;F([e(a,i),e(b,i),e(b,i+1),e(a,i+1)],'conc',[n[0]*cos(t),sin(t),n[1]*cos(t)]);}
    for(let i=1;i<7;i++)F([e(b,0),e(b,i),e(b,i+1)],i%2?'shade':'conc',[b[0]-a[0],0,b[1]-a[1]]);
  }

  // Walls of the core: brick in a concrete frame, lattice windows on the lower floor.
  sides(map(M,core)).forEach((s,i)=>{
    const l=s.length, long=i===3||i===1, front=i===3;
    // Piers behind the pairs; front runs from north to south.
    const cuts=long?[0,...pairs.map(p=>front?LONG-IN-p:p-IN).sort((a,b)=>a-b),l]:[0,...ends.map(e=>i===0?e-IN:DEEP-IN-e).sort((a,b)=>a-b),l];
    for(let f=0;f<2;f++){
      const y=FLOOR[f], Y=f?14.7:FLOOR[1]-.25;
      cuts.slice(1).forEach((b,j)=>{
        const a=cuts[j];
        if(!f){
          // Window row, band, brick, beam. Some bays are plain brick.
          const door=!long&&j===1, blank=front?j===4:i===1?j===1||j===4:false, L=a+.18, R=b-.18, w=1.22, m=floor((R-L)/w);
          if(door){tile(s,L,R,y,y+2.6,-.12,'door',2.6,2.6);tile(s,L,R,y+2.6,Y-.5,0,'brick',4,2.8);s.cap(L,R,B+y+2.6,0,-.12,uv('shade'));}
          else{
            const half=front&&j===1?2:m, from=blank?R:R-half*w-(half===m?(R-L-m*w)/2:0), to=from+half*w;
            if(blank)tile(s,L,R,y,y+2.1,0,'brick',4,2.8);
            else{
              tile(s,L,R,y,y+.45,0,'brick',4,2.8);
              if(from>L+.05)put(s,L,from,B+y+.45,B+y+2.1,0,'brick',0,(from-L)/4,0,.59); if(to<R-.05)put(s,to,R,B+y+.45,B+y+2.1,0,'brick',0,(R-to)/4,0,.59);
              for(let q=0;q<half;q++)put(s,from+q*w,from+(q+1)*w,B+y+.45,B+y+2.1,-.16,'lat'+floor(hash(q*3+i*11,j+2)*4));
              s.end(from,B+y+.45,B+y+2.1,0,-.16,uv('shade')); s.end(to,B+y+.45,B+y+2.1,-.16,0,uv('shade'));
              s.cap(from,to,B+y+.45,-.16,0,uv('conc')); s.cap(from,to,B+y+2.1,0,-.16,uv('shade'));
            }
            s.extrusion(L,R,B+y+2.1,B+y+2.55,0,.05,uv('conc'));
            tile(s,L,R,y+2.55,Y-.7,0,'brick',4,2.8);
          }
        }else{
          tile(s,a+.18,b-.18,y,y+1.9,0,'brick',4,2.8);
          s.extrusion(a+.18,b-.18,B+y+1.9,B+y+2.35,0,.05,uv('conc'));
          tile(s,a+.18,b-.18,y+2.35,Y,0,'brick',4,2.8);
        }
      });
      if(!f)s.extrusion(0,l,B+Y-.7,B+Y,0,.06,uv('conc'));
      cuts.forEach((c,j)=>{const e=j===0||j===cuts.length-1, w=e?.55:.18; s.extrusion(max(0,c-w),min(l,c+w),B+y,B+Y-(f?0:.7),0,e?.14:.08,uv('conc'));});
    }
  });
  // Galleries: slab, open slot and heavy rail; twin beams under each pair.
  const gal=boxM(0,0,LONG,DEEP), hole=core;
  const spots=[...pairs.flatMap(u=>[[u,.85,0,1],[u,DEEP-.85,0,-1]]),...ends.flatMap(v=>[[.85,v,1,0],[LONG-.85,v,-1,0]])];
  for(const [n,y] of FLOOR.entries()){
    sides(map(M,gal)).forEach((s,i)=>{
      const l=s.length;
      const gap=n===0&&i===1?[19.1,21]:n===1&&i===0?[11.6,14]:null; // openings for the stair and the bridge
      s.surface(0,l,B+y-.25,B+y,0,uv('conc'));
      for(const [a,b] of gap?[[0,gap[0]],[gap[1],l]]:[[0,l]]){
        s.extrusion(a?a:-.04,b===l?l+.04:b,B+y+.45,B+y+1,-.2,.04,uv('cream'));
        detail(()=>s.extrusion(a,b,B+y+.2,B+y+.26,-.12,-.05,uv('conc')));
        const m=round((b-a)/1.67); for(let q=0;q<=m;q++){const c=min(b-.05,max(a+.05,a+(b-a)*q/m));s.extrusion(c-.05,c+.05,B+y,B+y+.45,-.15,-.03,uv('conc'));}
      }
    });
    // Floor and underside between the edge and the wall.
    gal.forEach((p,i)=>{const q=gal[(i+1)%4],a=hole[i],b=hole[(i+1)%4], L=hypot(q[0]-p[0],q[1]-p[1]), m=round(L/4);
      const g=(e,f,t)=>[e[0]+(f[0]-e[0])*t,e[1]+(f[1]-e[1])*t];
      for(let j=0;j<m;j++){const t=j/m,T=(j+1)/m, Q=[g(p,q,t),g(a,b,t),g(a,b,T),g(p,q,T)].map(e=>M(...e));
        F(Q.map(e=>P(e,y)),'pave',UP,uv('pave',0,.9,.7,0)); F(Q.map(e=>P(e,y-.25)),'shade',DOWN);}
    });
    for(const [u,v,a,b] of spots)for(const o of [-.55,.55]){
      const out=M(u+(a?0:o)-a*.65,v+(b?0:o)-b*.65), inn=M(u+(a?0:o)+a*2,v+(b?0:o)+b*2);
      beam(inn,out,.3,y-.75,y-.25,'conc',y-.5);
    }
    for(const [u,v] of gal.map(([u,v])=>[u,v])){const s=u?-1:1,t=v?-1:1;beam(M(u+s*IN,v+t*IN),M(u+s*.35,v+t*.35),.45,y-1.15,y-.25,'conc',y-.5);}
  }
  // Paired round columns, with a drum at the head and a short end below the slab.
  for(const [u,v,a] of spots)for(const o of [-.55,.55]){
    const c=M(u+(a?0:o),v+(a?o:0));
    post(c,.2,8,FLOOR[0],FLOOR[1]-.7,'conc'); post(c,.2,8,FLOOR[1],14.45,'conc');
    detail(()=>{for(const y of [FLOOR[1]-.95,FLOOR[0]-.95]){post(c,.27,8,y,y+.48,'cream');
      for(const q of [[0,1,2,3],[0,3,4,7],[4,5,6,7]])F(q.map(i=>P([c[0]+.27*cos(i*PI/4),c[1]+.27*sin(i*PI/4)],y)),'shade',DOWN);}});
  }
  // Pilotis: eight-sided granite columns round an open hall with a glazed lobby.
  const legs=[IN,...pairs,LONG-IN].flatMap(u=>[[u,IN],[u,DEEP-IN]]).concat(ends.flatMap(v=>[[IN,v],[LONG-IN,v]]));
  for(const [u,v] of legs){const c=M(u,v);post(c,.62,8,-3,.55,'granite',PI/8);post(c,.46,8,.55,3.3,'granite',PI/8);post(c,.6,8,3.2,3.75,'conc',PI/8);
    const o=Array.from({length:8},(_,i)=>{const t=PI/8+i*PI/4;return [cos(t),sin(t)];});
    detail(()=>{for(let i=0;i<8;i++){const p=o[i],q=o[(i+1)%8],e=(m,r,y)=>P([c[0]+m[0]*r,c[1]+m[1]*r],y);F([e(p,.62,.55),e(p,.46,.55),e(q,.46,.55),e(q,.62,.55)],'step',UP);F([e(p,.46,3.2),e(p,.6,3.2),e(q,.6,3.2),e(q,.46,3.2)],'shade',DOWN);}});}
  floorOf(map(M,core),3.75,'eaves',3,DOWN);
  {const pad=boxM(.9,.9,LONG-.9,DEEP-.9); sides(map(M,pad)).forEach(s=>s.surface(0,s.length,B-4,B+.18,0,uv('step'))); floorOf(map(M,pad),.18,'pave',4);
    sides(map(M,boxM(7.5,5.2,22.5,DEEP-IN))).forEach((s,i)=>{if(i%2)tile(s,0,s.length,.18,3.75,0,'door',3,3.57);else tile(s,0,s.length,.18,3.75,0,'brick',4,2.8);
      detail(()=>s.extrusion(0,s.length,B+3.1,B+3.3,0,.08,uv('conc')));});}
  // Stair to the first gallery on the west side, under the eave.
  const flight=(f,a,b,y,Y,n,rail=true)=>{ // f(along, across) -> frame, across from 0 to 1
    const h=(Y-y)/n, w=(b-a)/n, dir=map(f,[[a,.5],[b,.5]]), back=[dir[0][0]-dir[1][0],0,dir[0][1]-dir[1][1]], over=[f(a,1)[0]-f(a,0)[0],0,f(a,1)[1]-f(a,0)[1]];
    for(let i=0;i<n;i++){const s=a+w*i,e=s+w,t=y+h*(i+1);
      F([P(f(s,0),t-h),P(f(s,0),t),P(f(s,1),t),P(f(s,1),t-h)],'conc',back); F([P(f(s,0),t),P(f(e,0),t),P(f(e,1),t),P(f(s,1),t)],'step',UP);}
    if(rail)for(const q of [0,1])for(const [d,l] of [[-1,.5],[.55,1]]){const o=q?.02:-.02;
      const p=[P(f(a,q+o),y+d),P(f(a,q+o),y+l),P(f(b,q+o),Y+l),P(f(b,q+o),Y+d)], g=[.09,-.09].map(z=>q+(q?-1:1)*z);
      const r=[P(f(a,g[0]),y+d),P(f(a,g[0]),y+l),P(f(b,g[0]),Y+l),P(f(b,g[0]),Y+d)], sg=q?1:-1;
      if(d<0&&l<1){ // stringer
        p[1][1]=B+y+.12;p[2][1]=B+Y+.12;r[1][1]=p[1][1];r[2][1]=p[2][1];}
      F(p,'cream',over.map(v=>v*sg)); F(r,'cream',over.map(v=>-v*sg)); F([p[1],p[2],r[2],r[1]],'cream',UP); F([p[0],p[3],r[3],r[0]],'shade',DOWN);
      F([p[0],p[1],r[1],r[0]],'cream',back); F([p[3],p[2],r[2],r[3]],'cream',back.map(v=>-v));
    }
  };
  flight((s,q)=>M(-s,DEEP+.1+1.9*q),-30,-21.1,.18,FLOOR[0],22);
  solid(map(M,boxM(19,DEEP,21.1,DEEP+2)),FLOOR[0]-.25,FLOOR[0],'conc','pave','shade');
  sides(map(M,boxM(19,DEEP,21.1,DEEP+2))).slice(0,2).forEach(s=>{s.extrusion(0,s.length,B+FLOOR[0]+.45,B+FLOOR[0]+1,-.18,.02,uv('cream'));});
  solid(map(M,boxM(19.4,DEEP+1.4,19.7,DEEP+1.7)),-3,FLOOR[0]-.25,'conc',null,null);

  // ---------------------------------------------------------------- hill
  const hill=map(C,HILL), n=hill.length, area=hill.reduce((s,p,i)=>{const q=hill[(i+1)%n];return s+p[0]*q[1]-p[1]*q[0];},0);
  const line=area>0?hill:[...hill].reverse();   // clockwise with z growing south
  // Finer outline, then four rings down to the foot.
  const fine=line.flatMap((p,i)=>{const q=line[(i+1)%n],l=hypot(q[0]-p[0],q[1]-p[1]),m=max(1,round(l/2.6));return Array.from({length:m},(_,j)=>[p[0]+(q[0]-p[0])*j/m,p[1]+(q[1]-p[1])*j/m]);});
  const N=fine.length, normal=fine.map((p,i)=>{const a=fine[(i+N-1)%N],b=fine[(i+1)%N],l=hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/l,-(b[0]-a[0])/l];});
  const plain=p=>{ // walls stand upright where the museum and the stairs are near
    const s=.465*(p[0]+14.6)-.885*(p[1]-15.3),t=.885*(p[0]+14.6)+.465*(p[1]-15.3);return s>26.6||t>3.7&&s>12?0:s>10&&t<-9?.55:1;};
  const rows=[[TOP-.25,0],[8.3,.5],[7.7,1.9],[4.6,2.2],[3.8,3.5],[.7,4],[-6,4.6]], last=rows.length-1, ledge=[1,3];
  const shell=rows.map(([y,d],r)=>fine.map((p,i)=>{const w=plain(p),e=w*(d+(r?1.5*(hash(i*3+1,(r>>1)*5)-.5)*(r<last?1:.4):0));return [[p[0]+normal[i][0]*e,p[1]+normal[i][1]*e],y+(r&&r<last?w*2*(hash(i,ceil(r/2)*2)-.5):0)];}));
  for(let r=0;r<last;r++)for(let i=0;i<N;i++){
    const j=(i+1)%N,a=shell[r],b=shell[r+1],flat=!plain(fine[i])&&!plain(fine[j]), name=flat?'stone':ledge.includes(r)?'green':'rock';
    const l=hypot(fine[j][0]-fine[i][0],fine[j][1]-fine[i][1]), o=[normal[i][0]+normal[j][0],.6,normal[i][1]+normal[j][1]];
    const span=flat?min(1,l/4):.37, u0=flat?0:(i%5)*.2*.78, m=uv(name,u0,min(1,u0+span),flat?1:(r%2?.98:.52),flat?1-min(1,(a[i][1]-b[i][1])/4):(r%2?.52:.05));
    const q=[P(...b[i]),P(...a[i]),P(...a[j]),P(...b[j])];
    if(flat)F(q,0,o,m);else{F([q[0],q[1],q[2]],0,o,[m[0],m[1],m[2]]);F([q[0],q[2],q[3]],0,o,[m[0],m[2],m[3]]);}
  }
  floorOf(line,TOP,'pave',4);
  // Edge of the terrace: a thin slab and the same rail as at the museum.
  const open=p=>{const s=.465*(p[0]+14.6)-.885*(p[1]-15.3),t=.885*(p[0]+14.6)+.465*(p[1]-15.3);return s>26&&t<-6||t>8.6&&s>8.4&&s<13.5;};
  sides(line).forEach((s,i)=>{
    const l=s.length, p=line[i],q=line[(i+1)%n];
    s.extrusion(0,l,B+TOP-.3,B+TOP,-.2,.18,uv('conc'));
    const runs=[];
    const f=(a)=>[p[0]+(q[0]-p[0])*a/l,p[1]+(q[1]-p[1])*a/l];
    const steps=round(l/.35), ok=Array.from({length:steps},(_,j)=>!open(f((j+.5)*l/steps)));
    ok.forEach((v,j)=>{if(v){if(j&&ok[j-1])runs.at(-1)[1]=(j+1)*l/steps;else runs.push([j*l/steps,(j+1)*l/steps]);}});
    for(const [a,b] of runs){s.extrusion(a,b,B+TOP+.5,B+TOP+1,-.16,.06,uv('cream'));
      const m=max(1,round((b-a)/1.6));for(let j=0;j<m;j++){const c=a+.06+(b-a)*j/m;s.extrusion(c-.05,c+.05,B+TOP,B+TOP+.5,-.1,0,uv('conc'));}}
  });

  // ---------------------------------------------------------------- chapel
  const dirOf=a=>[.465*cos(a)+.885*sin(a),0,-.885*cos(a)+.465*sin(a)], R=(r,a,y)=>P(C(r*cos(a),r*sin(a)),y);
  const seg=36, DR=7.15, step=2*PI/seg;
  const band=(a,A,r,y,q,Y,name,dir,m)=>F([R(r,a,y),R(q,a,Y),R(q,A,Y),R(r,A,y)],name,dir,m);
  for(let i=0;i<seg;i++){
    const a=i*step,A=a+step,d=dirOf(a+step/2),out=[d[0],0,d[2]], hid=cos(a+step/2)>.55&&sin(a+step/2)<.3; // the nave joins here
    if(!hid){
      const two=i%2;
      band(a,A,DR-.12,TOP,DR-.12,TOP+2.3,'foot0',out,uv('foot'+floor(hash(i,41)*2),two?.33:0,two?.66:.33));
      band(a,A,DR-.12,TOP+2.3,DR+.1,TOP+2.3,'shade',DOWN); band(a,A,DR+.1,TOP+2.3,DR+.1,TOP+2.75,'conc',out); band(a,A,DR+.1,TOP+2.75,DR,TOP+2.75,'conc',UP);
      const w=DR*step/4, u=(i%3)*w;
      band(a,A,DR,TOP+2.75,DR,TOP+5.55,'brick',out,uv('brick',u,u+w)); band(a,A,DR,TOP+5.55,DR,17.35,'brick',out,uv('brick',u,u+w,1,.53));
    }
    // Brim: underside, rounded rim, then the slow rise to the crown.
    band(a,A,DR-.1,17.25,9.05,17.8,'eaves',DOWN,uv('eaves',0,.4));
    const rim=[[9.05,17.8],[9.3,17.92],[9.3,18.18],[9,18.42],[7.6,18.72],[5.6,18.98],[3.1,19.2]];
    rim.slice(1).forEach((p,q)=>{const e=rim[q],n=[p[1]-e[1],e[0]-p[0]];band(a,A,...e,...p,'disc',[out[0]*n[0],n[1]||.01,out[2]*n[0]],uv('disc',(i%4)*.25,(i%4)*.25+.25,1-q/6,1-(q+1)/6));});
    if(i%2===0){const E=a+2*step,w=dirOf(a+step);
      band(a,E,2.75,19.1,2.75,19.6,'lat0',w,uv('lat'+(i%4?0:1),0,1,.9,.5)); band(a,E,2.75,19.6,3.05,19.6,'shade',DOWN); band(a,E,3.05,19.6,3.05,19.78,'conc',w);
      band(a,E,3.05,19.78,1.3,20.1,'disc',UP); F([R(1.3,a,20.1),R(.02,a,20.16),R(1.3,E,20.1)],'disc',UP);}
  }
  // Nave: brick between concrete fins with tall narrow windows, a shallow vault above.
  const S0=5, S1=20.5, T0=-8, T1=1.2, NH=16.5, wallN=map(C,box4(S0,T0,S1,T1));
  sides(wallN).forEach((s,i)=>{
    const l=s.length;
    if(i===0)return;
    if(i===2){ // entrance under the porch
      const m=l/2; tile(s,0,m-2.9,TOP,NH,0,'brick',4,2.8); tile(s,m+2.9,l,TOP,NH,0,'brick',4,2.8);
      put(s,m-2.9,m,B+TOP,B+TOP+2.9,-.3,'door'); put(s,m,m+2.9,B+TOP,B+TOP+2.9,-.3,'door');
      s.extrusion(m-2.9,m+2.9,B+TOP+2.9,B+TOP+3.35,-.3,.25,uv('conc'));
      for(let q=0;q<7;q++)put(s,m-2.9+q*5.8/7+.12,m-2.9+(q+1)*5.8/7-.12,B+TOP+3.35,B+NH,-.1,'slit'+(q%3?0:1),0,1,0,.66);
      for(let q=0;q<=7;q++){const c=m-2.9+q*5.8/7;s.extrusion(c-.12,c+.12,B+TOP+3.35,B+NH,-.1,.12,uv('conc'));}
      for(const e of [-2.9,2.9])s.extrusion(m+e-.15,m+e+.15,B+TOP,B+TOP+3.35,-.3,.2,uv('conc'));
      return;
    }
    const bays=6,w=l/bays;
    for(let q=0;q<bays;q++){const a=q*w,c=a+w/2;
      tile(s,a,c-.27,TOP,NH,0,'brick',4,2.8);tile(s,c+.27,a+w,TOP,NH,0,'brick',4,2.8);
      tile(s,c-.27,c+.27,TOP,TOP+1,0,'brick',4,2.8); put(s,c-.27,c+.27,B+TOP+1,B+TOP+5,-.25,'slit'+(hash(q,i)>.6?1:0)); s.surface(c-.27,c+.27,B+TOP+5,B+NH,0,uv('conc'));
      s.end(c-.27,B+TOP+1,B+TOP+5,0,-.25,uv('shade'));s.end(c+.27,B+TOP+1,B+TOP+5,-.25,0,uv('shade'));s.cap(c-.27,c+.27,B+TOP+1,-.25,0,uv('conc'));
      if(q)s.extrusion(a-.16,a+.16,B+TOP,B+NH,0,.22,uv('conc'));}
    s.extrusion(0,l,B+TOP,B+TOP+.4,0,.1,uv('conc'));
  });
  { // Vault with deep eaves; it runs in under the round roof.
    const a0=T0-1.5,a1=T1+1.1,mid=(a0+a1)/2,half=(a1-a0)/2, from=3.4,to=S1+3.6, m=8, arcY=t=>16.6+1.35*(1-((t-mid)/half)**2), pts=Array.from({length:m+1},(_,i)=>a0+(a1-a0)*i/m), Q=(s,t,y)=>P(C(s,t),y);
    const ln=5;
    for(let i=0;i<m;i++){const [t,T]=[pts[i],pts[i+1]];
      for(let j=0;j<ln;j++){const s=from+(to-from)*j/ln,e=from+(to-from)*(j+1)/ln;
        F([Q(s,t,arcY(t)+.3),Q(e,t,arcY(t)+.3),Q(e,T,arcY(T)+.3),Q(s,T,arcY(T)+.3)],'disc',UP,uv('disc',(i%3)/3,(i%3+1)/3));
        F([Q(s,t,arcY(t)),Q(e,t,arcY(t)),Q(e,T,arcY(T)),Q(s,T,arcY(T))],'eaves',DOWN);}
      F([Q(to,t,arcY(t)),Q(to,t,arcY(t)+.3),Q(to,T,arcY(T)+.3),Q(to,T,arcY(T))],'cream',[.465,0,-.885]);
      const lo=max(t,T0),hi=min(T,T1);if(hi-lo>.05)F([Q(S1,lo,NH-.02),Q(S1,lo,arcY(lo)),Q(S1,hi,arcY(hi)),Q(S1,hi,NH-.02)],'conc',[.465,0,-.885]);
    }
    for(const [t,d] of [[a0,-1],[a1,1]])F([Q(from,t,16.6),Q(from,t,16.9),Q(to,t,16.9),Q(to,t,16.6)],'cream',[.885*d,0,.465*d]);
    for(const t of [T0+.3,T0+1.25,T1-1.25,T1-.3])post(C(to-.8,t),.22,8,TOP,arcY(t)+.03,'conc');
    // Tops of the side walls up to the vault.
    for(const [t,d] of [[T0,-1],[T1,1]])F([Q(S0,t,NH-.02),Q(S0,t,arcY(t)+.02),Q(S1,t,arcY(t)+.02),Q(S1,t,NH-.02)],'conc',[.885*d,0,.465*d]);
  }
  // Low wing between the round chapel and the tower.
  {
    const r=box4(4.2,1,12.6,7.2), pts=map(C,r);
    sides(pts).forEach((s,i)=>{if(i===1)return;const l=s.length;
      if(i===3){const w=l/3;for(let q=0;q<3;q++)put(s,q*w,(q+1)*w,B+TOP,B+TOP+2.6,-.1,q===1?'door':'foot'+(q>>1));s.extrusion(0,l,B+TOP+2.6,B+TOP+3,-.1,.1,uv('conc'));tile(s,0,l,TOP+3,15.2,0,'brick',4,2.8);}
      else tile(s,0,l,TOP,15.2,0,'brick',4,2.8);});
    const e=map(C,box4(3.6,1,13.3,8.2)); solid(e,15.2,15.5,'cream',null,'shade'); floorOf(e,15.5,'disc',4);
  }
  // Steps from the upper gallery to the terrace.
  flight((s,q)=>M(-s,11.6+2.4*q),0,4.3,FLOOR[1],TOP,8);
  F([[0,11.6],[0,14],[-4.3,14],[-4.3,11.6]]
    .map((p,i)=>P(M(...p),i<2?FLOOR[1]-.3:TOP-.3)),'shade',DOWN);

  solid(LINK,TOP-.3,TOP,'conc','pave','shade');
  {const [a,b]=[LINK[3],LINK[0]],s=strip(W(a),W(b)),l=s.length; s.extrusion(.1,l,B+TOP+.5,B+TOP+1,-.2,.02,uv('cream')); for(const c of [.2,l/2,l-.2])s.extrusion(c-.05,c+.05,B+TOP,B+TOP+.5,-.14,-.04,uv('conc'));}

  // ---------------------------------------------------------------- stairs from the north
  {
    const E=36.5, a=33.2, w0=-10, w1=-6.3;
    // Planted shelf and landing, then two flights along its sides.
    const low=[[27,5.4],[27,w0],[E,w0],[E,-5.6],[a,-5.6],[a,5.4]];
    const pts=map(C,low); sides(pts).forEach((s,i)=>{if(i)tile(s,0,s.length,-4,LAND,0,'stone',4,4);});
    floorOf(map(C,[[27.2,5.4],[27.2,w1],[a,w1],[a,5.4]]),LAND+.02,'green',5); floorOf(map(C,box4(a,w0,E,-5.6)),LAND+.02,'pave',4); floorOf(map(C,box4(27,w0,a,w1)),LAND,'pave',4);
    flight((s,q)=>C(a+(E-a)*(1-q),-s),-5.4,5.6,0,LAND,30); 
    flight((s,q)=>C(-s,w0+(w1-w0)*q),-a+.2,-27,LAND,TOP,30);
    // Solid sides below the steps.
    for(const [f,p,q,y,Y] of [[t=>C(E,t),5.4,-5.6,0,LAND],[s=>C(s,w0),a-.2,27,LAND,TOP],[s=>C(s,w1),a-.2,27,LAND,TOP]]){
      const mm=4;for(let j=0;j<mm;j++){const c=p+(q-p)*j/mm,e=p+(q-p)*(j+1)/mm,h=v=>y+(Y-y)*(v-p)/(q-p), lowY=y?LAND-.1:-4;
        const A=f(c),D=f(e), out=[(A[0]+D[0])/2-C(30,-8.15)[0],0,(A[1]+D[1])/2-C(30,-8.15)[1]];
        F([P(A,lowY),P(A,h(c)-.1),P(D,h(e)-.1),P(D,lowY)],0,out,uv('stone',0,.68,.95,max(0,.95-(h(e)-lowY)/8)));}
    }
    const s=sides(map(C,box4(a,w0,E,-5.6)));
    for(const i of [1,2])s[i].extrusion(0,s[i].length,B+LAND+.4,B+LAND+1,-.2,.02,uv('cream'));
    const e=sides(map(C,box4(27.1,w1,a,5.4)));e[3].extrusion(0,e[3].length,B+LAND,B+LAND+.5,-.2,.02,uv('cream'));
  }

  // ---------------------------------------------------------------- bell tower
  {
    const v0=18.75,v1=20.35,hu=-.8,hy=29.3,hr=.74,q=1.15, foot=0;
    const T=(u,y,v)=>P(M(u,v),y), shape=[[-5.9,foot],[-5.9,31.9],[-1,32.15],[.3,32.2],[1,31.9],[1.75,31.2],[2.35,30.2],[2.7,29.1],[3.4,22.3],[5,8],[5.4,foot]];
    const cols=[-5.9,hu-q,hu+q,5.6], ys=[0,5,10,15,20,24.6,hy-q,hy+q,33];
    const e=M(0,0),o=M(0,-1),fr=[o[0]-e[0],0,o[1]-e[1]];
    for(const [v,d] of [[v0,fr],[v1,fr.map(c=>-c)]])for(let i=0;i<3;i++)for(let j=0;j<ys.length-1;j++){
      const uvs=(a,b)=>at('raw',min(1,max(0,(a-cols[i])/5)),1-min(1,(b-ys[j])/5));
      if(i===1&&j===6){ // square with the round hole
        const m=24,sq=t=>{const c=cos(t),s=sin(t),f=q/max(Math.abs(c),Math.abs(s));return [hu+c*f,hy+s*f];},ci=t=>[hu+hr*cos(t),hy+hr*sin(t)];
        for(let g=0;g<m;g++){const a=g*2*PI/m+PI/4,b=a+2*PI/m,Q=[ci(a),sq(a),sq(b),ci(b)];F(Q.map(p=>T(p[0],p[1],v)),0,d,Q.map(p=>uvs(...p)));}
        continue;
      }
      let c=clip(clip(clip(clip(shape,0,cols[i],1),0,cols[i+1],-1),1,ys[j],1),1,ys[j+1],-1);
      c=c.filter((p,n)=>{const r=c[(n+1)%c.length];return hypot(p[0]-r[0],p[1]-r[1])>.02;});
      for(let g=1;g<c.length-1;g++){const Q=[c[0],c[g],c[g+1]];F(Q.map(p=>T(p[0],p[1],v)),0,d,Q.map(p=>uvs(...p)));}
    }
    for(let g=0;g<24;g++){const [a,b]=[g,g+1].map(i=>i*PI/12),p=[hu+hr*cos(a),hy+hr*sin(a)],r=[hu+hr*cos(b),hy+hr*sin(b)],t=(a+b)/2,ax=[M(1,0)[0]-e[0],M(1,0)[1]-e[1]];
      F([T(...p,v0),T(...p,v1),T(...r,v1),T(...r,v0)],'conc',[-ax[0]*cos(t),-sin(t),-ax[1]*cos(t)]);}
    // Narrow edges.
    shape.slice(0,-1).forEach((p,i)=>{const r=shape[i+1],l=hypot(r[0]-p[0],r[1]-p[1]),m=ceil(l/5),ax=[M(1,0)[0]-e[0],M(1,0)[1]-e[1]];
      const nx=-(r[1]-p[1])/l,ny=(r[0]-p[0])/l;
      for(let j=0;j<m;j++){const g=(t)=>[p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t],a=g(j/m),b=g((j+1)/m);
        F([T(...a,v1),T(...b,v1),T(...b,v0),T(...a,v0)],0,[ax[0]*nx,ny,ax[1]*nx],uv('raw',0,.32,1,1-min(1,l/m/5)));}});
    // Bell in the round opening.
    detail(()=>{const b=M(hu,(v0+v1)/2);post(b,.3,8,hy-.42,hy+.1,'brass');post(b,.17,8,hy+.1,hy+.34,'brass');post(b,.04,4,hy+.34,hy+hr,'iron');});
    // Cross on the south corner.
    const cu=-5.55,cv=(v0+v1)/2; solid(map(M,boxM(cu-.13,cv-.13,cu+.13,cv+.13)),31.7,34.4,'iron','iron',null);
    solid(map(M,boxM(cu-.12,cv-.95,cu+.12,cv+.95)),33.05,33.3,'iron','iron','iron');
  }

  const asset=await pack(k,png), loc=(f,pts)=>f?map(f,pts):pts, body=(f,pts,low,h)=>({pts:loc(f,pts).map(p=>p.map(fix)),low:fix(B+low),h:fix(B+h)});
  const coll=[body(M,core,3.75,16.5),body(M,boxM(7.5,5.2,22.5,DEEP-IN),-3,3.75),body(M,boxM(.9,.9,LONG-.9,DEEP-.9),-4,.18),
    ...FLOOR.map(y=>body(M,gal,y-.25,y)),body(M,roofRing(1.2),14.2,15.4),
    ...FLOOR.flatMap((y,n)=>[body(M,boxM(0,0,.2,n?DEEP-4.8:DEEP),y,y+1),...(n?[body(M,boxM(0,14,.2,DEEP),y,y+1)]:[]),...(n?[body(M,boxM(0,DEEP-.2,LONG,DEEP),y,y+1)]:[body(M,boxM(0,DEEP-.2,19.1,DEEP),y,y+1),body(M,boxM(21,DEEP-.2,LONG,DEEP),y,y+1)]),body(M,boxM(0,0,LONG,.2),y,y+1),...(n?[body(M,boxM(LONG-.2,0,LONG,DEEP),y,y+1)]:[body(M,boxM(LONG-.2,0,LONG,DEEP),y,y+1)])]),
    ...legs.map(([u,v])=>body(M,boxM(u-.45,v-.45,u+.45,v+.45),-3,3.75)),
    body(null,line,-6,TOP),body(C,ring(DR,20).map(([a,b])=>[a,b]),TOP,17.3),body(C,ring(9.2,20),17.7,18.6),
    body(C,box4(S0,T0,S1,T1),TOP,17.4),body(C,box4(4.2,1,12.6,7.2),TOP,15.5),
    body(M,boxM(-5.9,18.75,4.9,20.35),-1,14),body(M,boxM(-5.9,18.75,2.9,20.35),14,32),
    body(null,LINK,TOP-.3,TOP),body(C,box4(27,-10,36.5,-5.6),-4,LAND),body(C,box4(27,-6.3,33.2,5.4),-4,LAND),
    ...Array.from({length:10},(_,i)=>body(C,box4(33.2,5.4-1.1*(i+1),36.5,5.4-1.1*i),-4,LAND*(i+1)/10)),
    ...Array.from({length:10},(_,i)=>body(C,box4(33-.6*(i+1),-10,33-.6*i,-6.3),LAND-.1,LAND+(TOP-LAND)*(i+1)/10)),
    ...Array.from({length:7},(_,i)=>body(M,boxM(30-8.9/7*(i+1),DEEP+.1,30-8.9/7*i,DEEP+2),FLOOR[0]*i/7-.2,.18+(FLOOR[0]-.18)*(i+1)/7)),body(M,boxM(19,DEEP,21.1,DEEP+2),3.75,FLOOR[0]),
    ...Array.from({length:3},(_,i)=>body(M,boxM(-4.3/3*(i+1),11.6,-4.3/3*i,14),FLOOR[1]-.3,FLOOR[1]+(TOP-FLOOR[1])*(i+1)/3))];
  // Rings of the collision bodies are clockwise too.
  for(const c of coll){let s=0;c.pts.forEach((p,i)=>{const q=c.pts[(i+1)%c.pts.length];s+=p[0]*q[1]-p[1]*q[0];});if(s<0)c.pts.reverse();}
  const far=[farBlock(map(M,boxM(-1.5,-1.5,LONG+1.5,DEEP+1.5)),16.2,0x8a8b7a),farBlock(map(C,box4(-7.6,-7.6,7.6,7.6)),18.4,0x7d6a5e),farBlock(map(C,box4(5,-9.5,24,2)),17.4,0x7d6a5e),farBlock(map(M,boxM(-5.9,18.75,3.4,20.35)),33,0x8c8a88)];
  return {asset,coll,far};
}
