// Sohn Kee-chung Memorial Hall in Malli-dong, the main building of the old
// Yangjeong school (1918), and the second school building behind it, today the
// Sohn Kee-chung Culture Library.
// Sources: OpenStreetMap way 223296622 (one outline round both buildings) and the
// two lots of the building map for the plans; two photographs on Wikimedia
// Commons, one along the south east front of the hall, one of the south corner of
// the library; articles of the city's news site (the library stands behind the
// hall, two floors, 771 m2). The front lies on the lower, field side: the high
// towers seen beyond it only stand south west of it. Widths follow from the mapped
// front of 40.2 m, heights from counted brick courses of 7 cm, to about 0.3 m.
// Estimates: everything right of the third window beyond the porch (mirrored),
// the ends and the back of the hall, the gable above the round window, all roofs,
// the north east and north west sides of the library with its glazed entrance,
// its lower floor, the lit rooms. The flag, the bust and the coloured sign of the
// library are left out.
// The elevation grid runs a bank through the hall; it is lowered to the path.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,abs}=Math;
// u runs along the front from its left (south west) end as seen, v towards the field.
const P=(u,v)=>[-1180+.7364*u+.6766*v,1209.2-.6766*u+.7364*v];
const S=57.8, W=40.2, D=-20.3, C=W/2;            // S is the path before the porch
const EAVE=9.35, PITCH=.36, OVER=.45;
const L0=-.6, L1=40.7, LS=-25.2, LN=-35.6, LE=8.7, LP=.42;   // library behind
const AT=[C,-19];

export function place(heightAt) {
  const [x,z]=P(...AT), g=heightAt(x,z), pin=P(C,-6), pin2=P(20,-30);
  const box=(a,b,c,d)=>[[a,d],[c,d],[c,b],[a,b]].map(p=>P(...p).map(fix));
  return {
    id:'sohn-memorial',near:400,name:'손기정기념관',english:'Sohn Kee-chung Memorial Hall',gu:'중구',x,z,h:fix(S+13.1-g),r:32,
    base:fix(S-g),
    tile:'-3_2',
    levels:[[-1180,1200,60.3,57.9],[-1190,1200,60.2,58.6],[-1190,1190,59.9,58.5],[-1190,1180,59.9,58.8],[-1200,1190,61.3,59],[-1190,1210,60.1,59],[-1190,1170,60,58.4],[-1190,1160,60.4,58.8]],
    parcels:[
      {index:56,was:4,h:4,tint:[122,80,68],at:[0,8],key:'bc8e58d004d663c0220763b3c0d76497757d24653b7315184cd76c5bda1e7bbe',pts:box(5,-16,35,-5)},
      {index:59,was:8,h:4,tint:[122,76,62],at:[0,-11],key:'a14daab2fdedb1b04aff191ae1b49bfe884c68925ad528eb6f28bc76b705e76a',pts:box(5,-33,36,-28)}],
    bare:[['-3_2',[56,59]]],
    pins:[{x:fix(pin[0]),z:fix(pin[1]),h:12,name:'손기정기념관',english:'Sohn Kee-chung Memorial Hall'},
      {x:fix(pin2[0]),z:fix(pin2[1]),h:10,name:'손기정문화도서관',english:'Sohn Kee-chung Culture Library'}],
  };
}

const glyphs={
  손:'61 25/61 a5/65 67/07 c7/28 2b bb',기:'11 71 64 2a/c0 cb',정:'11 71/41 15/43 75/84 b4/b0 b6/57 87 99 8b 5b 49 57',념:'11 15 75/b0 b6/82 b2/84 b4/38 b8 bc 3c 38',
  관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb',중:'21 a1/61 25/61 a5/07 c7/67 68/58 88 9a 8b 5b 4a 58',구:'21 a1 a5/07 c7/67 6b',립:'11 71 73 13 15 75/b0 b6/37 3b bb b7/39 b9',
  문:'21 a1 a4 24 21/06 c6/66 68/28 2b bb',화:'21 61/03 83/34 54 65 66 57 37 26 25 34/47 4a/0a 8a/b0 bb/b5 d5',도:'a1 21 26 a6/66 6a/0a ca',서:'41 17/41 77/d0 db/94 d4',
};
// signStrips wants straight strokes where a box closes on itself.
for(const c in glyphs)glyphs[c]=glyphs[c].split('/').flatMap(l=>{const p=l.split(' ');return p.slice(1).map((q,i)=>p[i]+' '+q);}).join('/');

