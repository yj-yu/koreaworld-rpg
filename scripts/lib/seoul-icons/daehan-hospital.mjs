// Daehan Hospital in Yeongeon-dong, opened in 1908, now the medical museum
// (Historic Site 248), with the one storey annex on its east side.
// Sources: OpenStreetMap ways 614138825 and 614144854 for the outlines, two
// colour photographs on Wikimedia Commons (the south front in 2025, the clock
// tower) and one from the years after 1910, taken almost square to the front.
// On the mapped width of 45.3 m that one gives the heights, the rhythm of the
// openings and the tower, to about 0.4 m. The Encyclopedia of Korean Culture
// has the plinth, the storeys and the two doors, north and south.
// Estimates: the west and north walls, which no free photograph shows (they
// repeat the windows of the front), the depth of the porch, the roof planes
// behind the eaves, the lit rooms. The annex was altered in 1912 and 1981: only
// its outline, its single storey and the eaves of the old photograph are known.
// The discs on the parapets are left plain. Lamps and floodlights are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,cos,sin,PI,round,abs,hypot,atan2}=Math;
// u runs along the south front from the left as seen, v towards the viewer.
const P=(u,v)=>[1828.05+u,-1323.3+v], AT=[36,-6];
const W=45.3, C=W/2, BACK=-13.4, WING=7.9, VW=1.8, MID=16.2, VM=1, TV=1.3, TH=2.9, TB=TV-2*TH;
const PL=1.4, STR=5.42, TOP=9.75, EAVE=10.15, PITCH=.45, OVER=.5;
const OUT=[[W,VW],[W-WING,VW],[W-WING,0],[W-MID,0],[W-MID,VM],[MID,VM],[MID,0],[WING,0],[WING,VW],[0,VW],[0,BACK],[W,BACK]];
// The annex: a long range at the back and a broad block before it.
const AX=[[72.25,-5.6],[66.05,-5.6],[66.05,-.3],[50.75,-.3],[50.75,-5.6],[W,-5.6],[W,BACK],[72.25,BACK]], AT_=4.95;

export function place(heightAt) {
  const [x,z]=P(...AT), g=heightAt(x,z), base=fix(41.55-g), box=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]].map(p=>P(...p).map(fix));
  return {
    id:'daehan-hospital',near:400,name:'대한의원 본관',english:'Daehan Hospital',gu:'종로구',x,z,h:fix(base+25.5),r:39,
    levels3:{base},
    tile:'3_-3',
    parcels:[
      {index:93,was:16,h:8,tint:[124,82,70],at:[-21,-1],key:'d0650ea13e68a63efbeac3ded2c192f94cea0b5a7a7148b059b3e8bf19df6b5e',pts:box(4,-11,41,-2)},
      {index:100,was:12,h:4,tint:[124,82,70],at:[22,-1],key:'ff73b1a1b592e116dc1ec81c6f29b5f59d8f1f0230324e142a7e0dd788c2dfa5',pts:box(52.5,-11.5,64.5,-2)}],
    bare:[['3_-3',[93,100]]],
    pins:[{x:fix(P(C,-2)[0]),z:fix(P(C,-2)[1]),h:25,name:'대한의원 본관',english:'Daehan Hospital'}],
  };
}

// The name over the porch, as strokes on the grid of kit().
const glyphs={
  大:'14 d4/61 65 47 0b/65 88 db',
  韓:'31 33/02 62/13 53 57 17 13/15 55/09 69/37 3c/91 c1 c3/83 d3/94 c4 c7 94/99 9b/88 d8/8b db/b8 bd',
  醫:'11 61/11 16 66/41 43/23 53/43 25/43 55/81 c1 c3/81 83/84 c4 86/85 c6/08 d8/2a ba bd 2d 2a/58 5b/88 8b',
  院:'11 1d/11 41 33 45 36 16/91 92/63 65/63 d3 d5/74 c4/66 d6/86 8a 5d/a6 ac dc da',
};
// signStrips wants straight strokes where a box closes on itself.
for(const c in glyphs)glyphs[c]=glyphs[c].split('/').flatMap(l=>{const p=l.split(' ');return p.slice(1).map((q,i)=>p[i]+' '+q);}).join('/');

