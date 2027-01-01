// aT Center in Yangjae (Seocho-gu): a long exhibition hall in grey metal along the Yangjaecheon side with a round end to the
// north, a high house with an open turquoise stair at the south end, and an office slab of blue glass behind it.
// The outline is mapped (OpenStreetMap). Panels, round end, ochre brick, thin roof edge, canopy, stair, lift shaft and the pale
// crown of the slab follow one photograph on Wikimedia Commons, Yangjae_aT_Center_02 (looked at, never copied). The slab stands
// at the south east side and is about 66 m high by its shadow on a Sentinel-2 picture of October 2025 (10 m pixels), so its place,
// depth and height are estimates, like the hall heights, the sides away from the stream, the roofs, doors and lit rooms.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, width } from './severance-towers.mjs';

const {floor,round,min,max,hypot}=Math;
export const HALL=23, DRUM=24, SOUTH=36, TOWER=61.5, PEAK=66;
// Metres east and south of the middle of the lot, clockwise on the map.
const curve=(P,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n,q=1-t,w=[q*q*q,3*q*q*t,3*q*t*t,t*t*t];return [0,1].map(a=>+P.reduce((s,p,m)=>s+w[m]*p[a],0).toFixed(3));});
export const ROUND=curve([[-35.4,-47.2],[-36.5,-74],[8,-68],[22.1,1.8]],20);
const S=[-25,90.8], N=[-35.4,-47.2], LONG=hypot(S[0]-N[0],S[1]-N[1]);
// Along the west wall: metres from its south end, metres back from it.
export const west=(s,d=0)=>{const u=(N[0]-S[0])/LONG,v=(N[1]-S[1])/LONG;return [S[0]+u*s-v*d,S[1]+v*s+u*d];};
// Office slab: metres from its south corner along the south east wall, metres back from it.
const A=[30.9,87.7], B=[69.2,54.5], WIDE=hypot(B[0]-A[0],B[1]-A[1]);
export const slab=(s,d=0)=>{const u=(B[0]-A[0])/WIDE,v=(B[1]-A[1])/WIDE;return [A[0]+u*s+v*d,A[1]+v*s-u*d];};
export const DEEP=24, HOUSE=[west(0),west(35),west(35,43),west(0,44)];
export const HALLRING=[N,...ROUND.slice(1),[25.5,35.7],[24,60],[19.5,86.5],S];

