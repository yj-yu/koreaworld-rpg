// Yun Dong-ju Literary Museum in Cheongun-dong: a waterworks pump house of the
// 1970s and its two concrete tanks, turned into a museum in 2012.
// Sources: OpenStreetMap way 607913395 (plan of the house and of the open tank),
// ways 1556493266 and 1562688316 (steps up the hill, the small cafe behind), three
// photographs on Wikimedia Commons (right half of the front, the open tank from
// above and from inside), press texts (188 m2, stair to the terrace).
// The front was measured from its photograph with the metal sheets as the scale.
// Left out: the portrait and the poem on the panel, the banner on the rail.
// Estimates: the left end of the front with the glass door, the other sides of the
// house, the closed tank under the terrace (its place follows from the door in the
// open one), the bank and steps, the levels behind the house, the lit rooms.
// The elevation grid lies about three metres below the real terrace, so the
// terrace stands on a stone bank here.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { inset } from '../hanok-roof.mjs';
import { each, farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,round,hypot}=Math;
// House, clockwise on the map from the right end of the front as seen from the lane.
const HOUSE=[[-950.41,-2848.19],[-957.9,-2833.83],[-961.32,-2835.97],[-963.09,-2839.11],[-959.87,-2843.94],[-962.71,-2845.79],[-963.57,-2845.67],[-959.84,-2850.51]];
// Tanks: a along the long side from the end at the house, b away from the lane.
const T0=[-961.85,-2843.2], A=[-.7315,.6818], N=[-.6818,-.7315];
const T=(a,b)=>[T0[0]+a*A[0]+b*N[0],T0[1]+a*A[1]+b*N[1]];
const G=113.2, DECK=1.6, TOP=7.2, LONG=10.4, WIDE=5.5, CAP=7.2, TERRACE=5.3;
const [X,Z]=[-958.6,-2842.6];

export function place(heightAt) {
  const g=heightAt(X,Z);
  return {
    id:'yundongju-hall',near:400,name:'윤동주문학관',english:'Yun Dong-ju Literary Museum',gu:'종로구',x:X,z:Z,h:fix(G+TOP+.1-g),r:20,
    base:fix(G-g), floor:fix(max(...[[0,0],[LONG,0],[LONG,WIDE],[0,WIDE]].map(p=>heightAt(...T(...p))))-G+.12),
    tile:'-2_-6',
    parcels:[{index:11,was:7,h:5,tint:[176,174,170],at:[-960.1,-2843.2],key:'b8f38fe596939b483faa88279bbf72e112f7619599138af16b02198df88923b0',
      pts:[[-953.2,-2846.6],[-957.6,-2838.2],[-959.6,-2839.4],[-957.6,-2843.4],[-956.6,-2847.6]]}],
    // The map shows a picnic place where the first stands; the second is the cafe, drawn here on its terrace.
    hidden:[{index:12,key:'b6092c01c1046604d04612b6ece175fc78ae7c849e2c3c421dca7f5dff72f4f9'},{index:91,key:'5d3cc31894e865273b62fff084ebf6d50a6fc81b05b2d6cad2dfb72cc5327c4c'}],
    pins:[{x:-954.5,z:-2841.3,h:7,name:'윤동주문학관',english:'Yun Dong-ju Literary Museum'}],
  };
}

const glyphs={
  윤:'50 70 81 82 73 53 42 41 50/05 c5/45 47/85 87/29 2b bb',동:'a1 21 24 a4/64 66/06 c6/57 87 99 8b 5b 49 57',주:'21 a1/61 15/61 b5/07 c7/67 6b',
  문:'21 a1 a4 24 21/06 c6/66 68/29 2b bb',학:'21 61/03 83/34 54 65 56 36 25 34/b0 b6/b3 d3/18 b8 bb',관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb',
};

