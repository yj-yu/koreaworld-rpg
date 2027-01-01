// Main building of Kyung Hee University Medical Center (Hoegi-dong, Dongdaemun-gu): a slim white ward tower with bowed balconies
// on a wide base of three storeys and a terrace storey that is set back.
// The outline is mapped (OpenStreetMap). The east front follows one older photograph on Wikimedia Commons, 경희의료원_외관
// (looked at, never copied): storeys, window bays, pillars, bowed balconies, side wings, narrower top storey, blue awnings, the
// small house with a green roof and the canopy over the door. The place of the tower also fits its shadow on Sentinel-2 pictures.
// Its depth, storey heights, the other three sides, roofs, lettering and lit rooms are estimates. Later changes are not known.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, width } from './severance-towers.mjs';

const {floor,round,min,max,hypot}=Math;
export const BASE=13.4, TERRACE=17.4, F=3.4, N=11, WING=TERRACE+N*F, TOP=WING+5, PEAK=TOP+2.6;
// Metres east and south of the middle of the lot, clockwise on the map from the north west corner.
export const RING=[[-20.7,-17.9],[-12.6,-17.4],[-12,-21.8],[5.5,-20.5],[5.4,-19],[10.7,-18.8],[10.7,-15.5],[17.4,-15.2],[16.7,.4],[11.6,-.1],[7,71.9],[-28.3,69.6]];
const P=RING[9], Q=RING[10], LONG=hypot(Q[0]-P[0],Q[1]-P[1]);
// Metres from the north end of the east front, metres back from it.
export const front=(s,d=0)=>{const u=(Q[0]-P[0])/LONG,v=(Q[1]-P[1])/LONG;return [P[0]+u*s-v*d,P[1]+v*s+u*d];};
export const WARDS=[22,58], DEEP=17, MID=[28.7,51.2];
const SET=1;                                         // the tower stands this far behind the front of the base
const bow=s=>{const t=(s-(MID[0]+MID[1])/2)/((MID[1]-MID[0])/2);return 2.1-1.5*t*t;};
export const CROWN=[...[28.7,33.7,37.9,42,46.2,51.2].map(s=>front(s,SET-bow(s))),front(51.2,SET+13),front(28.7,SET+13)];

