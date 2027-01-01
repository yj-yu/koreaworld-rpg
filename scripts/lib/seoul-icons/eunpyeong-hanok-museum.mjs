// Eunpyeong History and Hanok Museum in Jingwan-dong, opened in October 2014.
// Sources: OpenStreetMap way 976970948 (plan) and four photographs of July 2022:
// the north-east front from the drive, the same front from the pavement across the
// lawn, the lawn, and the sign with a line drawing of the whole house (two shells
// on columns, stair on the right, open terrace, observatory on the roof, pavilion
// behind a gap in the parapet). News texts: one floor below and two above, 2,818 m2.
// The camera of the first photograph was found again from the mapped plan. Front,
// round corners, columns, signs, doors and heights were measured with it, to about
// half a metre. The ground in front was too high in the elevation grid.
// Estimates, seen in no photograph: the back and the south-west side, the walls of
// the middle floor there, paving and beds on the roof, the south part of the terrace,
// the form and exact place of the pavilion, the block under it and its stair, lit rooms. The emblem in
// front of the name is left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,cos,sin,hypot,PI,abs}=Math;
// s runs along the front from its south-east corner to the north-west, t into the building.
const O=[-3504.37,-8205.5], S=[-.779,-.627], T=[-.627,.779];
const at=([s,t])=>[O[0]+S[0]*s+T[0]*t,O[1]+S[1]*s+T[1]*t];
const AT=at([10,2]).map(fix);
// Metres over the sea, then heights over the entrance.
const FLOOR=70.1, LOW=-4, SOFFIT=3.3, TERRACE=4.2, RAIL=5.4, UNDER=7.25, DECK=13.3, TOP=14.5, LEAN=.5;
// Left end of the upper shell, u metres from the round corner and o metres out of it.
const end=(u,o=0)=>[.6+.662*u-.749*o,13+.749*u+.662*o];
// Round corners get a point between each two measured ones.
const soft=(ring,open)=>ring.flatMap((p,i)=>{const n=ring.length,q=ring[(i+1)%n],a=ring[(i+n-1)%n],b=ring[(i+2)%n],L=hypot(q[0]-p[0],q[1]-p[1]);
  if(L>2.4||open&&(i<1||i>n-3))return [p]; const m=v=>{const l=min(1,3/hypot(p[0]-a[0],p[1]-a[1])),k=min(1,3/hypot(b[0]-q[0],b[1]-q[1]));return (p[v]+q[v])/2+((p[v]-a[v])*l-(b[v]-q[v])*k)/16;};return [p,[m(0),m(1)]];});
const rect=(a,b,A,B)=>[[a,b],[a,B],[A,B],[A,b]];
// All outlines are clockwise on a map: along the front from right to left, then round.
const UPPER=soft([[20.1,0],[10.4,0],[.84,0],[-.2,.2],[-1.2,.7],[-2.1,1.5],[-2.8,2.6],[-3.3,3.9],[-3.5,5.4],[-3.3,7],[-2.8,8.5],[-1.9,10],[-.8,11.45],end(0),end(22),end(25.5),end(40.6),
  [28.1,43.9],[28.7,43.1],[32.9,19.8],[33,18],[32.8,16.4],[32.2,14.6],[28.1,5.8],[27.2,4.1],[26,2.6],[24.4,1.3],[22.4,.4]]), GAP=UPPER.findIndex(p=>hypot(p[0]-end(22)[0],p[1]-end(22)[1])<.01);
const BAND=soft([[16.9,0],[6.6,0],[1.6,0],[.4,.15],[-.8,.6],[-1.9,1.35],[-2.8,2.4],[-3.5,3.7],[-3.9,5.2],[-4,6.7],[-3.6,8.4],[-2.8,10],[-1.5,11.4],[0,12.2]],true);
const EAST=[[0,12.2],[-6.8,14.2],[-22,26.7],[-14.5,30.1],[-19,43.7],[3.7,53.2],[29.6,46],[35.2,24],[35.4,17],[34.6,10.5],[33.2,5]];
const CURVE=[[29.3,5],[28.5,3.3],[27.4,1.8],[25.9,.7],[24.2,.1],[22.8,0],[16.9,0]];
const INNER=[[16.9,6.5],[6.2,6.5],[6.2,12.2],[0,12.2]];
const HALL=[[24,8],[7.2,8],[7.2,15.2],[27,37.7],[30,20],[28.8,14]];
const COLS=[[.3,1.7,LOW,UNDER],[2.6,1.2,LOW,SOFFIT],[-1.9,7.6,TERRACE,UNDER],[-2,7.6,LOW,SOFFIT],[5.1,1.3,TERRACE,UNDER],[3.3,8.6,TERRACE,UNDER],[13,1.3,TERRACE,UNDER],[20.6,1.6,TERRACE,UNDER],[25.6,5.4,TERRACE,UNDER],[31,19,TERRACE,UNDER],[28,40,TERRACE,UNDER]];


export function place(heightAt) {
  const [x,z]=AT, g=heightAt(x,z);
  return {
    id:'eunpyeong-hanok-museum',near:500,name:'은평역사한옥박물관',english:'Eunpyeong History Hanok Museum',gu:'은평구',x,z,h:fix(FLOOR+TOP-g),r:54,
    levels3:{zero:fix(FLOOR-g)},
    // The grid carried the hill over the forecourt and the ground floor.
    levels:[[-3510,-8230,72.7,69.9],[-3520,-8230,74.1,70.1],[-3530,-8230,71.4,70.9],[-3520,-8240,70.6,70.3],
      [-3510,-8220,72.2,70.1],[-3520,-8220,73.7,70.1],[-3530,-8220,74.1,71.5],
      [-3510,-8210,72.7,70.1],[-3520,-8210,74.7,70.1],[-3530,-8210,74.8,71],
      [-3510,-8200,73.7,70.1],[-3520,-8200,74.8,70.1],[-3530,-8200,73.8,71],[-3540,-8200,74.9,73.9],
      [-3500,-8190,71.6,70.2],[-3510,-8190,74.1,70.1],[-3520,-8190,74.8,70.1],[-3550,-8190,75,73.9],
      [-3500,-8180,71.6,70.9],[-3510,-8180,74.2,71.5],[-3550,-8180,75,74.1]],
    tile:'-8_-17',
    parcels:[{index:36,was:15,h:6,tint:[78,78,82],at:[-3521.65,-8189],
      key:'1c7e4ea099bbad1bdda66798c746dee3a038aa0c7a01b57fdd15dbda553df2c5',
      pts:rect(11,13,23,22).map(p=>at(p).map(fix))}],
    pins:[{x,z,h:14,name:'은평역사한옥박물관',english:'Eunpyeong History Hanok Museum'}],
  };
}

