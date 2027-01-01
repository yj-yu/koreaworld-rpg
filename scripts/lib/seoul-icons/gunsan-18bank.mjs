// Former Gunsan branch of the Eighteenth Bank of Nagasaki, now the Gunsan Museum
// of Modern Art, Haemang-ro 230 (registered heritage 372). The branch opened in
// 1907; the Korea Heritage Service dates the house to 1907, Wikipedia to 1911.
// Sources: OpenStreetMap way 649561093 (name and address), whose front of 22.4 m
// agrees with the size of the visitors in the photograph; the photograph of the
// front on Wikimedia Commons (Former The Eighteenth Bank Gunsan branch) for all
// openings, heights and the hipped roof of green tiles, to about 0.3 m; the Korea
// Heritage Service for the size (banking hall of one storey, 400 m2 with its rear
// range, a strong room of 38 m2 and an office of 81 m2 in two storeys behind it).
// Estimates: the sides and the back, which no free photograph shows, the depth
// shared between hall and rear range, the place and look of the two small houses
// behind (only their areas, storeys and brick are known), the lit rooms.
// The street is level; the national elevation grid falls 1.5 m across the lot.
// Flags, banners, the letterbox and the planting are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,abs,hypot}=Math;
// u runs along the front from its middle, to the right as seen, v out to the street (south-west).
const O=[-23408,174925.25], U=[.8475,.5308], P=(u,v)=>[O[0]+u*U[0]-v*U[1],O[1]+u*U[1]+v*U[0]];
const GROUND=7.3, G=GROUND+.35;                                     // pavement, terrace before the house
const W=11.2, D=15.2, REAR=2.6, BACK=D+REAR, PL=.62, TOP=6.9, EAVE=6.98, OVER=.55, PITCH=.74, RUN=D/2+OVER, RIDGE=EAVE+RUN*PITCH;
const AXES=[-8.78,-5.95,-3.17,3.17,5.95,8.78];
const LEVEL=[[-23420,174910],[-23410,174910],[-23400,174910],[-23390,174910],[-23420,174920],[-23410,174920],[-23400,174920],[-23410,174900],[-23400,174900],[-23390,174920],[-23410,174930],[-23420,174930],[-23400,174930]];

export function place() {
  const [x,z]=P(0,-8), box=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]].map(p=>P(...p));
  return {
    id:'gunsan-18bank',near:450,name:'구 일본 제18은행 군산지점',english:'Former Eighteenth Bank Gunsan Branch',gu:'전북 군산시',x,z,h:fix(G+RIDGE+.4-GROUND),r:18,
    ground:GROUND, levels3:{base:fix(G-GROUND)},
    outline:box(-W-.3,-23.4,W+.3,.3),
    clear:[[0,-9,17],[-5,5,6],[5,5,6]].map(([u,v,r])=>[...P(u,v),r]),
    pads:[{level:GROUND,nodes:LEVEL}],
  };
}

