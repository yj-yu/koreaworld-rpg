// LS Yongsan Tower (1985) in fine detail: a white star of three wings that steps back three storeys at a time towards
// the middle. The parts and their order of height are mapped (OpenStreetMap, ODbL). Storeys, ribbons, the belt of
// louvres and the openings at the foot follow one photograph on Wikimedia Commons (looked at, never copied).
// The bowl round the helipad and the glazed slope behind the south front were
// seen on satellite imagery. The walls away from the avenue, sizes on the roof, forecourt and lit rooms are estimates. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { civicYard } from './civic-yard.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max,hypot,abs}=Math;
const F=4.5, BELT=14, EXTRA=2.2, FOOT=4;                  // storey, first storey above the louvres, their height, plain storeys
export const levelOf=j=>j*F+(j>=BELT?EXTRA:0), LIP=1.1;
// Outline metres east and south of the middle, storeys. Neighbours share their corners.
export const PARTS=[
  [16,[[-35.5,22.1],[-39.7,28.2],[-33.8,32.7],[-23.4,31]]],
  [19,[[-30.8,15.5],[-35.5,22.1],[-23.4,31],[-11.6,29.1]]],
  [22,[[-26.4,9.5],[-30.8,15.5],[-11.6,29.1],[.4,27.2]]],
  [22,[[-20.5,-11.7],[-29.1,-10.3],[-27.8,-1.2]]],
  [25,[[-26.4,9.5],[-27.8,-1.2],[-20.5,-11.7],[-11.7,-13],[-3.6,-14],[6.1,-15.2],[16.1,-16.4],[25.5,-17.5],[43.3,-6.1],[39.9,-1.2],[43.7,20.1],[24.1,23.4],[.4,27.2]]],
  [22,[[36,-18.7],[25.5,-17.5],[43.3,-6.1],[46.9,-11.4]]],
  [19,[[45.3,-19.8],[36,-18.7],[46.9,-11.4],[50.7,-16.8]]],
];
const clockwise=q=>{let a=0;q.forEach(([x,z],i)=>{const [u,v]=q[(i+1)%q.length];a+=x*v-u*z;});return a>0?q:[...q].reverse();};
const inside=(q,x,z)=>{let hit=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const [a,b]=q[i],[c,d]=q[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;}return hit;};

