// Jamsil Sigma Tower (1996) in fine detail: a slab of grey panels and green glass with bays of pink stone, a lower house
// with punched windows and a bowed front of glass over the street, and a thin pointed roof on top.
// The outline is mapped. Storeys, bays and the roof follow one photograph from the south west on Wikimedia Commons
// (looked at, never copied). The street front seen edge on there, the rear, the depth of the setbacks and lit rooms are
// estimates. No emblem, no lettering.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max,sin,PI}=Math;
export const LOW=37.8, F=3.66, N=18, TOP=LOW+N*F, HEAD=TOP+4.8;
// Metres along the street front from its right end as seen, and back from it. Clockwise on the map.
export const TOWER=[[0,2],[52,2],[52,13],[59.8,19.4],[45.5,33.1],[39.6,28],[31.6,28.3],[32.2,16.1],[15,16.8],[12,26],[-4,26.4],[-4.3,11.9],[0,11.8]];
const BOW=Array.from({length:9},(_,i)=>[3+i*5.9,-.2-3*sin(PI*i/8)]);
export const HOUSE=[[0,0],...BOW,[56.4,0],[56.4,13.6],[52,13],[0,11.8]];

export async function sigmaTower(site) {
  const k=civicKit(site,[['trim',[116,115,112]],['frame',[70,96,88]],['steel',[88,92,94]],['black',[34,38,40]],['pinkline',[134,102,92]],['brown',[96,66,56]],['white',[178,178,174]],['slab',[74,78,78]],
    ['roofgreen',[62,104,78]]],{glass:0x67a08c,opacity:.46,lights:2.4,units:240});
  const {cell,uv,png,strip,roof,put,tiled,world,detail,pane,box,beam,face}=k;
  const W=([a,d])=>world(site.at(a,d)), wall=(p,q)=>strip(W(p),W(q)), tops=uv('roofgreen').slice(0,3);
  const night=c=>c.map(v=>v*.08+2);
  // Three storeys to a drawing, 12 m wide: pink stone with small windows, grey panels with a pair of windows, bands of glass.
  const pink=(i,j,s)=>[156,122,112].map(c=>c*(i%41<1||j<1?.8:.95+.07*hash(floor(i/41)+s,floor(j/18))));
  cell('pinkwin',0,606,248,108,(u,v)=>{const i=u*248,j=v*108,s=floor(j/36),y=j%36,win=y>10&&y<27&&(i>14&&i<48||i>88&&i<118||i>176&&i<206);if(!win)return pair(pink(i,y,s),[4,3,3]);const c=mix([64,96,88],[40,60,56],(y-10)/17);return pair(i%16<1.5?[96,110,104]:c,night(c));});
  cell('panel',0,716,248,108,(u,v)=>{const i=u*248,j=v*108,s=floor(j/36),y=j%36,win=y>12&&y<23&&(i>12&&i<42||i>50&&i<78);if(win){const c=[44,62,60];return pair(i%15<1.5?[98,104,104]:c,night(c));}return pair([78,84,94].map(c=>c*(i%31<1||y<1?.8:.95+.08*hash(floor(i/31)+s*3,5))),[4,4,4]);});
  cell('band',252,524,248,108,(u,v)=>{const i=u*248,j=v*108,s=floor(j/36),y=j%36;if(y>14)return pair([136,142,140].map(c=>c*(i%20<1||y===15?.82:.96+.06*hash(floor(i/20),s))),[4,4,4]);const c=mix([84,130,116],[52,82,74],y/14);return pair(i%20<1.5?[118,130,126]:c,night(c));});
  // The lower house: two storeys, 12 m wide, square windows in grey stone.
  cell('punch',252,634,248,104,(u,v)=>{const i=u*248,j=v*104,s=floor(j/52),y=j%52,x=i%49.6,win=y>13&&y<38&&x>12&&x<38;if(win){const c=mix([78,104,96],[34,46,44],(y-13)/25);return pair(x<14||y<15||x>24&&x<26?[92,98,94]:c,night(c));}return pair([114,112,108].map(c=>c*(i%24.8<1||y%26<1?.86:.95+.08*hash(floor(i/24.8),floor(y/26)+s*4))),[4,4,4]);});
  cell('pinkstone',252,494,248,28,(u,v,i,j)=>pair(pink(i,j,7),[4,3,3]));
  cell('pad',252,740,84,84,(u,v,i,j)=>{const x=i-42,y=j-42,r=Math.hypot(x,y),h=Math.abs(x)<15&&Math.abs(y)<18&&(Math.abs(x)>10||Math.abs(y)<3);return pair(h||r>27&&r<31?[158,158,150]:[62,104,78],[4,4,4]);});
  // Rooms still at work: one pane each, so that no pattern repeats up the wall. By day they look like the glass around them.
  // Bands of glass have three panes and a lighter glass, windows two panes.
  [[226,214,184],[204,214,206],[232,206,160]].forEach((c,i)=>['work','wide'].forEach((name,n)=>cell(name+i,340+i*(n?48:20),n?744:766,n?46:18,20,(u,v)=>{
    const bar=n?u*3%1<.05:Math.abs(u-.5)<.05, day=n?mix([84,130,116],[52,82,74],v):mix([74,100,92],[34,46,44],v);
    return pair(bar?n?[118,130,126]:[92,98,94]:day,mix(c,[40,60,56],bar?.7:.3+.12*i));})));
  const M=12/248;
  function rooms(s,from,L,low,h,n,seed,rate,[top,bottom],...windows) {
    for(let j=0;j<n;j++)for(let a=from,i=0;a<L;a+=12)for(const [l,r] of windows){const e=min(L,a+12),v=hash(seed*31+i++,j*7+seed);
      if(v<rate&&e-r*M>a+.1){const Y=low+(j+1)*h;s.surface(e-r*M,e-l*M,Y-bottom*h,Y-top*h,.025,uv((windows.length===4&&top<.1?'wide':'work')+floor(v/rate*2.99)));}}
  }
  const PANES={panel:[[12/36,23/36],[12,42],[50,78]],pinkwin:[[10/36,27/36],[14,48],[88,118],[176,206]],band:[[.02,13.9/36],[0,60],[60,120],[120,180],[180,240]],punch:[[13/52,38/52],...Array.from({length:5},(_,i)=>[12+i*49.6,38+i*49.6])]};
  // Ribbon windows between bands of pink stone, with rooms behind the glass.
  function ribbon(s,l,r,y,h,seed,{dark=false}={}) {
    const m=y+h*.44,Y=y+h; tiled(s,l,r,y,m,0,'pinkstone',12,1.6);
    for(let a=l,i=0;a<r-.05;a+=12,i++){const e=min(r,a+12);put(s,a,e,m,Y,-.6,'room'+floor(hash(seed+i,round(y))*8),0,(e-a)/12,.1,.66);}
    s.cap(l,r,m,-.6,0,uv('pinkline')); s.cap(l,r,Y,0,-.6,uv('grey')); pane([s.p(l,m,-.14),s.p(l,Y,-.14),s.p(r,Y,-.14),s.p(r,m,-.14)],dark?'dim':'glass');
    detail(()=>{const n=max(1,round((r-l)/1.2));for(let i=0;i<=n;i++){const a=l+(r-l)*i/n;s.surface(max(l,a-.05),min(r,a+.05),m,Y,-.1,uv('frame'));}s.surface(l,r,m+.52,m+.6,-.1,uv('frame'));});
  }
  // ---- tower ----------------------------------------------------------------------------------------------------------------------
  const kinds={0:'front',1:'panel',2:'ribbon',3:'pinkwin',4:'panel',5:'panel',6:'panel',7:'band',8:'panel',9:'ribbon',10:'pinkwin',11:'panel',12:'panel'};
  TOWER.forEach((p,i)=>{
    const s=wall(p,TOWER[(i+1)%TOWER.length]),L=s.length,kind=kinds[i];
    if(kind==='front'){tiled(s,0,14,LOW,TOP,0,'band',12,3*F);tiled(s,38,L,LOW,TOP,0,'band',12,3*F);rooms(s,0,14,LOW,F,N,70,.26,...PANES.band);rooms(s,38,L,LOW,F,N,71,.26,...PANES.band);for(let j=0;j<N;j++)ribbon(s,14,38,LOW+j*F,F,j*3);for(const a of [14,38])s.extrusion(a-.35,a+.35,LOW,TOP,-.2,.2,uv('pinkline'));}
    else if(kind==='ribbon'){s.surface(0,.8,0,TOP,.02,uv('pinkline'));s.surface(L-.8,L,0,TOP,.02,uv('pinkline'));for(let j=0;j<N;j++)ribbon(s,.8,L-.8,LOW+j*F,F,j*3+i);for(let j=0;j<9;j++)ribbon(s,.8,L-.8,j*LOW/9,LOW/9,j*5+i,{dark:true});}
    else {tiled(s,0,L,LOW,TOP,0,kind,12,3*F);rooms(s,0,L,LOW,F,N,i+1,.22,...PANES[kind]);}
    if(i>3){s.surface(0,L,-5,0,0,uv('concrete'));if(kind!=='ribbon'){tiled(s,0,L,0,LOW,0,'punch',12,LOW/4.5);rooms(s,0,L,0,LOW/9,9,i+20,.24,...PANES.punch);}} else s.surface(0,L,-5,0,0,uv('concrete'));
    s.extrusion(0,L,TOP-.1,TOP+.9,-.3,.15,uv(kind==='ribbon'||kind==='pinkwin'?'pinkline':'trim'));
    detail(()=>{if(kind==='panel'||kind==='pinkwin')for(let j=0;j<=N;j++)s.surface(0,L,LOW+j*F-.05,LOW+j*F+.05,.06,uv(kind==='panel'?'steel':'pinkline'));});
  });
  roof(TOWER.map(W),TOP,tops);
  // Plain head of the slab, the plant house, and the thin roof that runs out into a point over the north west corner.
  const bar=[[0,2],[52,2],[52,14.6],[0,14.6]].map(W); bar.forEach((p,i)=>{const s=strip(p,bar[(i+1)%4]);s.surface(0,s.length,TOP,HEAD,0,uv('steel'));s.extrusion(0,s.length,HEAD-.4,HEAD+.3,-.3,.12,uv('trim'));detail(()=>{for(let a=0;a<=s.length;a+=3)s.surface(max(0,a-.05),min(s.length,a+.05),TOP+.9,HEAD-.4,.03,uv('black'));});}); roof(bar,HEAD,tops);
  box([[5,4],[49,4],[49,13],[5,13]].map(W),HEAD,site.h-2.4,'slab','slab');
  { const Y=site.h, q=[[-.5,1.2],[52.6,1.2],[61.5,25],[46,15.6],[-.5,15.6]], low=[2.6,2.6,.5,2.4,2.4], at=(i,y)=>{const [x,z]=W(q[i%5]);return [x,y,z];};
    roof(q.map(W),Y,uv('slab').slice(0,3));
    q.forEach((_,i)=>face([at(i,Y-low[i]),at(i,Y),at(i+1,Y),at(i+1,Y-low[(i+1)%5])],uv('slab')));
    // Underside, seen from the street, with its ribs.
    const u=i=>at(i,Y-low[i]); for(const [a,b,c] of [[0,1,3],[0,3,4],[1,2,3]])face([u(a),u(b),u(c)],uv('black').slice(0,3));
    detail(()=>{for(let i=0;i<=18;i++){const a=1+i*2.85,[x,z]=W([a,1]),[X,Z]=W([a,1.1]);beam([x,Y-2.7,z],[X,Y-.1,Z],.16,'steel');}for(let i=0;i<=7;i++){const t=i/7,p=[52.7+8.8*t,1.2+23.8*t],[x,z]=W(p);beam([x,Y-2.6+2.1*t,z],[x,Y-.1,z],.16,'steel');}});
    const [x,z]=W([26,8.5]); beam([x,Y,z],[x,Y+7,z],.5,'black',6); beam([x,Y+7,z],[x,Y+14,z],.2,'steel',5);
    const c=W([12,8.5]); { const p=[[8,4.5],[16,4.5],[16,12.5],[8,12.5]].map(W);face([p[0],p[3],p[2],p[1]].map(([a,b])=>[a,Y+.05,b]),[uv('pad',0,0,0,0)[0],uv('pad',0,0,1,1)[0],uv('pad',1,1,1,1)[0],uv('pad',1,1,0,0)[0]]);void c;} }
  // ---- lower house ----------------------------------------------------------------------------------------------------------------
  const G=(x,z)=>heightAt(x,z)-site.dem, n=9, h=LOW/n;
  HOUSE.forEach((p,i)=>{
    const q=HOUSE[(i+1)%HOUSE.length], s=wall(p,q),L=s.length, bow=i>0&&i<BOW.length;
    if(i>=HOUSE.length-2)return;                                                // inside the tower
    s.surface(0,L,-5,0,0,uv('concrete'));
    if(bow){
      for(let j=0;j<n;j++){const y=j*h,Y=y+h;put(s,0,L,y,Y,-.7,j?'room'+floor(hash(i,j+3)*8):'lobby',0,L/12);pane([s.p(0,y,0),s.p(0,Y,0),s.p(L,Y,0),s.p(L,y,0)],j?'dim':'glass');s.extrusion(0,L,Y-.16,Y+.12,-.7,.22,uv(j===n-1?'white':'trim'));
        detail(()=>{if(j)for(const t of [.36,.68])s.surface(0,L,y+h*t-.05,y+h*t+.05,.1,uv('white'));for(let a=0;a<=L+.01;a+=L/4)s.surface(max(0,a-.05),min(L,a+.05),y,Y,.04,uv('steel'));});}
      s.extrusion(0,L,LOW,LOW+1.5,-.4,.35,uv('white')); s.extrusion(0,L,3.6,4.3,-.3,.3,uv('brown')); if(i===1||i===BOW.length-1)s.surface(0,L,0,3.6,.08,uv('brown'));
    } else {tiled(s,0,L,0,LOW,0,'punch',12,LOW/4.5);rooms(s,0,L,0,LOW/9,9,i+40,.24,...PANES.punch);s.extrusion(0,L,LOW-.1,LOW+1,-.3,.12,uv('trim'));}
  });
  roof(HOUSE.map(W),LOW,tops);
  { // The part to the north west ends in a steep dark roof that leans on the tower.
    const q=[[62.7,21.8],[48.4,35.5]],i=[[59.8,19.4],[45.5,33.1]],s=wall(...q),L=s.length,y=33.6,Y=41.5;
    s.surface(0,L,-5,0,0,uv('concrete')); tiled(s,0,L,0,y,0,'punch',12,LOW/4.5);rooms(s,0,L,0,LOW/9,8,60,.24,...PANES.punch);
    const up=(p,h)=>{const [x,z]=W(p);return [x,h,z];}; face([up(q[0],y),up(i[0],Y),up(i[1],Y),up(q[1],y)],uv('slab'));
    for(const [a,b,flip] of [[i[0],q[0],0],[q[1],i[1],1]]){const e=wall(a,b);e.surface(0,e.length,-5,y,0,uv('trim'));const t=flip?[up(a,y),up(b,Y),up(b,y)]:[up(a,y),up(a,Y),up(b,y)];face(t,uv('trim').slice(0,3));}
  }
  { // Blue canopy over the side door in the pink bay, on slim posts.
    const s=wall(TOWER[2],TOWER[3]);s.extrusion(2,8.5,4.1,4.4,.1,3.4,uv('steel'));for(const a of [2.4,8.1]){const p=s.p(a,4.1,3.1);beam([p[0],G(p[0],p[2])-.2,p[2]],p,.16,'steel');}
  }
  const asset=await pack(k,()=>png({colours:256,dither:.6})), flat=q=>q.map(p=>site.at(...p));
  return {asset,coll:[{pts:flat(TOWER),low:-5,h:TOP},{pts:flat([[0,2],[52,2],[52,14.6],[0,14.6]]),low:-5,h:site.h},{pts:flat(HOUSE),low:-5,h:LOW},{pts:flat([[59.8,19.4],[62.7,21.8],[48.4,35.5],[45.5,33.1]]),low:-5,h:36}]};
}