export async function build(site) {
  const k=kit(site,[['stone',[157,153,142]],['trim',[166,162,151]],['dim',[112,107,99]],['copper',[62,56,54]],['copper2',[78,71,68]],['black',[40,37,36]],
    ['white',[196,195,188],[26,25,23]],['white2',[170,169,162],[20,19,18]],['frame',[168,170,166],[8,8,8]],['jamb',[104,68,58]],['step',[150,146,136]],['tread',[163,159,149]],
    ['drive',[96,94,90]],['letters',[205,200,186],[60,58,53]],['plaster',[186,183,174],[72,62,46]],['vent',[34,33,33]]],.85,512);
  const {cell,uv,png,put,detail,face}=k, {x,z}=site, B=site.levels3.base;
  const m=masonry(k,P,B), {at,dir,side,area,wall,ring,sheet,flat,hip,cap,turned,line}=m;
  // Corners that fall together are dropped.
  const plane=(pts,c,way)=>{const keep=pts.map((p,i)=>{const q=pts[(i+1)%pts.length];return hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>.004;});
    if(keep.filter(Boolean).length>2)m.plane(pts.filter((_,i)=>keep[i]),typeof c==='string'?c:c.filter((_,i)=>keep[i]),way);};
  let turn=0;
  // Dressed stone with its flecks at true size on faces up to 5 m long.
  const skin=(name,w,h)=>{
    if(!['stone','trim','step'].includes(name)||w*h<.06||max(w,h)>5)return uv(name);
    if(h>w){const [a,b,c,d]=skin(name,h,w);return [b,c,d,a];}
    const a=min(1,w/2.4),b=min(1,h),p=hash(++turn,3)*(1-a),q=hash(turn,8)*(1-b);return uv((name==='trim'?name:'stone')+'+',p,p+a,q,q+b);
  };
  const box=(s,l,r,y,Y,d,D,name)=>{const e=uv(name);s.surface(l,r,B+y,B+Y,D,skin(name,r-l,Y-y));s.cap(l,r,B+Y,d,D,e);s.cap(l,r,B+y,D,d,e);s.end(l,B+y,B+Y,d,D,e);s.end(r,B+y,B+Y,D,d,e);};
  // Thin relief: only the named faces, f front, b below, t top, e both ends.
  const tab=(s,l,r,y,Y,D,name,parts='fb')=>{
    const e=uv(name); s.surface(l,r,B+y,B+Y,D,skin(name,r-l,Y-y));
    if(parts.includes('b'))s.cap(l,r,B+y,D,0,e); if(parts.includes('t'))s.cap(l,r,B+Y,0,D,e);
    if(parts.includes('e')){s.end(l,B+y,B+Y,0,D,e);s.end(r,B+y,B+Y,D,0,e);}
  };
  const quad=(u,v,U,V)=>[[U,V],[u,V],[u,v],[U,v]];
  const block=(u,v,U,V,y,Y,name,{top=name,under}={})=>{
    const c=quad(u,v,U,V);
    c.forEach((p,i)=>{const s=side(...p,...c[(i+1)%4]);s.surface(0,s.length,B+y,B+Y,0,skin(name,s.length,Y-y));});
    plane(c.map(p=>at(...p,Y)),skin(top,U-u,V-v)); if(under)plane(c.map(p=>at(...p,y)),under,[0,-1,0]);
  };

  // Red brick, 3 by 3 m: courses of 7.5 cm, headers now and then, pale joints.
  const bricks=(light,dark,joint)=>(u,v,i,j)=>{
    const row=floor(j/6)%40, shift=row%2?10:0, col=floor((i+shift)/20)%12, half=hash(col,row+90)>.72&&(i+shift)%20===10;
    const old=hash(col+(half?40:0),row), tone=old>.95?mix(dark,[70,56,52],.5):mix(light,dark,hash(col+31,row));
    return pair(j%6===5||(i+shift)%20===0||half?joint:tone.map(c=>c*(.94+.09*old+.03*hash(i,j))),[4,3,3]);
  };
  cell('brick',0,0,252,252,bricks([139,95,80],[120,82,70],[134,110,100]));
  // Dark burnt brick of the plinth with broad pale joints, 3 by 1.5 m.
  cell('base',0,254,252,124,bricks([82,62,56],[64,50,47],[121,111,103]));
  // Sashes: a large pane between narrow margins, blinds drawn behind most of them.
  for(let n=0;n<4;n++)cell('sash'+n,254+n*62,0,60,124,(u,v,i,j)=>{
    const h=i<28?i:55-i;
    if(h<4||j<4||j>114)return pair(h<2||j<2?[124,126,124]:[170,172,168],[7,8,8]);
    if(j>56&&j<62)return pair(j===61?[104,108,110]:[166,169,166],[8,9,9]);
    if(h===10||h===11||j===13||j===14||j===105||j===106)return pair([158,162,161],[7,8,8]);
    const blind=[.93,.55,.98,.3][n], fold=.95+.07*hash(i>>1,n);
    let day=mix([92,102,108],[46,52,55],v+.1*hash(i>>3,n)); if(v<blind)day=mix(day,[176,180,177].map(c=>c*fold*(j>61?.92:1)),.72);
    return pair(day,n===1?mix([206,182,132],[134,110,72],v):n===3?mix([150,128,90],[90,74,50],v):[8,9,12]);
  });
  // Dial with Roman numerals as radial strokes.
  cell('dial',254,126,100,100,(u,v,i,j)=>{
    const X=(i-47.5)/47.5, Y=(47.5-j)/47.5, r=hypot(X,Y), a=(atan2(X,Y)/(2*PI)+1)%1, h=round(a*12)%12, off=((a*12+.5)%1-.5)*PI/6*r;
    const wide=[.1,.02,.05,.08,.09,.05,.08,.1,.12,.08,.05,.08][h], stroke=r>.62&&r<.84&&abs(off)<wide&&(wide<.03||abs((off/.045+9)%1-.5)>.17);
    const hand=(t,l,w)=>{const p=X*sin(t)+Y*cos(t), q=X*cos(t)-Y*sin(t);return p>-.12&&p<l&&abs(q)<w*(1-.5*p/l);};
    const ink=stroke||r>.92&&r<.94||hand(2*PI*(10+9/60)/12,.45,.07)||hand(2*PI*9/60,.74,.05)||r<.08;
    return pair(ink?[34,33,34]:mix([206,206,200],[190,190,184],v),ink?[20,18,14]:[176,164,132]);
  });
  // Small lights of the tower and the stairs, 0.5 by 0.9 m.
  for(let n=0;n<2;n++)cell('small'+n,356+n*32,126,30,60,(u,v,i,j)=>pair(i<3||i>22||j<3||j>52?[160,162,158]:i===12||j===19||j===37?[128,132,132]:mix([88,98,104],[50,56,60],v),i<3||i>22||j<3||j>52||!n?[8,8,9]:[168,144,100]));
  // Two glazed leaves under a light, 2.2 by 2.9 m.
  cell('door',420,126,84,124,(u,v,i,j)=>{
    const h=i<40?i:79-i, bar=h<4||h>36||j<4||j>112||j>28&&j<35, low=j>84;
    return pair(bar?[74,54,46]:low?(h===8||h===32||j===88||j===108?[54,40,35]:[84,62,53]):mix([60,66,68],[34,37,39],v),bar||low?[8,6,5]:mix([214,188,138],[140,114,76],v));
  });
  const flecks=(tone,a=.09)=>(u,v,i,j)=>pair(tone.map(c=>c*(1-a+a*1.35*hash(i,j)+.05*hash(i>>3,j>>4))),[4,4,4]);
  cell('stone+',254,228,124,52,flecks([158,154,143])); cell('trim+',254,282,124,52,flecks([167,163,152]));
  // White render, a little stained below.
  cell('render',380,252,124,80,(u,v,i,j)=>pair([198,197,190].map(c=>c*(.95+.04*hash(i>>2,j>>2)-.07*max(0,v-.6)*hash(i>>1,7))),[24,23,21]));
  // Dentils under the great cornice, 1.6 by 0.2 m.
  cell('teeth',254,336,124,16,(u,v,i,j)=>pair(i%12<7&&j>1?[104,99,95]:[40,37,36],[3,3,3]));
  // Copper sheet in folded trays, 4 by 2 m.
  cell('metal',0,380,250,112,(u,v,i,j)=>{const q=floor(i/31);return pair([82,75,72].map(c=>c*(i%31<2?.6:i%31===2?1.2:(j+q%2*28)%56===0?.8:.95+.08*hash(q,floor((j+q%2*28)/56))+.03*hash(i>>2,j>>3))),[3,3,4]);});
  cell('boards',380,334,124,40,(u,v,i,j)=>pair([128,125,117].map(c=>c*(i%12===0?.75:.97+.06*hash(floor(i/12),4))),[12,11,9]));

  const BRICK=['brick',3,3,.25,.15,4/248], BASE=['base',3,1.5,.25,.15,4/248], SEAM=['metal',4,2], RENDER=['render',4.3,4];
  const front=(u0,u1,v)=>side(u1,v,u0,v);
  let seed=2; const pick=()=>'sash'+floor(hash(++seed,11)*4);
  // Window that stands back in its opening, the upper sash before the lower one.
  const sash=(s,o,transom,fine=true)=>{
    const {a,b,f,h,rise=0,d}=o, t=h-rise, mid=f+(h-f)*(transom?.38:.5), top=transom?f+(h-f)*.76:h, n=pick();
    put(s,a,b,B+f,B+top,d,n); if(transom)put(s,a,b,B+top,B+h,d,n,0,1,.02,.3);
    if(fine)detail(()=>{
      const e=uv('frame'), g=uv('white2');
      for(const [l,r,i] of [[a,a+.07,1],[b-.07,b,0]]){s.surface(l,r,B+f,B+t,d+.08,e);s.end(i?r:l,B+f,B+t,...(i?[d+.08,d]:[d,d+.08]),g);}
      const bar=(y,Y,D)=>{s.surface(a+.07,b-.07,B+y,B+Y,d+D,e);s.cap(a+.07,b-.07,B+Y,d,d+D,e);}; bar(mid-.035,mid+.035,.055); bar(f,f+.07,.11);
      if(transom){bar(top-.05,top+.05,.1);s.cap(a+.07,b-.07,B+top-.05,d+.1,d,g);}
    });
  };
  const wedge=(s,a,b,A,E,y,Y,D,name='trim')=>{ // key block, wider above
    face([s.p(a,B+y,D),s.p(A,B+Y,D),s.p(E,B+Y,D),s.p(b,B+y,D)],uv(name)); s.cap(A,E,B+Y,0,D,uv(name)); s.cap(a,b,B+y,D,0,uv('dim'));
    face([s.p(A,B+Y,0),s.p(A,B+Y,D),s.p(a,B+y,D),s.p(a,B+y,0)],uv('stone')); face([s.p(b,B+y,0),s.p(b,B+y,D),s.p(E,B+Y,D),s.p(E,B+Y,0)],uv('stone'));
  };
  // Ground floor: a flat arch in brick with a key and two shoulder stones.
  const low=(c,{w=1,h=3.95,key=.5,transom=false,fine=false}={})=>({c,w,f:PL,h,rise:.13,n:fine?4:2,q:.24,floor:'trim',draw:(s,o)=>{
    sash(s,o,transom,fine);
    if(fine)wedge(s,c-.1,c+.1,c-.17,c+.17,h+.02,h+key,.05);else face([s.p(c-.1,B+h+.02,.02),s.p(c-.17,B+h+key,.02),s.p(c+.17,B+h+key,.02),s.p(c+.1,B+h+.02,.02)],uv('trim'));
    for(const q of [-1,1]){const [l,r]=[c+q*(w/2+.01),c+q*(w/2+.3)].sort((a,b)=>a-b);tab(s,l,r,h-.32,h+.04,fine?.035:.02,'trim',fine?'fbe':'f');}
  }});
  // Upper floor: sill, two brackets and a flat hood.
  const hood=(s,l,r,y,brackets,fine)=>{
    if(fine)tab(s,l-.06,r+.06,y,y+.24,.1,'stone','fb'); tab(s,l-.2,r+.2,y+.24,y+.4,.24,'trim',fine?'fbte':'fbe');
    for(const c of brackets){tab(s,c-.11,c+.11,y-.3,y+.24,.15,'trim',fine?'fbe':'fb');if(fine)detail(()=>tab(s,c-.085,c+.085,y-.42,y-.3,.09,'stone','fbe'));}
  };
  const high=(c,fine)=>({c,w:1,f:6.5,h:8.5,q:.24,floor:'trim',draw:(s,o)=>{sash(s,o,false,fine===true); tab(s,o.a-.14,o.b+.14,6.32,6.5,.12,'trim',fine===true?'fbte':'fb'); hood(s,o.a,o.b,8.5,[o.a-.1,o.b+.1],fine===true);}});
  const flatWin=(c,w,f,h,lintel=.26)=>({c,w,f,h,q:.22,floor:'trim',draw:(s,o)=>{sash(s,o);box(s,o.a-.12,o.b+.12,h,h+lintel,0,.04,'trim');}});

  // Courses round the house. gaps are stretches in metres along a side that stay free.
  const courses=(ring_,gaps=()=>[])=>{
    const n=ring_.length, segs=ring_.map((p,i)=>side(...p,...ring_[(i+1)%n]));
    const out=ring_.map((p,i)=>{const a=ring_[(i+n-1)%n],b=ring_[(i+1)%n];return (p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0])>0?1:0;});
    const course=(y,Y,D,name,kind,parts='fbte')=>segs.forEach((s,i)=>{
      let a=-out[i]*D; const end=s.length+out[(i+1)%n]*D;
      for(const [l,r] of [...gaps(i,kind,s.length),[end,end]]){if(l-a>.03)tab(s,a,l,y,Y,D,name,parts);a=r;}
    });
    return {segs,out,course};
  };
  const mainGaps=(i,kind,L)=>{
    const tower=[MID,2*TH].map((v,j)=>j?v:C-TH-MID), g=[];
    if(i===4)g.push([tower[0],tower[0]+2*TH]);
    if((i===0||i===8)&&kind==='eave')g.push([L/2-1.95,L/2+1.95]);
    if((i===0||i===8)&&kind==='band')g.push([L/2-1.93,L/2+1.93]);
    if(i===4&&kind==='string'){g.unshift([1.1,2.6]);g.push([L-2.6,L-1.1]);}
    return g.sort((a,b)=>a[0]-b[0]);
  };
  const {segs,out,course}=courses(OUT,mainGaps);
  // Between two corners the ends of a course are closed by its neighbours.
  course(PL-.17,PL,.13,'trim',null,'fbt'); course(5.05,5.3,.04,'stone','string','fb'); course(5.3,STR,.14,'trim','string');
  course(9.02,9.2,.05,'stone','band','fb'); course(9.2,9.34,.13,'trim','band','fbte'); course(9.6,TOP,.08,'trim','eave','fb');
  course(TOP,9.93,.26,'copper','eave','fb'); course(9.93,EAVE,.5,'copper2','eave','fbt');
  const plinth=(list,ends,skip)=>list.forEach((s,i)=>{if(i===skip)return;const l=-ends[i]*.07, r=s.length+ends[(i+1)%list.length]*.07;area(s,l,r,-1.5,PL-.17,.07,BASE);s.surface(l,r,B-4,B-1.5,.07,uv('vent'));}); plinth(segs,out,-1);
  for(const i of [1,3,5,7])area(segs[i],0,segs[i].length,PL,TOP,0,BRICK);
  // Corner stones and air bricks of the plinth.
  const foot=(s,l,r)=>{const a=l<=0?-.12:l,b=r>=s.length?r+.12:r;tab(s,a,b,-.2,.55,.12,'stone','fte');tab(s,a,b-.06,.55,PL-.17,.12,'trim','fe');};
  const vent=(s,c)=>detail(()=>{tab(s,c-.42,c+.42,.5,.66,.12,'trim');s.surface(c-.3,c+.3,B+.2,B+.5,.075,uv('vent'));});

  // Between the wings and the middle: four windows a floor.
  for(const u0 of [WING,W-MID]){
    const s=front(u0,u0+MID-WING,0), L=s.length, cs=[-3,-1,1,3].map(q=>L/2+q);
    wall(s,0,L,PL,TOP,cs.flatMap(c=>[low(c,{fine:true}),high(c,true)]),BRICK,'jamb'); cs.forEach(c=>vent(s,c));
    detail(()=>{const g=u0<C?L-.2:.2; for(const c of [g,L-g]){ // rain pipes in the corners
      tab(s,c-.06,c+.06,-.1,TOP-.5,.28,'copper','fe');box(s,c-.13,c+.13,TOP-.55,TOP-.15,.05,.33,'copper');for(const y of [1.1,3.4,6.2])tab(s,c-.09,c+.09,y,y+.05,.3,'copper','ft');}});
  }
  // Wings: piers on stone blocks, twin windows, a gable between the piers.
  for(const u0 of [0,W-WING]){
    const s=front(u0,u0+WING,VW), L=WING, c=L/2, pier=2.36, hw=.41, D=.34, APEX=11.35, foot0=1.95, tilt=(APEX-10.05)/foot0;
    const pairLow=[-.66,.66].map(q=>low(c+q,{w:.95,h:4.6,key:.44,transom:true,fine:true}));
    const pairUp=[-.66,.66].map(q=>({c:c+q,w:.95,f:6.5,h:8.5,q:.24,floor:'trim',draw:sash}));
    wall(s,0,L,PL,TOP,[...pairLow,...pairUp,...[-pier,pier].map(q=>flatWin(c+q,.75,PL,3.35))],BRICK,'jamb');
    sheet(flat(s),[[c-foot0,TOP],[c-foot0,10.05],[c,APEX],[c+foot0,10.05],[c+foot0,TOP]],...BRICK);
    box(s,c-1.28,c+1.28,6.32,6.5,0,.12,'trim'); hood(s,c-1.13,c+1.13,8.5,[c-1.24,c,c+1.24],true);
    // Small round hood with its key and the stone cross pieces above.
    ring(s,c,8.9,.36,.58,0,.1,'trim',8); wedge(s,c-.07,c+.07,c-.13,c+.13,9.22,9.62,.15);
    detail(()=>{for(const q of [-.19,.19])box(s,c+q-.08,c+q+.08,9.62,10.02,0,.06,'trim');box(s,c-.38,c+.38,10.02,10.16,0,.09,'trim');box(s,c-.33,c+.33,9.6,9.68,0,.07,'trim');s.surface(c-.11,c+.11,B+9.68,B+10.02,.01,uv('jamb'));});
    vent(s,c-.66); vent(s,c+.66); foot(s,0,.75); foot(s,L-.75,L);
    // Raking stone and copper of the gable, with its small roof.
    const out=dir(0,1);
    for(const q of [-1,1]){
      const p=(t,h,d)=>s.p(c+q*t,B+APEX-t*tilt+h,d);
      for(const [lo,hi,d,name] of [[-.34,-.1,.07,'trim'],[-.1,.06,.2,'copper'],[.06,.2,.36,'copper2']]){
        plane([p(0,lo,d),p(foot0,lo,d),p(foot0,hi,d),p(0,hi,d)],name,out); plane([p(0,lo,0),p(foot0,lo,0),p(foot0,lo,d),p(0,lo,d)],name==='trim'?'stone':'black',[0,-1,0]);}
      const t=(a,b)=>uv('metal',a,a,b,b)[0], back=-4;
      plane([p(foot0,.2,.36),p(0,.2,.36),p(0,.2,back),p(foot0,.2,back)],[t(0,.8),t(0,.1),t(.95,.1),t(.95,.8)]);
      // Pier with two pale bands and a coped stone cap.
      const m0=c+q*pier, l=m0-hw, r=m0+hw;
      box(s,l-.03,r+.03,4.3,4.95,0,.2,'stone'); box(s,l-.07,r+.07,4.95,STR,0,D+.08,'trim');
      detail(()=>{box(s,l+.03,r-.03,4.38,4.86,.19,.24,'trim');});
      area(s,l,r,STR,11.45,D,BRICK); for(const [e,a,b] of [[l,0,1],[r,1,0]]){s.end(e,B+STR,B+TOP,a*D,b*D,uv('brick',0,.12,0,.99)); }
      const u=u0+L-m0, vb=VW-.42, vf=VW+D; // above the eaves the pier stands free
      for(const [a,b,A,E] of [[u-hw,vf,u-hw,vb],[u+hw,vb,u+hw,vf],[u-hw,vb,u+hw,vb]]){const t2=side(a,b,A,E);area(t2,0,t2.length,TOP,11.45,0,BRICK);}
      for(const [y,Y,e] of [[9.02,9.34,.05],[10.35,10.62,.05],[11.02,11.24,.05],[11.4,11.62,.09]])if(y<TOP)box(s,l-e,r+e,y,Y,0,D+e,'trim');else block(u-hw-e,vb-e,u+hw+e,vf+e,y,Y,'trim',{under:'dim'});
      block(u-hw,vb,u+hw,vf,11.62,11.95,'stone'); const T=quad(u-hw,vb,u+hw,vf), I=quad(u-hw+.18,vb+.18,u+hw-.18,vf-.18);
      T.forEach((g,i)=>{const h=T[(i+1)%4],a=(g[0]+h[0])/2-u,b=(g[1]+h[1])/2-(vb+vf)/2;plane([at(...g,11.95),at(...h,11.95),at(...I[(i+1)%4],12.15),at(...I[i],12.15)],'trim',dir(a,b,.6));}); plane(I.map(g=>at(...g,12.15)),'trim');
    }
    // Copper blocking course on the eaves, a pedestal with an urn over the gable.
    const u=u0+c, para=(a,b,v0,v1)=>{block(a,v0,b,v1,EAVE,10.62,'copper',{top:'copper2'});block(a-.08,v0-.08,b+.08,v1+.08,10.62,10.74,'copper2',{under:'black'});};
    para(u0+.02,u0+c-pier-hw-.02,VW-1.5,VW-.02); para(u0+c+pier+hw+.02,u0+L-.02,VW-1.5,VW-.02);
    block(u-1.5,-1.9,u+1.5,.9,10.8,11.75,'copper',{top:'copper2'}); block(u-1.68,-2.08,u+1.68,1.08,11.75,11.95,'copper2',{under:'black'}); block(u-1.1,-1.5,u+1.1,.5,11.95,12.2,'copper',{top:'copper2'});
    turned(u,-.2,[[.3,12.2],[.12,12.4],[.27,12.56],[.24,12.72],[.09,12.84],[.09,13],[.15,13.08],[.02,13.22]],'copper',7);
    const v=u0<C?u0+WING-.9:u0+.9; turned(v,-2.6,[[.2,11],[.13,11.6],[.02,13.1]],'copper',6);
  }

  // Middle: stair windows beside the tower.
  for(const q of [-1,1]){
    const u0=q<0?MID:C+TH, s=front(u0,u0+C-TH-MID,VM), L=s.length, c=q<0?L-1.75:1.75;
    const twin=(f,h,w,sill)=>({c,w:1.02,f,h,q:.2,floor:'trim',draw:(t,o)=>{
      for(const e of [-1,1]){const a=c+e*(.51-w/2);put(t,a-w/2,a+w/2,B+f,B+h,o.d,w>.4?pick():'small'+(e+1>>1));}
      const g=.51-w; t.surface(c-g,c+g,B+f,B+h,0,uv('brick',0,.05,0,.2)); for(const [e,a,b] of [[c-g,-.2,0],[c+g,0,-.2]])t.end(e,B+f,B+h,a,b,uv('jamb'));
      if(sill)box(t,c-.68,c+.68,f-.18,f,0,.11,'trim');else for(const e of [-1,1])box(t,c+e*.32-.27,c+e*.32+.27,h,h+.22,0,.04,'trim');}});
    const tall={c,w:1.02,f:3.95,h:6.85,q:.24,floor:'trim',draw:(t,o)=>{
      sash(t,o,true); box(t,o.a-.14,o.b+.14,3.78,3.95,0,.12,'trim');
      for(const e of [-1,1]){box(t,c+e*.63-.11,c+e*.63+.11,6.5,6.95,0,.14,'trim');}
      box(t,c-.78,c+.78,6.87,7.03,0,.22,'trim'); const f=(a,h,d)=>t.p(c+a,B+7.03+h,d);
      face([f(-.7,0,.08),f(0,.4,.08),f(.7,0,.08)],uv('stone').slice(0,3));
      for(const e of [-1,1]){plane([f(0,.36,.24),f(e*.82,-.02,.24),f(e*.82,.1,.24),f(0,.5,.24)],'trim',dir(0,1));plane([f(0,.5,0),f(e*.82,.1,0),f(e*.82,.1,.24),f(0,.5,.24)],'trim');plane([f(0,.36,0),f(e*.82,-.02,0),f(e*.82,-.02,.24),f(0,.36,.24)],'dim',[0,-1,0]);}
    }};
    wall(s,0,L,PL,TOP,[twin(PL,2.65,.42,false),tall,twin(8.2,8.85,.33,true)],BRICK,'jamb');
    foot(s,q<0?L-.75:0,q<0?L:.75);
    // Blocking course with a short balustrade, and a scroll against the tower.
    const a=q<0?MID:C+TH, b=q<0?C-TH:W-MID; block(a+.02,-3,b-.02,VM-.02,EAVE,10.98,'copper',{top:'metal'}); block(a-.06,-3.06,b+.06,VM+.08,10.98,11.12,'copper2',{under:'black',top:'copper2'});
    s.surface(L/2-.62,L/2+.62,B+10.4,B+10.84,-.01,uv('vent')); detail(()=>{for(let i=0;i<5;i++)turned(u0+L/2-.48+i*.24,VM+.02,[[.05,10.4],[.09,10.6],[.05,10.84]],'white',4);
      const X=e=>C+q*(TH+e), v=VM-.12, f=[[0,11.12],[0,12.1],[.35,12.05],[.62,11.75],[.9,11.42],[1.5,11.3],[1.75,11.12]];
      for(const [d,g] of [[v,1],[v-.5,-1]])for(let i=1;i+1<f.length;i++)plane([f[0],f[i],f[i+1]].map(([e,y])=>at(X(e),d,y)),'copper',dir(0,g));
      for(let i=1;i+1<f.length;i++)plane([at(X(f[i][0]),v,f[i][1]),at(X(f[i][0]),v-.5,f[i][1]),at(X(f[i+1][0]),v-.5,f[i+1][1]),at(X(f[i+1][0]),v,f[i+1][1])],'copper2',dir(q*.4,0,1));
      const disc=(R,d,name)=>{const p=i=>at(X(.36)+R*cos(i*PI/5),v+d,11.68+R*sin(i*PI/5));for(let i=1;i<9;i++)plane([p(0),p(i),p(i+1)],name,dir(0,1));}; disc(.26,.02,'copper2');disc(.16,.03,'white2');});
  }

  // Tower, 5.8 m square.
  const TU=C-TH, TW=2*TH, tower=quad(TU,TB,C+TH,TV), SH=16.85;
  {
    const s=front(TU,C+TH,TV), c=TH;
    const three={c,w:3.3,f:6.4,h:8.75,q:.3,floor:'trim',draw:(t,o)=>{
      for(const [e,w] of [[-1.24,.82],[0,.96],[1.24,.82]]){put(t,c+e-w/2,c+e+w/2,B+6.4,B+7.75,o.d,e?'sash0':'sash1',0,1,.5,1);
        t.surface(c+e-w/2,c+e+w/2,B+7.75,B+8.75,o.d+.1,uv('white')); t.cap(c+e-w/2,c+e+w/2,B+7.75,o.d+.1,o.d,uv('white2'));detail(()=>box(t,c+e-w/2,c+e+w/2,8.2,8.3,o.d+.1,o.d+.16,'white2'));}
      for(const e of [-1,1]){const a=c+e*.655; box(t,a-.175,a+.175,6.4,8.3,o.d,0,'jamb'); area(t,a-.175,a+.175,6.4,8.3,.002,BRICK); box(t,a-.22,a+.22,8.3,8.75,o.d,.1,'trim');
        const b=c+e*1.85; box(t,b-.2,b+.2,8.3,8.75,0,.1,'trim');}
    }};
    const slits={c,w:1.75,f:14,h:14.95,q:.22,floor:'trim',draw:(t,o)=>{for(const e of [-.65,0,.65]){put(t,c+e-.225,c+e+.225,B+o.f,B+o.h,o.d,'small'+(e?0:1));}
      for(const e of [-.325,.325]){box(t,c+e-.1,c+e+.1,o.f,o.h,o.d,0,'jamb');} box(t,o.a-.16,o.b+.16,o.h,o.h+.2,0,.07,'trim');box(t,o.a-.16,o.b+.16,o.f-.18,o.f,0,.1,'trim');}};
    wall(s,0,TW,STR,SH,[three,slits],BRICK,'jamb');
    for(const e of [0,TW])s.end(e,B+STR,B+SH,...(e?[0,VM-TV]:[VM-TV,0]),uv('brick',0,.1,0,.99));
    // Entablature and pediment over the three windows.
    box(s,c-2.1,c+2.1,8.75,9.08,0,.1,'stone'); detail(()=>box(s,c-2.13,c+2.13,8.98,9.06,.1,.14,'trim'));
    box(s,c-2.1,c+2.1,9.55,9.68,0,.12,'stone'); box(s,c-2.36,c+2.36,9.68,9.88,0,.34,'trim'); for(const q of [-1,1])box(s,c+q*1.92-.2,c+q*1.92+.2,9.08,9.68,0,.16,'trim');
    for(const q of [-1,1]){const p=(t,h,d)=>s.p(c+q*t,B+10.72-t*.36+h,d);
      plane([p(0,-.2,.3),p(2.3,-.2,.3),p(2.3,0,.3),p(0,0,.3)],'trim',dir(0,1));plane([p(0,0,0),p(2.3,0,0),p(2.3,0,.3),p(0,0,.3)],'stone');plane([p(0,-.2,0),p(2.3,-.2,0),p(2.3,-.2,.3),p(0,-.2,.3)],'dim',[0,-1,0]);
      box(s,c+q*1.95-.24,c+q*1.95+.24,9.95,10.62,0,.3,'trim');}
    box(s,c-2.1,c+2.1,6.2,6.4,0,.12,'trim');
    // The other three faces rise out of the roof.
    tower.forEach((p,i)=>{if(!i)return;const t=side(...p,...tower[(i+1)%4]);wall(t,0,TW,EAVE,SH,[{c,w:i===2?1.75:.5,f:14,h:14.95,q:.22,floor:'trim',draw:(t2,o)=>i===2?slits.draw(t2,o):(put(t2,o.a,o.b,B+o.f,B+o.h,o.d,'small0'),box(t2,o.a-.16,o.b+.16,o.h,o.h+.2,0,.07,'trim'),box(t2,o.a-.16,o.b+.16,o.f-.18,o.f,0,.1,'trim'))}],BRICK,'jamb');});
    // Corbels, corner shields, dentils and the great copper cornice.
    tower.forEach((p,i)=>{const t=side(...p,...tower[(i+1)%4]);
      for(const e of [0,1]){const l=e?TW-.95:-.12, r=e?TW+.12:.95; tab(t,l,r,15.6,SH,.12,'stone','fbe'); detail(()=>{const a=(l+r)/2;tab(t,a-.36,a+.36,15.95,16.7,.17,'trim','fte');wedgeDown(t,a,.36,15.68,15.95,.17);});}
      for(let j=0;j<6;j++){const a=TW/2+(j-2.5)*.62;tab(t,a-.11,a+.11,16.32,SH,.3,'trim','fbe');tab(t,a-.095,a+.095,15.9,16.32,.16,'stone','fbe');}
      for(let a=-.32;a<TW+.31;a+=1.6){const b=min(TW+.32,a+1.6);put(t,a,b,B+SH,B+17.05,.32,'teeth',0,(b-a)/1.6);} t.cap(-.32,TW+.32,B+SH,.32,0,uv('black'));
      tab(t,-.5,TW+.5,17.05,17.2,.5,'copper'); tab(t,-.78,TW+.78,17.2,17.48,.78,'copper2','fbt');
      tab(t,-.4,TW+.4,17.48,17.62,.4,'copper','f'); s2(t); for(let a=-.3;a<TW+.2;a+=1.6){const b=min(TW+.3,a+1.6);put(t,a,b,B+17.62,B+17.86,.3,'teeth',0,(b-a)/1.6);}
      box(t,TW/2-.36,TW/2+.36,17.48,18.2,.05,.52,'copper'); box(t,TW/2-.48,TW/2+.48,18.2,18.36,0,.62,'copper2');
      detail(()=>{const p2=(j,R,d)=>t.p(TW/2+R*cos(j*PI/4),B+17.88+R*sin(j*PI/4),d);for(let j=1;j<7;j++)plane([p2(0,.17,.53),p2(j,.17,.53),p2(j+1,.17,.53)],'white2',t.p(0,0,1).map((v,n)=>v-t.p(0,0,0)[n]));});
    });
    plane(tower.map(p=>at(...p,17.49)),'metal');
    for(const a of [-1,1])for(const b of [-1,1]){const u=C+a*(TH+.02), v=(TV+TB)/2+b*(TH+.02);
      block(u-.42,v-.42,u+.42,v+.42,17.48,18.35,'copper'); block(u-.54,v-.54,u+.54,v+.54,18.35,18.54,'copper2',{under:'black'}); block(u-.3,v-.3,u+.3,v+.3,18.54,18.68,'copper');
      turned(u,v,[[.14,18.68],[.27,18.86],[.1,19.12],[.16,19.24],[.09,19.34],[.01,20.05]],'copper',6);}
  }
  function s2(t){t.surface(-.4,TW+.4,B+17.86,B+18,.4,uv('copper2'));t.cap(-.4,TW+.4,B+18,.1,.4,uv('copper2'));t.surface(.1,TW-.1,B+17.49,B+18,.1,uv('copper'));t.cap(-.3,TW+.3,B+17.86,.4,.3,uv('black'));}
  function wedgeDown(t,a,w,y,Y,d){face([t.p(a-w,B+Y,d),t.p(a+w,B+Y,d),t.p(a,B+y,d)],uv('trim').slice(0,3));}

  // Clock stage: white, cut back at the corners, where a column carries the cornice.
  {
    const O=(TV+TB)/2, H=2.12, N=1.36, Q=[[N,H],[-N,H],[-N,N],[-H,N],[-H,-N],[-N,-N],[-N,-H],[N,-H],[N,-N],[H,-N],[H,N],[N,N]].map(([a,b])=>[C+a,O+b]);
    const y0=17.48, ent=20.55, spring=21.12, RI=1.36;
    Q.forEach((p,i)=>{const s=side(...p,...Q[(i+1)%12]), L=s.length;
      if(i%3!==0){put(s,0,L,B+y0,B+spring,0,'render',.1*(i%5),.1*(i%5)+.2);return;}
      const c=L/2, win={c,w:1.6,f:18.05,h:19,q:.18,floor:'white2',draw:(t,o)=>{for(const e of [-1,1]){put(t,c+min(0,e*.8)+.02*(e+1)/2,c+max(0,e*.8),B+o.f,B+o.h,o.d,'small'+(i&1),0,1,0,1);}detail(()=>{box(t,c-.05,c+.05,o.f,o.h,o.d,o.d+.08,'frame');});}};
      wall(s,0,L,y0,spring,[win],RENDER,'white2');
      // Round head of the wall and the arched copper cornice.
      const n=10, arc=(r,j)=>[c-r*cos(j*PI/n),spring+r*sin(j*PI/n)];
      for(let j=0;j<n;j++)face([[c,spring],arc(RI+.02,j),arc(RI+.02,j+1)].map(([a,y])=>s.p(a,B+y,0)),uv('white').slice(0,3));
      ring(s,c,spring,RI,RI+.17,0,.14,'copper',n); ring(s,c,spring,RI+.17,RI+.4,-.1,.42,'copper2',n);
      // Dial in a copper ring with four keys, on a scrolled foot above the hood of the window.
      const Y=20.86, r=.66, dl=(j,q)=>{const a=j*PI/8+PI/16;return [q*cos(a),q*sin(a)];};
      for(let j=1;j<15;j++)face([dl(0,r),dl(j+1,r),dl(j,r)].map(([a,b])=>s.p(c+a,B+Y+b,.07)),[dl(0,1),dl(j+1,1),dl(j,1)].map(([a,b])=>{const X=.5-a*.5,Z=.5-b*.5;return uv('dial',X,X,Z,Z)[0];}));
      ring(s,c,Y,r-.01,.98,0,.17,'copper',14,0,2*PI);
      for(const q of [-1,1])tab(s,c+q-.2,c+q+.2,Y-.09,Y+.09,.24,'copper2','fbte'); wedge(s,c-.12,c+.12,c-.24,c+.24,Y+.72,Y+1.52,.24,'copper2'); wedge(s,c-.13,c+.13,c-.1,c+.1,Y-1.05,Y-.68,.24,'copper2');
      tab(s,c-.95,c+.95,19.62,19.92,.12,'copper','fe'); tab(s,c-1.02,c+1.02,19.38,19.5,.2,'copper','fbe'); box(s,c-1.24,c+1.24,19.5,19.64,0,.38,'copper2');
      detail(()=>{for(const q of [-.85,.85])tab(s,c+q-.05,c+q+.05,18.02,19.1,.05,'white2','fe');tab(s,c-.95,c+.95,17.95,18.05,.12,'white2','ft');});
      // Barrel roof behind the arch, as far as the middle of the stage.
      const R=RI+.4; for(let j=0;j<n;j++){const [a,y]=arc(R,j),[b,g]=arc(R,j+1), w=v=>uv('metal',v,v,.1+j*.07,.1+j*.07)[0], w2=v=>uv('metal',v,v,.17+j*.07,.17+j*.07)[0];
        face([s.p(a,B+y,.0),s.p(a,B+y,-H),s.p(b,B+g,-H),s.p(b,B+g,.0)],[w(0),w(.5),w2(.5),w2(0)]);}
    });
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=C+a*1.86, v=O+b*1.86, lo=(q,e)=>q>0?[N,H+e]:[-H-e,-N], [p,q]=lo(a,0),[r,t]=lo(b,0), [p2,q2]=lo(a,.1),[r2,t2]=lo(b,.1), [p3,q3]=a>0?[N-.02,H+.42]:[-H-.42,-N+.02],[r3,t3]=b>0?[N-.02,H+.42]:[-H-.42,-N+.02];
      block(u-.26,v-.26,u+.26,v+.26,y0,18.02,'white'); turned(u,v,[[.25,18.02],[.2,18.17],[.205,18.9],[.165,20.3],[.22,20.4]],'white',9);
      block(u-.27,v-.2,u+.27,v+.2,20.4,20.47,'white2',{under:'dim'}); block(u-.24,v-.24,u+.24,v+.24,20.47,ent,'white',{under:'dim'});
      detail(()=>{for(const g of [-1,1])for(const h of [-1,1]){const X=u+g*.21; const d=j=>at(X+.1*cos(j*PI/3),v+h*.215,20.34+.1*sin(j*PI/3));for(let j=1;j<5;j++)plane([d(0),d(j),d(j+1)],'white2',dir(0,h));}});
      block(C+p,O+r,C+q,O+t,ent,20.82,'white',{under:'white2'}); block(C+p2,O+r2,C+q2,O+t2,20.82,spring,'white',{under:'dim'});
      block(C+min(p3,q3),O+min(r3,t3),C+max(p3,q3),O+max(r3,t3),spring+.16,spring+.42,'copper2',{under:'black'}); block(C+p2+(a<0?-.06:0),O+r2+(b<0?-.06:0),C+q2+(a>0?.06:0),O+t2+(b>0?.06:0),spring,spring+.16,'copper',{under:'black'});
      turned(C+a*2.15,O+b*2.15,[[.08,21.54],[.17,21.74],[.13,21.86],[.02,21.92]],'copper',5);
    }
    // Attic with sunk panels, spreading cornice, ribbed dome and the rod.
    const h=1.2, a=quad(C-h,O-h,C+h,O+h); block(C-h-.12,O-h-.12,C+h+.12,O+h+.12,22.2,22.75,'copper',{top:'copper2'});
    a.forEach((p,i)=>{const s=side(...p,...a[(i+1)%4]);s.surface(0,2*h,B+22.7,B+23.62,-.06,uv('copper'));for(const c of [.22,1.2,2.18])box(s,c-.2,c+.2,22.75,23.62,-.06,.02,'copper2');});
    block(C-1.42,O-1.42,C+1.42,O+1.42,23.6,23.74,'copper',{under:'black'}); block(C-1.68,O-1.68,C+1.68,O+1.68,23.74,23.92,'copper2',{under:'black'}); block(C-1.3,O-1.3,C+1.3,O+1.3,23.92,24.02,'copper');
    const dome=[[1.42,24],[1.54,24.28],[1.42,24.72],[1.02,25.1],[.1,25.36]]; turned(C,O,dome,'copper2',12);
    detail(()=>{for(let i=0;i<12;i++){const t=(i/12)*2*PI, n=[-sin(t)*.03,cos(t)*.03];for(let j=1;j<dome.length;j++){const [r,y]=dome[j-1],[R,Y]=dome[j],w=(q,g,s2)=>at(C+(q+.03)*cos(t)+n[0]*s2,O+(q+.03)*sin(t)+n[1]*s2,g+.02);plane([w(r,y,-1),w(R,Y,-1),w(R,Y,1),w(r,y,1)],'copper',dir(cos(t),sin(t),.4));}}});
    turned(C,O,[[.09,25.3],[.05,25.5],[.02,27.3]],'black',5);
  }

  // Carriage porch in granite: an arch in front over the steps, one on either side for the drive.
  const F=.85, PW=3.45, PV=5.5, DEEP=.62, SP=2.55, CEIL=4.7;
  {
    const none=()=>{}, arch=(c,w,q,draw=none)=>({c,w,f:F,h:SP+w/2,rise:w/2,n:9,q,floor:null,draw});
    const fronts=[[front(C-PW,C+PW,PV),3.4,true],[side(C-PW,PV,C-PW,VM),2.2,false],[side(C+PW,VM,C+PW,PV),2.2,false]];
    fronts.forEach(([s,w,main],n)=>{
      const L=s.length, c=main?L/2:n===1?L-2.15:2.15, R=w/2, far_=main?.6:.42;
      wall(s,0,L,F,5,[arch(c,w,DEEP/2)],BRICK,'stone'); s.surface(0,L,B-3,B+F,0,uv('step'));
      // Voussoirs, every other one raised, and a tall key that carries the cornice.
      for(let i=0;i<9;i++){const a=i*PI/9, b=(i+1)*PI/9; if(i===4)continue; ring(s,c,SP,R,R+(i%2?far_:far_-.1),0,i%2?.16:.08,i%2?'trim':'stone',1,a,b);
        if(i%2)for(const [t,w] of [[a,1],[b,-1]]){const g=(q,d)=>s.p(c-q*cos(t),B+SP+q*sin(t),d), e=[g(R,.08),g(R,.16),g(R+far_,.16),g(R+far_,.08)];face(w>0?e:e.reverse(),uv('stone'));}}
      wedge(s,c-R*.18,c+R*.18,c-R*.29,c+R*.29,SP+R-.04,4.95,.24); 
      // Corner piers on spreading feet.
      const ends=main?[[0,.86],[L-.86,L]]:n===1?[[0,.72]]:[[L-.72,L]];
      for(const [l,r] of ends){
        const o=l===0?-1:1, g=e=>o<0?[l-e,r]:[l,r+e];
        box(s,...g(.12),F+.75,4.55,0,.12,'stone'); box(s,...g(.22),4.55,4.8,0,.22,'trim'); box(s,...g(.3),F-.05,F+.75,0,.3,'stone'); box(s,...g(.34),F+.62,F+.78,0,.34,'trim'); box(s,...g(.36),-3,F-.05,0,.36,'step');
        detail(()=>{for(const y of [2.15,2.95,3.75])s.surface(...g(.12),B+y,B+y+.025,.123,uv('dim'));});
      }
      // Squat columns under the impost blocks.
      for(const q of [-1,1]){const l=min(c+q*R,c+q*(R+.55)), r=max(c+q*R,c+q*(R+.55)); if(l<ends[0][1]&&!main&&q<0&&n===1||r>ends[0][0]&&!main&&q>0&&n===2)continue;
        box(s,l-.06,r+.06,SP-.28,SP,-DEEP+.02,.16,'trim'); box(s,l,r,F-.05,F+.22,0,.14,'stone'); area(s,l,r,F+.2,SP-.28,.05,['stone+',2.4,1]);}
      box(s,0,L,4.8,4.98,0,.06,'stone');
    });
    for(const q of [-1,1])turned(C+q*(1.7+.2),PV-.16,[[.44,F],[.44,F+.2],[.37,F+.26],[.41,F+.85],[.37,SP-.28]],'stone+',10);
    // White inside, with the vault left flat.
    const inner=[[side(C-PW+DEEP,PV-DEEP,C+PW-DEEP,PV-DEEP),PW-DEEP,3.4],[side(C-PW+DEEP,TV,C-PW+DEEP,PV-DEEP),1.85,2.2],[side(C+PW-DEEP,PV-DEEP,C+PW-DEEP,TV),PV-TV-1.85-DEEP,2.2]];
    for(const [s,c,w] of inner)wall(s,0,s.length,F,CEIL,[arch(c,w,DEEP/2)],RENDER,'stone');
    plane(quad(C-PW+.2,VM,C+PW-.2,PV-.2).map(p=>at(...p,CEIL)),'boards',[0,-1,0]); plane(quad(C-PW,VM,C+PW,PV).map(p=>at(...p,F)),'tread');
    const door=front(C-PW+DEEP,C+PW-DEEP,TV+.02), dc=door.length/2;
    wall(door,0,door.length,F,CEIL,[{c:dc,w:2.2,f:F,h:3.75,q:.2,floor:'step',draw:(t,o)=>{put(t,o.a,o.b,B+o.f,B+o.h,o.d,'door');detail(()=>{box(t,dc-.05,dc+.05,F,3,o.d,o.d+.06,'jamb');box(t,o.a,o.b,2.98,3.1,o.d,o.d+.1,'jamb');for(const e of [-.14,.14])box(t,dc+e-.015,dc+e+.015,F+.85,F+1.25,o.d+.05,o.d+.1,'copper2');});}}],RENDER,'stone');
    detail(()=>{box(door,dc-1.35,dc-1.1,F,3.75,0,.07,'stone');box(door,dc+1.1,dc+1.35,F,3.75,0,.07,'stone');box(door,dc-1.42,dc+1.42,3.75,4.02,0,.12,'trim');
      turned(C,3.3,[[.03,3.75],[.24,3.8],[.32,3.98],[.06,4.12]],'plaster',8); turned(C,3.3,[[.02,4.1],[.02,CEIL]],'copper',4);});
    // Cornice, deck and the dark balustrade with white balusters.
    const rim=(e,y,Y,name)=>block(C-PW-e,VM-.02,C+PW+e,PV+e,y,Y,name,{under:'dim'}); rim(.12,4.98,5.1,'stone'); rim(.36,5.1,5.26,'trim'); rim(.46,5.26,5.4,'trim');
    const ped=(u,v)=>{block(u-.3,v-.3,u+.3,v+.3,5.4,6.28,'copper');block(u-.38,v-.38,u+.38,v+.38,6.28,6.42,'copper2',{under:'black'});};
    const rail=(u,v,U,V)=>{const al=U-u>V-v, e=al?[0,.12]:[.12,0];block(u-e[0],v-e[1],U+e[0],V+e[1],5.4,5.56,'copper');block(u-e[0],v-e[1],U+e[0],V+e[1],6.1,6.24,'copper2',{under:'black'});
      const n=round((al?(U-u)/.27:(V-v)/.38));for(let i=0;i<n;i++){const t=(i+.5)/n;detail(()=>turned(u+(U-u)*t,v+(V-v)*t,[[.05,5.56],[.095,5.8],[.05,6.1]],'white',4));}};
    const v=PV-.05; for(const q of [-1,1]){ped(C+q*(PW-.05),v);ped(C+q*(PW-.05),TV+.32);rail(C+q*(PW-.05),TV+.62,C+q*(PW-.05),v-.3);const [a,b]=[C+q*1.42,C+q*(PW-.35)].sort((a,b)=>a-b);rail(a,v,b,v);}
    block(C-1.42,v-.2,C+1.42,v+.2,5.4,6.3,'copper'); block(C-1.5,v-.28,C+1.5,v+.28,6.3,6.44,'copper2',{under:'black'});
    const s=front(C-1.42,C+1.42,v+.2); box(s,.3,2.54,5.56,6.18,0,.03,'copper2'); s.surface(.37,2.47,B+5.61,B+6.13,.034,uv('black'));
    // Read from the right, as in 1908.
    line(s,'院醫韓大',1.42,.5,.033,6.075,'letters',.05,glyphs,.95);
    const hump=[[-1.05,0],[-.8,.12],[-.5,.2],[-.28,.44],[0,.52],[.28,.44],[.5,.2],[.8,.12],[1.05,0]];
    for(let i=0;i+1<hump.length;i++){const [a,p]=hump[i],[b,q]=hump[i+1];for(const g of [-1,1])plane([at(C+a,v+g*.13,6.44),at(C+b,v+g*.13,6.44),at(C+b,v+g*.13,6.44+q),at(C+a,v+g*.13,6.44+p)],'copper',dir(0,g));plane([at(C+a,v-.13,6.44+p),at(C+b,v-.13,6.44+q),at(C+b,v+.13,6.44+q),at(C+a,v+.13,6.44+p)],'copper2',dir((p>q?.5:-.5),0,1));}
    turned(C,v,[[.14,6.94],[.09,7.02],[.19,7.16],[.15,7.3],[.02,7.38]],'copper',8);
    // Five steps between sloping cheeks.
    const n=5, r=F/n, run=.34, half=2.3; for(let i=1;i<n;i++)block(C-half,PV+(i-1)*run-.05,C+half,PV+i*run,i===n-1?-3:F-(i+1)*r-.02,F-i*r,'step',{top:'tread'});
    for(const q of [-1,1]){const a=C+q*half, b=C+q*(half+.55), e=PV+n*run-.1;
      plane([at(a,PV+.3,F+.2),at(b,PV+.3,F+.2),at(b,e,.32),at(a,e,.32)],'trim'); for(const [w,d] of [[a,-q],[b,q]])plane([at(w,PV,-3),at(w,PV,F+.2),at(w,PV+.3,F+.2),at(w,e,.32)],'step',dir(d,0)),plane([at(w,PV,-3),at(w,e,.32),at(w,e,-3)],'step',dir(d,0));
      block(min(a,b),PV,max(a,b),PV+.31,F-.2,F+.2,'stone'); block(min(a,b)-.02,e-.02,max(a,b)+.02,e+.5,-3,.34,'stone',{top:'trim'});
      // Drive that climbs to the side arch, with granite kerbs.
      const u=C+q*(PW+.05), w=C+q*(PW+8.2), v0=2.1, v1=4.2; plane([at(u,v0,F),at(w,v0,.02),at(w,v1,.02),at(u,v1,F)],'drive');
      for(const [c,d] of [[v0-.22,v0],[v1,v1+.22]]){plane([at(u,c,F+.14),at(w,c,.14),at(w,d,.14),at(u,d,F+.14)],'trim');for(const [g,o] of [[c,-1],[d,1]])plane([at(u,g,-2),at(w,g,-2),at(w,g,.14),at(u,g,F+.14)],'step',dir(0,o));plane([at(w,c,-2),at(w,d,-2),at(w,d,.14),at(w,c,.14)],'stone',dir(q,0));}
    }
  }

  // West end, back and the free part of the east end.
  {
    const s=side(0,VW,0,BACK), L=s.length, cs=[2.2,4.9,7.6,10.3,13]; wall(s,0,L,PL,TOP,cs.flatMap(c=>[low(c),high(c)]),BRICK,'jamb'); cs.forEach(c=>vent(s,c)); foot(s,0,.75); foot(s,L-.75,L);
    const e=side(W,BACK,W,VW); wall(e,0,L,PL,TOP,[...[2.2,4.9,7.6,10.3,13].map(c=>high(c)),...[10.3,13].map(c=>low(c))],BRICK,'jamb');
    const b=side(0,BACK,W,BACK), us=[2.6,5.3,9.05,11.05,13.05,15.05,18.1].flatMap(u=>[u,W-u]);
    const door={c:C,w:1.9,f:PL,h:4.1,q:.35,floor:'step',draw:(t,o)=>{put(t,o.a,o.b,B+o.f,B+o.h,o.d,'door');for(const q of [-1.1,1.1])box(t,C+q-.15,C+q+.15,PL,4.1,0,.12,'stone');box(t,C-1.35,C+1.35,4.1,4.42,0,.16,'stone');box(t,C-1.5,C+1.5,4.42,4.6,0,.34,'trim');}};
    wall(b,0,W,PL,TOP,[...us.flatMap(c=>[low(c),high(c)]),door,high(C)],BRICK,'jamb');
    block(C-1.6,BACK-1.5,C+1.6,BACK,-3,PL,'step',{top:'tread'}); for(let i=1;i<8;i++)block(C-1.6,BACK-1.5-i*.3,C+1.6,BACK-1.4,-3,PL-i*PL/8,'step',{top:'tread'});
  }

  // Main roof, then the short hips of the wings.
  hip(-OVER,BACK-OVER,W+OVER,OVER,EAVE,PITCH,SEAM);
  const ridge=EAVE+(OVER*2-BACK)/2*PITCH, mid=BACK/2, run=(OVER*2-BACK)/2;
  for(const u of [0,W-WING]){hip(u-OVER,-7,u+WING+OVER,VW+OVER,EAVE-.01,PITCH,SEAM);}
  detail(()=>{cap([run-OVER,mid,ridge],[W+OVER-run,mid,ridge],'copper2',.16);for(const q of [0,1]){const e=u=>q?W-u:u;for(const v of [OVER,BACK-OVER])if(v<0)cap([e(-OVER),v,EAVE],[e(run-OVER),mid,ridge],'copper2',.12);}});
  // Two ventilators on the ridge.
  for(const u of [6.9,W-6.9]){
    const h=.52, t=.38, a=quad(u-h,mid-h,u+h,mid+h), b=quad(u-t,mid-t,u+t,mid+t);
    a.forEach((p,i)=>{const j=(i+1)%4,o=[(p[0]+a[j][0])/2-u,(p[1]+a[j][1])/2-mid];plane([at(...p,ridge-.5),at(...a[j],ridge-.5),at(...b[j],14.55),at(...b[i],14.55)],'copper',dir(...o));
      const I=e=>[p[0]*(1-e)+a[j][0]*e,p[1]*(1-e)+a[j][1]*e]; detail(()=>plane([[.36,14],[.64,14],[.64,14.4],[.36,14.4]].map(([e,y])=>{const [q,r]=I(e),f=.8;return at(u+(q-u)*f,mid+(r-mid)*f,y);}),'vent',dir(...o)));});
    block(u-.52,mid-.52,u+.52,mid+.52,14.55,14.67,'copper2',{under:'black'}); turned(u,mid,[[.42,14.67],[.36,14.86],[.2,15],[.02,15.06]],'copper',8);
  }

  // Annex: one storey in the same brick under low hipped roofs.
  {
    const {segs:q,out:o2,course:c2}=courses(AX,i=>i===5?[[0,99]]:[]), rows=[[2,4.1],[1.4,3.9],[1.9,4.2,7.65,11.1,13.4],[1.4,3.9],[1.7,3.9],null,[4.5,8,11.5,15,18.5,22,25],[2.2,5.7]];
    plinth(q,o2,5); q.forEach((s,i)=>{if(!rows[i])return;
      wall(s,0,s.length,PL,AT_,rows[i].map(c=>low(c,{h:3.75,key:.42})),BRICK,'jamb');rows[i].forEach(c=>i===2&&vent(s,c));if(i===2){foot(s,0,.75);foot(s,s.length-.75,s.length);}});
    c2(PL-.17,PL,.13,'trim',null,'fbt'); c2(4.4,4.52,.09,'trim',null,'fbt'); c2(4.78,AT_,.08,'trim',null,'f'); c2(AT_,5.1,.26,'copper',null,'fb'); c2(5.1,5.3,.5,'copper2',null,'fb');
    hip(W-3,-13.9,72.75,-5.1,5.3,PITCH,SEAM); hip(50.25,-13.9,66.55,.2,5.29,PITCH,SEAM);
    const y=5.29+7.05*PITCH; detail(()=>cap([57.3,-6.85,y],[59.5,-6.85,y],'copper2',.16));
  }

  const asset=await pack(k,png), local=r=>r.map(p=>P(...p)).map(([a,b])=>[a-x,b-z]);
  const body=(a,b,c,d,h,low=-4)=>({pts:local(quad(a,b,c,d)),low:B+low,h:B+h});
  const coll=[body(0,BACK,W,0,EAVE),body(0,0,WING,VW,EAVE),body(W-WING,0,W,VW,EAVE),body(MID,0,W-MID,VM,EAVE),body(1,-11.5,W-1,-2,11.6,EAVE),body(6,-8.7,W-6,-4.7,ridge,11.6),body(MID,-3,W-MID,VM,11.1,EAVE),body(TU,TB,C+TH,TV,17.5),
    body(C-2.2,TB+.7,C+2.2,TV-.7,21.5,17.5),body(C-1.4,TB+1.5,C+1.4,TV-1.5,25,21.5),
    ...[WING/2,W-WING/2].flatMap(c=>[body(c-2.8,VW-.4,c-1.95,VW+.34,12.1,STR),body(c+1.95,VW-.4,c+2.8,VW+.34,12.1,STR)]),
    body(W,BACK,72.25,-5.6,5.3),body(50.75,-5.6,66.05,-.3,5.3),body(53,-11.5,64,-2.5,7.4,5.3),body(W,-11.5,70,-7.6,6.6,5.3),
    body(C-PW,VM,C+PW,PV,F),body(C-PW-.4,PV-DEEP,C-1.7,PV+.3,5.4),body(C+1.7,PV-DEEP,C+PW+.4,PV+.3,5.4),
    ...[-1,1].flatMap(q=>{const e=(a,b)=>[C+q*a,C+q*b].sort((a,b)=>a-b),[a,b]=e(PW-DEEP,PW);return [body(a,VM,b,2.03,5.4),body(a,4.27,b,PV-DEEP,5.4),
      ...[0,1,2,3,4].map(i=>{const [l,r]=e(PW+i*1.63,PW+(i+1)*1.63);return body(l,1.88,r,4.42,F-(i+.5)*.165);}),(([l,r])=>body(l,PV,r,PV+2,.7))(e(2.3,2.85))];}),
    body(C-PW-.4,VM,C+PW+.4,PV+.4,5.4,4.7),body(C-PW-.2,PV-.3,C+PW+.2,PV+.2,6.4,5.4),
    ...[1,2,3,4].map(i=>body(C-2.3,PV+(i-1)*.34-.1,C+2.3,PV+i*.34,F-i*F/5)),
    body(C-1.6,BACK-1.5,C+1.6,BACK,PL),...[1,2,3,4,5,6,7].map(i=>body(C-1.6,BACK-1.5-i*.3,C+1.6,BACK-1.15-i*.3,PL-i*PL/8))];
  const red=0x7a5044, dark=0x524a47, pale=0x98958e;
  const far=[farBlock(local(quad(0,BACK,W,1)),B+EAVE,red),farBlock(local(quad(3.5,-11,W-3.5,-2.4)),B+12.2,dark,B+9),farBlock(local(quad(TU,TB,C+TH,TV)),B+17.5,red),farBlock(local(quad(C-2.1,TB+.8,C+2.1,TV-.8)),B+22,pale,B+17),farBlock(local(quad(C-1.4,TB+1.5,C+1.4,TV-1.5)),B+25.1,dark,B+21.5),
    farBlock(local(quad(W,BACK,72.25,-5.6)),B+6,red),farBlock(local(quad(50.75,-6,66.05,-.3)),B+6,red)];
  return {asset,coll,far};
}
