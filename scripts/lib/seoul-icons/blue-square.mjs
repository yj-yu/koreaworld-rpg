// Blue Square, the performance hall in Hannam-dong opened in 2011.
// Sources: the lot outline, whose west and south walls agree to a few metres
// with the one free photograph (2023, from the far side of Itaewon-ro at Exit 1
// of Hangangjin Station), and a median of six Sentinel-2 scenes of 2026 for
// the pale roof. Measured in that photograph: roof edge 17 m and corner
// penthouse 19.6 m above the street, storeys of 5.5 m between white
// ledges, the recessed glass ground floor, four tall white frames on the street
// side, the covered stair on the south side with its landings.
// Estimates: the north and east walls, everything below the street level on the
// falling side, the link between the two masses, the south-east hall and its
// arm apart from the tall glass cube at the west end, doors, roof plant and lit rooms.
// The frames carry show posters in reality and are left blank here. The real
// letters read BLUE SQUARE with a square emblem, given here as plain Korean.
// The yellow and orange container gallery (2012) was still let in 2026, but no
// source shows where on the site it stands, so it is left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,abs,hypot}=Math;
// Origin over the main hall, level of Itaewon-ro at the entrance as in the road survey (NGII HD map), about 4 m under the elevation grid.
const AT=[2185,2840], STREET=49.3, TOP=17, PENT=19.6, HIGH=15.7, EAST=9.9, LOW=4.4, STOREY=5.5, EDGE=1.55, BAND=1.45;
// Clockwise on the map, world metres: main hall, the hall in the south-east, its low
// arm and the tall cube at the end of the arm. In the photograph only the cube
// rises over the forecourt trees; what lies behind it stays under 12 m.
const MAIN=[[2137.6,2809.5],[2192.5,2814.6],[2187.3,2872.7],[2132.5,2867.8]];
const HALL=[[2197.2,2871.5],[2227.7,2874.3],[2226.2,2891],[2210.3,2904.3],[2206.2,2909.9],[2193.8,2908.8]];
const ARM=[[2167.8,2884.8],[2195.9,2887.3],[2195.1,2896.2],[2167.1,2894.1]], CUBE=[[2159.3,2884],[2167.8,2884.8],[2167.1,2894.1],[2158.6,2893.5]];
const LINK=[[2187.9,2866.3],[2203,2867.7],[2202.5,2872.4],[2187.4,2871.3]];
const local=p=>p.map(([a,b])=>[fix(a-AT[0]),fix(b-AT[1])]);
// A point t metres east of the south-west corner and o metres in front of the south wall.
const LEN=hypot(MAIN[2][0]-MAIN[3][0],MAIN[2][1]-MAIN[3][1]), D=[0,1].map(i=>(MAIN[2][i]-MAIN[3][i])/LEN);
const south=(t,o)=>[MAIN[3][0]+D[0]*t-D[1]*o,MAIN[3][1]+D[1]*t+D[0]*o];

export function place(heightAt) {
  const [x,z]=AT, base=fix(STREET-heightAt(x,z));
  return {
    id:'blue-square',name:'블루스퀘어',english:'Blue Square',gu:'용산구',x,z,h:fix(base+PENT),r:62,
    levels3:{base},
    // The elevation grid smooths the forecourt into the slope. In the photograph
    // cars stand level with the street along the west and south walls.
    levels:[[2130,2810,49.4,49.2],[2140,2810,49.5,49.2],[2130,2820,48.9,49.2],[2140,2820,50,49.2],[2130,2830,50,49.2],[2130,2840,50.2,49.2],
      
      [2140,2830,50.8,49.2],[2140,2840,51.4,49.2],[2140,2850,51.4,49.2],[2130,2860,50.2,49.2],[2140,2860,51.4,49.2],[2150,2860,52.6,49.2],
      [2160,2860,53.3,49.2],[2170,2860,53.3,49.2],[2130,2870,50.4,49.2],[2140,2870,51.6,49.2],[2150,2870,52.7,49.2],[2160,2870,53.3,49.2],
      [2170,2870,53.3,49.2],[2130,2880,50.6,49.2],[2140,2880,51.8,49.2],[2150,2880,52.9,49.2],[2160,2880,53.3,49.2],[2170,2880,53.3,49.2],
      [2130,2890,49.3,49.2],[2140,2890,51.5,49.2],[2150,2890,52.7,49.2]],
    tile:'4_5',
    parcels:[{index:95,was:17,h:10,tint:[46,78,108],at:[2185.39,2875.35],
      key:'f9c09566c94feab6cb437ecfdb4f3b12d1b056faf6026cbe007cadfb6c80d1e1',pts:[[2156,2832],[2168,2833],[2167,2845],[2155,2844]]}],
    pins:[{x:2162,z:2841,h:20,name:'블루스퀘어',english:'Blue Square'}],
  };
}

