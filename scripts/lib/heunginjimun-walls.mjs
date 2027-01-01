// The bailey (ongseong), the stubs of the city wall and the stairs at Heunginjimun, after OpenStreetMap (ways 320783808, 760127121, 760127122)
// and photographs on Wikimedia Commons (category Heunginjimun Gate, looked at only).
// The bailey is a horseshoe about 48 m long with a wall about 6 m thick. Its only way in is the gap at the north. A walk runs between an outer
// row of brick merlons with loopholes and a low inner parapet. Lines follow the map. Heights are read from photographs, an estimate.
import { inset, pack } from './namsan-hotels.mjs';
import { kit, mix, pair } from './severance-towers.mjs';
import { masonry, spot } from './sungnyemun-walls.mjs';
const {floor,round,min,max,hypot,sin,cos,PI,abs}=Math;
/** middle of the stone base, its bearing (the front looks east, a little north) and the level of the paving round it */
export const GATE=[2788.1,-515], TURN=.185, RY=PI/2+TURN, LEVEL=28.3, BASE={w:27,d:17,top:6.4};
/** from the gate's own frame (a along the base to the south, b out of the front) to the world */
export const fromGate=(a,b)=>[GATE[0]+a*sin(TURN)+b*cos(TURN),GATE[1]+a*cos(TURN)-b*sin(TURN)];
const area=q=>q.reduce((s,[a,b],i)=>{const [c,d]=q[(i+1)%q.length];return s+a*d-c*b;},0);
const turn=q=>area(q)>0?q:[...q].reverse();
const hash=(a,b)=>{const v=sin(a*127.1+b*311.7+3.3)*43758.5453;return v-floor(v);};
const lerp=(a,b,t)=>a+(b-a)*t, between=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)];
const pairs=s=>s.split(' ').map(t=>t.split(',').map(Number));
// north to south
const INNER=pairs('2804.4,-532.6 2809.2,-530.7 2811.5,-528.9 2813.3,-527 2815.3,-523.2 2816.4,-519.6 2816.9,-517.1 2816.8,-514.9 2815.9,-511.5 2815,-509.2 2813.1,-505.8 2811.4,-504.2 2809.2,-502.7 2806.8,-501.6 2803.7,-500.9 2796.9,-500.6');
const OUTER=pairs('2804.4,-539.1 2808.6,-537.9 2811.5,-536.7 2814.6,-534.5 2817,-531.8 2819.9,-528 2821.4,-524.5 2822.4,-521.4 2822.8,-518.5 2822.8,-514.9 2822.5,-510.7 2821.4,-507.4 2820.2,-505.2 2818.5,-503 2815,-499.6 2810.3,-496.4 2804,-494.4 2795.8,-493.9');
const LAWN=pairs('2814.3,-539.4 2819.2,-535.5 2821.2,-533.6 2823.9,-529.9 2825.4,-527.3 2826.6,-524.6 2827.5,-521.5 2828.1,-517.5 2828.1,-514 2827.4,-511.1 2826.1,-508.2 2825,-505.6 2823.4,-503.3 2821.2,-500.6 2818.1,-498 2814.7,-495.2 2810,-491.8 2805,-488.4 2800.2,-485.5 2796.6,-483.7 2792.4,-482.2');
const along=(line,n)=>{const L=[0];for(let i=1;i<line.length;i++)L.push(L[i-1]+hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
  return Array.from({length:n+1},(_,k)=>{const s=L.at(-1)*k/n;let i=1;while(i<L.length-1&&L[i]<s)i++;return between(line[i-1],line[i],(s-L[i-1])/(L[i]-L[i-1]));});};
const nearest=(line,[x,z])=>{let best,d=1e9;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,e]=line[i],t=max(0,min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2))),p=between(line[i-1],line[i],t),l=hypot(p[0]-x,p[1]-z);if(l<d){d=l;best=p;}}return best;};

