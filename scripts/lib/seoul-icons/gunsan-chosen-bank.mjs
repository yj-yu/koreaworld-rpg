// Former Gunsan branch of the Bank of Chosen, finished in 1922 or 1923, now the
// Gunsan Modern Architecture Museum, Haemang-ro 214 (registered heritage 374).
// Sources: OpenStreetMap way 842713151, which carries the name and the address;
// its outline of 43 by 30 m takes in the yard, so the plan is the lot of the
// national building map inside it, 27.9 by 18 m. With the eaves and the portal
// that gives the 586 m2 of the Korea Heritage Service. The service also has the
// flat arches round the portal, the round arches at both ends, the beam end
// stones and the hipped sheet metal roof. Every height and the rhythm of the front
// were measured on that width in the photograph on Wikimedia Commons (Former The
// Bank of Chosen Gunsan branch), to about 0.3 m.
// Estimates: both sides and the back, which no free photograph shows (they repeat
// the windows of the end bays), the depth of the portal, the roof behind the front
// slope, the lit rooms. Flags, banners, floodlights, hedge and bollards are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,cos,PI,hypot,abs}=Math;
// u runs along the front from its middle, to the right as seen, v out to the street (south-west).
const O=[-23281.75,175002], U=[.8709,.4915], P=(u,v)=>[O[0]+u*U[0]-v*U[1],O[1]+u*U[1]+v*U[0]];
const W=13.95, D=18, PAV=8.6, RC=.85, G=7.1;                       // half width, depth, start of the end bays, recess between them, level of the yard
const PL=1.6, TOP=10.65, EAVE=11.05, LIP=11.27, OVER=.65;
const STEP=13.87, UP=14.42, RIDGE=18.5, IN=3.6;                    // lower roof up to the raised one, its eave, its ridge
const END=11.15;                                                   // axis of the windows in the end bays

export function place() {
  const [x,z]=P(0,-9), g=7.02, box=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]].map(p=>P(...p));
  return {
    id:'gunsan-chosen-bank',near:500,name:'구 조선은행 군산지점',english:'Former Bank of Chosen Gunsan Branch',gu:'전북 군산시',x,z,h:fix(G+RIDGE+.1-g),r:19,
    ground:g, levels3:{base:fix(G-g)},                               // ground of the national terrain at x, z
    outline:[...box(-W-.4,-D-.4,W+.4,.4)],
    clear:[[0,-9,19],[0,4,8]].map(([u,v,r])=>[...P(u,v),r]),
  };
}