const glyphs={
  은:[14,'50 70 81 82 73 53 42 41 50/05 c5/28 2b bb'],평:[15,'11 81/31 35/61 65/06 86/b0 b7/82 b2/84 b4/67 87 99 8b 6b 59 67'],
  역:[15,'31 51 62 65 56 36 25 22 31/b0 b6/82 b2/84 b4/28 b8 bc'],사:[15,'41 08/44 79/a1 ab/a5 d5'],한:[15,'21 61/03 83/34 54 65 56 36 25 34/b0 b7/b3 d3/28 2b bb'],
  옥:[14,'50 70 81 82 73 53 42 41 50/64 66/06 c6/28 a8 ac'],박:[15,'11 15 65 61/13 63/b0 b6/b3 d3/28 b8 bc'],물:[14,'20 a0 a3 23 20/05 c5/65 67/18 a8 aa 1a 1c ac'],
  관:[15,'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb'],전:[15,'11 81/41 16/41 76/d0 d7/93 d3/38 3b cb'],시:[14,'41 08/44 79/b0 bb'],실:[14,'41 06/41 76/b0 b6/18 b8 ba 1a 1c bc'],
  출:[14,'50 70/21 a1/61 24/61 a4/06 c6/66 68/18 a8 aa 1a 1c ac'],입:[14,'31 51 62 64 55 35 24 22 31/b0 b6/27 2b bb b7/29 b9'],구:[14,'21 a1 a5/07 c7/67 6b'],
  매:[15,'11 71 79 19 11/a1 ab/d0 db/a5 d5'],표:[14,'21 a1/41 46/81 86/26 a6/48 4a/88 8a/0a ca'],소:[14,'61 16/61 b6/67 6a/0a ca'],교:[14,'21 a1 a5/0a ca/46 4a/86 8a'],육:[14,'50 70 81 82 73 53 42 41 50/05 c5/45 47/85 87/28 a8 ac'],
  E:[9,'81 11 1a 8a/15 75'],H:[10,'11 1a/81 8a/15 85'],M:[12,'1a 11 55 91 9a'],u:[9,'14 18 2a 5a 78/74 7a'],n:[9,'14 1a/15 24 64 75 7a'],p:[9,'14 1d/15 24 64 75 79 6a 2a 19'],y:[8,'14 4a/74 4a 2d 1d'],
  e:[9,'17 77 75 64 24 15 19 2a 7a'],o:[9,'24 64 75 79 6a 2a 19 15 24'],g:[9,'75 64 24 15 19 2a 6a 79/74 7c 6d 1d'],i:[4,'14 1a/11 12'],s:[8,'74 24 15 26 57 68 69 5a 1a'],t:[7,'31 39 4a 6a/14 64'],r:[7,'14 1a/16 34 54'],
  a:[9,'24 64 75 7a/77 27 18 19 2a 6a 79'],k:[8,'11 1a/64 17/37 6a'],m:[13,'14 1a/15 24 44 55 5a/55 64 84 95 9a'],' ':[5,''],
};