const N=26, WALK=4.4, STUB=5.3; // spans of the horseshoe, its walk and the walk of the stubs over the ground
export const inner=along(INNER,N), outer=along(OUTER,N);
/** the walk rises to the stub at the south end */
export const walk=i=>i<N-5?WALK:lerp(WALK,STUB,(i-N+6)/6);
// stairs on the city side, one flight each way: [direction, foot]
const STAIRS=[[-1,21.6],[1,25]], HEAD=15.2, STEPS=14, CHEEK=.6, FRONT=-8.5, BACK=-4.6;
const stubs=[ // outline in the frame of the gate
  [[-22.2,BACK],[-13.4,BACK],[-13.4,6.4],[-22.2,6.4]], [[-22.2,6.4],[-14.7,6.4],[-14.7,12.3],[-22.2,12.3]],
  [[13.4,BACK],[21.6,BACK],[21.6,3.7],[14,6.6],[13.4,6.6]], [[21.6,BACK],[29.4,BACK],[29.4,3.7],[21.6,3.7]]];

export async function heunginjimunWalls(site,heightAt) {
  const k=kit(site,[['cap',[198,194,184]],['step',[134,136,136]],['joint',[138,134,126]],['fence',[48,92,66]]],.88,128,170,{cols:256});
  const {cell,uv,png,strip,face,world}=k, G=site.ground, [X,Z]=[site.x,site.z], at=([a,b])=>world([a-X,b-Z]);
  // Weathered granite in uneven courses, 8 m by 5.2 m. Lamps in the grass light its foot.
  cell('wall',0,0,160,104,(u,v,i,j)=>{const row=floor(j/11.6), off=floor(hash(row,1)*20), n=floor((i+off)/17), seam=j%11.6<1||(i+off)%17<1, t=hash(n,row), w=hash(n+7,row+3);
    const day=(w>.8?[158,144,120]:w>.45?[196,184,162]:[180,169,148]).map(c=>c*(seam?.72:.9+.14*t+.06*hash(i,j)));
    const glow=max(0,1-hypot((i%80-40)/34,(96-j)/84))**1.4*(seam?.6:.8+.3*t);return pair(day,[14+236*glow,11+180*glow,7+96*glow]);});
  cell('lawn',162,0,44,50,(u,v,i,j)=>pair(mix([92,112,54],[128,134,74],.5*hash(i>>2,j>>2)+.5*hash(i,j)),[3,4,3]));
  cell('leaf',162,54+42,92,14,(u,v,i,j)=>pair(mix([52,74,34],[98,124,58],.65*hash(i>>1,j>>1)+.35*hash(i,j)),[12,12,5]));
  cell('sand',208,0,46,50,(u,v,i,j)=>pair(mix([176,160,130],[196,182,152],.6*hash(i>>3,j>>3)+.4*hash(i,j)),[6,5,4]));
  // One merlon of pale brick with its three loopholes
  cell('brick',162,54,92,40,(u,v,i,j)=>{const row=j>>2, seam=j%3===2||(i+(row&1)*4)%8===0, hole=[14,46,78].some(c=>abs(i-c)<3)&&j>16&&j<27;
    return pair(hole?[38,36,34]:(seam?[164,160,150]:[206,202,192]).map(c=>c*(.93+.1*hash(i>>3,row))),hole?[3,3,3]:[84,66,40]);});
  const {stones,ring,top,block}=masonry(k,at), F=q=>q.map(p=>fromGate(...p));
  const sheet=(pts,ys,name,uvs)=>{const o=area(pts)>0?[3,2,1,0]:[0,1,2,3];face(o.map(i=>{const [x,z]=at(pts[i]);return [x,ys[i],z];}),o.map(i=>spot(uv,name,...(uvs?.[i]??[.5,.5]))));};
  const crenel=(a,b,c,d,y,h)=>{const q=turn([a,b,d,c]);
    q.forEach((p,i)=>{const s=strip(at(p),at(q[(i+1)%4]));s.surface(0,s.length,y,y+h,0,s.length>1.2?uv('brick',.99,.01,.99,.01):uv('cap'));});
    const e=inset(q,-.06);e.forEach((p,i)=>{const s=strip(at(p),at(e[(i+1)%4]));s.surface(0,s.length,y+h,y+h+.14,0,uv('cap'));s.cap(0,s.length,y+h,0,-.06,uv('joint'));});k.roof(e.map(at),y+h+.14,uv('cap').slice(0,3));};
  /** merlons on the line a to b of a wall, c and d on its far side */
  const row=(a,b,c,d,y,h,thick=.7,size=2.7,Y=y)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/size)),gap=.09/size,o=(p,q)=>between(p,q,min(.45,thick/hypot(q[0]-p[0],q[1]-p[1])));
    for(let j=0;j<n;j++){const s=(j+gap)/n,e=(j+1-gap)/n,p=between(a,b,s),q=between(a,b,e);crenel(p,q,o(p,between(c,d,s)),o(q,between(c,d,e)),lerp(y,Y,(j+.5)/n),h);}};

  // ---- the horseshoe ----
  for(let i=0;i<N;i++){const [a,b,c,d]=[outer[i],outer[i+1],inner[i+1],inner[i]],h=G+walk(i),q=turn([a,b,c,d]);
    ring(q,(s,e)=>{if(e%2===0||e===1&&i===N-1||e===3&&(!i||walk(i)>walk(i-1)))stones(s,0,s.length,e===3&&i?G+walk(i-1):G-2.5,h);});top(q,h,'step');
    row(a,b,d,c,h,1.45);row(d,c,a,b,h,.85,.55);}

  // ---- the stubs ----
  for(const q of stubs)block(F(q),G-3,G+STUB,'step');
  const edge=(a,b,c,d,h=1.3)=>row(...F([a,b,c,d]),G+STUB,h);
  edge([-22.2,BACK],[-22.2,12.3],[-15,BACK],[-15,12.3]);edge([-22.2,12.3],[-14.7,12.3],[-22.2,6.4],[-14.7,6.4]);edge([-14.7,12.3],[-14.7,6.4],[-22,12.3],[-22,6.4],.9);
  edge([22,3.7],[29.4,3.7],[22,BACK],[29.4,BACK]);
  for(const [d,end] of STAIRS)edge([d*HEAD,BACK],[d*(d<0?22.2:29.4),BACK],[d*HEAD,6],[d*(d<0?22.2:29.4),6],.9);

  // ---- stairs behind a sloping cheek ----
  for(const [d,foot] of STAIRS){
    const y=u=>G+lerp(6,.35,(u-HEAD)/(foot-HEAD)), run=(foot-HEAD)/STEPS;
    block(F([[d*13.4,FRONT],[d*HEAD,FRONT],[d*HEAD,BACK],[d*13.4,BACK]]),G-3,G+6,'step');
    for(let i=0;i<STEPS;i++){const a=HEAD+i*run,b=a+run;
      block(F([[d*a,FRONT+CHEEK],[d*b,FRONT+CHEEK],[d*b,BACK],[d*a,BACK]]),G-3,y(b)-.05,'step');
      const [p,q,r,s]=F([[d*a,FRONT],[d*b,FRONT],[d*b,FRONT+CHEEK],[d*a,FRONT+CHEEK]]), Y=[y(a)+.3,y(b)+.3];
      sheet([p,q,r,s],[Y[0],Y[1],Y[1],Y[0]],'cap');
      for(const [m,n,flip] of [[p,q,d<0],[s,r,d>0]]){ // outer and inner side: the same courses as the base
        const v=[m,n].map(at), pts=[[v[0][0],G-2.5,v[0][1]],[v[1][0],G-2.5,v[1][1]],[v[1][0],Y[1],v[1][1]],[v[0][0],Y[0],v[0][1]]], w=[[a,-2.5],[b,-2.5],[b,Y[1]-G],[a,Y[0]-G]].map(([u,h])=>spot(uv,'wall',(u-HEAD)/12,1-(h+2.5)/9.2));
        const o=flip?[0,3,2,1]:[1,2,3,0];face(o.map(i=>pts[i]),o.map(i=>w[i]));}}
    block(F([[d*(foot-.02),FRONT],[d*(foot+.02),FRONT],[d*(foot+.02),FRONT+CHEEK],[d*(foot-.02),FRONT+CHEEK]]),G-2.5,G+.65);
  }

  // ---- the sandy yard, level with the paving of the arch ----
  const line=along([[2797.3,-531.9],[2794,-529.3],[2799.2,-503.4],[2796.9,-501]],N), sq=[[0,0],[1,0],[1,1],[0,1]];
  for(let i=0;i<N;i++)for(let j=0;j<4;j++)sheet([between(line[i],inner[i],j/4),between(line[i],inner[i],(j+1)/4),between(line[i+1],inner[i+1],(j+1)/4),between(line[i+1],inner[i+1],j/4)],Array(4).fill(G+.05),'sand',sq);
  sheet([[2796.2,-539.6],[2804.4,-539.4],[2804.4,-532.6],[2797.3,-531.9]],Array(4).fill(G+.05),'sand',sq);

  // ---- grass, shrubs and the green fence outside ----
  const M=40, rim=along(LAWN,M), foot=[...OUTER.slice(1),[2797,-486.9],[2790,-485.3]], wall=rim.map(p=>nearest(foot,p)), base=heightAt(X,Z), lay=(p,d=.07)=>heightAt(...p)-base+d;
  for(let i=0;i<M;i++)for(let j=0;j<2;j++){const q=[between(wall[i],rim[i],j/2),between(wall[i],rim[i],(j+1)/2),between(wall[i+1],rim[i+1],(j+1)/2),between(wall[i+1],rim[i+1],j/2)];if(abs(area(q))>.3)sheet(q,q.map(p=>lay(p)),'lawn',sq);}
  { const q=[[2810,-496],[2796,-494.2],[2796.8,-486.8],[2803,-489]]; sheet(q,q.map(p=>lay(p,.05)),'lawn',sq); } // the corner between the horseshoe and the stub
  const bush=([x,z],r,h)=>{const y=lay([x,z],0)-.1,R=(s,H)=>Array.from({length:6},(_,i)=>{const [a,b]=at([x+r*s*cos(i*PI/3+x),z+r*s*sin(i*PI/3+x)]);return [a,y+H,b];}),lv=[R(.75,0),R(1,h*.55),R(.55,h)];
    for(let l=0;l<2;l++)for(let i=0;i<6;i++){const j=(i+1)%6;face([lv[l][i],lv[l+1][i],lv[l+1][j],lv[l][j]],[spot(uv,'leaf',.1+l*.4,.9),spot(uv,'leaf',.1+l*.4,.1),spot(uv,'leaf',.5+l*.4,.1),spot(uv,'leaf',.5+l*.4,.9)]);}
    k.roof(lv[2].map(([a,,b])=>[a,b]),y+h,uv('leaf',.3,.3).slice(0,3));};
  const bed=along(LAWN,64);
  for(let i=1;i<60;i++){const p=bed[i],w=nearest(foot,p),l=hypot(p[0]-w[0],p[1]-w[1]);if(hash(i,5)<.22||l<2.4)continue;bush(between(p,w,.3+.25*hash(i,2)),.75+.5*hash(i,3),.7+.5*hash(i,4));}
  const posts=along(LAWN,46);
  posts.forEach((p,i)=>{const y=lay(p,0),bar=(a,b,w,low,high)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*w,nz=(b[0]-a[0])/l*w,q=turn([[a[0]-nx,a[1]-nz],[b[0]-nx,b[1]-nz],[b[0]+nx,b[1]+nz],[a[0]+nx,a[1]+nz]]);
      q.forEach((s,j)=>{const t=strip(at(s),at(q[(j+1)%4]));if(t.length>.05)t.surface(0,t.length,low,high,0,uv('fence'));});k.roof(q.map(at),high,uv('fence').slice(0,3));};
    bar([p[0]-.04,p[1]],[p[0]+.04,p[1]],.04,y-.4,y+1.05);
    if(i<posts.length-1){const n=posts[i+1],m=(y+lay(n,0))/2;bar(p,n,.02,m+.9,m+.95);bar(p,n,.02,m+.25,m+.3);}});

  const asset=await pack(k,png), coll=[], add=(q,h)=>coll.push({pts:turn(q).map(([a,b])=>[a-X,b-Z]),low:-5,h:+(G+h).toFixed(2)});
  for(let i=0;i<N;i+=2){const j=min(N,i+2);add([outer[i],outer[i+1],outer[j],inner[j],inner[i+1],inner[i]],walk(i+.5));}
  for(const q of stubs)add(F(q),STUB);
  for(const [d,foot] of STAIRS){add(F([[d*13.4,FRONT],[d*HEAD,FRONT],[d*HEAD,BACK],[d*13.4,BACK]]),6);const run=(foot-HEAD)/7;for(let i=0;i<7;i++){const a=HEAD+i*run;add(F([[d*a,FRONT],[d*(a+run),FRONT],[d*(a+run),BACK],[d*a,BACK]]),lerp(6,.35,(i+.6)/7));}}
  return {asset,coll};
}