export async function lsYongsan(site) {
  const k=civicKit(site,[['trim',[166,168,170]],['frame',[150,156,162]],['steel',[140,144,146]],['black',[24,27,32]],['white',[186,188,190]],['lip',[70,72,76]],
    ['bulb',[236,232,216],[255,236,200]],['blue',[58,92,132],[20,26,34]],['green',[84,122,96]],['name',[48,56,72],[226,228,232]]],{glass:0x35537c,opacity:.62,lights:3.2,units:240});
  const {cell,uv,png,strip,roof,put,write,world,detail,pane,box,beam,hedge,drum,face}=k;
  // Six panes wide by the 2.95 m of wall between two ribbons, in four courses.
  cell('sheet',252,516,240,62,(u,v,i,j)=>pair([182,184,186].map(c=>c*(i%40<.9||j%15.5<.9?.84:.965+.05*hash(floor(i/40),floor(j/15.5)+3))),[5,5,6]));
  cell('vent',252,580,240,52,(u,v,i,j)=>pair(i%40<1.6||j<1||j>50?[176,178,180]:[132,134,134].map(c=>c*(j%4<1.3?.7:1)*(.94+.1*hash(floor(i/40),2))),[4,4,5]));
  cell('louvre',252,634,240,60,(u,v,i,j)=>pair([146,112,92].map(c=>c*(j%6<2?.62:1)*(.92+.14*hash(i>>3,floor(j/6)))),[5,4,4]));
  const G=(x,z)=>heightAt(x,z)-site.dem, parts=PARTS.map(([n,q])=>[n,clockwise(q)]), tops=uv('deck').slice(0,3), W=world;
  const topOf=n=>levelOf(n-1)+F+LIP, deckOf=n=>levelOf(n-1)+F;
  const sheet=(s,a,b,n,y,Y)=>{for(let i=0;i<n;i+=6){const m=min(6,n-i),w=(b-a)/n;put(s,a+i*w,a+(i+m)*w,y,Y,0,'sheet',0,m/6,0,min(1,(Y-y)/2.95));}};
  // One piece of wall from storey lo to storey hi. l0 and l1 say whether it ends at a corner, where the last pane is black.
  function wall(s,lo,hi,{n=max(1,round(s.length/1.95)),ends=[1,1],seed=0,from=lo?-LIP:0}={}) {
    const L=s.length,w=L/n;
    for(let j=lo;j<hi;j++) {
      const y=levelOf(j)+1.35,Y=y+1.55, up=j+1<hi?levelOf(j+1)+1.35-(j+1===BELT?EXTRA:0):topOf(hi);
      if(j===lo)sheet(s,0,L,n,lo?levelOf(j)+(j===BELT?-EXTRA:0):levelOf(0),y);
      sheet(s,0,L,n,Y,up);
      if(j+1===BELT&&j+1<hi)for(let i=0;i<n;i+=6){const m=min(6,n-i);put(s,i*w,(i+m)*w,up,up+EXTRA,-.06,'vent',0,m/6);}
      const a=ends[0]?w:0,b=L-(ends[1]?w:0); if(ends[0])s.surface(0,w,y,Y,0,uv('black')); if(ends[1])s.surface(L-w,L,y,Y,0,uv('black'));
      if(b-a<.1)continue;
      for(let c=a,i=0;c<b-.05;c+=12,i++){const e=min(b,c+12);put(s,c,e,y,Y,-.5,'room'+floor(hash(seed+i,j+3)*8),0,(e-c)/12,.12,.66);}
      s.cap(a,b,y,-.5,0,uv('trim')); pane([s.p(a,y,-.04),s.p(a,Y,-.04),s.p(b,Y,-.04),s.p(b,y,-.04)],'glass');
      detail(()=>{for(let i=ends[0]?1:0;i<=n-(ends[1]?1:0);i++){const c=i*w;s.surface(max(0,c-.035),min(L,c+.035),y,Y,.01,uv('frame'));}s.surface(a,b,y-.04,y+.05,.03,uv('frame'));s.surface(a,b,Y-.05,Y+.04,.03,uv('frame'));});
    }
  }
  // Every edge of every part, cut where a corner of another part lies on it. The storeys below the neighbour stay inside.
  const nodes=[...new Map(parts.flatMap(([,q])=>q).map(p=>[p.join(),p])).values()], foot=[];
  parts.forEach(([n,q],m)=>q.forEach((p,i)=>{
    const e=q[(i+1)%q.length],L=hypot(e[0]-p[0],e[1]-p[1]),u=[(e[0]-p[0])/L,(e[1]-p[1])/L];
    const on=nodes.map(c=>[(c[0]-p[0])*u[0]+(c[1]-p[1])*u[1],abs((c[0]-p[0])*u[1]-(c[1]-p[1])*u[0])]).filter(([t,d])=>d<.25&&t>.3&&t<L-.3).map(v=>v[0]).sort((a,b)=>a-b);
    [0,...on].forEach((t,o,all)=>{
      const T=all[o+1]??L,mid=(t+T)/2,out=[p[0]+u[0]*mid+u[1]*.4,p[1]+u[1]*mid-u[0]*.4],near=parts.find(([,r],j)=>j!==m&&inside(r,...out)),lo=near?.[0]??0;
      if(lo>=n)return;
      const at=v=>[p[0]+u[0]*v,p[1]+u[1]*v],s=strip(W(at(t)),W(at(T)));
      if(lo)return wall(s,lo,n,{seed:m*7+i});
      foot.push({s,n,mid:at(mid),i:foot.length});
    });
    // Coping, and the back of the parapet.
    const s=strip(W(p),W(e)); s.extrusion(0,L,topOf(n)-.02,topOf(n)+.1,-.35,.05,uv('lip')); strip(W(e),W(p)).surface(0,L,deckOf(n),topOf(n),-.35,uv('trim'));
  }));
  parts.forEach(([n,q])=>roof(q.map(W),deckOf(n),tops));
  // Is the wall a straight run of its neighbour? Then no black pane between them.
  const joins=(a,b)=>a&&b&&abs(a.dx*b.dz-a.dz*b.dx)<.12&&a.dx*b.dx+a.dz*b.dz>0;
  const meets=(x,at,end)=>foot.find(f=>f!==x&&hypot(f.s.p(end?0:f.s.length,0)[0]-at[0],f.s.p(end?0:f.s.length,0)[2]-at[2])<.1);
  // Openings of the lower storeys. y and Y in storeys.
  function hole(s,a,b,y,Y,{room='',cols=round((b-a)/2),rows=1,back=1,lobby=false}={}) {
    const lo=y*F+.3,hi=Y*F-.3,m=max(1,round(Y-y));
    for(let c=a,i=0;c<b-.05;c+=12,i++){const e=min(b,c+12);for(let r=0;r<m;r++)put(s,c,e,lo+(hi-lo)*r/m,lo+(hi-lo)*(r+1)/m,.03,lobby?'lobby':'room'+floor(hash(i+r*3,a)*8),0,(e-c)/12);}
    pane([s.p(a,lo,.09),s.p(a,hi,.09),s.p(b,hi,.09),s.p(b,lo,.09)],'glass');
    for(const [l,r,q,Q] of [[a-.1,b+.1,lo-.1,lo+.05],[a-.1,b+.1,hi-.05,hi+.1],[a-.1,a+.05,lo,hi],[b-.05,b+.1,lo,hi]])s.surface(l,r,q,Q,.13,uv('frame'));
    detail(()=>{for(let i=1;i<cols;i++){const c=a+(b-a)*i/cols;s.surface(c-.04,c+.04,lo,hi,.12,uv('frame'));}for(let i=1;i<rows;i++){const c=lo+(hi-lo)*i/rows;s.surface(a,b,c-.04,c+.04,.12,uv('frame'));}});
  }
  for(const f of foot) {
    const {s,n,mid:[x,z]}=f,L=s.length,a=meets(f,s.p(0,0),false),b=meets(f,s.p(L,0),true),ends=[joins(a?.s,s)?0:1,joins(s,b?.s)?0:1], west=x<-24&&z<30;
    const count=x<-26&&z>9&&z<30?round(L/1.47):max(1,round(L/1.95)), low=west?FOOT:1;
    s.surface(0,L,-4,0,0,uv('concrete'));
    for(let y=0;y<low*F+.01;y+=2.95)sheet(s,0,L,count,y,min(low*F,y+2.95));
    wall(s,low,n,{n:count,ends,seed:f.i*5});
    if(x<-27&&z<0&&z>-10){hole(s,.8,L-3.4,3,4,{cols:3,rows:2});hole(s,L-3.4,L-.8,0,4,{cols:2,rows:8});}                // tall window at the left end
    else if(x<-26&&z<9&&z>0)hole(s,1.4,5.2,2,3,{cols:2,rows:2});
    else if(west){hole(s,0,L,3,4,{cols:count});if(z<22){hole(s,z<13?0:.0,z<13?L:5.6,1,2.6,{cols:z<13?5:4,rows:3});hole(s,.6,L-.6,0,.85,{lobby:true,cols:5});}}
    else {if(L>5)hole(s,1.2,L-1.2,0,1,{lobby:true,cols:max(2,round(L/2.2)),rows:2});}
  }
  // Roof of the middle: a white bowl of eight sides round the helipad, and a glazed slope behind the south front.
  { const [cx,cz]=[3,1], y=deckOf(25), Y=site.h, rim=(r,h,i)=>{const t=i*Math.PI/4+.25,[a,b]=W([cx+r*1.25*Math.cos(t),cz+r*.92*Math.sin(t)]);return [a,h,b];};
    for(let i=0;i<8;i++){const a=rim(9,y,i),b=rim(9,y,i+1),c=rim(12.2,Y,i),d=rim(12.2,Y,i+1),e=rim(11.8,Y,i),f=rim(11.8,Y,i+1),g=rim(9.6,y+2.4,i),h=rim(9.6,y+2.4,i+1),m=W([cx,cz]);
      face([a,c,d,b],uv('sheet',0,1,1,0));face([c,e,f,d],uv('trim'));face([f,e,g,h],uv('sheet',0,1,1,0));face([[m[0],y+2.4,m[1]],h,g],uv('deck').slice(0,3));}
    { const [a,b]=W([cx,cz]);drum(a,b,y+2.2,y+2.46,5.6,5.6,'white','green',16);drum(a,b,y+2.3,y+2.48,4.9,4.9,'green','green',16); }
    const s=strip(W([23.6,23.5]),W([2.5,26.9])),L=s.length,at=(a,t)=>s.p(a,y+.3+t*6.2,-.6-t*7);
    for(let c=0;c<L-.05;c+=L/2)face([at(c,0),at(c,1),at(c+L/2,1),at(c+L/2,0)],uv('blue')); pane([at(0,.02),at(0,.98),at(L,.98),at(L,.02)].map(([a,h,b])=>[a,h+.06,b]),'glass');
    const up=(p,h)=>[p[0],h,p[2]]; for(const [a,flip] of [[0,0],[L,1]]){const q=[at(a,0),at(a,1),up(at(a,1),y)];face(flip?q.reverse():q,uv('white').slice(0,3));}
    face([up(at(0,1),y),at(0,1),at(L,1),up(at(L,1),y)].reverse(),uv('sheet',0,1,1,0));
    for(let i=0;i<=8;i++)beam(at(L*i/8,0),at(L*i/8,1),i%8?.12:.4,'white'); for(const t of [0,.34,.67,1])beam(at(0,t),at(L,t),t%1?.12:.4,'white'); }
  // Low wing at the north west: shop glass under brown louvres.
  { const q=clockwise([[-11.7,-13],[-20.5,-11.7],[-29.1,-10.3],[-30.6,-21.7],[-27.5,-25.9]]),H=site.low;
    q.forEach((p,i)=>{const e=q[(i+1)%5],s=strip(W(p),W(e)),L=s.length;if(p[1]>-14&&e[1]>-14)return;s.surface(0,L,-4,.4,0,uv('concrete'));
      for(const [y,Y] of [[.4,4.2],[4.9,8.6]]){for(let c=0;c<L-.05;c+=12)put(s,c,min(L,c+12),y,Y,-.6,y<1?'lobby':'room3',0,(min(L,c+12)-c)/12);pane([s.p(0,y,0),s.p(0,Y,0),s.p(L,Y,0),s.p(L,y,0)],'dim');s.cap(0,L,Y,0,-.6,uv('grey'));detail(()=>{const n=round(L/2.4);for(let k=0;k<=n;k++)s.surface(max(0,L*k/n-.05),min(L,L*k/n+.05),y,Y,.03,uv('frame'));});}
      s.extrusion(0,L,4.2,4.9,0,.12,uv('white')); s.extrusion(0,L,8.6,9.1,0,.12,uv('white')); for(let c=0;c<L-.05;c+=12)for(const y of [9.1,9.1+(H-9.1)/2])put(s,c,min(L,c+12),y,y+(H-9.1)/2,.05,'louvre',0,(min(L,c+12)-c)/12);
      s.extrusion(0,L,H,H+.12,-.3,.1,uv('lip'));});
    roof(q.map(W),H-.05,tops); }
  // Glass canopies over the two doors, on slim steel posts.
  for(const f of site.canopies) {
    const s=strip(W(f.from),W(f.to)),L=s.length,y=f.y,D=f.deep;
    face([s.p(0,y,.1),s.p(L,y,.1),s.p(L,y+.5,D),s.p(0,y+.5,D)].reverse(),uv('line')); face([s.p(0,y-.05,.1),s.p(L,y-.05,.1),s.p(L,y+.45,D),s.p(0,y+.45,D)],uv('line'));
    for(let i=0,n=round(L/3);i<=n;i++){const a=L*i/n;beam(s.p(a,y-.1,.1),s.p(a,y+.4,D),.12,'steel');const p=s.p(a,0,D-.4);beam([p[0],G(p[0],p[2])-.2,p[2]],s.p(a,y+.35,D-.4),.12,'steel');}
  }
  // Forecourt with raised beds of stone.
  const {paving,pine}=civicYard(k,G); paving(site.yard.map(W),'granite');
  site.beds.forEach((q,i)=>{const r=q.map(W),y=min(...r.map(p=>G(...p)));box(r,y-.3,y+.7,'concrete','leaves');hedge(r,y+.7,.5,i+3);});
  site.pines.forEach((p,i)=>pine(W(p),p[2],i+4));
  const asset=await pack(k,()=>png({colours:256,dither:.6}));
  return {asset,coll:parts.map(([n,q])=>({pts:q,low:-5,h:topOf(n)}))};
}