export async function atCenter(site) {
  const k=kit(site,[['crown',[168,172,174]],['metal',[130,137,144]],['rib',[104,110,118]],['ochre',[150,114,62]],['teal',[44,132,128]],['shade',[26,30,34]],['edge',[186,190,192]],['steel',[122,130,136]],['mint',[150,190,186],[196,214,196]],['name',[38,56,92],[150,176,214]],['green',[52,140,104],[96,190,150]],['deckgrey',[118,120,118]],['deckpale',[158,160,158]]],.46,328,300,{detailWithin:170});
  const {cell,uv,png,strip,roof,face,put,tiled,write,world,detail}=k, G=site.ground, at=q=>q.map(world);
  const each=(q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i));
  const deck=(q,y,name='deckgrey')=>roof(q,y,uv(name).slice(0,3));
  const quad=(q,y,name)=>face(q.map(world).map(([a,b])=>[a,y,b]).reverse(),uv(name));

  // Metal panels, 12 m by 24 m: eleven rows with a dark joint and rain streaks under each.
  cell('panels',0,0,124,244,(u,v,i,j)=>{
    const row=floor(v*11), y=v*11-row, joint=y<.075||i%60<1, streak=hash(i>>1,row+3), run=y<.14+.5*streak*streak;
    const c=mix([114,123,133],[138,146,153],.25+.5*hash(floor(i/60)+row*3,7)+.25*y); return pair(joint?[78,85,93]:run?c.map(q=>q*.93):c,[5,6,7]);});
  // Narrow boards of the long wall, 12 m by 12 m.
  cell('boards',128,0,124,124,(u,v,i,j)=>pair([126,132,139].map(c=>c*(j%8<1?.86:.95+.06*hash(i>>3,j>>3)+.03*hash(i,j))),[5,6,7]));
  cell('brick',128,128,124,58,(u,v,i,j)=>pair([150,114,62].map(c=>c*(j%3<1?.9:.92+.12*hash((i+floor(j/3)*3)>>2,floor(j/3)))),[6,4,2]));
  // Blue glass, eight panes across and two storeys of three rows. Lit rooms span two to four panes.
  for(let n=0;n<4;n++)cell('glass'+n,256+n%2*124,(n>>1)*124,120,120,(u,v)=>{
    const a=u*8,b=v*6,c=min(7,floor(a)),r=min(5,floor(b)),x=a-c,y=b-r, storey=floor(r/3), bar=x<.05||y<.05, floorline=r%3===0&&y<.2;
    const lean=hash(c+n*8,r+n*6); let day=mix([70,96,118],[96,122,142],.25*n*.6+.35*lean+.3*(.5-y)+.2); if(r%3===0)day=mix(day,[56,78,98],.5); if(lean>.93)day=mix(day,[124,146,160],.45);
    const room=floor((c+storey)/3)+n*9+storey*4, on=hash(room,17)>.66&&r%3>0, lamp=r%3===1&&y>.1&&y<.26&&x>.12;
    return pair(bar||floorline?[60,78,94]:day,on?bar?[70,66,56]:lamp?[246,240,218]:mix([198,188,158],[100,94,78],(r%3-1+y)/2).map(q=>q*(.8+.3*hash(c,room))):[7,11,17]);});
  cell('shaft',128,188,124,56,(u,v)=>{const x=u*4%1,y=v*5%1,bar=x<.05||y<.05;return pair(bar?[104,132,134]:mix([112,146,150],[134,164,164],hash(floor(u*4),floor(v*5))*.7+.3*(1-y)),bar?[8,12,13]:[14,22,24]);});
  // Small panes under the roof edge of the hall, 12 m by 1.6 m. Glass in a frame, 5 m by 1.6 m. Lobby and hall doors, 12 m by 5 m.
  cell('ribbon',0,248,124,34,(u,v,i,j)=>{const a=i%21,post=a<4||v<.08||v>.92,open=hash(floor(i/21),5);return pair(post?[74,80,86]:open>.45?mix([150,184,172],[104,140,130],v):[62,78,82],post?[6,7,8]:open>.6?[150,150,120]:[10,13,14]);});
  cell('slit',128,248,120,34,(u,v,i,j)=>pair(i<3||i>112||i===60||j<3?[52,62,66]:mix([110,150,142],[66,100,98],v),[9,13,14]));
  cell('lobby',256,246,248,56,(u,v,i,j)=>{const a=i%31,post=a<2||j<2||(j>18&&j<20);return pair(post?[96,104,110]:mix([92,116,124],[44,56,62],v),post?[26,26,24]:j<10&&a>8&&a<24?[246,236,206]:mix([176,160,126],[78,68,52],v));});
  cell('cars',0,284,248,20,(u,v,i,j)=>pair(i%62<4?[92,96,98]:mix([42,46,50],[20,22,25],v),i%62<4?[24,22,18]:j>1&&j<5&&i%31>8&&i%31<24?[200,190,160]:[14,13,11]));

  // ---- long hall ----
  const w=strip(...at([S,N])), wall=(l,r,y,Y,d,name,W,H)=>tiled(w,l,r,y,Y,d,name,W,H);
  const HOLD=35, OCHRE=[115,127], FLAT=LONG, y0=G-3;
  wall(HOLD,OCHRE[0],G,G+4.3,-4,'cars',12,4.3); w.cap(HOLD,OCHRE[0],G+4.3,0,-4,uv('shade')); w.cap(HOLD,OCHRE[0],G,-4,0,uv('deckgrey')); w.surface(HOLD,OCHRE[0],y0,G,0,uv('deckgrey'));
  w.surface(HOLD,OCHRE[0],G+4.3,G+7,-.9,uv('rib')); w.cap(HOLD,OCHRE[0],G+7,0,-.9,uv('shade')); w.cap(HOLD,OCHRE[0],G+4.3,-.9,0,uv('teal'));
  wall(HOLD,OCHRE[0],G+7,G+19,0,'boards',12,12);
  face([w.p(HOLD,G+19,0),w.p(HOLD,G+20.4,-.9),w.p(OCHRE[0],G+20.4,-.9),w.p(OCHRE[0],G+19,0)],uv('boards',0,1,.2,0));
  wall(HOLD,OCHRE[0],G+20.4,G+22.4,-.9,'ribbon',6,2);
  w.extrusion(HOLD-1,LONG-1,G+22.4,G+22.75,-3,2.4,uv('edge'),uv('deckpale'),uv('steel'));
  // A turquoise beam carries the canopy over the lorry docks, with struts up to the wall.
  w.extrusion(HOLD,OCHRE[0],G+4.6,G+5.1,-.9,1.7,uv('teal'));
  detail(()=>{const n=16,m=(OCHRE[0]-HOLD)/n;
    for(let i=0;i<=n;i++){const a=min(OCHRE[0]-.4,HOLD+i*m); w.extrusion(a,a+.4,G,G+4.6,-.5,-.1,uv('steel')); w.extrusion(a,a+.12,G+5.1,G+7,-.9,-.6,uv('steel'));}
    // Joints between the bays of the long wall, bent at the top.
    for(let i=1;i<7;i++){const a=HOLD+i*80/7;w.extrusion(a,a+.3,G+7,G+19,0,.16,uv('rib'));}
    for(let y=8.5;y<19;y+=1.5)w.surface(HOLD,OCHRE[0],G+y,G+y+.05,.03,uv('rib'));});
  // Ochre brick block in front of the wall.
  {const [l,r]=OCHRE,q=[west(l,.5),west(l,-2.6),west(r,-1.4),west(r,1)]; const ring=at([q[0],q[1],q[2],q[3]]);
    [[ring[1],ring[2]],[ring[0],ring[1]],[ring[2],ring[3]]].forEach(([a,b],i)=>{const s=strip(a,b);tiled(s,0,s.length,y0,G+22,0,'brick',12,11.2);
      if(i<2)for(const y of [4.6,10.6,16.6]){const a=i?.4:.5,W=min(3,s.length-.8);s.surface(a,a+W,G+y,G+y+1.1,.03,uv('slit'));if(!i)s.surface(s.length-3.4,s.length-.4,G+y+(y>5?1.4:0),G+y+1.1+(y>5?1.4:0),.03,uv('slit'));}
      detail(()=>{for(const t of [.4,.8,1.1])s.extrusion(0,s.length,G+22+t-.04,G+22+t+.04,-.12,-.04,uv('edge'));});});
    deck([ring[0],ring[1],ring[2],ring[3]],G+22);}
  // Flat metal wall with three pairs of green windows, then the round end.
  wall(OCHRE[1],FLAT,y0,G+DRUM,0,'panels',12,DRUM+3);
  for(const y of [4.8,11.2,17.6]){w.surface(LONG-5.2,LONG-.3,G+y,G+y+1.7,.04,uv('slit'));}
  const pts=at(ROUND); let run=0;
  for(let i=0;i<pts.length-1;i++){
    const s=strip(pts[i],pts[i+1]),L=s.length,f=(run%12)/12; run+=L;
    const top=G+DRUM; put(s,0,L,G,top,0,'panels',f*.5,f*.5+L/12*.98); s.surface(0,L,y0,G,0,uv('metal')); s.surface(0,L,top,top+.6,.12,uv('metal')); s.cap(0,L,top+.6,-.4,.12,uv('edge')); s.cap(0,L,top,.12,0,uv('shade'));
    const b=strip(pts[i+1],pts[i]); b.surface(0,L,G+HALL-1.4,top+.6,.4,uv('rib'));
    detail(()=>{for(let q=1;q<11;q++)s.extrusion(0,L,top-q*DRUM/11-.05,top-q*DRUM/11+.05,0,.09,uv('rib'));});
    if(i>1&&i<6)s.surface(0,L,G,G+3.6,.05,uv('shade'));               // the dark way in under the drum
  }
  // Open steel stair on the far side of the round end.
  detail(()=>{const s=strip(pts[13],pts[15]);for(let q=0;q<6;q++){const y=G+3.4*(q+1);s.extrusion(.4,5.4,y,y+.14,.1,2.4,uv('steel'));s.extrusion(.4,5.4,y+1,y+1.07,2.3,2.38,uv('edge'));
      face([s.p(.6,y-3.3,1.2),s.p(5,y,1.2),s.p(5,y,2.2),s.p(.6,y-3.3,2.2)],uv('steel'));} for(const a of [.4,5.2])s.extrusion(a,a+.2,G-1,G+21.6,2.2,2.4,uv('steel'));});
  // East side towards the office slab, and the south side.
  each(at(HALLRING),(s,i)=>{const n=HALLRING.length; if(i<n-4&&i>0||i===0||i===n-1)return; tiled(s,0,s.length,y0,G+HALL,0,'panels',12,HALL+3);});
  deck(at(HALLRING),G+HALL-.4); quad([west(40,14),west(132,14),west(132,33),west(40,33)],G+HALL-.36,'shade'); quad([west(42,15),west(130,15),west(130,32),west(42,32)],G+HALL-.33,'deckgrey');
  for(const s0 of [48,66,84,102,118])detail(()=>{const q=at([west(s0,19),west(s0+8,19),west(s0+8,27),west(s0,27)]);each(q,s=>s.surface(0,s.length,G+HALL-.4,G+HALL+1.8,0,uv('metal')));deck(q,G+HALL+1.8,'edge');});

  // ---- high house at the south end ----
  const house=at(HOUSE);
  each(house,(s,i)=>{const L=s.length;
    if(i===0){ // west: brick, open turquoise stair, turquoise wall
      tiled(s,0,13,y0,G+SOUTH-2,0,'brick',12,11.2); s.extrusion(0,13,G+8,G+SOUTH-2.4,0,1.6,uv('ochre')); tiled(s,0,13,G+8,G+SOUTH-2.4,1.62,'brick',12,11.2);
      for(let q=0;q<4;q++)for(const a of [3,8])s.surface(a,a+.9,G+11+q*5.4,G+12+q*5.4,1.65,uv('slit'));
      s.surface(13,21,y0,G+30,-3.4,uv('shade')); s.end(13,y0,G+30,-3.4,0,uv('ochre')); s.end(21,y0,G+30,0,-3.4,uv('teal'));
      s.surface(21,L,y0,G+28,.3,uv('teal')); s.cap(21,L,G+28,-.2,.3,uv('teal')); s.end(21,y0,G+28,-.2,.3,uv('teal')); s.end(L,y0,G+28,.3,-.2,uv('teal'));
      for(let q=1;q<7;q++){const y=G+q*4.4; s.extrusion(13,21,y-.3,y,-3.4,.1,uv('teal')); s.extrusion(13,21,y+1,y+1.12,-.1,.02,uv('teal'));
        face([s.p(13.4,y-4.3,-.4),s.p(20.4,y-.3,-.4),s.p(20.4,y-.3,-1.7),s.p(13.4,y-4.3,-1.7)].reverse(),uv('steel')); face([s.p(13.4,y-4.4,-.38),s.p(13.4,y-4,-.38),s.p(20.4,y,-.38),s.p(20.4,y-.4,-.38)],uv('teal'));}
      s.extrusion(11,23,G+30,G+30.7,-3.4,2.2,uv('teal')); tiled(s,13,L,G+30.7,G+SOUTH,0,'boards',12,12); s.surface(21,L,G+28,G+30.7,-.2,uv('metal')); s.surface(0,13,G+SOUTH-2,G+SOUTH,0,uv('metal'));
      s.surface(14,20,G+31.6,G+34.4,.04,uv('shade'));
    } else {
      tiled(s,0,L,i===1?G+HALL-1:y0,G+SOUTH,0,i===1?'boards':'panels',12,i===1?12:DRUM+3);
      if(i===1)for(let q=0;q<5;q++)s.surface(3+q*8,9+q*8,G+31,G+33.8,.04,uv(q%2?'slit':'shade'));
      if(i===3){for(const y of [9,14.5,20,25.5])for(let q=0;q<4;q++)s.surface(4+q*10,10+q*10,G+y,G+y+2,.04,uv('slit')); put(s,8,32,G,G+5.4,.05,'lobby',0,1);
        s.extrusion(6,34,G+5.4,G+6,0,4.4,uv('teal')); for(const a of [7,20,32.6])s.extrusion(a,a+.4,G,G+5.4,3.6,4,uv('steel'));}
    }
    s.extrusion(0,L,G+SOUTH,G+SOUTH+.5,-.5,.25,uv('edge'));});
  deck(house,G+SOUTH+.1,'deckpale');
  {const q=at([west(6,8),west(28,8),west(28,30),west(6,30)]);each(q,s=>s.surface(0,s.length,G+SOUTH,G+SOUTH+2.2,0,uv('metal')));deck(q,G+SOUTH+2.2);}

  // ---- low glass hall between the exhibition hall and the offices ----
  const link=at([[25.5,35.7],[41.2,23.3],slab(WIDE,DEEP),slab(0,DEEP),[24,60]]);
  each(link,(s,i)=>{if(i>1)return;for(let a=0;a<s.length-.02;a+=12)for(let j=0;j<4;j++)put(s,a,min(s.length,a+12),G+j*5,G+j*5+5,0,j?'glass'+j:'lobby',0,(min(s.length,a+12)-a)/12);s.surface(0,s.length,y0,G,0,uv('metal'));s.extrusion(0,s.length,G+20,G+20.7,-.4,.4,uv('edge'));
    detail(()=>{for(let j=1;j<4;j++)s.extrusion(0,s.length,G+j*5-.08,G+j*5+.08,0,.2,uv('steel'));});});
  deck(link,G+20.1);

  // ---- office slab ----
  const ring=at([slab(0),slab(0,DEEP),slab(WIDE,DEEP),slab(WIDE)]), F=(TOWER-6)/14;
  // Lift shaft on the hall side: metres from the left end as seen from the stream.
  const SHAFT=[14,21.5];
  each(ring,(s,i)=>{const L=s.length, n=max(1,round(L/12)), W=L/n, base=i===1?20:5.5;
    const crown=i===1?l=>L-l<SHAFT[0]:()=>false;
    if(i!==1){for(let a=0;a<n;a++)put(s,a*W,(a+1)*W,G,G+6,-.6,'lobby'); s.cap(0,L,G+6,0,-.6,uv('shade')); s.surface(0,L,y0,G,0,uv('metal')); s.cap(0,L,G,-.6,0,uv('deckgrey'));}
    for(let j=0;j<14;j+=2)for(let a=0;a<n;a++){const y=G+6+j*F; if(i===1&&y+2*F<G+20)continue; put(s,a*W,(a+1)*W,y,y+2*F,0,'glass'+floor(hash(a+i*5,j*3+1)*4));}
    // The pale band with the name on the southern part, plain glass on the northern part.
    for(const [l,r] of i===1?[[0,L-SHAFT[1]],[L-SHAFT[0],L]]:[[0,L]]){const pale=!crown((l+r)/2)&&i!==2;
      if(pale){s.surface(l,r,G+TOWER-4.2,G+TOWER+2.6,.05,uv('crown'));detail(()=>{for(let y=G+TOWER-2.5;y<G+TOWER+2;y+=1.7)s.surface(l,r,y,y+.05,.08,uv('metal'));});s.cap(l,r,G+TOWER-4.2,.05,0,uv('shade'));s.cap(l,r,G+TOWER+2.6,-.5,.05,uv('edge'));}
      else {for(let a=l;a<r-.1;a+=12)put(s,a,min(r,a+12),G+TOWER,G+TOWER+3.4,0,'glass1',0,(min(r,a+12)-a)/12,0,.5);s.cap(l,r,G+TOWER+3.4,-.5,0,uv('steel'));}}
    detail(()=>{for(let j=1;j<=14;j++){const y=G+6+j*F; if(i===1&&y<G+20)continue; if(y<G+TOWER-4.2)s.extrusion(0,L,y-.06,y+.06,0,.14,uv('rib'));}
      const m=round(L/1.5);for(let c=0;c<=m;c++){const a=L*c/m;s.surface(max(0,a-.035),min(L,a+.035),G+(i===1?20:6),G+TOWER-(i===2?0:4.2),.05,uv('rib'));}});
    if(i!==1){s.extrusion(0,L,G+5.6,G+6.1,-.5,.35,uv('edge'));}
  });
  // Main door on the street side.
  {const s=strip(ring[3],ring[0]);s.extrusion(17,34,G+4.4,G+4.9,0,5,uv('edge'));for(const a of [18,32.6])s.extrusion(a,a+.4,G-.5,G+4.4,4.2,4.6,uv('steel'));}
  deck(ring,G+TOWER+2); each([...ring].reverse(),s=>s.surface(0,s.length,G+TOWER+2,G+TOWER+2.6,.5,uv('rib')));
  // The green shaft stands out from the wall and above the roof, with a lit room at its head.
  {const h=strip(ring[1],ring[2]),L=h.length,[a,b]=[L-SHAFT[1],L-SHAFT[0]],p=(s,d)=>{const [x,,z]=h.p(s,0,d);return [x,z];}, q=[p(a,-3),p(a,4.2),p(b,4.2),p(b,-3)];
    q.reverse(); const cw=[p(a,4.2),p(b,4.2),p(b,-3),p(a,-3)];
    each(cw,(s,i)=>{const from=i===2?G+TOWER+2:G+19; for(let y=from;y<G+PEAK-3.4;y+=8)put(s,0,s.length,y,min(G+PEAK-3.4,y+8),0,'shaft',0,s.length/8); s.surface(0,s.length,G+PEAK-3.4,G+PEAK-1.4,0,uv('mint'));s.surface(0,s.length,G+PEAK-1.4,G+PEAK,0,uv('steel'));
      detail(()=>{for(let y=G+22;y<G+PEAK;y+=2.2)if(y>from)s.surface(0,s.length,y-.05,y+.05,.03,uv('mint'));});});
    deck(cw,G+PEAK,'edge');}
  // Plant and a mast.
  {const q=at([slab(4,5),slab(30,5),slab(30,17),slab(4,17)]);each(q,s=>s.surface(0,s.length,G+TOWER+2,G+TOWER+4.4,0,uv('metal')));deck(q,G+TOWER+4.4,'deckpale');
    detail(()=>{const [x,z]=world(slab(2,21));for(const [r,y,Y] of [[.28,TOWER+2,TOWER+9],[.12,TOWER+9,TOWER+14]]){const m=[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];each(m,s=>s.surface(0,s.length,G+y,G+Y,0,uv('steel')));}});}

  // Names in plain letters: the corporation on the round end, the building on the pale band.
  const text='한국농수산식품유통공사', K=.125, len=width(text,K); let from=pts.slice(1).reduce((s,p,i)=>s+hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0)*.36;
  write((m,y)=>{let r=from-m,i=0;for(;i<pts.length-2;i++){const l=hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);if(r<=l)break;r-=l;}return strip(pts[i],pts[i+1]).p(max(0,r),y,.3);},text,K,G+DRUM-3.9,'name',.95);
  if(from-len<0)throw Error('name runs off the round end');
  {const s=strip(ring[1],ring[2]),T='AT CENTER';write((m,y)=>s.p(s.length-SHAFT[1]-3.5-m,y,.2),'AT',.22,G+TOWER-3.1,'green',1);write((m,y)=>s.p(s.length-SHAFT[1]-9.6-m,y,.2),'CENTER',.15,G+TOWER-2.9,'name',.95);
   const f=strip(ring[3],ring[0]);write((m,y)=>f.p(f.length/2+7-m,y,.2),'AT',.22,G+TOWER-3.1,'green',1);write((m,y)=>f.p(f.length/2+.9-m,y,.2),'CENTER',.15,G+TOWER-2.9,'name',.95);}
  const asset=await pack(k,png), pad=[HALLRING,HOUSE,[slab(0),slab(0,DEEP),slab(WIDE,DEEP),slab(WIDE)],[[25.5,35.7],[41.2,23.3],slab(WIDE,DEEP),slab(0,DEEP),[24,60]]];
  return {asset,coll:[HALL-.4,SOUTH+.1,TOWER+2,20.1].map((h,i)=>({pts:pad[i],low:-6,h:+(G+h).toFixed(2)}))};
}