export async function build(site) {
  const k=kit(site,[['steel',[62,70,82]],['rail',[50,54,60]],['cap',[168,172,174]],['letter',[84,90,96],[120,116,104]],['deck',[96,96,94]],['gravel',[150,140,126]],['grass',[92,122,62]],['awning',[198,198,192],[40,34,24]],['shade',[104,102,98]],['inlet',[138,126,106]]],.8,256);
  const {cell,uv,png,strip,face,box,put,detail}=k, {x,z,base:B,floor:C}=site;
  const m=masonry(k,(u,v)=>[x+u,z+v],B), {plane,sheet,flat,area,line}=m;

  // Weathered white render, 8 by 5.7 m: streaks run down from the edge of the roof.
  const streak=i=>.5*hash(i,3)+.3*hash(i>>1,5)+.2*hash(i>>3,8);
  cell('render',0,0,180,132,(u,v,i,j)=>{
    const run=streak(i%176), long=.25+.75*hash(i%176>>1,11), d=max(0,1-v/long)*run*.2+(hash(i>>2,j>>3)-.5)*.02+(run-.5)*.05+(hash(i,j)-.5)*.015;
    return pair([186,186,184].map((c,q)=>c*(1-d*1.25)*(1-.02*v)+(q===2?d*9:0)),[7,7,7]);});
  // Render inside the open tank over the stained concrete of the old one, 5 by 6 m.
  cell('inside',182,0,124,132,(u,v,i,j)=>{
    const e=v*6+.18*hash(i>>3,2)+.1*hash(i>>1,3), n=hash(i>>2,j>>2)*.6+hash(i>>4,j>>4)*.4, s=streak(i%120);
    const c=e<2.4?[204,203,199]:e<3.7?mix([164,160,150],[186,182,172],n):mix([148,124,94],[176,154,122],n);
    return pair(c.map(t=>t*(1-.14*s*(e<2.4?.4:1))),[14,12,9]);});
  // Board marked concrete of the tanks, 4 by 4 m.
  cell('boards',308,0,100,100,(u,v,i,j)=>pair([148,144,132].map(c=>c*(i%6===0?.84:.92+.12*hash(floor(i/6),floor(j/50)))*(.95+.08*hash(i,j>>3))*(.9+.1*v)),[5,5,5]));
  // Thin dark slates in broken courses, 3 by 1.5 m.
  const course=(j,i)=>{const s=floor(i/62); let y=0,q=0; while(y+3+floor(3*hash(q,s))<=j){y+=3+floor(3*hash(q,s));q++;}return [q,y,s];};
  cell('slate',0,134,252,100,(u,v,i,j)=>{const [q,y,s]=course(j,i), len=18+floor(26*hash(q,s+4)), t=hash(floor((i+q*11)/len),q*3+s), gap=j===y||(i+q*11)%len===0;
    return pair(gap?[34,35,37]:mix([70,73,78],t>.9?[104,97,88]:[104,107,112],t).map(c=>c*(.9+.16*hash(i>>1,j))),[3,3,4]);});
  // Pale metal sheets 1.25 m wide, without the drawing they carry. Softly lit.
  cell('panel',410,0,60,100,(u,v,i,j)=>pair(i===0||i===55?[132,138,142]:mix([196,203,206],[188,194,196],v),i===0||i===55?[60,56,48]:mix([150,146,134],[96,92,82],v)));
  cell('door',472,0,38,100,(u,v,i,j)=>{const f=i<2||i>31||j<3||j>90||i===16||i===17, pull=j>44&&j<60&&(i===13||i===20);
    return pair(f?[58,62,68]:pull?[150,152,152]:mix([74,86,92],[40,46,50],v),f?[12,11,10]:mix([206,178,128],[140,112,74],v));});
  // Slate slabs of the terrace with grass in the joints, 4 by 4 m.
  cell('slabs',308,102,100,80,(u,v,i,j)=>{const r=floor(j/13), a=(i+r*17)%96, q=floor(a/(18+6*(r%2))), gap=j%13<2||a%(18+6*(r%2))<2;
    return pair(gap?[124,116,88]:mix([88,90,94],[118,118,120],hash(q,r+5)).map(c=>c*(.94+.08*hash(i>>1,j>>1))),[4,4,4]);});
  // Rubble bank, 4 by 2.4 m.
  cell('rubble',410,102,100,80,(u,v,i,j)=>{const r=floor(j/13), w=16+4*(r%3), a=(i+r*9)%96, gap=j%13===0||a%w===0;
    return pair(gap?[70,68,62]:mix([124,118,106],[152,146,134],hash(floor(a/w),r)).map(c=>c*(.9+.16*hash(i>>1,j>>1))),[4,4,4]);});
  cell('roof',256,184,150,50,(u,v,i,j)=>pair([126,126,122].map(c=>c*(i%36===0?.88:.95+.08*hash(i>>1,j>>1))),[4,4,4]));
  cell('bush',410,184,100,46,(u,v,i,j)=>pair(mix([62,72,42],[106,112,66],hash(i>>1,j>>1)*.7+hash(i>>3,j>>3)*.3),[3,4,2]));

  const RENDER=['render',8,5.72,.727,5.72,2/180], INSIDE=['inside',5,6.02,5,6.02], BOARDS=['boards',4,4,.96,2,2/100], SLATE=['slate',3,1.44,.75,.72,2/252], RUBBLE=['rubble',4,2.4,4,2.34];
  const strips=(s,l,r,y,Y,d,[name,w,h])=>{for(let a=l;a<r-.01;a+=w)for(let b=y;b<Y-.01;b+=h){const c=min(r,a+w), e=min(Y,b+h);put(s,a,c,B+b,B+e,d,name,0,(c-a)/w,0,(e-b)/h);}};
  const render=(s,l,r,y,Y,d=0)=>{for(let a=l;a<r-.01;){const o=(floor(a/8+1e-6)+1)*8, b=min(r,o);put(s,a,b,B+y,B+Y,d,'render',(a%8)/8,(a%8)/8+(b-a)/8,(y-1.5)/5.72,(Y-1.5)/5.72);a=b;}};
  const flatTop=(pts,y,name,w,h)=>{const [o,p]=pts, l=hypot(p[0]-o[0],p[1]-o[1]), e=[(p[0]-o[0])/l,(p[1]-o[1])/l], n=[-e[1],e[0]], q=pts.map(a=>[(a[0]-o[0])*e[0]+(a[1]-o[1])*e[1],(a[0]-o[0])*n[0]+(a[1]-o[1])*n[1]]);
    sheet((a,b)=>[o[0]+a*e[0]+b*n[0],B+y,o[1]+a*e[1]+b*n[1]],q.reverse(),name,w,h);};

  // House: slate foot, a dark beam, the white box with a thin metal edge.
  const L=hypot(HOUSE[0][0]-HOUSE[1][0],HOUSE[0][1]-HOUSE[1][1]), PR=5.35, PL=10.4, DL=12.1, HEAD=DECK+2.85, q=.42;   // panel, glass door
  const size=q=>q.reduce((s,[a,b],i)=>{const [c,d]=q[(i+1)%q.length];return s+(a*d-c*b)/2;},0), grow=d=>{const a=inset(HOUSE,d),b=inset(HOUSE,-d);return Math.abs(size(a))>Math.abs(size(b))===d>0?a:b;}, RIM=grow(.05), LIP=grow(-.26);
  each(strip,HOUSE,(s,i)=>{
    const l=s.length;
    s.surface(0,l,B-3,B-.02,-.03,uv('dark')); area(s,0,l,-.02,DECK-.28,-.03,SLATE); s.surface(0,l,B+DECK-.28,B+DECK,-.05,uv('steel')); s.cap(0,l,B+DECK,0,-.05,uv('steel'));
    if(i)render(s,0,l,DECK,TOP);
    else {
      render(s,0,PR,DECK,TOP); render(s,DL,l,DECK,TOP); render(s,PR,DL,HEAD,TOP);
      s.end(PR,B+DECK,B+HEAD,0,-q,uv('cap')); s.end(DL,B+DECK,B+HEAD,-q,0,uv('cap')); s.cap(PR,DL,B+DECK,-q,0,uv('deck'));
      for(let a=0;a<4;a++)put(s,PR+a*(PL-PR)/4,PR+(a+1)*(PL-PR)/4,B+DECK,B+HEAD,-.16,'panel');
      s.end(PL,B+DECK,B+HEAD,-q,-.16,uv('cap')); put(s,PL,DL,B+DECK,B+HEAD,-q,'door');
      // Thin steel canopy that carries the name.
      box(s,PR-.12,DL+.12,B+HEAD-.02,B+HEAD+.1,-q,.42,'steel'); detail(()=>box(s,PR-.12,DL+.12,B+HEAD+.1,B+HEAD+.13,.36,.42,'cap'));
      line(s,'윤동주문학관',PR+.95,.285,.0215,HEAD+.4,'letter',.4,glyphs,.85);
      // Lamp on the right end, plate by the stair.
      detail(()=>{box(s,.02,.06,B+6.4,B+6.45,0,.5,'steel');box(s,-.06,.14,B+6.33,B+6.42,.45,.8,'cap');box(s,1.1,1.75,B+.25,B+.95,.25,.3,'steel');});
    }
    // Metal edge and the inner side of the parapet, mitred at the corners.
    const j=(i+1)%HOUSE.length, h=(p,y)=>[p[0],B+y,p[1]], Y=TOP+.07, o=[RIM[i],RIM[j]], n=[LIP[i],LIP[j]];
    face([h(o[0],TOP-.03),h(o[0],Y),h(o[1],Y),h(o[1],TOP-.03)],uv('cap')); face([h(o[0],Y),h(n[0],Y),h(n[1],Y),h(o[1],Y)],uv('cap'));
    face([h(HOUSE[i],TOP-.03),h(o[0],TOP-.03),h(o[1],TOP-.03),h(HOUSE[j],TOP-.03)],uv('shade')); face([h(n[1],TOP-.45),h(n[1],Y),h(n[0],Y),h(n[0],TOP-.45)],uv('awning'));
  });
  flatTop(HOUSE,TOP-.45,'roof',6,2);
  // Door for the staff on the lane that leads round the right side.
  {const s=strip(HOUSE[7],HOUSE[0]); box(s,1.6,2.7,B-.1,B+DECK-.3,-.1,.02,'steel');}

  // Steel landing along the front with its stair down to the right.
  {
    const s=strip(HOUSE[0],HOUSE[1]), R=3.6, E=13.2, W=1.35, n=9, run=.3, rise=DECK/n;
    box(s,R,E,B+DECK-.16,B+DECK,-.03,W,'deck'); box(s,R,E,B+DECK-.34,B+DECK-.02,W,W+.05,'steel'); s.end(E,B-.3,B+DECK-.3,W-.25,-.03,uv('slate',0,.45,1,0)); s.end(E,B+DECK-.34,B+DECK,W,-.03,uv('steel'));
    area(s,R,E,-.3,DECK-.34,W-.25,SLATE); s.end(R,B-.3,B+DECK-.16,0,W-.25,uv('dark'));
    for(let i=1;i<n;i++){const a=R-i*run; box(s,a,a+run+.02,B+DECK-i*rise-.05,B+DECK-i*rise,.08,W,'deck');}
    const post=(a,y,d=W+.02,h=1.08)=>box(s,a-.02,a+.02,B+y,B+y+h,d-.02,d+.02,'rail');
    const slant=(a,y,b,Y,h,d,t=.022)=>{const p=(m,q,o,e)=>s.p(m,B+q+o,d+e), out=s.p(0,0,1).map((v,i)=>v-s.p(0,0,0)[i]);
      plane([p(a,y,h-t,t),p(a,y,h+t,t),p(b,Y,h+t,t),p(b,Y,h-t,t)],'rail',out); plane([p(a,y,h-t,-t),p(a,y,h+t,-t),p(b,Y,h+t,-t),p(b,Y,h-t,-t)],'rail',out.map(v=>-v));
      plane([p(a,y,h+t,-t),p(a,y,h+t,t),p(b,Y,h+t,t),p(b,Y,h+t,-t)],'rail');};
    const foot=R-n*run;
    for(const d of [.06,W+.02])plane([s.p(foot,B-.05,d),s.p(foot,B+.2,d),s.p(R,B+DECK+.02,d),s.p(R,B+DECK-.3,d)],'steel',s.p(0,0,1).map((v,i)=>v-s.p(0,0,0)[i]));
    plane([s.p(foot,B-.05,W),s.p(foot,B+.2,W),s.p(R,B+DECK+.02,W),s.p(R,B+DECK-.3,W)],'steel',s.p(0,0,1).map((v,i)=>s.p(0,0,0)[i]-v));
    for(const h of [1.08,.8,.53,.27]){const go=()=>{slant(R,DECK,E,DECK,h,W+.02);slant(foot,0,R,DECK,h,W+.02);box(s,E-.02,E+.02,B+DECK+h-.02,B+DECK+h+.02,0,W+.02,'rail');};h>1?go():detail(go);}
    for(let a=R;a<=E+.01;a+=(E-R)/6)post(a,DECK); for(const t of [0,.5])post(foot+(R-foot)*t,DECK*t);
  }

  // Tanks behind. The open one is a court with white walls, the closed one carries the terrace.
  const quad=(a,b,c,d)=>[T(c,b),T(a,b),T(a,d),T(c,d)];               // clockwise on the map
  const w=.32, court=quad(0,0,LONG,WIDE), inner=quad(w,w,LONG-w,WIDE-w);
  // Clockwise order check: turn both rings if the winding is the other way round.
  const turn=r=>r.reduce((s,[a,b],i)=>{const [c,d]=r[(i+1)%r.length];return s+a*d-c*b;},0)>0?r:[...r].reverse();
  const outer=turn(court), hole=turn(inner), gap=[5.3,6.5];              // glass in the wall towards the terrace, from the house
  const far_=s=>{const [a]=s.p(s.length/2,0,0), c=T(LONG/2,WIDE); return hypot(a-c[0],s.p(s.length/2,0,0)[2]-c[1])<.6;};
  each(strip,outer,s=>{
    const l=s.length, open=far_(s), g=[l-gap[1],l-gap[0]].map(v=>v), rows=(a,b,Y)=>{s.surface(a,b,B-3,B-.8,0,uv('shade'));area(s,a,b,-.8,Y,0,BOARDS);};
    if(!open){rows(0,l,CAP);box(s,-.02,l+.02,B+CAP-.03,B+CAP+.06,-w-.03,.03,'cap');}
    else {const cut=s.p(0,0,0), near=hypot(cut[0]-T(0,WIDE)[0],cut[2]-T(0,WIDE)[1])<1, [a,b]=near?gap:g;
      rows(0,a,CAP);rows(b,l,CAP);rows(a,b,CAP-1.5);
      box(s,-.02,a,B+CAP-.03,B+CAP+.06,-w-.03,.03,'cap');box(s,b,l+.02,B+CAP-.03,B+CAP+.06,-w-.03,.03,'cap');
      s.end(a,B+CAP-1.5,B+CAP,-w,0,uv('awning'));s.end(b,B+CAP-1.5,B+CAP,0,-w,uv('awning'));s.cap(a,b,B+CAP-1.5,-w,0,uv('cap'));
      detail(()=>{for(const y of [-.45,-.95])box(s,a,b,B+CAP+y,B+CAP+y+.04,-.1,-.06,'rail');});
      // The old inlet box hangs inside, below the gap.
      const t=strip([s.p(l,0)[0],s.p(l,0)[2]],[s.p(0,0)[0],s.p(0,0)[2]]), c=l-(a+b)/2; for(const [e,f,y,Y,d,D] of [[c-.45,c+.5,CAP-2.9,CAP-1.55,w,w+.95],[c-.3,c+.35,CAP-3.4,CAP-2.9,w,w+.5]])box(t,e,f,B+y,B+Y,d,D,'inlet');}
  });
  each((a,b)=>[a,b],hole,(_,i)=>{const o=hole[i],p=hole[(i+1)%4],t=strip(p,o),l=t.length;strips(t,0,l,CAP-6.02<C?C:CAP-6.02,CAP,0,INSIDE);
    // Low door to the closed tank, at the far end of the wall to the terrace.
    const c=t.p(l/2,0,0), f=T(LONG/2,WIDE-w); if(hypot(c[0]-f[0],c[2]-f[1])<.4){const e=t.p(.6,0,0), r=T(LONG-w,WIDE-w), m0=hypot(e[0]-r[0],e[2]-r[1])<1.5?.12:l-1; box(t,m0,m0+.88,B+C,B+C+2.1,0,.05,'steel');t.surface(m0+.12,m0+.76,B+C+.05,B+C+1.98,.055,uv('dark'));}
  });
  flatTop(hole,C,'gravel',20,20);
  detail(()=>{for(const [a,b] of [[2.2,1.3],[2.9,1.9],[1.7,2.2],[3.6,1.1]])for(let i=0;i<9;i++){const t=i*2.4+a, r=.55+.2*hash(i,2), p=T(a,b), [c,e]=[Math.cos(t),Math.sin(t)];
    for(const o of [1,-1])plane([[p[0]-e*.07,B+C,p[1]+c*.07],[p[0]+c*r+e*.02,B+C+.75-.3*hash(i,5),p[1]+e*r-c*.02],[p[0]+e*.07,B+C,p[1]-c*.07]],'grass',[c*o,o*.2,e*o]);}});

  // Bank with the terrace round the end and the back of the open tank.
  const parts=[[0,WIDE,LONG+2.4,WIDE+5.2],[LONG,-.2,LONG+2.4,WIDE],[5.4,WIDE+5.2,11.6,WIDE+8.6]];
  const edge=(a,b,c,d,skin,rail=true)=>{const p=T(a,b),r=T(c,d),mid=[(p[0]+r[0])/2,(p[1]+r[1])/2], ctr=T(LONG/2+1,WIDE+2), out=[mid[0]-ctr[0],mid[1]-ctr[1]];
    let s=strip(p,r); if(-out[0]*-s.dz*-1+out[1]*s.dx*-1<0)s=strip(r,p); const l=s.length;
    s.surface(0,l,B-3,B-.4,0,uv('shade')); strips(s,0,l,-.4,TERRACE,0,skin); if(!rail)return; box(s,0,l,B+TERRACE-.02,B+TERRACE+.12,-.3,.04,'cap');
    detail(()=>{for(const h of [.5,.95])box(s,0,l,B+TERRACE+h,B+TERRACE+h+.04,-.16,-.12,'rail');}); for(let i=0;i<=round(l/1.7);i++){const c=min(l-.03,max(.03,i*l/round(l/1.7)));box(s,c-.025,c+.025,B+TERRACE+.1,B+TERRACE+.99,-.165,-.115,'rail');}
  };
  edge(0,WIDE,0,WIDE+5.2,BOARDS); edge(0,WIDE+5.2,5.4,WIDE+5.2,BOARDS); edge(5.4,WIDE+5.2,5.4,WIDE+8.6,RUBBLE); edge(5.4,WIDE+8.6,11.6,WIDE+8.6,RUBBLE); edge(11.6,WIDE+8.6,11.6,WIDE+5.2,RUBBLE); edge(LONG+1.2,WIDE+5.2,LONG+2.4,WIDE+5.2,RUBBLE); edge(LONG+2.4,WIDE+5.2,LONG+2.4,1.6,RUBBLE); edge(LONG+2.4,-.2,LONG,-.2,RUBBLE,false);
  {const p=T(LONG+2.4,1.6), r=T(LONG+2.4,-.2); for(const s of [strip(p,r),strip(r,p)]){const c=s.p(.5,0,1), ctr=T(LONG,.7), o=s.p(.5,0,0);if(hypot(c[0]-ctr[0],c[2]-ctr[1])>hypot(o[0]-ctr[0],o[2]-ctr[1]))strips(s,0,s.length,-3,TERRACE,0,RUBBLE);}}
  for(const p of parts)flatTop(turn(quad(...p)),TERRACE,'slabs',4,4);
  // Low hedge along the walls of the court.
  const block=(r,y,Y,name,top=name)=>{const c=turn(r);each(strip,c,s=>{for(let a=0;a<s.length-.01;a+=3){const b=min(s.length,a+3);put(s,a,b,B+y,B+Y,0,name,0,(b-a)/3);}});plane(c.map(p=>[p[0],B+Y,p[1]]),uv(top));};
  block(quad(LONG,.5,LONG+.7,WIDE),TERRACE,TERRACE+.75,'bush'); block(quad(6.8,WIDE,LONG+.7,WIDE+.6),TERRACE,TERRACE+.7,'bush');
  // Cafe on the terrace: dark glass under a flat awning, and three sunshades.
  {
    const r=quad(6.4,WIDE+4.9,11.2,WIDE+8.2); block(r,TERRACE,TERRACE+2.4,'door','shade');
    const o=turn(quad(6,WIDE+4.2,11.5,WIDE+8.5)); each(strip,o,s=>s.surface(0,s.length,B+TERRACE+2.4,B+TERRACE+2.62,0,uv('awning')));
    plane(o.map(p=>[p[0],B+TERRACE+2.62,p[1]]),'awning'); plane(o.map(p=>[p[0],B+TERRACE+2.4,p[1]]),'shade',[0,-1,0]);
  }
  for(const [a,b,r] of [[2,WIDE+2.8,1.35],[5,WIDE+2.3,1.4],[8,WIDE+2.6,1.35]]){const [p,s]=T(a,b), y=B+TERRACE;
    for(let i=0;i<8;i++){const t=i*Math.PI/4,e=t+Math.PI/4, c=(q,R,h)=>[p+R*Math.cos(q),y+h,s+R*Math.sin(q)], o=[Math.cos(t+.39),1,Math.sin(t+.39)];
      plane([c(t,r,2.1),c(t,.12,2.62),c(e,.12,2.62),c(e,r,2.1)],'awning',o); plane([c(t,r,2.1),c(t,.12,2.6),c(e,.12,2.6),c(e,r,2.1)],'shade',o.map(v=>-v)); detail(()=>plane([c(t,.34,2.66),c(t,.02,2.86),c(e,.02,2.86),c(e,.34,2.66)],'awning',o));}
    for(const q of [[p-.03,s-.03,p+.03,s+.03]]){const c=[[q[2],q[3]],[q[0],q[3]],[q[0],q[1]],[q[2],q[1]]];each(strip,c,t=>t.surface(0,t.length,y,y+2.4,0,uv('rail')));}}

  // Steps from the lane up to the terrace, along the left of the house.
  const S0=[-959,-2832.1], S1=T(LONG+1.4,-.2), SL=hypot(S1[0]-S0[0],S1[1]-S0[1]), SD=[(S1[0]-S0[0])/SL,(S1[1]-S0[1])/SL], n=30, at=(a,b)=>[S0[0]+SD[0]*a-SD[1]*b,S0[1]+SD[1]*a+SD[0]*b], solid=[];
  {
    const tread=SL/n, rise=(TERRACE+.05)/n;
    for(let i=0;i<n;i++){const y=(i+1)*rise, a=i*tread, r=turn([at(a,-.75),at(a+tread,-.75),at(a+tread,.75),at(a,.75)]);
      plane(r.map(p=>[p[0],B+y,p[1]]),'deck'); plane([at(a,-.75),at(a,.75)].flatMap(p=>[[p[0],B+y-rise,p[1]],[p[0],B+y,p[1]]]).map((p,j,o)=>o[[0,1,3,2][j]]),'shade',[-SD[0],0,-SD[1]]);
    }
    for(const b of [-.75,.75]){const o=[-SD[1]*b,0,SD[0]*b], p=(a,y,e=0)=>{const [c,d]=at(a,b+Math.sign(b)*e);return [c,B+y,d];}, H=TERRACE+.05;
      for(let i=0;i<4;i++){const f=i/4,g=(i+1)/4;plane([p(SL*f,-3,.12),p(SL*f,H*f+.25,.12),p(SL*g,H*g+.25,.12),p(SL*g,-3,.12)],uv('boards',0,.9,1,0),o);}
      plane([p(0,.02),p(0,.25),p(SL,H+.25),p(SL,H)],'cap',o.map(v=>-v)); plane([p(0,.25),p(0,.25,.12),p(SL,H+.25,.12),p(SL,H+.25)],'cap'); plane([p(0,-1),p(0,.25),p(0,.25,.12),p(0,-1,.12)],'cap',[-SD[0],0,-SD[1]]);
      for(const v of [1,-1])plane([p(0,1),p(0,1.05),p(SL,H+1.05),p(SL,H+1)],'rail',o.map(e=>e*v));
      for(let i=0;i<=6;i++){const a=min(SL-.05,SL*i/6+.03), y=H*a/SL, c=turn([at(a-.02,b-.02),at(a+.02,b-.02),at(a+.02,b+.02),at(a-.02,b+.02)]);each(strip,c,s=>s.surface(0,s.length,B+y,B+y+1.02,0,uv('rail')));}
    }
    for(let i=0;i<15;i++)solid.push([[at(i*SL/15,-.8),at((i+1)*SL/15,-.8),at((i+1)*SL/15,.8),at(i*SL/15,.8)],(i+.75)/15*TERRACE]);
  }

  const asset=await pack(k,png), local=r=>r.map(([a,b])=>[a-x,b-z]), body=(r,h,l=-4)=>({pts:local(turn(r)),low:B+l,h:B+h});
  const F=strip(HOUSE[0],HOUSE[1]), on=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]].map(([s,e])=>{const p=F.p(s,0,e);return [p[0],p[2]];});
  const coll=[body(HOUSE,TOP),body(on(3.6,-.1,13.2,1.38),DECK),...Array.from({length:5},(_,i)=>body(on(.9+i*.54,-.1,.9+(i+1)*.54,1.38),DECK*(i+.8)/5)),
    body(quad(0,0,LONG,w),CAP),body(quad(0,WIDE-w,LONG,WIDE),CAP),body(quad(0,0,w,WIDE),CAP),body(quad(LONG-w,0,LONG,WIDE),CAP),body(quad(0,0,LONG,WIDE),C),
    ...parts.map(p=>body(quad(...p),TERRACE)),body(quad(6.4,WIDE+4.9,11.2,WIDE+8.2),TERRACE+2.6),...solid.map(([r,h])=>body(r,h))];
  const white=0xbdbab5, bank=0x7f7a6f, wide=on(0,-5.6,L,0), far=[farBlock(local(turn(wide)),B+TOP,white),farBlock(local(turn(on(0,-9.6,6,-5.6))),B+TOP,white),farBlock(local(turn(court)),B+CAP,white),farBlock(local(turn(quad(0,WIDE,LONG+2.4,WIDE+5.2))),B+TERRACE,bank),farBlock(local(turn(quad(6.4,WIDE+4.9,11.2,WIDE+8.2))),B+TERRACE+2.6,0x9a9892)];
  return {asset,coll,far};
}
