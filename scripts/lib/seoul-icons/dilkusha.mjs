// Dilkusha in Haengchon-dong: the house of Albert and Mary Taylor, corner stone
// of 1923, restored and opened as a museum in 2021 (National Registered Cultural Heritage 687).
// Sources: OpenStreetMap way 1168305923 (the edge of the roof), seven outdoor
// photographs of the south and east sides on Wikimedia Commons, one of them from
// before the repair, and the Encyclopedia of Korean Culture (granite base, red
// brick with a hollow bond, basement and two storeys). Heights follow from the brick
// courses of 12 cm counted in the photographs, to about 0.2 m.
// Estimates: the north side, the west end and the west side of the west wing (no
// photograph; they repeat the known windows), the roof planes, the lit rooms.
// The modern glass in two bays of the veranda and the loose signs are left out.
// The elevation grid is corrected by up to 0.9 m so that the plot falls from
// the back to the lawn as in the photographs.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,cos,sin,asin,PI}=Math;
// u runs from the west to the east end, v from the back towards the lawn.
const O=[-1296.4,-728.4], U=[.9794,-.2019], V=[.2019,.9794];
const P=(u,v)=>[O[0]+u*U[0]+v*V[0],O[1]+u*U[1]+v*V[1]];
const S=64.4;                                    // top of the granite base, floor of the veranda
const EAVE=6.25, OVER=.6, PITCH=.55, TOP=EAVE-.16;
const VER=[10.05,17.2,8], FLOOR2=3.1;            // veranda: from, to, front

export function place(heightAt) {
  const [x,z]=P(14.35,4.6), g=heightAt(x,z), pin=P(14.35,4);
  return {
    id:'dilkusha',near:400,name:'딜쿠샤',english:'Dilkusha',gu:'종로구',x,z,h:fix(S+9.2-g),r:17,
    base:fix(S-g),
    tile:'-3_-2',
    levels:[[-1270,-730,63.2,64.1],[-1270,-740,63.7,64.5],[-1290,-720,62.8,62.2],[-1280,-720,62.8,62.5]],
    // An old hut that stood on the lawn of today.
    hidden:[{index:422,key:'7d37831426f48e9f0d60e8e1a51bccf1776ad77496827847ae2d2215f5fc22d0'}],
    pins:[{x:fix(pin[0]),z:fix(pin[1]),h:9,name:'딜쿠샤',english:'Dilkusha'}],
  };
}

const glyphs={D:'11 61 83 88 6a 1a 11',I:'51 5a',L:'11 1a 9a',K:'11 1a/81 16/36 9a',U:'11 18 2a 7a 88 81',S:'81 21 12 14 25 75 86 89 7a 1a',H:'11 1a/91 9a/15 95',A:'1a 51 9a/27 77',
  1:'32 51 5a',9:'85 25 13 21 71 83 87 6a 2a',2:'12 21 71 83 1a 9a',3:'11 81 45 75 87 7a 2a 18'};