export async function kyungheeHospital(site) {
  const k=kit(site,[['white',[186,186,182]],['wall',[178,179,176]],['band',[190,190,186]],['dim',[112,114,116]],['sky',[70,142,186],[8,16,22]],['leafy',[44,112,84]],['stone',[128,126,116]],['deck',[128,130,128]],['decklight',[152,153,150]],['name',[34,58,104],[196,214,244]]],.72,304,300,{detailWithin:170});
  const {cell,uv,png,strip,roof,face,put,tiled,write,world,detail}=k, G=site.ground, at=q=>q.map(world);
  const each=(q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i)), deck=(q,y,name='deck')=>roof(q,y,uv(name).slice(0,3));
  // Sliding windows of the wards, 5 m by 2.1 m: four sashes, curtains, some rooms lit at night.
  for(let n=0;n<8;n++)cell('ward'+n,n%4*102,floor(n/4)*48,100,46,(u,v)=>{
    const a=u*4,c=min(3,floor(a)),x=a-c, bar=x<.06||x>.95||v<.05||v>.94||(v>.7&&v<.73), curtain=hash(c+n*5,3)>.6, on=hash(n,31)>.55;
    let day=mix([92,108,118],[36,46,54],v*.9+.1*hash(c+n,8)); if(curtain)day=mix([190,190,180],[150,152,146],v).map(q=>q*(floor(u*50)%2?.94:1)); else if(hash(c+n*3,12)>.72)day=mix(day,[96,128,120],.5);
    const lit=mix([240,226,190],[140,122,90],v).map(q=>q*(curtain?.9:.7+.3*hash(c,n)));
    return pair(bar?[128,132,134]:day,on?bar?[80,74,60]:lit:[9,11,15]);});
  // Offices of the base, 5 m by 2.5 m, with pale green blinds.
  for(let n=0;n<4;n++)cell('office'+n,n*102,98,100,54,(u,v)=>{
    const a=u*4,c=min(3,floor(a)),x=a-c,bar=x<.05||x>.96||v<.05||v>.95||(v>.3&&v<.33), drop=.35+.6*hash(floor(c/2)+n*2,4), tone=hash(n,9)>.8?[170,152,116]:[128,168,146];
    const day=v<drop?tone.map(q=>q*(.92+.08*(floor(v*26)%2))):mix([66,84,84],[34,44,46],v), on=hash(n,71)>.6;
    return pair(bar?[140,144,144]:day,on?bar?[70,66,56]:mix([214,216,196],[126,122,100],v).map(q=>v<drop?q*.72:q):[8,11,13]);});
  // Deep balconies: dark glass doors behind, 6.2 m by 2.5 m.
  for(let n=0;n<3;n++)cell('balcony'+n,n*126,156,124,52,(u,v)=>{
    const a=u*5,c=min(4,floor(a)),x=a-c,bar=x<.05||x>.96||v<.07; const curtain=hash(c+n*7,2)>.76, day=curtain?[74,80,82]:mix([44,52,58],[20,25,30],v);
    const on=hash(floor(c/2.5)+n*3,41)>.45;return pair(bar?[88,92,94]:day,on?bar?[58,52,42]:mix([226,208,168],[118,100,72],v):[7,9,12]);});
  cell('lobby',380,156,124,52,(u,v,i,j)=>{const post=i%30<2||j<3;return pair(post?[120,122,120]:mix([84,100,100],[40,48,50],v),post?[30,28,24]:j<10&&i%30>9&&i%30<22?[250,240,212]:mix([190,174,140],[84,74,56],v));});
  // Painted concrete with rain marks, 12 m by one storey.
  cell('paint',0,212,248,70,(u,v,i,j)=>{const run=hash(i>>2,3);return pair([178,179,176].map(c=>c*(j<2||i%124<1?.86:.955+.045*hash(i>>3,j>>3)-.05*run*run*(1-v))),[5,5,5]);});

  const y0=G-6;
  // A storey of windows between piers. n bays over l..r, sill and head of the panes, how deep they sit.
  const row=(s,l,r,y,h,{sill,head,name,n=max(1,round((r-l)/5)),pier=.5,deep=.28,seed=0,wall='white'})=>{
    const W=(r-l)/n; s.surface(l,r,y,y+sill,0,uv(wall)); s.surface(l,r,y+head,y+h,0,uv(wall));
    for(let i=0;i<n;i++){const a=l+i*W+pier/2,b=a+W-pier; put(s,a,b,y+sill,y+head,-deep,name+floor(hash(seed+i*3,round(y*7))*(name==='ward'?8:name==='office'?4:3)));}
    for(let i=0;i<=n;i++)s.surface(max(l,l+i*W-pier/2),min(r,l+i*W+pier/2),y+sill,y+head,0,uv(wall));
    s.cap(l,r,y+sill,-deep,0,uv('band'));
    detail(()=>{s.cap(l,r,y+head,0,-deep,uv('dim'));for(let i=0;i<n;i++)for(const [e,t] of [[l+i*W+pier/2,0],[l+(i+1)*W-pier/2,1]])s.end(e,y+sill,y+head,t?-deep:0,t?0:-deep,uv('dim'));});
  };
  // ---- base ----
  const ring=at(RING), D=[38,49.3];                                   // the canopy over the main door, metres along the front
  each(ring,(s,i)=>{const L=s.length, east=i===9; s.surface(0,L,y0,G,0,uv('stone'));
    if(L<4.6){tiled(s,0,L,G,G+BASE-1,0,'paint',12,F);}
    else for(let j=0;j<3;j++)row(s,0,L,G+j*4.15,4.15,{sill:1.15,head:3.65,name:'office',seed:i*17+j*5,pier:.42,wall:j%2?'band':'white'});
    s.surface(0,L,G+BASE-.95,G+BASE-.5,0,uv('dim')); s.extrusion(-.3,L+.3,G+BASE-.5,G+BASE+.35,-.5,.7,uv('band'));
    if(L>4.6)detail(()=>{const n=round(L/5);for(let q=0;q<=n;q++){const a=min(L-.16,max(.16,L*q/n));s.extrusion(a-.16,a+.16,G,G+BASE-.5,0,.45,uv('white'));}
      // Window coolers hang from every second bay, as in the photograph.
      if(east)for(let q=1;q<n;q+=2)s.extrusion(L*(q+.72)/n,L*(q+.72)/n+.75,G+5.4,G+5.95,0,.5,uv('light'));});});
  deck(ring,G+BASE+.02,'decklight');
  const e=strip(...at([front(0),front(LONG)]));
  // Main door: a deep flat canopy on round-cornered piers, a lit lobby behind it and a low ramp wall.
  put(e,D[0]-7,D[0]+2,G,G+3.9,.06,'lobby'); put(e,D[0]+2,D[1],G,G+3.9,.06,'lobby');
  e.extrusion(D[0]-7.3,D[1]+.4,G+4,G+5.1,0,6.4,uv('stone'),uv('deck'),uv('dim'));
  for(const a of [D[0]-6,D[0]+2,D[1]-1.4]){e.extrusion(a,a+.8,G-3,G+4,5,5.8,uv('white'));}
  e.extrusion(D[0]-12,D[1]+6,G-4,G+.02,0,8.4,uv('stone'),uv('decklight'));
  // ---- terrace storey ----
  const terrace=at([front(1,1.5),front(71,1.5),front(71,DEEP+2.5),front(1,DEEP+2.5)]);
  each(terrace,(s,i)=>{const L=s.length; row(s,0,L,G+BASE,TERRACE-BASE-.0,{sill:.7,head:2.75,name:'ward',seed:60+i*9,pier:.3});
    s.extrusion(0,L,G+TERRACE,G+TERRACE+.55,-.3,0,uv('band'));
    detail(()=>{const n=round(L/5);for(let q=0;q<=n;q++){const a=min(L-.12,max(.12,L*q/n));s.extrusion(a-.12,a+.12,G+BASE,G+TERRACE+1.3,0,.3,uv('white'));}});});
  deck(terrace,G+TERRACE+.02);
  // Blue awnings along the terrace north of the tower.
  for(let q=0;q<8;q++){const l=1.4+q*2.52,r=l+2.44,y=G+BASE+2.8, c=uv('sky'), t=e, m=[[-1.5,.75],[-.6,.6],[.1,0]];
    for(let i=0;i<2;i++){const [d,h]=m[i],[D2,h2]=m[i+1];face([t.p(l,y+h2-.25,D2),t.p(l+.2,y+h,d),t.p(r-.2,y+h,d),t.p(r,y+h2-.25,D2)],c);}
    face([t.p(l,y-.25,.1),t.p(l,y-.25,-1.5),t.p(l+.2,y+.75,-1.5)].reverse(),uv('sky').slice(0,3)); face([t.p(r,y-.25,-1.5),t.p(r,y-.25,.1),t.p(r-.2,y+.75,-1.5)].reverse(),uv('sky').slice(0,3));}
  // The small white house with a green gable on the roof, south of the tower.
  {const y=G+TERRACE,h=3.2,q=at([front(60,5),front(69,5),front(69,16),front(60,16)]); each(q,(s,i)=>{s.surface(0,s.length,y,y+h,0,uv('white')); if(!(i%2)){const L=s.length;face([s.p(0,y+h,0),s.p(L/2,y+h+2.6,0),s.p(L,y+h,0)],uv('dim').slice(0,3)); put(s,1,L/2-1,y+.8,y+2.6,.03,'ward1',0,.7);put(s,L/2+1,L-1,y+.8,y+2.6,.03,'ward2',0,.7);}});
    const [a,b]=[strip(q[0],q[1]),strip(q[2],q[3])], m=a.length/2, W=strip(q[1],q[2]).length;
    face([a.p(-.7,y+h-.35,.8),a.p(-.7,y+h-.35,-W-.8),a.p(m,y+h+2.75,-W-.8),a.p(m,y+h+2.75,.8)],uv('leafy')); face([a.p(m,y+h+2.75,.8),a.p(m,y+h+2.75,-W-.8),a.p(2*m+.7,y+h-.35,-W-.8),a.p(2*m+.7,y+h-.35,.8)],uv('leafy'));}
  // Plain plant rooms on the roof north of the tower and behind it.
  for(const [s0,s1,d0,d1,h,y] of [[2,8,8,16,4.4,TERRACE],[9,20.5,7,17,6.8,TERRACE],[14,22,10,18,9,TERRACE],[24,40,21,30,3.4,BASE],[46,62,22,31,4.2,BASE]]){
    const q=at([front(s0,d0),front(s1,d0),front(s1,d1),front(s0,d1)]); each(q,s=>tiled(s,0,s.length,G+y,G+y+h,0,'paint',12,F)); deck(q,G+y+h,'decklight');}

  // ---- ward tower ----
  const tower=at([front(WARDS[0],SET),front(WARDS[1],SET),front(WARDS[1],SET+DEEP),front(WARDS[0],SET+DEEP)]), low=G+BASE;
  each(tower,(s,i)=>{const L=s.length, storey=(l,r,n,seed)=>{for(let j=-1;j<N;j++){const y=j<0?low:G+TERRACE+j*F,h=j<0?TERRACE-BASE:F;row(s,l,r,y,h,{sill:1.1,head:3,name:'ward',seed:seed+j*7,n,pier:n>1?.6:1.7});}};
    if(i===0){storey(0,MID[0]-WARDS[0],1,3);storey(MID[1]-WARDS[0],L,1,11);}
    else if(i===2)storey(0,L,7,29);
    else {tiled(s,0,L,low,G+WING,0,'paint',12,F);for(let j=0;j<N;j++)for(const a of [3,L-5.2])put(s,a,a+2.2,G+TERRACE+j*F+1.1,G+TERRACE+j*F+2.8,.03,'ward'+floor(hash(j,i*3+a)*8),0,.45);}
    s.extrusion(0,L,G+WING,G+WING+.9,-.35,.12,uv('band'));
    detail(()=>{for(let j=0;j<=N;j++)s.extrusion(0,L,G+TERRACE+j*F-.05,G+TERRACE+j*F+.05,0,.07,uv('dim'));});});
  deck(tower,G+WING+.1);
  // Bowed middle: rooms at either side, open balconies between them with a stepped white parapet.
  const face0=CROWN.slice(0,6).map(world);
  for(let i=0;i<5;i++){const s=strip(face0[i],face0[i+1]),L=s.length,side=i===0||i===4;
    for(let j=-1;j<N;j++){const y=j<0?low:G+TERRACE+j*F,h=j<0?TERRACE-BASE:F;
      if(side){row(s,0,L,y,h,{sill:1.1,head:3,name:'ward',seed:40+i+j*3,n:1,pier:.45});continue;}
      s.extrusion(0,L,y-.2,y+1.3,-.22,.12,uv('white'),uv('band')); s.cap(0,L,y+.05,-1.7,0,uv('deck')); s.cap(0,L,y+h-.15,0,-1.7,uv('dim'));
      put(s,0,L,y,y+h-.15,-1.6,'balcony'+floor(hash(i+5,j*3+9)*3),0,.66);
      if(i!==2)detail(()=>s.extrusion(i===1?0:L-1.3,i===1?1.3:L,y+1.3,y+1.7,-.22,.12,uv('white')));}
    if(!side){s.surface(0,L,G+WING-.15,G+WING,.12,uv('white'));}
    // A pale band closes the middle at the top, then the storey under the roof plate.
    s.extrusion(0,L,G+WING,G+WING+1.2,-.3,.2,uv('band'));}
  for(const [i,a] of [[0,0],[1,0],[3,0],[4,1]]){const s=strip(face0[i],face0[i+1]),x=a?s.length:0;s.extrusion(max(0,x-.3),max(0,x-.3)+.34,low,G+WING+1.2,-1.7,i%4?.16:.55,uv('white'));}
  {const s=strip(face0[2],face0[3]);s.extrusion(0,.22,low,G+WING,-1.5,-.1,uv('white'));}
  // Cheeks that close the bowed part against the wings.
  for(const [p,s0,flip] of [[face0[0],MID[0],0],[face0[5],MID[1],1]]){const q=world(front(s0,SET+.4)),s=flip?strip(p,q):strip(q,p);s.surface(0,s.length,low,G+WING+1.2,0,uv('wall'));}
  const crown=at(CROWN), head=q=>q.map(([x,z],i)=>{const c=q.reduce((s,p)=>[s[0]+p[0]/q.length,s[1]+p[1]/q.length],[0,0]),l=hypot(x-c[0],z-c[1]);return [x+(c[0]-x)*1.1/l,z+(c[1]-z)*1.1/l];});
  each(head(crown),(s,i)=>{row(s,0,s.length,G+WING,TOP-WING-1.7,{sill:1.2,head:3,name:'ward',seed:90+i,pier:.5});});
  each(crown,s=>{const L=s.length;s.surface(0,L,G+TOP-1.7,G+TOP,.35,uv('white'));s.cap(-.3,L+.3,G+TOP,-.4,.35,uv('band'));s.cap(0,L,G+TOP-1.7,.35,-1.3,uv('dim'));});
  deck(crown,G+TOP-.3); deck(crown,G+WING+.12);
  for(const [s0,s1,d0,d1,h] of [[30.5,39,4,10,2.6],[43,47,5,9,2]]){const q=at([front(s0,d0),front(s1,d0),front(s1,d1),front(s0,d1)]);each(q,s=>s.surface(0,s.length,G+TOP-.3,G+TOP+h,0,uv('white')));deck(q,G+TOP+h,'decklight');}
  // The name in plain letters on the canopy.
  {const T='경희의료원',K=.13,w=width(T,K);const m0=(D[0]-7+D[1])/2;e.extrusion(m0-w/2-.7,m0+w/2+.7,G+5.1,G+7.6,5.7,5.95,uv('light'));write((m,y)=>e.p((D[0]-7+D[1])/2+w/2-m,y,6.05),T,K,G+5.2,'name',.95);}
  const asset=await pack(k,png), box=(s0,s1,d0,d1)=>[front(s0,d0),front(s1,d0),front(s1,d1),front(s0,d1)];
  return {asset,coll:[[RING,BASE],[box(1,71,1.5,DEEP+2.5),TERRACE],[box(...WARDS,SET,SET+DEEP),WING],[CROWN,TOP],[box(D[0]-7.3,D[1]+.4,-6.4,0),5.1,4]].map(([pts,h,low])=>({pts,low:low?+(G+low).toFixed(2):-7,h:+(G+h).toFixed(2)}))};
}
