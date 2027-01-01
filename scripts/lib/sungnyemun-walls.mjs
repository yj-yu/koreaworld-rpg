// Sungnyemun's place and the city wall beside it, after OpenStreetMap (ways 767663127, 1279010589, 400821741, 767663125) and aerial photographs
// of the Korea Tourism Organization on Wikimedia Commons (category Namdaemun, looked at only).
// The wall was rebuilt with the gate until 2013: a short arm to the west and a long one to the south with a grass bank and stairs behind it.
// Lengths and lines follow the map. Heights are read from photographs, an estimate.
import { inset, pack } from './namsan-hotels.mjs';
import { kit, mix, pair } from './severance-towers.mjs';
const {floor,round,min,max,hypot,sin,cos}=Math;
export const GATE=[-233.3,728.1], RY=-.709, LEVEL=45;
/** from the gate's own frame (x along the front, z out of the front) to the world */
export const fromGate=(a,b)=>[GATE[0]+a*cos(RY)+b*sin(RY),GATE[1]-a*sin(RY)+b*cos(RY)];
const area=q=>q.reduce((s,[a,b],i)=>{const [c,d]=q[(i+1)%q.length];return s+a*d-c*b;},0);
const turn=q=>area(q)>0?q:[...q].reverse();
const hash=(a,b)=>{const v=sin(a*127.1+b*311.7+3.3)*43758.5453;return v-floor(v);};
const lerp=(a,b,t)=>a+(b-a)*t;

// The southern arm: outer face along x = -227, the walk on top 2.4 m wide.
const START=743, PARAPET=776, END=795, FACE=z=>lerp(-225.9,-227,min(1,(z-START)/6)), WIDE=2.4;
/** height of the walk over the ground: it falls to the south, then two flights of stairs */
export const walk=z=>z<PARAPET?lerp(7,4.6,(z-START)/(PARAPET-START)):z<782?lerp(4.6,2.9,(z-PARAPET)/6):z<785?2.9:z<791?lerp(2.9,1.3,(z-785)/6):1.3;
const BANK=[[-213.5,744],[-215.2,762],[-217,780],[-218.5,790],[-220.5,END]], bank=z=>{let i=1;while(i<BANK.length-1&&BANK[i][1]<z)i++;const [a,b]=BANK[i-1],[c,d]=BANK[i];return lerp(a,c,max(0,min(1,(z-b)/(d-b))));};
const WEST=[[-249.3,722.9],[-253.5,719.6],[-263,722.3],[-267,721.4],[-270.5,720.5]], WESTH=[7,7,5.4,3.4];

/** one point of a drawing, across and down */
export const spot=(uv,name,u,v)=>uv(name,u,u,v,v)[0];
// Shared by the walls beside Heunginjimun: courses of granite, blocks and merlons. Outlines are in world metres.
export function masonry(k,at) {
  const {uv,strip,put}=k;
  // A wall face with real stone sizes; seen from outside the strip runs left to right.
  const stones=(s,l,r,y,Y,d=0)=>{for(let a=l;a<r-.01;a+=8)for(let b=Y;b>y+.01;b-=5.2){const c=min(r,a+8),e=max(y,b-5.2);put(s,a,c,e,b,d,'wall',0,(c-a)/8,0,(b-e)/5.2);}};
  const ring=(q,fn)=>q.forEach((p,i)=>fn(strip(at(p),at(q[(i+1)%q.length])),i));
  const top=(q,y,c)=>k.roof(q.map(at),y,uv(c).slice(0,3));
  const block=(q,y,Y,c='cap')=>{q=turn(q);ring(q,s=>stones(s,0,s.length,y,Y));top(q,Y,c);};
  const merlon=(a,b,c,d,y)=>{ // outer line a to b, thickness towards c, d
    const q=turn([a,b,d,c]);ring(q,s=>s.surface(0,s.length,y,y+1.05,0,uv('wall',.02,.02+min(.9,s.length/8),.02,.2)));
    const e=inset(q,-.05);ring(e,s=>{s.surface(0,s.length,y+1.05,y+1.2,0,uv('cap'));s.cap(0,s.length,y+1.05,0,-.05,uv('joint'));});top(e,y+1.2,'cap');};
  return {stones,ring,top,block,merlon};
}

