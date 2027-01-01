// National Assembly Library, Yeouido, Yeongdeungpo-gu (opened in February 1988).
// Sources: OpenStreetMap way 682332397 (outline 85 by 64.5 m, seven storeys)
// and three photographs on Wikimedia Commons: the front from the road (two)
// and the whole building from high up in the south, which shows the roof.
// Estimates: every height (read from the photographs against the 64.5 m roof,
// 29.5 m to the roof edge where OSM says 28), the north-west and north-east
// sides (drawn like the two sides in the photographs), the foot of the long
// sides behind the trees, the outer slopes of the planting and the short stub
// towards the link of the annex. The emblem and the notices are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,round,cos,sin,PI}=Math;
// Middle of the front edge of the roof. u runs to the right as seen from the
// front, f out of the building.
const F0=[-5341.65,3947.3], R=[.7862,-.618], N=[.618,.7862];
const Q=(u,f)=>[0,1].map(i=>F0[i]+R[i]*u+N[i]*f);
const U=32.25, D=85;
const rect=(u,v,f,g)=>[Q(v,f),Q(v,g),Q(u,g),Q(u,f)];           // sides: right, front, left, back
const cut=(u,v,f,g,c)=>[Q(v,f+c),Q(v,g-c),Q(v-c,g),Q(u+c,g),Q(u,g-c),Q(u,f+c),Q(u+c,f),Q(v-c,f)];
const BODY=cut(1-U,U-1,1-D,-1,1.7), ROOF=rect(-U,U,-D,0), INSET=12.8, PENT=rect(INSET-U,U-INSET,INSET-D,-INSET);
// Heights over the ground: entrance floor, lower court, soffit of the bays, wall top, roof edge.
const E=2.8, H=1.92, SOF=22.25, WT=24.6, FB=26.9, RT=29.5, DECK=28.6, PT=33.6;
const COURT=42.6, RUN=.38, REST=1.4, FOOT=COURT+12*RUN+2*REST;

export function place(heightAt) {
  const [x,z]=Q(0,-D/2), g=heightAt(x,z), at=pts=>pts.map(p=>p.map(fix));
  return {
    id:'assembly-library',name:'국회도서관',english:'National Assembly Library',gu:'영등포구',x:fix(x),z:fix(z),
    levels3:{base:fix(heightAt(...Q(0,20))-g)},
    h:PT, r:96, tile:'-11_7',
    parcels:[{index:13,was:24.5,h:20,tint:[182,176,166],at:[-5377.98,3911.45],
      key:'acb197b7b8040e703ae75ef3ae058594bffe2a2a4c092b6f5016cc15f4b2d708',pts:at(rect(-20,20,-72,-13))}],
    pins:[{x:fix(Q(0,-1)[0]),z:fix(Q(0,-1)[1]),h:36,name:'국회도서관',english:'National Assembly Library'}],
  };
}

const glyphs={
  국:'21 a1 a4/06 c6/66 68/29 a9 ac',회:'21 61/03 83/34 54 65 66 57 37 26 25 34/47 4a/0a 8a/b0 bb',도:'a1 21 26 a6/66 6a/0a ca',서:'41 17/41 77/d0 db/94 d4',
  관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb',입:'31 51 62 64 55 35 24 22 31/b0 b6/37 3b bb b7/39 b9',법:'11 15 65 61/13 63/c0 c6/93 c3/37 3b bb b7/39 b9',
  조:'21 a1/61 26/61 a6/68 6a/0a ca',사:'41 08/44 79/a1 ab/a5 d5',처:'40 60/12 82/52 18/52 89/c0 cb/95 c5',문:'21 a1 a4 24 21/06 c6/66 68/28 2b ab',1:'32 61 6b',
};