export async function build(site) {
  const k=kit(site,[['stone',[158,151,139]],['dim',[112,107,98]],['white',[196,197,192],[16,15,13]],['shade',[122,123,120]],['black',[38,40,42]],['wood',[112,76,52]],
    ['larch',[158,132,98]],['jamb',[104,66,55]],['cut',[116,104,84]],['rail',[86,90,94]],['ceil',[206,204,195],[15,13,10]],['ramp',[52,51,51]]],.85,512);
  const {cell,uv,png,box,put,detail}=k, {x,z,base:B}=site;
  const m=masonry(k,P,B), {at,dir,side,plane,area,wall,slope,hip,cap,block,line,sheet,flat}=m;

  // Bricks set on edge in a hollow bond: stretcher and header in turn, courses of
  // 12 cm, broad pale joints. 2.48 by 2.4 m.
  cell('brick',0,0,248,240,(u,v,i,j)=>{
    const row=floor(j/12), a=(i+(row%2?15:0))%248, q=floor(a/31), r=a%31, head=r>23, joint=j%12===11||r===0||r===23;
    const t=hash(q+(head?11:0),row+3), old=hash(q+(head?23:5),row*3+1);
    const tone=old>.9?[92,62,55]:mix([139,89,72],[108,67,57],t);
    return pair(joint?[172,156,143]:tone.map(c=>c*(.93+.1*hash(i>>1,j>>1))),[4,3,3]);
  });
  // Quarry-faced granite in courses of 37 cm, 2.4 by 1.48 m.
  cell('blocks',0,250,240,148,(u,v,i,j)=>{
    const row=floor(j/37), a=(i+[0,47,21,70][row])%240, c=floor(a/80), joint=j%37===36||a%80===0;
    const f=.88+.14*hash(i>>1,j>>1)+.07*hash(i>>3,j>>3), t=mix([164,153,134],[142,138,130],hash(c,row+7));
    return pair(joint?[104,98,88]:t.map(q=>q*f*(j%37===0?1.06:1)),[4,4,4]);
  });
  cell('granite',0,400,120,96,(u,v,i,j)=>pair([160,152,138].map(c=>c*(.9+.13*hash(i,j)+.05*hash(i>>3,j>>4))),[4,4,4]));
  // White window, 0.78 by 1.82 m: fanlight of three panes, two casements with small panes above.
  for(let n=0;n<4;n++)cell('win'+n,250+n*64,0,62,146,(u,v,i,j)=>{
    const h=i<31?i:61-i, W=[206,207,202], bar=(c=W)=>pair(c.map(q=>q*(.97+.03*hash(i,j))),[15,14,12]);
    if(h<3||j<4||j>140)return bar();
    if(j>41&&j<49)return bar(j===48?[150,151,148]:W);
    if(j<42){if(i===21||i===22||i===39||i===40)return bar();}
    else{
      if(h>26)return bar(h===26?[160,160,156]:W); if(h<7||j<53||j>135)return bar(h===7?[170,170,166]:W);
      if(j===67||j===68||j===82||j===83||j===96||j===97||j===108||j===109||j===110)return bar(); if(h===16&&j<109)return bar();
    }
    const lit=n===1, net=n===2&&j>48||n===3&&h<14;
    let day=mix([78,88,94],[40,45,48],v+.12*hash(i>>3,(j>>4)+n)); if(net)day=mix(day,[158,158,150],.45);
    return pair(day,lit?mix([214,182,128],[140,112,72],v):[8,10,13]);
  });
  // Glazed double door with a frame, 1.1 by 2.25 m.
  for(const [n,H] of [['door',150],['door1',94]])cell(n,H<99?124:250,H<99?400:150,80,H,(u,v,i,j)=>{ j=floor(j*150/H);
    const h=i<40?i:79-i, pane=h>13&&h<33&&j>14&&j<108&&h!==23&&j%19!==14, frame=h===6||h===39||h===38||j===6;
    return pair(pane?mix([82,92,96],[46,50,52],v):frame?[150,151,148]:j>114&&j<138&&(h===13||h===33||j===115||j===137)&&h>12&&h<34?[164,165,161]:[204,205,199],pane?H<99?[9,11,13]:mix([206,176,124],[140,112,74],v):[15,14,12]);
  });
  // Row of bricks on end over an arch, one brick wide.
  cell('vous',332,150,24,24,(u,v,i,j)=>pair(i%12<1||j<2?[156,139,126]:i<12?[118,72,59]:[104,64,54],[4,3,3]));
  // Moulded course: headers with slanting joints, 1.24 by 0.12 m.
  cell('teeth',332,176,124,14,(u,v,i,j)=>pair(i%10===0||j===0?[150,134,122]:mix([118,74,61],[92,60,52],hash(floor(i/10),4)),[3,2,2]));
  // Boards of the eaves, 1.2 by 0.6 m.
  cell('boards',332,192,120,60,(u,v,i,j)=>pair([112,75,50].map(c=>c*(j%12===0?.62:.93+.12*hash(floor(j/12),i>>5))),[5,4,3]));
  // Brick lattice of the parapets: open crosses, 1.0 by 0.6 m.
  cell('lattice',332,254,100,60,(u,v,i,j)=>{
    const row=floor(j/12), a=(i+(row%2?10:0))%20, hole=a>11&&row>0&&row<4||a>13&&(row===0||row===4)&&j>4&&j<56, edge=j%12===11&&a<11;
    return pair(hole?[38,28,26]:edge?[138,116,102]:mix([134,82,65],[108,66,55],hash(floor((i+(row%2?10:0))/20),row)).map(c=>c*(a===11?.75:1)),hole?[6,5,4]:[4,3,3]);
  });
  // Dark tiles in courses of 0.2 m, 2.4 by 1.6 m.
  cell('roof',250,320,240,160,(u,v,i,j)=>{const r=floor(j/20), a=(i+(r%2?20:0))%240;
    return pair([80,77,74].map(c=>c*(j%20>17?.68:a%40===0?.8:.92+.14*hash(floor(a/40),r))),[3,3,3]);});

  const BRICK=['brick',2.48,2.4,.31,.24,3/248], STONE=['blocks',2.4,1.48,.8,1.48], ROOF=['roof',2.4,1.6,2.4,1.6,2/160];
  let seed=2;
  // Flat band round (c, y) between two radii; lip adds its outer edge.
  const ring=(s,c,y,r,R,d,D,name,n,from,to,lip=false)=>{
    const pt=(a,q,e)=>s.p(c-q*cos(a),B+y+q*sin(a),e);
    for(let i=0;i<n;i++){const a=from+(to-from)*i/n, b=from+(to-from)*(i+1)/n;
      k.face([pt(a,r,D),pt(a,R,D),pt(b,R,D),pt(b,r,D)],uv(name)); if(lip)k.face([pt(a,R,D),pt(a,R,d),pt(b,R,d),pt(b,R,D)],uv(name));}
  };
  // Window: stone surround with an arched head, a row of bricks over it, a sill.
  const W=.78, RISE=.27, R=(W*W/4+RISE*RISE)/(2*RISE), HALF=asin(W/2/R);
  const window_=(s,{a,b,c,f,h,d})=>{
    const n='win'+[0,1,2,3,0,2,1,3][++seed*5%8], y=h-R, t=PI/2-HALF;
    put(s,a,b,B+f,B+h,d,n);
    ring(s,c,y,R,R+.15,0,.035,'stone',6,t,PI-t,true); ring(s,c,y,R+.15,R+.25,0,.012,'vous',6,t+.12,PI-t-.12);
    for(const q of [-1,1])box(s,min(c+q*W/2,c+q*(W/2+.142)),max(c+q*W/2,c+q*(W/2+.142)),B+f,B+y+(R+.15)*cos(HALF)-.002,0,.035,'stone');
    box(s,c-.66,c+.66,B+f-.12,B+f,-.02,.11,'stone');
    detail(()=>{const e=uv('white'), g=uv('shade'); // the meeting stiles and the bar under the fanlight stand forward
      s.surface(c-.035,c+.035,B+f+.05,B+h-.56,d+.04,e); s.end(c-.035,B+f+.05,B+h-.56,d,d+.04,g); s.end(c+.035,B+f+.05,B+h-.56,d+.04,d,g);
      box(s,a,b,B+h-.62,B+h-.53,d,d+.05,'white'); box(s,a,b,B+f,B+f+.05,d,d+.05,'white');});
  };
  const LOW=[.78,2.6], HIGH=[3.78,5.6];
  const win=(c,up)=>({c,w:W,f:(up?HIGH:LOW)[0],h:(up?HIGH:LOW)[1],rise:RISE,n:6,q:.12,draw:window_});
  // Mouldings: the string course, the corbel under the eaves.
  const moulded=(s,L,top,l=0)=>{
    box(s,l-.04,L+.04,B+2.83,B+2.91,0,.04,'jamb'); box(s,l-.08,L+.08,B+2.91,B+3,0,.08,'jamb');
    for(let a=l-.12;a<L+.11;a+=1.24){const b=min(L+.12,a+1.24);put(s,a,b,B+3,B+3.12,.12,'teeth',0,(b-a)/1.24);}
    s.cap(l-.12,L+.12,B+3,.12,.06,uv('jamb')); s.end(l-.12,B+3,B+3.12,0,.12,uv('jamb')); s.end(L+.12,B+3,B+3.12,.12,0,uv('jamb'));
    { const p=(y,d,q)=>s.p(q,B+y,d);k.face([p(3.12,.12,l-.12),p(3.12,.12,L+.12),p(3.24,0,L+.02),p(3.24,0,l-.02)].reverse(),uv('teeth',0,min(1,(L-l)/1.24),1,0)); }
    if(top)box(s,l-.05,L+.05,B+top-.14,B+top,0,.05,'jamb');
  };
  // One wall from the base to the eaves. cs: middles of the windows as [metre, storeys].
  const run=(u,v,a,b,cs=[],{top=TOP,mould=true,base=true,extra=[],crown=true}={})=>{
    const s=side(u,v,a,b), L=s.length, holes=cs.flatMap(([c,f='12'])=>[...f].map(q=>win(c,q==='2')));
    wall(s,0,L,0,top,[...holes,...extra],BRICK,'jamb');
    if(base){area(s,-.03,L+.03,-1.48-1.48,0,.03,STONE); s.cap(-.03,L+.03,B,0,.03,uv('stone')); s.surface(0,L,B-5,B-2.96,.03,uv('dim'));}
    if(mould)moulded(s,L,crown?top:0);
    return s;
  };
  const E2=EAVE+.55*PITCH, HI=E2-.16;             // eaves of the narrower front bays

  // South front, clockwise from its east corner.
  const front=[];
  for(const [r,l] of [[22.7,19.2],[9.5,6]]){
    const s=run(r,9.3,l,9.3,[[.98],[2.52]],{top:HI}), w=(r-l)/2, lo=E2+OVER*PITCH-.2, ap=lo+w*PITCH; front.push(s);
    sheet(flat(s),[[0,HI],[0,lo],[w,ap],[2*w,lo],[2*w,HI]],...BRICK);
    // Two raking courses under the verge.
    for(const [q,d] of [[-.16,.05],[-.3,.025]])for(const g of [0,1]){const p=(a,h)=>s.p(g?2*w-a:a,B+h,d);
      plane([p(0,lo+q),p(w,ap+q),p(w,ap+q+.13),p(0,lo+q+.13)],'jamb',dir(0,1)); plane([p(0,lo+q),p(w,ap+q),s.p(w,B+ap+q,0),s.p(g?2*w:0,B+lo+q,0)],'dark',[0,-1,0]);}
  }
  run(19.2,9.3,19.2,7.5,[[.95]],{top:HI}); run(19.2,7.5,18.65,7.5); run(18.65,7.5,18.65,5.6,[[1]]);
  const french=(s,{a,b,c,f,h,d})=>{put(s,a,b,B+f,B+h,d,c>4&&c<6&&f<1?'door':'door1');
    detail(()=>{for(const [l,r] of [[a,a+.07],[b-.07,b]])box(s,l,r,B+f,B+h,d,d+.06,'white');s.surface(c-.035,c+.035,B+f,B+h-.1,d+.04,uv('white'));for(const q of [-.09,.09])box(s,c+q-.012,c+q+.012,B+f+.95,B+f+1.1,d,d+.07,'larch');});
    const y=h-1.1, t=PI/2-.55; ring(s,c,y,1.12,1.33,0,.012,'vous',8,t,PI-t);};
  const doors=[1.15+1.45,3.6+1.45,6.05+1.45].flatMap(c=>[[.03,2.28],[3.13,5.33]].map(([f,h])=>({c,w:1.1,f,h,rise:.12,n:4,q:.12,floor:'stone',draw:french})));
  run(18.65,5.6,10.05,5.6,[],{extra:doors,mould:false});
  run(10.05,5.6,10.05,7.5,[[.9]]); run(10.05,7.5,9.5,7.5); run(9.5,7.5,9.5,9.3,[[.85]],{top:HI});
  // West side, estimated, and the back.
  run(6,9.3,6,7.5,[[.95]],{top:HI}); run(6,7.5,5.45,7.5); run(5.45,7.5,5.45,5.65,[[.92]]); run(5.45,5.65,5.2,5.65); run(5.2,5.65,5.2,4.15); run(5.2,4.15,.6,4.15,[[1.4],[3.3]]);
  // East side: bay, chimney breast, recess with the porch, gabled end of the back range.
  run(25.6,2.4,23.1,2.4); run(23.1,2.4,23.1,3.8,[[.7,'2']],{extra:[{c:.52,w:.86,f:.02,h:2.2,q:.1,floor:'stone',draw:(s,{a,b,f,h,d})=>put(s,a,b,B+f,B+h,d,'door')}],mould:false});
  run(23.1,3.8,23.5,3.8); run(23.5,3.8,23.5,5.4); run(23.5,5.4,23.25,5.4);
  const bay=run(23.25,5.4,23.25,7.5,[[1.05]]); run(23.25,7.5,22.7,7.5);
  const east=run(22.7,7.5,22.7,9.3,[[.87]],{top:HI});
  detail(()=>{
    // The corner stone.
    const s=east, L=s.length; s.surface(L-1.62,L-.27,B-.35,B-.015,.036,uv('granite',0,1,0,.3)); for(const c of [L-1.62,L-.27])s.surface(c-.008,c+.008,B-.36,B,.04,uv('dim'));
    line(s,'DILKUSHA 1923',L-.945,.094,.0082,-.19,'cut',.041,glyphs,.9);
  });
  const gabled=(u,v,a,b,cs,o)=>{const s=run(u,v,a,b,cs,o), L=s.length, lo=EAVE+OVER*PITCH-.2; sheet(flat(s),[[0,TOP],[0,lo],[L/2,lo+L/2*PITCH],[L,lo],[L,TOP]],...BRICK);return s;};
  gabled(25.6,.5,25.6,2.4,[[.95]]); gabled(.6,4.15,.6,.5,[[1.02],[2.62]]);
  run(.6,.5,25.6,.5,[2.2,6.2,9.6,14.5,18.2,22.2].map(c=>[c]));

  // Roofs. Every range has its own pair of slopes; they die into each other.
  const eaves=(s,l,r,y)=>{ // black gutter, boarded soffit back to the wall
    box(s,l-.02,r+.02,B+y-.05,B+y+.04,-.12,.07,'black'); box(s,l,r,B+y-.17,B+y-.05,-.12,.02,'black');
    for(let a=l;a<r-.01;a+=1.2){const b=min(r,a+1.2);s.cap(a,b,B+y-.16,.0,-.78,uv('boards',0,(b-a)/1.2,1,0));}
  };
  const pair_=(u0,v0,u1,v1,y,along,ends)=>{ // along 'u' or 'v'; ends [from, to] show a verge
    const half=along==='u'?(v1-v0)/2:(u1-u0)/2, rise=half*PITCH;
    const S1=along==='u'?side(u1,v1,u0,v1):side(u1,v0,u1,v1), S2=along==='u'?side(u0,v0,u1,v0):side(u0,v1,u0,v0);
    for(const s of [S1,S2]){const L=s.length;slope(s,[[0,0],[0,half],[L,half],[L,0]],y,PITCH,ROOF);}
    for(const [i,on] of ends.entries())if(on){
      const t=i?(along==='u'?u1:v1):(along==='u'?u0:v0), q=i?1:-1, mid=along==='u'?(v0+v1)/2:(u0+u1)/2;
      const p=(e,h,o=0)=>along==='u'?at(t+q*o,mid+e,h):at(mid+e,t+q*o,h), out=along==='u'?dir(q,0):dir(0,q);
      for(const g of [-1,1]){
        const H=e=>y+rise-e*PITCH;
        plane([p(0,H(0)-.25),p(g*half,H(half)-.25),p(g*half,H(half)-.05),p(0,H(0)-.05)],'larch',out);
        plane([p(0,H(0)-.06,.03),p(g*half,H(half)-.06,.03),p(g*half,H(half)+.02,.03),p(0,H(0)+.02,.03)],'black',out);
        plane([p(0,H(0)-.06,.03),p(g*half,H(half)-.06,.03),p(g*half,H(half)-.06),p(0,H(0)-.06)],'black',[0,-1,0]);
        plane([p(0,H(0)-.25,-.7),p(g*half,H(half)-.25,-.7),p(g*half,H(half)-.25),p(0,H(0)-.25)],uv('boards',0,1,1,0),[0,-1,0]);
        // The gutter turns the corner on a short box.
        const e0=half-1.02, y0=y-.17, face1=[p(g*e0,y0),p(g*half,y0),p(g*half,y+.02),p(g*e0,y+.02)];
        const back=-.62, sd=p(-g,0).map((c,j)=>c-p(0,0)[j]);
        plane([p(g*e0,y0,.03),p(g*half,y0,.03),p(g*half,y+.03,.03),p(g*e0,y+.03,.03)],'black',out); void face1;
        plane([p(g*e0,y0,.03),p(g*e0,y+.03,.03),p(g*e0,y+.12,back),p(g*e0,y0,back)],'black',sd);
        plane([p(g*e0,y+.03,.03),p(g*half,y+.03,.03),p(g*half,y+.12,back),p(g*e0,y+.12,back)],'black');
        plane([p(g*e0,y0,.03),p(g*half,y0,.03),p(g*half,y0,back),p(g*e0,y0,back)],uv('boards'),[0,-1,0]);
      }
    }
  };
  hip(4.85,-.1,23.85,6.2,EAVE,PITCH,ROOF);
  for(const c of [20.95,7.75]){pair_(c-2.9,3,c+2.9,8.1,EAVE,'v',[0,0]);pair_(c-2.35,5,c+2.35,9.9,E2,'v',[0,1]);
    // Where the wider roof stops, its end is closed down to the soffit.
    for(const g of [-1,1])plane([at(c+g*2.9,8.1,EAVE-.17),at(c+g*2.9,8.1,EAVE+.02),at(c+g*1.75,8.1,EAVE+1.15*PITCH-.01),at(c+g*1.75,8.1,EAVE-.17)],'black',dir(0,1));}
  pair_(18,-.1,26.2,3,EAVE,'u',[0,1]); pair_(0,-.1,10,4.75,EAVE,'u',[1,0]);
  const gut=(u,v,a,b,y)=>{const s=side(u,v,a,b);eaves(s,0,s.length,y);};
  for(const c of [20.95,7.75]){gut(c+2.35,8.1,c+2.35,9.9,E2); gut(c-2.35,9.9,c-2.35,8.1,E2);}
  gut(23.85,3,23.85,8.1,EAVE); gut(18.05,8.1,18.05,6.2,EAVE); gut(18.05,6.2,10.65,6.2,EAVE); gut(10.65,6.2,10.65,8.1,EAVE); gut(4.85,8.1,4.85,4.75,EAVE); gut(4.85,4.75,0,4.75,EAVE);
  gut(0,-.1,26.2,-.1,EAVE); gut(26.2,3,23.85,3,EAVE);
  for(const c of [20.95,7.75])for(const [a,b] of [[c-2.9,c-1.75],[c+1.75,c+2.9]])plane([at(a,7.4,EAVE-.165),at(b,7.4,EAVE-.165),at(b,8.1,EAVE-.165),at(a,8.1,EAVE-.165)],uv('boards',0,.5,1,0),[0,-1,0]);
  detail(()=>{const top=EAVE+3.15*PITCH; cap([8,3.05,top],[20.7,3.05,top],'black',.13);
    for(const c of [20.95,7.75])cap([c,5.6,EAVE+2.9*PITCH],[c,9.92,EAVE+2.9*PITCH],'black',.13); cap([22.3,1.45,EAVE+1.55*PITCH],[26.22,1.45,EAVE+1.55*PITCH],'black',.13); cap([-.02,2.325,EAVE+2.425*PITCH],[7,2.325,EAVE+2.425*PITCH],'black',.13);});

  // Chimneys: a broad one on each side, four brick vaults across the top.
  for(const [u,v,q] of [[23.08,4.6,1],[5.62,4.9,-1]]){
    const a=u-.42,b=u+.42,c=v-.75,d=v+.75, r=[[b,d],[a,d],[a,c],[b,c]], T=8.6;
    r.forEach((p,i)=>{const s=side(...p,...r[(i+1)%4]);area(s,0,s.length,EAVE-.4,T,0,BRICK);box(s,-.05,s.length+.05,B+T-.12,B+T,0,.05,'jamb');});
    plane(r.map(p=>at(...p,T)),'dark'); void q;
    const n=6, w=(d-c)/4;
    for(let i=0;i<4;i++){const g=c+(i+.5)*w, pt=(t,rr)=>[g-rr*cos(t),T+.16+rr*sin(t)];
      for(const [e,f] of [[a-.04,-1],[b+.04,1]]){
        for(let j=0;j<n;j++){const [A,C]=[j*PI/n,(j+1)*PI/n], o=[pt(A,.12),pt(A,.2),pt(C,.2),pt(C,.12)];plane(o.map(([y,h])=>at(e,y,h)),uv('vous'),dir(f,0));}
        for(const [l,h] of [[g-.2,g-.12],[g+.12,g+.2]])plane([at(e,l,T),at(e,h,T),at(e,h,T+.16),at(e,l,T+.16)],'jamb',dir(f,0));
        plane([at(e-f*.1,g-.13,T),at(e-f*.1,g+.13,T),at(e-f*.1,g+.13,T+.29),at(e-f*.1,g-.13,T+.29)],'dark',dir(f,0));
      }
      for(let j=0;j<n;j++){const A=pt(j*PI/n,.2),C=pt((j+1)*PI/n,.2);plane([at(a-.04,...A),at(b+.04,...A),at(b+.04,...C),at(a-.04,...C)],'jamb',dir(0,-cos((j+.5)*PI/n),sin((j+.5)*PI/n)+.01));}
      for(const f of [-1,1])plane([at(a-.04,g+f*.2,T),at(b+.04,g+f*.2,T),at(b+.04,g+f*.2,T+.16),at(a-.04,g+f*.2,T+.16)],'jamb',dir(0,f));
    }
  }

  // Veranda: granite base, five brick piers, lattice parapets, a terrace above.
  {
    const [l,r,f]=VER, F=f+.22, s=side(r+.2,F,l,F), e=side(r+.2,5.6,r+.2,F);
    for(const t of [s,e]){area(t,0,t.length,-2.96,0,0,STONE);t.surface(0,t.length,B-5,B-2.96,0,uv('dim'));}
    plane([at(l,5.6,.002),at(r+.2,5.6,.002),at(r+.2,F,.002),at(l,F,.002)],uv('granite'));
    const c0=[l+.25,l+1.93,l+3.6,l+5.27,r-.25], v0=f-.25, h=.25;
    const post=(u,v,y,Y)=>{const q=[[u+h,v+h],[u-h,v+h],[u-h,v-h],[u+h,v-h]];q.forEach((p,i)=>{const t=side(...p,...q[(i+1)%4]);area(t,0,t.length,y,Y,0,BRICK);});};
    for(const [i,u] of c0.entries()){const Y=i===4?4.3:4.08; post(u,v0,0,2.72); post(u,v0,3.1,Y); block(u-.31,v0-.31,u+.31,v0+.31,Y,Y+.12,'stone',{under:'dim'});}
    post(r-.25,5.85,0,2.72);
    // White beams and ceiling, black gutter on the edge.
    plane([at(l,5.6,2.86),at(r,5.6,2.86),at(r,f,2.86),at(l,f,2.86)],'ceil',[0,-1,0]);
    block(l,f-.45,r,f-.05,2.72,2.88,'ceil',{under:'ceil'}); block(r-.45,5.6,r-.05,f-.05,2.72,2.88,'ceil',{under:'ceil'}); for(const u of c0.slice(1,4))block(u-.1,5.6,u+.1,f-.4,2.74,2.88,'ceil',{under:'ceil'});
    block(l,f-.06,r+.1,f+.06,2.87,3.02,'black',{under:'black'}); block(r-.06,5.6,r+.1,f,2.88,3.02,'black',{under:'black'});
    block(l,5.6,r,f,2.87,FLOOR2,'stone');
    // Parapets, open in the fourth bay below where the steps arrive.
    const para=(a,b,c,d,y,top)=>{ // a..b along u at v c..d, or along v when a and b are close
      const q=[[b,d],[a,d],[a,c],[b,c]];
      q.forEach((p,i)=>{const t=side(...p,...q[(i+1)%4]), L=t.length; if(L<.3)return; area(t,0,L,y,y+.1,0,BRICK);
        const n=max(1,Math.round(L)); for(let j=0;j<n;j++)put(t,j*L/n,(j+1)*L/n,B+y+.1,B+top,0,'lattice');});
      block(a-(b-a<.3?.05:0),c-(b-a<.3?0:.05),b+(b-a<.3?.05:0),d+(b-a<.3?0:.05),top,top+.12,'stone',{under:'dim'});
    };
    for(let i=0;i<4;i++){const a=c0[i]+h,b=c0[i+1]-h; if(i<3)para(a,b,v0-.1,v0+.1,0,.68); para(a,b,v0-.1,v0+.1,3.1,3.76);}
    para(r-.35,r-.15,6.1,v0-h,0,.68); para(r-.35,r-.15,5.6,v0-h,3.1,3.76);
    // Eight granite steps with steel rails.
    const n=8, rise=1.4/n, mid=(c0[3]+c0[4])/2, w=1.05;
    for(let i=1;i<=n;i++){const y=-(i-1)*rise-.002, a=F+(i-1)*.3, wide=i===n?w+.12:w; block(mid-wide,a-.02,mid+wide,a+.3,i===n?-3:y-rise-.02,y,'granite');
      for(const q of [-1,1])if(i<n)plane([at(mid+q*w,a-.02,-3),at(mid+q*w,a+.3,-3),at(mid+q*w,a+.3,y),at(mid+q*w,a-.02,y)],uv('blocks',0,.13,0,1),dir(q,0));}
    detail(()=>{for(const q of [-1,1]){const u=mid+q*(w-.12), y=v=>-(v-F)/.3*rise, V0=F+.1, V1=F+n*.3-.1;
      for(const h of [.5,.88])for(const [o,g] of [[-.02,-1],[.02,1]])plane([at(u+o,V0,y(V0)+h-.02),at(u+o,V1,y(V1)+h-.02),at(u+o,V1,y(V1)+h+.02),at(u+o,V0,y(V0)+h+.02)],'rail',dir(g,0));
      for(const h of [.5,.88])plane([at(u-.02,V0,y(V0)+h+.02),at(u+.02,V0,y(V0)+h+.02),at(u+.02,V1,y(V1)+h+.02),at(u-.02,V1,y(V1)+h+.02)],'rail');
      for(const v of [V0,(V0+V1)/2,V1])block(u-.02,v-.02,u+.02,v+.02,y(v)-.18,y(v)+.88,'rail');}});
  }

  // Porch on the east side: a thick wall on the left, a lean-to roof, a dark ramp.
  {
    const a=23.1, b=25.2, c=3.3, d=3.9;
    const w=side(b,d,a,d), f=side(b,c,b,d), i=side(a,c,b,c);
    for(const [t,l] of [[w,0],[f,0],[i,0]]){const L=t===w?t.length-.38:t.length;area(t,l,L,0,2.83,0,BRICK);area(t,l-.03,L,-1.48,0,.03,STONE);t.surface(l,L,B-4,B-1.48,.03,uv('dim'));t.cap(l,L,B,0,.03,uv('stone'));if(t!==i)moulded(t,L,0);else area(t,l,L,2.83,3.24,0,BRICK);}
    const o=25.75, y=u=>3.62-(u-a)*.15, T=[[a,2.38],[o,2.38],[o,4.12],[a,4.12]];
    plane(T.map(([u,v])=>at(u,v,y(u))),uv('roof',0,.7,1,0)); plane(T.map(([u,v])=>at(u,v,y(u)-.2)),uv('boards'),[0,-1,0]);
    for(const [p,q,g] of [[T[1],T[2],dir(1,0)],[T[2],T[3],dir(0,1)],[T[0],T[1],dir(0,-1)]]){plane([at(...p,y(p[0])-.2),at(...q,y(q[0])-.2),at(...q,y(q[0])-.08),at(...p,y(p[0])-.08)],'larch',g);plane([at(...p,y(p[0])-.09),at(...q,y(q[0])-.09),at(...q,y(q[0])+.01),at(...p,y(p[0])+.01)],'black',g);}
    // Wall over the brick mass and the floor of the porch.
    plane([at(a,c,3.24),at(b,c,3.24),at(b,d,3.24),at(a,d,3.24)],'jamb');
    block(a,2.4,b,c,-3,-.002,'stone',{top:'granite'});
    const X=27.4; plane([at(b,2.45,0),at(X,2.45,-.42),at(X,3.95,-.42),at(b,3.95,0)],'ramp');
    for(const [v,g] of [[2.45,-1],[3.95,1]])plane([at(b,v,-1.6),at(X,v,-1.6),at(X,v,-.42),at(b,v,0)],'dark',dir(0,g)); plane([at(X,2.45,-1.6),at(X,3.95,-1.6),at(X,3.95,-.42),at(X,2.45,-.42)],'dark',dir(1,0));
  }
  // Basement door under the west wing, air bricks of the cellar.
  {
    const s=front[1], a=1.22, b=2.28; put(s,a,b,B-2.2,B-.22,.045,'door1'); box(s,a-.1,a,B-2.25,B-.12,.03,.09,'white'); box(s,b,b+.1,B-2.25,B-.12,.03,.09,'white'); box(s,a,b,B-.22,B-.12,.03,.09,'white');
    detail(()=>{const vent=(t,c,y=-.42)=>{for(const [l,r,p,q] of [[c-.19,c+.19,y+.3,y+.36],[c-.19,c+.19,y-.06,y],[c-.19,c-.13,y,y+.3],[c+.13,c+.19,y,y+.3]])box(t,l,r,B+p,B+q,.03,.06,'white');t.surface(c-.13,c+.13,B+y,B+y+.3,.035,uv('dark'));};
      vent(bay,1.05); const t=side(VER[1]+.2,VER[2]+.19,VER[0],VER[2]+.19); vent(t,4.2,-.7); vent(t,6.2,-.7);});
  }
  // Rainwater pipes, black, with a swan neck under the gutter.
  const pipe=(s,g,out,from,to=EAVE)=>detail(()=>{
    box(s,g-.05,g+.05,B+from,B+2.7,.06,.16,'black'); box(s,g-.05,g+.05,B+3.3,B+to-.55,.06,.16,'black'); box(s,g-.07,g+.07,B+2.65,B+3.35,.13,.26,'black');
    const p=(o,y,d)=>s.p(g+o,B+y,d), w=s.p(0,0,1).map((c,i)=>c-s.p(0,0,0)[i]), r=s.p(1,0,0).map((c,i)=>c-s.p(0,0,0)[i]), y=to-.55, Y=to-.17;
    plane([p(-.05,y,.16),p(.05,y,.16),p(.05,Y,out),p(-.05,Y,out)],'black',[w[0],-.5,w[2]]); for(const q of [-1,1])plane([p(q*.05,y,.06),p(q*.05,y,.16),p(q*.05,Y,out),p(q*.05,Y,out-.1)],'black',r.map(c=>c*q));
  });
  pipe(bay,2,.55,-1.1); pipe(side(23.5,3.8,23.5,5.4),.1,.35,-.35); pipe(side(5.45,7.5,5.45,5.65),.1,.55,-1.6); pipe(side(10.05,5.6,10.05,7.5),.12,.55,FLOOR2+.1); pipe(side(.6,.5,25.6,.5),12,.55,.5); pipe(side(.6,.5,25.6,.5),24.6,.55,.5);

  const asset=await pack(k,png), local=r=>r.map(([a,b])=>[a-x,b-z]);
  const rect=(u,v,a,b)=>[P(a,b),P(u,b),P(u,v),P(a,v)], body=(u,v,a,b,h,low=-4.5)=>({pts:local(rect(u,v,a,b)),low:B+low,h:B+h});
  const [l,r,f]=VER, st=(l+5.27+r-.25)/2;
  const coll=[body(.6,.5,23.5,4.15,EAVE),body(5.3,4.15,23.3,5.6,EAVE),body(23.1,.5,25.6,2.4,EAVE),body(18.65,5.6,23.25,7.5,EAVE),body(19.2,7.5,22.7,9.3,E2),body(5.45,5.6,10.05,7.5,EAVE),body(6,7.5,9.5,9.3,E2),
    body(5,1.6,23.4,4.5,7.4,EAVE),body(19.9,4.5,22,9.7,7.2,EAVE),body(6.7,4.5,8.8,9.7,7.2,EAVE),
    body(22.6,3.8,23.5,5.4,8.9),body(5.2,4.15,6.05,5.65,8.9),
    body(l,5.6,r+.2,f+.22,0),body(l,f-.4,l+5,f-.1,.8),body(l,5.6,r,f,3.1,2.8),body(l,f-.4,r,f-.1,3.88,3.1),body(r-.4,5.6,r-.1,f,3.88,3.1),
    ...[l+.25,l+1.93,l+3.6,l+5.27,r-.25].map(u=>body(u-.25,f-.5,u+.25,f,4.1)),
    ...[1,2,3,4,5,6,7,8].map(i=>body(st-1.05,f+.2+(i-1)*.3,st+1.05,f+.22+i*.3,-(i-1)*1.4/8)),
    body(23.1,3.3,25.2,3.9,3.3),body(23.1,2.4,25.2,3.3,0),body(23.1,2.4,25.7,4.1,3.4,3.05),
    ...[0,1,2,3].map(i=>body(25.2+i*.55,2.45,25.75+i*.55,3.95,-.1-i*.1))];
  const red=0x6f4c42, far=[farBlock(local(rect(0.6,.5,25.6,4.2)),B+7,red),farBlock(local(rect(5.4,4.2,10,9.3)),B+7,red),farBlock(local(rect(18.7,4.2,23.4,9.3)),B+7,red),farBlock(local(rect(10,4.2,18.7,7.9)),B+4.6,red),farBlock(local(rect(22.6,3.8,23.5,5.4)),B+8.9,red)];
  return {asset,coll,far};
}
