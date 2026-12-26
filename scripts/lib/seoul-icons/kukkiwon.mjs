// Kukkiwon, the central hall of taekwondo on a hill in Yeoksam-dong, finished
// on 30 November 1972.
// Sources: OpenStreetMap way 117790043 (the terrace, and the outline of the
// eaves on the west side), a drone photograph from the north (2019),
// photographs of the south entrance and of a side (2026) and an aerial view of
// January 2026, where the roof behind the crest is dark grey. It was blue in 2019.
// Estimates: heights (scaled from the photographs), seven bays on the long
// sides (the house speaks of eight round columns), the west side, the back of
// the terrace, the length of the roof vent, the place of the flue, lit rooms.
// The emblem on the sign, the two stone beasts and the flags are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {abs,floor,min,PI,cos,sin}=Math;
// Centre of the hall. East and south along its walls, which are turned 26.3 degrees.
const X=4614.41, Z=7153.34, E=[.8965,-.443];
const out=([a,b])=>[a*E[0]-b*E[1],a*E[1]+b*E[0]];
const rect=(w,n,e,s)=>[[e,n],[e,s],[w,s],[w,n]];
// Terrace over the ground floor, line of the upper columns, eaves, top of the tiles.
const BASE=rect(-18,-31,22,31), HALL=rect(-18,-23.8,18,23.8), EAVE=rect(-21.9,-27.7,21.9,27.7), RING=rect(-16.6,-22.3,16.6,22.3);
const FLOOR=48; // metres above the sea: the door sills

export function place(heightAt) {
  const x=X, z=Z, g=heightAt(x,z), at=pts=>pts.map(out).map(([a,b])=>[fix(a+x),fix(b+z)]);
  return {
    id:'kukkiwon',name:'국기원',english:'Kukkiwon',gu:'강남구',x,z,h:fix(FLOOR+17.2-g),r:44,
    base:fix(FLOOR-g),
    tile:'9_14',
    parcels:[{index:125,was:10.5,h:9.5,tint:[196,196,190],at:[4601.95,7154.65],
      key:'417265e6b06c41b37ce52c7f47e89a24a1473b6a5bca404ad854c1d9540de06b',
      pts:at(rect(-13,-19,13,19)).reverse()}],
    // The 10 m grid runs a slope through the north and east walls. The photographs
    // show the forecourt level with the doors there. [x, z, on record, corrected]
    levels:[
      [4590,7110,52.2,50.8],[4600,7110,52.5,50.6],[4610,7110,52.1,49.9],[4620,7110,52.3,49.2],[4630,7110,52.6,51.2],
      [4580,7120,51.6,49.8],[4590,7120,51.8,48.7],[4600,7120,51.4,48],[4610,7120,50.1,47.9],[4620,7120,51.2,48],[4630,7120,51.7,48.5],
      [4580,7130,51.2,48.8],[4590,7130,51.2,47.8],[4600,7130,51.3,47.8],[4610,7130,49.1,47.8],[4620,7130,49.8,47.8],[4630,7130,50.7,48],[4640,7130,51.6,50.2],
      [4580,7140,50.7,48.6],[4590,7140,49.7,47.7],[4630,7140,49.8,47.8],[4640,7140,50.6,48.4],
      [4580,7150,49.8,48.3],[4590,7150,48.7,47.6],[4630,7150,48.6,47.7],[4640,7150,49.5,47.7],[4640,7160,48.2,47.6],[4650,7150,50.1,48.9],
    ],
    pins:[{x:fix(x),z:fix(z),h:17,name:'국기원',english:'Kukkiwon'}],
  };
}

const glyphs={
  국:[14,'21 a1 a4/06 c6/66 68/29 a9 ac'],기:[14,'11 71 74 56 2a/c0 cc'],원:[14,'31 51 62 63 54 34 23 22 31/06 86/46 48/c0 c9/97 c7/29 2b bb'],
  K:[10,'11 1a/81 25/45 8a'],U:[10.5,'11 18 2a 7a 88 81'],I:[4.5,'21 2a'],W:[13,'11 3a 65 9a b1'],O:[11,'21 71 82 89 7a 2a 19 12 21'],N:[11,'1a 11 9a 91'],
};

