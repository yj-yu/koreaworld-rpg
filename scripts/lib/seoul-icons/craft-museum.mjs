// Seoul Museum of Craft Art in Anguk-dong, 2021, in the rebuilt blocks of
// Pungmun Girls' High School: exhibition hall 1 (cream stone), the glass
// information hall with its bridge, and exhibition hall 3 (precast concrete).
// Sources:
// - One photograph of the yard (Wikimedia Commons, "Seoul_Museum_of_Craft_Art.jpg"),
//   only looked at. Its camera was solved against the plan to about half a pixel. All
//   widths, heights and window rows of the three yard fronts were measured with it,
//   to about 0.2 m. Three photographs of the old school show the long gabled roof.
// - OpenStreetMap ways 1008835737, 1008835739, 196079112 and 1360081337 to
//   1360081342 (plans).
// - The architects' text in SPACE and a newspaper report (stone, old and new brick on the
//   sides and the back of hall 1, height of 19.95 m).
// Estimates, not seen: every side away from the yard, both ends of hall 3, the roofs behind
// their edges, the west end of hall 1 (cut off in the photograph) and the lit rooms.
// Left as plain lots, because no photograph could be opened: the round education building
// (texts speak of level bands of terracotta tubes in three colours), exhibition hall 2,
// the offices and the small hanok. The museum's emblem on the glass is left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,abs,min,max,round}=Math;
const GROUND=39.15;                       // the yard; all heights below count from it
const frame=(o,e)=>(s,t)=>[o[0]+e[0]*s-e[1]*t,o[1]+e[1]*s+e[0]*t];
// Hall 1: s metres along the front from the west, t metres towards the yard.
const A=frame([431.8,-1105.2],[.93985,-.3416]), LEN=80.9, DEEP=-10.85;
// Information hall: s along the glass from hall 1 to the south, t to the east.
const Q=(s,t)=>frame([503.3,-1131.2],[.3238,.94612])(s,-t);
// Hall 3: s along the yard front from the north, t to the east.
const C=(s,t)=>frame([514.1,-1113.7],[.35325,.93553])(s,-t);
const N3=1.1, S3=36.3, W3=17.6;
const H1=[A(LEN,0),A(0,0),A(0,DEEP),A(LEN,DEEP)];
const box4=(P,s,S,t,T)=>[P(s,t),P(s,T),P(S,T),P(S,t)];
const HALL=box4(Q,0,14,0,22.1), BRIDGE=box4(Q,14,26.6,0,4.5), H3=box4(C,N3,S3,0,W3);
// Brick link behind hall 1, up to the lot of exhibition hall 2.
const LINK=[[453.9,-1124.7],[457.5,-1136.6],[469.2,-1141],[465.7,-1129]];

export function place(heightAt) {
  const [x,z]=A(66,-3).map(fix), base=fix(GROUND-heightAt(x,z)), at=pts=>pts.map(p=>p.map(fix));
  return {
    id:'craft-museum',near:600,name:'서울공예박물관',english:'Seoul Museum of Craft Art',gu:'종로구',x,z,h:fix(base+19.95),r:64,
    levels3:{base},tile:'1_-3',
    parcels:[
      {index:159,was:12,h:6,tint:[110,132,130],at:[514.43,-1131.1],key:'4bfb8de97115221401ea049b2be7735235f0132e9ea2daf54d17daca3f930b7b',pts:at(box4(Q,3,11,4,18))},
      {index:163,was:12,h:8,tint:[196,194,186],at:[527.1,-1098.63],key:'d4a8ab6d48927643ad1cf1add23a9b32012649ef5c26dcedc60a54e5dadf0f55',pts:at(box4(C,8,30,5,13))},
    ],
    // No survey shows this small lot; it stood in the wall of Hall 3.
    hidden:[{index:162,key:'d61fec578cfc33a7c5d6049c9e1de3436af6f3b34d4f730afba0a84392bf79bf'}],
    neighbours:[{tile:'0_-3',parcels:[
      {index:41,was:20,h:8,tint:[202,190,160],at:[460.21,-1123.78],key:'0cafa359fe3339c28571f5fead659230977f56ad8067e6c3e5876943c94129b1',pts:at([A(68,-3),A(8,-3),A(8,-8),A(68,-8)])},
    ]}],
    bare:[['1_-3',[159,163]],['0_-3',[41]]],
    pins:[{x:fix(A(40,-5)[0]),z:fix(A(40,-5)[1]),h:16,name:'서울공예박물관',english:'Seoul Museum of Craft Art'}],
  };
}

const glyphs={
  안:[15,'31 51 62 64 55 35 24 22 31/a0 a7/a3 d3/28 2b bb'],내:[16,'11 19 79/a1 ab/d0 db/a5 d5'],동:[14,'a1 21 24 a4/64 66/06 c6/57 87 99 8b 5b 49 57'],
  I:[5,'21 2a'],N:[11,'1a 11 9a 91'],F:[10,'1a 11 91/15 75'],O:[11,'21 71 82 89 7a 2a 19 12 21'],R:[11,'1a 11 71 82 84 75 15/55 9a'],M:[13,'1a 11 56 91 9a'],A:[11,'1a 51 9a/27 77'],T:[11,'11 91/51 5a'],
};

