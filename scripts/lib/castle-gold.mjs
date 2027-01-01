// Lotte Castle Gold (2005) in Jamsil, in fine detail: two towers on the plan of an eight pointed star, whose points end
// at different heights in slanted roofs of glass, and between them a low shopping house with a wavy front.
// The place and the points of both towers follow the mapped outline (OpenStreetMap, ODbL). Storeys, slants, the core
// with its helipad, the terraces and the white end walls follow two photographs on Wikimedia Commons, one from above and
// one from the south west (looked at, never copied). The order of the heights on the far sides, the rear of the shops,
// the glass fans on the plaza and lit rooms are estimates. No emblem, no lettering.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { civicYard } from './civic-yard.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max,cos,sin,PI,hypot}=Math;
export const F=3.75, REACH=31, NOTCH=REACH*cos(PI/4)/cos(PI/8), FIRST=-67*PI/180, INNER=.78, DECK=33.5;
// Roofs of the eight points, clockwise from the north east: how high the slant starts at the body of the tower, and the
// same for the second point that stands on a lower one. A slant falls 8 m to its tip.
const EAST=[[143],[112,141],[130,143],[143],[121,141],[141],[114,140],[126,143]];
export const TOWERS=[[48.5,-7,EAST],[-39,-27,[...EAST.slice(5),...EAST.slice(0,5)]]];
export const star=([cx,cz],s=1)=>Array.from({length:16},(_,i)=>{const t=FIRST+(i-1)*PI/8,r=(i%2?REACH:NOTCH)*s;return [cx+r*cos(t),cz+r*sin(t)];});
const FRONT=[[25,33.3],[19,33.5],[10,32.4],[5,29.3],[0,26],[-6,24.6],[-12,21.6],[-17,18],[-22,17.7],[-28,17],[-33,14],[-38,9.6],[-44,5.6]];
const REAR=[[-44,-20],[-17,-44],[26,-28],[26,15]];
export const SHOPS=[...FRONT,...REAR];

