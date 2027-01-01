// Former Salvation Army Central Hall in Jeong-dong, built in 1928 as an officer
// training school, now the Jeongdong 1928 Art Center.
// Sources: OpenStreetMap (outline, two storeys) and one photograph of the front,
// from which the heights, bays, portico, trims and roofs were measured.
// The map shows a deeper forecourt between the wings than the photograph, which
// has them about 1.7 m in front of the middle. The photograph is followed.
// Estimates: the sides of the wings, the whole back with its later extension,
// the lit rooms. The emblem and the banners are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,cos,sin,PI,abs}=Math;
// u runs along the front from the left as seen, v from the back towards the viewer.
const O=[-386,-146.8], U=[.5753,-.8180], V=[.8180,.5753];
const P=(u,v)=>[O[0]+u*U[0]+v*V[0],O[1]+u*U[1]+v*V[1]];
// Sides of a rectangle: front, left, back, right as seen from the front.
const rect=(u,v,a,b)=>[P(a,b),P(u,b),P(u,v),P(a,v)];
const W=37.9, A=10.2, E=W-A, M=W/2, D=24.4, F=22.7, R=4.9;
const EAVE=9.2, RIDGE=16.1, LOW=8.4, TOP=11.65, PORCH=26.1, FLOOR=.95;

export function place(heightAt) {
  const [x,z]=P(M,12.5), g=heightAt(x,z), lot=(...a)=>rect(...a).map(p=>p.map(fix)).reverse(), tint=[118,90,82];
  return {
    id:'salvation-army-hall',near:700,name:'구세군중앙회관',english:'Salvation Army Central Hall',gu:'중구',x,z,h:fix(41.8+RIDGE+.6-g),r:27,
    base:fix(41.8-g),
    tile:'-1_-1',
    // A false peak of the elevation grid under the right wing.
    levels:[[-350,-160,44.3,42.2],[-350,-170,42.8,42.2]],
    parcels:[
      {index:128,was:7,h:7,tint,at:[-369.8,-159.3],pts:lot(11,1.5,27,21),key:'d9b3c2759cdf3860abc22434107328adbcf54ec4355d869cc51f1fa6120d273b'},
      {index:125,was:7,h:7,tint,at:[-371,-144.6],pts:lot(1.5,1.5,9,22.5),key:'1459c2836d49132fe2652bb19e156b69a66d1e14063c9242ba53ef181856ee3c'},
      {index:126,was:7,h:7,tint,at:[-357.4,-166.5],pts:lot(29,1.5,36.4,22.5),key:'0727ad822fbaa23e9d5e0385b79f57ee7dc2941c790bf09458313b432facf852'}],
    // Not on the map, and the photograph was taken from where it stood.
    hidden:[{index:134,key:'153912ffe7d1c129f95e1c1be8533974e16436129cdc45e2db7d7644f7178c54'}],
    pins:[{x:fix(P(M,20)[0]),z:fix(P(M,20)[1]),h:17,name:'구세군중앙회관',english:'Salvation Army Central Hall'}],
  };
}

const glyphs={
  구:'21 a1 a5/07 c7/67 6b',세:'41 08/41 79/57 97/a1 ab/d0 db',군:'21 a1 a4/06 c6/66 68/29 2b bb',중:'21 a1/61 15/61 b5/06 c6/66 68/59 79 9a 9b 7c 5c 3b 3a 59',
  앙:'31 51 62 64 55 35 24 22 31/a0 a6/a3 d3/67 97 a8 aa 9b 6b 5a 58 67',회:'21 61/03 83/34 54 65 66 57 37 26 25 34/47 4a/0a 8a/c0 cb',관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb',
  // Tablet of 1928, cut from right to left. Small strokes are left out.
  救:'03 63/30 3c/05 18/61 72/5a 16/80 74/82 c2/a3 6c/74 dc',世:'04 d4/21 2b cb/61 68/a1 a8 68',軍:'13 11 c1 c3/33 a3/35 95 99 39 35/37 97/0b db/61 6d',
  士:'61 6b/04 d4/2b ab',官:'60 62/14 12 c2 c4/35 3c/35 95 97 38/39 99 9b 3c',學:'31 11 16/a1 c1 c6/51 74/81 54/08 06 d6 d8/38 98 6a 6d/1a ca',
  校:'04 54/31 3c/34 09/34 57/90 92/62 d2/83 65/a3 c5/75 dc/b5 6c',
  1:'61 6b',9:'95 35 31 91 9b 3b',2:'31 91 95 35 3b 9b',8:'31 91 9b 3b 31/35 95',
};
const small={T:'11 91/51 5a',H:'11 1a/91 9a/15 95',E:'91 11 1a 9a/15 75',S:'81 21 12 14 25 75 86 89 7a 1a',A:'1a 51 9a/27 77',L:'11 1a 9a',V:'11 5a 91',I:'51 5a',O:'21 71 82 89 7a 2a 19 12 21',N:'1a 11 9a 91',R:'1a 11 71 82 84 75 15/55 9a',M:'1a 11 56 91 9a',Y:'11 55 91/55 5a',C:'81 21 12 19 2a 8a'};