export async function build(site) {
  const k=kit(site,[['letter',[222,224,220],[240,240,230]],['trim',[150,152,152],[14,14,13]],['cope',[38,39,43]],['column',[148,152,152],[30,29,26]],['wood',[96,54,40],[14,8,6]],['stone',[158,156,150]]],.62,256);
  const {cell,uv,png,strip,face,put,box,detail,roof}=k, {x,z}=site, Z=site.levels3.zero;
  const Y=y=>y+Z, W=([s,t],y)=>{const [a,b]=at([s,t]);return [a,y+Z,b];};
  // ---------------------------------------------------------------- textures
  // Charcoal brick laid long and thin, split faces: 8 by 3.5 m.
  const course=Array.from({length:60},(_,j)=>.93+.13*hash(j,3));
  cell('brick',0,0,256,120,(u,v,i,j)=>{
    const r=j>>1, c=floor((i+hash(r,8)*14)/14), joint=j%2===0;
    return pair([98,97,100].map(q=>q*course[r]*(joint?.88:1.03)*(.91+.15*hash(c,r)+.07*hash(i,j))),[5,5,6]);
  });
  // Warm boards under the upper shell, 6 by 3.6 m, with small lamps.
  cell('boards',0,122,100,60,(u,v,i,j)=>{
    if(hypot(i-24,j-28)<1.9||hypot(i-72,j-28)<1.9)return pair([226,220,200],[255,232,184]);
    return pair([164,142,114].map(q=>q*(j%7===0?.78:.93+.09*hash(j/7|0,(i+(j/7|0)*31)>>5)+.03*hash(i,j))),mix([84,68,48],[46,36,25],min(1,min(hypot(i-24,j-28),hypot(i-72,j-28))/22)));
  });
  cell('plaster',102,122,80,60,(u,v,i,j)=>hypot(i-38,j-28)<2.2?pair([224,222,208],[255,236,196]):
    pair([146,148,144].map(q=>q*(i%38===0?.9:.97+.04*hash(i>>2,j>>2))),mix([72,66,54],[32,29,24],min(1,hypot(i-38,j-28)/30))));
  // Dark glass, 3.6 by 3 m: three panes.
  for(let n=0;n<2;n++)cell('w'+n,258+n*72,0,70,60,(u,v,i,j)=>{
    if(i%22<1||j<2||j>53)return pair([70,73,76],[12,12,12]);
    let day=mix([44,54,58],[27,33,36],v); if(hash(floor(i/22)+n*5,4)>.55)day=mix(day,[84,96,98],.4*(1-v*.5));
    return pair(day,n?mix([190,164,118],[92,74,48],v).map(q=>q*(.86+.14*hash(i>>3,j>>3))):[8,10,12]);
  });
  // Entrance, 3.8 by 3 m: fixed panes and two sliding leaves.
  cell('door',402,0,108,72,(u,v,i,j)=>{
    if([0,26,52,78,103].some(q=>abs(i-q)<=.6)||j<1||j===15||j>65)return pair([88,92,94],[20,20,19]);
    if((i===48||i===56)&&j>32&&j<48)return pair([176,178,178],[90,88,80]);
    let day=mix([46,58,60],[26,32,34],v); if(j>36&&j<39&&i%4<2)day=mix(day,[120,128,128],.5);
    return pair(day,mix([206,180,132],[104,84,54],v));
  });
  cell('counter',402,74,60,36,(u,v,i,j)=>pair(j<2||i<1||i>54?[92,94,96]:j<10?[34,36,40]:j>27?[112,112,110]:mix([40,48,52],[24,28,32],v),j<2||j>27?[16,15,13]:j<10?[120,112,90]:[176,150,104]));
  cell('pave',184,122,70,70,(u,v,i,j)=>pair([134,131,125].map(q=>q*(i%33===0||j%22===0?.84:.94+.07*hash(floor(i/33),floor(j/22))+.04*hash(i,j))),[6,6,6]));
  cell('deck',258,62,70,56,(u,v,i,j)=>pair([128,118,104].map(q=>q*(j%6===0?.74:.92+.1*hash(j/6|0,(i+(j/6|0)*17)>>5)+.04*hash(i,j))),[5,5,5]));
  cell('green',330,62,70,56,(u,v,i,j)=>{const h=hash(i>>1,j>>1),g=hash(i>>3,(j>>3)+9);return pair(mix([56,68,42],[84,92,56],.6*h+.4*g),[4,5,3]);});
  cell('tread',430,186,60,20,(u,v,i,j)=>pair([140,138,132].map(q=>q*(i%28===0?.84:.95+.06*hash(i,j))),[6,6,6]));
  // Roof tiles of the pavilion, ribs running down.
  cell('tile',258,122,100,60,(u,v,i,j)=>pair([82,84,88].map(q=>q*(i%6<2?1.18:i%6===5?.62:.86)*(j%8===0?.8:.97+.05*hash(i>>1,j))),[5,5,6]));
  cell('eaves',360,134,60,40,(u,v,i,j)=>pair(i%8<4?[122,78,52]:[176,160,132],i%8<4?[60,36,22]:[96,80,58]));

  // ------------------------------------------------------------------- tools
  const strp=(p,q)=>strip(at(p),at(q));
  const tile=(s,l,r,y,Y1,d,name,w,h)=>{let n=0;for(let a=l;a<r-.02;a+=w,n++)for(let b=y;b<Y1-.02;b+=h){const c=min(r,a+w),e=min(Y1,b+h);
    put(s,a,c,Y(b),Y(e),d,typeof name==='function'?name(n):name,0,(c-a)/w,0,(e-b)/h);}};
  // Outward unit normals at the corners of an outline, long enough to keep the offset.
  const normals=(ring,open)=>ring.map((p,i)=>{
    const n=ring.length, side=(a,b)=>{const L=hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/L,-(b[0]-a[0])/L].map(v=>-v);};
    const a=open&&i===0?null:side(ring[(i+n-1)%n],p), b=open&&i===n-1?null:side(p,ring[(i+1)%n]);
    if(!a||!b)return a??b; const q=1+a[0]*b[0]+a[1]*b[1];return [(a[0]+b[0])/max(.5,q),(a[1]+b[1])/max(.5,q)];
  });
  const push=(ring,d,open)=>{const n=normals(ring,open);return ring.map((p,i)=>[p[0]+n[i][0]*d,p[1]+n[i][1]*d]);};
  // A skin between a lower and an upper outline. The brick runs on round the corners.
  const skin=(lower,upper,y0,y1,{open,skip=[],flip,name='brick',w=8,h=3.5,from=0}={})=>{
    const n=lower.length; let run=0;
    for(let i=0;i<(open?n-1:n);i++){
      const j=(i+1)%n, L=hypot(lower[j][0]-lower[i][0],lower[j][1]-lower[i][1]), start=run; run+=L;
      if(skip.includes(i))continue;
      const Pt=(u,y)=>{const f=u/L,g=(y-y0)/(y1-y0),q=[0,1].map(a=>{const lo=lower[i][a]+(lower[j][a]-lower[i][a])*f,hi=upper[i][a]+(upper[j][a]-upper[i][a])*f;return lo+(hi-lo)*g;});return W(q,y);};
      for(let u=0;u<L-.01;){
        const tu=(start+u+from)/w, k0=tu-floor(tu+1e-6), r=min(L,u+(1-k0)*w), U0=max(0,k0), U1=min(1,U0+(r-u)/w);
        for(let y=y0,q=0;y<y1-.01;q++){
          const e=min(y1,y+h), shift=q%2?.5:0; let a0=U0+shift,a1=U1+shift;
          // The second row starts half a picture further on.
          const cuts=a0<1&&a1>1?[[u,u+(1-a0)*w,a0,1],[u+(1-a0)*w,r,0,a1-1]]:[[u,r,a0>=1?a0-1:a0,a0>=1?a1-1:a1]];
          for(const [l,m,A,B] of cuts){
            if(m-l<.01)continue;
            const p=[Pt(l,y),Pt(l,e),Pt(m,e),Pt(m,y)], c=uv(name,A,B,1,1-(e-y)/h);
            flip?face([p[3],p[2],p[1],p[0]],[c[3],c[2],c[1],c[0]]):face(p,c);
          }
          y=e;
        }
        u=r;
      }
    }
  };
  // Level strip between two outlines of equal length, seen from above or from below.
  const ledge=(a,b,y,name,{open,skip=[],down}={})=>{for(let i=0;i<(open?a.length-1:a.length);i++){if(skip.includes(i))continue;const j=(i+1)%a.length,q=[W(a[i],y),W(a[j],y),W(b[j],y),W(b[i],y)];face(down?q.reverse():q,uv(name,.4,.6,.6,.4));}};
  // Level area with a repeated drawing, cut to an outline along the axes s and t.
  const level=(ring,y,name,w,h,down)=>{
    const clip=(p,a,v,sign)=>{const o=[];p.forEach((q,i)=>{const r=p[(i+1)%p.length],d=(q[a]-v)*sign,e=(r[a]-v)*sign;if(d>=0)o.push(q);if(d*e<0){const f=d/(d-e);o.push([q[0]+(r[0]-q[0])*f,q[1]+(r[1]-q[1])*f]);}});return o;};
    const [s0,s1]=[min,max].map(f=>f(...ring.map(p=>p[0]))),[t0,t1]=[min,max].map(f=>f(...ring.map(p=>p[1])));
    for(let a=floor(s0/w)*w;a<s1;a+=w)for(let b=floor(t0/h)*h;b<t1;b+=h){
      const p=clip(clip(clip(clip(ring,0,a,1),0,a+w,-1),1,b,1),1,b+h,-1).filter((q,i,l)=>hypot(q[0]-l[(i+1)%l.length][0],q[1]-l[(i+1)%l.length][1])>.012);
      if(p.length>2)for(const q of ears(p)){
        const area=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]); if(abs(area)<.004)continue;
        const c=q.map(([s,t])=>uv(name,(s-a)/w,1,(t-b)/h,0)[0]), up=area>0; // s and t are mirrored against the map
        const o=up!==!!down?[0,1,2]:[0,2,1]; face(o.map(i=>W(q[i],y)),o.map(i=>c[i]));
      }
    }
  };
  function ears(ring){
    const p=[...ring], out=[], cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
    const sign=Math.sign(p.reduce((s,q,i)=>{const r=p[(i+1)%p.length];return s+q[0]*r[1]-r[0]*q[1];},0));
    for(let guard=0;p.length>3&&guard<500;guard++)for(let i=0;i<p.length;i++){
      const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length], v=cr(a,b,c)*sign;
      if(v<-1e-9||v>1e-9&&p.some(q=>q!==a&&q!==b&&q!==c&&cr(a,b,q)*sign>1e-6&&cr(b,c,q)*sign>1e-6&&cr(c,a,q)*sign>1e-6))continue;
      if(v>1e-9)out.push([a,b,c]); p.splice(i,1); break;
    }
    out.push(p); return out;
  }
  const word=(text,size,s,from,y,d,ink,weight=.8,depth=0)=>{ // from: distance on the strip where the text begins, read towards 0
    let u=0; for(const c of text){const [w,lines]=glyphs[c];
      if(lines)for(const f of lines.split('/'))for(const q of signStrips(f,weight)){
        if(depth)face(q.map(([a,h])=>s.p(from-(u+a)*size,Y(y)+(11+h)*size,d-depth)),uv('cope'));
        face(q.map(([a,h])=>s.p(from-(u+a)*size,Y(y)+(11+h)*size,d)),uv(ink));}
      u+=w;}
  };
  const long=(text,size)=>[...text].reduce((v,c)=>v+glyphs[c][0],0)*size;

  // -------------------------------------------------------------- upper shell
  const lift=y=>push(UPPER,LEAN*(y-UNDER)/(TOP-UNDER));
  {
    const a=UPPER, m=lift(DECK), t=lift(TOP), e0=lift(UNDER+.14), e1=lift(TOP-.24);
    skin(a,m,UNDER,DECK); skin(m,t,DECK,TOP,{skip:[GAP],h:3.5,from:2.7});
    // Pale drip edge below, dark sheet metal on the parapet.
    const rim=push(a,.05), rim2=push(e0,.05), c0=push(e1,.07), c1=push(t,.07), inside=push(t,-.4), foot=push(m,-.4);
    skin(rim,rim2,UNDER-.02,UNDER+.14,{name:'trim',w:99}); ledge(rim2,e0,UNDER+.14,'trim'); ledge(rim,push(a,-.12),UNDER-.02,'trim',{down:true});
    skin(c0,c1,TOP-.24,TOP+.03,{name:'cope',w:99,skip:[GAP]}); ledge(c1,inside,TOP+.03,'cope',{skip:[GAP]}); ledge(c0,e1,TOP-.24,'cope',{skip:[GAP],down:true});
    skin(foot,inside,DECK,TOP+.03,{flip:true,skip:[GAP]});
    // Cheeks of the gap.
    for(const [i,f] of [[GAP,0],[GAP+1,1]]){const q=[W(m[i],DECK),W(c1[i],TOP+.03),W(inside[i],TOP+.03),W(foot[i],DECK)];face(f?q.reverse():q,uv('brick',.1,.16,1,.6));}
    level(foot,DECK,'pave',4.2,4.2);
    ledge(m,foot,DECK,'trim',{skip:m.map((_,i)=>i).filter(i=>i!==GAP)});
    level(UPPER,UNDER,'boards',6,3.6,true);
    // Movement joints, lamps and the name on the front.
    const front=strp([20.1,-LEAN*.5],[.84,-LEAN*.5]), line=(s,y0,y1,l0,l1)=>face([W([s+.025,-l0-.012],y0),W([s+.025,-l1-.012],y1),W([s-.025,-l1-.012],y1),W([s-.025,-l0-.012],y0)],uv('cope'));
    for(const s of [20.1,10.4,.84])line(s,UNDER+.14,TOP-.24,0,LEAN*.97);
    const K=.0415, ko='은평역사한옥박물관', en='Eunpyeong History Hanok Museum';
    word(ko,K,front,20.1-3.8,12.5,.32,'letter',.88,.14);
    const K2=long(ko,K)*.985/long(en,1); word(en,K2,front,20.1-3.83,11.8,.3,'letter',.78);
    detail(()=>{
      for(const [s,t,y] of [[-2.35,1.9,10.6],[-3.25,3.7,10.4]]){const o=push([[s+.5,t-.6],[s,t],[s-.4,t+.8]],.35,true),q=strp(o[0],o[2]);box(q,.7,.85,Y(y),Y(y+.2),-.3,.45,'cope');box(q,.68,.87,Y(y+.05),Y(y+.35),.35,.55,'cope');}
      for(const s of [14.2,15.2,17.5])box(front,20.1-s-.09,20.1-s+.09,Y(11.3),Y(11.55),-.1,.4,'cope');
    });
  }
  // -------------------------------------------------- terrace and lower shell
  {
    const outer=[...BAND.slice(0,-1),...EAST,...CURVE.slice(0,-1)], n=outer.length;
    const stair=outer.findIndex(p=>p===EAST.at(-1)), inside=push(outer,-.3), rim=push(outer,.05);
    const opts={skip:[stair]}, band=BAND.length-1;
    const rest=outer.map((_,i)=>i).filter(i=>i>=band);
    // The band over the open ground floor, then the walls that stand on the ground.
    skin(BAND,BAND,SOFFIT,RAIL,{open:true}); skin(outer,outer,LOW,RAIL,{skip:[stair,...outer.map((_,i)=>i).filter(i=>i<band)]});
    skin(inside,inside,TERRACE,RAIL,{flip:true,skip:[stair]});
    skin(rim,rim,RAIL-.02,RAIL+.07,{name:'cope',w:99,...opts}); ledge(rim,inside,RAIL+.07,'cope',opts);
    const b0=push(BAND,.05,true); skin(b0,b0,SOFFIT-.02,SOFFIT+.1,{name:'trim',w:99,open:true}); ledge(b0,BAND,SOFFIT+.1,'trim',{open:true}); ledge(b0,push(BAND,-.12,true),SOFFIT-.02,'trim',{open:true,down:true});
    level([...BAND,[6.2,12.2],[6.2,6.5],[16.9,6.5]],SOFFIT,'plaster',4.8,3.6,true);
    // Edges of the parapet at the head of the outside stair.
    for(const [i,f] of [[stair,1],[stair+1,0]]){const q=[W(outer[i%n],TERRACE),W(outer[i%n],RAIL+.07),W(inside[i%n],RAIL+.07),W(inside[i%n],TERRACE)];face(f?q.reverse():q,uv('brick',.1,.14,1,.66));}
    level(outer,TERRACE,'pave',4.2,4.2);
    // Joints of the band, windows of the ground floor beside the lawn, pale pier.
    const f=strp([22.8,0],[1.6,0]), m=s=>22.8-s;
    for(const s of [6.6,11.8])box(f,m(s)-.025,m(s)+.025,Y(SOFFIT+.1),Y(RAIL-.02),0,.012,'cope');
    for(const [a,A] of [[17.9,18.75],[20.5,21.35]]){box(f,m(A)-.06,m(a)+.06,Y(.85),Y(2.35),0,.05,'cope');put(f,m(A),m(a),Y(.91),Y(2.29),.056,'w0',0,.31,.1,.9);}
    box(f,m(16.95),m(16.05),Y(LOW),Y(4.75),-1.6,.1,'stone');
    // Pier closes the wall towards the recess.
    const c=strp([16.05,0],[16.05,6.5]);tile(c,0,6.5,LOW,SOFFIT,0,'brick',8,3.5);
  }
  // ------------------------------------------------------------- ground floor
  {
    const a=strp([16.05,6.5],[6.2,6.5]), m=s=>16.05-s;
    tile(a,m(16.05),m(6.2),LOW,0,0,'brick',8,3.5);
    tile(a,0,m(10.95),0,3.02,-.12,n=>'w'+(n===1?0:1),2.55,3.02);
    for(let q=0;q<=2;q++)box(a,q*2.55-.04*(q>0),q*2.55+.05,Y(0),Y(3.02),-.12,.02,'cope');
    tile(a,m(10.95),m(10.1),0,SOFFIT,.02,'brick',8,3.5);
    put(a,m(10.1),m(6.3),Y(0),Y(2.75),-.2,'door'); box(a,m(10.1),m(6.2),Y(2.75),Y(SOFFIT),-.3,.04,'cope'); box(a,m(6.3),m(6.2),Y(0),Y(2.75),-.25,.02,'cope');
    box(a,0,m(10.95),Y(3.02),Y(SOFFIT),-.3,.04,'cope');
    a.end(m(10.1),Y(0),Y(2.75),.02,-.2,uv('cope')); a.cap(m(10.1),m(6.3),Y(.02),-.2,.1,uv('stone'));
    word('전시실 출입구',.0165,a,m(7.35),2.88,.06,'letter',.75);
    detail(()=>box(a,m(10.66),m(10.4),Y(1.35),Y(1.75),.02,.12,'wood'));
    const side=strp([6.2,6.5],[6.2,12.2]);tile(side,0,5.7,LOW,SOFFIT,0,'brick',8,3.5);
    const b=strp([6.2,12.2],[0,12.2]), e=s=>6.2-s;
    tile(b,0,6.2,LOW,0,0,'brick',8,3.5); tile(b,0,e(4.2),0,SOFFIT,0,'brick',8,3.5); tile(b,e(.4),6.2,0,SOFFIT,0,'brick',8,3.5);
    put(b,e(4.2),e(.4),Y(0),Y(2.7),-.18,'door'); box(b,e(4.2),e(.4),Y(2.7),Y(SOFFIT),-.3,.02,'cope');
    b.end(e(4.2),Y(0),Y(2.7),0,-.18,uv('cope')); b.end(e(.4),Y(0),Y(2.7),-.18,0,uv('cope')); b.cap(e(4.2),e(.4),Y(.02),-.18,.1,uv('stone'));
    word('교육실',.0165,b,e(1.9),2.84,.05,'letter',.75);
    // Ticket window in the wall beside the drive.
    const t=strp([0,12.2],[-6.8,14.2]);
    put(t,3.3,5.3,Y(.95),Y(2.25),.03,'counter'); box(t,3.1,5.5,Y(2.42),Y(2.5),0,.7,'trim'); box(t,3.2,5.4,Y(.86),Y(.95),0,.28,'trim');
    box(t,3.62,5.02,Y(2.72),Y(3.08),0,.05,'cope'); word('매표소',.0165,t,4.68,2.7,.06,'letter',.8);
    box(t,1.3,2.8,Y(1.05),Y(2.15),0,.05,'trim'); detail(()=>{for(let q=0;q<5;q++)box(t,1.4,2.7,Y(1.15+q*.19),Y(1.27+q*.19),.05,.058,'cope');});
    // Paved floor under the shell. Further out the drive lies on a fixed point of the grid, .3 m higher.
    level([[16.05,-.6],[1.6,-.6],[-.6,.3],[-1.9,2.4],[-2.2,5],[-2,8.5],[0,12.2],[6.2,12.2],[6.2,6.5],[16.05,6.5]],.05,'pave',4.2,4.2);
  }
  // ------------------------------------------------- middle floor and columns
  HALL.forEach((p,i)=>{
    const s=strp(p,HALL[(i+1)%HALL.length]), L=s.length;
    if(i===2||i===3){ // towards the terrace and the hill
      const w=i===2?3.6:3.6; let a=0;
      for(let q=0;a<L-.05;q++){const c=min(L,a+w), open=q%3!==2&&c-a>3;open?put(s,a,c,Y(TERRACE),Y(UNDER),-.1,'w'+(q%4===1?1:0)):tile(s,a,c,TERRACE,UNDER,0,'brick',8,3.5);if(open){s.end(a,Y(TERRACE),Y(UNDER),0,-.1,uv('cope'));s.end(c,Y(TERRACE),Y(UNDER),-.1,0,uv('cope'));}a=c;}
    }else if(i===0){tile(s,0,L,TERRACE,UNDER,0,n=>'w'+(n===1||n===4?1:0),2.8,UNDER-TERRACE);for(let q=2.8;q<L;q+=2.8)box(s,q-.05,q+.05,Y(TERRACE),Y(UNDER),0,.06,'cope');}
    else tile(s,0,L,TERRACE,UNDER,0,'brick',8,3.5);
  });
  for(const [s,t,y,Y1] of COLS){
    const n=14,r=.28,c=Array.from({length:n},(_,i)=>{const a=i*2*PI/n;return [s+r*cos(a),t+r*sin(a)];}).reverse();
    skin(c,c,y,Y1,{name:'column',w:99,h:99,flip:turn(c)});
  }
  detail(()=>{const q=strp([5.75,1.25],[5.6,1.25]);box(q,0,.1,Y(TERRACE),Y(UNDER),-.1,0,'letter');});

  // ------------------------------------------------------------------ stairs
  // a and b are the two edges from the foot to the head, a on the left as one climbs.
  const flight=(a,b,y0,y1,n,walls)=>{
    const along=line=>{const l=[0];line.forEach((p,i)=>{if(i)l.push(l[i-1]+hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]));});
      return f=>{const d=f*l.at(-1);let i=1;while(i<l.length-1&&l[i]<d)i++;const g=(d-l[i-1])/(l[i]-l[i-1]);return [0,1].map(v=>line[i-1][v]+(line[i][v]-line[i-1][v])*g);};};
    const A=along(a),B=along(b), rise=(y1-y0)/n, ys=y=>y0+y*(y1-y0);
    const quad=(p,c,flip)=>face(flip?[...p].reverse():p,flip?[...c].reverse():c);
    // Orientation of the walking surface seen from above.
    const [p,q,r]=[A(0),B(0),A(.2)], up=(q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1])>0;
    for(let i=0;i<n;i++){
      const f=i/n,g=(i+1)/n,y=y0+rise*(i+1);
      quad([W(A(f),y),W(B(f),y),W(B(g),y),W(A(g),y)],uv('tread',0,1,1,.35),!up);
      quad([W(A(f),y-rise),W(B(f),y-rise),W(B(f),y),W(A(f),y)],uv('tread',0,1,.35,0),!up);
    }
    // A face turned towards dir.
    const to=(p,c,dir)=>{const [a,b,d]=p,u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];quad(p,c,n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]<0);};
    // Parapets that climb in straight pieces, .35 m thick.
    for(const [line,F,sign] of [[a,A,1],[b,B,-1]]){
      const wall=walls[sign>0?0:1]; if(!wall)continue;
      const N=wall.n??4, out=i=>{const f=i/N,p=F(f),q=(sign>0?B:A)(f),L=hypot(q[0]-p[0],q[1]-p[1]);return [p,[p[0]+(p[0]-q[0])/L*.35,p[1]+(p[1]-q[1])/L*.35]];};
      const h=wall.h??1.05, low=wall.low??LOW;
      for(let i=0;i<N;i++){
        const [p,P]=out(i),[q,Q]=out(i+1),y=ys(i/N)+h,Y1=ys((i+1)/N)+h, L=hypot(P[0]-Q[0],P[1]-Q[1])/8, vec=(a,b)=>W(b,0).map((v,i)=>v-W(a,0)[i]), flip=vec(p,P), back=vec(P,p), fore=vec(p,q), aft=vec(q,p);
        const rows=Math.ceil((Y1-low)/3.5);
        for(let v=0;v<rows;v++){ // outer face in rows, cut by the slope
          const c0=low+v*3.5,c1=c0+3.5, ya=min(c1,max(c0,y)),yb=min(c1,Y1); if(yb-c0<.02)continue;
          const c=(u,Yv)=>uv('brick',u,1,1-(Yv-c0)/3.5,0)[0], u0=.1+.2*(i%4),u1=min(1,u0+L);
          const pts=[W(P,c0),W(P,ya),W(Q,yb),W(Q,c0)], cs=[c(u0,c0),c(u0,ya),c(u1,yb),c(u1,c0)];
          // Where the slope leaves the row a corner has to be added.
          if(y<c1&&Y1>c1&&y>c0){const g=(c1-y)/(Y1-y),M=[0,1].map(d=>P[d]+(Q[d]-P[d])*g);to([W(P,c0),W(P,y),W(M,c1),W(Q,c1)],[c(u0,c0),c(u0,y),c(u0+(u1-u0)*g,c1),c(u1,c1)],flip);to([W(P,c0),W(Q,c1),W(Q,c0)],[c(u0,c0),c(u1,c1),c(u1,c0)],flip);}
          else if(y<=c0){const g=(c0-y)/(Y1-y),M=[0,1].map(d=>P[d]+(Q[d]-P[d])*g);if(g<.99)to([W(M,c0),W(Q,yb),W(Q,c0)],[c(u0+(u1-u0)*g,c0),c(u1,yb),c(u1,c0)],flip);}
          else if(ya-c0<.02)to([pts[0],pts[2],pts[3]],[cs[0],cs[2],cs[3]],flip); else to(pts,cs,flip);
        }
        to([W(p,ys(i/N)-.3),W(p,y),W(q,Y1),W(q,ys((i+1)/N)-.3)],uv('brick',.2,.2+L,1,.62),back);
        to([W(P,y),W(p,y),W(q,Y1),W(Q,Y1)],uv('stone'),[0,1,0]);
        if(i===0)to([W(p,low),W(p,y),W(P,y),W(P,low)],uv('brick',.3,.345,1,.4),aft);
        if(i===N-1)to([W(q,ys(1)-.3),W(q,Y1),W(Q,Y1),W(Q,ys(1)-.3)],uv('brick',.3,.345,1,.62),fore);
      }
    }
  };
  // From the forecourt round the right end up to the terrace.
  const RIGHT=[[33.2,5],[32.1,2.8],[29.8,-.7],[27.3,-4.3]].reverse(), LEFT=[[29.3,5],[28.5,3.2],[26.8,.6],[24.2,-2.7]].reverse();
  flight(LEFT,RIGHT,0,TERRACE,25,[{n:6,h:.95},{n:6,h:1.1}]);
  // From the terrace up to the observatory.
  flight([end(3,8.6),end(20,8.6)],[end(3,5.8),end(20,5.8)],TERRACE,DECK,50,[{n:3,low:TERRACE-.1},{n:3,low:TERRACE-.1}]);
  const BLOCK=[end(20,4),end(20,12),end(28,12),end(28,4)], blk=turn(BLOCK)?[...BLOCK].reverse():BLOCK;
  skin(blk,blk,TERRACE-.1,DECK); level(blk,DECK,'deck',5.6,4.5);
  // Bridge into the gap of the parapet.
  {
    const b=[end(22,-.45),end(22,4),end(25.5,4),end(25.5,-.45)], q=turn(b)?[...b].reverse():b;
    skin(q,q,DECK-.35,DECK+.01,{name:'trim',w:99}); level(q,DECK+.012,'deck',5.6,4.5); level(q,DECK-.35,'plaster',4.8,3.6,true);
  }
  // Rails of block and bridge: posts and two bars.
  const rail=(p,q,y,h=1.1)=>{const s=strp(p,q),L=s.length,n=max(1,Math.round(L/1.6));for(let i=0;i<=n;i++)box(s,L*i/n-.025,L*i/n+.025,Y(y),Y(y+h),-.025,.025,'cope');for(const v of [h-.05,h*.66,h*.33])box(s,0,L,Y(y+v),Y(y+v+.045),-.02,.02,'cope');};
  for(const [p,q] of [[end(20.1,5.6),end(20.1,4.1)],[end(20.1,4.1),end(22,4.1)],[end(22,4.1),end(22,.5)],[end(25.5,.5),end(25.5,4.1)],[end(25.5,4.1),end(27.9,4.1)],[end(27.9,4.1),end(27.9,11.9)],[end(27.9,11.9),end(20.1,11.9)],[end(20.1,11.9),end(20.1,9)]])rail(p,q,DECK);
  // Pavilion: stone sill, four posts, beams, hipped tile roof with raised corners.
  {
    const c=end(24.3,8.2), u=[.662,.749],o=[-.749,.662], P=(a,b)=>[c[0]+u[0]*a+o[0]*b,c[1]+u[1]*a+o[1]*b];
    const sq=r=>{const q=[P(-r,-r),P(-r,r),P(r,r),P(r,-r)];return turn(q)?q.reverse():q;};
    const s1=sq(2.35);skin(s1,s1,DECK,DECK+.35,{name:'stone',w:99});level(s1,DECK+.35,'deck',5.6,4.5);
    for(const [a,b] of [[-1.9,-1.9],[-1.9,1.9],[1.9,1.9],[1.9,-1.9]]){const n=8,q=Array.from({length:n},(_,i)=>{const [x1,y1]=P(a,b);return [x1+.13*cos(i*PI/4),y1+.13*sin(i*PI/4)];}).reverse();skin(q,q,DECK+.35,DECK+2.95,{name:'wood',w:99,h:99,flip:turn(q)});}
    const s2=sq(2.02),s3=sq(1.78);skin(s2,s2,DECK+2.65,DECK+2.95,{name:'wood',w:99});skin(s3,s3,DECK+2.65,DECK+2.95,{name:'wood',w:99,flip:true});ledge(s2,s3,DECK+2.65,'wood',{down:true});
    const low=sq(1.82);skin(low,low,DECK+.75,DECK+.87,{name:'wood',w:99});ledge(low,sq(1.72),DECK+.87,'wood');
    // Eaves: five points a side, corners .3 m up. Two slopes to a short ridge cap.
    const side=(r,i,f)=>{const q=sq(r),a=q[i],b=q[(i+1)%4];return [0,1].map(v=>a[v]+(b[v]-a[v])*f);};
    const lift2=f=>.3*(2*abs(f-.5))**2.5;
    for(let i=0;i<4;i++)for(let j=0;j<6;j++){
      const f=j/6,g=(j+1)/6, e=(r,v,y,w)=>W(side(r,i,v),DECK+y+lift2(v)*w), c=(v,w)=>uv('tile',v,1,w,0)[0];
      const out=v=>3.15+.12*lift2(v)/.3;
      face([e(out(f),f,3.02,1),e(1.7,f,3.62,.35),e(1.7,g,3.62,.35),e(out(g),g,3.02,1)],[c(f,1),c(f,.45),c(g,.45),c(g,1)]);
      face([e(1.7,f,3.62,.35),e(.22,f,4.6,0),e(.22,g,4.6,0),e(1.7,g,3.62,.35)],[c(.23+f*.54,.45),c(.47+f*.06,0),c(.47+g*.06,0),c(.23+g*.54,.45)]);
      face([e(out(f),f,2.92,1),e(out(f),f,3.02,1),e(out(g),g,3.02,1),e(out(g),g,2.92,1)],uv('cope'));
      face([e(1.78,f,2.95,0),e(out(f),f,2.92,1),e(out(g),g,2.92,1),e(1.78,g,2.95,0)],[uv('eaves',f,1,0,0)[0],uv('eaves',f,1,1,0)[0],uv('eaves',g,1,1,0)[0],uv('eaves',g,1,0,0)[0]]);
    }
    level(sq(1.8),DECK+2.95,'eaves',2,2,true);
    const cap=sq(.26);skin(cap,cap,DECK+4.5,DECK+4.85,{name:'cope',w:99});level(cap,DECK+4.85,'cope',9,9);
  }
  // Beds of the viewing garden on the roof, low.
  for(const r of [rect(3,3,19,4.4),rect(26.4,22,28.6,36),rect(11,12,20,13.6)]){
    const q=turn(r)?[...r].reverse():r, i=push(q,-.15);skin(q,q,DECK,DECK+.42,{name:'stone',w:99});ledge(q,i,DECK+.42,'stone');level(i,DECK+.36,'green',5,4);
  }

  const asset=await pack(k,png), loc=p=>p.map(at).map(([a,b])=>[fix(a-x),fix(b-z)]), y=v=>fix(Y(v));
  const lower=[...BAND.slice(0,-1),...EAST,...CURVE.slice(0,-1)];
  const coll=[
    {pts:loc(UPPER),low:y(UNDER),h:y(DECK)},
    {pts:loc(lower),low:y(SOFFIT),h:y(TERRACE)},
    {pts:loc([...EAST,...CURVE.slice(0,-1),[16.05,0],[16.05,6.5],[6.2,6.5],[6.2,12.2]]),low:y(LOW),h:y(SOFFIT)},
    {pts:loc(HALL),low:y(TERRACE),h:y(UNDER)}, {pts:loc(blk),low:y(TERRACE),h:y(DECK)},
    {pts:loc([end(22),end(22,4),end(25.5,4),end(25.5)]),low:y(DECK-.35),h:y(DECK)},
    // Parapets, piece by piece, then stairs in low steps that a walker can climb.
    ...edge(push(lower,0),.3).filter((_,i)=>i!==BAND.length-1+EAST.length-1).map(p=>({pts:loc(p),low:y(TERRACE),h:y(RAIL)})),
    ...edge(lift(TOP),.45).filter((_,i)=>i!==GAP).map(p=>({pts:loc(p),low:y(DECK),h:y(TOP)})),
    ...COLS.filter(c=>c[2]!==LOW||c[1]<9).map(([s,t,a,b])=>({pts:loc(rect(s-.26,t-.26,s+.26,t+.26)),low:y(a),h:y(b)})),
    ...steps(LEFT,RIGHT,0,TERRACE,13,LOW).map(([p,l,h])=>({pts:loc(p),low:y(l),h:y(h)})),
    ...steps([end(3,8.6),end(20,8.6)],[end(3,5.8),end(20,5.8)],TERRACE,DECK,25,TERRACE).map(([p,l,h])=>({pts:loc(p),low:y(l),h:y(h)})),
  ];
  const far=[farBlock(loc(rect(-2.6,0,26,13)),y(TOP),0x4b4b50,y(RAIL)),farBlock(loc(rect(7.5,13,32,28)),y(TOP),0x4b4b50,y(RAIL)),farBlock(loc(rect(18,28,30,43.5)),y(TOP),0x4b4b50,y(RAIL)),
    farBlock(loc(rect(-3,0,26,12.2)),y(RAIL),0x47474b,y(LOW)),farBlock(loc(rect(-12,12.2,34,46)),y(RAIL),0x55554f,y(LOW)),
    farBlock(loc(rect(3,34.5,10,41.5)),y(DECK+3.6),0x55534c,y(TERRACE))];
  return {asset,coll,far};
}
// True when an outline in s and t would run the wrong way round on the map.
function turn(p){return p.reduce((s,q,i)=>{const r=p[(i+1)%p.length];return s+q[0]*r[1]-r[0]*q[1];},0)>0;}
// Narrow boxes behind each side of an outline.
function edge(ring,d){return ring.map((p,i)=>{const q=ring[(i+1)%ring.length],L=hypot(q[0]-p[0],q[1]-p[1]),n=[(q[1]-p[1])/L*d,-(q[0]-p[0])/L*d];return [p,q,[q[0]+n[0],q[1]+n[1]],[p[0]+n[0],p[1]+n[1]]];});}
function steps(a,b,y0,y1,n,low){
  const on=(line,f)=>{const g=f*(line.length-1),i=min(line.length-2,floor(g));return [0,1].map(v=>line[i][v]+(line[i+1][v]-line[i][v])*(g-i));};
  return Array.from({length:n},(_,i)=>[[on(a,i/n),on(b,i/n),on(b,(i+1)/n),on(a,(i+1)/n)],low,y0+(y1-y0)*(i+1)/n]);
}