export async function build(site) {
  const k=kit(site,[['luxt',[202,192,167]],['luxd',[176,166,143]],['sash',[212,212,208],[16,15,13]],['plaster',[206,206,202],[40,36,28]],['ceil',[150,150,147],[96,84,60]],['zinc',[96,97,98]],['zincd',[66,67,69]],
    ['pc',[184,182,173]],['pcd',[96,95,90]],['mull',[34,42,43],[6,7,7]],['black',[36,38,40]],['name',[206,212,210],[150,154,150]],['brickd',[84,76,70]],['cope',[204,203,197]],['stoneA',[150,146,134]],['stoneB',[108,106,96]],['steel',[150,152,152]]],.62,512);
  const {cell,png,strip,face,put,detail}=k, {x,z}=site, B=site.levels3.base, drawn=new Set();
  const paint=(name,...rest)=>{drawn.add(name);cell(name,...rest);};
  // A plain colour is one texel, so that neighbouring faces can share corners.
  const uv=name=>{const t=k.uv(name);return drawn.has(name)?t:t.map(()=>[0,1].map(i=>(t[0][i]+t[2][i])/2));};
  const grain=(c,i,j,a=.04)=>c.map(v=>v*(1-a/2+a*hash(i,j)));

  // Smooth noise, for the veins of the stone and the clouds of the concrete.
  const soft=(q,n,X,Y)=>{const a0=X/q,b0=Y/q,a=floor(a0),b=floor(b0),f=a0-a,g=b0-b,h=(m,o)=>hash(a+m+n*17,b+o+n*5);return (h(0,0)*(1-f)+h(1,0)*f)*(1-g)+(h(0,1)*(1-f)+h(1,1)*f)*g;};
  // Cream limestone, 12 by 4.8 m: courses of 0.6 m, slabs of 1.5 m, thin brown veins.
  paint('lux',0,0,244,100,(u,v,i,j)=>{
    const r=j/12, row=floor(r), c=floor(i/30), joint=j%12===0;
    const w=max(0,1-abs(soft(6,1,i,j+row*40)-.5)*16)*max(0,min(1,(soft(15,2,i+row*60,j)-.48)*5));
    const t=[204,195,172].map((q,n)=>q*(.975+.045*hash(c,row+5))-w*[11,15,19][n]);
    return pair(grain(t.map(q=>q*(joint?.85:1)),i,j,.03),[7,6,4]);
  });
  // Metal roof, 5.2 by 6 m, and the band under it.
  paint('roof',0,104,124,100,(u,v,i,j)=>pair(grain([98,100,102].map(c=>c*(i%10===0?.68:i%10===1?1.14:.97+.05*hash(floor(i/10),3))),i,j>>3,.03),[4,4,5]));
  paint('band',128,104,116,28,(u,v,i,j)=>pair(grain([90,91,93].map(c=>c*(i%14===0?.8:.98+.05*hash(floor(i/14),7))),i,j,.02),[4,4,5]));
  // Old and new brick, 3.2 by 2.4 m.
  paint('brick',0,208,164,124,(u,v,i,j)=>{
    const row=j>>2, a=i+(row%2)*6, c=floor(a/12), t=hash(c+3,row), joint=j%4===3||a%12===11;
    const day=t>.84?[110,86,76]:t>.62?[100,90,82]:mix([72,68,66],[92,86,80],hash(row,c+9));
    return pair(grain(joint?[104,100,94]:day,i,j,.06),[4,3,3]);
  });
  // Precast concrete, 4 by 4 m.
  paint('conc',168,208,76,76,(u,v,i,j)=>pair(grain([186,184,175].map(c=>c*(.94+.09*soft(15,4,i,j)+.02*soft(5,6,i,j))),i,j,.02),[6,6,6]));
  paint('gravel',168,288,76,44,(u,v,i,j)=>pair(grain([134,134,128],i,j,.18),[3,3,3]));
  // White window of hall 1: a broad post and a rail. rail: its place from the top.
  const sash=(n,w,h,rail,dark)=>(u,v,i,j)=>{
    const X=u*w, Y=v*h, frame=X<.08||X>w-.08||Y<.07||Y>h-.08||abs(X-w/2)<.075||abs(Y-rail*h)<.035;
    if(frame)return pair([214,214,210],[18,17,14]);
    const blind=!dark&&hash(n,3)>.35, half=Y>rail*h;
    let day=blind?mix([112,138,140],[92,118,120],v):mix([48,56,68],[30,34,40],v);
    if(half)day=day.map(c=>c*.86);
    if(X>w/2)day=day.map(c=>c*(.9+.15*hash(n,floor(Y/rail))));
    const lit=n%3===1;
    return pair(grain(day,i,j,.04),lit?mix([206,184,138],[150,128,90],v):[10,12,15]);
  };
  for(let n=0;n<4;n++)paint('win'+n,248+n*36,0,34,52,sash(n,1.36,2.08,.5));
  for(let n=0;n<3;n++)paint('low'+n,248+n*36,56,34,66,sash(n+5,1.32,2.72,.41,true));
  // Window of hall 3, 0.96 by 1.82 m.
  for(let n=0;n<5;n++)paint('pane'+n,392+n*24,0,22,42,(u,v,i,j)=>{
    const vent=n===1||n===3, X=u*.96;
    if(abs(X-.48)<.055||abs(v-.52)<.025||X<.03||X>.93||v<.025)return pair([200,201,197],[15,14,12]);
    if(vent&&v<.22)return pair(j%4<2?[150,154,154]:[60,66,70],[8,9,10]);
    return pair(grain(mix(n>2?[84,104,130]:[58,66,74],n>2?[60,78,102]:[36,42,48],v),i,j,.05),n===2||n===4?mix([204,182,138],[142,122,86],v):[10,12,15]);
  });
  // Glass of the information hall: bays of 2.5 m, 12.6 m high, 14 px a metre.
  const ROWS=[0,.3,3.45,5.4,7.5,8.75,10.1,11.3,12.6];
  for(let n=0;n<4;n++)paint('bay'+n,248+n*40,126,38,180,(u,v,i,j)=>{
    const y=(1-v)*12.6, row=ROWS.findIndex((h,m)=>y>=h&&y<(ROWS[m+1]??99)), line=ROWS.some(h=>abs(y-h)<.045)||i<1;
    if(line)return pair([38,48,49],[7,8,8]);
    const day=row>=7?mix([108,142,132],[92,128,120],u)
      :row>=5?mix([48,64,76],[60,80,88],.6*hash(n,row)+.4*u):row>=3?mix([62,78,78],[78,92,88],.5*hash(n+4,row)+.5*v):row===2?[70,86,84]:mix([34,42,42],[50,58,56],hash(n,row+(i>>3)));
    const slab=row===3&&y>7.15||row===2&&y>5.1;     // edges of the floors behind the glass
    const warm=row<=1?mix([226,204,156],[170,146,104],y/3.45):row===2?[150,130,94]:row<=4?(n%2?[128,112,82]:[44,42,36]):[20,22,22];
    return pair(grain(slab?mix(day,[134,150,144],.4+.4*hash(n,row+8)):u>.62&&u<.74&&n===1&&row>2?mix(day,[142,152,140],.45):day,i,j,.04),slab?[70,62,46]:warm);
  });
  // The bridge has blue glass without a view.
  for(let n=0;n<2;n++)paint('bri'+n,410+n*40,126,38,104,(u,v,i,j)=>{
    const y=12.6-v*7.2, row=ROWS.findIndex((h,m)=>y>=h&&y<(ROWS[m+1]??99));
    if(ROWS.some(h=>abs(y-h)<.045)||i<1)return pair([38,48,49],[7,8,8]);
    return pair(grain(row>=7?mix([108,142,132],[94,130,122],u):mix([50,68,84],[66,86,98],.5*hash(n+2,row)+.3*u+.2*v),i,j,.03),row>=7?[24,28,26]:[58,58,48]);
  });
  // Entrance of hall 1, 7.65 by 6.55 m: glass fins, one rail, a pair of doors.
  paint('door',248,310,156,134,(u,v,i,j)=>{
    const X=u*7.65, y=(1-v)*6.55, q=(X-.42)/1.3, m=abs(q-round(q))*1.3, inDoor=X>2.05&&X<4.75&&y<2.65;
    if(inDoor&&(X<2.17||X>4.63||y>2.53||abs(X-3.4)<.09||y<.08))return pair([206,207,203],[40,36,28]);
    if(!inDoor&&(m<.03||abs(y-3.4)<.045))return pair([26,34,35],[8,8,8]);
    if(abs(y-1.35)<.02||abs(y-1.2)<.02)return pair([120,128,126],[180,164,130]);
    const fin=!inDoor&&q-floor(q)>.84;
    const day=fin?[78,96,94]:y>5.4&&X<3?[44,54,72]:mix([24,28,30],[42,50,50],.5*hash(floor(q),y>3.4?1:0)+.4*soft(22,8,i,j));
    return pair(grain(day,i,j,.05),fin?[150,136,100]:mix([210,186,136],[120,102,72],y/6.55));
  });
  // Dark ground floor of hall 3, 4.6 by 3 m.
  for(const [n,X0,Y0] of [['shop',410,234],['shut',0,336]])paint(n,X0,Y0,96,62,(u,v,i,j)=>{
    const X=u*4.6, line=abs(X/1.53-round(X/1.53))<.03||v<.24&&v>.2||v>.96;
    return pair(line?[92,96,96]:v<=.2?[116,120,118]:grain(mix([36,42,44],[56,60,60],hash(floor(X/1.53),2)),i,j,.1),line?[14,14,12]:v<=.2?[30,28,22]:n==='shut'?[16,17,18]:mix([190,166,122],[104,90,64],v));
  });
  paint('slat',410,300,96,40,(u,v,i,j)=>pair(i%6<3?[44,46,49]:[20,21,23],[3,3,3])); // 3.2 m

  // Walls. y counts from the yard. (l, r) run from the right as seen.
  const S=(p,q)=>{
    const s=strip(p,q), up=f=>(a,b,y,Y,...rest)=>f(a,b,y+B,Y+B,...rest);
    return {length:s.length,p:(a,y,d=0)=>s.p(a,y+B,d),surface:up(s.surface),extrusion:up(s.extrusion),cap:(l,r,y,...m)=>s.cap(l,r,y+B,...m),end:(a,y,Y,...m)=>s.end(a,y+B,Y+B,...m),raw:s};
  };
  const pic=(s,l,r,y,Y,d,name,u=0,U=1,v=0,V=1)=>put(s.raw,l,r,y+B,Y+B,d,name,u,U,v,V);
  const SIZE={lux:[12,4.8],brick:[3.2,2.4],conc:[4,4],band:[5,1.05],roof:[5.2,6],shop:[4.6,3],shut:[4.6,3],slat:[3.2,1.8]};
  // A drawing kept on one grid, so that neighbours match.
  const clad=(s,l,r,y,Y,d,name,y0=0)=>{
    const [w,h]=SIZE[name];
    for(let a=l;a<r-.01;){const u=floor(a/w+1e-6)*w,e=min(r,u+w);
      for(let b=y;b<Y-.01;){const v=y0+floor((b-y0)/h+1e-6)*h,t=min(Y,v+h); pic(s,a,e,b,t,d,name,1-(e-u)/w,1-(a-u)/w,(b-v)/h,(t-v)/h); b=t;}
      a=e;}
  };
  // Sides, head and sill of an opening between the depths d (outer) and D (inner).
  const reveal=(s,l,r,y,Y,d,D,side,head=side,sill=side)=>{
    s.end(l,y,Y,d,D,uv(side)); s.end(r,y,Y,D,d,uv(side));
    if(head)s.cap(l,r,Y,d,D,uv(head)); if(sill)s.cap(l,r,y,D,d,uv(sill));
  };
  const flat=(ring,y,name)=>k.roof(ring,y+B,uv(name).slice(0,3));
  const lay=(ring,y,name,w)=>{ // four corners, tiled
    const [a,b,c,d]=ring, L=Math.hypot(b[0]-a[0],b[1]-a[1]), M=Math.hypot(d[0]-a[0],d[1]-a[1]), n=max(1,round(L/w)), m=max(1,round(M/w));
    const at=(u,v)=>{const q=[0,1].map(i=>a[i]+(b[i]-a[i])*u+(d[i]-a[i])*v);return [q[0],y+B,q[1]];}, t=uv(name);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++)face([at(i/n,j/m),at(i/n,(j+1)/m),at((i+1)/n,(j+1)/m),at((i+1)/n,j/m)],t);
  };

  // ---- Hall 1 ----
  const west=[0,1,2,3,4,5,6,7].map(i=>1.94+3.047*i), gate=[25.85,28.95,32], east=Array.from({length:14},(_,i)=>34.49+3.047*i);
  const EAVE=11.75, RIM=12.75, RIDGE=15.15, G=[25.15,32.8], GT=7.05;
  {
    const s=S(H1[0],H1[1]), L=s.length, f=m=>L-m, END=f(76.3);      // the glass hall covers the rest
    const mids=[...west,...gate,...east].map(f).sort((a,b)=>a-b), under=mids.filter(m=>m>f(G[0])||m<f(G[1]));
    const [gl,gr]=[f(G[1]),f(G[0])];
    // Top storey: windows cut into a flat wall over the string course.
    let from=END;
    for(const [n,m] of mids.entries()){
      const l=m-.71,r=m+.71;
      clad(s,from,l,8.4,11.9,0,'lux'); clad(s,l,r,11.03,11.9,0,'lux');
      clad(s,l,r,8.4,8.88,-.09,'lux'); s.cap(l,r,8.88,-.24,-.05,uv('luxt'));
      s.end(l,8.4,11.03,0,-.24,uv('sash')); s.end(r,8.4,11.03,-.24,0,uv('luxd')); s.cap(l,r,11.03,0,-.24,uv('luxd'));
      pic(s,l,r,8.88,11.03,-.24,'win'+floor(hash(n,4)*4));
      from=r;
    }
    clad(s,from,L,8.4,11.9,0,'lux');
    // String course, broken by nothing.
    s.surface(END,L,8.16,8.42,.1,uv('luxt')); s.cap(END,L,8.42,0,.1,uv('luxt')); s.cap(END,L,8.16,.1,-.22,uv('luxd')); s.end(L,8.16,8.42,.1,-.2,uv('luxt'));
    // Two storeys below: broad piers, and a slot 0.22 m deep for each pair of windows.
    from=END;
    const slot=(m,low)=>{
      const w=low===GT?.68:.74,l=m-w,r=m+w;
      const cut=(a,b)=>{ if(b<=gl||a>=gr)clad(s,a,b,-3,8.16,0,'lux'); else {clad(s,max(a,gl),min(b,gr),GT,8.16,0,'lux'); if(a<gl)clad(s,a,gl,-3,8.16,0,'lux'); if(b>gr)clad(s,gr,b,-3,8.16,0,'lux');} };
      cut(from,l); from=r;
      s.end(l,low,8.16,0,-.22,uv('luxd')); s.end(r,low,8.16,-.22,0,uv('luxt'));
      return cut;
    };
    for(const [n,m] of mids.entries()){
      const over=!under.includes(m), low=over?GT:-3, w=over?.68:.74; slot(m,low);
      const l=m-w,r=m+w,a=m-.68,b=m+.68;
      if(over){clad(s,l,r,GT,8.16,-.22,'lux');continue;}
      clad(s,l,r,6.95,8.16,-.22,'lux'); clad(s,l,r,3.3,4.84,-.22,'lux'); clad(s,l,r,-3,.5,-.22,'lux');
      for(const [y,Y,name] of [[4.84,6.95,'win'+floor(hash(n,9)*4)],[.5,3.3,'low'+floor(hash(n,12)*3)]]){
        s.surface(l,a,y,Y,-.22,uv('luxt')); s.surface(b,r,y,Y,-.22,uv('luxt'));
        s.end(a,y,Y,-.22,-.36,uv('sash')); s.end(b,y,Y,-.36,-.22,uv('sash')); s.cap(a,b,Y,-.22,-.36,uv('luxd')); s.cap(a,b,y,-.36,-.22,uv('luxt'));
        pic(s,a,b,y,Y,-.36,name);
        s.extrusion(l,r,y-.1,y,-.22,-.16,uv('luxt'));
      }
    }
    {const a=from; clad(s,a,L,-3,8.16,0,'lux');}
    // Entrance: white sides and a slanting ceiling round the glass.
    const D=-1.15, top=6.55;
    s.end(gl,-1,GT,0,D,uv('plaster')); s.end(gr,-1,GT,D,0,uv('plaster'));
    face([s.p(gl,GT,0),s.p(gr,GT,0),s.p(gr,top,D),s.p(gl,top,D)],uv('ceil'));
    pic(s,gl,gr,0,top,D,'door');
    s.cap(gl,gr,.02,D,.5,uv('stoneA')); s.surface(gl,gr,-1,.02,.5,uv('stoneB'));
    detail(()=>{
      for(let q=0;q<6;q++){const m=gr-.42-1.3*q; if(m>gl+.1)s.extrusion(m-.03,m+.03,q===2||q===3?2.65:0,top,D,D+.09,uv('mull'));}
      const [a,b]=[gr-4.75,gr-2.05];
      for(const m of [a+.06,b-.06])s.extrusion(m-.06,m+.06,0,2.65,D,D+.12,uv('sash')); s.extrusion(a,b,2.55,2.67,D,D+.12,uv('sash'));
      for(const m of [-.12,.12])s.extrusion((a+b)/2+m-.018,(a+b)/2+m+.018,.75,2.05,D+.05,D+.1,uv('steel'));
      s.extrusion(gl,gr,3.35,3.45,D,D+.07,uv('mull'));
    });
    // Boulders cut into seats along the foot of the wall.
    detail(()=>[...west.slice(1),...east.slice(1,9)].forEach((m,n)=>{
      const [cx,cz]=A(m+.9+.5*hash(n,2),.85+.2*hash(n,3)), r=.26+.08*hash(n,5), h=.36+.12*hash(n,6), c=uv(n%3===1?'stoneB':'stoneA');
      const ring=(q,y)=>Array.from({length:7},(_,i)=>{const a=-i*Math.PI*2/7;return [cx+q*Math.cos(a),y+B,cz+q*Math.sin(a)];});
      const R=[ring(r*.8,-.1),ring(r,h*.45),ring(r*.72,h)];
      for(const w of [0,1])for(let i=0;i<7;i++){const j=(i+1)%7;face([R[w][i],R[w+1][i],R[w+1][j],R[w][j]].reverse(),c);}
      for(let i=1;i<6;i++)face([R[2][0],R[2][i],R[2][i+1]],c.slice(0,3));
    }));
  }
  // Back and ends of old and new brick.
  {
    const s=S(H1[2],H1[3]), L=s.length, mids=Array.from({length:26},(_,i)=>2.3+3.05*i).filter(m=>m<21.6||m>35.4);
    let from=0;
    const rows=[[.9,3],[4.84,6.95],[8.88,11.03]];
    for(const [n,m] of mids.entries()){
      const l=m-.68,r=m+.68; clad(s,from,l,-3,11.9,0,'brick'); from=r;
      [-3,...rows.flat(),11.9].forEach((y,i,a)=>{if(i%2===0)clad(s,l,r,y,a[i+1],0,'brick');});
      rows.forEach(([y,Y],i)=>{reveal(s,l,r,y,Y,0,-.2,'brickd','brickd','cope'); pic(s,l,r,y,Y,-.2,'win'+floor(hash(n,i+20)*4));});
    }
    clad(s,from,L,-3,11.9,0,'brick');
    for(const [p,q,vis] of [[H1[1],H1[2],1],[H1[3],H1[0],0]]){
      const e=S(p,q), W=e.length, a=vis?1.1:0;
      if(vis)clad(e,0,a,-3,11.9,0,'lux');
      clad(e,a,W,-3,12.6,0,'brick');
      if(vis)clad(e,0,a,11.9,12.6,0,'brick');
      face([e.p(0,12.6,0),e.p(W/2,RIDGE-.1,0),e.p(W,12.6,0)],uv('band').slice(0,3));
      for(const [l,r,y,Y] of [[-.25,W/2,RIM,RIDGE],[W/2,W+.25,RIDGE,RIM]]){ // edge of the roof
        face([e.p(l,y-.3,.18),e.p(l,y,.18),e.p(r,Y,.18),e.p(r,Y-.3,.18)],uv('zincd'));
        face([e.p(l,y-.3,.18),e.p(r,Y-.3,.18),e.p(r,Y-.3,0),e.p(l,y-.3,0)],uv('zincd'));
      }
    }
    // Roof with its deep metal band.
    for(const [p,q] of [[H1[0],H1[1]],[H1[2],H1[3]]]){
      const e=S(p,q), W=e.length, n=16, lo=-.18, hi=W+.18, d=DEEP/2, t=uv('roof');
      clad(e,lo+.18,W,EAVE,RIM,.25,'band',EAVE);
      e.cap(0,W,EAVE,.25,-.02,uv('zincd'));
      for(const [a,g] of [[lo,0],[hi,0]])e.end(a,EAVE,RIM,...(a===lo?[-.2,.25]:[.25,-.2]),uv('zinc'));
      for(const [a,b] of [[lo,0],[W,hi]]){e.surface(a,b,EAVE,RIM,.25,uv('zinc'));e.cap(a,b,EAVE,.25,-.2,uv('zincd'));}
      for(let i=0;i<n;i++){const a=lo+(hi-lo)*i/n,b=lo+(hi-lo)*(i+1)/n;face([e.p(a,RIM,.25),e.p(a,RIDGE,d),e.p(b,RIDGE,d),e.p(b,RIM,.25)],t);}
      detail(()=>{
        e.extrusion(0,W,RIM+.02,RIM+.09,.12,.2,uv('zincd'));     // snow rail
        for(let i=0;i<24;i++){const m=1.8+i*3.35,w=i%2?.28:.5,y=RIM+(RIDGE-RIM)*w,dd=.25+(d-.25)*w; // small vents
          face([e.p(m-.14,y,dd+.12),e.p(m,y+.2,dd+.02),e.p(m+.14,y,dd+.12)],uv('zincd').slice(0,3));}
      });
    }
    const r=S(A(LEN+.18,DEEP/2+.16),A(-.18,DEEP/2+.16)); r.extrusion(0,r.length,RIDGE-.06,RIDGE+.07,-.32,0,uv('zinc'));
    // Three thin lightning rods on the ridge.
    detail(()=>[17,46,74].forEach(m=>{const e=S(A(m+.03,DEEP/2+.03),A(m-.03,DEEP/2+.03));e.extrusion(0,.06,RIDGE,RIDGE+2.6,-.06,0,uv('steel'));}));
  }
  // Link to exhibition hall 2.
  {
    LINK.forEach((p,i)=>{ if(i===3)return; const e=S(p,LINK[i+1]); clad(e,0,e.length,-3,11.6,0,'brick'); e.extrusion(0,e.length,11.6,11.9,-.3,.05,uv('pc')); });
    lay(LINK,11.62,'gravel',5);
  }

  // ---- Information hall and bridge ----
  const TOP=12.6, LOW=5.35;
  const glaze=(s,cuts,y,Y,bridge,open)=>{
    for(let i=0;i<cuts.length-1;i++){
      const [a,b]=[cuts[i],cuts[i+1]], name=bridge?'bri'+i%2:'bay'+(i*3+floor(a))%4, span=bridge?7.2:TOP, o=bridge?TOP-7.2:0;
      pic(s,a,b,max(y,o),Y,0,name,0,1,max(0,(y-o)/span),(Y-o)/span);
      if(y<0)s.surface(a,b,-3,.02,0,uv('dark'));
    }
    detail(()=>{
      for(const c of cuts.slice(1,-1))s.extrusion(c-.03,c+.03,max(y,0),Y,0,.06,uv('mull'));
      for(const h of ROWS.filter(h=>h>max(y,.4)+.1&&h<Y-.1))s.extrusion(0,s.length,h-.03,h+.03,0,.045,uv('mull'));
    });
    s.extrusion(0,s.length,Y,Y+.09,-.1,.08,uv('mull'));
  };
  const cutsOf=(L,w)=>{const n=round(L/w);return Array.from({length:n+1},(_,i)=>L*i/n);};
  {
    // The whole west side, from the south: bridge, then the hall down to the ground.
    const s=S(Q(26.6,0),Q(0,0)), f=m=>26.6-m;
    const b=S(Q(26.6,0),Q(14,0)), h=S(Q(14,0),Q(0,0));
    glaze(b,[26.6,25,23.25,21.42,18.87,16.35,14].map(f),LOW,TOP,true);
    glaze(h,[14,11.34,8.83,6.32,3.82,1.4,0].map(m=>14-m),-3,TOP,false);
    // South side: under and beside the bridge; then east and north.
    const so=S(Q(14,22.1),Q(14,4.5)), un=S(Q(14,4.5),Q(14,0)), ea=S(Q(0,22.1),Q(14,22.1)), no=S(A(LEN,0),Q(0,22.1));
    glaze(so,cutsOf(so.length,2.5),-3,TOP,false); glaze(ea,cutsOf(14,2.5),-3,TOP,false); glaze(no,cutsOf(no.length,2.5),-3,TOP,false);
    for(const [a,c,n] of [[0,2.2,1],[2.2,4.5,2]])pic(un,a,c,0,LOW,0,'bay'+n,0,1,0,LOW/TOP);
    un.surface(0,4.5,-3,0,0,uv('dark'));
    // Bridge: back, south end, ceiling.
    const back=S(Q(14,4.5),Q(20.1,4.5)), end=S(Q(26.6,4.5),Q(26.6,0));
    glaze(back,[0,2.4,4.8,back.length],LOW,TOP,true); 
    pic(end,0,2.2,LOW,TOP,0,'bri0'); pic(end,2.2,4.5,LOW,TOP,0,'bri1'); end.extrusion(0,4.5,TOP,TOP+.09,-.1,.08,uv('mull'));
    const [a,q,c,d]=BRIDGE.map(([X,Z])=>[X,LOW+B,Z]); face([a,q,c,d],uv('soffit'));
    s.extrusion(0,12.6,LOW-.16,LOW+.03,-.2,.05,uv('mull'));
    lay(HALL,TOP+.02,'gravel',5); lay(BRIDGE,TOP+.02,'gravel',5);
    // Columns and beams under the bridge.
    const post=(m,t)=>{const e=[Q(m+.22,t),Q(m-.22,t),Q(m-.22,t+.42),Q(m+.22,t+.42)];
      e.forEach((p,i)=>{const w=S(p,e[(i+1)%4]);w.surface(0,w.length,.3,LOW,0,uv('pc'));});
      const g=[Q(m+.42,t-.2),Q(m-.42,t-.2),Q(m-.42,t+.62),Q(m+.42,t+.62)]; g.forEach((p,i)=>{const w=S(p,g[(i+1)%4]);w.surface(0,w.length,-3,.3,0,uv('dark'));}); flat(g,.3,'dark');};
    for(const m of [22.6,26.25])for(const t of [.35,3.6])post(m,t);
    for(const t of [.4,3.65]){const e=S(Q(26.05,t),Q(22.8,t));e.extrusion(0,e.length,3.65,4.2,-.32,0,uv('pc'));}
    for(const m of [22.6,26.25]){const e=S(Q(m+.16,3.6),Q(m+.16,.77));e.extrusion(0,e.length,3.65,4.2,-.32,0,uv('pc'));}
    // Name on the glass, 13.25 to 11.7 m from hall 1.
    const write=(word,left,y,size,wide)=>{let u=0;for(const ch of word){const [step,lines]=glyphs[ch];
      for(const line of lines.split('/'))for(const g of signStrips(line,.62))face(g.map(([a0,b0])=>h.p(14-left-(u+a0)*size*wide,y+(11+b0)*size,.07)),uv('name'));u+=step;}};
    write('안내동',11.68,4.3,.049,.74); write('INFORMATION',11.72,4.02,.0165,.8);
  }

  // ---- Hall 3 ----
  {
    const P0=3.03, ST=3.5, N=22, TOP3=18.3, CELLS=17.03;
    const wing=(p,q,front)=>{
      const s=S(p,q), L=s.length, m0=.72, w=(L-2*m0)/N, D=-.42;
      const shade=(pts,n)=>{const [o,,r]=uv('conc'),c=.55*hash(n,1),e=.55*hash(n,2),X=(r[0]-o[0]),Y=(r[1]-o[1]),t=[[0,0],[0,.4],[.4,.4],[.4,0]].map(([a,b])=>[o[0]+X*(c+a),o[1]+Y*(e+b)]);face(pts,t);};
      clad(s,0,m0,P0-.15,CELLS,0,'conc'); clad(s,L-m0,L,P0-.15,CELLS,0,'conc');
      // Thin piers with a groove, then the four storeys of cells.
      for(let i=0;i<=N;i++){const c=m0+i*w; s.surface(c-.09,c-.016,P0,CELLS,0,uv('pc')); s.surface(c-.016,c+.016,P0,CELLS,0,uv('pcd')); s.surface(c+.016,c+.09,P0,CELLS,0,uv('pc'));}
      for(let j=0;j<4;j++){const y=P0+j*ST;
        for(let i=0;i<N;i++){
          const l=m0+i*w+.09,r=m0+(i+1)*w-.09,c=(l+r)/2,a=c-.5,b=c+.5,o=y+(j?.05:.16),O=y+ST-.08,v=y+1.17,V=y+3.02,n=i*7+j*31+(front?0:400);
          s.surface(l,r,y-(j?.02:0),o,0,uv(j?'pcd':'pc')); s.surface(l,r,O,y+ST-.02,0,uv('pc'));
          shade([s.p(l,o),s.p(a,v,D),s.p(b,v,D),s.p(r,o)],n);
          shade([s.p(a,V,D),s.p(l,O),s.p(r,O),s.p(b,V,D)],n+1);
          shade([s.p(l,o),s.p(l,O),s.p(a,V,D),s.p(a,v,D)],n+2);
          shade([s.p(b,v,D),s.p(b,V,D),s.p(r,O),s.p(r,o)],n+3);
          pic(s,a,b,v,V,D,'pane'+floor(hash(n,8)*5));
          if(front)detail(()=>{s.surface(c-.045,c+.045,v,V,D+.06,uv('sash'));s.end(c-.045,v,V,D,D+.06,uv('sash'));s.end(c+.045,v,V,D+.06,D,uv('sash'));});
        }
      }
      // Plain band under the roof, one panel for each window.
      for(let i=0;i<N;i++){const a=i?m0+i*w:0,b=i<N-1?m0+(i+1)*w:L;clad(s,a+.014,b-.014,CELLS,TOP3,0,'conc');if(i)s.surface(a-.014,a+.014,CELLS,TOP3,0,uv('pcd'));}
      s.surface(0,.014,CELLS,TOP3,0,uv('pc')); s.surface(L-.014,L,CELLS,TOP3,0,uv('pc'));
      return s;
    };
    const yard=wing(H3[3],H3[0],true), rear=wing(H3[1],H3[2],false), L=yard.length;
    for(const [p,q] of [[H3[0],H3[1]],[H3[2],H3[3]]]){
      const s=S(p,q); clad(s,0,s.length,-7,TOP3,0,'conc');
      for(let j=0;j<5;j++)s.surface(0,s.length,P0+j*ST-.016,P0+j*ST+.016,.012,uv('pcd'));
      for(const c of [4.4,8.8,13.2])s.surface(c-.016,c+.016,-2,TOP3,.012,uv('pcd'));
    }
    for(const i of [0,1,2,3]){const s=S(H3[i],H3[(i+1)%4]); s.extrusion(-.05,s.length+.05,TOP3,TOP3+.1,-.4,.06,uv('cope')); s.surface(0,s.length,P0-.17,P0-.0,.004,uv('pc'));}
    // Open ground floor behind columns on the yard side.
    const D=-1.9;
    for(let a=.4,n=0;a<L-.5;a+=4.63,n++)clad(yard,a,min(L-.4,a+4.63),0,P0-.15,D,'sh'+(n%3===1?'op':'ut'),0); yard.surface(.4,L-.4,-4,0,D,uv('dark')); yard.cap(0,L,P0-.15,0,D,uv('soffit'));
    yard.cap(0,L,-.02,D,0,uv('grey')); yard.surface(0,L,-4,-.02,0,uv('pcd'));
    yard.end(.4,-4,P0-.15,0,D,uv('pc')); yard.end(L-.4,-4,P0-.15,D,0,uv('pc')); yard.surface(0,.4,-4,P0-.15,0,uv('pc')); yard.surface(L-.4,L,-4,P0-.15,0,uv('pc'));
    for(let i=0;i<7;i++){const c=L-(6.92-N3+4.63*i)+0; if(c>1)yard.extrusion(c-.38,c+.38,-2,P0-.15,-.75,-.03,uv('pc'));}
    // Lower street side: a base with the glazing between piers.
    clad(rear,0,L,-7,.2,0,'conc'); clad(rear,0,L,.2,P0-.15,-.25,'shut'); rear.cap(0,L,.2,-.25,0,uv('cope')); rear.cap(0,L,P0-.15,0,-.25,uv('soffit'));
    for(let i=0;i<=8;i++){const c=.4+(L-.8)*i/8;rear.extrusion(c-.4,c+.4,.2,P0-.15,-.25,0,uv('pc'));}
    // Roof, black slatted screens and a thin rail.
    lay(H3,TOP3-.35,'gravel',6);
    for(const i of [0,1,2,3]){const s=S(H3[(i+1)%4],H3[i]);s.surface(0,s.length,TOP3-.35,TOP3+.02,.38,uv('pc'));}
    for(const [a,b,t,T,Y] of [[2.1,16,1.5,9,19.95],[17.2,30,4.2,11,19.6]]){const r=box4(C,a,b,t,T);
      r.forEach((p,i)=>{const s=S(p,r[(i+1)%4]);clad(s,0,s.length,TOP3-.35,Y,0,'slat',TOP3-.35);s.surface(0,s.length,Y,Y+.05,0,uv('zincd'));}); lay(r,Y,'zincd',20);}
    detail(()=>{for(const [p,q] of [[C(S3-.5,.5),C(N3+.5,.5)]]){const s=S(p,q);s.extrusion(0,s.length,TOP3+.42,TOP3+.45,-.03,0,uv('steel'));for(let i=0;i<=8;i++){const m=.02+(s.length-.04)*i/8;s.extrusion(m-.018,m+.018,TOP3-.3,TOP3+.45,-.03,0,uv('steel'));}}});
  }

  const asset=await pack(k,png), local=pts=>pts.map(([a,b])=>[a-x,b-z]), body=(ring,h,low=-4)=>({pts:local(ring),low:low+B,h:h+B});
  const coll=[
    body([A(LEN,0),A(G[1],0),A(G[1],DEEP),A(LEN,DEEP)],RIM), body([A(G[0],0),A(0,0),A(0,DEEP),A(G[0],DEEP)],RIM), body([A(G[1],-1.15),A(G[0],-1.15),A(G[0],DEEP),A(G[1],DEEP)],RIM),
    body([A(G[1],0),A(G[0],0),A(G[0],-1.15),A(G[1],-1.15)],RIM,6.55), body([A(LEN,-3.6),A(0,-3.6),A(0,-7.2),A(LEN,-7.2)],14.3),
    body(LINK,11.9), body(HALL,TOP+.1), body(BRIDGE,TOP+.1,LOW-.16), body(H3,18.3,2.88), body(box4(C,N3,S3,1.9,W3),2.95,-8), body(box4(C,2.1,16,1.5,9),19.95,17), body(box4(C,17.2,30,4.2,11),19.6,17),
    ...[22.6,26.25].flatMap(m=>[.35,3.6].map(t=>body(box4(Q,m-.4,m+.4,t-.2,t+.6),LOW))),
  ];
  const far=[farBlock(local(H1),B+13.6,0xb4a88a),farBlock(local([A(LEN,-3.4),A(0,-3.4),A(0,-7.4),A(LEN,-7.4)]),B+15,0x6a6b6d),farBlock(local(HALL),B+12.6,0x66807e),
    farBlock(local(BRIDGE),B+12.6,0x5c7884,B+5.3),farBlock(local(H3),B+18.4,0xb5b3aa,-8),farBlock(local(box4(C,2.1,16,1.5,9)),B+19.95,0x3a3c3f)];
  return {asset,coll,far};
}