const glyphs={군:'21 a1 a4/06 c6/66 68/29 2c ac',산:'41 06/41 76/b0 b7/b3 e3/28 2b cb',근:'21 a1 a5/07 c7/29 2c ac',대:'71 11 19 79/a1 ab/d0 db/a5 d5',
  미:'11 71/71 7a/7a 1a/1a 11/b0 bb',술:'61 23/61 a3/05 c5/65 67/18 a8 aa 1a 1c ac',관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb'};

export async function build(site) {
  const k=kit(site,[['plaster',[188,182,164]],['plaster2',[158,152,136]],['trim',[170,172,172]],['trim2',[142,144,145]],['base',[164,164,160]],['base2',[134,134,131]],['green',[84,114,95]],['green2',[56,82,67]],
    ['black',[34,34,35]],['letters',[202,200,192],[96,92,82]],['leaf',[112,56,38]],['iron',[150,152,154]],['frame',[176,178,178],[9,9,9]],['step',[150,148,142]],['step2',[120,118,113]],['reveal',[176,172,158]],['slate',[78,80,82]],['slate2',[52,54,56]]],.8,256);
  const {uv,cell,png,put,detail,face,box}=k, {x,z}=site, B=site.levels3.base;
  const m=masonry(k,P,B), {at,dir,side,plane,sheet,flat,area,wall,ring,cap,block,line}=m;

  // Smooth cream plaster with faint patches, 5 by 2.5 m.
  cell('cream',0,0,204,104,(u,v,i,j)=>pair([192,184,166].map(c=>c*(.975+.015*hash(i>>2,j>>3)+.02*hash(i,j))),[5,5,4]));
  // Glazed tiles: waves of 30 cm in courses of 30 cm, 3 by 2.4 m.
  cell('tile',0,106,124,100,(u,v,i,j)=>{const a=i%12, r=[.72,.92,1.12,1.2,1.1,.95,.84,.78,.76,.74,.7,.66][a], e=(j+(a>5?1:0))%12;
    return pair([86,116,98].map(c=>c*r*(e===11?.55:e===10?.8:e<2?1.18:1)*(.92+.14*hash(floor(i/12),floor(j/12)))),[3,4,4]);});
  // Dark tiles of the houses behind, 3 by 2.4 m.
  cell('slate+',126,106,78,64,(u,v,i,j)=>pair([82,85,88].map(c=>c*([.8,1.1,1.15,1,.85,.7][i%6])*(j%8===7?.7:1)*(.92+.14*hash(floor(i/6),floor(j/8)))),[3,4,4]));
  // Window of 1.08 by 2.8 m: a barred light over a sash with red curtains behind.
  for(let n=0;n<3;n++)cell('win'+n,206+n*46,0,44,116,(u,v,i,j)=>{
    const edge=i<3||i>36||j<2||j>109, rail=j>20&&j<25||j>66&&j<69, mull=j<21&&i%6===2||i===19&&j>24;
    if(edge||rail||mull)return pair(mull?[128,132,134]:[176,179,180],[9,9,9]);
    if(j<21)return pair(mix([62,66,74],[44,47,54],v*4),n===1?[166,138,92]:[8,9,13]);
    const fold=.72+.4*hash(i>>1,n), gap=abs(i-19.5)<[2,1,5][n];
    return pair(gap?[34,30,34]:[104,42,48].map(c=>c*fold),n===1?[138,92,62].map(c=>c*fold):[9,8,11]);
  });
  // Half round lights: a small one of 1 m, the large one of 2.1 m over the door.
  cell('lune',344,0,60,44,(u,v,i,j)=>{const r=hypot(i-27.5,j-31), hit=r>25||j>35||abs(i-27.5)<1.2||abs(abs(i-27.5)-13)<.8;return pair(hit?[172,175,176]:mix([52,58,68],[34,38,44],v),hit?[9,9,9]:[9,10,14]);});
  cell('moon',344,46,110,72,(u,v,i,j)=>{const r=hypot(i-52.5,(j-54)*1), hit=r>50||j>63||abs(abs(i-52.5)-18.5)<3;return pair(hit?[168,172,174]:mix([44,50,58],[30,33,38],v),hit?[10,10,10]:mix([178,150,102],[120,94,60],v));});
  // Entrance hall behind the open doors, 2.3 by 2.65 m.
  cell('hall',456,0,56,72,(u,v,i,j)=>{const bar=i<2||i>49||j<3||abs(i-26)<1.2, pull=i>10&&i<13&&j>16&&j<60;return pair(bar?[56,50,46]:pull?[150,152,152]:mix([42,42,45],[26,26,28],v),bar?[12,10,8]:pull?[40,38,34]:mix([176,146,98],[96,76,48],v));});
  // Two sashes of a side window, .9 by 1.3 m.
  cell('small',344,120,40,56,(u,v,i,j)=>{const b=i<3||i>32||j<3||j>48||j>23&&j<28||abs(i-17.5)<1;return pair(b?[168,170,168]:mix([66,72,80],[42,46,54],v),b?[9,9,9]:[10,11,14]);});
  // Bare laths between the openings, 1.5 by .34 m.
  cell('lath',206,118,124,26,(u,v,i,j)=>pair([158,148,126].map(c=>c*(j%4===0?.78:.93+.12*hash(i>>4,j>>2))),[4,4,4]));
  // Brick of the houses behind, 3 by 1.8 m.
  cell('brick',206,146,124,74,(u,v,i,j)=>{const row=floor(j/3),s=row%2*5,q=floor((i+s)/10)%12;return pair(j%3===2||(i+s)%10===0?[128,112,102]:mix([118,86,76],[96,70,63],hash(q,row)),[4,3,3]);});
  // Panelled door leaf.
  cell('leaf+',456,74,56,70,(u,v,i,j)=>{const e=i<6||i>45||j<4||j>61||j>30&&j<35;return pair(e?[116,60,41]:[98,48,33].map(c=>c*(i%10===0?.85:1)),[7,4,3]);});

  const CREAM=['cream',5,2.5], TILE=['tile',3,2.4,.3,.3], SLATE=['slate+',3,2.4], BRICK=['brick',3,1.8];
  let seed=5; const pick=()=>floor(hash(++seed,9)*3);
  const tab=(s,l,r,y,Y,d,D_,name,parts='tbe')=>{const e=uv(name); s.surface(l,r,B+y,B+Y,D_,e);
    if(parts.includes('t'))s.cap(l,r,B+Y,d,D_,e); if(parts.includes('b'))s.cap(l,r,B+y,D_,d,e); if(parts.includes('e')){s.end(l,B+y,B+Y,d,D_,e);s.end(r,B+y,B+Y,D_,d,e);}};

  // Tall window in a moulded frame, with a basket of bars before its lower half.
  const tall=c=>({c,w:1.08,f:1.22,h:4.02,n:1,q:.16,floor:'trim',draw:(s,o)=>{
    put(s,o.a,o.b,B+o.f,B+o.h,o.d,'win'+pick());
    for(const q of [-1,1]){const e=c+q*.64;tab(s,e-.1,e+.1,1.22,4.02,0,.05,'trim','e');detail(()=>tab(s,e+q*.07-.03,e+q*.07+.03,1.22,4.02,.05,.08,'trim2','e'));}
    tab(s,c-.74,c+.74,4.02,4.2,0,.05,'trim','e'); tab(s,c-.8,c+.8,4.2,4.28,0,.13,'trim'); tab(s,c-.9,c+.9,1.02,1.22,0,.12,'trim');
    detail(()=>{const i=uv('iron'); for(let q=0;q<9;q++){const e=c-.5+q*.125, t=q%2?2.62:2.5;s.surface(e-.012,e+.012,B+1.28,B+t,.02,i);} for(const y of [1.42,2.28,2.4])s.surface(c-.54,c+.54,B+y-.012,B+y+.012,.025,i);
      const e=uv('frame'); s.surface(o.a,o.b,B+3.42,B+3.5,o.d+.06,e); s.cap(o.a,o.b,B+3.5,o.d,o.d+.06,e); s.cap(o.a,o.b,B+3.42,o.d+.06,o.d,e);});
  }});
  // Half round light with a raised hood on short legs.
  const lune=(c,w=1,f=4.84,spring=.14,wide=.29,name='lune',n=10)=>({c,w,f,h:f+spring+w/2,rise:w/2,n,q:.18,floor:'trim',draw:(s,o)=>{
    const y=f+spring, r=w/2; put(s,o.a,o.b,B+f,B+o.h,o.d,name); ring(s,c,y,r,r+wide,0,.07,'trim',n); detail(()=>ring(s,c,y,r+wide-.09,r+wide,.07,.12,'trim2',n));
    for(const q of [-1,1]){const [a,b]=q<0?[c-r-wide,c-r]:[c+r,c+r+wide];tab(s,a,b,f,y,0,.07,'trim','e');} tab(s,c-r-wide-.04,c+r+wide+.04,f-.22,f,0,.12,'trim');
  }});
  const lath=(s,c)=>put(s,c-.74,c+.74,B+4.29,B+4.62,.012,'lath');
  const plinth=(s,l,r,low=-3)=>{s.surface(l,r,B+low,B,.05,uv('base2')); s.surface(l,r,B,B+PL-.05,.05,uv('base')); s.cap(l,r,B+PL-.05,0,.05,uv('trim'));
    detail(()=>{s.surface(l,r,B+.08,B+.1,.055,uv('base2'));for(let a=l+1.2;a<r-.3;a+=1.4)s.surface(a,a+.012,B+.1,B+PL-.06,.055,uv('base2'));});};
  // Rusticated corner strip, string course and cornice.
  const corner=(s,l,r,Y=6.2)=>{s.surface(l,r,B+PL,B+Y,.03,uv('plaster'));const q=l<.1?r:l;s.end(q,B+PL,B+Y,...(q===r?[.03,0]:[0,.03]),uv('plaster2'));detail(()=>{for(let y=PL+.62;y<Y-.1;y+=.62)s.surface(l,r,B+y,B+y+.025,.034,uv('plaster2'));});};
  const cornice=(s,l,r)=>{tab(s,l,r,6.2,6.27,0,.06,'plaster','tb'); tab(s,l,r,6.52,6.7,0,.12,'plaster','b'); tab(s,l,r,6.7,TOP+.04,.12,.3,'plaster','b');};
  const wing=(s,len,axes,doorAt)=>{
    const holes=axes.flatMap(c=>[tall(c),lune(c)]); if(doorAt!=null)holes.push(lune(doorAt,2.1,4.4,.1,.27,'moon',14),{c:doorAt,w:2.36,f:.2,h:2.9,q:.1,n:1,floor:'step',draw:(t,o)=>{put(t,o.a,o.b,B+.2,B+2.9,o.d,'hall');}});
    wall(s,0,len,PL-.02,6.55,holes.map(o=>o.f<PL?{...o,f:PL-.01}:o),CREAM,'reveal'); for(const c of axes)lath(s,c); corner(s,0,.5); corner(s,len-.5,len); cornice(s,-.06,len+.06);
  };

  // Front. Its strip runs from the right as seen.
  const front=side(W,0,-W,0), left=side(-W,0,-W,-D), right=side(W,-D,W,0), rear=side(-W,-D,W,-D);
  wing(front,2*W,AXES.map(u=>W-u),W); plinth(front,-.05,W-1.7); plinth(front,W+1.7,2*W+.05);
  wing(left,D,[2.6,6,9.4,12.7]); plinth(left,-.05,D+.05); wing(right,D,[2.5,5.8,9.2,12.6]); plinth(right,-.05,D+.05);
  wall(rear,0,2*W,PL,6.55,AXES.map(u=>lune(W+u)),CREAM,'reveal'); corner(rear,0,.5); corner(rear,2*W-.5,2*W); cornice(rear,-.06,2*W+.06);

  // Porch: two piers, a lintel, open leaves and a lean-to of the same tiles.
  {
    const V=1.05, H=3.32, c=1.72, s=side(c,V,-c,V), w=2*c;
    area(s,0,.52,0,H,0,CREAM); area(s,w-.52,w,0,H,0,CREAM); area(s,.52,w-.52,2.9,H,0,CREAM); s.surface(0,w,B-1,B,0,uv('base2'));
    for(const [a,b,t] of [[side(c,0,c,V),V,H],[side(-c,V,-c,0),V,H]]){area(a,0,b,0,t,0,CREAM); a.surface(0,b,B,B+.5,.03,uv('base'));}
    for(const a of [side(c-.52,V,c-.52,-.1),side(.52-c,-.1,.52-c,V)])area(a,0,V+.1,0,2.9,0,CREAM);
    plane([at(.52-c,-.1,2.9),at(c-.52,-.1,2.9),at(c-.52,V,2.9),at(.52-c,V,2.9)],'plaster2',[0,-1,0]); plane([at(.52-c,-.12,.2),at(c-.52,-.12,.2),at(c-.52,V-.3,.2),at(.52-c,V-.3,.2)],'step');
    const st=side(c-.52,V-.3,.52-c,V-.3); st.surface(0,w-1.04,B-.1,B+.2,0,uv('step2'));
    for(const q of [-1,1])for(const [e,o] of [[c-.57,-1],[c-.63,1]]){const u=q*e, f=(q>0)===(o>0)?side(u,V+.62,u,V-.25):side(u,V-.25,u,V+.62);put(f,0,.87,B+.22,B+2.88,0,'leaf+');}
    for(const q of [-1,1])block(min(q*(c-.57),q*(c-.63)),V+.6,max(q*(c-.57),q*(c-.63)),V+.63,.22,2.88,'leaf');
    // Name board, white letters one below the other.
    const l=c-1.45; box(s,l-.17,l+.17,B+.78,B+2.82,.02,.09,'black'); [...'군산근대미술관'].forEach((g,i)=>line(s,g,l,.25,.0165,2.7-i*.252,'letters',.097,glyphs,.85));
    detail(()=>{for(const y of [.86,.92])s.surface(l-.09,l+.09,B+y,B+y+.018,.095,uv('step'));});
    const E=1.92, Y0=3.46, V0=V+.32, p=(4.08-Y0)/V0, r=side(E,V0,-E,V0); tab(s,-.12,w+.12,H,H+.1,-.4,.14,'plaster','tbe');
    sheet((q,t)=>r.p(q,B+Y0+t*p,-t),[[0,0],[0,V0],[2*E,V0],[2*E,0]],...TILE); r.surface(0,2*E,B+Y0-.08,B+Y0,0,uv('green2')); plane([at(-E,0,H+.06),at(E,0,H+.06),at(E,V0,Y0-.08),at(-E,V0,Y0-.08)],'plaster2',[0,-1,0]);
    for(const q of [-1,1])plane([at(q*E,0,H+.06),at(q*E,V0,Y0-.08),at(q*E,V0,Y0),at(q*E,0,4.08)],'green2',dir(q,0)); rolls(r,2*E,V0-.02,q=>V0-.02,Y0,p); block(-E,0,E,.16,4.02,4.2,'green',{top:'green2'});
  }
  // Round rolls of the tiles, close by.
  function rolls(s,L,R,reach,y,p){detail(()=>{for(let q=.09;q<L-.05;q+=.3){const t=min(R,reach(q));if(t<.25)continue;const o=s.p(1,0,0).map((v,j)=>v-s.p(0,0,0)[j]);
    for(const e of [-1,1])plane([s.p(q+e*.05,B+y-.01,0),s.p(q,B+y+.03,0),s.p(q,B+y+t*p+.03,-t),s.p(q+e*.05,B+y+t*p-.01,-t)],uv('tile',.24,.4,1,1-min(1,t/2.4)),o.map((v,j)=>v*e+(j===1?.5:0)));}});}

  // Hipped roof, its ridge and hips under stacked tiles that turn up at the end.
  const hipped=(u,v,U_,V_,y,pitch,skin,[tone,dark],roll=true)=>{
    const c=[[U_,V_],[u,V_],[u,v],[U_,v]], R=min(U_-u,V_-v)/2;
    c.forEach((p,i)=>{const s=side(...p,...c[(i+1)%4]), L=s.length; sheet((q,t)=>s.p(q,B+y+t*pitch,-t),L>2*R+.02?[[0,0],[R,R],[L-R,R],[L,0]]:[[0,0],[L/2,L/2],[L,0]],...skin);
      s.surface(0,L,B+y-.09,B+y,0,uv(dark)); s.cap(0,L,B+y-.09,0,-.6,uv('plaster2')); if(roll)rolls(s,L,R,q=>min(q,L-q),y,pitch);});
    const long=U_-u>=V_-v, a=long?[u+R,(v+V_)/2]:[(u+U_)/2,v+R], b=long?[U_-R,(v+V_)/2]:[(u+U_)/2,V_-R], Y=y+R*pitch;
    for(const [p,e] of [[c[0],b],[c[3],b],[c[1],a],[c[2],a]].map(([p,e])=>long?[p,e]:[p,p[1]===V_?b:a])){
      const g=t=>[p[0]+(e[0]-p[0])*t,p[1]+(e[1]-p[1])*t,y+R*pitch*t]; stack(g(.02),g(1),.13,.2,tone,dark);
      const [q,h]=[g(.02),g(.045)]; plane([at(q[0]-(h[0]-q[0])*.4,q[1]-(h[1]-q[1])*.4,q[2]+.42),at(...h.slice(0,2),h[2]+.2),at(...q.slice(0,2),q[2]-.02)],dark,dir(p[1]===V_?1:-1,0)); plane([at(q[0]-(h[0]-q[0])*.4,q[1]-(h[1]-q[1])*.4,q[2]+.42),at(...h.slice(0,2),h[2]+.2),at(...q.slice(0,2),q[2]-.02)],dark,dir(p[1]===V_?-1:1,0));
    }
    if(hypot(a[0]-b[0],a[1]-b[1])>.1)stack([...a,Y],[...b,Y],.16,.3,tone,dark);
  };
  // Row of ridge tiles from a to b: two sides and a rounded top.
  const stack=(a,b,w,h,tone,dark)=>{const l=hypot(b[0]-a[0],b[1]-a[1]), n=[-(b[1]-a[1])/l,(b[0]-a[0])/l], q=(p,o,y)=>at(p[0]+n[0]*o,p[1]+n[1]*o,p[2]+y);
    for(const e of [-1,1]){plane([q(a,e*w,-.06),q(b,e*w,-.06),q(b,e*w,h*.65),q(a,e*w,h*.65)],dark,dir(n[0]*e,n[1]*e)); plane([q(a,e*w,h*.65),q(b,e*w,h*.65),q(b,0,h),q(a,0,h)],tone,dir(n[0]*e,n[1]*e,1));}
    for(const [p,o] of [[a,-1],[b,1]])plane([q(p,-w,-.06),q(p,w,-.06),q(p,w,h*.65),q(p,0,h)].slice(0,3).concat([q(p,-w,h*.65)]),dark,dir((b[0]-a[0])/l*o,(b[1]-a[1])/l*o));};
  hipped(-W-OVER,-D-OVER,W+OVER,OVER,EAVE,PITCH,TILE,['green','green2']);
  // Gutters and the hooks of the eave are too thin to matter; the pipes at the corners are not.
  for(const [s,c] of [[left,.32],[right,D-.32]])box(s,c-.05,c+.05,B+.05,B+6.5,.06,.16,'green2');

  // Lower range at the back under a lean-to roof (estimate).
  {
    const s=side(-W,-BACK,W,-BACK), y=3.1, Y=4.35, t=REAR+.4;
    wall(s,0,2*W,PL,y+.02,[-8.8,-5.4,1,4.6,8.6].map(u=>({c:W+u,w:1,f:1.3,h:2.7,q:.14,n:1,floor:'trim',draw:(q,o)=>{put(q,o.a,o.b,B+o.f,B+o.h,o.d,'small');tab(q,o.a-.08,o.b+.08,o.f-.12,o.f,0,.08,'trim');}})),CREAM,'reveal'); plinth(s,-.05,2*W+.05);
    const d=W-2.2; put(s,d-.5,d+.5,B+.1,B+2.4,.052,'leaf+'); tab(s,d-.6,d+.6,2.4,2.5,0,.1,'trim');
    for(const [e,q] of [[side(-W,-D,-W,-BACK),1],[side(W,-BACK,W,-D),0]]){sheet(flat(e),q?[[0,PL],[0,Y],[REAR,y],[REAR,PL]]:[[0,PL],[0,y],[REAR,Y],[REAR,PL]],...CREAM);plinth(e,0,REAR);}
    const e=side(-W-.3,-BACK-.4,W+.3,-BACK-.4), p=(Y-y)/t; sheet((q,r)=>e.p(q,B+y+r*p,-r),[[0,0],[0,t],[e.length,t],[e.length,0]],...TILE); e.surface(0,e.length,B+y-.09,B+y,0,uv('green2')); e.cap(0,e.length,B+y-.09,0,-.45,uv('plaster2'));
    for(const q of [-1,1])plane([at(q*(W+.3),-D,Y-.1),at(q*(W+.3),-BACK-.4,y-.09),at(q*(W+.3),-BACK-.4,y),at(q*(W+.3),-D,Y)],'green2',dir(q,0));
  }
  // Strong room (38 m2) and office (81 m2) behind, two low storeys each (estimate).
  const yard=(u,v,U_,V_,h,skin,axes,doorSide)=>{
    const c=[[U_,V_],[u,V_],[u,v],[U_,v]];
    c.forEach((p,i)=>{const s=side(...p,...c[(i+1)%4]), L=s.length, a=axes[i%2].map(f=>f*L);
      wall(s,0,L,0,h,a.flatMap(q=>[[1.1,2.3],[3.6,4.7]].filter(([f])=>i!==doorSide||f>2||q!==a[0]).map(([f,g])=>({c:q,w:.8,f,h:g,q:.16,n:1,floor:'trim',draw:(t,o)=>{put(t,o.a,o.b,B+f,B+g,o.d,'small');tab(t,o.a-.06,o.b+.06,f-.1,f,0,.07,'trim');}}))),skin,'plaster2');
      s.surface(0,L,B-3,B+.3,.05,uv('base2')); s.cap(0,L,B+.3,0,.05,uv('base')); if(i===doorSide){put(s,a[0]-.45,a[0]+.45,B+.1,B+2.2,.054,'leaf+');}
      tab(s,0,L,h-.16,h,0,.1,'plaster','b');});
    hipped(u-.35,v-.35,U_+.35,V_+.35,h,.62,SLATE,['slate','slate2'],false);
  };
  yard(-10.6,-23,-6.2,-18.7,5.3,BRICK,[[.5],[.5]],0); yard(1.6,-23,10.6,-18.5,5.3,CREAM,[[.18,.5,.82],[.5]],2);

  // Terrace of stone before the front, two steps up from the pavement.
  {
    const a=W+.6, s=side(a,2,-a,2), t=side(a,2.35,-a,2.35); s.surface(0,2*a,B-.175,B,0,uv('step2')); t.surface(0,2*a,B-.9,B-.175,0,uv('step2'));
    for(let i=0;i<2*a-.01;i+=4.72){s.cap(i,i+4.72,B,-2.02,0,uv('step')); if(i)detail(()=>s.surface(i,i+.015,B-.17,B,.004,uv('base')));} t.cap(0,2*a,B-.175,-.36,0,uv('step'));
    for(const q of [-1,1]){const e=q>0?side(a,-.02,a,2):side(-a,2,-a,-.02), f=q>0?side(a,2,a,2.35):side(-a,2.35,-a,2);e.surface(0,2.02,B-.9,B,0,uv('step2'));f.surface(0,.35,B-.9,B-.175,0,uv('step2'));}
    for(const q of [-1,1]){const e=q>0?side(a,-.02,W-.1,-.02):side(-W+.1,-.02,-a,-.02);e.surface(0,.7,B-.9,B,0,uv('step2'));}
  }

  const asset=await pack(k,png), local=r=>r.map(p=>P(...p)).map(([a,b])=>[a-x,b-z]);
  const rect=(a,b,c,d)=>[[c,d],[a,d],[a,b],[c,b]], body=(a,b,c,d,h,l=-4)=>({pts:local(rect(a,b,c,d)),low:B+l,h:B+h}), o=OVER;
  const coll=[body(-W,-D,W,-.1,TOP),body(-W-o,-D-o,W+o,o,7.6,TOP-.02),body(-W+1.4,-D+1.4,W-1.4,-1.4,9.4,7.6),body(-W+3.6,-D+3.6,W-3.6,-3.6,11.1,9.4),body(-5,-8.6,5,-6.6,RIDGE,11.1),
    body(-W,-BACK,W,-D,3.7),body(-10.6,-23,-6.2,-18.7,6.4),body(1.6,-23,10.6,-18.5,6.4),body(1.2,-.1,1.72,1.05,3.8),body(-1.72,-.1,-1.2,1.05,3.8),body(-1.2,-.1,1.2,1.05,3.8,2.9),body(-1.2,-.1,1.2,.75,.2),body(-W-.6,0,W+.6,2,0),body(-W-.6,2,W+.6,2.35,-.175)];
  const pale=0xaca794, tile=0x4d6f5b, far=[farBlock(local(rect(-W,-D,W,0)),B+TOP,pale),farBlock(local(rect(-W-.2,-BACK,W+.2,-D+.1)),B+3.7,pale),farBlock(local(rect(-10.5,-22.8,-6.3,-18.2)),B+5.8,0x7d6a60),farBlock(local(rect(1.8,-22.8,10.5,-18.2)),B+5.8,pale),
    farBlock(local(rect(-W-.1,-D-.1,W+.1,.1)),B+8.2,tile,B+TOP-.05),farBlock(local(rect(-W+1.9,-D+1.9,W-1.9,-1.9)),B+10.3,tile,B+8.1),farBlock(local(rect(-W+4.6,-D+4.6,W-4.6,-4.6)),B+12.2,tile,B+10.2)];
  return {asset,coll,far};
}
