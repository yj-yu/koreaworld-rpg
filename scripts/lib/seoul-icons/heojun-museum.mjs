// Heojun Museum in Gayang-dong, opened in March 2005: three storeys over a car park.
// Sources: OpenStreetMap way 523175495 (plan); two photographs, one from the
// crossing in the south-west (stone relief wall, glass part, roof lettering, book,
// portrait wall at the street) and one of the south-east side (glass box over the
// recessed ground floor, pond, entrance); published notes on storeys and floor area.
// Heights, panes, piers and the recess were measured in the photographs with the
// mapped plan as scale, to about half a metre.
// Estimates: north-west and north-east walls, the block that steps out beside the
// entrance, roof garden, open space under the box, lines of the relief and of the
// portrait, lit rooms. The real forecourt lies about 2 m over the street, here 1.3 m.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,cos,sin,hypot,round,PI,abs}=Math;
// a runs from the south corner along the glass side to the north-east, b into the building.
const O=[-11211.8,-124.3], V=[.7364,-.6767], N=[-.6767,-.7364];
const at=([a,b])=>[O[0]+V[0]*a+N[0]*b,O[1]+V[1]*a+N[1]*b];
const rect=(a,b,A,B)=>[[a,b],[a,B],[A,B],[A,b]];     // clockwise on a map: sides SW, NW, NE, SE
const AT=at([27,15]).map(fix);
// Levels in metres over the sea, as in the elevation grid.
const FLOOR=16.45, SOFFIT=20.5, SILL=20.95, HEAD=27.68, TOP=28.15, STREET=15.2;
const WIDE=31.85, LEN=35.2, STONE=8.7, SLIT=6.8, BACK=3.9, PANES=23;
const PARTS=[[0,0,LEN,WIDE],[LEN,-4,49.4,WIDE],[49.4,-.8,53,WIDE],[53,7,54.4,WIDE],[54.4,7,57.8,20.1]];
// Pond in front of the windows, and the portrait wall beside the gate.
const POND=[[22,-5.3],[22,BACK],[28.6,BACK],[26.6,-5.3]];
const WALL=[[-11221.4,-113.5],[-11218,-108.7]];
const PAVE={a:[12,34.9],b:[-7.5,BACK],n:12,m:6};

export function place(heightAt) {
  const [x,z]=AT, g=heightAt(x,z), Y=v=>fix(v-g);
  const grid=[];
  for(let i=0;i<=PAVE.n;i++)for(let j=0;j<=PAVE.m;j++){
    const p=at([PAVE.a[0]+(PAVE.a[1]-PAVE.a[0])*i/PAVE.n,PAVE.b[0]+(PAVE.b[1]-PAVE.b[0])*j/PAVE.m]);
    grid.push(Y(heightAt(...p)+.07));
  }
  return {
    id:'heojun-museum',near:600,name:'허준박물관',english:'Heojun Museum',gu:'강서구',x,z,h:Y(TOP+2.4),r:36,
    levels3:{zero:fix(-g),grid},
    // The forecourt climbs from the street to the entrance. The grid had it flat.
    levels:LEVELS,
    tile:'-23_-1',
    parcels:[{index:2,was:14.5,h:8,tint:[150,148,142],at:[-11189.7,-161.2],
      key:'bcb6ef98d89a27695b87681db2b6b0956cc3373e4e5db96fd7e2d0b42087589e',
      pts:rect(20,9,46,26).map(p=>at(p).map(fix))}],
    pins:[{x,z,h:13,name:'허준박물관',english:'Heojun Museum'}],
  };
}
const LEVELS=[[-11200,-130,14.8,15.5],[-11190,-130,14.5,15.3],[-11200,-140,14.6,16.1],[-11190,-140,14.4,16.35],[-11180,-140,14.3,15.9],
  [-11200,-150,14.5,16.3],[-11190,-150,14.4,16.4],[-11180,-150,14.3,16.3]];

const glyphs={
  허:[15,'21 61/03 83/34 54 65 66 57 37 26 25 34/d0 db/a5 d5'],준:[14,'21 a1/61 25/61 a5/07 c7/67 6a/29 2c bc'],
  박:[15,'11 15 65 61/13 63/b0 b6/b3 d3/28 b8 bc'],물:[14,'20 a0 a3 23 20/05 c5/65 67/18 a8 aa 1a 1c ac'],관:[15,'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb'],
};