export async function build(site) {
  const k=kit(site,[['stone',[168,154,128]],['stone2',[142,131,110]],['pale2',[166,163,155]],['shade',[118,116,111]],['jamb',[104,64,54]],['cut',[84,50,43]],
    ['flash',[86,70,62]],['gutter',[82,73,74]],['pipe',[92,78,84]],['frame',[72,76,75]],['gold',[168,132,58],[120,92,40]],['steel',[128,126,120]],
    ['band',[94,99,91]],['band2',[72,77,71]],['corten',[104,68,53]],['corten2',[76,50,41]],['white',[196,196,192],[176,172,160]],['black',[34,36,38]],
    ['red',[142,54,40]],['cement',[138,131,116]],['step',[142,139,131]]],.85,256);
  const {cell,uv,png,put,detail,face}=k, {x,z,base:B}=site;
  const m=masonry(k,P,B), {at,dir,side,plane,area,wall,sheet,flat,ring,hip,cap,block,line}=m;

  // Bricks, courses of 7.1 cm: headers and stretchers mixed, pale joints.
  const bricks=(light,dark,joint,n)=>(u,v,i,j)=>{
    const row=floor(j/6), a=(i+(row%2?5:0))%248, q=floor(a/31), r=a%31, head=r>19, seam=j%6===5||r===0||r===20||r===10&&hash(q,row+n)>.72;
    const t=hash(q+(head?40:0)+(r<10?80:0),row+n), old=hash(q+(head?9:0),row*3+n);
    return pair((seam?joint:old>.965?mix(dark,[84,72,68],.5):mix(light,dark,t)).map(c=>c*(.95+.08*hash(i,j))),[4,3,3]);
  };
  cell('brick',0,0,252,112,bricks([131,86,74],[110,69,60],[150,135,122],1));
  cell('brickL',0,112,252,112,bricks([139,82,66],[118,68,55],[134,114,101],31));
  // Row of bricks on end, 1.5 by 0.4 m.
  cell('vous',0,224,104,14,(u,v,i,j)=>pair(i%5===0?[146,126,112]:mix([134,80,67],[108,64,55],hash(floor(i/5),6)),[4,3,3]));
  // Metal window: a tall fixed light over a pair of low sliders, 1.2 by 2.1 m.
  const sash=(n,FR,split,blind)=>(u,v,i,j)=>{
    const h=i<20?i:39-i, bar=h<3||j<3||j>84||abs(j-split)<3||j>split&&(i===19||i===20||h===3||j===split+3||j===83);
    const lit=n===1, low=j>split;
    let day=mix([70,80,82],[34,39,40],v+.12*hash(i>>3,(j>>3)+n)); if(blind&&!low&&j<split-6)day=mix(day,[128,156,146],.72+.06*hash(i>>1,2));
    if(!blind&&hash(n,4)>.4&&i>9&&i<30&&j>8&&j<60)day=mix(day,[84,62,56],.22);
    return pair(bar?FR.map(c=>c*(h===2||j===2?.7:1)):day,bar?[7,7,7]:lit?mix([206,178,128],[126,102,68],v):[8,10,12]);
  };
  for(let n=0;n<4;n++)cell('win'+n,254+n*46,0,44,92,sash(n,[78,82,80],62,n===3));
  // Glazed door, 2.4 by 3 m.
  cell('door',440,0,70,92,(u,v,i,j)=>{const h=i<33?i:65-i, bar=h<2||j<16||j>85||h>30||h===15||h===16;
    return pair(bar?[40,42,43]:mix([62,70,70],[34,40,38],v+.2*hash(i>>3,j>>4)),bar?[7,7,7]:mix([214,190,142],[146,120,82],v));});
  for(let n=0;n<2;n++)cell('lib'+n,254+n*46,94,44,92,sash(n,[36,38,40],60,n===0));
  cell('tall',346,94,44,92,(u,v,i,j)=>{const h=i<20?i:39-i, bar=h<3||j<3||j>84;return pair(bar?[32,34,36]:mix([150,156,154],[84,92,94],v+.15*hash(i>>3,j>>3)),bar?[6,6,6]:mix([210,184,134],[138,112,76],v));});
  // Fieldstone of the terrace, 2.8 by 2.2 m, stones in uneven rows.
  cell('rubble',392,94,118,92,(u,v,i,j)=>{
    let a=99,b=99,id=0; for(let r=-1;r<6;r++)for(let c=-1;c<7;c++){const w=(r+5)%5,q=(c+6)%6, X=(c+.5+.75*(hash(q,w+2)-.5)+(r&1?.5:0))*19, Y=(r+.5+.8*(hash(q+9,w)-.5))*17.6, d=Math.hypot((i-X)*.9,j-Y); if(d<a){b=a;a=d;id=q+w*7;}else if(d<b)b=d;}
    const joint=b-a<1.3; return pair(joint?[118,109,93]:mix([154,139,112],[124,113,95],hash(id,3)).map(c=>c*(.78+.016*min(8,b-a)+.16*hash(i>>1,j>>1)+.12*hash(i>>3,j>>3))),[4,4,4]);
  });
  // Sheet roof with standing seams, 3.8 by 2 m.
  cell('roof',254,188,98,50,(u,v,i,j)=>pair([72,68,68].map(c=>c*(i%12===0?1.22:i%12===1?.7:.95+.07*hash(floor(i/12),j>>4)+.03*hash(i,j))),[3,3,4]));
  // Split granite, 0.5 by 1 m, and flecked dressed granite, 1.5 by 1 m.
  cell('rough',354,188,76,50,(u,v,i,j)=>pair([164,160,146].map((c,q)=>c*(.8+.07*hash(i>>2,j>>1)+.07*hash((i+3)>>2,(j>>2)+9)+.08*hash(i>>3,(j>>3)+4)+.09*hash(i,j))-(q===2?0:4)*hash(j>>3,9)),[4,4,4]));
  cell('granite',432,188,78,50,(u,v,i,j)=>pair([164,161,154].map(c=>c*(i%25===0?.86:.9+.13*hash(i,j)+.03*hash(i>>3,j>>3))),[4,4,4]));

  const BR=['brick',3,1.286,.375,.1429,.4/108], BL=['brickL',3,1.286,.375,.1429,.4/108], RUB=['rubble',2.8,2.2,2.8,2.2,2/90], GRAN=['granite',1.5,1,.5,1,2/46], ROOF=['roof',3.8,2,3.8,2,2/46];
  let seed=4; const pick=()=>'win'+[0,1,2,0,3,1,0,2,1][++seed%9];
  // Thin relief: f front, b below, t top, e both ends.
  const tab=(s,l,r,y,Y,d,name,parts='fb',from=0)=>{const e=uv(name);s.surface(l,r,B+y,B+Y,d,e);
    if(parts.includes('b'))s.cap(l,r,B+y,d,from,e); if(parts.includes('t'))s.cap(l,r,B+Y,from,d,e); if(parts.includes('e')){s.end(l,B+y,B+Y,from,d,e);s.end(r,B+y,B+Y,d,from,e);}};
  // Brick return at m, from depth a to b, in courses at true size.
  const back=(s,m2,y,Y,a,b,name='brick')=>{const w=min(1,abs(a-b)/3);for(let g=y;g<Y-.01;g+=1.286){const h=min(Y,g+1.286);s.end(m2,B+g,B+h,a,b,uv(name,.1,.1+w,1,1-(h-g)/1.286));}};
  const quad=(s,p,d,skin)=>face(p.map(([a,y])=>s.p(a,B+y,d)),typeof skin==='string'?uv(skin):skin);
  const front=(a,b,v)=>side(b,v,a,v);

  // ---- The hall ----
  const WW=1.2, LO=[1.35,3.65], UP=[6.2,8.2], STR=4.62;
  const pane=(s,o,fine)=>{ put(s,o.a,o.b,B+o.f,B+o.h,o.d,o.n??pick());
    if(fine)detail(()=>{const y=o.f+(o.h-o.f)*.3; for(const [l,r] of [[o.a,o.a+.07],[o.b-.07,o.b]])tab(s,l,r,o.f,o.h,o.d+.06,'frame','fe',o.d);
      tab(s,o.a,o.b,y-.05,y+.05,o.d+.07,'frame','fbt',o.d); tab(s,o.a,o.b,o.f,o.f+.07,o.d+.09,'frame','ft',o.d);}); };
  // Ground floor: flat arch on end between two shoulder stones, a long key up to the course.
  const low=(c,v0,fine)=>({c,w:WW,f:LO[0],h:LO[1],q:.24,floor:'flash',draw:(s,o)=>{
    pane(s,o,fine); const d=v0+.012, h=LO[1];
    quad(s,[[o.a,h],[o.a-.2,h+.43],[o.b+.2,h+.43],[o.b,h]],d,uv('vous',0,.95));
    for(const q of [-1,1]){const e=c+q*WW/2; const p=[[e+q*.33,h-.12],[e+q*.33,h+.34],[e+q*.19,h+.43],[e,h-.0],[e,h-.12]];
      for(const t of [[0,1,2],[0,2,3],[0,3,4]]){const T=t.map(i=>p[i]);face((q>0?[...T].reverse():T).map(([a,y])=>s.p(a,B+y,v0+.03)),uv('stone').slice(0,3));}
      if(fine)s.end(e,B+h-.12,B+h,...(q>0?[v0,v0+.03]:[v0+.03,v0]),uv('stone2'));}
    quad(s,[[c-.1,h-.03],[c-.19,STR],[c+.19,STR],[c+.1,h-.03]],v0+.06,'stone');
    if(fine)detail(()=>{face([s.p(c-.1,B+h-.03,v0),s.p(c-.19,B+STR,v0),s.p(c-.19,B+STR,v0+.06),s.p(c-.1,B+h-.03,v0+.06)],uv('stone2'));face([s.p(c+.1,B+h-.03,v0+.06),s.p(c+.19,B+STR,v0+.06),s.p(c+.19,B+STR,v0),s.p(c+.1,B+h-.03,v0)],uv('stone2'));});
    tab(s,o.a-.14,o.b+.14,LO[0]-.27,LO[0]-.04,v0+.07,'stone','fbe',v0);
  }});
  const high=(c,v0,fine)=>({c,w:WW,f:UP[0],h:UP[1],q:.24,floor:'flash',draw:(s,o)=>{
    pane(s,o,fine); quad(s,[[o.a-.02,UP[1]],[o.a-.17,UP[1]+.36],[o.b+.17,UP[1]+.36],[o.b+.02,UP[1]]],v0+.012,uv('vous',0,.95));
    tab(s,o.a-.14,o.b+.14,UP[0]-.27,UP[0]-.04,v0+.07,'stone','fbe',v0);
  }});
  const TOP=8.72;
  // One stretch of wall from the ground to the eaves; e0 and e1 run its courses round a corner.
  const run=(s,cs,v0,fine,{e0=0,e1=0,teeth=fine}={})=>{
    const L=s.length;
    s.surface(0,L,B-3,B-1,v0,uv('cut')); wall(s,0,L,-1,TOP,cs.flatMap(c=>[low(c,v0,fine),high(c,v0,fine)]),BR,'jamb',v0);
    const l=-e0,r=L+e1;
    tab(s,l,r,STR,STR+.1,v0+.05,'stone2','fb',v0); tab(s,l,r,STR+.1,STR+.32,v0+.11,'stone','fbe',v0); tab(s,l,r,STR+.32,STR+.38,v0+.13,'flash','ft',v0);
    if(cs.length){const a=min(...cs)-.95,b=max(...cs)+.95; for(const y of [LO[0],UP[0]])tab(s,a,b,y-.05,y+.015,v0+.09,'flash',fine?'fbte':'f',v0);}
    tab(s,l,r,TOP,TOP+.1,v0+.07,'jamb','fb',v0); s.surface(l,r,B+TOP+.1,B+TOP+.25,v0+.03,uv('cut'));
    if(teeth)detail(()=>{const n=Math.round(L/.27); for(let i=0;i<n;i++){const a=(i+.25)*L/n;tab(s,a,a+.13,TOP+.1,TOP+.25,v0+.13,'jamb','fe',v0+.03);}});
    tab(s,l,r,TOP+.25,TOP+.36,v0+.17,'jamb','fbt',v0); s.surface(l,r,B+TOP+.36,B+EAVE-.2,v0,uv('jamb'));
  };
  const hw=2.62;                                  // half width of the middle bay
  const pipe=(s,c,v0,y0=-.4,Y=9.05)=>{ // rain pipe with its offset under the gutter
    for(const [a,b,d] of [[y0,8.55,v0+.2]]){tab(s,c-.055,c+.055,a,b,d,'pipe','fe',d-.11);}
    detail(()=>{face([s.p(c-.055,B+8.55,v0+.2),s.p(c-.055,B+Y,v0+.5),s.p(c+.055,B+Y,v0+.5),s.p(c+.055,B+8.55,v0+.2)],uv('pipe'));for(const y of [1.2,4.1,7])tab(s,c-.08,c+.08,y,y+.05,v0+.22,'pipe','fbte',v0);});
  };
  const off=[3.62,5.42,7.22,9.02], end=[12.45,14.15,15.95,17.75], REC=-.12;
  for(const q of [-1,1]){
    const span=(a,b)=>q<0?[C-b,C-a]:[C+a,C+b], loc=(s0,o)=>s0-(C+q*o);
    { const [a,b]=span(hw,10.55), s=front(a,b,0); run(s,off.map(o=>loc(b,o)),REC,true); pipe(s,loc(b,6.32),REC); }
    { const [a,b]=span(11.65,C), s=front(a,b,0); run(s,end.map(o=>loc(b,o)),0,true,q<0?{e1:.1}:{e0:.1}); }
    { const [a,b]=span(10.55,11.65), s=front(a,b,.1); run(s,[],0,true); // flat pier with its two sides
      for(const e of [0,s.length]){back(s,e,-1,TOP,...(e?[.1,REC-.1]:[REC-.1,.1]));s.end(e,B+TOP,B+EAVE-.2,...(e?[.27,REC-.1]:[REC-.1,.27]),uv('jamb'));}
      detail(()=>tab(s,q<0?.02:s.length-.12,q<0?.12:s.length-.02,-.3,TOP,.09,'flash','fe')); }
  }
  // Middle bay between two stout piers.
  {
    const V=.05, F=.34, s=front(C-hw,C+hw,0), c=hw, x0=1.35;
    const twin={c,w:2*x0-.18,f:UP[0],h:UP[1],q:.24,floor:'stone',draw:(t,o)=>{
      for(const e of [-1,1])pane(t,{...o,a:c+(e<0?-1.26:.22),b:c+(e<0?-.22:1.26),n:e<0?'win2':'win3'},true);
      t.surface(c-.22,c+.22,B+o.f,B+o.h,V,uv('brick',0,.147,1,0)); for(const e of [-.22,.22])t.end(c+e,B+o.f,B+o.h,...(e<0?[o.d,V]:[V,o.d]),uv('jamb'));
      tab(t,c-1.33,c+1.33,o.h,o.h+.36,V+.05,'stone','fb',V); tab(t,c-1.33,c+1.33,o.f-.22,o.f,V+.07,'stone','fbt',V);}};
    const door={c,w:2.4,f:.5,h:3.6,q:.2,floor:'step',draw:(t,o)=>put(t,o.a,o.b,B+o.f,B+o.h,o.d,'door')};
    wall(s,c-x0,c+x0,-.5,TOP+.6,[door,twin],BR,'jamb',V);
    for(const e of [-1,1]){
      const l=e<0?c-hw:c+x0, r=e<0?c-x0:c+hw, inner=e<0?r:l, outer=e<0?l:r;
      area(s,l,r,-.8,10.35,F,BR); back(s,inner,-.8,10.35,...(e<0?[F,V]:[V,F])); back(s,outer,-.8,10.35,...(e<0?[REC-.5,F]:[F,REC-.5]));
      tab(s,l-.04,r+.04,5.8,6.42,F+.04,'stone','fbte'); 
      // Pier above the eaves, with its coping.
      const u=C-(l+r)/2+c-0, a=C+c-r, b=C+c-l; void u;
      { const t=side(a,-.55,b,-.55); area(t,0,t.length,EAVE-.3,10.35,0,BR); }
      block(a-.09,-.64,b+.09,F+.09,10.35,10.62,'stone',{under:'stone2'}); block(a+.03,-.52,b-.03,F-.03,10.62,10.74,'stone2');
      // The courses break round the pier.
      for(const [y,Y,d,n] of [[TOP,TOP+.1,.07,'jamb'],[TOP+.25,TOP+.36,.17,'jamb'],[TOP+.52,TOP+.62,.1,'jamb']]){tab(s,l-d,r+d,y,Y,F+d,n,'fbt');for(const g of [l-d,r+d])s.end(g,B+y,B+Y,...(g<l?[-.3,F+d]:[F+d,-.3]),uv(n));}
      detail(()=>{for(let i=0;i<5;i++){const g=l+.06+i*.265;tab(s,g,g+.13,TOP+.1,TOP+.25,F+.12,'jamb','fe',F);}});
    }
    s.surface(c-x0,c+x0,B+TOP+.1,B+TOP+.25,V+.03,uv('cut'));
    for(const [y,Y,d] of [[TOP,TOP+.1,.07],[TOP+.25,TOP+.36,.17],[TOP+.52,TOP+.62,.1]])tab(s,c-x0,c+x0,y,Y,V+d,'jamb','fbt',V);
    detail(()=>{for(let i=0;i<10;i++){const g=c-x0+.07+i*.27;tab(s,g,g+.13,TOP+.1,TOP+.25,V+.13,'jamb','fe',V);}});
    // Gable with the round headed window.
    const y0=TOP+.6, gy=11.05, py=12.15, R=.62, f=9.95, sp=10.55;
    const poly=(p)=>sheet(flat(s,V),p,...BR), arch=Array.from({length:9},(_,i)=>[c-R*Math.cos(i*Math.PI/8),sp+R*Math.sin(i*Math.PI/8)]);
    const topAt=a=>py-abs(a-c)/x0*(py-gy);
    poly([[c-x0,y0],[c-x0,gy],[c-R,topAt(c-R)],[c-R,y0]]); poly([[c+R,y0],[c+R,topAt(c+R)],[c+x0,gy],[c+x0,y0]]); poly([[c-R,y0],[c-R,f],[c+R,f],[c+R,y0]]);
    for(let i=1;i<9;i++){const [p,t]=[arch[i-1],arch[i]];poly([p,[p[0],topAt(p[0])],[t[0],topAt(t[0])],t]);
      face([s.p(p[0],B+p[1],V),s.p(t[0],B+t[1],V),s.p(t[0],B+t[1],V-.22),s.p(p[0],B+p[1],V-.22)],uv('jamb'));
      face([[c,f+.3],p,t].map(([a,y])=>s.p(a,B+y,V-.2)),[[c,f+.3],p,t].map(([a,y])=>{const X=1-(a-c+R)/(2*R),Y=1-(y-f)/2.1;return uv('win0',X,X,Y,Y)[0];}));}
    quad(s,[[c-R,f],[c-R,sp],[c,f+.3],[c+R,f]].slice(0,4),V-.2,'black'); face([s.p(c+R,B+f,V-.2),s.p(c,B+f+.3,V-.2),s.p(c+R,B+sp,V-.2)],uv('black').slice(0,3));
    for(const e of [-R,R])s.end(c+e,B+f,B+sp,...(e<0?[V,V-.22]:[V-.22,V]),uv('jamb'));
    detail(()=>{tab(s,c-.03,c+.03,f,sp+R,V-.12,'frame','fe',V-.2);tab(s,c-R,c+R,sp-.03,sp+.03,V-.12,'frame','fbt',V-.2);});
    ring(s,c,sp,R,R+.2,V,V+.04,'jamb',8); tab(s,c-R-.18,c+R+.18,f-.2,f,V+.09,'stone','fbte',V);
    // Raking coping, and the small roof behind it.
    for(const e of [-1,1]){const p=(t,h,d)=>s.p(c+e*t,B+py-t/x0*(py-gy)+h,d);
      plane([p(0,0,V+.12),p(x0+.02,0,V+.12),p(x0+.02,.2,V+.12),p(0,.2,V+.12)],'stone',dir(0,1)); plane([p(0,.2,V+.12),p(x0+.02,.2,V+.12),p(x0+.02,.2,-.3),p(0,.2,-.3)],'stone'); plane([p(0,0,V+.12),p(x0+.02,0,V+.12),p(x0+.02,0,V),p(0,0,V)],'stone2',[0,-1,0]);
      const yr=h=>-(h-EAVE)/PITCH-OVER+.9, u=t=>C+e*t, gl=10.3;
      plane([at(C,-.2,py+.1),at(u(hw),-.2,gl),at(u(hw),yr(gl)-1,gl),at(C,yr(py)-1,py+.1)],uv('roof',0,.7,1,0));
      plane([at(u(hw),-.3,EAVE-.3),at(u(hw),-.3,gl),at(u(hw),yr(gl)-1,gl)],'jamb',dir(e,0));
    }
    plane([at(C-hw,-.3,EAVE),at(C+hw,-.3,EAVE),at(C+hw,-.3,10.3),at(C,-.3,py+.1),at(C-hw,-.3,10.3)].slice(1,4),'jamb',dir(0,-1));
  }
  // Ends and back, estimated: the same openings, without the fine work.
  for(const [u0,v0,u1,v1] of [[0,0,0,D],[W,D,W,0]]){const s=side(u0,v0,u1,v1), L=s.length; run(s,[-7.6,-5.2,-1.2,1.2,5.2,7.6].map(o=>L/2+o),0,false);}
  { const s=side(0,D,W,D), L=s.length; run(s,[...end,...off].flatMap(o=>[C-o,C+o]).concat(C),0,false); for(const c of [6.32,-6.32,11.1,-11.1])pipe(s,C+c,0,-1); }
  // Roof, gutter and boarded eaves. The gutter stops at the piers of the front.
  const eaves=(s,l,r,y,name,depth=OVER,lo=.22)=>{tab(s,l,r,y-lo,y+.03,.02,name,'fe',-.12); s.cap(l,r,B+y-lo,.02,-depth-.05,uv('gutter')); s.cap(l,r,B+y+.03,-.14,.02,uv(name));};
  hip(-OVER,D-OVER,W+OVER,OVER,EAVE,PITCH,ROOF);
  { const O=OVER; for(const [a,b,c,d] of [[-O,O,-O,D-O],[-O,D-O,W+O,D-O],[W+O,D-O,W+O,O]]){const s=side(a,b,c,d);eaves(s,-.02,s.length+.02,EAVE,'gutter');}
    const s=side(W+O,O,-O,O), L=s.length, mid=L/2; eaves(s,-.02,mid-hw-.17,EAVE,'gutter'); eaves(s,mid+hw+.17,L+.02,EAVE,'gutter');
    detail(()=>{const w=(20.3+2*O)/2, y=EAVE+w*PITCH, vm=D/2; cap([w-O,vm,y],[W+O-w,vm,y],'gutter',.16); for(const [u,uu] of [[-O,w-O],[W+O,W+O-w]])for(const v of [O,D-O])cap([u,v,EAVE],[uu,vm,y],'gutter',.12);}); }
  // Rendered flue with a red cap behind the left pier.
  { const u=C-11.1, v=-1.15, a=.46, T=11.15; block(u-a,v-a,u+a,v+a,9.2,T-.0,'cement'); block(u-a-.07,v-a-.07,u+a+.07,v+a+.07,10.98,T,'cement',{under:'shade'});
    { const s=front(u-a,u+a,v+a); s.surface(a-.09,a+.09,B+10.35,B+10.66,.01,uv('black')); const t=side(u+a,v-a,u+a,v+a);t.surface(a-.09,a+.09,B+10.35,B+10.66,.01,uv('black')); }
    const lo=[[1,1],[-1,1],[-1,-1],[1,-1]], r0=a+.17, r1=a-.12; lo.forEach((p,i)=>{const q=lo[(i+1)%4], w=dir((p[0]+q[0])/2,(p[1]+q[1])/2,.5), g=(n,r,y)=>at(u+n[0]*r,v+n[1]*r,y);
      plane([g(p,r0,T),g(q,r0,T),g(q,r0,T+.12),g(p,r0,T+.12)],'red',w); plane([g(p,r0,T+.12),g(q,r0,T+.12),g(q,r1,T+.5),g(p,r1,T+.5)],'red',w); plane([g(p,r1,T+.5),g(q,r1,T+.5),g(q,r1,T+.72),g(p,r1,T+.72)],'red',w);});
    plane(lo.map(p=>at(u+p[0]*r1,v+p[1]*r1,T+.72)),'red'); plane(lo.map(p=>at(u+p[0]*r0,v+p[1]*r0,T)),'shade',[0,-1,0]); }

  // Porch: brick piers on granite, round arches, a parapet of split granite.
  const PW=2, PF=3.05, FL=.5;
  {
    const pr=(u,v,U,V)=>{ // brick pier with base and impost
      const q=[[U,V],[u,V],[u,v],[U,v]]; q.forEach((p,i)=>{const s=side(...p,...q[(i+1)%4]);area(s,0,s.length,FL+.38,3.95+FL,0,BR);});
      block(u-.08,v-.08,U+.08,V+.08,-1,FL+.33,'pale2'); block(u-.04,v-.04,U+.04,V+.04,FL+.33,FL+.4,'pale2'); block(u-.09,v-.09,U+.09,V+.09,FL+2,FL+2.2,'pale2',{under:'shade'});
    };
    const p=.68, l=C-PW, r=C+PW;
    for(const u of [l,r-p]){pr(u,PF-p,u+p,PF); pr(u,.36,u+p,.9);}
    const panel=(s,L,spring,R)=>{const T=3.95+FL; wall(s,0,L,spring-.06,T,[{c:L/2,w:2*R,f:spring-.06,h:spring+R,rise:R,n:12,q:.44,floor:null,draw:()=>{}}],GRAN,'pale2');
      ring(s,L/2,spring,R,R+.05,0,.02,'shade',12); };
    const sides=[[front(l+p,r-p,PF-.03),2.4+FL,front.name],[side(r-.03,.9,r-.03,PF-p),2.5+FL],[side(l+.03,PF-p,l+.03,.9),2.5+FL]];
    for(const [s,spring] of sides)panel(s,s.length,spring,s.length/2-.002);
    // Inner faces of the same panels.
    for(const [s,spring] of [[side(l+p,PF-.47,r-p,PF-.47),2.4+FL],[side(r-.47,PF-p,r-.47,.9),2.5+FL],[side(l+.47,.9,l+.47,PF-p),2.5+FL]]){const L=s.length,R=L/2-.002; wall(s,0,L,spring-.06,3.95+FL,[{c:L/2,w:2*R,f:spring-.06,h:spring+R,rise:R,n:12,q:.01,floor:null,draw:()=>{}}],GRAN,'pale2');}
    // Carved key without its ornament.
    { const [s,sp]=sides[0], c=s.length/2, y=sp+c; quad(s,[[c-.1,y-.02],[c-.14,y+.42],[c+.14,y+.42],[c+.1,y-.02]],.07,'stone2'); for(const e of [-1,1])s.end(c+e*.12,B+y,B+y+.42,...(e<0?[0,.07]:[.07,0]),uv('shade')); s.cap(c-.1,c+.1,B+y-.02,.07,0,uv('shade')); }
    const T=3.95+FL; plane([at(l,.05,T),at(r,.05,T),at(r,PF,T),at(l,PF,T)],'pale2',[0,-1,0]);
    block(l-.12,.0,r+.12,PF+.12,T,T+.12,'pale2',{under:'shade'}); block(l-.24,.0,r+.24,PF+.24,T+.12,T+.32,'pale2',{under:'shade'});
    // Upright slabs, each split a little differently.
    const y0=T+.32, Y0=T+1.4; block(l,.0,r,PF,y0,Y0,'pale2');
    const slabs=(s,n)=>{const w=s.length/n; for(let i=0;i<n;i++){const d=.05+.07*hash(i,n*7), a=i*w+.012, b=(i+1)*w-.012, g=.1+.6*hash(i,3), e=(q)=>uv('rough',g*.5,g*.5+.45,1,0);
      const c=[[a,y0],[a,Y0],[b,Y0],[b,y0]], I=[[a+.07,y0+.1],[a+.06,Y0-.09],[b-.07,Y0-.07],[b-.05,y0+.12]];
      quad(s,I,d,e()); for(let j=0;j<4;j++){const h=(j+1)%4;face([c[j],c[h],I[h],I[j]].map(([m2,y],q)=>s.p(m2,B+y,q<2?.004:d)),uv('rough',g*.5+.05*j,g*.5+.05*j+.2,.6,.4));}}};
    const f=front(l,r,PF); slabs(f,9); slabs(side(r,.34,r,PF),6); slabs(side(l,PF,l,.34),6);
    block(l-.13,.0,r+.13,PF+.13,Y0,Y0+.11,'pale2',{under:'shade'});
    line(f,'손기정기념관',f.length/2+.35,.44,.031,y0+.74,'gold',.145,glyphs,1.05);
    // Floor, three steps, and the ramp with its rails along the wall.
    block(l+.05,.0,r-.05,PF-.02,-1.5,FL,'step'); for(let i=0;i<3;i++)block(l+p-.0-(i?.62:0),PF-.35,r-p+(i?.62:0),PF+.05+i*.36,-1.5,FL-i*.167-(i?0:.004),'step');
    plane([at(C-.9,PF-.75,FL+.004),at(C+.9,PF-.75,FL+.004),at(C+.9,PF-.45,FL+.004),at(C-.9,PF-.45,FL+.004)],'gold');
    const a=r-.05, b=r+7, v0=1, v1=2.3, y=u=>FL*(1-max(0,u-a-.6)/(b-a-.6)); 
    for(const [g,h] of [[a,a+.6],[a+.6,b]]){plane([at(g,v0,y(g)),at(h,v0,y(h)),at(h,v1,y(h)),at(g,v1,y(g))],'step');
      for(const [v,n] of [[v1,1],[v0,-1]])plane([at(g,v,-1.5),at(h,v,-1.5),at(h,v,y(h)),at(g,v,y(g))],'pale2',dir(0,n));}
    detail(()=>{for(const v of [v0+.06,v1-.06]){
      for(const h of [.42,.88])for(const [e,n] of [[-.022,-1],[.022,1]])plane([at(a+.6,v+e,y(a)+h-.022),at(b,v+e,h-.022),at(b,v+e,h+.022),at(a+.6,v+e,y(a)+h+.022)],'steel',dir(0,n));
      plane([at(a+.6,v-.022,FL+.9),at(b,v-.022,.9),at(b,v+.022,.9),at(a+.6,v+.022,FL+.9)],'steel');
      for(let i=0;i<=16;i++){const u=a+.62+i*(b-a-.66)/16; for(const n of [-1,1])plane([at(u-.013,v+n*.013,y(u)),at(u+.013,v+n*.013,y(u)),at(u+.013,v+n*.013,y(u)+.88),at(u-.013,v+n*.013,y(u)+.88)],'steel',dir(0,n));}
    }});
  }

  // ---- The library ----
  const F1=[5.55,7.75], F0=[1.35,3.35];
  const lwin=(c,f=F1,w=1.05)=>({c,w,f:f[0],h:f[1],q:.3,floor:'jamb',draw:(s,o)=>{put(s,o.a,o.b,B+o.f,B+o.h,o.d,'lib'+(hash(++seed,5)>.62?1:0));
    quad(s,[[o.a-.02,o.h],[o.a-.12,o.h+.3],[o.b+.12,o.h+.3],[o.b+.02,o.h]],.01,uv('vous',0,.85)); tab(s,o.a-.13,o.b+.13,o.f-.14,o.f,.1,'jamb','fbte');
    detail(()=>{for(const [l,r] of [[o.a,o.a+.06],[o.b-.06,o.b]])tab(s,l,r,o.f,o.h,o.d+.06,'black','fe',o.d);});}});
  const lrun=(s,ups,lows=[],extra=[],base=.6)=>{const L=s.length;
    wall(s,0,L,base,LE-.35,[...ups.map(c=>lwin(c)),...lows.map(c=>lwin(c,F0)),...extra],BL,'jamb');
    area(s,-.06,L+.06,-1,base,.06,RUB); s.cap(-.06,L+.06,B+base,0,.06,uv('stone2')); s.surface(-.06,L+.06,B-4,B-1,.06,uv('stone2'));
    tab(s,-.04,L+.04,LE-.55,LE-.42,.04,'jamb','fb'); tab(s,-.08,L+.08,LE-.35,LE-.1,.09,'jamb','fb');};
  const step=(n,a,d)=>Array.from({length:n},(_,i)=>fix(a+i*d));
  // South east wall along the alley, from its east end; the south west end with the tall window.
  const se=side(L1,LS,L0,LS), sw=side(L0,LS,L0,-42.5), LL=se.length, tallw={c:2.55,w:1.75,f:5.15,h:7.95,q:.1,floor:'black',draw:(s,o)=>{put(s,o.a,o.b,B+o.f,B+o.h,o.d,'tall');
    for(const [l,r] of [[o.a-.07,o.a],[o.b,o.b+.07]])tab(s,l,r,o.f,o.h,.16,'black','fe'); tab(s,o.a-.07,o.b+.07,o.h,o.h+.07,.16,'black','fbte');}};
  const ups=[...step(2,LL-5.6,-2.1),...step(4,LL-11.9,-2.1),...step(4,LL-22,-2.1),...step(3,LL-32.1,-2.1)];
  lrun(se,ups,ups.filter(c=>c<LL-19));
  for(const c of [LL-2.75,LL-9.8,LL-20.1,LL-30.3]){const w=c===LL-2.75?.95:.42; area(se,c-w,c+w,-1,LE-.35,.2,BL);for(const e of [-w,w])back(se,c+e,-1,LE-.35,...(e<0?[0,.2]:[.2,0]),'brickL');}
  lrun(sw,[5.6,7.9,10.2,12.5,14.8],[],[tallw]);
  lrun(side(L0,-42.5,9.2,-42.5),[1.9,4.9,7.9]); lrun(side(9.2,-42.5,9.2,LN),[1.8,4.8]);
  lrun(side(9.2,LN,L1,LN),[1.8,3.9,6,9.4,11.9,...step(8,15.8,2.05)],step(7,17.85,2.05)); lrun(side(L1,LN,L1,LS),[2.2,5.2,8.2],[2.2,5.2,8.2]);
  // Round lamps in a row under the eaves near the south corner.
  detail(()=>{for(let i=0;i<7;i++){const c=LL-4.7-i*.85, r=.1+.05*(i%3===1), p=j=>[c+r*Math.cos(j*Math.PI/3),8.2+r*Math.sin(j*Math.PI/3)];for(let j=1;j<5;j++)face([p(0),p(j+1),p(j)].map(([a,y])=>se.p(a,B+y,.16)),uv('white').slice(0,3));for(let j=0;j<6;j++){const a=p(j),b=p(j+1);face([se.p(a[0],B+a[1],0),se.p(b[0],B+b[1],0),se.p(b[0],B+b[1],.16),se.p(a[0],B+a[1],.16)],uv('steel'));}}});
  hip(L0-.4,LN-.4,L1+.4,LS+.4,LE,LP,ROOF); hip(L0-.4,-42.9,9.6,LS+.4,LE,LP,ROOF);
  for(const [a,b,c,d] of [[L1+.4,LS+.4,L0-.4,LS+.4],[L0-.4,LS+.4,L0-.4,-42.9],[L0-.4,-42.9,9.6,-42.9],[9.6,-42.9,9.6,LN-.4],[9.6,LN-.4,L1+.4,LN-.4],[L1+.4,LN-.4,L1+.4,LS+.4]]){const s=side(a,b,c,d);eaves(s,-.02,s.length+.02,LE,'gutter',.4,.18);}
  detail(()=>{const w=(LS-LN+.8)/2, y=LE+w*LP, v=(LS+LN)/2; cap([5,v,y],[L1+.4-w,v,y],'gutter',.14); for(const e of [LS+.4,LN-.4])cap([L1+.4,e,LE],[L1+.4-w,v,y],'gutter',.11);
    const h=(9.6-L0+.4)/2, u=L0-.4+h, Y=LE+h*LP; cap([u,-42.9+h,Y],[u,LS+.4-h,Y],'gutter',.14); for(const [a,b,V] of [[L0-.4,-42.9,-42.9+h],[9.6,-42.9,-42.9+h],[L0-.4,LS+.4,LS+.4-h]])cap([a,b,LE],[u,V,Y],'gutter',.11);});
  // Terrace of fieldstone under the south corner, the grey band round it and the name.
  {
    const lo=2.95, hi=5.2, d=.42, a=15, b=10.5; // reach along the alley and along the end
    area(se,LL-a,LL+d,-1.6,lo,d-.06,RUB); area(sw,-d,b+1.4,-1.6,lo,d-.06,RUB); se.end(LL-a,B-1.6,B+lo,0,d-.06,uv('rubble',0,.15)); sw.end(b+1.4,B-1.6,B+lo+.8,d-.06,0,uv('rubble',0,.15));
    tab(se,LL-a,LL+d,lo,hi,d,'band','fbt'); se.end(LL-a,B+lo,B+hi,0,d,uv('band2'));
    quad(sw,[[-d,lo],[-d,hi],[b,hi],[b-1.4,lo+.6]],d,'band'); quad(sw,[[b-1.4,lo+.6],[b,hi],[b+1.4,hi],[b+1.4,lo+1.3]],d,'band'); sw.cap(-d,b+1.4,B+hi,0,d,uv('band2')); sw.end(b+1.4,B+lo+.8,B+hi,d,0,uv('band2'));
    face([sw.p(-d,B+lo,d),sw.p(b-1.4,B+lo+.6,d),sw.p(b-1.4,B+lo+.6,0),sw.p(-d,B+lo,0)],uv('band2')); area(sw,b-1.4,b+1.4,lo,lo+1.3,d-.07,RUB);
    const s0=3.72, s1=4.86, e=d+.16; tab(se,LL-7.2,LL+e,s0,s1,e,'corten','fbt',d); se.end(LL-7.2,B+s0,B+s1,d,e,uv('corten2')); tab(sw,-e,2.1,s0,s1,e,'corten','fbt',d); sw.end(2.1,B+s0,B+s1,e,d,uv('corten2'));
    line(se,'손기정문화도서관',LL-3.15,.6,.043,s0+.68,'white',e+.012,glyphs,1.15); line(se,'중구구립',LL-1.32,.27,.018,s0+1,'white',e+.012,glyphs,1.1);
    detail(()=>{for(let g=3;g<a;g+=3)se.surface(LL-g-.012,LL-g+.012,B+lo,B+hi,d+.004,uv('band2'));});
    // Stairs up the bank beside the end wall.
    const n=17, y0=1.35, y1=4.2, v=i=>LS-.6-i*.62, U0=L0-d-.12, U1=U0-1.7, r=(y1-y0)/n;
    for(let i=0;i<n;i++){const y=y0+(i+1)*r, g=v(i), h=v(i+1); plane([at(U1,g,y-r),at(U0,g,y-r),at(U0,g,y),at(U1,g,y)],'pale2',dir(0,1)); plane([at(U1,g,y),at(U0,g,y),at(U0,h,y),at(U1,h,y)],'step');}
    const Z=v(0), E=v(n), kerb=(u0,u1)=>{const A=y0+.22,Bz=y1+.22; plane([at(u0,Z+.2,A),at(u1,Z+.2,A),at(u1,E,Bz),at(u0,E,Bz)],'step'); for(const [u,q] of [[u0,-1],[u1,1]])plane([at(u,Z+.2,A-.18),at(u,E,Bz-.18),at(u,E,Bz),at(u,Z+.2,A)],'pale2',dir(q,0)); plane([at(u0,Z+.2,-2),at(u1,Z+.2,-2),at(u1,Z+.2,A),at(u0,Z+.2,A)],'pale2',dir(0,1));};
    kerb(U1-.18,U1); kerb(U0-.12,U0+.06);
    { const t=side(U1-.18,Z+.2,U1-.18,E), T=t.length; sheet(flat(t),[[0,-1],[0,y0+.05],[T,y1+.05],[T,-1]],...RUB); const w=front(U1-.18,U0+.06,Z+.19); area(w,0,w.length,-1,y0+.01,0,RUB); }
    plane([at(U1,E,0),at(U0,E,0),at(U0,E,y1),at(U1,E,y1)],'pale2',dir(0,-1));
    detail(()=>{const u=U1-.09, H=q=>y0+.22+(y1-y0)*q, V=q=>Z+.2+(E-Z-.2)*q; for(const [h,w] of [[.95,.035],[.12,.02]])for(const q of [-1,1])plane([at(u+q*w,V(0),H(0)+h-w),at(u+q*w,V(1),H(1)+h-w),at(u+q*w,V(1),H(1)+h+w),at(u+q*w,V(0),H(0)+h+w)],h>.5?'corten':'steel',dir(q,0));
      plane([at(u-.035,V(0),H(0)+.985),at(u+.035,V(0),H(0)+.985),at(u+.035,V(1),H(1)+.985),at(u-.035,V(1),H(1)+.985)],'corten'); for(let i=0;i<=24;i++){const t=i/24;for(const q of [-1,1])plane([at(u+q*.012,V(t)-.02,H(t)),at(u+q*.012,V(t)+.02,H(t)),at(u+q*.012,V(t)+.02,H(t)+.95),at(u+q*.012,V(t)-.02,H(t)+.95)],'steel',dir(q,0));}});
  }
  // Glazed entrance on the uphill side, estimated.
  {
    const a=17,b=23.1,f=-40.1, r=[[a,f,b,f],[b,f,b,LN],[a,LN,a,f]]; for(const q of r){const s=side(...q), L=s.length, n=Math.round(L/2.2); s.surface(0,L,B-3,B+1.6,0,uv('pale2'));
      for(let i=0;i<n;i++)put(s,i*L/n,(i+1)*L/n,B+1.6,B+4.6,0,'door'); for(let i=0;i<=n;i++)tab(s,max(0,i*L/n-.05),min(L,i*L/n+.05),1.6,4.6,.06,'black','fe');}
    block(a-.25,f-.25,b+.25,LN,4.6,4.95,'band',{under:'band2'});
    block(a+.5,f-1.6,b-.5,f,-1,1.58,'step');
  }

  const loc=(u,v)=>{const [a,b]=P(u,v);return [a-x,b-z];}, rect=(a,b,c,d)=>[loc(a,d),loc(a,b),loc(c,b),loc(c,d)];
  const poly=(a,b,c,d,h,low=B-4)=>({pts:rect(a,b,c,d),low:fix(low),h:fix(B+h)});
  const coll=[poly(0,D,W,0,EAVE),poly(C-hw,-.5,C+hw,.34,11),poly(L0,LN,L1,LS,LE),poly(L0,-42.5,9.2,LN,LE),poly(17,-40.1,23.1,LN,4.9),
    ...[-2,1.32].flatMap(o=>[poly(C+o,2.37,C+o+.68,3.05,4.4),poly(C+o,.34,C+o+.68,.9,4.4)]),poly(C-2,0,C+2,3.05,5.9,B+4.45)];
  const far=(a,b,c,d,h,color,low)=>farBlock(rect(a,b,c,d),B+h,color,low??B-5), BRK=[116,78,68], RF=[70,66,66];
  return {asset:await pack(k,png),coll,far:[far(0,D,W,0,EAVE,BRK),far(4,D+4,W-4,-4,11.2,RF,B+EAVE-.5),far(8.5,D+8.5,W-8.5,-8.5,12.8,RF,B+10.8),far(C-2.6,-1.5,C+2.6,.4,11.6,BRK),far(C-2.1,0,C+2.1,3.1,5.9,[150,146,134]),
    far(L0,LN,L1,LS,LE,BRK),far(L0,-42.5,9.2,LN,LE,BRK),far(3,LN+3,L1-3,LS-3,10.4,RF,B+LE-.5),far(17,-40.1,23.1,LN,4.9,[70,76,72])]};
}