const glyphs={군:'21 a1 a4/06 c6/66 68/29 2c ac',산:'41 06/41 76/b0 b7/b3 e3/28 2b cb',근:'21 a1 a5/07 c7/29 2c ac',대:'71 11 19 79/a1 ab/d0 db/a5 d5',
  건:'11 71 64 26/d0 d7/94 d4/29 2c dc',축:'50 70/22 a2/62 34/62 94/06 c6/66 68/29 a9 ac',관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb'};

export async function build(site) {
  const k=kit(site,[['stone',[160,152,132]],['stone2',[134,127,110]],['cream',[180,175,163]],['cream2',[148,143,133]],['zinc',[138,150,156]],['zinc2',[92,103,110]],['zinc3',[66,75,81]],
    ['frame',[186,190,192],[9,9,9]],['black',[33,32,33]],['letters',[205,204,198],[104,100,90]],['brown',[70,54,46]],['reveal',[84,62,55]],['pipe',[112,124,136]],['tread',[158,155,147]]],.8,256);
  const {uv,cell,png,put,detail,face}=k, {x,z}=site, B=site.levels3.base;
  const m=masonry(k,P,B), {at,dir,side,plane,sheet,flat,area,wall,ring,cap,block,line}=m;

  // Brown brick in 7.5 cm courses, 3 by 1.8 m.
  cell('brick',0,0,244,148,(u,v,i,j)=>{
    const row=floor(j/6), shift=row%2?10:0, col=floor((i+shift)/20)%12, half=row%6===2&&(i+shift)%20===10, old=hash(col+(half?40:0),row);
    return pair(j%6===5||(i+shift)%20===0||half?[104,88,80]:mix([116,88,79],[92,69,62],hash(col+31,row)).map(c=>c*(.93+.1*old+.04*hash(i,j))),[3,3,3]);
  });
  // Windows of two by four panes: dark ones below, blinds behind the upper ones, and the arched head.
  const glass=(n,arch,low)=>(u,v,i,j)=>{
    const c=abs(i-19.5), rail=low?[21,42,63]:[21,42,63], foot=j>62, edge=c>17.5||j<2||j>81, bar=c<1.2||rail.some(r=>j===r||j===r+1&&r===63)||foot&&(c>15.5||c<3||j<66||j>79);
    let hit=edge||bar;
    if(arch&&j<21){const r=hypot(i-19.5,(j-20.5)*.98), a=abs(i-19.5)-abs(j-20.5);hit=r>18||c<1.2||j>19||abs(a)<1.4&&r>2;}
    if(hit)return pair([188,192,194],[9,9,9]);
    const fold=.9+.16*hash(i>>1,n+4), lit=n===1;
    const day=low?mix([54,61,74],[27,30,38],v+.1*hash(i>>3,n)).map(q=>q*(v>.3?fold:1)):mix([134,150,164],[110,122,132],v).map(q=>q*(.94+.08*hash(i>>2,n)));
    return pair(day,lit?mix([196,168,116],[140,114,74],v).map(q=>q*fold):n===2?[52,43,30]:[8,9,13]);
  };
  for(let n=0;n<3;n++){cell('low'+n,246+n*44,0,44,88,glass(n,false,true));cell('high'+n,246+n*44,90,44,88,glass(n,false,false));}
  for(let n=0;n<2;n++)cell('arch'+n,380+n*44,0,44,88,glass(n*2+(n?0:0),true,false));
  // Door: two dark leaves under a glazed light, 1.9 by 4.1 m.
  cell('door',470,0,40,88,(u,v,i,j)=>{const bar=i<2||i>33||j<2||j>81||j>36&&j<41, q=i%11===0||j===19;
    return pair(bar?[64,48,41]:j<37?(q?[70,54,47]:[66,72,78]):i===17||i===18?[14,14,15]:[38,34,33].map(c=>c*(j>60?.9:1)),bar?[8,6,5]:j<37?(q?[12,9,7]:[196,166,112]):[84,68,46]);});
  // Brown window over the portal.
  cell('brown+',470,90,40,70,(u,v,i,j)=>{const b=i<3||i>32||abs(i-17.5)<2||j<3||j>62||j>40&&j<45||j===22;return pair(b?[78,62,52]:[46,50,62],b?[8,6,5]:[9,10,14]);});
  // Sheet metal in trays of 45 cm with ribs, 3.6 by 2.4 m.
  cell('metal',246,180,124,58,(u,v,i,j)=>{const a=i%15, q=floor(i/15);return pair([152,163,164].map(c=>c*(a===0?.7:a===1?1.12:j%14===0?.88:.95+.07*hash(q,floor(j/14))+.03*hash(i>>1,j>>2))),[4,5,6]);});
  // Pale dressed stone of the portal: two courses of 69 cm, 3 m long.
  cell('ashlar',0,150,124,60,(u,v,i,j)=>{const row=floor(j/28), g=j%28===0||(i+row*30)%60===0, h=hash(floor((i+row*30)/60)%2,row);return pair(g?[122,117,107]:[182,177,165].map(c=>c*(.93+.06*h+.05*hash(i,j)+.03*hash(i>>3,j>>3))),[5,5,5]);});
  // Plinth of yellower stone with stains running down, 3 by 1.5 m.
  cell('base',126,150,118,60,(u,v,i,j)=>pair(i===0||j===22?[104,97,82]:[160,151,130].map(c=>c*(.9+.07*hash(i>>1,j>>1)-.14*v*hash(i>>2,5)+.05*hash(floor(i/57),j>22?1:0))),[4,4,4]));
  // Slots between the short posts under the raised roof, 2.2 m with two posts; teeth of the stone bands, 1.5 m.
  cell('slots',0,212,124,22,(u,v,i,j)=>pair(i%60<12?[142,155,163].map(c=>c*(i%60===11?.7:1)):j<4?[98,110,118]:[38,44,49],[4,4,5]));
  cell('teeth',126,212,118,14,(u,v,i,j)=>pair(i%11<6&&j<7?[176,170,154]:[88,82,70],[4,4,4]));
  cell('panel',380,90,88,60,(u,v,i,j)=>pair([152,144,124].map(c=>c*(.88+.12*hash(i>>2,j>>2)-.12*hash(i>>1,3)*(1-v))),[4,4,4]));
  cell('dormer',372,180,90,42,(u,v,i,j)=>{ // 3.4 by 1.45 m, two louvres under a round head
    const X=(i-42.5)/42.5*1.7, Y=(38-j)/38*1.45, a=abs(X), hole=a>.07&&hypot(X,(Y-.55)*1.05)<.78&&Y>.5;
    const small=a>.86&&a<1.1&&Y>.5&&Y<.95-(a-.86)*1.2;
    return pair(hole?(j%3===0?[96,100,98]:[58,62,62]):small?[52,58,62]:Y<.38?(floor((X+3.02)/.44)*.44+.1>X+3.02?[142,155,163]:[42,48,53]):Y<.47?[98,110,118]:[136,149,156],[4,4,5]);});

  const BRICK=['brick',3,1.8,.25,.15], ASH=['ashlar',3,1.38], METAL=['metal',3.6,2.4,.45,.6], PLINTH=['base',3,1.5];
  let seed=3; const pick=(n=3)=>floor(hash(++seed,6)*n);
  const tab=(s,l,r,y,Y,d,D_,name,parts='tbe')=>{const e=uv(name); s.surface(l,r,B+y,B+Y,D_,e);
    if(parts.includes('t'))s.cap(l,r,B+Y,d,D_,e); if(parts.includes('b'))s.cap(l,r,B+y,D_,d,e); if(parts.includes('e')){s.end(l,B+y,B+Y,d,D_,e);s.end(r,B+y,B+Y,D_,d,e);}};
  const sash=(s,o,name)=>{put(s,o.a,o.b,B+o.f,B+o.h,o.d,name); // the frame stands before the glass
    detail(()=>{const e=uv('frame'), t=o.h-(o.rise??0); for(const [l,r,q] of [[o.a,o.a+.06,1],[o.b-.06,o.b,0],[o.c-.035,o.c+.035,2]]){s.surface(l,r,B+o.f+.08,B+t,o.d+.06,e);if(q)s.end(r,B+o.f+.08,B+t,o.d+.06,o.d,e);if(q!==1)s.end(l,B+o.f+.08,B+t,o.d,o.d+.06,e);}
      const g=(o.h-o.f)*.236; tab(s,o.a,o.b,o.f,o.f+.08,o.d,o.d+.09,'frame','t'); tab(s,o.a+.06,o.b-.06,o.f+g-.03,o.f+g+.03,o.d,o.d+.06,'frame','tb');});};
  const LOW={w:1.45,f:1.72,h:4.55,q:.2,n:1,floor:'stone',draw:(s,o)=>sash(s,o,'low'+pick())};
  const sill=(s,c,w,y)=>tab(s,c-w/2,c+w/2,y-.13,y,0,.13,'stone');
  // Stone between the lower and the upper window: pale lintel, a band of teeth, a panel.
  const middle=(s,c,w,d=.04)=>{
    tab(s,c-w/2,c+w/2,4.55,5.3,0,d,'cream','be'); put(s,c-w/2,c+w/2,B+5.3,B+5.47,d+.03,'teeth',0,w/1.5); s.cap(c-w/2,c+w/2,B+5.47,0,d+.03,uv('stone')); s.cap(c-w/2,c+w/2,B+5.3,d+.03,d,uv('stone2'));
    put(s,c-w/2,c+w/2,B+5.47,B+6.55,d-.02,'panel'); tab(s,c-.24,c+.24,5.98,6.1,d-.02,d+.03,'stone','tb'); sill(s,c,w+.12,6.7);
  };
  // End bay: a round arched window over a straight one, brick up to the opening.
  const arched=c=>({c,w:1.4,f:6.72,h:9.55,rise:.7,n:10,q:.22,floor:'stone',draw:(s,o)=>{sash(s,o,'arch'+pick(2)); detail(()=>ring(s,c,8.85,.7,.94,0,.025,'reveal',10));}});
  const endBay=(s,l,r,axes,y=PL)=>{wall(s,l,r,y,TOP,axes.flatMap(c=>[{...LOW,c},arched(c)]),BRICK,'reveal'); for(const c of axes){middle(s,c,1.5);sill(s,c,1.6,1.72);}};
  // Beam end stones on the brick.
  const corbel=(s,c,d=0)=>{tab(s,c-.13,c+.13,5.62,5.92,d,d+.2,'stone'); tab(s,c-.09,c+.09,5.36,5.62,d,d+.13,'stone2','be');};
  const plinth=(s,l,r,vents=[])=>{for(let a=l;a<r-.01;a+=3){const e=min(r,a+3);put(s,a,e,B,B+PL-.14,.1,'base',0,(e-a)/3);} s.surface(l,r,B-3,B,.1,uv('stone2')); tab(s,l,r,PL-.14,PL,0,.14,'stone','tb');
    for(const c of vents)s.surface(c-.16,c+.16,B+.22,B+.42,.105,uv('black'));};

  // Front, from the right.
  const right=side(W,0,PAV,0), left=side(-PAV,0,-W,0), mid=side(PAV,-RC,-PAV,-RC), M=u=>PAV-u;
  endBay(right,0,W-PAV,[W-END]); endBay(left,0,W-PAV,[END-PAV]);
  for(const s of [right,left]){plinth(s,s===left?-.1:-.1,W-PAV+.1,[W-END]); corbel(s,(s===right?W-END:END-PAV)+1.6); corbel(s,(s===right?W-END:END-PAV)-1.6);}
  for(const s of [side(PAV,0,PAV,-RC),side(-PAV,-RC,-PAV,0)]){area(s,0,RC,PL,TOP,0,BRICK); plinth(s,...(s.p(0,0)[2]>s.p(RC,0)[2]?[-.1,RC]:[0,RC+.1]));}
  {
    const s=mid, bays=[-6.5,-3.2,3.2,6.5];
    const upper=(c,name)=>({c,w:c===M(0)?1.3:1.45,f:6.7,h:9.57,q:.2,n:1,floor:'stone',draw:(t,o)=>sash(t,o,name??'high'+pick())});
    wall(s,0,2*PAV,PL,TOP,[...bays.flatMap(u=>[{...LOW,c:M(u)},upper(M(u))]),{...upper(M(0)),draw:(t,o)=>put(t,o.a,o.b,B+o.f,B+o.h,o.d,'brown+')}],BRICK,'reveal');
    plinth(s,0,2*PAV,[M(-5),M(5)]);
    // Stone jambs from the plinth to the head of the upper window, with grooves for a capital.
    for(const u of [...bays,0])for(const q of [-1,1]){
      const c=M(u)+q*(u?.83:.77), y=u?PL:6.9; tab(s,c-.105,c+.105,y,9.68,0,.1,'stone','te');
      detail(()=>{for(let i=0;i<4;i++)s.surface(c-.105,c+.105,B+9.2+i*.1,B+9.225+i*.1,.104,uv('stone2'));});
    }
    for(const u of bays)middle(s,M(u),1.45);
    // Brick piers between the bays stand 14 cm before the panels.
    for(const [a,b] of [[-PAV,-7.52],[-5.5,-4.2],[-2.2,-.92],[.92,2.2],[4.2,5.5],[7.52,PAV]]){
      const l=M(b), r=M(a), t=TOP; area(s,l,r,PL,t,.14,BRICK);
      if(l>.01)face([s.p(l,B+PL,0),s.p(l,B+t,0),s.p(l,B+t,.14),s.p(l,B+PL,.14)],uv('brick',0,.06)); if(r<2*PAV-.01)face([s.p(r,B+PL,.14),s.p(r,B+t,.14),s.p(r,B+t,0),s.p(r,B+PL,0)],uv('brick',0,.06));
    }
    for(const u of [-7.95,-4.85,4.85,7.95])corbel(s,M(u),.14);
    s.cap(0,2*PAV,B+TOP,0,-.01,uv('zinc3')); plane([at(PAV,-RC,TOP),at(-PAV,-RC,TOP),at(-PAV,.02,TOP),at(PAV,.02,TOP)],'zinc3',[0,-1,0]);
    // Rain pipes in the corners, with hoppers.
    for(const c of [.24,2*PAV-.24]){k.box(s,c-.07,c+.07,B+.1,B+9.6,.16,.3,'pipe'); k.box(s,c-.17,c+.17,B+9.6,B+9.95,.15,.42,'pipe'); detail(()=>{for(const y of [3,6.2])k.box(s,c-.1,c+.1,B+y,B+y+.08,.14,.33,'zinc2');});}
  }
  // Sides and back: the same end bays on even axes (estimate).
  for(const s of [side(-W,0,-W,-D),side(W,-D,W,0)]){endBay(s,0,D,[2.7,6.9,11.1,15.3]); plinth(s,-.1,D+.1,[4.8,13.2]); for(const c of [.95,4.8,9,13.2,D-.95])corbel(s,c);}
  {const s=side(-W,-D,W,-D), axes=[-11.15,-6.7,-2.25,2.25,6.7,11.15].map(u=>W+u); endBay(s,0,2*W,axes); plinth(s,-.1,2*W+.1,[W]); for(let i=0;i<5;i++)corbel(s,(axes[i]+axes[i+1])/2);}

  // Portal of pale stone: two piers, wings that lean outwards at the foot, a lintel with the name.
  {
    const F=1.55, E=1.2, H=7.1, s=side(4,F,-4,F), w=side(4,E,-4,E), c=4;
    for(const q of [-1,1]){
      const [a,b]=q>0?[c-2.1,c-1.08]:[c+1.08,c+2.1];
      area(s,a,b,0,H,0,ASH); s.surface(a,b,B-3,B,0,uv('cream2')); tab(s,a-.04,b+.04,H-.02,H+.12,-.6,.05,'cream','tbe');
      const inner=q>0?side(1.08,F,1.08,-RC):side(-1.08,-RC,-1.08,F), outer=q>0?side(2.1,E,2.1,F):side(-2.1,F,-2.1,E);
      area(inner,0,F+RC,0,4.85,0,ASH); area(outer,0,F-E,0,H,0,ASH);
      // Wing: front leans from 3.05 m at the foot to 2.5 m at the top.
      const poly=[[c-q*2.1,0],[c-q*2.1,H],[c-q*2.5,H],[c-q*3.05,0]]; sheet(flat(w),q>0?[poly[3],poly[2],poly[1],poly[0]]:poly,...ASH);
      w.surface(...(q>0?[c-3.05,c-2.1]:[c+2.1,c+3.05]),B-3,B,0,uv('cream2'));
      const lean=side(...(q>0?[3.05,-RC,3.05,E]:[-3.05,E,-3.05,-RC])), L=E+RC;
      sheet((t,y)=>lean.p(t,B+y,-.55*y/H),[[0,0],[0,H],[L,H],[L,0]],...ASH);
      plane([at(q*2.1,-RC,H),at(q*2.1,E,H),at(q*2.5,E,H),at(q*2.5,-RC,H)],'cream');
      detail(()=>{for(let i=1;i<10;i++)s.surface(a,b,B+i*.69-.02,B+i*.69+.015,.006,uv('cream2'));});
    }
    const v0=F-.3, l=side(1.08,v0,-1.08,v0), t=1.08;
    area(l,0,2*t,4.85,6.95,0,ASH); tab(l,0,2*t,6.86,7.02,-.4,.07,'cream','tb'); plane([at(-t,-RC,6.98),at(t,-RC,6.98),at(t,v0,6.98),at(-t,v0,6.98)],'cream2'); plane([at(-t,-RC,4.85),at(t,-RC,4.85),at(t,v0,4.85),at(-t,v0,4.85)],'cream2',[0,-1,0]);
    put(l,0,2*t,B+5.5,B+5.68,.06,'teeth',0,1); l.cap(0,2*t,B+5.68,0,.06,uv('cream')); for(const o of [-.45,.45])tab(l,t+o-.25,t+o+.25,6.2,6.42,0,.06,'cream');
    k.box(l,.02,2*t-.02,B+4.82,B+5.42,-.05,.1,'black');
    line(l,'군산근대건축관',t,.272,.0186,5.27,'letters',.108,glyphs);
    detail(()=>l.surface(t-.78,t+.78,B+4.91,B+4.945,.106,uv('stone2')));
    // Door, floor and steps between the piers.
    const d=side(t,-.35,-t,-.35); put(d,.14,2*t-.14,B+.75,B+4.85,0,'door'); for(const [a,b] of [[0,.14],[2*t-.14,2*t]])tab(d,a,b,.75,4.85,0,.12,'brown','e');
    tab(d,.14,2*t-.14,2.98,3.1,0,.09,'brown','tb');
    for(let i=0;i<5;i++){const y=.75-i*.15, v=.1+i*.33, s_=side(t,v,-t,v); s_.surface(0,2*t,B+y-.15,B+y,0,uv('cream2')); s_.cap(0,2*t,B+y,i?-.33:-.45,0,uv('tread'));}
    const f=side(2.1,2.35,-2.1,2.35); f.surface(0,4.2,B-1,B+.13,0,uv('cream2')); plane([at(-2.1,F-.2,.13),at(2.1,F-.2,.13),at(2.1,2.35,.13),at(-2.1,2.35,.13)],'tread');
    for(const q of [-1,1]){const e=q>0?side(2.1,F,2.1,2.35):side(-2.1,2.35,-2.1,F);e.surface(0,.8,B-1,B+.13,0,uv('cream2'));}
  }

  // Moulded sheet metal eave, the same on four sides.
  const box=[[W,0],[-W,0],[-W,-D],[W,-D]], out=(d,i)=>{const [u,v]=box[i%4];return [u+(u>0?d:-d),v+(i%4<2?d:-d)];};
  const band=(a,y,b,Y,name,way)=>box.forEach((_,i)=>{const p=out(a,i),q=out(a,i+1),r=out(b,i+1),t=out(b,i), n=[[0,1],[-1,0],[0,-1],[1,0]][i];plane([at(...p,y),at(...q,y),at(...r,Y),at(...t,Y)],name,dir(n[0]*way[0],n[1]*way[0],way[1]));});
  band(0,TOP,.16,TOP,'zinc3',[0,-1]); band(.16,TOP,.16,TOP+.15,'zinc2',[1,0]); band(.16,TOP+.15,.3,TOP+.3,'zinc2',[1,-1]); band(.3,TOP+.3,.5,EAVE,'zinc3',[1,-1]); band(.5,EAVE,OVER,EAVE,'zinc3',[0,-1]);
  band(OVER,EAVE,OVER,LIP,'zinc',[1,0]); band(OVER,LIP,OVER-.1,LIP+.04,'zinc',[.4,1]);

  // Two roofs with a low band of posts between them. The lower one flares at the eave.
  const FL=1.1, KN=LIP+.52;                                         // run and height of the flare
  const planeRoof=(s,poly,y,pitch,b0=0)=>sheet((q,t)=>s.p(q,B+y+(t-b0)*pitch,-t),poly,...METAL);
  const eq=(i,d)=>[out(d,i),out(d,i+1)];
  const ribs=(s,l,r,t0,t1,y0,y1,tilt=0)=>{ // standing seams, their upper end moves in along the hips
    const n=floor(s.length/.45); detail(()=>{for(let i=1;i<=n;i++){const q=i*.45; const a=max(l(q),t0); if(r(q)<a+.15)continue; const f=t=>B+y0+(y1-y0)*(t-t0)/(t1-t0)+tilt;
      for(const e of [-1,1])plane([s.p(q+e*.022,f(t0),-t0),s.p(q,f(t0)+.05,-t0),s.p(q,f(r(q))+.05,-r(q)),s.p(q+e*.022,f(r(q)),-r(q))],'zinc',(o=>[o[0],.4,o[2]])(s.p(1,0,0).map((c,j)=>(c-s.p(0,0,0)[j])*e)));}});
  };
  for(let i=0;i<4;i++){
    const s=side(...eq(i,OVER)[0],...eq(i,OVER)[1]), L=s.length, p2=(STEP-KN)/(IN+.3-FL), stop=IN+.3;
    planeRoof(s,[[0,0],[FL,FL],[L-FL,FL],[L,0]],LIP+.04,(KN-LIP-.04)/FL); planeRoof(s,[[FL,FL],[stop,stop],[L-stop,stop],[L-FL,FL]],KN,p2,FL);
    ribs(s,()=>0,q=>min(FL,q,L-q),0,FL,LIP+.04,KN); ribs(s,()=>FL,q=>min(stop,max(FL,min(q,L-q))),FL,stop,KN,STEP);
    // Band and the eave of the raised roof.
    const w=side(...eq(i,OVER-stop)[0],...eq(i,OVER-stop)[1]), l=w.length; for(let a=0;a<l-.01;a+=2.2){const e=min(l,a+2.2);put(w,a,e,B+STEP-.02,B+UP-.12,0,'slots',0,(e-a)/2.2);}
  }
  const lip=OVER-IN, bandUp=(a,y,b,Y,name,way)=>band(a,y,b,Y,name,way); bandUp(lip-.3,UP-.12,lip,UP-.12,'zinc3',[0,-1]); bandUp(lip,UP-.12,lip,UP,'zinc2',[1,0]);
  {
    const eU=W+lip, eF=lip, eB=-D-lip, mv=-D/2, run=eF-mv, R=6, hipU=eU-R, pf=(RIDGE-UP)/run;
    for(const [s,rn,flatTop] of [[side(eU,eF,-eU,eF),run,true],[side(-eU,eB,eU,eB),run,true],[side(-eU,eF,-eU,eB),hipU,false],[side(eU,eB,eU,eF),hipU,false]]){
      const L=s.length, pt=(RIDGE-UP)/rn, k_=flatTop?hipU:L/2; planeRoof(s,flatTop?[[0,0],[k_,rn],[L-k_,rn],[L,0]]:[[0,0],[L/2,rn],[L,0]],UP,pt);
      ribs(s,()=>0,q=>min(rn,min(q,L-q)*rn/k_),0,rn,UP,RIDGE);
    }
    cap([-R,mv,RIDGE],[R,mv,RIDGE],'zinc',.16);
    for(const q of [-1,1])for(const e of [eF,eB])cap([q*eU,e,UP],[q*R,mv,RIDGE],'zinc',.1);
    for(const q of [-1,1])for(const f of [1,-1]){const c=(d,y)=>[q*(W+d),f>0?d:-D-d,y];cap(c(OVER,LIP+.02),c(OVER-FL,KN),'zinc',.1);cap(c(OVER-FL,KN),c(OVER-IN-.3,STEP),'zinc',.1);}
    // Arched dormer with two louvres, its cover running back into the roof.
    const n=16, H=.98, y=u=>H*(.5+.5*cos(PI*min(1,abs(u)/1.7)))**.85, V=eF+.03, d=side(1.7,V,-1.7,V);
    for(let i=0;i<n;i++){
      const a=-1.7+3.4*i/n, b=a+3.4/n, [ya,yb]=[y(a),y(b)], base=STEP+.03, g=t=>1-(t-base)/1.5, U_=t=>(1.7-t)/3.4, back=h=>eF-h/pf-.02;
      const q=[at(b,V,base),at(b,V,UP+yb),at(a,V,UP+ya),at(a,V,base)], tx=[[U_(b),base],[U_(b),UP+yb],[U_(a),UP+ya],[U_(a),base]].map(([t,h])=>uv('dormer',1-t,1-t,g(h),g(h))[0]); plane(q,tx,dir(0,1));
      const top=[[a,V+.14,UP+ya+.07],[b,V+.14,UP+yb+.07],[b,back(yb+.07),UP+yb+.07],[a,back(ya+.07),UP+ya+.07]]; plane(top.map(p=>at(...p)),'zinc');
      plane([at(a,V+.14,UP+ya-.05),at(b,V+.14,UP+yb-.05),at(b,V+.14,UP+yb+.07),at(a,V+.14,UP+ya+.07)],'zinc',dir(0,1)); plane([at(a,V,UP+ya-.05),at(b,V,UP+yb-.05),at(b,V+.14,UP+yb-.05),at(a,V+.14,UP+ya-.05)],'zinc2',[0,-1,0]);
    }
    detail(()=>{for(const o of [-.03,-.83,.77])k.box(d,1.7+o,1.7+o+.06,B+UP+.02,B+UP+(abs(o)<.1?.93:.5),0,.06,'zinc');});
  }

  const asset=await pack(k,png), local=r=>r.map(p=>P(...p)).map(([a,b])=>[a-x,b-z]);
  const rect=(a,b,c,d)=>[[c,d],[a,d],[a,b],[c,b]], body=(a,b,c,d,h,l=-4)=>({pts:local(rect(a,b,c,d)),low:B+l,h:B+h}), o=OVER;
  const coll=[body(-W,-D,W,-RC,TOP),body(PAV,-RC,W,0,TOP),body(-W,-RC,-PAV,0,TOP),body(-W-o,-D-o,W+o,o,LIP,EAVE),body(-W+1.5,-D+1.5,W-1.5,-1.5,STEP,LIP),body(-W+4,-D+4,W-4,-4,16.4,STEP),body(-7,-10.5,7,-7.5,RIDGE,16.4),
    body(1.08,-RC,2.8,1.55,7.1),body(-2.8,-RC,-1.08,1.55,7.1),body(-1.08,-RC,1.08,1.25,7,4.82),body(-1.08,-RC,1.08,.1,.75),body(-1.08,.1,1.08,.76,.45),body(-1.08,.76,1.08,1.42,.2)];
  const brick=0x6a4d45, tin=0x8f9a9d, far=[farBlock(local(rect(-W,-D,W,-.3)),B+TOP,brick),farBlock(local(rect(-2.6,-1,2.6,1.4)),B+7.1,0xa6a196),farBlock(local(rect(-W-o,-D-o,W+o,o)),B+LIP,tin,B+TOP-.05),
    farBlock(local(rect(-12.8,-16.9,12.8,-1.1)),B+12.9,tin,B+LIP-.05),farBlock(local(rect(-10.2,-14.2,10.2,-3.8)),B+15.6,tin,B+12.8),farBlock(local(rect(-7.6,-11.3,7.6,-6.7)),B+17.6,tin,B+15.5)];
  return {asset,coll,far};
}