const glyphs={
  블:[14,'21 24 a4 a1/22 a2/06 c6/28 a8 aa 2a 2c ac'],루:[14,'20 a0 a2 22 25 a5/07 c7/67 6b'],스:[14,'61 17/61 b7/0a ca'],
  퀘:[15,'11 71 74/13 73/43 46/07 87/67 6a/a0 ab/a5 85/d0 db'],어:[15,'31 51 62 66 57 37 26 22 31/b0 bb/75 b5'],
};

export async function build(site) {
  const k=kit(site,[['ledge',[202,205,205],[16,17,20]],['orange',[158,98,54],[52,28,12]],['tread',[140,140,138],[26,24,20]],['riser',[112,112,111],[16,15,13]],
    ['steel',[70,74,80]],['column',[184,186,186],[60,56,46]],['letter',[214,218,222],[236,240,246]],['glassrail',[30,72,108],[10,18,30]],['blank',[92,102,114],[10,12,16]],['lamp',[214,210,196],[255,232,184]],
    ['rib',[22,52,84],[6,10,18]],['plant',[150,154,156]],['felt',[172,173,168],[5,5,6]]],.34,512);
  const {cell,uv,png,strip,roof,face,put,box,tiled,detail}=k, B=site.levels3.base;
  const Y=v=>B+v;

  // One storey of blue glass, 12 m by 5.5 m: a row of pale blue panels on top,
  // below it strips of clear and coloured glass with small white casements.
  for(let n=0;n<4;n++)cell('storey'+n,n%2*254,floor(n/2)*110,250,106,(u,v,i,j)=>{
    const p=floor(i/15.625), f=i-p*15.625, joint=f<1, room=floor(i/62.5);
    const lit=hash(room+n*5,17)>.66;
    if(j<25){const t=.93+.13*hash(p,n+3);return pair(joint||j===24?[16,40,64]:mix([40,88,117],[32,73,101],v*4).map(c=>c*t),[5,10,17]);}
    // Strips run through the whole storey, one or two to a panel.
    const s=floor(i/7.8), h=hash(s+(hash(p,n)>.5?1:0),n*7+1);
    let day=h>.72?[26,64,98]:h>.45?[21,48,74]:[18,34,51], night=lit?(h>.72?[36,66,100]:[96,102,102]):[5,9,18];
    day=mix(day,[30,62,96],.3*(1-v)); if(lit)night=mix(night,[48,56,68],v*.8);
    if(joint){day=mix(day,[8,20,38],.6);night=night.map(c=>c*.5);}
    // Casements in threes, sill about a metre above the ledge.
    for(const [a,q] of [[30+18*(n%2),3],[104,2],[186-14*(n%3),3]])if(i>=a&&i<a+q*9&&j>=77&&j<87){
      const g=(i-a)%9; if(g<1||j<78||j>85||i===a+q*9-1)return pair([150,162,172],[30,34,40]);
      return pair([18,40,66],night);
    }
    return pair(day,night);
  });
  cell('band',0,222,250,29,(u,v,i,j)=>{const p=floor(i/15.625),f=i-p*15.625;return pair(f<1?[16,42,66]:mix([38,86,115],[31,71,99],v).map(c=>c*(.93+.13*hash(p,40))),[6,11,18]);});
  // Penthouse glass, 12 m by 2.6 m.
  cell('pent',254,222,250,50,(u,v,i,j)=>{const p=floor(i/25);return pair(i%25<1||j<2?[60,92,116]:mix([48,104,136],[30,78,112],v).map(c=>c*(.92+.14*hash(p,41))),[7,12,20]);});
  // Panels of the cube, 12 m by 4.4 m, blue and on the south side pale green.
  for(const [n,o,a,b] of [['cube',0,[40,82,112],[28,62,90]],['green',254,[126,160,154],[98,136,134]]])cell(n,o,402,250,62,(u,v,i,j)=>{
    const p=floor(i/31.25),q=floor(j/31);return pair(i%31.25<1||j%31<1?a.map(c=>c*.6):mix(a,b,v).map(c=>c*(.9+.16*hash(p,q+n.length*9))),[6,11,17]);});
  // Glazed ground floor, 12 m by 2.95 m, five panes. Lobby lights behind.
  for(let n=0;n<2;n++)cell('lobby'+n,n*254,276,250,58,(u,v,i,j)=>{
    const b=i%50; if(b<2||j<2||j>55||j===14)return pair([92,98,104],[18,18,18]);
    let day=mix([66,84,94],[30,38,46],v), night=mix([226,212,180],[112,100,78],v);
    if(j<14){day=mix([92,108,116],[70,84,92],v*4);night=[214,204,178];}
    if(hash(floor(i/50),n+60)>.6){day=mix(day,[96,104,104],.35);night=mix(night,[120,112,96],.5);}
    if(j>40&&hash(floor(i/16),n+9)>.62){day=mix(day,[18,22,26],.5);night=night.map(c=>c*.45);}
    if(n===1&&abs(b-25)<1)return pair([92,98,104],[18,18,18]);
    if(n===1&&(b===22||b===28)&&j>24&&j<44)return pair([176,180,182],[200,196,184]);
    return pair(day,night);
  });
  // Pale panels of the base on the falling side, 6 m by 3 m.
  cell('base',0,338,124,62,(u,v,i,j)=>pair([148,149,147].map(c=>c*(i%31<1||j%31<1?.8:.95+.07*hash(floor(i/31),floor(j/31)+3)+.03*hash(i>>2,j>>2))),[6,6,7]));
  cell('louvre',128,338,60,62,(u,v,i,j)=>pair(i<2||i>57||j<2||j>59?[96,102,108]:j%5<2?[98,104,110]:[38,43,50],[6,6,7]));
  cell('shutter',192,338,60,62,(u,v,i,j)=>pair(i<3||i>56||j<3?[80,86,92]:[132,137,141].map(c=>c*(j%4<1?.82:1)),[7,7,8]));
  cell('roof',256,338,124,62,(u,v,i,j)=>pair([176,177,172].map(c=>c*(i%41<1?.9:.95+.07*hash(i>>3,j>>3))),[5,5,6]));
  // Standing seam roof over the stair, 4 m by 4 m.
  cell('seam',384,338,124,62,(u,v,i,j)=>pair([146,153,149].map(c=>c*(j%8<1?.78:.96+.05*hash(j>>3,i>>4))),[9,10,10]));
  cell('pave',0,466,124,30,(u,v,i,j)=>pair([140,136,130].map(c=>c*(i%20<1||j%20<1?.86:.94+.09*hash(floor(i/20),floor(j/20)+1))),[10,10,9]));

  let salt=0;
  // Blue glass from the roof edge down: n storeys, then the lower band.
  const glazed=(side,l,r,T,n,ribs=false)=>{
    salt++;
    tiled(side,l,r,Y(T-EDGE),Y(T),0,'band',12,EDGE);
    for(let i=0;i<n;i++){const y=T-EDGE-STOREY*(i+1);
      tiled(side,l,r,Y(y),Y(y+STOREY),0,a=>'storey'+floor(hash(floor(a)+i*13,salt)*4),12,STOREY);
      box(side,l,r,Y(y+STOREY-.11),Y(y+STOREY+.11),0,.24,'ledge');}
    const low=T-EDGE-STOREY*n;
    box(side,l,r,Y(low-.11),Y(low+.11),0,.24,'ledge');
    tiled(side,l,r,Y(low-BAND),Y(low),0,'band',12,BAND);
    // Slim ribs in front of the joints.
    if(ribs)detail(()=>{for(let s=l+1.5;s<r-.5;s+=1.5)for(let i=0;i<n;i++){const y=T-EDGE-STOREY*(i+1);
      side.surface(s-.03,s+.03,Y(y+.11),Y(y+STOREY-.11),.09,uv('rib'));side.end(s-.03,Y(y+.11),Y(y+STOREY-.11),0,.09,uv('rib'));side.end(s+.03,Y(y+.11),Y(y+STOREY-.11),.09,0,uv('rib'));}});
    return low-BAND;
  };
  // Flat roof behind an upstand with a white coping.
  const inside=(a,b)=>[MAIN[0][0]+(MAIN[1][0]-MAIN[0][0])*a+(MAIN[3][0]-MAIN[0][0])*b,MAIN[0][1]+(MAIN[1][1]-MAIN[0][1])*a+(MAIN[3][1]-MAIN[0][1])*b];
  const crown=(ring,T)=>{
    ring.forEach((p,i)=>{const s=strip(p,ring[(i+1)%ring.length]);box(s,-.1,s.length+.1,Y(T-.02),Y(T+.14),-.4,.14,'ledge');
      const q=strip(ring[(i+1)%ring.length],p);q.surface(.3,q.length-.3,Y(T-.9),Y(T),-.4,uv('grey'));});
    if(ring!==MAIN)return roof(ring,Y(T-.9),uv('felt'));
    for(let i=0;i<5;i++)for(let j=0;j<8;j++){const h=([a,b])=>[a,Y(T-.9),b];
      face([[i,j],[i,j+1],[i+1,j+1],[i+1,j]].map(([a,b])=>h(inside(a/5,b/8))),uv('roof'));}
  };

  // Main hall.
  const [nw,ne,se,sw]=MAIN, REC=1.7, w=[strip(nw,ne),strip(ne,se),strip(se,sw),strip(sw,nw)];
  const foot=w.map((s,i)=>glazed(s,0,s.length,TOP,2,i>1))[0];
  crown(MAIN,TOP);
  // Street sides: ground floor set back behind columns. The other two stand on the slope.
  for(const [q,s] of w.entries()){
    const l=s.length;
    if(q<2){
      tiled(s,0,l,Y(-2.4),Y(foot),0,(a)=>q===0&&a>l-26?'lobby0':'base',q===0?12:6,3);
      tiled(s,0,l,Y(-10),Y(-2.4),0,'base',6,3);
      box(s,0,l,Y(foot-.3),Y(foot),0,.1,'steel');
      continue;
    }
    const a=q===2?0:REC, b=q===2?l-REC:l;
    tiled(s,a,b,Y(-.25),Y(foot),-REC,x=>'lobby'+(hash(floor(x),q+3)>.45?1:0),12,foot+.25);
    s.cap(0,l,Y(foot),0,-REC,uv('soffit'));
    s.surface(0,l,Y(-3),Y(.06),.02,uv('tread')); if(q===2)tiled(s,0,l,Y(-10),Y(-3),.02,'base',6,3); s.cap(0,l,Y(.06),-REC,.02,uv('pave'));
    for(let x=.45;x<l;x+=(l-.9)/7)box(s,x-.3,x+.3,Y(0),Y(foot),-.75,-.15,'column');
    detail(()=>{for(let x=4;x<l-1;x+=4.2)s.cap(x,x+.5,Y(foot-.02),-.5,-1,uv('lamp'));});
  }
  // The ends of the recess where the slope sides begin.
  strip(ne,se).end(w[1].length,Y(-3),Y(foot),0,0.001,uv('base'));
  {const e=strip(se,sw);e.end(0,Y(-3),Y(foot),-REC,0,uv('base'));const f=strip(sw,nw);f.end(f.length,Y(-3),Y(foot),0,-REC,uv('base'));}

  // Penthouse on the street corner: 8 m of the south side, 20 m of the street side.
  {
    const s=w[3], P=(a,d)=>{const v=s.p(a,0,-d);return [v[0],v[2]];}, q=[P(20,.02),P(20,8.2),P(.02,8.2),P(.02,.02)];
    q.forEach((p,i)=>{const e=strip(p,q[(i+1)%4]);tiled(e,0,e.length,Y(TOP+.1),Y(PENT),0,'pent',12,2.6);box(e,-.08,e.length+.08,Y(PENT-.05),Y(PENT+.08),-.3,.08,'ledge');});
    roof(q,Y(PENT-.03),uv('felt'));
  }
  // Four tall frames on the street side. They hold posters in reality.
  for(const a of [12.5,19.4,26,32.6]){
    const s=w[3], r=a+5, y=Y(3.85), Z=Y(15.6);
    box(s,a,r,y,Z,0,.32,'blank');
    for(const [l,R,b,T] of [[a,a+.16,y,Z],[r-.16,r,y,Z],[a,r,y,y+.18],[a,r,Z-.18,Z]])box(s,l,R,b,T,.3,.42,'ledge');
    detail(()=>{
      for(let i=1;i<4;i++)s.surface(a+.16,r-.16,y+i*2.9,y+i*2.9+.03,.325,uv('dark'));
      for(const x of [a+.9,a+2.5,a+4.1]){box(s,x-.03,x+.03,Z,Z+.06,0,1,'ledge');box(s,x-.22,x+.22,Z-.04,Z+.1,.95,1.2,'column');}
      box(s,a-.9,a-.45,Y(2.7),Y(4.2),0,.35,'column');
    });
  }
  // The name, near the corner, on the band under the roof edge.
  {
    const s=w[3], K=.118; let u=0;
    for(const c of '블루스퀘어'){const [step,lines]=glyphs[c];
      for(const [d,ink,b] of [[.12,'steel',.86],[.2,'letter',.68]])for(const line of lines.split('/'))for(const f of signStrips(line,b))
        face(f.map(([x,h])=>s.p(10.6-(u+x)*K,Y(15.62)+(11+h)*K,d)),uv(ink));
      u+=step;}
  }

  // South-east hall on the slope, its arm, the cube and the link.
  HALL.forEach((p,i)=>{
    const s=strip(p,HALL[(i+1)%HALL.length]), l=s.length, low=glazed(s,0,l,EAST,2);
    tiled(s,0,l,Y(-19),Y(low),0,'base',6,3);
    if(i<3)for(let a=2;a+3<l;a+=6)put(s,a,a+3,Y(low-3.2),Y(low-.4),.03,'louvre');
    if(i===0){tiled(s,3,l-6,Y(-7.6),Y(-4.2),.04,'lobby1',12,3.4);box(s,2.5,l-5.5,Y(-4.2),Y(-3.95),0,1.6,'ledge');}
  });
  crown(HALL,EAST);
  for(const i of [0,2]){const s=strip(ARM[i],ARM[i+1]);const low=glazed(s,0,s.length,LOW,0);
    tiled(s,0,s.length,Y(low-2.95),Y(low),0,'lobby0',12,2.95);tiled(s,0,s.length,Y(-16),Y(low-2.95),0,'base',6,3);}
  roof(ARM,Y(LOW+.02),uv('felt'));
  CUBE.forEach((p,i)=>{const s=strip(p,CUBE[(i+1)%4]), n=i===2?'green':'cube';
    for(let y=HIGH;y>-4;y-=4.4)tiled(s,0,s.length,Y(y-4.4),Y(y),0,n,12,4.4);
    tiled(s,0,s.length,Y(-16),Y(-6.3),0,'base',6,3);});
  crown(CUBE,HIGH);
  LINK.forEach((p,i)=>{const s=strip(p,LINK[(i+1)%4]);if(i===3)return;
    tiled(s,0,s.length,Y(-2.3),Y(3.2),0,()=>'storey1',12,STOREY);tiled(s,0,s.length,Y(3.2),Y(4.65),0,'band',12,BAND);
    box(s,0,s.length,Y(3.1),Y(3.3),0,.2,'ledge');box(s,0,s.length,Y(-2.5),Y(-2.3),0,.2,'ledge');box(s,0,s.length,Y(4.6),Y(4.75),-.2,.12,'ledge');});
  roof(LINK,Y(4.66),uv('felt')); face([...LINK].map(([a,b])=>[a,Y(-2.5),b]),uv('soffit'));
  // Service gate on the east side.
  put(w[1],20,25,Y(-4.1),Y(.7),.04,'shutter'); put(w[1],30,33,Y(-2.9),Y(.1),.04,'louvre'); put(w[1],36,39,Y(-2.9),Y(.1),.04,'louvre'); put(w[1],8,11,Y(-2.9),Y(.1),.04,'louvre');

  // Covered stair along the south wall. t runs east from the corner, o away from the wall.
  const s=w[2], L=s.length, P=(t,y,o)=>s.p(L-t,Y(y),o), IN=1.5, OUT=5.4, bx=(t,T,y,Z,o,O,c)=>box(s,L-T,L-t,Y(y),Y(Z),o,O,c);
  const flights=[[4.5,14,0,4.55,26],[22.5,30.5,4.55,10,30]], decks=[[14,22.5,4.55],[30.5,36.4,10]];
  // Slab between two stations with sloping top and bottom: outer side, inner side, top, underside.
  const beam=(t,T,y,y2,h,o,O,c,top=c,under=c,span=null)=>{
    face([P(T,y2,O),P(T,y2+h,O),P(t,y+h,O),P(t,y,O)],uv(c));
    face([P(t,y,o),P(t,y+h,o),P(T,y2+h,o),P(T,y2,o)],uv(c));
    face([P(T,y2+h,O),P(T,y2+h,o),P(t,y+h,o),P(t,y+h,O)],span?uv(top,0,min(1,(O-o)/span),0,min(1,(T-t)/span)):uv(top));
    face([P(T,y2,o),P(T,y2,O),P(t,y,O),P(t,y,o)],uv(under));
    face([P(t,y,O),P(t,y+h,O),P(t,y+h,o),P(t,y,o)],uv(c)); face([P(T,y2,o),P(T,y2+h,o),P(T,y2+h,O),P(T,y2,O)],uv(c));
  };
  for(const [t,T,y,y2,n] of flights){
    const a=(T-t)/n, r=(y2-y)/n;
    for(let i=0;i<n;i++){const A=t+i*a, H=y+(i+1)*r;
      face([P(A,H-r,OUT-.1),P(A,H,OUT-.1),P(A,H,IN+.1),P(A,H-r,IN+.1)],uv('riser'));
      face([P(A+a,H,OUT-.1),P(A+a,H,IN+.1),P(A,H,IN+.1),P(A,H,OUT-.1)],uv('tread'));}
    // Carriage, orange on its outer face and underside.
    face([P(T,y2-.55,IN),P(T,y2-.55,OUT),P(t,y-.55,OUT),P(t,y-.55,IN)],uv('orange'));
    for(const o of [IN,OUT-.1]){beam(t,T,y-.55,y2-.55,.8,o,o+.1,'orange');beam(t,T,y+.25,y2+.25,.85,o+.02,o+.08,'glassrail');beam(t,T,y+1.1,y2+1.1,.07,o,o+.1,'ledge');}
  }
  for(const [t,T,y] of decks){
    bx(t,T,y-.55,y-.02,0,OUT,'orange'); s.cap(L-T,L-t,Y(y),0,OUT,uv('pave',0,1,0,1));
    bx(t,T,y+.05,y+1.1,OUT-.08,OUT-.02,'glassrail'); bx(t,T,y+1.1,y+1.17,OUT-.1,OUT,'ledge');
    // Glass doors into the hall.
    put(s,L-T+.8,L-t-.8,Y(y),Y(y+2.9),.05,'lobby1',0,(T-t-1.6)/12); bx(t+.8,T-.8,y+2.85,y+3,0,.2,'ledge');
  }
  bx(36.3,36.4,9.45,11.1,0,OUT,'glassrail'); bx(14,14.08,4.6,5.65,0,IN,'glassrail'); bx(22.42,22.5,4.6,5.65,0,IN,'glassrail'); bx(30.5,30.58,10.05,11.1,0,IN,'glassrail');
  // Roof line in five pieces, folded like a ribbon.
  const line=[[-2.2,3.2],[4,3.2],[14,8.3],[23.2,7.9],[30.5,13.1],[36.8,12.5]];
  const roofAt=t=>{const i=max(1,line.findIndex(v=>v[0]>=t)),[a,y]=line[i-1],[b,y2]=line[i];return y+(y2-y)*(t-a)/(b-a);};
  line.slice(1).forEach(([T,y2],i)=>{const [t,y]=line[i], n=max(1,Math.round((T-t)/4));
    for(let q=0;q<n;q++){const a=t+(T-t)*q/n,b=t+(T-t)*(q+1)/n;
      const A=y+(y2-y)*q/n,C=y+(y2-y)*(q+1)/n, O=i?6:5.8;
      face([P(b,C,O),P(b,C+.32,O),P(a,A+.32,O),P(a,A,O)],uv('ledge')); face([P(a,A,.5),P(a,A+.32,.5),P(b,C+.32,.5),P(b,C,.5)],uv('ledge'));
      face([P(b,C+.32,O),P(b,C+.32,.5),P(a,A+.32,.5),P(a,A+.32,O)],uv('seam')); face([P(b,C,.5),P(b,C,O),P(a,A,O),P(a,A,.5)],uv('column'));}
  });
  for(const [t,y,d] of [[-2.2,3.2,1],[36.8,12.5,0]]){const f=[P(t,y,6),P(t,y+.32,6),P(t,y+.32,.5),P(t,y,.5)];face(d?f:[...f].reverse(),uv('ledge'));}
  // White posts.
  const floorAt=t=>t<4.5?0:t<14?4.55*(t-4.5)/9.5:t<22.5?4.55:t<30.5?4.55+5.45*(t-22.5)/8:10;
  for(const t of [7.6,10.8,14.1,17,19.8,22.4,25.2,27.9,30.6,33.4,36.3])for(const o of [OUT,IN-.25])
    if(o===OUT||t<13||t>23&&t<30)bx(t-.09,t+.09,floorAt(t)-.3,roofAt(t),o,o+.2,'column');
  // Feet under the landings and the upper flight.
  for(const t of [14.4,18.2,22.2,26.6,30.8,35.8])for(const o of [1.7,4.9])bx(t-.14,t+.14,-3,floorAt(t)-.5,o,o+.28,'column');
  // Portal: pairs of white posts joined by boards.
  for(const t of [-1.7,2])for(const o of [IN,OUT-.3]){
    bx(t,t+.2,-1,3.2,o,o+.3,'column'); bx(t+1.3,t+1.5,-1,3.2,o,o+.3,'column');
    detail(()=>{for(const y of [.7,1.5,2.3])bx(t+.2,t+1.3,y,y+.42,o+.1,o+.2,'ledge');});
  }
  detail(()=>{for(const [t,T] of [[-1.6,3.4],[15,22],[31.5,35.8]])for(let a=t;a<T-.5;a+=2.2){const y=min(roofAt(a),roofAt(a+.6))-.05;face([P(a+.6,y,2.6),P(a+.6,y,3.4),P(a,y,3.4),P(a,y,2.6)],uv('lamp'));}});

  // Roof plant, seen from the air only.
  for(const [a,b,c,d,h] of [[.3,.12,.46,.24,1.5],[.52,.12,.68,.24,1.5],[.74,.4,.86,.62,1.7],[.3,.8,.4,.88,1.2]]){
    const q=[inside(a,b),inside(c,b),inside(c,d),inside(a,d)];
    q.forEach((p,i)=>{const e=strip(p,q[(i+1)%4]);tiled(e,0,e.length,Y(TOP-.9),Y(TOP-.9+h),0,'louvre',3,h);});roof(q,Y(TOP-.9+h),uv('plant').slice(0,3));
  }

  const asset=await pack(k,png);
  const quad=(t,T,o,O)=>local([south(t,O),south(t,o),south(T,o),south(T,O)]).reverse();
  const flank=[]; for(const [t,T,y,y2] of flights)for(let i=0;i<4;i++){const a=t+(T-t)*i/4,b=t+(T-t)*(i+1)/4,h=y+(y2-y)*(i+1)/4;flank.push({pts:quad(a,b,IN,OUT),low:fix(B+(y?h-2:-4)),h:fix(B+h)});}
  const core=[inside(0,0),inside(1,0),inside(1,1),inside(0,1)], open=[inside(.031,0),inside(1,0),inside(1,.969),inside(.031,.969)];
  const coll=[{pts:local(open),low:B-14,h:fix(B+2.95)},{pts:local(core),low:fix(B+2.95),h:B+TOP},
    {pts:local([inside(.003,.655),inside(.15,.655),inside(.15,.997),inside(.003,.997)]),low:B+TOP-1,h:fix(B+PENT)},
    {pts:local(HALL),low:fix(B-24),h:fix(B+EAST)},{pts:local(ARM),low:fix(B-24),h:fix(B+LOW)},{pts:local(CUBE),low:fix(B-24),h:fix(B+HIGH)},
    {pts:local(LINK),low:fix(B-2.5),h:fix(B+4.7)},
    ...flank,...decks.map(([t,T,y])=>({pts:quad(t,T,0,OUT),low:fix(B+y-.55),h:fix(B+y)}))];
  const blue=0x2c5a80;
  const far=[farBlock(local(MAIN),B+TOP,blue,B-14),farBlock(local([inside(.003,.655),inside(.15,.655),inside(.15,.997),inside(.003,.997)]),B+PENT,blue,B+TOP-1),
    farBlock(local([[2197.2,2871.5],[2226.8,2874.2],[2224.2,2902.5],[2194.6,2899.8]]),B+EAST,blue,B-24),farBlock(local(ARM),B+LOW,blue,B-24),farBlock(local(CUBE),B+HIGH,blue,B-24)];
  return {asset,coll,far};
}