export async function build(site) {
  const k=kit(site,[['wall',[190,184,174]],['trim',[202,197,188]],['shade',[112,108,102]],['step',[154,150,143]],['tread',[172,168,160]],['ochre',[176,160,104]],
    ['mull',[42,44,48],[7,7,8]],['slate',[62,62,62]],['steel',[128,134,136]],['frame',[164,168,168]],['globe',[222,220,210],[240,222,178]],['white',[204,204,200]]],.62,512);
  const {cell,uv,png,strip,face,put,box,tiled,detail}=k, {x,z}=site, B=site.levels3.base;
  const sides=ring=>ring.map((p,i)=>strip(p,ring[(i+1)%ring.length]));
  const X=(u,f,y)=>{const [a,b]=Q(u,f);return [a,B+y,b];};
  const flat=(ring,y,name)=>face([...ring].reverse().map(([a,b])=>[a,B+y,b]),uv(name).slice(0,ring.length));

  // Pinkish grey granite in courses of 0.75 m, 8 by 6 m.
  cell('stone',0,0,208,160,(u,v,i,j)=>{
    const w=v*8+.5, row=floor(w)%8, a=u*6+(row%2)*.5, c=floor(a)%6, joint=w-floor(w)<.06, seam=a-floor(a)<.035, h=hash(c+7,row+3);
    return pair([190,183,172].map(q=>q*(.972+.05*h)*(joint?.87:seam?.93:1)*(.99+.02*hash(i>>1,j>>1))),[4,4,4]);
  });
  // Face of a pier (1 by 12 m) and its side (2.2 by 12 m).
  const slabs=(m,tone)=>(u,v,i,j)=>{const w=v*10, c=m>1?floor(u*2):0, joint=w-floor(w)<.05||m>1&&Math.abs(u-.5)<.016;
    return pair(tone.map(q=>q*(.965+.06*hash(c+m,floor(w)+5))*(joint?.86:1)*(.985+.03*hash(i>>2,j>>2))),[4,4,4]);};
  cell('pier',416,0,24,236,slabs(1,[193,186,175])); cell('cheek',440,0,48,236,slabs(2,[170,163,153]));
  // Edge of the roof: three rows of slabs with dirt under the joints, 9.9 by 2.6 m.
  cell('fascia',0,164,208,60,(u,v,i,j)=>{
    const r=v*3, c=u*9, q=floor(r), joint=r-q<.08||c-floor(c)<.045, dirt=.1*(r-q)*hash(i,q+2)*hash(floor(c)*3+q,8);
    return pair([193,187,176].map(t=>t*(.97+.05*hash(floor(c),q+20)-dirt)*(joint?.84:1)),[4,4,4]);
  });
  // Glass between two piers over the whole height, 2 by 22.25 m.
  const sills=[3.05,6,12.4,16.9].map(y=>y+E), rails=[8.1,10,14.3].map(y=>y+E);
  for(let n=0;n<3;n++)cell('glass'+n,212+n*68,0,64,236,(u,v,i,j)=>{
    const y=(1-v)*SOF, c=u*3-.06, bar=i<3||i>56||c-floor(c)<.07;
    const band=sills.some(s=>y>s-.38&&y<s)||y>17.8+E, rail=rails.some(s=>Math.abs(y-s)<.06);
    const storey=[E,...sills].filter(s=>s<=y).length, t=min(1,y/20);
    let day=mix([50,60,70],[98,120,142],t);
    // Blocks of the city and the sky in the panes, faint.
    const ridge=8+4*hash(floor(u*2+n*2),n+3); if(y<ridge&&y>E+3)day=mix(day,[96,102,106],.34*hash(floor(u*7),floor(y*1.4)+n));
    day=mix(day,[126,148,168],.22*hash(floor(c)+n*5,floor(y/2.4)));
    if(y<E+3)day=mix([34,40,46],[52,60,68],hash(floor(c),n));
    const lit=[[1,4],[2],[3,5]][n].includes(storey);
    return pair(band?[38,40,43]:bar||rail?[44,48,53]:day,band||bar||rail?[6,6,7]:lit?mix([150,140,112],[96,88,68],hash(floor(c)+n,floor(y/2.2))):[8,11,15]);
  });
  // Long windows under the roof, 12 by 2.4 m.
  for(let n=0;n<2;n++)cell('row'+n,212,240+n*42,180,38,(u,v,i,j)=>{
    const c=u*6, bar=c-floor(c)<.03||j<2||j>31, h=hash(floor(c),n+30);
    const day=mix(mix([62,78,84],[40,50,55],v),[116,130,134],h>.5&&(u*31+v*3)%1>.6?.4:.06);
    return pair(bar?[34,38,42]:day,bar?[7,8,9]:hash(floor(c/2),n+4)>.6?mix([204,194,164],[116,108,86],v):[8,11,15]);
  });
  cell('slot',396,240,36,150,(u,v,i,j)=>{const r=v*7, bar=i<2||i>29||r-floor(r)<.06;
    return pair(bar?[40,44,47]:mix([58,72,78],[42,54,58],hash(floor(r),4)*.6+u*.4),bar?[7,8,9]:hash(floor(r),9)>.6?[128,120,98]:[8,11,15]);});
  cell('doors',436,240,56,90,(u,v,i,j)=>{const c=Math.abs(u-.5), bar=c<.018||c>.42&&c<.46||v<.05||v>.18&&v<.21||v>.95, grip=c>.05&&c<.09&&v>.5&&v<.72;
    return pair(grip?[188,184,170]:bar?[62,64,66]:mix([48,54,58],[26,29,32],v),bar||grip?[20,18,15]:mix([206,190,150],[142,126,96],v));});
  cell('grille',0,228,100,60,(u,v,i,j)=>pair([82,79,75].map(q=>q*(i%12===0||j%14===0?.7:1)),[5,5,5]));
  cell('green',104,228,100,60,(u,v,i,j)=>pair(mix([72,124,104],[88,134,114],.7*hash(i>>3,j>>3)+.3*hash(i>>1,j>>1)),[3,4,4]));
  // Pavers, 4 by 4 m, pale with grey ones strewn in.
  cell('pave',0,292,100,100,(u,v,i,j)=>{const r=floor(v*16), a=u*8+(r%2)*.5, c=floor(a)%8, joint=j%6===0||a-floor(a)<.08;
    return pair((hash(c,r+3)>.8?[138,136,132]:[170,166,157]).map(q=>q*(.96+.06*hash(c+9,r))*(joint?.9:1)),[4,4,4]);});
  cell('leaf',104,292,100,100,(u,v,i,j)=>{const t=round(4*(.65*hash(i>>1,j>>1)+.35*hash(i>>3,j>>3)))/4;return pair(mix([50,64,34],[92,106,56],t),[3,4,3]);});
  cell('panel',212,326,120,64,(u,v,i,j)=>pair(i%15===0||j%15===0?[150,154,162]:mix([52,58,92],[70,78,112],hash(floor(i/15),floor(j/15))*.6+(i+j)%5*.05),[4,4,6]));
  cell('plaque',336,326,56,20,(u,v,i,j)=>pair([210,207,199].map(q=>q*(.96+.05*hash(i>>1,j>>1))),[22,21,19]));

  // Cladding on the grid of its drawing.
  const clad=(s,l,r,y,Y,d,name='stone',w=8,h=6)=>{
    for(let a=l;a<r-.01;){const u=floor(a/w+1e-6)*w, e=min(r,u+w);
      for(let b=y;b<Y-.01;){const v=floor(b/h+1e-6)*h, t=min(Y,v+h); put(s,a,e,B+b,B+t,d,name,(a-u)/w,(e-u)/w,(b-v)/h,(t-v)/h); b=t;}
      a=e;}
  };
  const text=(s,mid,y,word,size,pitch,d,ink,bold=.95)=>{
    const n=[...word].length;
    [...word].forEach((c,q)=>{const m=mid+(n-1)/2*pitch-q*pitch;
      for(const line of glyphs[c].split('/'))for(const f of signStrips(line,bold))face(f.map(([a,b])=>s.p(m-(a-6.6)*size,B+y+(6.3+b)*size,d)),uv(ink));});
  };
  // Patch of planting or paving through four points given clockwise as seen from above.
  const top=(a,b,c,d,name)=>face([a,d,c,b],uv(name));
  const lay=(u,v,f,g,y,name,w=4)=>{for(let a=u;a<v-.01;a+=w)for(let b=f;b<g-.01;b+=w){const c=min(v,a+w),e=min(g,b+w);
    const m=uv(name,0,(c-a)/w,(e-b)/w,0); face([X(a,b,y),X(a,e,y),X(c,e,y),X(c,b,y)],m);}};

  // Four sides: closed ends, and between them tall bays behind granite piers.
  const S=sides(BODY), BACK=-3.2;
  [[S[0],20],[S[2],13,true],[S[4],20],[S[6],13]].forEach(([s,n,front],side)=>{
    const l=s.length, a=(l-3*n)/2, b=l-a, y0=front?E:.35;
    clad(s,0,a,-3,WT,0); clad(s,b,l,-3,WT,0);
    s.end(a,B-3,B+WT,0,-1,uv('cheek')); s.end(b,B-3,B+WT,-1,0,uv('cheek'));
    clad(s,a,b,SOF,WT,-1); clad(s,a,b,-3,y0,-1); s.cap(a,b,B+y0,BACK,-1,uv('step')); s.cap(a,b,B+SOF,-1,BACK,uv('shade'));
    const tall=(m,d,D)=>{for(const [y,Y] of [[y0,10.25],[10.25,SOF]])s.end(m,B+y,B+Y,d,D,uv('cheek',0,1,1,1-(Y-y)/12));};
    tall(a,-1,BACK); tall(b,BACK,-1);
    for(let i=0;i<n;i++){
      const p=i?a+3*i+.5:a, q=i<n-1?a+3*i+2.5:b;
      if(i){tall(p-1,BACK,-1);tall(p,-1,BACK);for(const [y,Y] of [[y0,10.25],[10.25,SOF]])put(s,p-1,p,B+y,B+Y,-1,'pier',0,1,0,(Y-y)/12);}
      const door=front&&i>4&&i<8, y1=door?E+3.05:y0;
      put(s,p,q,B+y1,B+SOF,BACK,'glass'+floor(hash(i+3,side*9+1)*3),0,1,y1/SOF,1);
      if(door)put(s,p,q,B+E,B+y1,BACK,'doors');
      if(front)detail(()=>{ // bars of the glazing, deep enough to cast a line
        for(const y of sills){s.surface(p,q,B+y-.36,B+y,BACK+.18,uv('mull'));s.cap(p,q,B+y-.36,BACK+.18,BACK,uv('mull'));}
        for(const e of [1/3,2/3]){const m=p+(q-p)*e;s.surface(m-.035,m+.035,B+y1,B+20.6,BACK+.12,uv('mull'));s.end(m-.035,B+y1,B+20.6,BACK,BACK+.12,uv('mull'));s.end(m+.035,B+y1,B+20.6,BACK+.12,BACK,uv('mull'));}
      });
    }
    // Metal coping along the wall top; the ledge behind it runs to the glass of the top floor.
    for(const [p,q,d] of [[0,a,0],[a,b,-1],[b,l,0]]){s.cap(p,q,B+WT,-4,d,uv('trim'));box(s,p,q,B+WT,B+WT+.09,d-.5,d+.05,'white');}
    if(front){text(s,l/2-7.5,E+3.15,'1',.085,1,-.97,'slate',1.1);text(s,l/2-7.88,E+2.95,'문',.03,1,-.97,'slate',1);}
  });
  // Cut corners with one tall pane each.
  for(const i of [1,3,5,7]){const s=S[i], l=s.length, y=WT-2.9;
    clad(s,0,.2,-3,y,0); clad(s,l-.2,l,-3,y,0); clad(s,0,l,y,WT,0); clad(s,.2,l-.2,-3,.35,0);
    put(s,.2,l-.2,B+.35,B+y,-.25,'slot'); s.end(.2,B+.35,B+y,0,-.25,uv('shade')); s.end(l-.2,B+.35,B+y,-.25,0,uv('shade'));
    s.cap(.2,l-.2,B+y,0,-.25,uv('shade')); s.cap(.2,l-.2,B+.35,-.25,0,uv('trim')); box(s,0,l,B+WT,B+WT+.09,-.5,.05,'white');
    const [p,q]=[BODY[i],BODY[(i+1)%8]], m=s.p(l/2,0,-l/2);
    face([[p[0],B+WT,p[1]],[m[0],B+WT,m[2]],[q[0],B+WT,q[1]]],uv('trim').slice(0,3));}

  // Top floor set back behind the ledge, broad roof edge over it.
  const T=sides(rect(4-U,U-4,4-D,-4));
  T.forEach((s,i)=>{const n=round(s.length/12);for(let c=0;c<n;c++)put(s,s.length*c/n,s.length*(c+1)/n,B+WT,B+FB,0,'row'+(c+i)%2);});
  const roofs=sides(ROOF);
  roofs.forEach((s,i)=>{const l=s.length, o=i%2?0:4, n=round((l-2*o)/6);
    for(let c=0;c<n;c++)s.cap(o+(l-2*o)*c/n,o+(l-2*o)*(c+1)/n,B+FB,0,-4,uv('grille'));
    const m=round(l/9.9); for(let c=0;c<m;c++)put(s,l*c/m,l*(c+1)/m,B+FB,B+RT,0,'fascia');
    box(s,-.05,l+.05,B+RT-.02,B+RT+.08,-.55,.06,'white');
  });
  sides([...rect(.5-U,U-.5,.5-D,-.5)].reverse()).forEach(s=>s.surface(0,s.length,B+DECK,B+RT,0,uv('wall')));
  const grid=(u,v,f,g,y,nu,nf)=>{for(let i=0;i<nu;i++)for(let j=0;j<nf;j++)flat(rect(u+(v-u)*i/nu,u+(v-u)*(i+1)/nu,f+(g-f)*j/nf,f+(g-f)*(j+1)/nf),y,'green');};
  grid(.5-U,U-.5,.5-D,-.5,DECK,4,5);

  // Plant storey on the roof, drawn in between two blocks at the front.
  {
    const [pr,pf,pl,pb]=sides(PENT), l=pf.length, a=7.4, b=l-8.4, d=-2.6, w=[PT-3.3,PT-2];
    clad(pr,0,pr.length,DECK,PT,0); clad(pl,0,pl.length,DECK,PT,0); clad(pb,0,l,DECK,PT,0); clad(pf,0,a,DECK,PT,0); clad(pf,b,l,DECK,PT,0);
    pf.end(a,B+DECK,B+PT,0,d,uv('wall')); pf.end(b,B+DECK,B+PT,d,0,uv('wall'));
    clad(pf,a,b,DECK,w[0],d); clad(pf,a,b,w[1],PT,d);
    put(pf,a,a+11.9,B+w[0],B+w[1],d,'row0'); put(pf,a+11.9,b,B+w[0],B+w[1],d,'row1');
    const u=U-INSET, f=-INSET;
    grid(-u,u,INSET-D,f+d,PT,2,4); flat(rect(u-a,u,f+d,f),PT,'green'); flat(rect(-u,u-b,f+d,f),PT,'green');
    for(const s of [pr,pl,pb])box(s,0,s.length,B+PT,B+PT+.12,-.4,.05,'white');
    for(const [p,q,o] of [[0,a,0],[a,b,d],[b,l,0]])box(pf,p,q,B+PT,B+PT+.12,o-.4,o+.05,'white');
    // Ducts climbing out of the recess, and the outdoor units beside them.
    for(const c of [a+1.2,a+4.6]){box(pf,c,c+1.1,B+DECK,B+PT+.7,d,d+1,'steel');box(pf,c,c+1.1,B+PT+.7,B+PT+1.5,d-2.4,d+1,'steel');}
    for(let q=0;q<4;q++)box(pf,a+6.6+q*1.5,a+7.8+q*1.5,B+DECK+.2,B+DECK+1.5,-1.6,-.7,'white');
    for(const [u0,u1,f0,f1,h] of [[-8,-3,-36,-31,1.1],[6,9,-58,-52,.9],[-14,-10,-60,-54,.7]]){const r=rect(u0,u1,f0,f1);sides(r).forEach(s=>s.surface(0,s.length,B+PT,B+PT+h,0,uv('white')));flat(r,PT+h,'trim');}
    for(const f of [-46,-48.5])sides(rect(-12,-11.92,f,f+.08)).forEach(s=>s.surface(0,.08,B+PT,B+PT+4,0,uv('steel')));
  }
  // Solar panels along the south-west side, four rows that steepen upwards.
  {
    const curve=[[0,0]]; for(const t of [34,43,52,60]){const [p,q]=curve.at(-1);curve.push([p+cos(t*PI/180),q+sin(t*PI/180)]);}
    const f0=-72,f1=-14,n=6,at=(i,f,o=0)=>X(6.4-U+curve[i][0]+o,f,RT+.7+curve[i][1]);
    for(let c=0;c<n;c++){const f=f0+(f1-f0)*c/n,g=f0+(f1-f0)*(c+1)/n;
      for(let i=0;i<4;i++){const m=uv('panel',0,1,1-i/4,.75-i/4);
        face([at(i,f),at(i,g),at(i+1,g),at(i+1,f)],[m[0],m[3],m[2],m[1]]);
        face([at(i,g,.05),at(i,f,.05),at(i+1,f,.05),at(i+1,g,.05)],uv('steel'));}}
    const post=(u,f,y,Y)=>sides(rect(u,u+.09,f,f+.09)).forEach(s=>s.surface(0,.09,B+y,B+Y,0,uv('frame')));
    detail(()=>{for(let c=0;c<=12;c++){const f=f0+.1+(f1-f0-.3)*c/12;post(6.6-U,f,DECK,RT+.8);post(8.6-U,f,DECK,RT+3);
      if(c<12){const g=f+(f1-f0)/12;for(const [p,q] of [[f,g],[g,f]])face([X(6.6-U,p,DECK+.2),X(6.6-U,p,DECK+.3),X(6.6-U,q,RT+.7),X(6.6-U,q,RT+.6)][p<q?'reverse':'slice'](),uv('frame'));}}});
  }
  // Stub towards the low link of the annex.
  {const r=rect(U-3.4,U+2.7,-49.1,-35.1), [e,f,,b]=sides(r), h=11.9; clad(e,0,14,-3,h,0);
    for(const s of [f,b]){const l=s.length;clad(s,0,l,-3,5.2,0);tiled(s,0,l,B+5.2,B+8.4,-.1,'row0',12,3.2);clad(s,0,l,8.4,h,0);s.cap(0,l,B+5.2,-.1,0,uv('trim'));s.cap(0,l,B+8.4,0,-.1,uv('shade'));}
    flat(r,h,'trim');}

  // Terrace before the doors, five steps, the long court and three flights to the road.
  const wall=(u,v,f,g,y,Y)=>sides(rect(u,v,f,g)).forEach(s=>clad(s,0,s.length,y,Y,0));
  lay(-19.5,19.5,-1.1,8,E,'pave'); lay(-19.5,19.5,-4.1,-1.1,E,'pave',3);
  {const s=sides(rect(-19.5,19.5,-3,8));clad(s[1],0,39,-1,E,0);}
  const flight=(u,v,f,y,n,rise,run)=>{const s=strip(Q(v,f),Q(u,f)), l=v-u;
    for(let q=1;q<=n;q++){const Y=y-q*rise, d=(q-1)*run;
      s.surface(0,l,B+Y,B+Y+rise,d,uv('step'));
      s.cap(0,l,B+Y,d,d+run,uv('tread')); if(q<n)detail(()=>s.surface(0,l,B+Y-.045,B+Y+.004,d+run+.015,uv('trim')));}
    return y-n*rise;};
  flight(-6,6,8,E,5,(E-H)/5,.36);
  lay(-12.8,8.8,8,COURT,H,'pave');
  const HEDGE=[];
  for(const [u,v] of [[-12.8,-6],[6,8.8]]){wall(u,v,8.02,11,H,H+.85);const r=rect(u+.25,v-.25,8.02,10.75);flat(rect(u,v,8.02,11),H+.85,'trim');HEDGE.push([r,H+.85,H+1.45]);}
  const stairs=(u,v)=>{let y=H,f=COURT;for(let q=0;q<3;q++){y=flight(u,v,f,y,4,H/12,RUN);f+=4*RUN;
    if(q<2){lay(u,v,f-RUN*.02,f+REST,y,'pave');top(X(u,f+.1,y+.012),X(v,f+.1,y+.012),X(v,f+.4,y+.012),X(u,f+.4,y+.012),'ochre');f+=REST;}}};
  stairs(-5,8.8); stairs(-12.8,-8.4);
  // A wall whose top falls along the stairs, thickness w, u its left side.
  const line=[[COURT-3,H+.8],[COURT,H+.75],[FOOT-.6,.98],[FOOT+1.2,.9]];
  const edge=line.slice(1).flatMap(([g,Y],i)=>{const [f,y]=line[i],n=max(1,round((g-f)/2.5));return Array.from({length:n},(_,q)=>[f+(g-f)*q/n,y+(Y-y)*q/n]);}).concat([line[3]]);
  const slope=(u,w)=>{for(let i=0;i+1<edge.length;i++){const [f,y]=edge[i],[g,Y]=edge[i+1], o=i%2*.34, V=t=>1-(t+.6)/6, m=[[o,V(-.6)],[o+.32,V(-.6)],[o+.32,V(y)],[o,V(Y)]].map(([p,q])=>uv('stone',p,p,q,q)[0]);
      face([X(u+w,g,-.6),X(u+w,f,-.6),X(u+w,f,y),X(u+w,g,Y)],m); const k2=[m[0],m[1],[m[1][0],m[3][1]],[m[0][0],m[2][1]]];face([X(u,f,-.6),X(u,g,-.6),X(u,g,Y),X(u,f,y)],k2);
      top(X(u,f,y),X(u+w,f,y),X(u+w,g,Y),X(u,g,Y),'trim');}
    face([X(u,line[0][0],H),X(u+w,line[0][0],H),X(u+w,line[0][0],line[0][1]),X(u,line[0][0],line[0][1])].reverse(),uv('wall'));};
  // Rounded nose of a planted bed between u and v.
  const nose=(u,v,f,Y)=>{const c=(u+v)/2,r=(v-u)/2,n=8,p=Array.from({length:n+1},(_,i)=>[c+r*cos(PI*i/n),f+r*.75*sin(PI*i/n)]);
    for(let i=0;i<n;i++){const s=strip(Q(...p[i]),Q(...p[i+1]));s.surface(0,s.length,B-.6,B+Y,0,uv('stone',i%4*.1,i%4*.1+.1,.9,.72));
      const a=[c,f],q=p[i],t=p[i+1],m=(e,k)=>[a[0]+(e[0]-a[0])*k,a[1]+(e[1]-a[1])*k];
      const [q1,t1]=[m(q,.84),m(t,.84)],[q2,t2]=[m(q,.5),m(t,.5)];
      top(X(...t1,Y),X(...q1,Y),X(...q,Y),X(...t,Y),'trim');
      top(X(...t2,Y+.42),X(...q2,Y+.42),X(...q1,Y),X(...t1,Y),'leaf');
      face([X(...a,Y+.5),X(...t2,Y+.42),X(...q2,Y+.42)].reverse(),uv('leaf').slice(0,3));}};
  // Bed between the two stairs: clipped green rising to the court.
  slope(-8.4,.28); slope(-5.28,.28);
  for(let i=0;i<3;i++){const [f,y]=line[i],[g,Y]=line[i+1], h=[.9,.85,.42,.42];
    for(const [a,b,p,q] of [[-8.12,-7.5,0,1],[-7.5,-5.9,1,1],[-5.9,-5.28,1,0]])top(X(a,f,y+h[i]*p),X(b,f,y+h[i]*q),X(b,g,Y+h[i+1]*q),X(a,g,Y+h[i+1]*p),'leaf');}
  {const f=line[0][0], [y,t]=[line[0][1],line[0][1]+.9];face([X(-8.12,f,y),X(-5.28,f,y),X(-5.9,f,t),X(-7.5,f,t)].reverse(),uv('leaf'));}
  clad(strip(Q(-8.4,COURT-3),Q(-5,COURT-3)),0,3.4,H,H+.8,0);
  nose(-8.4,-5,FOOT+1.2,.9);
  // Planted banks outside the court; they fall away to the ground.
  for(const o of [1,-1]){const u=o>0?8.8:-12.8, w=o*.28, far=u+o*8.5; slope(o>0?u:u-.28,.28);
    const run=[[8,E+.1],[COURT-3,H+.8],...line.slice(1)];
    for(let i=0;i<run.length-1;i++){const [f0,y0]=run[i],[g0,Y0]=run[i+1], cuts=max(1,round((g0-f0)/8));
      for(let c=0;c<cuts;c++){const f=f0+(g0-f0)*c/cuts,g=f0+(g0-f0)*(c+1)/cuts,y=y0+(Y0-y0)*c/cuts,Y=y0+(Y0-y0)*(c+1)/cuts,m=u+w+o*2;
        const quad=(a,A,b,Bb,e,Ee,d,Dd)=>o>0?top(X(a,f,A),X(b,f,Bb),X(d,g,Dd),X(e,g,Ee),'leaf'):top(X(b,f,Bb),X(a,f,A),X(e,g,Ee),X(d,g,Dd),'leaf');
        quad(u+w,y,m,y+.55,u+w,Y,m,Y+.55); quad(m,y+.55,far,-.4,m,Y+.55,far,-.4);
        if(!i)face(o>0?[X(u,g,H),X(u,g,Y),X(u,f,y),X(u,f,H)]:[X(u,f,H),X(u,f,y),X(u,g,Y),X(u,g,H)],uv('stone',0,.9,.95,.8)); 
        if(!i)o>0?top(X(u,f,y+.02),X(u+w,f,y+.02),X(u+w,g,Y+.02),X(u,g,Y+.02),'trim'):top(X(u+w,f,y+.02),X(u,f,y+.02),X(u,g,Y+.02),X(u+w,g,Y+.02),'trim');
      }}
    {const [g,Y]=run.at(-1), p=[X(u+w,g,-.6),X(u+w,g,Y),X(u+w+o*2,g,Y+.55),X(far,g,-.4)];face(o>0?p.reverse():p,uv('leaf'));}
    // Planting beside the terrace, up to the closed ends of the front.
    const e=o*19.5, t=o*28;
    const q4=(a,b,c,d)=>o>0?top(a,b,c,d,'leaf'):top(b,a,d,c,'leaf');
    for(const [f,g] of [[-1,3.5],[3.5,8]])q4(X(e,f,E+.25),X(t,f,-.3),X(t,g,-.3),X(e,g,E+.25));
    q4(X(u,8,E+.25),X(e,8,E+.25),X(e,21,-.3),X(u,21,-.3)); {const p=[X(e,8,E+.25),X(t,8,-.3),X(e,21,-.3)];face(o>0?p.reverse():p,uv('leaf').slice(0,3));}
  }
  nose(8.8,12.4,FOOT+1.2,.9); nose(-16.4,-12.8,FOOT+1.2,.9);
  // Clipped tops of the planters, then round shrubs along the way.
  for(const [r,y,Y] of HEDGE){sides(r).forEach(s=>s.surface(0,s.length,B+y,B+Y,0,uv('leaf')));flat(r,Y,'leaf');}
  const shrub=(u,f,r,h,y)=>{const n=7,at=(i,j)=>{const t=2*PI*i/n,p=PI/2*j/3;return X(u+r*cos(t)*cos(p),f+r*sin(t)*cos(p),y+h*sin(p));};
    for(let i=0;i<n;i++)for(let j=0;j<3;j++){const p=[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)];face(j===2?[p[0],p[1],p[3]]:p,uv('leaf').slice(0,j===2?3:4));}};
  detail(()=>{for(const [u,f,r,h] of [[10.6,41,1.3,1.5],[11.4,38,1.6,1.9],[10.4,35,1.2,1.5],[11.6,31,1.7,1.8],[10.6,26,1.3,1.4],[11.4,20,1.6,1.7],[-14.6,40,1.4,1.5],[-15.2,35,1.7,1.7],[-14.4,28,1.2,1.3],[-15,20,1.6,1.6],[21,3,1.6,1.7],[-21,3,1.6,1.7],[22,-.2,1.2,1.4],[-22,-.2,1.2,1.4]])
    shrub(u,f,r,h,Math.abs(u)>18?1.9:f>COURT-3?2.2:2.6);});
  // Name stones: pale with dark brush lines, and the dark one of the research service.
  const stone=(u,f,y,w,h,name,word,ink,size)=>{const r=rect(u-w/2,u+w/2,f-.22,f), s=sides(r);
    s.forEach((t,i)=>t.surface(0,t.length,B+y-.5,B+y+h,0,uv(name)));flat(r,y+h,name);text(s[1],w/2,y+h/2,word,size,size*15.6,.01,ink,.85);};
  stone(-6.7,FOOT+1.75,1.36,1.65,.46,'plaque','국회도서관','slate',.0185);
  stone(10.6,FOOT+1.75,1.36,1.75,.42,'slate','국회입법조사처','light',.0148);
  // Lamps with round shades beside the steps.
  for(const [u,f,y] of [[-9.6,9.6,H+1],[7.4,9.6,H+1],[-6.7,COURT-1.6,H+1],[10,COURT-1.6,H+1]]){
    sides(rect(u-.05,u+.05,f-.05,f+.05)).forEach(s=>s.surface(0,.1,B+y,B+y+2.6,0,uv('slate')));
    const n=6,at=(i,j)=>{const t=2*PI*i/n,p=PI*(j/4-.5);return X(u+.2*cos(t)*cos(p),f+.2*sin(t)*cos(p),y+2.75+.2*sin(p));};
    for(let i=0;i<n;i++){face([at(i,1),at(i,2),at(i+1,2),at(i+1,1)],uv('globe'));face([at(i,2),at(i,3),at(i+1,3),at(i+1,2)],uv('globe'));face([at(i,3),at(i,4),at(i+1,3)],uv('globe').slice(0,3));face([at(i,1),at(i+1,1),at(i,0)],uv('globe').slice(0,3));}
  }

  const asset=await pack(k,()=>png({colours:128})), local=pts=>pts.map(([a,b])=>[a-x,b-z]), body=(ring,low,h)=>({pts:local(ring),low:B+low,h:B+h});
  const coll=[body(BODY,-4,WT),body(ROOF,FB,RT),body(PENT,RT-1,PT),body(rect(U-3.4,U+2.7,-49.1,-35.1),-4,11.9),
    body(rect(-19.5,19.5,-3,8),-4,E),body(rect(-12.8,8.8,8,COURT),-4,H),body(rect(-6,6,8,8.9),-4,H+.44),
    body(rect(-12.8,-6,8,11),-4,H+1.45),body(rect(6,8.8,8,11),-4,H+1.45),
    body(rect(-8.4,-5,COURT-3,COURT+3),-4,H+1.4),body(rect(-8.4,-5,COURT+3,FOOT+2),-4,1.5),
    body(rect(8.8,12,8,FOOT+2),-4,2.3),body(rect(-16,-12.8,8,FOOT+2),-4,2.3)];
  // Pairs of steps, so that a walker climbs a third of a metre at a time.
  {let f=COURT,y=H;for(let q=0;q<3;q++)for(const [n,d] of [[1,2*RUN],[3,2*RUN+(q<2?REST:0)]]){const Y=y-n*H/12;for(const [u,v] of [[-5,8.8],[-12.8,-8.4]])coll.push(body(rect(u,v,f,f+d),-4,Y));f+=d;if(n===3)y-=H/3;}}
  const pale=0xb8b1a5;
  const far=[farBlock(local(rect(1-U,U-1,1-D,-1)),B+WT,0xa39e95),farBlock(local(ROOF),B+RT,pale,B+WT),farBlock(local(PENT),B+PT,pale,B+RT-1)];
  return {asset,coll,far};
}