export async function castleGold(site) {
  const k=civicKit(site,[['trim',[116,102,70]],['frame',[104,92,64]],['steel',[150,154,154]],['black',[30,28,24]],['white',[178,178,172]],['silver',[134,140,142]],
    ['rail',[142,126,84]],['flat',[96,92,82]],['bulb',[236,232,216],[255,236,200]],['teal',[66,104,102],[14,22,22]]],{glass:0xaa9560,opacity:.32,lights:2.2,units:210});
  const {cell,uv,png,strip,roof,put,world,detail,pane,box,hedge,face,drum}=k, W=world, G=(x,z)=>heightAt(x,z)-site.dem, tops=uv('flat').slice(0,3);
  // Gilded curtain wall, 13 m by four storeys: a row of panes, a closed band and two bright rails at every storey.
  for(let n=0;n<2;n++)cell('gold'+n,n*252,n?494:606,248,176,(u,v,i,j)=>{
    const row=floor(j/44),y=j%44,col=floor(i/20.7),x=i%20.7,room=floor(i/41.4)+row*7+n*31, bar=x<1.2;
    if(y<2||y>=28&&y<30)return pair([140,124,84],[11,10,7]);
    if(y>=30)return pair(bar?[118,103,68]:[94,82,54].map(c=>c*(.94+.12*hash(col+n*13,row))),[5,4,3]);
    const blind=hash(room,8)>.45?.2+.6*hash(room,9):0, q=(y-2)/26, open=hash(col+row*13,n+3)>.95, pale=hash(col*3+row,n+17);
    let day=mix([92,83,61],[58,51,39],q).map(c=>c*(.88+.24*pale)); if(q<blind)day=mix(day,[134,128,112],.45); if(open&&q>.55)day=[28,26,24]; if(bar)day=[122,108,72];
    const lit=hash(room,21)>.7; return pair(day,bar?[8,7,5]:lit?mix([212,184,138],[104,84,56],q).map(c=>c*(q<blind?.62:.9)*(.7+.3*hash(col,row+5))):[8,8,7]);
  });
  // Slanted roofs, a grid of gilded bars over pale glass, 12 m by 9 m.
  cell('slant',252,674,124,90,(u,v,i,j)=>pair(i%15.5<1.6||j%15<1.6?[118,104,68]:mix([98,92,76],[74,66,46],hash(floor(i/15.5),floor(j/15))),[14,12,8]));
  cell('pad',380,674,90,90,(u,v,i,j)=>{const x=i-45,y=j-45,r=hypot(x,y),h=Math.abs(x)<17&&Math.abs(y)<20&&(Math.abs(x)>11||Math.abs(y)<3),sq=max(Math.abs(x),Math.abs(y));return pair(h||r>28&&r<32||sq>38&&sq<41?[150,148,138]:sq>41?[88,82,70]:[112,74,52],[5,4,3]);});
  const P=(name,a,b)=>uv(name,a,a,b,b)[0];
  // Wall whose top runs from yl at its start to yr at its end. The drawing keeps to the storeys, the slant cuts it.
  function wall(p,q,y0,yl,yr,seed=0) {
    const s=strip(W(p),W(q)),L=s.length,H=4*F;
    if(max(yl,yr)-y0<.05)return s;
    if(L>13){const m=[(p[0]+q[0])/2,(p[1]+q[1])/2],y=(yl+yr)/2;wall(p,m,y0,yl,y,seed);wall(m,q,y0,y,yr,seed+3);return s;}
    for(let y=floor((y0+.01)/H)*H,row=0;y<max(yl,yr)-.02;y+=H,row++) {
      let poly=[[0,y],[0,y+H],[L,y+H],[L,y]];
      const cut=(keep)=>{const out=[];poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],m=keep(a),n=keep(b);if(m>=0)out.push(a);if(m*n<0){const t=m/(m-n);out.push(a.map((v,o)=>v+(b[o]-v)*t));}});poly=out;};
      cut(([,b])=>b-y0); cut(([a,b])=>yl+(yr-yl)*a/L-b);
      const name='gold'+(floor(hash(seed,round(y))*2)), shift=hash(seed+5,round(y))>.5;
      const at=([a,b])=>P(name,(shift?a:L-a)/13,1-(b-y)/H);
      for(let i=1;i+1<poly.length;i++){const t=[poly[0],poly[i],poly[i+1]];face(t.map(([a,b])=>s.p(a,b,0)),t.map(at));}
    }
    pane([s.p(0,y0,.05),s.p(0,yl,.05),s.p(L,yr,.05),s.p(L,y0,.05)],'glass');
    detail(()=>{
      for(let y=floor(y0/F+1)*F;y<max(yl,yr);y+=F){const t=(y-yl)/(yr-yl||1),[l,r]=y<=min(yl,yr)?[0,L]:yl>yr?[0,t*L]:[t*L,L];if(r-l>.3){s.surface(l,r,y-.07,y+.07,.16,uv('rail'));s.cap(l,r,y+.07,.05,.16,uv('rail'));}}
      const n=round(L/2.07);for(let i=0;i<=n;i++){const a=L*i/n;s.surface(max(0,a-.04),min(L,a+.04),y0,yl+(yr-yl)*a/L,.1,uv('rail'));}
    });
    return s;
  }
  // Keep each street wall in one piece. Above it use the very same terraces,
  // glass, parapets and landing pad that the near mesh draws.
  const coll=[];
  const local=pts=>pts.map(([x,z])=>[x-site.x,z-site.z]);
  const floorAt=(pts,low,h,fall)=>coll.push({pts,low:+low.toFixed(2),h:+h.toFixed(2),fall});
  const rim=(s,a,b,low,h,d,D)=>{
    const corner=(u,v)=>{const [x,,z]=s.p(u,h,v);return [x,z];};
    floorAt(local([corner(a,d),corner(a,D),corner(b,D),corner(b,d)]),low,h);
  };
  // ---- towers ---------------------------------------------------------------------------------------------------------------------
  TOWERS.forEach(([cx,cz,points],m)=>{
    const c=W([cx,cz]),baseTop=min(...points.map(p=>p[0]))-8;
    floorAt(star([cx,cz]),-5,baseTop);
    for(const [tier,scale] of [[0,1],[1,INNER]]) {
      const ring=star([cx,cz],scale);
      points.forEach((levels,i)=>{
        const hi=levels[tier]; if(hi===undefined)return;
        const lo=hi-8*(tier?.8:1), base=tier?levels[0]-9:-5, A=ring[2*i],T=ring[2*i+1],B=ring[(2*i+2)%16], near=d=>{const q=points[(i+d+8)%8];return tier?q.at(-1):q[0];};
        wall(A,T,base,hi,lo,m*50+i*4+tier); wall(T,B,base,lo,hi,m*50+i*4+tier+2);
        const [a,t,b]=[A,T,B].map(W), up=(p,y)=>[p[0],y,p[1]];
        // The slant is glazed towards the tip, the part behind it is a flat terrace.
        const mid=(p,q,f)=>p.map((v,o)=>v+(q[o]-v)*f), d=hypot(B[0]-A[0],B[1]-A[1])/12;
        face([up(a,hi),up(b,hi),up(t,lo)],[P('slant',0,0),P('slant',min(1,d),0),P('slant',min(1,d)/2,1)]);
        pane([up(a,hi+.06),up(b,hi+.06),up(t,lo+.06)].concat([up(mid(a,t,.5),(hi+lo)/2+.06)]),'skin');
        face([up(c,hi),up(b,hi),up(a,hi)],tops);
        const bottom=tier?base:baseTop;
        floorAt([[cx,cz],B,A],bottom,hi);
        // The first edge is the ridge. The outer point is lower by 8 or 6.4 m.
        const run=hypot(T[0]-(A[0]+B[0])/2,T[1]-(A[1]+B[1])/2);
        floorAt([A,B,T],bottom,hi+.06,[+(hi-lo).toFixed(1),+run.toFixed(3)]);
        if(near(1)<hi)wall(B,[cx,cz],near(1),hi,hi,m*50+i+7); if(near(-1)<hi)wall([cx,cz],A,near(-1),hi,hi,m*50+i+9);
      });
    }
    // Core with the helipad: dark glass under a gilded frame.
    const q=[0,2,4,6].map(i=>{const t=FIRST+i*PI/4;return W([cx+16*cos(t),cz+16*sin(t)]);}), Y=site.h, foot=min(...points.map(p=>p.at(-1)))-.5;
    q.forEach((p,i)=>{const s=strip(p,q[(i+1)%4]),L=s.length; s.surface(0,L,foot,Y-1.3,-.3,uv('black')); s.extrusion(-.1,L+.1,Y-1.3,Y+.05,-1,.15,uv('trim')); s.surface(0,L,foot,146,0,uv('gold0',0,1,.6,.3));
      detail(()=>{for(let a=0;a<=L;a+=L/7)s.extrusion(max(0,a-.12),min(L,a+.12),146,Y-1.3,-.3,.05,uv('rail'));});});
    roof(q,Y-1.4,tops);
    floorAt(local(q),foot,Y-1.4);
    floorAt(local(q.map(([x,z])=>[c[0]+(x-c[0])*.62,c[1]+(z-c[1])*.62])),Y-1.4,Y-.35);
    q.forEach((p,i)=>{
      const s=strip(p,q[(i+1)%4]);
      rim(s,-.1,s.length+.1,Y-1.4,Y+.05,-1,.15);
    });
    { const p=q.map(([a,b])=>[c[0]+(a-c[0])*.62,Y-.35,c[1]+(b-c[1])*.62]); face([p[0],p[3],p[2],p[1]],[P('pad',0,0),P('pad',0,1),P('pad',1,1),P('pad',1,0)]); p.forEach((e,i)=>{const f=p[(i+1)%4];face([[e[0],Y-1.4,e[2]],e,f,[f[0],Y-1.4,f[2]]],uv('steel'));}); }
  });
  // ---- shops ----------------------------------------------------------------------------------------------------------------------
  const h=4.4, IN=[.34,-.94], back=d=>FRONT.map(([a,b])=>[a+IN[0]*d,b+IN[1]*d]);
  // One storey of the wavy front: a closed band, then a strip of glass, silver to the west and gilded to the east.
  function storey(p,q,y,H,gilt,seed) {
    const s=strip(W(p),W(q)),L=s.length,m=y+H*.36;
    for(let a=0,i=0;a<L-.05;a+=12,i++){const e=min(L,a+12);put(s,a,e,y,y+H,-.3,y<1?'lobby':'room'+floor(hash(seed+i,round(y))*8),0,(e-a)/12);}
    pane([s.p(0,y,-.02),s.p(0,y+H,-.02),s.p(L,y+H,-.02),s.p(L,y,-.02)],gilt?'glass':'skin');
    if(y>1)s.extrusion(0,L,y-.25,m,-.3,.12,uv(gilt?'rail':'silver')); else s.extrusion(0,L,H-.35,H,-.3,.2,uv('white'));
    detail(()=>{const n=max(1,round(L/1.5));for(let i=0;i<=n;i++){const a=L*i/n;s.surface(max(0,a-.035),min(L,a+.035),max(y,y>1?m:y),y+H,.02,uv(gilt?'rail':'steel'));}});
  }
  const levels=[[0,0,5],[5.5,5*h,1],[11,6*h+.6,1.65]];
  levels.forEach(([d,y,n],t)=>{
    const f=back(d), ring=[...f,...REAR], top=t?t===1?6*h+.6:DECK:5*h;
    for(let i=0;i+1<f.length;i++){const gilt=t>0||i<4;for(let j=0;j<floor(n);j++)storey(f[i],f[i+1],t?y:j*h,t?top-y:h,gilt,i*3+j);
      const s=strip(W(f[i]),W(f[i+1])); s.extrusion(0,s.length,top-.15,top+.85,-.25,.18,uv(t?'rail':'silver')); if(!t)s.surface(0,s.length,-5,0,-.02,uv('concrete'));}
    for(let i=f.length-1;i<ring.length;i++){const s=strip(W(ring[i]),W(ring[(i+1)%ring.length]));if(!t){s.surface(0,s.length,-5,0,0,uv('concrete'));}k.tiled(s,0,s.length,t?y:0,top+.6,0,t?'slats':'concrete',12,t?2:6);}
    roof(ring.map(W),top,tops);
    floorAt(ring,t?y:-5,top);
    for(let i=0;i+1<f.length;i++){
      const s=strip(W(f[i]),W(f[i+1]));rim(s,0,s.length,top,top+.85,-.25,.18);
    }
    // Planters along the terraces.
    if(t<2)for(let i=1;i<f.length-2;i+=2){
      const a=back(d+2.2),b=back(d+3.4),bed=[a[i],b[i],b[i+1],a[i+1]];
      hedge(bed.map(W).reverse(),top,.9,i+t*20);
      floorAt(bed,top,top+.82);
    }
  });
  { // Shallow gilded dome over the hall between the towers.
    const [x,z]=W([2,-3]), rings=[[14,DECK],[13.4,DECK+2.6],[9.6,DECK+4.4],[4.6,DECK+5.2],[.01,DECK+5.4]];
    const at=(i,r)=>[2+r*cos(2*PI*i/24),-3+r*sin(2*PI*i/24)];
    rings.slice(1).forEach(([R,Y],i)=>{
      const [r,y]=rings[i];
      drum(x,z,y,Y,r,R,i?'slant':'rail','',24);
      // The top fan converges to a centimetre. Keep its inner metre
      // flat (within 2.3 cm) so rounding cannot erase a ridge.
      const inner=max(1,R),run=(r-inner)*cos(PI/24),rise=(Y-y)*(r-inner)/(r-R);
      if(inner!==R)floorAt(Array.from({length:24},(_,j)=>at(j,inner)),DECK,Y-.02);
      for(let j=0;j<24;j++)
        floorAt([at(j,inner),at(j+1,inner),at(j+1,r),at(j,r)],DECK,y+rise,[+rise.toFixed(3),+run.toFixed(3)]);
    });
  }
  // White walls at both ends of the shops, with a tall dark slot of glass.
  for(const [q,Y] of [[[[31.5,31.5],[25,33.8],[20,18.5],[26.5,16.5]],40],[[[-43,6.5],[-49.5,3],[-43,-9],[-36.5,-5.5]],37]]) {
    floorAt(q,5*h,Y);
    const r=q.map(W); box(r,-5,Y,'white','white'); const s=strip(r[0],r[1]),L=s.length; s.surface(L*.36,L*.62,2,Y-2.4,.03,uv('black')); for(let y=5;y<Y-3;y+=3.75)s.surface(L*.36,L*.62,y-.12,y+.12,.05,uv('silver'));
  }
  { // Entrance of the homes at the east tower: a white gate on slim columns before a glass hall.
    const q=[[43.5,29.5],[32,33],[30.5,26],[42,22.5]], r=q.map(W); roof(r,7.6,uv('white').slice(0,3));
    r.forEach((p,i)=>{const s=strip(p,r[(i+1)%4]);s.surface(0,s.length,6.5,7.6,0,uv('white'));s.cap(0,s.length,6.5,0,-1.6,uv('white'));});
    for(const [a,b] of [[43,29],[36.4,31],[32.5,32.2]]){const [x,z]=W([a,b]);drum(x,z,G(x,z)-.3,6.6,.34,.34,'white','',10);}
    storey([42,24.5],[31,27.8],0,6.4,false,77);
  }
  // Glass fans over the stairs down to the station arcade.
  for(const [cx,cz,t0] of [[-43,14,1.75],[13,39,1.35]]) {
    const at=(r,i,y)=>{const t=t0+i*.26,[x,z]=W([cx+r*cos(t),cz+r*sin(t)]);return [x,y,z];}, y=4;
    for(let i=0;i<5;i++){const q=[at(3,i,y+.9),at(3,i+1,y+.9),at(15,i+1,y),at(15,i,y)];face(q,uv('teal'));face([...q].reverse(),uv('teal'));detail(()=>k.beam(at(3,i,y+1),at(15,i,y+.1),.16,'silver'));}
    for(const i of [0,2.5,5]){const p=at(13.5,i,y);k.beam([p[0],G(p[0],p[2])-.2,p[2]],p,.2,'silver');const e=at(3.4,i,y+.8);k.beam([e[0],G(e[0],e[2])-.2,e[2]],e,.2,'silver');}
  }
  const {paving}=civicYard(k,G); paving(site.yard.map(W),'slate');
  const asset=await pack(k,()=>png({colours:256,dither:.6}));
  return {asset,coll};
}
