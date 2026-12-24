// Shared parts of the towers: rooms behind real panes, skins of panels that change from pane to pane, screens of slats.
// One picture and two draws for each model. Every wall works in metres along a strip, as in scripts/lib/civic-detail.mjs.
import { ShapeUtils, Vector2 } from 'three';
import { hash, pack } from '../lib/namsan-hotels.mjs';
import { mix, pair } from '../lib/severance-towers.mjs';
import { civicKit } from '../lib/civic-detail.mjs';

export { hash, pack, mix, pair };
const {floor,round,min,max,hypot,abs}=Math;
export const grain=(i,j,k=0)=>.95+.1*hash(i*7+k,j*13+5);
export const inside=(q,x,z)=>{let hit=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const [a,b]=q[i],[c,d]=q[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;}return hit;};
export const bounds=q=>rect(min(...q.map(p=>p[0])),max(...q.map(p=>p[0])),min(...q.map(p=>p[1])),max(...q.map(p=>p[1])));
export const local=([X,Z],pts)=>pts.map(([x,z])=>[x-X,z-Z]), global=([X,Z],pts)=>pts.map(([x,z])=>[x+X,z+Z]);
export const rect=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];           // clockwise on the map
/** Ring moved inward by d metres (outward for a negative d). Clockwise on the map, z grows south. */
export function shrink(ring,d) {
  const n=ring.length;
  return ring.map((p,i)=>{
    const a=ring[(i+n-1)%n],c=ring[(i+1)%n],u=[p[0]-a[0],p[1]-a[1]],v=[c[0]-p[0],c[1]-p[1]],l=hypot(...u),m=hypot(...v);
    const s=[-u[1]/l,u[0]/l],t=[-v[1]/m,v[0]/m],k=d/max(.3,1+s[0]*t[0]+s[1]*t[1]);
    return [p[0]+(s[0]+t[0])*k,p[1]+(s[1]+t[1])*k];
  });
}
/** Corner i of a ring as an arc of radius r with n chords. */
export function round_(ring,i,r,n=5) {
  const N=ring.length,p=ring[i],a=ring[(i+N-1)%N],c=ring[(i+1)%N],u=[a[0]-p[0],a[1]-p[1]],v=[c[0]-p[0],c[1]-p[1]],l=hypot(...u),m=hypot(...v);
  const half=Math.acos((u[0]*v[0]+u[1]*v[1])/l/m)/2,t=min(r/Math.tan(half),l*.49,m*.49);
  const A=[p[0]+u[0]/l*t,p[1]+u[1]/l*t],C=[p[0]+v[0]/m*t,p[1]+v[1]/m*t];
  const arc=Array.from({length:n+1},(_,k)=>{const s=k/n;return [0,1].map(j=>A[j]*(1-s)**2+2*p[j]*s*(1-s)+C[j]*s*s);});
  return [...ring.slice(0,i),...arc,...ring.slice(i+1)];
}
/** Several corners at once. radii: {index: radius}. */
export const rounded=(ring,radii,n=5)=>Object.entries(radii).sort((a,b)=>b[0]-a[0]).reduce((q,[i,r])=>round_(q,+i,r,n),ring);