export async function sungnyemunWalls(site) {
  const k=kit(site,[['cap',[206,202,194]],['step',[188,184,176]],['joint',[150,146,138]]],.85,128,170,{cols:256});
  const {cell,uv,png,face,world}=k, G=site.ground, [X,Z]=[site.x,site.z], at=([a,b])=>world([a-X,b-Z]);
  // Pale new granite in courses of about 50 cm, 8 m by 5.2 m.
  cell('wall',0,0,160,104,(u,v,i,j)=>{const row=floor(j/10.4), off=floor(hash(row,1)*20), n=floor((i+off)/21), seam=j%10.4<1||(i+off)%21<1, t=hash(n,row), w=hash(n+7,row+3);
    return pair((w>.95?[198,190,172]:[212,208,199]).map(c=>c*(seam?.88:.95+.06*t+.03*hash(i,j))),[5,5,5]);});
  cell('lawn',162,0,92,104,(u,v,i,j)=>pair(mix([104,122,62],[136,142,82],.5*hash(i>>2,j>>2)+.5*hash(i,j)),[3,4,3]));
  const lawn=(q,s=6)=>{const [x0,,z0]=q[0];face(q,q.map(([x,,z])=>spot(uv,'lawn',.02+.96*min(1,Math.abs(x-x0)/s),.02+.96*min(1,Math.abs(z-z0)/s))));};
  const {block,merlon}=masonry(k,at);

  // ---- southern arm ----
  const N=14, L=(PARAPET-START)/N;
  for(let i=0;i<N;i++){const a=START+i*L,b=a+L,h=G+walk(a+L/2);
    block([[FACE(a),a],[FACE(b),b],[FACE(b)+WIDE,b],[FACE(a)+WIDE,a]],G-2.5,h);
    merlon([FACE(a),a+.07],[FACE(b),b-.07],[FACE(a)+.8,a+.07],[FACE(b)+.8,b-.07],h);}
  const flight=(a,b,n)=>{for(let i=0;i<n;i++){const p=lerp(a,b,i/n),q=lerp(a,b,(i+1)/n);block([[-227,p],[-227,q],[-224.6,q],[-224.6,p]],G-2.5,G+walk(p)-(i+1)*(walk(a)-walk(b))/n,'step');}};
  flight(PARAPET,782,9); block([[-227,782],[-227,785],[-224.6,785],[-224.6,782]],G-2.5,G+2.9,'step'); flight(785,791,9); block([[-227,791],[-227,END],[-224.6,END],[-224.6,791]],G-2.5,G+1.3,'step');
  // the outer cheek beside the stairs steps down with them
  for(const [a,b,h] of [[PARAPET,779,4.9],[779,782,4],[782,785,3.3],[785,788,3.2],[788,791,2.4],[791,END,1.65]])block([[-227.02,a],[-227.02,b],[-226.5,b],[-226.5,a]],G-2.5,G+h);

  // ---- grass bank behind it, held by a low white wall along the pavement ----
  const rows=[744,749,754,759,764,769,774,779,784,789,END], low=1.15;
  for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];
    const line=z=>{const l=FACE(z)+WIDE-.1,r=bank(z)-.35,H=max(low,walk(z)-.25);return [0,.3,.65,1].map(t=>[...at([lerp(l,r,t),z]),G+lerp(H,low,t**.85)]);};
    const A=line(a),B=line(b);for(let j=1;j<4;j++){const p=q=>[q[0],q[2],q[1]];lawn([p(A[j-1]),p(B[j-1]),p(B[j]),p(A[j])]);}
    block([[bank(a)-.4,a],[bank(b)-.4,b],[bank(b),b],[bank(a),a]],G-2,G+low+.12);}
  block([[-224.6,END-.4],[-220.5,END-.4],[-220.5,END],[-224.6,END]],G-2,G+low+.12);
  // stairs from the side door of the pavilion down to the east
  for(let i=0;i<14;i++){const a=15.4+i*.68;block([[a,-4],[a+.68,-4],[a+.68,1],[a,1]].map(p=>fromGate(...p)),G-2,G+7-(i+1)*.48,'step');}
  for(const [a,b] of [[-4.5,-4],[1,1.5]])for(let i=0;i<5;i++)block([[15.4+i*1.9,a],[17.3+i*1.9,a],[17.3+i*1.9,b],[15.4+i*1.9,b]].map(p=>fromGate(...p)),G-2,G+7.1-i*1.35);
  block([[15.4,1.5],[24.9,1.5],[20,6.5],[15.4,6.5]].map(p=>fromGate(...p)),G-2,G+1,'cap');

  // ---- western arm ----
  const T=3, back=WEST.map(([x,z],i)=>{const [a,b]=WEST[max(0,i-1)],[c,d]=WEST[min(WEST.length-1,i+1)],l=hypot(c-a,d-b);return [x-(d-b)/l*T,z+(c-a)/l*T];});
  for(let i=1;i<WEST.length;i++){const a=WEST[i-1],b=WEST[i],c=back[i-1],d=back[i],h=G+WESTH[i-1];block([a,b,d,c],G-3,h);
    if(i<4){const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/2.35));for(let j=0;j<n;j++){const p=(u,v,t)=>[lerp(u[0],v[0],t),lerp(u[1],v[1],t)],s=(j+.03)/n,e=(j+.97)/n,o=(t)=>{const q=p(a,b,t),w=p(c,d,t),m=hypot(w[0]-q[0],w[1]-q[1]);return p(q,w,.8/m);};merlon(p(a,b,s),p(a,b,e),o(s),o(e),h);}}}

  const asset=await pack(k,png), local=q=>q.map(([a,b])=>[a-X,b-Z]), coll=[], add=(q,h)=>coll.push({pts:local(turn(q)),low:-5,h:+(G+h).toFixed(2)});
  const cut=[START,751,759,767,PARAPET,779,782,785,788,791,END];
  for(let i=1;i<cut.length;i++){const a=cut[i-1],b=cut[i],h=walk((a+b)/2);add([[FACE(a),a],[FACE(b),b],[FACE(b)+WIDE,b],[FACE(a)+WIDE,a]],h);
    if(a>=PARAPET)continue;const l=z=>FACE(z)+WIDE,m=z=>lerp(l(z),bank(z),.45);
    add([[l(a),max(a,744)],[l(b),b],[m(b),b],[m(a),max(a,744)]],lerp(h,low,.3));add([[m(a),max(a,744)],[m(b),b],[bank(b),b],[bank(a),max(a,744)]],low+.4);}
  add([[-224.6,PARAPET],[bank(PARAPET),PARAPET],[bank(785),785],[-224.6,785]],1.9); add([[-224.6,785],[bank(785),785],[-220.5,END],[-224.6,END]],low+.1);
  for(let i=0;i<7;i++){const a=15.4+i*1.36;add([[a,-4.5],[a+1.36,-4.5],[a+1.36,1.5],[a,1.5]].map(p=>fromGate(...p)),7-(i*2+1.5)*.48);}
  add([[15.4,1.5],[24.9,1.5],[20,6.5],[15.4,6.5]].map(p=>fromGate(...p)),1);
  for(let i=1;i<WEST.length;i++)add([WEST[i-1],WEST[i],back[i],back[i-1]],WESTH[i-1]);
  return {asset,coll};
}