export async function build(site) {
  const k=kit(site,[['white',[204,204,200],[16,17,18]],['letter',[226,226,222],[236,236,226]],['steel',[142,146,148]],['cut',[132,130,125]],['black',[42,43,46]],['board',[66,42,30],[30,20,13]]],.5,256);
  const {cell,uv,png,strip,face,put,box,detail}=k, {x,z}=site, G=-site.levels3.zero;
  // plain() leaves room for sixteen colours only; the rest stand in small cells.
  const flatCell=(name,i,day,night=[4,4,4])=>cell(name,400+i*16,222,14,14,()=>pair(day,night));
  flatCell('gold',0,[186,126,44],[214,150,62]); flatCell('mat',1,[96,42,36]); flatCell('brown',2,[88,56,38]); flatCell('cover',3,[176,132,112],[60,44,38]); flatCell('water',4,[56,70,72]); flatCell('relief',5,[178,175,168]);
  const Y=v=>v-G, P=([a,b],y)=>{const [u,w]=at([a,b]);return [u,Y(y),w];};

  // ---------------------------------------------------------------- textures
  // Pale granite, 3.3 by 2.25 m: three courses.
  cell('gran',0,0,90,62,(u,v,i,j)=>{
    const r=floor(j/19.4), c=floor((i+(r%2)*14)/28.7), joint=j%19.4<1||(i+(r%2)*14)%28.7<1;
    return pair([174,169,160].map(q=>q*(joint?.83:.95+.05*hash(c+3,r)+.045*hash(i,j))),[7,7,7]);
  });
  // Dark basalt of the relief, 3 by 3 m: tiles of 75 cm.
  cell('slate',92,0,92,92,(u,v,i,j)=>pair([93,93,96].map(q=>q*(i%22===0||j%22===0?1.28:.93+.08*hash(floor(i/22),floor(j/22)+5)+.05*hash(i,j))),[4,4,5]));
  // Warm grey frame round it, 1.5 by .85 m, with crossed cuts.
  cell('frame',0,64,90,52,(u,v,i,j)=>{
    const d=min(abs(u-v),abs(1-u-v)), edge=i<1||j<1;
    return pair([158,149,139].map(q=>q*(edge?.74:d<.018?.86:.95+.06*hash(i,j)+.03*hash(i>>3,j>>3))),[5,5,5]);
  });
  cell('blackstone',92,94,92,60,(u,v,i,j)=>pair([48,49,53].map(q=>q*(i%44===0||j%28===0?.6:.92+.14*hash(i,j)+.06*hash(floor(i/44),floor(j/28)))),[4,4,5]));
  // Frosted panes, 1.5 by 2.4 m, with a dark joint above.
  for(let n=0;n<4;n++)cell('g'+n,186+n*34,0,32,50,(u,v,i,j)=>{
    if(j<2)return pair([58,76,78],[8,10,10]);
    const run=.03*hash(i,n+7)+.02*hash(i>>2,(j>>3)+n), lit=n===1||n===2;
    let day=mix([152,183,175],[127,160,153],v*.8+.06*n).map(q=>q*(.97+run));
    return pair(day,lit?mix(n===1?[134,146,132]:[92,104,96],[60,72,68],v).map(q=>q*(.96+run)):[11,16,17]);
  });
  // Clear dark panes with a frosted medicine vessel.
  const inside=(n,X,H)=>{ // -1..1 across, 0..1 from the foot
    const w=abs(X);
    if(n===0)return H>.42&&H<.86&&w<.3+.16*(H-.42)/.44+(H>.8?.05:0)||H>.33&&H<=.42&&w<.2+(.42-H)*1.2||hypot(X-.3,H*1.6-.24)<.17||abs((H-.22)+(X+.1)*.3)<.03&&X>-.55&&X<.25;  // mortar and pestle
    if(n===1)return H>.3&&H<.58&&w<.52*Math.sqrt(1-((H-.44)/.17)**2*.8)||H>=.58&&H<.7&&w<.36-(H-.58)*1.5||H>=.7&&H<.76&&w<.09||H>.46&&H<.51&&w<.62;                              // pot
    if(n===2)return H>.28&&H<.74&&w<.42||H>.2&&H<=.28&&w>.34&&w<.42||H>=.74&&H<.78&&w<.48;                                                                                        // chest
    return H>.36&&H<.6&&w<.66*Math.sqrt(max(0,1-((.6-H)/.25)**2))||H>.26&&H<=.4&&w>.2&&w<.32||H>=.6&&H<.63&&w<.7;                                                                                                        // bowl
  };
  for(let n=0;n<4;n++)cell('i'+n,186+n*50,52,48,76,(u,v,i,j)=>{
    if(j<2)return pair([46,62,64],[8,10,10]);
    const X=(u-.5)*2, H=1-v, on=inside(n,X,H), rim=on&&!(inside(n,X*1.12,H)&&inside(n,X,H+.03)&&inside(n,X,H-.03));
    const day=mix([62,102,104],[44,78,80],v).map(q=>q*(.97+.05*hash(i>>1,j>>4)));
    return pair(on?rim?[146,178,174]:[120,154,151]:day,on?[70,86,82]:[16,26,27]);
  });
  // Clear windows of the ground floor, 2.3 m: two panes with a top light.
  for(let n=0;n<2;n++)cell('w'+n,324+n*46,0,44,50,(u,v,i,j)=>{
    if(i%20<2||j<2||j>43||j===13)return pair([158,160,158],[14,14,13]);
    let day=mix([52,62,64],[32,38,40],v); if(hash(floor(i/20)+n*3,j<13?1:2)>.6)day=mix(day,[96,108,110],.35);
    return pair(day,n?mix([176,154,112],[84,70,48],v):[8,11,13]);
  });
  // Doors, 4 by 3.1 m.
  cell('door',416,0,94,72,(u,v,i,j)=>{
    const e=[0,20,45,67,87].some(q=>abs(i-q)<=1); if(e||j<2||j>65||j>=17&&j<20)return pair([152,155,156],[34,33,30]);
    if([16,41,49,71].some(q=>i===q)&&j>36&&j<53)return pair([176,178,178],[90,88,80]);
    let day=mix([36,54,56],[24,34,36],v); if(j>42&&j<44||j>44&&i%5===0&&j<60)day=mix(day,[74,88,88],.5);
    return pair(day,j<17?[96,84,60]:mix([178,154,110],[92,76,50],v));
  });
  // Underside of the box, 4.5 by 3.9 m: pale panels, bluish corrugated strips, lamps.
  cell('under',386,130,86,76,(u,v,i,j)=>{
    const lamp=hypot(i-20,j-38)<2.6||hypot(i-61,j-38)<2.6;
    if(lamp)return pair([206,204,190],[255,236,190]);
    if((j>8&&j<28||j>48&&j<66)&&i%41>1)return pair([160,171,192].map(q=>q*(j%4<2?1:.86)),[34,34,32]);
    return pair([200,201,176].map(q=>q*(i%41===0||j%38===0?.84:.97+.04*hash(i>>2,j>>2))),[46,43,34]);
  });
  // Paving, 2.4 m, with small dark stones.
  cell('pave',0,118,90,90,(u,v,i,j)=>{const c=i%43, r=j%43; return pair((c>35&&r>38?[96,97,98]:[164,160,151]).map(q=>q*(c===0||r===0?.86:.95+.05*hash(floor(i/43),floor(j/43))+.04*hash(i,j))),[7,7,7]);});
  cell('green',92,156,92,60,(u,v,i,j)=>{const h=hash(i>>1,j>>1),g=hash(i>>3,(j>>3)+9);return pair(mix([66,80,46],[98,108,62],.6*h+.4*g),[4,5,3]);});
  cell('deck',186,130,92,60,(u,v,i,j)=>pair([136,132,124].map(q=>q*(i%22===0||j%14===0?.84:.94+.08*hash(floor(i/22),floor(j/14))+.03*hash(i,j))),[5,5,5]));
  // Tan tiles of the portrait, 3.24 by 2.2 m, with columns of small writing.
  cell('tan',280,130,104,76,(u,v,i,j)=>{
    const col=(i-66)/4, text=i>66&&i<92&&(i-66)%4<2&&j>8&&j<30+14*hash(floor(col),4)&&hash(floor(col),j>>1)>.28;
    return pair((text?[104,80,62]:[178,152,116]).map(q=>q*(i%14===0||j%12===0?.86:.95+.08*hash(floor(i/14),floor(j/12)))),[8,7,5]);
  });
  cell('cage',186,192,60,36,(u,v,i,j)=>pair(i%7<2||j<2||j>28?[118,120,122]:[52,54,58],[4,4,4]));

  // ------------------------------------------------------------------- tools
  const S=(p,q)=>strip(at(p),at(q));
  const tile=(s,l,r,y,Y1,d,name,w,h)=>{let q=0;for(let a=l;a<r-.02;a+=w,q++)for(let b=y;b<Y1-.02;b+=h){const c=min(r,a+w),e=min(Y1,b+h);
    put(s,a,c,Y(b),Y(e),d,typeof name==='function'?name(q):name,0,(c-a)/w,0,(e-b)/h);}};
  const flat=([a,b,A,B],y,name,w,h,down)=>{ // level rectangle
    for(let i=a;i<A-.02;i+=w)for(let j=b;j<B-.02;j+=h){const I=min(A,i+w),J=min(B,j+h), t=uv(name,0,(I-i)/w,(J-j)/h,0);
      const q=[[i,j],[i,J],[I,J],[I,j]].map(p=>P(p,y)); // clockwise on the map
      down?face(q,t):face([...q].reverse(),[...t].reverse());}
  };
  const solid=([a,b,A,B],y,Y1,name,{w=3.3,h=2.25,top=name,under}={})=>{
    const r=rect(a,b,A,B);
    r.forEach((p,i)=>{const s=S(p,r[(i+1)%4]);w?tile(s,0,s.length,y,Y1,0,name,w,h):s.surface(0,s.length,Y(y),Y(Y1),0,uv(name));});
    flat([a,b,A,B],Y1,top,top===name&&w?w:3,top===name&&w?h:2);
    if(under)flat([a,b,A,B],y,under,99,99,true);
  };
  // Granite wall with windows that stand back. rows: [sill, head, [[from, to, picture]]].
  const wall=(s,l,r,y,Y1,rows=[])=>{
    let low=y;
    for(const [q,Q,list] of rows){
      tile(s,l,r,low,q,0,'gran',3.3,2.25); let from=l;
      for(const [m,M,name] of list){
        if(m-from>.02)tile(s,from,m,q,Q,0,'gran',3.3,2.25);
        tile(s,m,M,q,Q,-.28,name,2.3,Q-q);
        s.cap(m,M,Y(q),-.28,0,uv('cut')); s.cap(m,M,Y(Q),0,-.28,uv('cut'));
        s.end(m,Y(q),Y(Q),0,-.28,uv('cut')); s.end(M,Y(q),Y(Q),-.28,0,uv('cut'));
        from=M;
      }
      if(r-from>.02)tile(s,from,r,q,Q,0,'gran',3.3,2.25); low=Q;
    }
    if(Y1-low>.02)tile(s,l,r,low,Y1,0,'gran',3.3,2.25);
  };
  const LOW=11;
  // A drawn line on a wall: strips that share their mitred corners. on(u to the right, v up).
  const ribbon=(line,h,on,ink)=>{
    const p=line.filter((v,i)=>!i||hypot(v[0]-line[i-1][0],v[1]-line[i-1][1])>.03); if(p.length<2)return;
    const dot=uv(ink,.5,.5,.5,.5), d=p.slice(1).map((v,i)=>{const L=hypot(v[0]-p[i][0],v[1]-p[i][1]);return [(v[0]-p[i][0])/L,(v[1]-p[i][1])/L];});
    const sides=p.map((v,i)=>{const e=d[i-1]??d[i],f=d[i]??d[i-1], q=h/max(.35,1+e[0]*f[0]+e[1]*f[1]), n=[-(e[1]+f[1])*q,(e[0]+f[0])*q];
      return [on(v[0]-n[0],v[1]-n[1]),on(v[0]+n[0],v[1]+n[1])];});
    for(let i=1;i<p.length;i++)face([sides[i-1][0],sides[i][0],sides[i][1],sides[i-1][1]],dot);
  };

  // ------------------------------------------------- glass box, south-east side
  const rows=[SILL,SILL+1.04,SILL+3.48,SILL+5.85,HEAD];
  const glaze=(s,l,r,d,name)=>{for(let q=0;q<4;q++)put(s,l,r,Y(rows[q]),Y(rows[q+1]),d,name(q),0,1,0,q===0?.45:q===3?.4:1);};
  // Frosted panes: g1 and g2 glow at night, whole rooms at a time.
  const pane=(room,n,q)=>'g'+(hash(room+4,q>1?1:2)>.55?1+round(hash(n,q)):3*round(hash(n,q+4)));
  const DARK={'6,1':2,'6,2':0,'10,2':3,'13,2':1,'17,1':0,'17,2':2,'21,1':3};
  {
    const s=S([LEN,0],[0,0]), w=LEN/PANES;
    box(s,0,LEN,Y(SOFFIT),Y(SILL),-.3,.1,'white'); box(s,0,LEN,Y(HEAD),Y(TOP),-.35,.1,'white');
    for(let i=0;i<PANES;i++){
      const n=PANES-1-i;                       // counted from the street corner
      glaze(s,i*w,(i+1)*w,0,q=>DARK[n+','+q]!=null?'i'+DARK[n+','+q]:pane(floor(n/3),n,q));
      const c=min(LEN-.05,max(.05,i*w));
      box(s,c-.04,c+.04,Y(SILL),Y(HEAD),0,.1,'white');
      // White blades that stick out over the parapet, one for each mullion.
      if(i)box(s,c-.16,c+.16,Y(TOP+.12),Y(TOP+.24),-.9,.95,'white');
      detail(()=>{box(s,i*w+.76-.012,i*w+.76+.012,Y(SOFFIT),Y(SILL),.1,.105,'cut');if(i)box(s,c-.04,c+.04,Y(TOP),Y(TOP+.12),-.25,-.17,'steel');});
    }
    box(s,LEN-.12,LEN+.1,Y(SOFFIT),Y(TOP),-.35,.1,'white');
    detail(()=>{for(const y of rows.slice(1,4))box(s,0,LEN,Y(y-.03),Y(y+.01),0,.03,'steel');});
  }
  // ------------------------------------------------------- front to the street
  {
    const s=S([0,0],[0,WIDE]);
    // Glass part: four panes in a white frame.
    box(s,.1,SLIT,Y(SOFFIT),Y(SILL),-.3,.1,'white'); box(s,.1,SLIT,Y(HEAD-.1),Y(TOP),-.35,.1,'white');
    for(let i=0;i<4;i++){const l=.1+(SLIT-.1)*i/4,r=.1+(SLIT-.1)*(i+1)/4;glaze(s,l,r,0,q=>pane(q>1?1:2,i+31,q));if(i)box(s,l-.04,l+.04,Y(SILL),Y(HEAD-.1),0,.1,'white');}
    box(s,SLIT-.2,SLIT,Y(SILL),Y(HEAD-.1),-1.1,.1,'white');
    s.end(SLIT,Y(SOFFIT),Y(SILL),0,-1.1,uv('white'));
    // Narrow glass set back between glass part and stone.
    for(let i=0;i<2;i++){const l=SLIT+(STONE-SLIT)*i/2,r=l+(STONE-SLIT)/2;glaze(s,l,r,-1.1,q=>'g'+(q+i*2)%4);if(i)box(s,l-.04,l+.04,Y(SILL),Y(HEAD),-1.1,-1,'white');}
    box(s,SLIT,STONE,Y(SOFFIT),Y(SILL),-1.3,-1.05,'white'); s.cap(SLIT,STONE,Y(SOFFIT+.03),-1.1,0,uv('white')); box(s,SLIT,STONE,Y(HEAD-.45),Y(TOP-.35),-1.5,-1,'white');
    s.end(SLIT,Y(HEAD-.1),Y(TOP),0,-1.1,uv('white')); tile(S([1.1,STONE],[0,STONE]),0,1.1,SOFFIT,TOP,0,'frame',1.543,.85);
    // Stone: a frame of .85 m, and the relief 6 cm behind it.
    const F=.85, l=STONE,r=WIDE, lo=SOFFIT+F, hi=TOP-.12-F, e=-.06;
    tile(s,l,r,SOFFIT,lo,0,'frame',1.543,F); tile(s,l,r,hi,TOP-.12,0,'frame',1.543,F);
    tile(s,l,l+F,lo,hi,0,'frame',F,1.45); tile(s,r-F,r,lo,hi,0,'frame',F,1.45);
    s.cap(l+F,r-F,Y(lo),e,0,uv('cut')); s.cap(l+F,r-F,Y(hi),0,e,uv('cut'));
    s.end(l+F,Y(lo),Y(hi),0,e,uv('cut')); s.end(r-F,Y(lo),Y(hi),e,0,uv('cut'));
    tile(s,l+F,r-F,lo,hi,e,'slate',3,3);
    box(s,l-.03,r+.06,Y(TOP-.12),Y(TOP),-.4,.06,'black');

    // The relief: lines cut into the basalt, u from the left and v from the foot.
    const W=r-l-2*F, H=hi-lo;
    const line=(pts,h=.027)=>ribbon(pts.map(([a,b])=>[min(W-.05,max(.05,a)),min(H-.05,max(.05,b))]),h,(a,b)=>s.p(r-F-a,Y(lo+b),e+.012),'relief');
    const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
    let seed=0; const R=()=>hash(++seed,77);
    // Steep rocks with folds on the left.
    for(const [c,w,h] of [[1.35,1.5,4.9],[2.7,1.6,3.7],[4.1,1.5,2.9],[.5,.9,3.1]]){
      for(const m of [1,.68,.4])line(curve(8,t=>{const d=2*t-1;return [c+d*w*.5*m+.08*(R()-.5),.75+(h-.75)*(.35+.65*m)*(1-abs(d)**1.5)];}));
      for(let q=0;q<3;q++){const a=c+(q-1)*w*.2;line([[a,h*(.8-.16*abs(q-1))],[a+.08-.16*R(),h*.5],[a+.12-.24*R(),h*.28]]);}
    }
    // Moon.
    line(curve(12,t=>[4.05+.3*cos(t*2*PI),5.05+.3*sin(t*2*PI)]));
    // Trees: a pair of lines for each stem, boughs, and scalloped leaf masses.
    const tree=(c,h,w,n)=>{
      for(let m=0;m<n;m++){
        const x0=c+(m-(n-1)/2)*w*.2, bend=(R()-.5)*.7, stem=o=>curve(6,t=>[x0+o*(1.3-t*.8)+bend*sin(t*2.6),.5+(h*.62-.5)*t]);
        line(stem(-.09)); line(stem(.09));
      }
      for(let m=0;m<4+n*2;m++){
        const a=c+(R()-.5)*w, b=h*(.6+.36*R())-abs(a-c)*.22, q=.42+.34*R();
        for(let j=0;j<5;j++){const g=PI*(j/5),G2=PI*((j+1)/5), A=[a+q*cos(g),b+q*.62*sin(g)],B=[a+q*cos(G2),b+q*.62*sin(G2)], M=[(A[0]+B[0])/2+.1*cos((g+G2)/2),(A[1]+B[1])/2+.13*sin((g+G2)/2)];line([A,M,B]);}
        line([[a-q,b],[a-q*.3,b-.1],[a+q*.4,b-.03],[a+q,b]]);
        detail(()=>{line([[a-q*.4,b+.12],[a,b+.24],[a+q*.4,b+.1]],.015);line([[a-q*.1,b-.06],[a+.02,b+.12]],.015);});
      }
    };
    tree(8.3,5.1,4.2,4); tree(11.6,4.4,2.8,2); tree(18,5.5,4.2,4); tree(6,3.5,1.9,2); tree(10,3.3,2.6,2); tree(15.6,3.2,2.2,2);
    // Cloud bands with round ends in the upper right.
    for(const [a,b,w] of [[12.6,5.15,1.7],[14,4.6,1.9],[13.1,4.05,1.5],[15.2,5.35,1.3],[20.2,4.2,1]])for(const g of [0,.13]){
      line([[a-g,b+.2+g],[a+w*.4,b+.2+g]]); line(curve(5,t=>[a+w*.4+(.2+g)*sin(t*PI),b+(.2+g)*cos(t*PI)])); line([[a+w*.4,b-.2-g],[a+w,b-.2-g]]); line([[a+w,b-.2-g],[a+w+.25,b-.05]]);}
    // Hills behind, water and grass along the foot.
    line(curve(9,t=>[12.8+t*3.6,2.3+.8*sin(t*PI)+.12*sin(t*13)])); line(curve(8,t=>[14.3+t*3,1.7+.6*sin(t*PI)]));
    for(let q=0;q<24;q++){const a=R()*(W-2.4),b=.16+R()*1.25,w=1+R()*1.6;line(curve(4,t=>[a+w*t,b+.05*sin(t*6+q)]));}
    detail(()=>{for(let q=0;q<30;q++){const a=.4+R()*(W-.8),b=.2+R()*1.2;for(const d of [-.13,0,.13])line([[a,b],[a+d*.5,b+.2],[a+d*1.3,b+.34]],.014);}});

    // Lettering on the roof edge, on thin posts, and the book beside it.
    const word=(text,size,from,y,step,d,ink,back,on=s)=>[...text].forEach((c,i)=>{
      const [w,lines]=glyphs[c], L=from-(i+.5)*step+w*size/2;
      for(const [dd,name,b] of [[-.16,back,.98],[0,ink,.92]])if(name)for(const f of lines.split('/'))for(const q of signStrips(f,b))
        face(q.map(([a,h])=>on.p(L-a*size,Y(y)+(12+h)*size,d+dd)),uv(name));
    });
    const step=(SLIT-.1)/5;
    word('허준박물관',.093,SLIT,TOP+.38,step,-.1,'letter',null);
    // Backs of the letters.
    [...'허준박물관'].forEach((c,i)=>{const [w,lines]=glyphs[c],L=SLIT-(i+.5)*step+w*.093/2;
      for(const f of lines.split('/'))for(const q of signStrips(f,.92))face(q.map(([a,h])=>s.p(L-a*.093,Y(TOP+.38)+(12+h)*.093,-.18)).reverse(),uv('steel'));
      for(const m of [-.3,.3])box(s,SLIT-(i+.5)*step+m-.025,SLIT-(i+.5)*step+m+.025,Y(TOP),Y(TOP+.6),-.18,-.13,'steel');});
    const T=-.05, bk=[7.05,8.25], y0=TOP-.05;
    box(s,...bk,Y(y0),Y(y0+1.72),-.55,T,'cover');
    box(s,bk[1]-.42,bk[1]-.12,Y(y0+.72),Y(y0+1.6),T,T+.02,'letter');
    detail(()=>{
      for(let q=0;q<4;q++)box(s,bk[1]-.32,bk[1]-.22,Y(y0+.82+q*.19),Y(y0+.93+q*.19),T+.02,T+.027,'black');
      for(let q=0;q<5;q++)box(s,bk[0],bk[0]+.22,Y(y0+.2+q*.33),Y(y0+.23+q*.33),T,T+.02,'letter');
      box(s,bk[0]+.22,bk[0]+.245,Y(y0),Y(y0+1.72),T,T+.02,'letter');
    });

    // Entrance: board with yellow letters, four doors, granite piers.
    const f=S([LEN,BACK],[13,BACK]), m=v=>LEN-v;           // m turns a into the place on this wall
    const doorTop=FLOOR+3.1;
    tile(f,m(28.8),m(27.7),FLOOR-3,SOFFIT,-.5,'gran',3.3,2.25);
    put(f,m(28.8),m(27.9),Y(FLOOR+1.6),Y(FLOOR+3.4),-.48,'w0',0,.5);
    put(f,m(33.4),m(29.4),Y(FLOOR),Y(doorTop),-.8,'door');
    f.surface(m(33.4),m(29.4),Y(FLOOR-2),Y(FLOOR),-.8,uv('cut'));
    box(f,m(33.4),m(29.4),Y(doorTop),Y(SOFFIT),-1,-.7,'board');
    word('허준박물관',.044,m(29.4)-.1,doorTop+.2,.76,-.66,'gold',null,f);
    for(const [a,A] of [[33.4,34],[28.8,29.4]])for(const [d,D] of [[-1,.45]]){
      wall(strip(...[[A,BACK-D],[a,BACK-D]].map(at)),0,A-a,FLOOR-3,SOFFIT);
      for(const [p,q] of [[[a,BACK-D],[a,BACK-d]],[[A,BACK-d],[A,BACK-D]]]){const e2=S(p,q);tile(e2,0,e2.length,FLOOR-3,SOFFIT,0,'gran',3.3,2.25);}
    }
    tile(f,0,m(34),FLOOR-3,SOFFIT,-.3,'gran',3.3,2.25);
    // Windows over the pond, eleven panes between two piers.
    const wl=S([27.7,BACK],[13,BACK]);
    wall(wl,0,14.7,LOW,SOFFIT,[[FLOOR+.75,FLOOR+3.15,[[1.1,13.6,n=>'w'+(n===2||n===3?1:0)]]]]);
    for(const [a,A] of [[26.6,27.7],[13,14.1]])solid([a,BACK-.35,A,BACK],LOW,SOFFIT,'gran');
    f.end(m(27.7),Y(FLOOR-3),Y(SOFFIT),-.5,0,uv('cut'));
    // Red mat.
    solid([29.2,BACK-2,33.6,BACK-.5],FLOOR-.4,FLOOR+.11,'mat',{w:0,top:'mat'});
  }
  // ---------------------------------------------- the rest of the ground floor
  wall(S([13,BACK],[13,25]),0,25-BACK,LOW,SOFFIT,[[17,19.4,[[3,7.6,n=>'w'+n%2],[10,14.6,()=>'w0']]]]);
  // Way down to the car park.
  {const s=S([13,BACK],[13,25]);box(s,16.3,21.1,Y(LOW),Y(17.6),0,.12,'cut');put(s,16.6,20.8,Y(14.3),Y(17.3),.13,'cage');}
  tile(S([13,25],[5,25]),0,8,LOW,SOFFIT,0,'blackstone',3,2); tile(S([5,25],[5,WIDE-.4]),0,WIDE-25.4,LOW,SOFFIT,0,'blackstone',3,2);
  // Round columns under the front.
  const column=([a,b],r)=>{const n=14,c=Array.from({length:n},(_,i)=>{const t=-i*2*PI/n;return [a+r*cos(t),b+r*sin(t)];});
    const run=at(c[0]),q=at(c[1]),ctr=at([a,b]), ok=(q[1]-run[1])*(run[0]-ctr[0])-(q[0]-run[0])*(run[1]-ctr[1])>0, C=ok?c:[...c].reverse();
    C.forEach((p,i)=>{const s=S(p,C[(i+1)%n]);for(const [y,Y1] of [[LOW,15.1],[15.1,17.8],[17.8,SOFFIT]])put(s,0,s.length,Y(y),Y(Y1),0,'gran',(i%4)*.08+.02,(i%4)*.08+.09,0,1);});};
  const COLS=[[3.4,3.4],[3.4,11.4],[3.4,19.6],[3.4,28]];
  COLS.forEach(c=>column(c,.6));
  // Underside.
  flat([0,0,13,WIDE],SOFFIT,'under',4.5,3.9,true); flat([13,0,LEN,BACK],SOFFIT,'under',4.5,3.9,true); flat([27.7,BACK,LEN,BACK+1],SOFFIT,'under',4.5,3.9,true);

  // ------------------------------------------------------- other outside walls
  const R2=(list)=>[[21.75,23.75,list],[25.1,27.1,list]];
  {
    // North-west, towards the wooded hill.
    const s=S([0,WIDE],[54.4,WIDE]);
    wall(s,0,54.4,SOFFIT,TOP,R2([[14,18.6,n=>'w'+n%2],[24,28.6,()=>'w0'],[34,38.6,n=>'w'+(n+1)%2],[44,48.6,()=>'w0']]));
    wall(s,5,54.4,LOW,SOFFIT,[[17.2,19.2,[[14,18.6,()=>'w0'],[34,38.6,n=>'w'+n%2]]]]);
    const n1=S([54.4,WIDE],[54.4,20.1]);wall(n1,0,n1.length,LOW,TOP,[[17.2,19.2,[[3,7.6,()=>'w0']]],...R2([[3,7.6,n=>'w'+n%2]])]);
    const n2=S([54.4,20.1],[57.8,20.1]);wall(n2,0,3.4,LOW,TOP);
    const n3=S([57.8,20.1],[57.8,7]);wall(n3,0,13.1,LOW,TOP,[[17.2,19.2,[[1.5,3.8,()=>'w0'],[9.3,11.6,()=>'w0']]],...R2([[1.5,3.8,()=>'w0'],[5.4,7.7,()=>'w1'],[9.3,11.6,()=>'w0']])]);
    const n4=S([57.8,7],[53,7]);wall(n4,0,4.8,LOW,TOP);
    const n5=S([53,7],[53,-.8]);wall(n5,0,7.8,LOW,TOP,[[17.2,19.2,[[2.7,5,()=>'w1']]],...R2([[2.7,5,()=>'w0']])]);
    const n6=S([53,-.8],[49.4,-.8]);wall(n6,0,3.6,LOW,TOP);
    const n7=S([49.4,-.8],[49.4,-4]);wall(n7,0,3.2,LOW,TOP);
    // The block that steps out beside the entrance.
    const n8=S([49.4,-4],[LEN,-4]);wall(n8,0,14.2,LOW,TOP,[[17.2,19.4,[[1.6,6.2,n=>'w'+n%2],[8,12.6,()=>'w0']]],...R2([[1.6,6.2,()=>'w0'],[8,12.6,n=>'w'+n%2]])]);
    const n9=S([LEN,-4],[LEN,BACK+.4]);wall(n9,0,3.9,LOW,TOP);wall(n9,3.9,8.3,LOW,SOFFIT);
    // White cap round the granite.
    for(const q of [s,n1,n2,n3,n4,n5,n6,n7,n8])box(q,0,q.length,Y(TOP),Y(TOP+.1),-.35,.05,'white');
    box(n9,0,4,Y(TOP),Y(TOP+.1),-.35,.05,'white');
  }
  // ----------------------------------------------------------------- the roof
  const DECK=TOP-.7;
  PARTS.forEach(p=>flat(p,DECK,'deck',4.5,3));
  {
    const back=(p,q)=>{const s=S(q,p);s.surface(0,s.length,Y(DECK),Y(TOP+.1),.35,uv('cut'));};
    const ring=[[0,0],[0,WIDE],[54.4,WIDE],[54.4,20.1],[57.8,20.1],[57.8,7],[53,7],[53,-.8],[49.4,-.8],[49.4,-4],[LEN,-4],[LEN,0]];
    ring.forEach((p,i)=>back(p,ring[(i+1)%ring.length]));
    // Beds of the herb garden, a stair house, a rail behind the front.
    for(const r of [[4,4,12,9],[15,4,24,9],[27,4,33,12],[4,13,10,21],[13,13,24,17],[13,20,24,24],[27,16,34,24],[4,25,20,28.6],[24,27.2,34,29]]){
      solid(r,DECK-.05,DECK+.42,'cut',{w:0,top:'green'});
      const [a,b,A,B]=r;solid([a+.5,b+.5,A-.5,B-.5],DECK+.4,DECK+.72+.35*hash(a,b),'green',{w:4.6,h:3});
    }
    const hut=[39,9,47,17];solid(hut,DECK,TOP+2.3,'gran',{top:'deck'});
    const d=S([39,9],[39,17]);box(d,2.6,4.6,Y(DECK),Y(DECK+2.2),0,.05,'steel');put(d,2.7,4.5,Y(DECK),Y(DECK+2.1),.06,'w0');
    solid([41,20,46,25],DECK,TOP+.9,'cage',{w:1.8,h:1.6,top:'steel'});
    detail(()=>{const s=S([1.6,9.3],[1.6,WIDE-1]);for(const y of [.55,.85,1.15])s.extrusion(0,s.length,Y(DECK+y),Y(DECK+y+.05),-.05,0,uv('steel'));for(let q=0;q<s.length;q+=2)box(s,q,q+.05,Y(DECK),Y(DECK+1.2),-.05,0,'steel');});
  }
  // ------------------------------------------------------ forecourt and street
  {
    // Paving on the ground of the elevation grid.
    const {a:[a0,a1],b:[b0,b1],n,m}=PAVE, H=(i,j)=>site.levels3.grid[i*(m+1)+j], da=(a1-a0)/n, db=(b1-b0)/m;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const c=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]], q=c.map(([p,r])=>{const [u,w]=at([a0+p*da,b0+r*db]);return [u,H(p,r),w];}), t=uv('pave',0,1,1,0);
      const o=[t[0],t[3],t[2],t[1]];
      face([q[0],q[1],q[2]],[o[0],o[1],o[2]]); face([q[0],q[2],q[3]],[o[0],o[2],o[3]]);
    }
    // Pond: granite walls .4 m thick, water .3 m under the rim.
    const rim=FLOOR+.62, inner=[[22.4,-4.9],[22.4,BACK],[28.2,BACK],[26.3,-4.9]];
    const lines=[[0,1],[2,3],[3,0]];
    for(const [i,j] of lines){
      const s=S(POND[i],POND[j]);tile(s,0,s.length,LOW,rim-.08,0,'gran',3.3,2.25);
      const b=S(inner[j],inner[i]);b.surface(0,b.length,Y(rim-.5),Y(rim),0,uv('cut'));
      face([POND[i],POND[j],inner[j],inner[i]].map(p=>P(p,rim)),uv('white'));
      s.surface(0,s.length,Y(rim-.08),Y(rim),.03,uv('white')); s.cap(0,s.length,Y(rim),0,.03,uv('white'));
    }
    face([...inner].reverse().map(p=>P(p,rim-.3)),uv('water'));
    for(const [a,b,A,B] of [[23.4,-3,25.2,-2.7],[24,-1,24.3,2.4]])solid([a,b,A,B],rim-.32,rim-.02,'steel',{w:0,top:'steel'});
    // Portrait of the physician on a dark wall beside the gate.
    const [p,q]=WALL, dx=q[0]-p[0],dz=q[1]-p[1],L=hypot(dx,dz), t=.4, c=[-dz/L*t,dx/L*t].map(v=>-v), ring=[p,q,[q[0]+c[0],q[1]+c[1]],[p[0]+c[0],p[1]+c[1]]].reverse(), top=STREET+3.4;
    ring.forEach((u,i)=>{const s=strip(u,ring[(i+1)%4]);tile(s,0,s.length,LOW,top,0,'blackstone',3,2);});
    face([...ring].reverse().map(([a,b])=>[a,Y(top),b]),uv('black'));
    const s=strip(q,p), l=(L-3.24)/2+.35, y=STREET+.72;
    box(s,l-.05,l+3.29,Y(y-.05),Y(y+2.25),0,.05,'brown'); put(s,l,l+3.24,Y(y),Y(y+2.2),.056,'tan');
    // Seated figure with a wide robe, before a low desk with an open book.
    const line=pts=>ribbon(pts.map(([a,b])=>[a/100,b/100]),.013,(a,b)=>s.p(l+3.24-a,Y(y+b),.066),'brown');
    const D=[[[50,38],[245,38]],[[50,34],[245,34]],[[62,42],[58,62],[70,80],[96,90],[106,100],[112,132],[122,148],[132,152]],[[150,152],[164,146],[176,122],[184,98],[196,72],[205,60]],[[62,42],[90,46],[130,44],[180,46],[205,60],[228,64]],
      [[132,152],[128,166],[130,184],[136,192],[148,192],[153,184],[154,166],[150,152],[141,146],[132,152]],[[126,180],[158,180]],[[131,184],[132,202],[150,202],[152,184]],[[118,183],[126,180]],[[158,180],[166,183]],
      [[133,170],[139,171]],[[145,171],[151,170]],[[142,170],[141,163],[144,163]],[[137,158],[142,160],[147,158]],[[136,156],[141,142],[147,156]],[[132,150],[142,128],[152,150]],[[142,128],[146,104],[150,90]],[[112,132],[120,112],[118,92],[104,78],[84,72]],[[176,122],[166,108],[168,92],[182,80]],
      [[104,78],[130,84],[156,82],[182,80]],[[84,72],[110,62],[140,66],[170,60],[196,72]],[[76,58],[104,52],[136,56],[168,50]],[[120,112],[134,100],[146,104]],[[166,108],[156,98],[146,104]],[[206,42],[232,70],[242,62],[218,38]],[[212,41],[236,66]],[[232,70],[236,74],[246,65],[242,62]],[[96,90],[92,76]],[[70,80],[78,66],[72,50]]];
    D.forEach(v=>line(v));
    // Three flag poles before the stone wall.
    for(const f of POLES){const n=6,r=.075,cc=Array.from({length:n},(_,i)=>[f[0]+r*cos(i*2*PI/n),f[1]+r*sin(i*2*PI/n)]);cc.forEach((u,i)=>{const s=strip(u,cc[(i+1)%n]);s.surface(0,s.length,Y(LOW),Y(STREET+8.4),0,uv('steel'));});
      face([cc[3],cc[2],cc[1],cc[0]].map(([a,b])=>[a,Y(STREET+8.4),b]),uv('steel'));face([cc[0],cc[5],cc[4],cc[3]].map(([a,b])=>[a,Y(STREET+8.4),b]),uv('steel'));}
  }

  const asset=await pack(k,png), loc=p=>p.map(at).map(([a,b])=>[fix(a-x),fix(b-z)]), abs2=p=>p.map(([a,b])=>[fix(a-x),fix(b-z)]);
  const y=v=>fix(Y(v));
  const [p,q]=WALL, tk=[(q[1]-p[1]),-(q[0]-p[0])].map(v=>v/hypot(q[0]-p[0],q[1]-p[1])*.4);
  const coll=[
    {pts:loc(rect(0,0,13,WIDE)),low:y(SOFFIT),h:y(TOP)},{pts:loc(rect(13,0,LEN,WIDE)),low:y(SOFFIT),h:y(TOP)},
    {pts:loc(rect(13,BACK,LEN,WIDE)),low:y(LOW),h:y(SOFFIT)},{pts:loc(rect(5,25,13,WIDE)),low:y(LOW),h:y(SOFFIT)},
    ...PARTS.slice(1).map(([a,b,A,B])=>({pts:loc(rect(a,b,A,B)),low:y(LOW),h:y(TOP)})),
    {pts:loc(rect(39,9,47,17)),low:y(TOP-1),h:y(TOP+2.3)},
    ...COLS.map(([a,b])=>({pts:loc(rect(a-.55,b-.55,a+.55,b+.55)),low:y(LOW),h:y(SOFFIT)})),
    {pts:loc(POND),low:y(LOW),h:y(FLOOR+.62)},
    {pts:abs2([p,q,[q[0]+tk[0],q[1]+tk[1]],[p[0]+tk[0],p[1]+tk[1]]].reverse()),low:y(LOW),h:y(STREET+3.4)},
  ];
  const far=[farBlock(loc(rect(0,0,LEN,STONE)),y(TOP),0x7f9c99),farBlock(loc(rect(0,STONE,LEN,WIDE)),y(TOP),0x67666a),farBlock(loc(rect(LEN,-4,49.4,WIDE)),y(TOP),0x9b978f),farBlock(loc(rect(49.4,0,56,WIDE-4)),y(TOP),0x9b978f)];
  return {asset,coll,far};
}
const POLES=[[-11227.4,-125],[-11226.8,-124.1],[-11226.2,-123.2]];