// colours: plain colours of this model [[name,[r,g,b],[night r,g,b]]]. Pictures of the model itself go below row 190.
export function towerKit(site,colours=[],{glass=0x9cc4b8,opacity=.3,units=220,lit=.42,warm=[238,224,190],room=[104,122,124],rows=512,within=170,mirror=.6,gloss=.12}={}) {
  const k=civicKit(site,[['frame',[58,64,68]],['white',[184,188,188]],['roof',[126,126,120]],['wood',[142,98,62],[96,62,34]],['bark',[92,78,66]],...colours],{bare:true,glass,opacity,units,rows,within,panelMetallic:mirror,panelRoughness:gloss});
  const {cell,uv,strip,face,put,roof,pane,detail}=k;
  // Rooms of one storey, 12 m long, four bays of 3 m. Ceiling with lamps, blinds, desks, people's clutter, dark at the back.
  for(let n=0;n<4;n++)cell('room'+n,n%2*252,(n>>1)*62,248,58,(u,v,i,j)=>{
    const bay=floor(i/61),a=i%61,id=bay+n*19, ceiling=v<.13, lamp=j>2&&j<6&&a%20>3&&a%20<16;
    const blind=hash(id,8)>.7?.2+.4*hash(id,9):0;
    let day=ceiling?room.map(c=>c*1.12):mix(room,room.map(c=>c*.42),v*1.1);
    if(!ceiling&&v<blind+.13)day=[158,166,164].map(c=>c*(j%3?1:.88));
    else if(!ceiling){
      if(v>.7&&v<.77)day=[132,122,104]; if(v>.55&&v<.7&&a%12>3&&a%12<9&&hash(id*3+floor(a/12),4)>.45)day=[24,30,38];
      if(v>.8)day=day.map(c=>c*.7); if(hash(id,13)>.65&&a>6&&a<20&&v>.42)day=[88,80,68].map(c=>c*(j%8<2?.6:.8+.4*hash(floor(a/2)+id,floor(j/8))));
    }
    if(a<1&&!ceiling)day=day.map(c=>c*.8); if(lamp)day=[206,212,206];
    const on=hash(id,21)<lit, night=on?lamp?[255,246,222]:mix(warm,warm.map(c=>c*.42),v*.95).map((c,q)=>c*(.45+.55*min(1,day[q]/room[q]))):[7,9,12];
    return pair(day,night);
  });
  // Lobby: tall, lit and warm, wood at the back. 12 m long.
  cell('lobby',0,124,248,62,(u,v,i,j)=>{
    const a=i%62,wood=hash(floor(i/31),6)>.45,lamp=j<9&&j>5&&a>10&&a<50; let day=v<.16?[112,112,104]:mix(wood?[136,100,68]:[96,102,98],wood?[84,60,42]:[50,54,54],v);
    if(wood&&v>.16&&i%6<1)day=day.map(c=>c*.7); if(v>.9)day=[92,88,80]; if(a<2)day=[60,64,66]; if(lamp)day=[232,226,206];
    return pair(day,lamp?[255,240,206]:mix([206,170,116],[84,64,44],v).map(c=>a<2?c*.3:c*.8));
  });
  cell('paving',252,124,124,62,(u,v,i,j)=>{const a=floor(i/10),b=floor(j/10),line=i%10<1||j%10<1;return pair([150,147,140].map(c=>c*(line?.76:.9+.14*hash(a,b*3+1))*(.97+.06*hash(i,j))),[5,5,5]);});
  cell('leaves',380,124,124,62,(u,v,i,j)=>{const n=hash(i,j),m=hash(i>>2,j>>2);return pair(mix([34,50,24],[88,108,54],.55*n+.45*m),[4,6,3]);});
  const turn=(ring,i)=>strip(ring[i],ring[(i+1)%ring.length]);
  const sides=ring=>ring.map((_,i)=>turn(ring,i));
  let seed=site.seed??1;
  /** Rooms of one storey behind a wall, d metres in. */
  function rooms(s,l,r,y,Y,d=.9,step=12) {
    for(let a=l;a<r-.02;a+=step) {
      const b=min(r,a+step),w=(b-a)/12,o=floor(hash(++seed,3)*(1-w+1e-6)*4)/4;
      put(s,a,b,y,Y,-d,'room'+floor(hash(seed,5)*4),o,o+w);
    }
  }
  /**
   * One storey of a skin whose panels change along the wall. widths: possible widths; pick(random, middle, seed) gives a
   * picture name, or nothing for a clear pane. The rows of a building never line up, as in the photographs.
   */
  function panels(s,l,r,y,Y,{widths=[1.1,1.65,2.2],pick,d=.3,bar='frame',barWidth=.05,out=.02,bars=true}) {
    const cuts=[l]; for(let a=l;a<r-.01;){const w=widths[floor(hash(++seed,1)*widths.length)];a=a+w>r-.6?r:a+w;cuts.push(a);}
    for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],name=pick(hash(seed-i,7),(a+b)/2,seed-i);if(name)put(s,a,b,y,Y,-d,name,0,1);}
    if(bars)detail(()=>{for(let i=1;i<cuts.length-1;i++)s.surface(cuts[i]-barWidth/2,cuts[i]+barWidth/2,y,Y,out,uv(bar));});
    return cuts;
  }
  /** Glass over one storey in separate panes. Each leans by a fraction of a degree, so the sky breaks up in it as in real glass. */
  function glazing(s,l,r,y,Y,step=4.5,tint='glass',d=0) {
    const n=max(1,round((r-l)/step)),w=(r-l)/n;
    for(let i=0;i<n;i++) {
      const a=l+i*w,b=a+w,h=(floor(hash(++seed,31)*5)-2)/127*w/2*.8,v=(floor(hash(seed,37)*5)-2)/127*(Y-y)/2*.8;
      pane([s.p(a,y,d-h-v),s.p(a,Y,d-h+v),s.p(b,Y,d+h+v),s.p(b,y,d+h-v)],tint);
    }
  }
  /** Paving over a rectangle of model metres, in slabs of 12 by 6 m that follow the ground. skip(x,z) leaves out what a building covers. */
  function pave([x0,x1,z0,z1],G,skip=()=>false,name='paving',lift=.07) {
    const n=max(1,round((x1-x0)/12)),m=max(1,round((z1-z0)/6)),at=(i,j)=>{const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*j/m;return [x,z];};
    for(let i=0;i<n;i++)for(let j=0;j<m;j++) {
      const q=[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)]; if(q.every(p=>skip(...p)))continue;
      face(q.map(([x,z])=>[x+site.x,G(x,z)+lift,z+site.z]),uv(name));
    }
  }
  /** n storeys of curtain wall from y upward: spandrel picture, rooms, glass, and upright bars that run through. */
  function curtain(s,y,F,n,{sill='',low=1.05,out=.04,back=.95,step=12,mullion=1.5,tint='glass',name='silver',l=0,r=s.length}={}) {
    for(let j=0;j<n;j++) {
      const a=y+j*F,m=a+low,Y=a+F;
      if(sill)for(let c=l;c<r-.05;c+=12)put(s,c,min(r,c+12),a,m,out,sill,0,(min(r,c+12)-c)/12);else s.surface(l,r,a,m,out,uv(name));
      if(r-l<1.2){skin(s,l,r,m,Y,typeof tint==='function'?tint(j,0):tint);rooms(s,l,r,m,Y,.2);continue;}
      rooms(s,l,r,m,Y,back); s.cap(l,r,m,-back,out,uv(name));
      if(typeof tint==='function'){const c=max(1,round((r-l)/step));for(let i=0;i<c;i++)glazing(s,l+(r-l)*i/c,l+(r-l)*(i+1)/c,m,Y,99,tint(j,i));}else glazing(s,l,r,m,Y,step,tint);
    }
    if(mullion&&r-l>=1.2)detail(()=>bars(s,l,r,y,y+n*F,mullion,{w:.055,d:out+.03}));
  }
  /** Ground floor of glass d metres behind the wall above it, with a lit lobby. */
  function lobby(ring,Y,{tint='glass',rail=3,step=1.7,deep=1.1}={}) {
    sides(ring).forEach(s=>{const L=s.length;if(L<.6)return s.surface(0,L,0,Y,0,uv('frame'));
      for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),0,Y,-deep,'lobby',0,(min(L,a+12)-a)/12);glazing(s,0,L,0,Y,6,tint);
      detail(()=>{bars(s,0,L,0,Y,step,{w:.07});if(rail<Y)line(s,0,L,rail,rail+.1,.07,'frame');});});
  }
  /** Solar panels in rows, x0 to x1 and z0 to z1 in model metres. */
  function solar([x0,x1,z0,z1],y,n) {
    const w=(x1-x0)/n; for(let i=0;i<n;i++){const x=x0+i*w,q=[[x,y+.4,z0],[x+w*.72,y+1.3,z0],[x+w*.72,y+1.3,z1],[x,y+.4,z1]].map(([u,h,v])=>[u+site.x,h,v+site.z]);face([q[0],q[3],q[2],q[1]],uv('solar'));face(q,uv('steel'));}
  }
  /** Louvred plant on a roof. */
  function plant(rect_,y,Y,name='vent') {const q=rect_.map(k.world);sides(q).forEach(s=>{for(let a=0;a<s.length-.05;a+=12)put(s,a,min(s.length,a+12),y,Y,0,name,0,(min(s.length,a+12)-a)/12);});roof(q,Y,uv('roof').slice(0,3));}
  /** A planter: concrete edge, clipped hedge. */
  function planter([x0,x1,z0,z1],G) {const q=rect(x0,x1,z0,z1),y=max(...q.map(p=>G(...p)));k.box(q.map(k.world),y-.5,y+.5,'concrete','leaves');k.hedge(shrink(q,.15).map(k.world),y+.45,.8,abs(round(x0*3+z0)));}
  /** Two rows of zelkovas in low planters with benches between them. Returns the trees for the catalogue. */
  function avenue(xs,z0,z1,step,G) {
    const trees=[];
    xs.forEach((x,row)=>{for(let z=z0,n=0;z<=z1;z+=step,n++) {
      const y=G(x,z),q=rect(x-1.1,x+1.1,z-1.1,z+1.1); trees.push([x,z,+(7.5+2*hash(n,row+3)).toFixed(1),'zelk',+(y+.4).toFixed(2)]);
      k.box(q.map(k.world),y-.5,y+.42,'concrete','leaves');
      if(n%2===0&&z+step<=z1)k.detail(()=>{const c=z+step/2,Y=G(x,c); k.box(rect(x-.24,x+.24,c-.9,c+.9).map(k.world),Y+.36,Y+.45,'wood');
        for(const e of [-.7,.7])k.box(rect(x-.2,x+.2,c+e-.06,c+e+.06).map(k.world),Y-.1,Y+.36,'grey');});
    }});
    return trees;
  }
  const skin=(s,l,r,y,Y,tint='glass',d=0)=>pane([s.p(l,y,d),s.p(l,Y,d),s.p(r,Y,d),s.p(r,y,d)],tint);
  /** Upright bars at even steps over any height. */
  const bars=(s,l,r,y,Y,step,{w=.06,d=.03,name='frame',ends=true}={})=>{const n=max(1,round((r-l)/step));for(let i=ends?0:1;i<=n-(ends?0:1);i++){const c=l+(r-l)*i/n;s.surface(max(l,c-w/2),min(r,c+w/2),y,Y,d,uv(name));}};
  /** Fins that stand out from the wall: two sides and a front. */
  const fins=(s,l,r,y,Y,step,{w=.12,deep=.3,name='white'}={})=>{const n=max(1,round((r-l)/step));for(let i=0;i<=n;i++){const c=min(r-w/2,max(l+w/2,l+(r-l)*i/n));s.surface(c-w/2,c+w/2,y,Y,deep,uv(name));s.end(c-w/2,y,Y,0,deep,uv(name));s.end(c+w/2,y,Y,deep,0,uv(name));}};
  const line=(s,l,r,y,Y,deep,name,bottom=true)=>{s.surface(l,r,y,Y,deep,uv(name));s.cap(l,r,Y,0,deep,uv(name));if(bottom)s.cap(l,r,y,deep,0,uv(name));};
  const flat=(ring,y,name='roof')=>roof(ring,y,uv(name).slice(0,3));
  /** Underside of a slab over a ring. */
  const soffit=(ring,y,name)=>{const c=uv(name).slice(0,3),at=i=>[ring[i][0],y,ring[i][1]];for(const [a,b,d] of ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[]))face([at(a),at(b),at(d)],c);};
  /** Columns behind the glass of the corners that point outward. */
  const corners=(ring,y,Y,w=.5,name='silver')=>ring.forEach((p,i)=>{
    const a=ring[(i+ring.length-1)%ring.length],c=ring[(i+1)%ring.length],u=[p[0]-a[0],p[1]-a[1]],v=[c[0]-p[0],c[1]-p[1]];
    if(u[0]*v[1]-u[1]*v[0]>.35*hypot(...u)*hypot(...v))k.corner(a,p,c,y,Y,min(w,hypot(...u)*.4,hypot(...v)*.4),name);
  });
  /** Strip of ceiling between two rings with the same corners, in pictures `step` metres long. */
  function ribbon(outer,inner,y,name,step=12) {
    outer.forEach((p,i)=>{
      const j=(i+1)%outer.length,q=outer[j],a=inner[i],b=inner[j],n=max(1,round(hypot(q[0]-p[0],q[1]-p[1])/step)),at=(m,o,t)=>[m[0]+(o[0]-m[0])*t,y,m[1]+(o[1]-m[1])*t];
      for(let c=0;c<n;c++)face([at(p,q,c/n),at(p,q,(c+1)/n),at(a,b,(c+1)/n),at(a,b,c/n)],uv(name));
    });
  }
  /** Parapet: coping and inner side round a roof at y, up to Y. */
  function parapet(ring,y,Y,name='white',thick=.35) {
    const inner=shrink(ring,thick);
    ring.forEach((p,i)=>{const j=(i+1)%ring.length;face([[p[0],Y,p[1]],[inner[i][0],Y,inner[i][1]],[inner[j][0],Y,inner[j][1]],[ring[j][0],Y,ring[j][1]]],uv(name));
      strip(inner[j],inner[i]).surface(0,hypot(inner[j][0]-inner[i][0],inner[j][1]-inner[i][1]),y,Y,0,uv(name));});
  }
  return {...k,curtain,lobby,solar,plant,planter,avenue,glazing,pave,rooms,panels,skin,bars,fins,line,flat,soffit,ribbon,corners,parapet,sides,turn};
}