export async function build(site) {
  const k=kit(site,[['wall',[203,203,198]],['trim',[210,209,203]],['shade',[156,157,154]],['frame',[146,150,152]],['blue',[58,104,150]],['deep',[30,56,104]],['tile',[70,82,74]],['metal',[150,154,156]],['stone',[158,157,152]],['bronze',[66,58,44]],['gold',[142,116,66]],['deck',[72,72,69]]],.78,512);
  const {cell,uv,png,strip,face,put,box,detail}=k, {x,z,base:B}=site;
  const W=p=>{const [a,b]=out(p);return [a+x,b+z];};
  const P=(a,b,y)=>{const [i,j]=W([a,b]);return [i,B+y,j];};
  const sides=ring=>ring.map((p,i)=>strip(W(p),W(ring[(i+1)%ring.length])));

  // Painted render, 8 by 8 m: rain streaks and faint patches.
  cell('plaster',0,0,204,204,(u,v,i,j)=>{
    const s=hash(i>>1,7)*.02+hash(i>>4,9)*.018;
    return pair([204,204,199].map(c=>c*(.955+s+.016*hash(i>>5,j>>5)+.012*hash(i,j))),[4,4,4]);
  });
  // Grey-green clay tiles: one stretch of the slope, ribs running down.
  for(let n=0;n<2;n++)cell('tiles'+n,208+n*104,0,100,160,(u,v,i,j)=>{
    const rib=i%8, row=floor(j/4), old=.09*hash(floor(i/8)+n*13,row)+.07*hash(floor(i/24)+n*5,row>>3);
    const lit=[.72,.9,1.06,1.12,1.06,.9,.74,.66][rib]*(j%4===3?.8:1);
    return pair([98,112,98].map((c,q)=>c*(lit*.9+old)+(q===1?0:2)),[3,4,4]);
  });
  cell('seam',416,0,92,92,(u,v,i,j)=>pair([84,84,80].map(c=>c*(i%11===0?.78:i%11===1?1.08:.95+.05*hash(floor(i/11),3)+.035*hash(i>>3,j>>3))),[3,3,4]));
  cell('soffit2',416,96,92,64,(u,v,i,j)=>pair([212,213,210].map(c=>c*(j%4===0?.8:.98+.03*hash(j>>2,2))*(i===0?.85:1)),[7,7,6]));
  // Open course of half-round tiles under the coping of the terrace.
  cell('course',208,164,148,18,(u,v,i,j)=>{
    const q=(i%12-5.5)/5.6, r=(j+1)/14, ring=Math.hypot(q,1-r);
    return pair(ring<.98&&ring>.62?[196,196,190]:ring<=.62&&j>6?[78,80,78]:[118,120,116],[4,4,4]);
  });
  // Edge of the eaves: round tile ends over a white board.
  cell('ends',360,164,148,18,(u,v,i,j)=>{
    const q=(i%8-3.5), d=Math.hypot(q,j-3.2);
    return pair(j<7?(d<2.4?[104,118,106]:d<3.4?[52,62,56]:[74,86,78]):j===7?[138,140,136]:[206,206,200],[4,4,4]);
  });
  cell('fascia',208,186,180,40,(u,v,i,j)=>{
    const drip=hash(i>>2,21)*.022*(1-v)+hash(i>>5,22)*.02+.01*hash(i,j);
    return pair([204,204,198].map(c=>c*(.99-drip)*(i===0||i===88?.78:1)),[5,5,5]);
  });
  cell('slate',392,186,116,40,(u,v,i,j)=>pair([76,84,91].map(c=>c*(.93+.1*hash(i>>1,j)+.05*hash(i>>4,j>>4)-(i%29===0?.12:0))),[12,14,15]));
  // One bay of the upper floors: four panes with curtains, small sashes below.
  const bay=(name,cx,cy,n,sash)=>cell(name,cx,cy,168,64,(u,v,i,j)=>{
    const p=floor(i/41), a=i-p*41, foot=sash&&j>47, bar=a<2||j<2||j>58||i>161||(foot&&(j<51||j>56||(a%20)<4));
    if(bar)return pair([168,171,171],[11,11,10]);
    const h=hash(p+n*4,sash?3:8), fold=.86+.2*abs(sin((i+n*7)*.62))+.05*hash(i,1);
    const curtain=h>.62||(!sash&&(a<9&&p===0||a>30&&p===3));
    let day=foot?mix([92,100,108],[60,66,74],v):mix([118,126,134],[64,68,74],v);
    if(!foot&&curtain)day=mix(day,[122,98,108].map(c=>c*fold),.72);
    else if(!foot)day=mix(day,[104,100,108].map(c=>c*fold),.45);
    const lit=n===1?p<3:n===3&&p===2;
    return pair(day,lit?mix([206,184,138],[132,112,80],v).map(c=>c*(curtain?.62*fold:foot?.7:.9)):[8,9,12]);
  });
  for(let n=0;n<4;n++)bay('up'+n,(n%3)*170,230+floor(n/3)*66,n,true);
  for(let n=0;n<4;n++)bay('low'+n,((n+1)%3)*170,296+floor((n+1)/3)*66,n+0,false);
  // Dark shop-like glass under the terrace.
  for(let n=0;n<2;n++)cell('ground'+n,n?0:340,n?428:362,168,64,(u,v,i,j)=>{
    const p=floor(i/41), a=i-p*41, low=j>45;
    if(a<2||i>161||j<2||j===16||j===17||j===45||j===46)return pair([96,98,98],[9,9,8]);
    if(low)return pair([178,178,172].map(c=>c*(.95+.05*hash(i>>2,j>>2))),[8,8,8]);
    return pair(mix([62,70,76],[30,34,40],v).map(c=>c*(.9+.2*hash(p,n+31))),n&&p>0?mix([196,186,156],[126,112,84],v):[8,9,11]);
  });
  // Entrances: two pairs of glass doors in a blue surround, and plain ones.
  for(const [name,cx,edge,sur] of [['doorS',170,[36,62,116],true],['doorN',340,[120,122,122],false]])cell(name,cx,428,168,64,(u,v,i,j)=>{
    const m=abs(i-81.5);
    if(sur&&(j<9||m<5||m>76))return pair(edge.map(c=>c*(j===8||m>76&&m<77?.7:1)),[12,18,36]);
    const a=i%19; // steel frames
    if(a<2||j<11||j>56||m>79)return pair([164,166,166],[34,32,28]);
    if(a===15&&j>31&&j<42)return pair([196,198,198],[70,66,56]);
    return pair(mix([66,76,86],[30,34,40],v),mix([214,196,152],[150,128,88],v));
  });

  const plaster=(s,l,r,y,Y,d=0)=>{
    for(let a=l;a<r-.01;){const e=min(r,(floor(a/8+1e-6)+1)*8);
      for(let b=y;b<Y-.01;){const t=min(Y,(floor(b/8+1e-6)+1)*8), u=floor(a/8+1e-6)*8, v=floor(b/8+1e-6)*8;
        put(s,a,e,B+b,B+t,d,'plaster',(a-u)/8,(e-u)/8,(b-v)/8,(t-v)/8); b=t;}
      a=e;}
  };
  const column=(a,b,y,Y,r=.42,n=12,name='wall')=>{
    const at=i=>{const t=-2*PI*i/n;return [a+r*cos(t),b+r*sin(t)];}; // counted so that the faces look out
    for(let i=0;i<n;i++){const s=strip(W(at(i+1)),W(at(i)));s.surface(0,s.length,B+y,B+Y,0,uv(name));}
  };
  // A bar that follows points in space, w wide and h high.
  const bar=(pts,w,h,name,caps=true)=>{
    for(let i=0;i+1<pts.length;i++){
      const [p,q]=[pts[i],pts[i+1]], L=Math.hypot(q[0]-p[0],q[2]-p[2]), n=[(q[2]-p[2])/L*w/2,-(q[0]-p[0])/L*w/2], c=uv(name);
      const v=(o,s,up)=>[o[0]+n[0]*s,o[1]+up,o[2]+n[1]*s];
      face([v(p,1,0),v(p,1,h),v(q,1,h),v(q,1,0)],c); face([v(q,-1,0),v(q,-1,h),v(p,-1,h),v(p,-1,0)],c);
      face([v(p,-1,h),v(q,-1,h),v(q,1,h),v(p,1,h)],c);
      if(caps&&!i)face([v(p,-1,0),v(p,-1,h),v(p,1,h),v(p,1,0)],c);
      if(caps&&i+2===pts.length)face([v(q,1,0),v(q,1,h),v(q,-1,h),v(q,-1,0)],c);
    }
  };

  // Heights over the door sill.
  const BEAM=2.7, DECK=3.45, COPE=4.3, TOP=11.1, EDGE=11.35, CREST=14.1, foot=-5;

  // Upper floors: round columns, two bands of windows.
  const hall=sides(HALL), bays=[7,5,7,5];
  hall.forEach((s,i)=>{
    const n=bays[i], w=s.length/n, west=i===2, d=-.22;
    for(let q=0;q<n;q++){
      const l=q*w, r=l+w, a=l+.4, b=r-.4, pick=j=>floor(hash(q*5+i*3,j+2)*4);
      plaster(s,l,r,west?foot:DECK,3.8,d);
      put(s,a,b,B+3.8,B+6,d-.3,'low'+pick(1));
      plaster(s,l,r,6,7.15,d);
      put(s,a,b,B+7.15,B+9.7,d-.3,'up'+pick(4));
      plaster(s,l,r,9.7,TOP,d);
      for(const [y,Y] of [[3.8,6],[7.15,9.7]]){
        s.cap(a,b,B+y,d-.3,d,uv('trim')); s.cap(a,b,B+Y,d,d-.3,uv('shade'));
        s.surface(l,a,B+y,B+Y,d,uv('wall')); s.surface(b,r,B+y,B+Y,d,uv('wall'));
        s.end(a,B+y,B+Y,d,d-.3,uv('wall')); s.end(b,B+y,B+Y,d-.3,d,uv('wall'));
        detail(()=>{for(let m=1;m<4;m++)box(s,a+(b-a)*m/4-.03,a+(b-a)*m/4+.03,B+y,B+Y,d-.3,d-.2,'frame');box(s,a,b,B+y-.02,B+y+.07,d-.3,d+.06,'trim');});
      }
      // The lintel stands out in two steps under the soffit.
      box(s,l+.3,r-.3,B+10.45,B+TOP,d,d+.16,'wall');
      detail(()=>{box(s,(l+r)/2-.015,(l+r)/2+.015,B+9.7,B+10.45,d,d+.012,'shade');box(s,(l+r)/2-.015,(l+r)/2+.015,B+6.1,B+7.1,d,d+.012,'shade');});
      const [p,e]=[HALL[i],HALL[(i+1)%4]], c=t=>p.map((v,j)=>v+(e[j]-v)*t);
      const from=west||q===0&&i===3?foot:DECK;
      column(...c(q/n),from,TOP);
      if(from===DECK)detail(()=>column(...c(q/n),DECK,DECK+.18,.5,12,'trim'));
    }
  });
  // West side at ground level: windows between the columns.
  {
    const s=hall[2], w=s.length/7;
    for(let q=0;q<7;q++){const a=q*w+.55,b=(q+1)*w-.55;put(s,a,b,B+.1,B+2.6,-.2,'ground'+(q%3===1?1:0));box(s,a-.06,b+.06,B+2.6,B+2.75,-.22,-.02,'trim');box(s,q*w+.4,(q+1)*w-.4,B+3.05,B+3.5,-.22,.05,'trim');}
  }

  // Ground floor under the terrace, set back below the deep white band.
  const back=1.3, base=sides(BASE), low=sides(rect(-18,-31+back,22-back,31-back));
  const POSTS=[[0,7.2,14,20.8,27.6,34.4,41.2,48,54.8,62],[0,4,11.2,18.4,25.6,32.8,40],null,[0,7.2,14.4,21.6,28.8,36,40]];
  const DOOR=[null,[17.6,26.4],null,[14.7,21.3]];
  base.forEach((s,i)=>{
    if(i===2){ // the ends of the terrace beside the columns
      for(const [l,r] of [[0,7.2],[54.8,62]]){plaster(s,l,r,foot,BEAM);put(s,l+.4,r-.4,B+.1,B+2.6,.012,'ground0');put(s,l,r,B+BEAM,B+4,0,'fascia');s.surface(l,r,B+4,B+COPE,0,uv('trim'));}
      return;
    }
    const L=s.length, w=low[i], shift=i===1?back:0, posts=POSTS[i];
    for(let q=0;q+1<posts.length;q++){
      const l=posts[q], r=posts[q+1];
      put(s,l,r,B+BEAM,B+4,0,'fascia',0,(r-l)/7.2);
      for(let a=l;a<r-.05;a+=3.6)put(s,a,min(r,a+3.6),B+4,B+COPE-.1,-.04,'course',0,(min(r,a+3.6)-a)/3.6);
      const a=Math.max(0,l-shift-(i===0?back:0)), b=min(w.length,r-shift-(i===0?back:0));
      const door=DOOR[i], cut=door&&b>door[0]-shift&&a<door[1]-shift;
      if(!cut)glazing(w,a,b,'ground'+(hash(q,i+4)>.6?1:0),posts[q+1]-l);
      else{
        const [c,e]=door.map(v=>v-shift);
        if(a<c-.05)glazing(w,a,min(b,c),'ground0',7.2);
        if(b>e+.05)glazing(w,Math.max(a,e),b,'ground0',7.2);
      }
    }
    if(DOOR[i]){
      const [c,e]=DOOR[i].map(v=>v-shift);
      put(w,c,e,B,B+BEAM,i===1?.25:-.3,i===1?'doorS':'doorN');
      if(i===1){w.end(c,B,B+BEAM,.25,0,uv('deep'));w.end(e,B,B+BEAM,0,.25,uv('deep'));}
      else{w.end(c,B,B+BEAM,0,-.3,uv('shade'));w.end(e,B,B+BEAM,-.3,0,uv('shade'));w.cap(c,e,B,-.3,0,uv('stone'));}
      w.surface(c,e,B+foot,B,0,uv('stone'));
    }
    s.cap(0,L,B+BEAM,0,-back,uv('soffit2').map((q,j,a)=>[a[1],a[2],a[3],a[0]][j]));
    box(s,-.08,L+.08,B+COPE-.1,B+COPE+.06,-.3,.08,'trim');
    s.cap(0,L,B+4,-.3,0,uv('trim'));
    const inner=strip([...W(i===0?[21.7,31]:i===1?[-18,30.7]:[22,-30.7])],[...W(i===0?[21.7,-31]:i===1?[22,30.7]:[-18,-30.7])]);
    inner.surface(0,inner.length,B+DECK-.05,B+COPE,0,uv('shade'));
    // Slim round posts under the edge, with a downpipe beside every second one.
    posts.forEach((m,q)=>{
      const pt=i===0?[21.55,-31+m]:i===1?[22-m,30.55]:[-18+m,-30.55];
      if(q===0||q===posts.length-1&&i!==0||DOOR[i]&&m>DOOR[i][0]&&m<DOOR[i][1])return;
      if(m===L)return;
      column(...pt,foot,BEAM,.2,8);
      if(q%2)detail(()=>{const o=i===0?[-.25,.42]:i===1?[-.42,-.25]:[.42,.25];column(pt[0]+o[0],pt[1]+o[1],-.6,BEAM,.07,6,'metal');});
    });
  });
  function glazing(w,a,b,name,span){
    if(b-a<.05)return;
    put(w,a,b,B-.05,B+BEAM,0,name,0,min(1,(b-a)/min(span,7.2)));
    w.surface(a,b,B+foot,B-.05,.06,uv('shade')); w.cap(a,b,B-.05,0,.06,uv('stone'));
    detail(()=>box(w,a+.02,a+.14,B-.05,B+BEAM,0,.07,'frame'));
  }
  // Floor of the terrace round the hall.
  for(const [a,b,c,d] of [[-18,-31,22,-23.8],[-18,23.8,22,31],[18,-23.8,22,23.8]]){
    const m=(c-a)>(d-b);
    for(let q=0;q<5;q++){const t=i=>m?[a+(c-a)*i/5,b,a+(c-a)*(i+1)/5,d]:[a,b+(d-b)*i/5,c,b+(d-b)*(i+1)/5];const [e,f,g,h]=t(q);
      face([P(e,f,DECK),P(e,h,DECK),P(g,h,DECK),P(g,f,DECK)],uv('stone'));}
  }

  // Tiled skirt: flat at the eaves, steep at the crest, turned up at the corners.
  {
    const rise=t=>abs(2*t-1), lift=t=>.62*rise(t)**7, horn=t=>.5*rise(t)**14;
    const span=[14,12,14,12], rows=5;
    const point=(i,t,w)=>{
      const o=.3*rise(t)**7*(1-w), e=EAVE.map(([a,b])=>[a+Math.sign(a)*o,b+Math.sign(b)*o]);
      const [p,q,r,s]=[e[i],e[(i+1)%4],RING[i],RING[(i+1)%4]];
      const m=(u,v)=>u.map((c,j)=>c+(v[j]-c)*t), A=m(p,q), C=m(r,s);
      return P(A[0]+(C[0]-A[0])*w,A[1]+(C[1]-A[1])*w,EDGE+lift(t)*(1-w)+(CREST-EDGE)*(.5*w+.5*w*w));
    };
    const drop=(p,v)=>[p[0],p[1]-v,p[2]];
    for(let i=0;i<4;i++){
      const n=span[i], [h0,h1]=[HALL[i],HALL[(i+1)%4]].map(p=>p.map(v=>v-Math.sign(v)*.3)); // reaches behind the wall face
      for(let q=0;q<n;q++){
        const t=q/n,T=(q+1)/n,name='tiles'+(hash(q,i+50)>.5?1:0);
        for(let r=0;r<rows;r++){
          const w=r/rows,V=(r+1)/rows,u=uv(name,1,0,1-w,1-V);
          const quad=[point(i,t,w),point(i,t,V),point(i,T,V),point(i,T,w)];
          face([quad[0],quad[1],quad[2]],[u[0],u[1],u[2]]); face([quad[0],quad[2],quad[3]],[u[0],u[2],u[3]]);
        }
        const [a,b]=[point(i,t,0),point(i,T,0)], c=uv('ends',1,0);
        face([drop(a,.5),a,b,drop(b,.5)],c);
        const m=v=>P(h0[0]+(h1[0]-h0[0])*v,h0[1]+(h1[1]-h0[1])*v,TOP), s=uv('soffit2'), M=[m(t),m(T)];
        face([drop(a,.5),drop(b,.5),M[1]],[s[0],s[3],s[2]]); face([drop(a,.5),M[1],M[0]],[s[0],s[2],s[1]]);
      }
      // White crest with raised corners, and the hip ridges.
      const N=16, crest=Array.from({length:N+1},(_,q)=>{const v=q/N,t=.5-.5*cos(PI*v),[a,b]=[RING[i],RING[(i+1)%4]];return P(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,CREST-.12+horn(t));});
      bar(crest,.5,.42,'trim');
      bar(Array.from({length:7},(_,q)=>{const p=point(i,0,q/6);return [p[0],p[1]-.06,p[2]];}),.42,.34,'trim');
    }
  }
  // Dark sheet roof behind the crest: low gable, its ridge north to south, with a raised vent.
  {
    const a=16.75, b=22.45, hi=15.3, lo=13.2, end=20.6, n=6;
    RING.forEach((_,i)=>{const q=strip(W(RING[(i+1)%4]),W(RING[i]));q.surface(0,q.length,B+12.9,B+CREST,.25,uv('shade'));});
    const slab=(A,b0,b1,yo,yi,inner=0,parts=n)=>{for(let q=0;q<parts;q++){
      const c=b0+(b1-b0)*q/parts,d=b0+(b1-b0)*(q+1)/parts,u=uv('seam');
      face([P(A,d,yo),P(A,c,yo),P(inner,c,yi),P(inner,d,yi)],u); face([P(-A,c,yo),P(-A,d,yo),P(-inner,d,yi),P(-inner,c,yi)],u);}};
    slab(a,-end,end,lo,hi);
    for(const v of [-1,1]){const g=[P(v*a,v*end,lo),P(0,v*end,hi),P(-v*a,v*end,lo)];face([g[0],g[2],g[1]].reverse(),uv('deck').slice(0,3));
      face([P(-v*a,v*end,lo),P(v*a,v*end,lo),P(v*a,v*b,lo),P(-v*a,v*b,lo)].reverse(),uv('deck'));}
    bar([P(0,-end-.1,hi-.05),P(0,-9,hi-.05)],.55,.16,'trim'); bar([P(0,9,hi-.05),P(0,end+.1,hi-.05)],.55,.16,'trim');
    const V=[4.2,9];
    sides(rect(-V[0],-V[1],V[0],V[1])).forEach(s=>s.surface(0,s.length,B+14.5,B+16.3,0,uv('deck')));
    slab(4.65,-9.45,9.45,16.2,17.1,0,3);
    for(const v of [-1,1])face([P(v*4.2,v*V[1],16.2),P(-v*4.2,v*V[1],16.2),P(0,v*V[1],17.05)],uv('deck').slice(0,3));
    for(const v of [-1,1])face([P(-v*4.65,-v*9.45,16.2),P(-v*4.65,v*9.45,16.2),P(-v*4.2,v*9.45,16.2),P(-v*4.2,-v*9.45,16.2)],uv('deck'));
    bar([P(0,-9.5,17.06),P(0,9.5,17.06)],.5,.14,'trim');
  }

  // Lettering: raised strokes on the band.
  const letters=(s,text,left,size,y,d,name,gap=0,thick=.95)=>{ // left: metres from the end of the side, as read
    let u=0;
    for(const c of text){const [step,lines]=glyphs[c];
      for(const line of lines.split('/'))for(const f of signStrips(line,thick)){
        face(f.map(([a,b])=>s.p(s.length-left-(u+a)*size,B+y+b*size,d)),uv(name));}
      u+=step+gap;}
  };
  // North band: three characters far apart over the doors.
  for(const [d,name] of [[.03,'shade'],[.1,'gold']])letters(base[3],'국기원',22-3.7,.068,3.77,d,name,30);
  // South band: a slate board with the name in Korean and in Latin letters.
  {
    const s=base[1], l=16.1, r=27.9;
    box(s,l-.12,r+.12,B+2.62,B+4.42,0,.42,'trim');
    put(s,l,r,B+2.72,B+4.32,.44,'slate');
    s.end(l,B+2.72,B+4.32,.44,.42,uv('trim')); s.end(r,B+2.72,B+4.32,.42,.44,uv('trim'));
    for(const [d,name] of [[.47,'dark'],[.55,'bronze']]){letters(s,'국기원',40-r+1,.082,4.03,d,name,5.5,1.1);letters(s,'KUKKIWON',40-r+6.6,.054,3.9,d,name,.6,1.05);}
  }

  // South entrance: landing, broad steps and low side walls with a pierced tile course.
  {
    const g=-.9, steps=(ring0,n,run,drop,side)=>{for(let q=0;q<n;q++){
      const y=-q*drop, r=ring0(q*run), T=sides(r);
      T.forEach((s,i)=>{if(i===side)return;s.surface(0,s.length,B+y-(q===n-1?4:drop),B+y,0,uv('stone'));});
      const [p,o,m,e]=r; face([p,e,m,o].map(([a,b])=>P(a,b,y)),uv(q%2?'pale':'stone'));}};
    steps(o=>rect(-4.8,29.6,4.8,33.4+o),6,.36,-g/6,3);
    for(const a of [-5.05,5.05]){
      const w=sides(rect(a-.22,31.05,a+.22,36.6));
      w.forEach((s,i)=>{
        s.surface(0,s.length,B-4,B-.35,0,uv('stone'));
        if(i%2)s.surface(0,s.length,B-.35,B+.4,0,uv('stone'));
        else for(const y of [-.35,.02])for(let q=0;q<2;q++)put(s,s.length*q/2,s.length*(q+1)/2,B+y,B+y+.375,0,'course',0,.8);
        box(s,-.08,s.length+.08,B+.4,B+.54,-.22,.08,'trim');
      });
    }
    // Kerb with the bare flag poles on both sides.
    detail(()=>{for(const v of [-1,1]){
      const [a,b]=v<0?[-17.5,-6.4]:[6.4,17.5];
      sides(rect(a,35.6,b,36.3)).forEach(s=>{s.surface(0,s.length,B-3,B-.55,0,uv('stone'));});
      face([P(a,35.6,-.55),P(a,36.3,-.55),P(b,36.3,-.55),P(b,35.6,-.55)],uv('stone'));
      for(let q=0;q<9;q++)column(a+.6+q*1.24,35.95,-.55,5.2,.045,4,'metal');
    }});
    // Two low steps before the north doors.
    steps(o=>rect(-3.8-o,-32.3-o,3.8+o,-29.7),2,.36,.16,1);
  }
  // Round white flue in front of the north band, with its ladder and platform.
  {
    const a=-8.4, b=-31.75, H=15.6;
    column(a,b,foot,H,.62,14); const top=[];for(let i=0;i<14;i++)top.push([a+.62*cos(2*PI*i/14),b+.62*sin(2*PI*i/14)]);
    for(let i=1;i<13;i++)face([P(...top[0],H),P(...top[i+1],H),P(...top[i],H)],uv('dark').slice(0,3));
    detail(()=>{
      column(a,b,8,8.12,1,14,'metal'); column(a,b,8.95,9.02,1,14,'metal');
      const f=strip(W([a-.62,b-.62]),W([a+.62,b-.62]));
      for(const m of [.42,.8])box(f,m,m+.04,B+1,B+H+.5,.06,.1,'metal');
      for(let y=1.2;y<H;y+=.6)box(f,.46,.8,B+y,B+y+.035,.06,.1,'metal');
      for(const q of [-.4,0,.4])column(a+q,b,H,H+1.3,.025,4,'metal');
    });
  }

  const asset=await pack(k,png), local=ring=>ring.map(out);
  const coll=[{pts:local(HALL),low:B-5,h:B+CREST},
    ...[rect(-18,-31,22,-23.8),rect(-18,23.8,22,31),rect(18,-23.8,22,23.8)].map(r=>({pts:local(r),low:B-5,h:B+DECK})),
    {pts:local(rect(-9,-32.35,-7.8,-31)),low:B-5,h:B+15.6}];
  const far=[farBlock(local(HALL),B+11.2,0xc8c8c2),farBlock(local(BASE),B+4.2,0xc4c4be),farBlock(local(EAVE),B+12.9,0x62705f,B+11.1),farBlock(local(RING),B+14.4,0x55554f,B+12.8)];
  return {asset,coll,far};
}