export async function build(site) {
  const k=kit(site,[['black',[42,41,40]],['iron',[60,59,57]],['white',[200,197,186]],['cream',[204,191,164],[70,62,46]],['stone',[168,160,144]],['dim',[126,120,108]],['cut',[52,50,46]],['cope',[116,117,113]],['step',[150,144,131]]],.85,384);
  const {cell,uv,png,strip,face,put,box,detail}=k, {x,z,base:B}=site;

  // Dark red brick, 4 by 3.2 m: courses of 8 cm with pale joints.
  cell('brick',0,0,252,204,(u,v,i,j)=>{
    const row=floor(j/5), shift=row%2?7:0, col=floor((i+shift)/13.8), joint=j%5===4||floor((i+shift)%13.8)===0;
    const t=.9+.17*hash(col%18,row), tone=mix([108,71,63],[95,67,61],hash(col%18+31,row));
    return pair(joint?[98,76,69]:tone.map(c=>c*t),[4,3,3]);
  });
  // Two black sashes side by side, each of three by four small panes.
  for(let n=0;n<4;n++)cell('win'+n,254+n%2*92,floor(n/2)*112,90,110,(u,v,i,j)=>{
    const m=i<43?i:85-i, bar=m<4||j<4||j>100;
    if(bar||m>40)return pair([38,37,36],[5,5,5]);
    if((m-4)%12===11||j===28||j===53||j===54||j===79)return pair([52,50,48],[7,7,6]);
    const left=i<43, blind=hash(n,left?2:5)>.45?.25+.5*hash(n,left?3:6):0, lit=n===1||n===3&&left;
    let day=mix([70,80,84],[34,40,44],v+.12*hash(floor(i/12)+n,floor(j/25)));
    if(v<blind)day=mix(day,[150,146,134],.5);
    return pair(day,lit?mix([198,172,120],[122,98,62],v):[8,9,12]);
  });
  const flecks=(tone,a=.09)=>(u,v,i,j)=>pair(tone.map(c=>c*(1-a+a*1.4*hash(i,j)+.05*hash(i>>3,j>>4))),[4,4,4]);
  cell('granite',0,206,124,150,flecks([160,150,130]));
  // Blocks of the lintel and the foot, 2.4 by 1 m.
  cell('blocks',126,206,124,52,(u,v,i,j)=>{const row=floor(j/24);const [d,n]=flecks([146,138,122],.1)(u,v,i,j);
    return [d.map(c=>Math.round(c*(j%24===23||(i+row*30)%60===0?.72:1-.08*hash(floor((i+row*30)/60),row)))),n];});
  // Zinc sheets with standing seams, 4 m wide.
  cell('roof',126,260,124,96,(u,v,i,j)=>pair([110,113,111].map(c=>c*(i%15===0?.66:i%15===1?1.1:.95+.06*hash(floor(i/15),floor(j/40)))),[3,4,4]));
  cell('door',254,226,90,130,(u,v,i,j)=>{
    const m=i<43?i:85-i, bar=m<3||m>40||j<3||j>120||j===32||j===33;
    return pair(bar?[34,33,32]:mix([58,64,66],[28,31,33],v),bar?[9,8,7]:mix([212,184,130],[134,108,70],v));
  });
  cell('soldier',346,226,90,14,(u,v,i,j)=>pair(i%4===0?[100,78,70]:[104,68,60].map(c=>c*(.85+.25*hash(i>>2,3))),[4,3,3]));

  // Any wall polygon (s, y) with its drawing fixed to the grid of the wall.
  const sheet=(s,poly,d,name,w,h)=>{
    const S=poly.map(p=>p[0]), Y=poly.map(p=>p[1]);
    const clip=(q,axis,at,sign)=>q.flatMap((a,i)=>{const b=q[(i+1)%q.length], f=(a[axis]-at)*sign, g=(b[axis]-at)*sign, out=f>=0?[a]:[];
      if(f*g<0){const t=f/(f-g);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}return out;});
    for(let a=floor(min(...S)/w+1e-6)*w;a<max(...S)-.01;a+=w)for(let b=floor(min(...Y)/h+1e-6)*h;b<max(...Y)-.01;b+=h){
      let q=clip(clip(clip(clip(poly,0,a,1),0,a+w,-1),1,b,1),1,b+h,-1);
      q=q.filter((p,i)=>{const o=q[(i+1)%q.length];return Math.hypot(p[0]-o[0],p[1]-o[1])>.02;});
      for(let i=1;i+1<q.length;i++){
        const t=[q[0],q[i],q[i+1]], area=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]);
        if(abs(area)<.004)continue;
        const quad=i+2<q.length&&q.length===4, pts=quad?q:t;
        face(pts.map(([m,y])=>s.p(m,B+y,d)),pts.map(([m,y])=>{const f=1-(m-a)/w, g=1-(y-b)/h;return uv(name,f,f,g,g)[0];}));
        if(quad)break;
      }
    }
  };
  const area=(s,l,r,y,Y,d=0,name='brick',w=4,h=3.2)=>{if(r-l>.01&&Y-y>.01)sheet(s,[[l,y],[l,Y],[r,Y],[r,y]],d,name,w,h);};
  // Turn a face so that its front looks along dir.
  const plane=(pts,m,dir=[0,1,0])=>{
    const [a,b,c]=pts, e=b.map((v,i)=>v-a[i]), f=c.map((v,i)=>v-a[i]), n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];
    const ok=n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]>0; face(ok?pts:[...pts].reverse(),ok?m:[...m].reverse());
  };
  const at=(u,v,y)=>{const [a,b]=P(u,v);return [a,B+y,b];};
  const side=(u,v)=>[U[0]*u+V[0]*v,0,U[1]*u+V[1]*v];

  const LEVELS=[[1.55,3.85],[5.35,7.5]], UPPER=[5.25,7.3];
  let seed=0;
  // Openings [centre, foot, head, width].
  const wall=(s,l,r,Y,holes=[],w=1.9)=>{
    const cols=[...new Set(holes.map(h=>h[0]))].sort((a,b)=>a-b); let m=l;
    for(const c of cols){
      const a=c-w/2,b=c+w/2; area(s,m,a,FLOOR,Y); let low=FLOOR;
      for(const [,f,h] of holes.filter(q=>q[0]===c).sort((p,q)=>p[1]-q[1])){
        area(s,a,b,low,f); const q=.26;
        put(s,a,b,B+f,B+h,-q,'win'+floor(hash(++seed,4)*4));
        s.end(a,B+f,B+h,0,-q,uv('brick',.2,.26)); s.end(b,B+f,B+h,-q,0,uv('brick',.2,.26));
        s.cap(a,b,B+h,0,-q,uv('dim')); s.cap(a,b,B+f,-q,0,uv('stone'));
        box(s,a-.2,b+.2,B+f-.24,B+f,0,.11,'stone');
        if(f<3)s.surface(a-.16,b+.16,B+h,B+h+.33,.025,uv('stone'));
        else detail(()=>put(s,a-.05,b+.05,B+h,B+h+.24,.03,'soldier'));
        // Meeting rail and the post between the sashes.
        detail(()=>{const p=-q+.1,i=uv('black');s.surface(c-.08,c+.08,B+f,B+h,p,i);s.end(c-.08,B+f,B+h,p,-q,i.map(t=>t));s.end(c+.08,B+f,B+h,-q,p,i);});
        low=h;
      }
      area(s,a,b,low,Y); m=b;
    }
    area(s,m,r,FLOOR,Y);
  };
  // Granite foot with small vents.
  const foot=(s,l,r,vents=[])=>{
    l-=.07; r+=.07; area(s,l,r,-1,FLOOR,.07,'blocks',2.4,1); s.surface(l,r,B-4.5,B-1,.07,uv('dim')); s.cap(l,r,B+FLOOR,0,.07,uv('stone'));
    detail(()=>{for(const c of vents)s.surface(c-.17,c+.17,B+.42,B+.7,.085,uv('cut'));});
  };
  // White band with its short legs, under a black gutter.
  const band=(s,l,r,y,legs=[],h=.4)=>{
    box(s,l,r,B+y-h,B+y+.02,0,.07,'white'); detail(()=>box(s,l,r,B+y-h,B+y-h+.09,.07,.12,'white'));
    for(const [a,b] of legs){box(s,a,b,B+y-h-.55,B+y-h,0,.07,'white');detail(()=>box(s,a-.03,b+.03,B+y-h-.61,B+y-h-.53,.07,.12,'white'));}
  };
  const gutter=(s,l,r,y,e=0,d=.5)=>{box(s,l-e,r+e,B+y-.24,B+y,0,d,'black');box(s,l-e*.6,r+e*.6,B+y-.44,B+y-.24,0,d*.6,'iron');};
  const pipe=(s,m,Y)=>detail(()=>{box(s,m-.055,m+.055,B+.2,B+Y,.09,.2,'black');box(s,m-.13,m+.13,B+Y-.3,B+Y,.07,.27,'black');});
  // Sheets between two level edges, tiled along them.
  const slope=([a,b],[c,d],dir)=>{ // a-b low edge, c-d high edge
    const n=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])*4)/4, lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
    for(let m=0;m<n-.01;m+=4){const t=m/n,T=min(1,(m+4)/n),w=(min(n,m+4)-m)/4;
      plane([lerp(a,b,t),lerp(c,d,t),lerp(c,d,T),lerp(a,b,T)],uv('roof',0,w),dir);}
  };
  // Closed pediment: brick field, raking black cornice and the level one below.
  const pediment=(s,m,half,y,Y,d,big=.42)=>{
    const l=m-half,r=m+half,k=(Y-y)/half;
    sheet(s,[[l,y],[m,Y],[r,y]],d,'brick',4,3.2);
    for(const q of [-1,1]){
      const e=half+.5, p=(t,h,o)=>s.p(m+q*t,B+Y+.12-t*k+h,d+o), out=s.p(0,0,1).map((v,i)=>v-s.p(0,0,0)[i]);
      for(const [h0,h1,o] of [[-.2,.1,.5],[-.42,-.2,.3]]){
        const c=uv(h1>0?'black':'iron');
        plane([p(0,h0,o),p(e,h0,o),p(e,h1,o),p(0,h1,o)],c,out);
        plane([p(0,h0,0),p(e,h0,0),p(e,h0,o),p(0,h0,o)],c,[0,-1,0]);
      }
      plane([p(0,.1,-.05),p(e,.1,-.05),p(e,.1,.5),p(0,.1,.5)],uv('black'));
      const tip=s.p(m+q*e,0,0).map((v,i)=>v-s.p(m,0,0)[i]);
      plane([p(e,-.42,-.05),p(e,-.42,.3),p(e,.1,.5),p(e,.1,-.05)],uv('black'),tip);
    }
    s.cap(l-.5,r+.5,B+y+.02,0+d,d+.42,uv('cope')); void big;
  };

  // Wings: gabled to the front and to the back.
  for(const [l,r,q] of [[0,A,-1],[E,W,1]]){
    const [f,le,b,ri]=rect(l,0,r,D).map((p,i,t)=>strip(p,t[(i+1)%4])), w=r-l, outer=q<0?le:ri, inner=q<0?ri:le;
    const bays=[2.05,5.1,8.15].flatMap(c=>[[c,...LEVELS[0]],[c,...UPPER]]), vents=[.6,3.6,6.6,9.6];
    for(const s of [f,b]){
      wall(s,0,w,LOW,bays); foot(s,0,w,vents); band(s,0,w,LOW-.42,[],.45); gutter(s,0,w,LOW,.5);
      pediment(s,w/2,w/2,LOW,TOP,0);
    }
    wall(outer,0,D,LOW,[2.2,6.2,10.2,14.2,18.2,22.2].flatMap(c=>[[c,...LEVELS[0]],[c,...UPPER]])); foot(outer,0,D,[4.2,8.2,12.2,16.2,20.2]);
    band(outer,0,D,LOW-.42,[],.45); gutter(outer,0,D,LOW,.5); pipe(outer,.35,LOW-.4); pipe(outer,D-.35,LOW-.4);
    // The part that stands in front of the middle.
    const n=q<0?[D-(D-F),D]:[0,D-F];
    { const [a,b]=n; area(inner,a,b,FLOOR,LOW); foot(inner,a,b); band(inner,a,b,LOW-.42,[],.45); gutter(inner,a,b,LOW,0,.42); }
    const m=(l+r)/2, h=w/2, slopeY=(TOP-LOW)/h, y=u=>TOP+.14-abs(u-m)*slopeY;
    const o=m+q*(h+.5), i=m-q*h, j=m-q*(h+.45);
    slope([at(o,-.5,y(o)),at(o,D+.5,y(o))],[at(m,-.5,y(m)),at(m,D+.5,y(m))],[0,1,0]);
    slope([at(i,-.5,y(i)),at(i,D+.5,y(i))],[at(m,-.5,y(m)),at(m,D+.5,y(m))],[0,1,0]);
    plane([at(i,F,y(i)),at(j,F,y(j)),at(j,D+.5,y(j)),at(i,D+.5,y(i))],uv('roof',0,.5));
    detail(()=>{const e=[at(m,-.5,y(m)+.05),at(m,D+.5,y(m)+.05)];for(const g of [-1,1])plane([e[0],e[1],at(m+g*.22,D+.5,y(m)-.09),at(m+g*.22,-.5,y(m)-.09)],uv('cope'));});
  }

  // Middle: five bays, a steep roof between two raised gables.
  const front=strip(P(E,F),P(A,F)), back=strip(P(A,R),P(E,R)), L=E-A, c0=L/2;
  const bay=[-7.15,-3.3,3.3,7.15].flatMap(q=>LEVELS.map(h=>[c0+q,...h]));
  {
    const gapL=c0-1.25, gapR=c0+1.25;
    wall(front,0,gapL,EAVE,bay.filter(h=>h[0]<c0)); wall(front,gapR,L,EAVE,bay.filter(h=>h[0]>c0));
    // Door bay: stone surround, name slab, window above.
    area(front,gapL,gapR,4.4,EAVE,-.001,'brick');
    const s=front;
    put(s,c0-.87,c0+.87,B+FLOOR,B+3.75,-.42,'door');
    for(const [a,b] of [[c0-1.25,c0-.87],[c0+.87,c0+1.25]])box(s,a,b,B+FLOOR,B+3.75,-.42,.14,'stone');
    box(s,c0-1.25,c0+1.25,B+3.75,B+4.42,-.42,.14,'stone');
    detail(()=>box(s,c0-1.33,c0+1.33,B+4.42,B+4.54,0,.2,'stone'));
    box(s,c0-1.3,c0+1.3,B+4.54,B+5.22,0,.13,'stone');
    detail(()=>{ // lantern
      box(s,c0-.03,c0+.03,B+4.1,B+4.16,.14,.42,'black'); box(s,c0-.1,c0+.1,B+3.72,B+4,.26,.46,'iron'); box(s,c0-.13,c0+.13,B+4,B+4.08,.23,.49,'black');
      for(const q of [-.1,.1])box(s,c0+q-.02,c0+q+.02,B+1.9,B+2.4,-.42,-.34,'cope');
    });
    // Upper window over the door, set in front of a black frame.
    box(s,c0-1.12,c0+1.12,B+5.22,B+5.36,0,.16,'stone');
    put(s,c0-.95,c0+.95,B+5.36,B+7.5,.012,'win3');
    for(const [a,b,e,g] of [[-1.02,-.95,5.36,7.5],[.95,1.02,5.36,7.5],[-1.02,1.02,7.5,7.57]])box(s,c0+a,c0+b,B+e,B+g,0,.03,'black');
    foot(s,0,c0-5.3,[1.6]); foot(s,c0+5.3,L,[L-1.6]);
    band(s,0,L,EAVE-.42,[[.12,.62],[c0-5.3,c0-4.75],[c0+4.75,c0+5.3],[L-.62,L-.12]]);
    gutter(s,0,c0-4.6,EAVE); gutter(s,c0+4.6,L,EAVE);
    pipe(s,.2,EAVE-.4); pipe(s,L-.2,EAVE-.4); pipe(s,c0-4.7,EAVE-.4); pipe(s,c0+4.7,EAVE-.4);
    area(back,0,L,8,EAVE); gutter(back,0,L,EAVE,0,.4);
    const m=(F+R)/2, h=(F-R)/2, g=(RIDGE-EAVE)/h, t=.5;
    for(const q of [-1,1]){const e=m+q*(h+.5);slope([at(A+t,e,EAVE+.03-.5*g+.4),at(E-t,e,EAVE+.03-.5*g+.4)],[at(A+t,m,RIDGE),at(E-t,m,RIDGE)]);}
    detail(()=>{for(const q of [-1,1])plane([at(A+t,m,RIDGE+.06),at(E-t,m,RIDGE+.06),at(E-t,m+q*.28,RIDGE-.12),at(A+t,m+q*.28,RIDGE-.12)],uv('cope'));});
    // Raised gables with a broad coping.
    for(const [u,q] of [[A,-1],[E,1]]){
      const s=q<0?strip(P(A,F),P(A,R)):strip(P(E,R),P(E,F)), n=s.length, y=EAVE+.45, Y=RIDGE+.45;
      sheet(s,[[0,LOW-.6],[0,y],[n/2,Y],[n,y],[n,LOW-.6]],0,'brick',4,3.2);
      const i=u-q*t, o=u+q*.1;
      for(const v of [F,R]){const e=v===F?F+.32:R-.32, z0=y-.32*g, sgn=v===F?1:-1;
        const top=[[u+q*.1,e,z0],[i,e,z0],[i,m,Y],[u+q*.1,m,Y]];
        plane(top.map(p=>at(...p)),uv('cope'));
        plane([at(i,e,z0),at(i,m,Y),at(i,m,Y-.75),at(i,e,z0-.75)],uv('cope'),side(-q,0));
        plane([at(o,e,z0),at(o,m,Y),at(o,m,Y-.2),at(o,e,z0-.2)],uv('cope'),side(q,0));
        plane([at(o,e,z0-.2),at(o,m,Y-.2),at(u,m,Y-.2),at(u,e,z0-.2)],uv('dim'),[0,-1,0]);
        plane([at(o,e,z0),at(i,e,z0),at(i,e,EAVE-.44),at(o,e,EAVE-.44)],uv('black'),side(0,sgn));
        // Shoulder of the coping over the wall below.
        for(const [w,d] of [[o,q],[i,-q]])plane([at(w,e,z0-.2),at(w,v,z0-.2),at(w,v,EAVE-.44),at(w,e,EAVE-.44)],uv('black'),side(d,0));
        plane([at(o,e,EAVE-.44),at(i,e,EAVE-.44),at(i,v,EAVE-.44),at(o,v,EAVE-.44)],uv('black'),[0,-1,0]);
      }
    }
  }
  // Later extension at the back, flat roofed.
  {
    const s=strip(P(A,0),P(E,0));
    wall(s,0,L,8.35,[-6.9,-3.45,0,3.45,6.9].flatMap(q=>[[c0+q,...LEVELS[0]],[c0+q,...UPPER]])); foot(s,0,L,[3.6,7,10.5,13.9]);
    box(s,0,L,B+8.35,B+8.62,-.4,.12,'cope');
    plane([at(A,0,8.36),at(E,0,8.36),at(E,R,8.36),at(A,R,8.36)],uv('dim'));
    for(const m of [.3,L-.3])pipe(s,m,8.3);
    for(const q of [strip(P(A,0),P(A,R)),strip(P(E,R),P(E,0))])q.surface(0,R,B+8.3,B+8.62,.01,uv('cope'));
  }

  // Portico.
  const hw=4.62, ps=strip(P(M+hw,PORCH),P(M-hw,PORCH)), pl=2*hw, pr=strip(P(M+hw,F),P(M+hw,PORCH)), pf=strip(P(M-hw,PORCH),P(M-hw,F));
  {
    const y=8.1, Y=9.08, deep=PORCH-F;
    for(const s of [ps,pr,pf]){area(s,0,s.length,y,Y,0,'blocks',2.4,1); detail(()=>box(s,0,s.length,B+y+.3,B+y+.34,0,.03,'dim'));}
    // Inner faces of the beams and the painted ceiling.
    const t=.72, inside=[[strip(P(M-hw+t,PORCH-t),P(M+hw-t,PORCH-t)),pl-2*t],[strip(P(M-hw+t,F),P(M-hw+t,PORCH-t)),deep-t],[strip(P(M+hw-t,PORCH-t),P(M+hw-t,F)),deep-t]];
    for(const [s,l] of inside)s.surface(0,l,B+y,B+8.72,0,uv('cream'));
    ps.cap(0,pl,B+y,0,-t,uv('dim')); pr.cap(0,deep-t,B+y,0,-t,uv('dim')); pf.cap(t,deep,B+y,0,-t,uv('dim'));
    plane([at(M-hw+t,F,8.72),at(M+hw-t,F,8.72),at(M+hw-t,PORCH-t,8.72),at(M-hw+t,PORCH-t,8.72)],uv('cream'),[0,-1,0]);
    front.surface(c0-hw+t,c0+hw-t,B+7.78,B+8.72,.09,uv('cream')); front.cap(c0-hw+t,c0+hw-t,B+7.78,.09,0,uv('dim'));
    detail(()=>box(front,c0-hw+t,c0+hw-t,B+7.78,B+7.87,.09,.15,'white'));
    gutter(ps,0,pl,Y+.38,.5); gutter(pr,0,deep,Y+.38,0); gutter(pf,0,deep,Y+.38,0);
    const y0=Y+.38, Y0=12.15;
    pediment(ps,hw,hw,y0,Y0,0);
    // Its roof runs back into the main one.
    const g=(RIDGE-EAVE)/((F-R)/2), kk=(Y0-y0)/hw, meet=h=>F-(h-EAVE)/g-.15;
    for(const q of [-1,1]){const e=hw+.5,h=Y0+.14-e*kk;
      const f=PORCH+.5, i=meet(h), j=meet(Y0+.14), t=(a,b)=>uv('roof',a,a,b,b)[0], w=.93, o=.05;
      plane([at(M+q*e,f,h),at(M,f,Y0+.14),at(M,i,Y0+.14),at(M+q*e,i,h)],[t(o,1),t(o,0),t(w,0),t(w,1)]);
      plane([at(M+q*e,i,h),at(M,i,Y0+.14),at(M,j,Y0+.14)],[t(o,1),t(o,0),t(1,0)]);
      detail(()=>plane([at(M,f,Y0+.2),at(M,j,Y0+.2),at(M+q*.22,j+.2,Y0+.05),at(M+q*.22,f,Y0+.05)],uv('cope')));}
    // Hidden lid: keeps the sun off the ceiling below.
    plane([at(M-hw,F-.6,9.35),at(M+hw,F-.6,9.35),at(M+hw,PORCH-.05,9.35),at(M-hw,PORCH-.05,9.35)],uv('dim'),[0,-1,0]);
    // Flag pole on the top, without a flag.
    for(const s of rect(M-.045,PORCH-.3,M+.045,PORCH-.21).map((p,i,r)=>strip(p,r[(i+1)%4])))s.surface(0,s.length,B+Y0,B+Y0+6,0,uv('iron'));

    // Tablet with the first name of the house.
    box(ps,hw-1.12,hw+1.12,B+y0+.55,B+y0+1.45,0,.09,'white');
    detail(()=>{
      const line=(text,mid,step,size,top,ink,s,d,set=glyphs,w=.8)=>[...text].forEach((c,i)=>{ if(set[c])for(const q of set[c].split('/'))for(const f of signStrips(q,w))
        face(f.map(([a,b])=>s.p(mid+step*(text.length-1)/2-i*step-(a-6.4)*size,B+top+b*size,d)),uv(ink));});
      line('校學官士軍世救',hw,.295,.0195,y0+1.36,'cut',ps,.1,glyphs,.62);
      line('1928',hw,.17,.017,y0+.91,'cut',ps,.1);
      line('구세군중앙회관',c0,.3,.0205,5.14,'cut',front,.14);
      line('THE SALVATION ARMY CENTRAL HALL',c0,.071,.0062,4.76,'cut',front,.14,small,.62);
    });
  }
  // Four round columns that taper towards a plain capital.
  const N=16, columns=[-4.18,-1.77,1.77,4.18], cv=PORCH-.42;
  for(const u of columns){
    const ring=(r,y)=>Array.from({length:N},(_,i)=>{const a=i/N*2*PI;return [M+u+r*cos(a),cv+r*sin(a),y];});
    const sqr=(h,y,Y,name)=>{const c=rect(M+u-h,cv-h,M+u+h,cv+h);c.forEach((p,i)=>strip(p,c[(i+1)%4]).surface(0,2*h,B+y,B+Y,0,uv(name)));
      const q=[[-h,-h],[h,-h],[h,h],[-h,h]].map(([a,b])=>[M+u+a,cv+b]);plane(q.map(([a,b])=>at(a,b,Y)),uv(name));plane(q.map(([a,b])=>at(a,b,y)),uv('dim'),[0,-1,0]);};
    sqr(.47,FLOOR,1.12,'stone');
    const prof=[[.45,1.12],[.46,1.24],[.37,1.33],[.355,3],[.334,5],[.3,7.05],[.335,7.1],[.33,7.18],[.295,7.22],[.3,7.5],[.42,7.84]];
    const draw=(p,q)=>{const a=ring(...p),b=ring(...q);
      for(let i=0;i<N;i++){const j=(i+1)%N,m=(i+.5)/N*2*PI, t=i/N*.96,T=(i+1)/N*.96, v0=1, v1=1-min(1,(q[1]-p[1])/2.9);
        plane([a[i],b[i],b[j],a[j]].map(w=>at(...w)),[uv('granite',t,t,v0,v0)[0],uv('granite',t,t,v1,v1)[0],uv('granite',T,T,v1,v1)[0],uv('granite',T,T,v0,v0)[0]],[side(cos(m),sin(m)),0].flat().slice(0,3).map((v,i)=>i===1?(p[0]-q[0])/(q[1]-p[1]):v));}};
    prof.slice(1).forEach((q,i)=>draw(prof[i],q));
    sqr(.46,7.84,8.1,'stone');
  }
  // Raised floor, steps between low sloping walls.
  {
    const pw=5.3, end=26.75, c=rect(M-pw,F,M+pw,end), s=c.map((p,i)=>strip(p,c[(i+1)%4]));
    for(const i of [0,1,3]){area(s[i],0,s[i].length,-1,FLOOR-.16,0,'blocks',2.4,1);s[i].surface(0,s[i].length,B-4.5,B-1,0,uv('dim'));box(s[i],0,s[i].length,B+FLOOR-.16,B+FLOOR,0,.05,'stone');}
    for(let a=-pw;a<pw-.01;a+=2.65)plane([at(M+a,F,FLOOR),at(M+a,end,FLOOR),at(M+a+2.65,end,FLOOR),at(M+a+2.65,F,FLOOR)],uv('granite'));
    detail(()=>{for(const q of [.9,2*pw-.9])s[0].surface(q-.17,q+.17,B+.3,B+.62,.012,uv('cut'));});
    for(let i=1;i<6;i++){const y=FLOOR-i*FLOOR/6, v=end+(i-1)*.33, t=strip(P(M+2.5,v+.33),P(M-2.5,v+.33));
      t.surface(0,5,B+(i===5?-3:y-FLOOR/6),B+y,0,uv(i%2?'step':'stone')); t.cap(0,5,B+y,-.36,0,uv('granite',0,1,.3,.2));}
    for(const q of [-1,1]){ // side walls of the steps
      const a=M+q*2.5,b=M+q*2.85, n=5, f=t=>.9-.72*t*t*(3-2*t), l=1.85;
      for(let i=0;i<n;i++){const v=end+l*i/n,w=end+l*(i+1)/n,y=f(i/n),Y=f((i+1)/n);
        plane([at(a,v,y),at(b,v,y),at(b,w,Y),at(a,w,Y)],uv('stone'));
        for(const [e,d] of [[a,-q],[b,q]])plane([at(e,v,-3),at(e,v,y),at(e,w,Y),at(e,w,-3)],uv('step'),side(d,0));}
      plane([at(a,end+l,-3),at(a,end+l,f(1)),at(b,end+l,f(1)),at(b,end+l,-3)],uv('step'),side(0,1));
    }
  }

  const asset=await pack(k,png), local=r=>r.map(([a,b])=>[a-x,b-z]);
  const body=(u,v,a,b,h,low=-4.5)=>({pts:local(rect(u,v,a,b)),low:B+low,h:B+h}), m=(F+R)/2;
  const coll=[body(0,0,A,D,LOW),body(E,0,W,D,LOW),body(A,0,E,F,8.4),body(A,R,E,F,EAVE),
    body(2.6,0,A-2.6,D,10,LOW),body(E+2.6,0,W-2.6,D,10,LOW),body(A,m-4.5,E,m+4.5,12.6,EAVE),
    body(M-hw,F,M+hw,PORCH,9.4,8.1),body(M-5.3,F,M+5.3,26.75,FLOOR),body(M-2.5,26.75,M+2.5,27.75,.48),
    ...columns.map(u=>body(M+u-.34,cv-.34,M+u+.34,cv+.34,8.1))];
  const brick=0x6f534b, far=[farBlock(local(rect(A,R,E,F)),B+13,0x767671),farBlock(local(rect(0,0,A,D)),B+10,brick),farBlock(local(rect(E,0,W,D)),B+10,brick),farBlock(local(rect(M-hw,F,M+hw,PORCH)),B+10.6,brick)];
  return {asset,coll,far};
}
