// Jeongdok Public Library in Hwa-dong, the former Gyeonggi High School of 1938:
// reinforced concrete, three storeys, long wings one behind the other.
// Sources: OpenStreetMap ways 258903074, 258903212, 301281508 and 776557686 to
// 776557690 (plans of the three wings and the corridors), 776557666 (basin); one
// photograph on Wikimedia Commons (Jeongdok public library.jpg), square on to the
// front. Storeys, windows, piers, towers, porch, lettering and fountain were measured
// in it with the mapped plan as scale. Encyclopaedic texts for year and structure.
// Estimates: ends and backs of the wings, all of the second and third wing beyond
// plan and storeys (they repeat the front in a simpler form), depth of the porch and
// of the raised middle, roofs, corridors' openings, the side block in the first court,
// lit rooms, the shape of the lawn wall. No corridor between second and third wing is
// mapped, so none is drawn. The yellow is taken duller than in the photograph.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,round,hypot,cos,sin,PI,abs}=Math;
// Frames of the wings: a to the east from the middle of the south wall, b out to the south.
const frame=([wx,wz],[ex,ez])=>{const l=hypot(ex-wx,ez-wz),u=[(ex-wx)/l,(ez-wz)/l],m=[(wx+ex)/2,(wz+ez)/2];
  return (a,b)=>[m[0]+u[0]*a-u[1]*b,m[1]+u[1]*a+u[0]*b];};
const P1=frame([393.8,-1600.2],[495.7,-1610.1]), P2=frame([394.8,-1635.9],[486.7,-1645.4]), P3=frame([384.8,-1665.2],[478.5,-1673.2]);
// Floor levels in metres over the sea.
const F1=51.5, F2=52.3, F3=54.95, STOREY=4.02, SILL=1.25, HEAD=3.27, TOP=13.1, DECK=12.3;
const RING1=[[51.2,0],[-51.2,0],[-51.2,-16.5],[-39.75,-16.5],[-39.75,-12.05],[-2.8,-12.05],[-2.8,-17.8],[9.2,-17.8],[9.2,-12.05],[39.95,-12.05],[39.95,-17],[51.2,-17]];
const RING2=[[46.2,0],[-46.2,0],[-46.2,-21.6],[-37.6,-21.6],[-37.6,-15.9],[-1.8,-15.9],[-1.8,-21],[6,-21],[6,-15.9],[39.6,-15.9],[39.6,-21.3],[46.2,-21.3]];
const RING3=[[47,0],[-47,0],[-47,-15.2],[-34.4,-15.2],[-34.4,-11.85],[47,-11.85]];
const SIDE=[[-7,-20.2],[-25.9,-20.2],[-25.9,-28.7],[-7,-28.7]];
const LINK=[-.5,-35.9,3,-17.7], EAST=[45.4,-36.3,47.7,-16.9];
const rect=(a,b,A,B)=>[[A,B],[a,B],[a,b],[A,b]];                // clockwise on a map, south side first
const BASIN=[1.03,34.4,4.38,5.2], LAWN=50.02;

export function place(heightAt) {
  const [x,z]=P1(0,-38).map(fix), g=heightAt(x,z), pin=P1(0,3), pts=(P,...r)=>rect(...r).map(p=>P(...p).map(fix));
  return {
    id:'jeongdok-library',near:500,name:'정독도서관',english:'Jeongdok Public Library',gu:'종로구',x,z,h:fix(F3+TOP-g),r:80,
    base:fix(-g),
    tile:'0_-4',
    // The grid had a hill in the first court and a slope under the fountain.
    levels:LEVELS,
    parcels:[
      {index:437,was:16.7,h:9,tint:[176,166,134],at:P1(20,-6).map(fix),key:'6a5657c872e75927cfce85bd345d4fa8f226577d3be43193e9af3c2945038833',pts:pts(P1,-40,-9.5,40,-2.5)},
      {index:435,was:12,h:9,tint:[176,166,134],at:P2(20,-8).map(fix),key:'5feecc0ec98ac9da6fc1f1d7a236162edc0f651b9684c6771cf7bb81c5fc7090',pts:pts(P2,-38,-13,38,-3)},
      {index:430,was:12,h:9,tint:[176,166,134],at:P3(20,-6).map(fix),key:'11aea1fdac86782b9f55f86366c9198ab15349da9d55a0d2b5c4a813d904a5cb',pts:pts(P3,-40,-9.5,40,-2.5)},
      {index:436,was:12.6,h:9,tint:[176,166,134],at:P1(-16,-24).map(fix),key:'06e833ab735f8bfa0bebace5e18927b520b7c9b18daa705d1e75011a1245796c',pts:pts(P1,-23,-26.6,-10,-22.4)}],
    bare:[['0_-4',[430,435,436,437]]],
    hidden:[{index:438,key:'47227802a2478962ace31963d5a2b569217f5892dcb55ad4e83155e75f64e41e'}],
    pins:[{x:fix(pin[0]),z:fix(pin[1]),h:14,name:'정독도서관',english:'Jeongdok Public Library'}],
  };
}
const LEVELS=[[410,-1640,54,51.5],[410,-1630,53.6,51.3],[420,-1630,53.7,51.25],[410,-1620,53.5,51.25],[420,-1620,53.6,51.2],[430,-1620,53.7,51.2],[420,-1610,53.6,51.2],[430,-1610,53.7,51.2],
  [440,-1580,49.7,49.3],[450,-1580,49.8,49.3],[460,-1580,49.8,49.4],[440,-1570,49,48.95],[450,-1570,49,48.95],[440,-1560,48.3,48.7],[450,-1560,48.3,48.7],[460,-1560,48.3,48.7]];

// Name over the porch as in the photograph, on a 16 unit grid.
const HANJA=['22 d2/72 7d/77 b7/47 4d/1d dd','21 41/03 63/25 55/27 57/29 59 5d 2d 29/81 e1/b0 b3/83 e3/75 f5/87 e7 eb 8b 87/89 e9/9c 7e/dc fe',
  '11 e1 ee 1e 11/53 a3 a5 55 53/37 c7/49 b9 bc 4c 49/75 77/6b 9b','32 c2 c6/14 e4/36 c6/70 78/28 d8/3a ca ce 3e 3a/3c cc','40 13/40 73/34 54/26 66 6a 26/28 68/26 2d 6c/5a 7e/b0 b2/85 82 f2 f5/95 9e/95 e5 e8 98/9a ea ee 9e'];

export async function build(site) {
  const k=kit(site,[['cream',[193,188,169]],['trim',[176,172,157]],['shade',[128,125,114]],['yellow',[170,151,106]],['bronze',[58,50,42]],['frame',[44,60,56]],['granite',[134,131,125]],
    ['bowl',[196,197,194]],['pool',[126,145,153]],['deck',[118,121,115]],['brick',[104,72,63]],['lawn',[112,110,72]],['steel',[146,149,150]]],.85,256);
  const {cell,uv,png,strip,face,put,box,detail,roof}=k, {x,z,base:B}=site;
  const Y=v=>B+v;

  // ---------------------------------------------------------------- textures
  const grain=(i,j,s=1)=>1+s*(.035*(hash(i,j)-.5)+.03*(hash(i>>2,(j>>2)+31)-.5)+.03*(hash(i>>4,(j>>4)+77)-.5));
  // Painted render, 5.5 by 5.5 m.
  cell('render',0,0,110,110,(u,v,i,j)=>pair([195,190,170].map(c=>c*grain(i,j)),[5,5,5]));
  // A broad pier over its full height: a line under the head, rain marks, soiled foot.
  cell('pier',112,0,30,234,(u,v,i,j)=>{const run=.05*hash(i>>1,4)*max(0,1-v*2.2), foot=.13*max(0,(v-.93)/.07);
    return pair([197,192,172].map(c=>c*grain(i,j)*(1-run-foot)),[5,5,5]);});
  // Yellow field between two windows, 1.8 by 2 m, with a flat sill course.
  cell('field',144,0,54,60,(u,v,i,j)=>pair([170,151,106].map(c=>c*grain(i,j,1.2)*(j===7?.76:j<7?1.05:1-.05*hash(i>>1,8)*(1-v))),[5,4,3]));
  // Yellow parapet over the windows, 6 by 1.85 m.
  cell('parapet',200,0,180,54,(u,v,i,j)=>pair([170,151,106].map(c=>c*grain(i,j,1.2)*(j===8?.74:j<8?1.06:1-.07*hash(i>>1,9)*max(0,1-v*1.6))),[5,4,3]));
  // Windows, 1.8 by 2.02 m: two sashes, bar at two fifths. White blinds, some rooms lit.
  for(let n=0;n<6;n++)cell('w'+n,144+n*56,62,54,62,(u,v,i,j)=>{
    const edge=i<2||i>47||j<2||j>55, post=i===24||i===25, bar=j>21&&j<25, lit=n===2||n===5;
    if(edge||bar)return pair([42,60,56],lit?[20,20,16]:[4,5,5]);
    if(post)return pair(j<22?[176,180,176]:[52,68,64],lit?[30,28,22]:[5,6,6]);
    const up=j<22, half=i<25?0:1, drop=[1,1,.55,0,1.75,1][n]+(n===4&&half?-.4:0), y=up?j/22:1+(j-25)/31;
    if(y<drop)return pair(mix([172,175,172],[150,155,155],.5*hash(i>>2,n)+.4*v).map(c=>c*(up?1:.94)),lit?mix([196,172,126],[164,138,96],v):[9,11,12]);
    let day=mix([92,102,112],[58,66,74],v*.8+.2*u); if(!up&&hash(half,n)>.5)day=mix(day,[126,134,140],.22);
    return pair(day,lit?mix([176,150,104],[96,78,52],v):[7,10,14]);
  });
  // Glass behind the arch, 3.75 by 3.85 m.
  cell('door',382,0,110,60,(u,v,i,j)=>{
    const X=abs(u-.5)*3.75, H=(1-v)*3.85, fr=abs(H-2.05)<.05||H<.1||abs(X-1.12)<.045||X<.03&&H<2.05||abs(X-.56)<.03&&H>2.05;
    if(fr)return pair([70,74,76],[26,24,20]);
    if(X<.14&&X>.09&&H>.8&&H<1.3)return pair([140,142,140],[60,56,46]);
    return pair(mix([54,60,68],[30,33,38],v+.15*hash(i>>3,j>>4)),H>2.05?[92,78,54]:mix([150,126,86],[84,68,46],v));
  });
  // Outdoor units of the air conditioning, .95 by .8 m.
  cell('unit',144,126,54,46,(u,v,i,j)=>{const d=hypot(i-18,j-21);return pair(d<15?(d%4<1.6||d<3?[96,98,98]:[42,44,46]):i>38&&j%4<1?[140,142,140]:[176,177,173],[4,4,4]);});
  // Grey felt of the flat roofs, 9 by 6 m.
  cell('roof',200,126,120,80,(u,v,i,j)=>pair([120,123,117].map(c=>c*(i%29===0?.88:1)*(.93+.1*hash(i>>3,j>>3)+.05*hash(i,j))),[4,4,4]));
  // Granite blocks of the basin, 2.4 by .6 m.
  cell('blocks',322,126,120,34,(u,v,i,j)=>pair([136,133,127].map(c=>c*(i%39===0||j===17?.7:.88+.14*hash(floor(i/39),floor(j/17))+.1*hash(i,j))),[4,4,4]));
  cell('bricks',322,162,120,40,(u,v,i,j)=>{const r=j>>2,q=(i+(r%2)*5)%10;return pair(q===0||j%4===3?[116,104,94]:[106,72,62].map(c=>c*(.84+.3*hash(floor((i+(r%2)*5)/10),r))),[4,4,4]);});
  cell('grass',0,126,110,80,(u,v,i,j)=>pair(mix([98,102,62],[136,124,84],.5*hash(i>>1,j>>1)+.5*hash(i>>3,j>>3)),[4,4,3]));

  // ------------------------------------------------------------------- tools
  let seed=0;
  const pane=()=>'w'+floor(hash(++seed,3)*6);
  const tile=(s,l,r,y,Y1,d,name,w,h)=>{for(let a=l;a<r-.02;a+=w)for(let b=y;b<Y1-.02;b+=h){const c=min(r,a+w),e=min(Y1,b+h);put(s,a,c,b,e,d,name,0,(c-a)/w,0,(e-b)/h);}};
  // Pier without its hidden faces.
  const pier=(s,l,r,y,top,d,name='pier',D=-.22)=>{s.surface(l,r,y,top,d,uv(name,0,1,1,0));s.cap(l,r,top,D,d,uv('trim'));const c=uv(name,0,.2,1,0);s.end(l,y,top,D,d,c);s.end(r,y,top,d,D,c);};
  // Wall of a wing between l and r with n pairs of windows; piers of 2 m stand between and at the marked ends.
  const wall=(s,l,r,F,{floors=3,top=TOP,first=true,last=true,wrapL=0,wrapR=0,n,full}={})=>{
    const f=Y(F), L=l+(first?2:0), R=r-(last?2:0); n??=max(1,round((R-L+2)/6.23));
    const pitch=(R-L+2)/n, clear=pitch-2, w=min(1.8,(clear-.5)/2), mid=clear-2*w, head=f+(floors-1)*STOREY+HEAD;
    s.surface(l-wrapL,r+wrapR,f-3.6,f+.4,.05,uv('shade')); s.cap(l,r,f+.4,-.02,.05,uv('trim'));
    for(let i=0;i<n;i++){
      const a=L+i*pitch,b=a+clear;
      put(s,a,b,f+.4,f+SILL,0,'field',0,1,.05,.45);
      for(let j=0;j<floors;j++){const y=f+j*STOREY; for(const [p,q] of [[a,a+w],[b-w,b]])put(s,p,q,y+SILL,y+HEAD,full?-.2:0,pane()); if(j<floors-1)put(s,a,b,y+HEAD,y+STOREY+SILL,0,'field');}
      // Real reveals on the front. Elsewhere the windows lie behind the piers only.
      if(full)for(let j=0;j<floors;j++){const y=f+j*STOREY; s.cap(a,b,y+SILL,-.2,0,uv('trim')); s.cap(a,b,y+HEAD,0,-.2,uv('shade'));}
      pier(s,a+w,b-w,f,head+.72,.16,'pier',full?-.22:0);
      if(full){const c=(a+b)/2; pier(s,c-.34,c+.34,head+.22,head+.75,.2,'render',.16); pier(s,b-.02,b+.14,f,head+1.02,.17,'pier',0);} // cap of the slim pier, step beside the broad one
      if(i<n-1)pier(s,b,b+2,f,min(f+top-.3,head+1.18),.32,'pier',full?-.22:0);
    }
    if(first)pier(s,l-wrapL,l+2,f,head+1.18,.32); if(last)pier(s,r-2,r+wrapR,f,head+1.18,.32);
    tile(s,l,r,head,f+top,0,'parapet',6,1.85);
    detail(()=>{box(s,l,r,f+top-.26,f+top,0,.05,'yellow');});
  };
  const coping=(s,F,top,c='trim',d=.05)=>{const f=Y(F),n=s.length;s.cap(0,n,f+top,-.3,d,uv(c));};
  const block=(P,ring,F,{floors=3,top=TOP,deck=DECK,skip=[]}={})=>{
    const pts=ring.map(p=>P(...p)), n=pts.length, turn=i=>{const [p,q,r]=[ring[(i+n-1)%n],ring[i],ring[(i+1)%n]];return (q[0]-p[0])*(r[1]-q[1])-(q[1]-p[1])*(r[0]-q[0]);};
    const sign=Math.sign(ring.reduce((s,_,i)=>s+turn(i),0));
    ring.forEach((_,i)=>{
      const p=pts[i],q=pts[(i+1)%n],s=strip(p,q),len=s.length,oL=turn(i)*sign>0,oR=turn((i+1)%n)*sign>0;
      coping(s,F,top); strip(q,p).surface(0,len,Y(F)+deck,Y(F)+top,.3,uv('shade'));
      if(skip.includes(i))return;
      if(len<5.4){s.surface(0,len,Y(F)-3.6,Y(F)+.4,.05,uv('shade'));tile(s,0,len,Y(F)+.4,Y(F)+top-1.85,0,'render',5.5,5.5);tile(s,0,len,Y(F)+top-1.85,Y(F)+top,0,'parapet',6,1.85);}
      else wall(s,0,len,F,{floors,top,wrapL:oL?.32:0,wrapR:oR?.32:0});
    });
    roof(pts,Y(F)+deck,uv('deck').slice(0,3));
  };

  // -------------------------------------------------------------- the wings
  block(P1,RING1,F1,{skip:[0]}); block(P2,RING2,F2); block(P3,RING3,F3); block(P1,SIDE,F1,{top:12.6,deck:12.1});
  // Corridors: two storeys in the middle, one at the east end.
  for(const [r,floors,top] of [[LINK,2,7.9],[EAST,1,3.6]]){
    const [a,b,A,Bb]=r, f=Y(F1);
    for(const [p,q] of [[[a,Bb],[a,b]],[[A,b],[A,Bb]]]){
      const s=strip(P1(...p),P1(...q)), n=round(s.length/3.05), w=s.length/n;
      s.surface(0,s.length,f-3.6,f+SILL,0,uv('cream'));
      for(let j=0;j<floors;j++){const y=f+j*STOREY,up=j<floors-1?y+STOREY+SILL:f+top;
        tile(s,0,s.length,y+HEAD,up,0,'render',5.5,5.5); s.cap(0,s.length,y+SILL,-.15,0,uv('trim')); s.cap(0,s.length,y+HEAD,0,-.15,uv('shade'));
        for(let i=0;i<n;i++)put(s,i*w+.4,(i+1)*w-.4,y+SILL,y+HEAD,-.15,pane());}
      for(let i=0;i<=n;i++)pier(s,max(0,i*w-.42),min(s.length,i*w+.42),f+SILL-.2,f+top-.5,.06,'pier',-.16);
      box(s,0,s.length,f+top-.3,f+top,-.1,.12,'trim');
    }
    const e=strip(P1(a,b),P1(A,b)); e.surface(0,e.length,f-3.6,f+top,0,uv('render'));
    roof(rect(a,b,A,Bb).map(p=>P1(...p)),f+top,uv('deck').slice(0,3));
  }
  // Plant and flues on the roofs.
  const crate=(P,[a,b,A,Bb],F,y,h,c,t=c)=>{const r=rect(a,b,A,Bb).map(p=>P(...p));r.forEach((p,i)=>{const s=strip(p,r[(i+1)%4]);s.surface(0,s.length,Y(F)+y,Y(F)+y+h,0,uv(c));});roof(r,Y(F)+y+h,uv(t).slice(0,3));};
  crate(P1,[-21.4,-3.4,-20.5,-2.5],F1,DECK,2.4,'yellow','trim');
  for(const [P,a,b,F] of [[P1,-27,-3,F1],[P1,-24.6,-3,F1],[P1,24,-3,F1],[P1,26.4,-3,F1],[P2,-20,-8,F2],[P2,14,-8,F2],[P2,17,-8,F2],[P3,-12,-6,F3],[P3,22,-6,F3]])crate(P,[a,b,a+1.7,b+1],F,DECK,1.35,'grey','steel');
  crate(P1,[0,-16.6,7,-13],F1,DECK,2.6,'cream','deck'); crate(P2,[-1,-20,5.2,-15],F2,DECK,2.6,'cream','deck');

  // ------------------------------------------------------- front of the 1938 wing
  const s=strip(P1(51.2,0),P1(-51.2,0)), S=a=>51.2-a, f=Y(F1), C=7.6;
  wall(s,0,S(C),F1,{last:false,wrapL:.32,n:7,full:1}); wall(s,S(-C),102.4,F1,{first:false,wrapR:.32,n:7,full:1});
  const at=(a,b,y)=>{const [u,w]=P1(a,b);return [u,Y(F1)+y,w];};
  s.surface(S(C),S(-C),f-3.6,f+.4,.05,uv('shade'));
  // Opening of a window in a flat wall at depth d.
  const windows=(l,r,a,b,y,top,d,floors)=>{ // wall l..r, opening a..b
    const X=q=>(q-l)/5.5; let low=y;
    const patch=(p,q,m,M)=>{if(q-p>.02&&M-m>.02){const e=(M-m)/5.5,v=min(1-e,(m%5.5)/5.5);put(s,p,q,f+m,f+M,d,'render',X(p),X(q),v,v+e);}};
    for(const j of floors){const m=j*STOREY+SILL,M=j*STOREY+HEAD; patch(l,r,low,m); patch(l,a,m,M); patch(b,r,m,M);
      put(s,a,b,f+m,f+M,d-.22,pane()); s.cap(a,b,f+m,d-.22,d,uv('trim')); s.cap(a,b,f+M,d,d-.22,uv('shade')); s.end(a,f+m,f+M,d,d-.22,uv('trim')); s.end(b,f+m,f+M,d-.22,d,uv('trim')); low=M;}
    for(;low<top-.02;){const e=min(top,low+4);patch(l,r,low,e);low=e;}
  };
  for(const q of [-1,1]){
    const span=(a,b)=>q>0?[S(b),S(a)]:[S(-a),S(-b)];
    // Shoulder: pier with a low step on its inner side, then a panel with one window a storey.
    const [l,r]=span(6,7.6); pier(s,l,r,f,f+14.1,.5,'pier',-.4); const [l2,r2]=span(5.8,6); pier(s,l2,r2,f,f+13.9,.34,'pier',-.4);
    const [l3,r3]=span(4.27,5.8); windows(l3,r3,l3+.06,r3-.06,.4,13.75,.12,[0,1,2]); s.cap(l3,r3,f+13.75,-.4,.12,uv('trim'));
    detail(()=>box(s,l3,r3,f+13.5,f+13.75,.12,.16,'trim'));
    // Panels between the towers.
    const [l4,r4]=span(.31,2.23); windows(l4,r4,l4+.03,r4-.03,4.9,13,.12,[1,2]); s.cap(l4,r4,f+13,.06,.12,uv('trim')); s.surface(l4,r4,f+13,f+16.2,.06,uv('render',0,.35,1,.42));
    box(s,l4,r4,f+15.75,f+16.2,.06,.14,'cream');
    // Eight sided towers.
    const o=[[2.25,-1.6],[2.25,.35],[2.72,.82],[3.83,.82],[4.3,.35],[4.3,-1.6]].map(([a,b])=>[a*q,b]), O=q>0?[...o].reverse():o, T=16.65;
    for(let i=0;i<O.length;i++){const c=strip(P1(...O[i]),P1(...O[(i+1)%6])),n=c.length;put(c,0,n,f,f+T-.2,0,'pier',.1,.1+min(.9,n/2),0,1);c.surface(0,n,f+T-.2,f+T,.05,uv('cream'));c.cap(0,n,f+T-.2,.05,0,uv('shade'));c.cap(0,n,f+T,0,.05,uv('trim'));}
    roof(O.map(p=>P1(...p)),f+T,uv('trim').slice(0,3));
    // Back of the shoulder over the roof.
    const [a0,a1]=[4.2,7.6].map(a=>a*q).sort((a,b)=>a-b), bk=strip(P1(a0,-.4),P1(a1,-.4)); bk.surface(0,bk.length,f+DECK,f+13.75,0,uv('cream'));
    for(const a of [a0,a1]){const e=a===a1?strip(P1(a,-.4),P1(a,.1)):strip(P1(a,.1),P1(a,-.4));e.surface(0,.5,f+13,f+13.75,0,uv('cream'));}
  }
  pier(s,S(.31),S(-.31),f+4.9,f+16.5,.42,'pier',-.4); detail(()=>box(s,S(.33),S(-.33),f+15.72,f+15.78,.4,.45,'shade'));
  // The raised middle seen from the roof.
  {const r=rect(-4.25,-2.6,4.25,.05).map(p=>P1(...p));for(const i of [1,2,3]){const e=strip(r[i],r[(i+1)%4]);tile(e,0,e.length,f+DECK,f+16.2,0,'render',5.5,5.5);}roof(r,f+16.2,uv('deck').slice(0,3));}

  // Porch with its round arch.
  {
    const W=5.25, D=2.6, H=5.3, R=1.875, SP=1.97, G=.6, n=14;
    const t=(a,y)=>uv('render',abs(a)/5.5,1,1-y/5.5,0)[0], q4=l=>face(l.map(([a,y])=>at(a,D,y)),l.map(p=>t(...p)));
    for(const [l,r] of [[-W,-R],[R,W]])q4([[l,0],[r,0],[r,SP],[l,SP]]);
    const pt=i=>{const w=PI-PI*i/n;return [R*cos(w),SP+R*sin(w)];};
    q4([[-W,SP],[-R,SP],[-R,H],[-W,H]]); q4([[R,SP],[W,SP],[W,H],[R,H]]);
    for(let i=0;i<n;i++){const [a,y]=pt(i),[A,Y1]=pt(i+1); q4([[a,y],[A,Y1],[A,H],[a,H]]);
      face([at(a,D,y),at(a,D-G,y),at(A,D-G,Y1),at(A,D,Y1)],uv('shade'));}
    // Reveals, sill, glass.
    face([at(-R,D,0),at(-R,D-G,0),at(-R,D-G,SP),at(-R,D,SP)],uv('trim')); face([at(R,D-G,0),at(R,D,0),at(R,D,SP),at(R,D-G,SP)],uv('trim'));
    face([at(-R,D-G,0),at(-R,D,0),at(R,D,0),at(R,D-G,0)],uv('granite'));
    const g=(a,y)=>uv('door',a/(2*R)+.5,1,1-y/3.85,0)[0], gl=l=>face(l.map(([a,y])=>at(a,D-G,y)),l.map(p=>g(...p)));
    gl([[-R,0],[R,0],[R,SP],[-R,SP]]);
    for(let i=0;i<n/2;i++){const [a,y]=pt(i),[A,Y1]=pt(i+1); i<n/2-1?gl([[a,y],[-a,y],[-A,Y1],[A,Y1]]):gl([[a,y],[-a,y],[0,Y1]]);}
    detail(()=>{ // moulding and door frames
      const m=[[R,0],...Array.from({length:n+1},(_,i)=>pt(n-i)),[-R,0]], o=m.map(([a,y])=>{const r=R+.11;return y<=SP?[a<0?-r:r,y]:[a*r/R,SP+(y-SP)*r/R];});
      for(let i=1;i<m.length;i++){const [p,q]=[m[i-1],m[i]],[P_,Q]=[o[i-1],o[i]]; if(hypot(p[0]-q[0],p[1]-q[1])<.01)continue;
        face([at(...[p[0],D+.05,p[1]]),at(P_[0],D+.05,P_[1]),at(Q[0],D+.05,Q[1]),at(q[0],D+.05,q[1])],uv('granite'));
        face([at(P_[0],D+.05,P_[1]),at(P_[0],D,P_[1]),at(Q[0],D,Q[1]),at(Q[0],D+.05,Q[1])],uv('granite'));}
      const e=strip(P1(R,D-G),P1(-R,D-G));for(const [a,b,y,Y1] of [[0,2*R,2,2.1],[.71,.8,.05,2],[2.95,3.04,.05,2],[1.83,1.92,.05,2]])box(e,a,b,f+y,f+Y1,0,.07,'frame');
    });
    // Sides and flat roof.
    for(const [a,b] of [[[W,0],[W,D]],[[-W,D],[-W,0]]]){const e=strip(P1(...a),P1(...b));e.surface(0,D,f,f+H,0,uv('render',0,.47,1,.04));e.surface(0,D,f-3,f,0,uv('shade'));}
    const e=strip(P1(W,D),P1(-W,D)); e.surface(0,2*W,f-3,f,0,uv('shade'));
    face([at(-W,0,H),at(-W,D,H),at(W,D,H),at(W,0,H)],uv('trim'));
    // Name, read from the left.
    HANJA.forEach((c,i)=>{const o=(i-2)*1.57,m=.46/14;for(const d of c.split('/'))for(const q of signStrips(d,.55))face(q.map(([u,v])=>at(o+(u-7.5)*m,D+.03,4.5+(v+7.5)*m)),uv('bronze'));});
    // Steps between two granite blocks.
    for(let i=0;i<3;i++){const y=-.14*i, d=D+.36*(i+1); face([at(-3.3,D,y),at(-3.3,d,y),at(3.3,d,y),at(3.3,D,y)],uv('granite')); face([at(-3.3,d,y-.14),at(3.3,d,y-.14),at(3.3,d,y),at(-3.3,d,y)],uv('granite'));}
    for(const q of [-1,1]){const [l,r]=q>0?[3.3,4.8]:[-4.8,-3.3]; const h=strip(P1(r,D),P1(l,D)); box(h,0,1.5,f-1.2,f+.62,-.1,1.1,'granite'); box(h,-.06,1.56,f+.62,f+.74,-.1,1.16,'trim');}
    // Flag poles on the porch.
    detail(()=>{for(const a of [-2.25,0,2.35]){const r=.045,c=[0,1,2,3].map(i=>P1(a+r*[1,0,-1,0][i],1.2+r*[0,1,0,-1][i]));c.forEach((p,i)=>strip(p,c[(i+1)%4]).surface(0,hypot(p[0]-c[(i+1)%4][0],p[1]-c[(i+1)%4][1]),f+H,f+11.9,0,uv('steel')));}});
  }
  // Outdoor units before the ground floor.
  for(const a of [-46,-44.4,-38.8,-36.6,-31.6,-24.2,20.2,31.8,37.4,39,45])for(const y of a===-38.8||a===39?[-.3,.55]:[-.3]){box(s,S(a+.48),S(a-.48),f+y,f+y+.8,.4,.75,'pale');put(s,S(a+.48),S(a-.48),f+y,f+y+.8,.756,'unit');}

  // ---------------------------------------------------------------- fountain
  {
    const [a0,b0,w,d]=BASIN, top=49.47-F1, low=-4.4, r=rect(a0-w,b0-d,a0+w,b0+d), T=.75, inn=rect(a0-w+T,b0-d+T,a0+w-T,b0+d-T);
    r.forEach((p,i)=>{const e=strip(P1(...p),P1(...r[(i+1)%4])),n=e.length;
      tile(e,0,n,f+top-.9,f+top-.3,-.12,'blocks',2.4,.6); e.surface(0,n,f+low,f+top-.9,-.12,uv('blocks',0,1,.4,.1)); tile(e,0,n,f+top-.3,f+top,0,'blocks',2.4,.6); e.cap(0,n,f+top-.3,0,-.12,uv('shade'));
      const j=(i+1)%4, v=inn[i], g=inn[j]; face([at(...p,top),at(...v,top),at(...g,top),at(...r[j],top)],uv('granite'));
      const m=strip(P1(...g),P1(...v)); m.surface(0,m.length,f+top-.35,f+top,0,uv('pool'));});
    roof(inn.map(p=>P1(...p)),f+top-.14,uv('pool').slice(0,3));
    // Tapered foot and a fluted bowl, both painted white.
    const c=(R,i,n)=>{const t=2*PI*i/n;return [a0+R*cos(t),b0-R*sin(t)];}, y0=top-.2, y1=y0+1.55, n=20, light=uv('bowl');
    for(let i=0;i<n;i++){const [p,q,P_,Q]=[c(.57,i,n),c(.57,i+1,n),c(.72,i,n),c(.72,i+1,n)];
      face([at(...p,y0),at(...q,y0),at(...Q,y1),at(...P_,y1)],light);
      face([at(...P_,y1),at(...Q,y1),at(...c(1.36,i+1,n),y1+.14),at(...c(1.36,i,n),y1+.14)],uv('trim'));}
    const m=28;
    for(let i=0;i<m;i++){ // half round ribs that droop over the edge
      const R=1.45, h=y1+.5, e=[i,i+.5,i+1], o=[c(R-.04,e[0],m),c(R+.03,e[1],m),c(R-.04,e[2],m)], inr=[c(.35,e[0],m),c(.35,e[1],m),c(.35,e[2],m)], hh=[h-.11,h,h-.11], u=[c(1.36,e[0],m),c(1.36,e[1],m),c(1.36,e[2],m)];
      for(const j of [0,1]){face([at(...inr[j],h-.03),at(...o[j],hh[j]),at(...o[j+1],hh[j+1]),at(...inr[j+1],h-.03)],uv(j?'trim':'bowl'));
        face([at(...u[j],y1+.14),at(...u[j+1],y1+.14),at(...o[j+1],hh[j+1]),at(...o[j],hh[j])],uv(j?'trim':'bowl'));}
    }
    face(Array.from({length:4},(_,i)=>at(...c(.36,i*m/4,m),y1+.47)),light); 
  }
  // Brick wall that holds the lawn between fountain and porch.
  {
    const y=LAWN-F1, q=[[5.4,26.6],[-5.4,26.6],[-6.6,26],[-7.3,24.9],[-7.3,19],[7.3,19],[7.3,24.9],[6.6,26]].map(([a,b])=>[a+.6,b]);
    q.forEach((p,i)=>{const e=strip(P1(...p),P1(...q[(i+1)%8]));tile(e,0,e.length,f+y-1.6,f+y,0,'bricks',2.4,.8);e.extrusion(0,e.length,f+y,f+y+.07,-.24,.03,uv('brick'));});
    const g=([a,b])=>uv('grass',(a+6.7)/14.6,1,(b-19)/7.6,0)[0], m=[.6,23];
    q.forEach((p,i)=>{const n=q[(i+1)%8];face([m,n,p].map(v=>at(...v,y+.02)),[m,n,p].map(g));});
  }

  // ------------------------------------------------------------- solid bodies
  const asset=await pack(k,png);
  const loc=(P,l)=>l.map(p=>P(...p)).map(([u,v])=>[fix(u-x),fix(v-z)]);
  const body=(P,r,F,h,low=-4)=>({pts:loc(P,rect(...r)),low:fix(Y(F)+low),h:fix(Y(F)+h)});
  const coll=[
    body(P1,[-51.2,-12.05,51.2,0],F1,TOP),body(P1,[-51.2,-16.5,-39.75,-12],F1,TOP),body(P1,[39.95,-17,51.2,-12],F1,TOP),body(P1,[-2.8,-17.8,9.2,-12],F1,TOP),
    body(P1,[-7.6,-.4,7.6,.5],F1,13.9,12),body(P1,[-4.3,-2.6,4.3,.5],F1,16.2,12),body(P1,[-5.25,0,5.25,2.05],F1,5.3),body(P1,[-5.25,2,-1.9,2.6],F1,5.3),body(P1,[1.9,2,5.25,2.6],F1,5.3),
    body(P1,[-25.9,-28.7,-7,-20.2],F1,12.6),body(P1,LINK,F1,7.9),body(P1,EAST,F1,3.6),
    body(P2,[-46.2,-15.9,46.2,0],F2,TOP),body(P2,[-46.2,-21.6,-37.6,-15.8],F2,TOP),body(P2,[39.6,-21.3,46.2,-15.8],F2,TOP),body(P2,[-1.8,-21,6,-15.8],F2,TOP),
    body(P3,[-47,-11.85,47,0],F3,TOP),body(P3,[-47,-15.2,-34.4,-11.8],F3,TOP),
    body(P1,[BASIN[0]-4.38,29.2,BASIN[0]+4.38,39.6],F1,49.47-F1,-6),body(P1,[-6.7,19,7.9,26.4],F1,LAWN-F1,-6),
  ];
  const tone=0xaea282, pale=0xb9b4a2, fb=(P,r,F,h,c)=>farBlock(loc(P,rect(...r)),fix(Y(F)+h),c,fix(Y(F)-5));
  const far=[fb(P1,[-51.2,-12.05,51.2,0],F1,TOP,tone),fb(P1,[-7.6,-3,7.6,.5],F1,13.8,pale),fb(P1,[-4.3,-2.6,4.3,.7],F1,16.3,pale),fb(P1,[-2.8,-35,9.2,-12],F1,7.9,pale),
    fb(P2,[-46.2,-17,46.2,0],F2,TOP,tone),fb(P3,[-47,-12.4,47,0],F3,TOP,tone),fb(P1,[-25.9,-28.7,-7,-20.2],F1,12.6,tone)];
  return {asset,coll,far};
}
